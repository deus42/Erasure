import { STREET_DOORS, STREET_RETURNS, WAREHOUSE_ANCHORS } from './warehouseGeometry';
import { AUGUST_ANCHORS, AUGUST_HIDES, AUGUST_POST } from './augustGeometry';
import { createNextState } from '@reduxjs/toolkit';
import { EVENING_COST, level0Available, level0ContactPassed } from './eveningTimetable';
import { applyLevel0GroundingAction, applyLevel0DifficultEscapeRelief, groundingOpenAt, LEVEL0_GROUNDING_ACTIONS } from '../city/grounding';
import { createHidzuNetwork, isHidzuRestrictedPoint, type HidzuNetwork } from './hidzuNetwork';
import type { Level0RunState } from '../runtime/types';
import type { Level0AbilityId, Level0GateId, Level0ParanoiaTier } from '../rpg/types';
import { commitLevel0GateVerdict, LEVEL0_GATE_CATALOG, resolveLevel0Gate, resolveLevel0AbilityState, playableParanoiaState, deriveLevel0ParanoiaTier } from '../rpg/gates';
import { synchronizeLevel0ResearchState } from '../rpg/research';
import { applyClockResult } from '../runtime/safehouse';
import { acquirePauseOwner, releasePauseOwner, jumpWorldClockMinutes } from '../runtime/worldClock';
import { applyLevel0ParanoiaEffect, PARANOIA_CHANGE } from '../rpg/paranoia';
import { createHidzuEpisode, activeSecurity, clearSoundInvestigation, BREAKER_BLACKOUT_SECONDS, BREAKER_COOLDOWN_SECONDS, EMERGENCY_EXIT_SPILL_SECONDS, EPISODE_SEARCH_SECONDS, warehouseWalkable, LATCH_SECONDS, UNAIDED_WIPE_MINUTES, EPISODE_SECURITY, guardSightRange, guardSeesPlayer, lastReportedPlayerPosition, episodeSightDistance, type TerminalAccess, type HidzuEpisodeState } from './hidzuEpisode';
import { DISTRACTION_VISUAL_RADIUS, INITIAL_DISTRACTIONS, nearestWalkableTarget } from './steering';
import type { WorldPoint } from '../layout/types';

export const OPERATION_CHOICE = 'hidzu-operation:choice';
export const OPERATION_NODES = ['intro','lira','naila','brant','safehouse','departure','gate','cache','manifest','camera','interception','debrief','dossier','social','george','coffee','shrine','blend'] as const;
export type OperationNode = typeof OPERATION_NODES[number];
export type ColdIronState = 'unknown' | 'naila_warning' | 'manifest_recognized' | 'manifest_copied';
export interface OperationEvent { id: string; minute: number; detail: string }
export type BorrowedNameState = 'unused' | 'signed_in' | 'traced_to_ban' | 'wiped_clean';
export interface HidzuOperation {
  untaggedCueShown: boolean;
  livingEyesWitnessed: boolean;
  borrowedNameState: BorrowedNameState;
  network: HidzuNetwork;
  version: 1;
  revision: number;
  node: OperationNode | null;
  accepted: boolean;
  departed: boolean;
  publicAuthorized: boolean;
  medkits: boolean;
  evidence: ColdIronState;
  cameraHistory: 'unused' | 'clean' | 'traced';
  cameraUntil: number;
  terminalAccess: TerminalAccess | null;
  route: 'unentered' | 'public' | 'service';
  peakNetwork: 'clear' | 'suspicious' | 'pursuit';
  peakParanoia: number;
  interceptions: number;
  completedMinute: number | null;
  events: OperationEvent[];
}
const indoorAnchors = {
  cache: WAREHOUSE_ANCHORS.lockerLot041, manifest: WAREHOUSE_ANCHORS.deskManifest, breaker: WAREHOUSE_ANCHORS.panelBreaker,
  exit_public: WAREHOUSE_ANCHORS.exitPublic, exit_service: WAREHOUSE_ANCHORS.exitService, exit_emergency: WAREHOUSE_ANCHORS.exitEmergency,
};
export const OPERATION_ANCHORS = { ...AUGUST_ANCHORS, ...STREET_DOORS, ...indoorAnchors };
export type WarehouseDoor = keyof typeof STREET_DOORS | keyof typeof STREET_RETURNS;
export const isWarehouseDoor = (id: string): id is WarehouseDoor => id in STREET_DOORS || id in STREET_RETURNS;

export const OPERATION_HIDING_ENTRANCES = AUGUST_HIDES;
export type OperationAnchor = keyof typeof OPERATION_ANCHORS;
export const operationInteractionRadius = (id:string):number => id === 'cache' ? .95 : 1.1;
export const operationNear = (position:WorldPoint, target:WorldPoint, radius=1.7):boolean => Math.hypot(position.x-target.x,position.y-target.y)<radius;
export const hasLitAbility = (run:Level0RunState,id:Level0AbilityId):boolean => run.abilities.heldAbilityIds.includes(id)&&resolveLevel0AbilityState(id,run.paranoia).status==='lit';
export const operationClear = (run:Level0RunState):boolean => run.surveillance.level==='clear'&&!run.surveillance.directlyObserved;
export const knowsCameraTerminal = (run: Level0RunState): boolean =>
  level0ContactPassed(run, 'naila') || hasLitAbility(run, 'ability.terminal_craft');
export function guardWatchesTerminal(ep: HidzuEpisodeState): boolean {
  const range = guardSightRange(ep.tactical);
  return guardSeesPlayer(ep.position, ep.guardPosition, ep.security.facing, range) ||
    guardSeesPlayer(ep.position, EPISODE_SECURITY, AUGUST_POST.publicFacing, range);
}
export const createHidzuOperation = (): HidzuEpisodeState => createHidzuEpisode({
  untaggedCueShown: false,
  livingEyesWitnessed: false,
  network:createHidzuNetwork(),version:1,revision:0,node:'intro',accepted:false,departed:false,publicAuthorized:false,medkits:false,
  evidence:'unknown',cameraHistory:'unused',cameraUntil:0,terminalAccess:null,borrowedNameState:'unused',route:'unentered',peakNetwork:'clear',peakParanoia:0,interceptions:0,completedMinute:null,events:[],
});
const record = (run:Level0RunState,id:string,detail:string):void => {
  const op=run.hidzuEpisode!.operation!;
  op.events = [...op.events, { id, minute: run.worldClock.currentMinute, detail }];
};
const fact = (run:Level0RunState,id:string,contact:'lira'|'naila'|'brant'|'manifest'|'transit'):void => {
  if(!run.facts.known[id]) run.facts.known[id]={factId:id,acquisitionIds:[contact==='manifest'?'terminal.cache_manifest':contact==='transit'?'terminal.outbound_transit':`dialogue.${contact}`]};
  if(contact!=='manifest'&&contact!=='transit'&&!run.contacts[contact].acquiredFactIds.includes(id))run.contacts[contact].acquiredFactIds.push(id);
  run.abilities.researchState=synchronizeLevel0ResearchState(Object.keys(run.facts.known),run.abilities.researchState);
};
function refreshOperationObjectives(run:Level0RunState):void {
  const op=run.hidzuEpisode?.operation;if(!op)return;
  const stages:[string,boolean][]=[['lira_briefing',op.accepted],['preparation',op.departed],['recover_medkits',op.medkits],['return_medkits',run.completion.medkitsReturned],['validate_transit',run.completion.transitValidated]];
  let previousComplete=true;
  const objectives:Level0RunState['objectives']={};
  for(const [key,complete] of stages){
    const id=`objective.${key}`;
    const status=complete?'completed':previousComplete?(run.mission==='L0_FAILED'?'failed':'active'):'hidden';
    objectives[id]={objectiveId:id,status,...(complete?{completedAtWorldMinute:run.objectives[id]?.completedAtWorldMinute??run.worldClock.currentMinute}:{})};
    previousComplete=complete;
  }
  run.objectives=objectives;
}
export function setOperationNode(run:Level0RunState,node:OperationNode|null):Level0RunState {
  const episode = run.hidzuEpisode!;
  const operation = episode.operation!;
  const next: Level0RunState = {
    ...run,
    hidzuEpisode: {
      ...episode,
      tactical: node === 'safehouse'
        ? { ...episode.tactical, umbrellaOpen: false, distractionsLeft: Math.max(episode.tactical.distractionsLeft, INITIAL_DISTRACTIONS) }
        : episode.tactical,
      operation: { ...operation, node, revision: operation.revision + 1 },
      progress: { ...episode.progress, conversation: node ? 'operation' : null },
    },
  };
  refreshOperationObjectives(next);
  next.worldClock=node?acquirePauseOwner(next.worldClock,'dialogue'):releasePauseOwner(next.worldClock,'dialogue');
  return next;
}
export function operationAnchorPresent(id: string, run: Level0RunState): boolean {
  const ep = run.hidzuEpisode;
  if (ep?.zone === 'warehouse') return id in indoorAnchors || id === 'patrol' || id === 'hero';
  if (id in indoorAnchors) return false;
  const minute = run.worldClock.currentMinute;
  if (id === 'terrace') {
    const action = LEVEL0_GROUNDING_ACTIONS['grounding.cafe-terrace-pause'];
    return !run.worldClock.curfewActive && groundingOpenAt(action, minute) &&
      !run.recovery.usedGroundingActionIds.includes(action.actionId);
  }
  if (id === 'warehouse_public') return Boolean(ep?.operation.departed && ep.operation.publicAuthorized);
  if (id === 'warehouse_service') return Boolean(ep?.operation.departed && level0ContactPassed(run, 'naila') && level0Available('route.service_gap', minute));
  if (id === 'brant' || id === 'naila') {
    return run.hidzuEpisode?.operation.node === id || level0Available(`contact.${id}`, minute);
  }
  if (id === 'blend') return !run.worldClock.curfewActive && level0Available('blend.queue', minute);
  return true;
}

export function nearestOperationAnchor(run: Level0RunState, position: WorldPoint, requested?: OperationAnchor): OperationAnchor | undefined {
  let closest: OperationAnchor | undefined;
  let nearestDistance = Infinity;
  for (const id of Object.keys(OPERATION_ANCHORS) as OperationAnchor[]) {
    if ((requested && requested !== id) || !operationAnchorPresent(id, run)) continue;
    const point = OPERATION_ANCHORS[id];
    const distance = Math.hypot(position.x - point.x, position.y - point.y);
    if (distance < operationInteractionRadius(id) && distance < nearestDistance) {
      closest = id;
      nearestDistance = distance;
    }
  }
  return closest;
}

export function transitionEpisodeZone(state: HidzuEpisodeState, door: WarehouseDoor): HidzuEpisodeState {
  const entering = door === 'warehouse_public' || door === 'warehouse_service';
  if (entering !== (state.zone === 'street')) return state;
  const via = door === 'warehouse_public' ? 'public' : 'service';
  const position = entering ? WAREHOUSE_ANCHORS[via === 'public' ? 'entryPublic' : 'entryService'] : STREET_RETURNS[door];
  const spill = door === 'exit_emergency' && (state.suspicion > 0 || state.progress.directlyObserved);
  const warehouse = { ...state.warehouse };
  if (entering) warehouse.enteredVia = via;
  else warehouse.security = clearSoundInvestigation(warehouse.security, state.suspicion);
  if (spill) warehouse.emergencyExitSpillUntil = state.elapsed + EMERGENCY_EXIT_SPILL_SECONDS;
  const security = { ...(entering ? clearSoundInvestigation(state.security, state.suspicion) : state.security) };
  if (spill) {
    security.mode = 'investigate';
    security.lastSeen = { ...AUGUST_POST.patrolNear };
    delete security.lastReportBeforeToken;
    security.searchRemaining = EPISODE_SEARCH_SECONDS;
    security.recoverySeconds = 0;
  }
  const route = entering && state.operation.route === 'unentered' ? via : state.operation.route;
  return {
    ...state, zone: entering ? 'warehouse' : 'street', position: { ...position }, warehouse, security,
    suspicion: spill ? Math.max(35, state.suspicion) : state.suspicion,
    feedback: entering ? 'warehouse.entered_' + via : spill ? 'warehouse.emergency_spill' : 'warehouse.' + door,
    progress: { ...state.progress, directlyObserved: false, extractionSeconds: null },
    tactical: { ...state.tactical, umbrellaOpen: false, inCover: false, activeDistraction: null },
    operation: { ...state.operation, route, revision: state.operation.revision + 1, terminalAccess: null,
      network: { ...state.operation.network, blending: false, cameraExposure: {}, closeGuardSeconds: 0, confirmation: 0 } },
  };
}

function activateDevice(run: Level0RunState, id: 'camera' | 'cache' | 'breaker' | 'manifest'): Level0RunState {
  return createNextState(run, draft => {
    const ep = draft.hidzuEpisode!;
    const op = ep.operation;
    op.revision++;
    if (!op.departed) { ep.feedback = 'operation.depart_first'; return; }
    if (id === 'manifest') {
      fact(draft, 'fact.cache.manifest_present', 'manifest');
      Object.assign(draft, setOperationNode(draft, 'manifest'));
      return;
    }
    if (id === 'breaker') {
      const room = ep.warehouse;
      if (ep.elapsed < room.breakerCooldownUntil) { ep.feedback = 'warehouse.breaker_cooldown'; return; }
      room.breakerBlackoutUntil = ep.elapsed + BREAKER_BLACKOUT_SECONDS;
      room.breakerCooldownUntil = ep.elapsed + BREAKER_COOLDOWN_SECONDS;
      room.breakerUses++;
      const panel = WAREHOUSE_ANCHORS.panelBreaker;
      ep.tactical.activeDistraction = { position: { ...panel }, remaining: BREAKER_BLACKOUT_SECONDS,
        radius: DISTRACTION_VISUAL_RADIUS, source: 'breaker' };
      if (ep.suspicion <= 65) {
        room.security.lastReportBeforeToken = lastReportedPlayerPosition(room.security);
        room.security.mode = 'investigate';
        room.security.lastSeen = nearestWalkableTarget(panel, room.guardPosition, warehouseWalkable);
        room.security.searchRemaining = BREAKER_BLACKOUT_SECONDS;
      }
      record(draft, 'warehouse.breaker', 'Warehouse power interrupted');
      ep.feedback = 'warehouse.breaker_tripped';
      return;
    }
    if (id === 'cache') {
      if (op.medkits) { ep.feedback = 'warehouse.cooler_empty'; return; }
      if (!operationClear(draft)) { ep.feedback = 'warehouse.cooler_watched'; return; }
      ep.tactical.umbrellaOpen = false;
      ep.phase = 'infiltrate';
      ep.progress.extractionSeconds = 0;
      ep.progress.latchDuration = LATCH_SECONDS[playableParanoiaState(draft.paranoia)];
      record(draft, 'cache.started', 'Opening lot 041 cooler');
      ep.feedback = 'episode.extracting';
      return;
    }
    if (!level0Available('terminal.camera_loop', draft.worldClock.currentMinute)) { ep.feedback = 'operation.camera_early'; return; }
    const wipe = op.borrowedNameState === 'traced_to_ban';
    if (!wipe && op.cameraHistory !== 'unused') { ep.feedback = 'operation.camera_used'; return; }
    if (wipe ? draft.surveillance.level !== 'clear' || guardWatchesTerminal(ep) : !operationClear(draft)) {
      ep.feedback = 'operation.watched_blocked';
      return;
    }
    ep.tactical.umbrellaOpen = false;
    op.terminalAccess = { action: wipe ? 'wipe' : 'loop', withClue: knowsCameraTerminal(draft), seconds: 0 };
    record(draft, wipe ? 'wipe.started' : 'camera.started', 'Live terminal access');
    ep.feedback = 'operation.camera_start';
  });
}

export function interactOperation(run:Level0RunState,requested?:OperationAnchor):Level0RunState {
  const ep=run.hidzuEpisode, op=ep?.operation;
  if(!ep||!op||op.node||run.mission==='L0_FAILED')return run;
  if(ep.progress.extractionSeconds!==null||op.terminalAccess!==null){
    const progress = ep.progress;
    return { ...run, hidzuEpisode: {
      ...ep,
      progress: { ...progress, extractionSeconds: null, interruptions: progress.interruptions + 1 },
      operation: { ...op, terminalAccess: null, revision: op.revision + 1 },
      feedback: 'episode.interrupted',
    } };
  }
  const p=ep.position;
  const target = nearestOperationAnchor(run, p, requested);
  if (target === 'terrace' || requested === 'terrace') {
    if (ep.zone !== 'street' || !operationNear(p, OPERATION_ANCHORS.terrace, operationInteractionRadius('terrace'))) return run;
    const result = operationClear(run) ? applyLevel0GroundingAction(run, 'grounding.cafe-terrace-pause') : null;
    const next = result?.run ?? run;
    let feedback = 'terrace.watched';
    let events = op.events;
    if (result?.applied) {
      feedback = 'terrace.applied';
      events = [...events, { id: 'grounding.cafe_terrace', minute: next.worldClock.currentMinute,
        detail: 'Five-minute pause at the café terrace' }];
    } else if (result) {
      feedback = result.blockedReasonId === 'grounding.blocked.used' ? 'terrace.used' : 'terrace.closed';
    }
    return { ...next, hidzuEpisode: { ...ep, feedback, operation: { ...op, events, revision: op.revision + 1 } } };
  }
  if (target && isWarehouseDoor(target)) return syncOperation(run, transitionEpisodeZone(ep, target));
  if (target === 'cache' || target === 'breaker' || target === 'camera' || target === 'manifest') return activateDevice(run, target);
  if (target) return setOperationNode(run, target);
  const feedback=ep.zone === 'warehouse'&&op.departed&&operationNear(p,OPERATION_ANCHORS.cache,1.4)?'operation.cache_approach':'operation.no_interaction';
  return {...run,hidzuEpisode:{...ep,operation:{...op,revision:op.revision+1},feedback}};
}
function advance(run:Level0RunState,minutes:number):Level0RunState {return applyClockResult(run,jumpWorldClockMinutes(run.worldClock,minutes,run.completion));}
function stress(run:Level0RunState,amount:number,source:string):Level0RunState {
  return applyLevel0ParanoiaEffect(run,{eventId:`${source}.${run.hidzuEpisode!.operation!.events.length}`,amount,sourceId:source,feedbackId:source}).run;
}
function observedContact(run:Level0RunState,contact:'lira'|'brant'|'naila'):Level0RunState {
  const ep = run.hidzuEpisode!;
  if (guardWatchesTerminal(ep)) ep.operation.livingEyesWitnessed = true;
  if(!run.surveillance.directlyObserved)return run;
  return applyLevel0ParanoiaEffect(run,{eventId:`contact.${contact}.observed`,amount:PARANOIA_CHANGE.watchedContact,
    sourceId:run.hidzuEpisode!.operation!.network.witnessedSource??'security.human',feedbackId:`contact.${contact}.observed`}).run;
}
function networkStress(run:Level0RunState,id:string,amount:number,sourceId:string):Level0RunState {
  const ordinal=run.rpg.paranoiaEvents.filter(event=>event.eventId.startsWith(`${id}.`)).length+1;
  return applyLevel0ParanoiaEffect(run,{eventId:`${id}.${ordinal}`,amount,sourceId,feedbackId:id}).run;
}
export const canPhysicallyEscape=(run:Level0RunState):boolean=>hasLitAbility(run,'ability.slip_away')||!run.hidzuEpisode?.operation?.events.some(event=>event.id==='interception.escape');
export function operationGate(run:Level0RunState,id:Level0GateId,allowCosted=true) {
  const requirement=LEVEL0_GATE_CATALOG[id];
  const path=requirement.abilityPath&&hasLitAbility(run,requirement.abilityPath)?'ability':requirement.factPath&&run.facts.known[requirement.factPath]?'fact':allowCosted?'costed':'ability';
  return resolveLevel0Gate({requirement,path,heldAbilityIds:run.abilities.heldAbilityIds,knownFactIds:Object.keys(run.facts.known),paranoia:run.paranoia,acceptCostedPath:true,presentation:'preview'});
}
function commitOperationGate(run:Level0RunState,id:Level0GateId):void {
  const preview=operationGate(run,id);
  const committed=commitLevel0GateVerdict(run,{gateId:id,path:preview.path,acceptCostedPath:true,contextIds:['hidzu.full-operation',`interception.${run.hidzuEpisode!.operation!.interceptions}`]});
  run.rpg=committed.run.rpg;
}
export function chooseOperation(run:Level0RunState,choice:string):Level0RunState {
  const previous=run.hidzuEpisode?.operation;
  if(!previous||!previous.node||run.mission==='L0_FAILED')return run;
  return createNextState(run, draft => {
    const result = applyOperationChoice(draft, choice);
    if (result !== draft) Object.assign(draft, result);
  });
}

function applyOperationChoice(run: Level0RunState, choice: string): Level0RunState {
  let next = run;
  const ep=next.hidzuEpisode!,op=ep.operation!,node=op.node;
  const close=():Level0RunState=>setOperationNode(next,null);
  if(choice==='leave')return node==='interception'?run:close();
  if(choice==='social'&&node==='dossier')return setOperationNode(next,'social');
  if(choice==='dossier')return setOperationNode(next,'dossier');
  if(choice==='george')return setOperationNode(next,'george');
  if(node==='intro'&&choice==='begin'){record(next,'intro','Phone line confirmed the evening brief and Cold Iron lead');return close();}
  if(node==='lira'&&level0Available('contact.lira',next.worldClock.currentMinute)){
    if(choice==='read_stakes'&&!next.facts.known['fact.lira.stakes']){
      commitOperationGate(next,'gate.lira_read_stakes');fact(next,'fact.lira.stakes','lira');
      if(!hasLitAbility(next,'ability.read_people'))next=advance(next,5);
      return setOperationNode(next,'lira');
    }
    if(choice==='accept'&&!op.accepted){
      op.accepted=true;next.mission='L0_PREPARATION';next.contacts.lira.consulted=true;
      for(const id of ['fact.lira.medkits_seized','fact.lira.public_entrance','fact.lira.curfew_service_side','fact.lira.midnight_deadline','fact.lira.passage_bargain'])fact(next,id,'lira');
      for(const id of ['contact.naila','contact.brant','site.hidzu'])if(!next.mapKnowledge.discoveredLocationIds.includes(id))next.mapKnowledge.discoveredLocationIds.push(id);
      record(next,'mission.accepted','Recover clinic medicine for passage before midnight');ep.feedback='operation.prepare';next=advance(observedContact(next,'lira'),EVENING_COST.contact);return close();
    }
    if(choice==='handoff'&&op.medkits&&!next.completion.medkitsReturned&&operationClear(next)){
      next.completion.medkitsReturned=true;next.safehouse.transitCredentialState='issued';next.mission='L0_TRANSIT_VALIDATION';
      fact(next,'fact.transit.credential_issued','lira');
      record(next,'medkits.returned',op.evidence);ep.feedback='operation.transit';return close();
    }
  }
  if((node==='naila'||node==='brant')&&choice==='consult'&&op.accepted&&level0Available(`contact.${node}`,next.worldClock.currentMinute)){
    if(next.contacts[node].consulted)return close();
    next.contacts[node].consulted=true;
    if(node==='naila'){
      fact(next,'fact.naila.camera_topology','naila');fact(next,'fact.naila.connected_terminal','naila');fact(next,'fact.naila.cold_iron_pattern','naila');
      if(op.evidence==='unknown')op.evidence='naila_warning';
      next.mapKnowledge.discoveredCameraIds=['camera.group.logistics'];
      next.mapKnowledge.discoveredTerminalIds=[...new Set([...next.mapKnowledge.discoveredTerminalIds,'terminal.camera_loop'])];
    }else {fact(next,'fact.brant.delivery_protocol','brant');fact(next,'fact.brant.delivery_window','brant');fact(next,'fact.brant.service_route','brant');ep.contactSpoken=true;ep.progress={...ep.progress,routeKnown:true,patrolKnown:true};}
    const gateId=node==='naila'?'gate.naila_opsec':'gate.brant_credibility';
    commitOperationGate(next,gateId);
    record(next,`contact.${node}`,'Consulted');ep.feedback=`operation.${node}`;
    next=advance(observedContact(next,node),EVENING_COST.contact);
    return setOperationNode(next,node);
  }
  if(node==='safehouse'){
    if(choice==='departure'&&op.accepted&&!op.departed&&operationClear(next))return setOperationNode(next,'departure');
    if(choice==='validate'&&next.completion.medkitsReturned&&next.safehouse.transitCredentialState==='issued'&&operationClear(next)&&next.worldClock.currentMinute<1440){
      next.completion.transitValidated=true;next.safehouse.transitCredentialState='validated';next.safehouse.debriefAvailable=true;
      next.mission='L0_DEBRIEF';ep.phase='complete';op.completedMinute=next.worldClock.currentMinute;
      fact(next,'fact.transit.validated','transit');
      record(next,'transit.validated',`Deadline margin ${1440-next.worldClock.currentMinute} minutes`);ep.feedback='operation.complete';return setOperationNode(next,'debrief');
    }
  }
  if(node==='gate'&&choice==='public_entry'&&op.departed&&level0Available('route.public_check',next.worldClock.currentMinute)&&
    level0ContactPassed(next,'brant')&&next.surveillance.level==='clear'&&!op.publicAuthorized){
    op.network.verificationSeconds=null;op.network.verificationOrigin=null;op.network.verificationState='accepted';
    if (op.borrowedNameState === 'unused') op.borrowedNameState = 'signed_in';
    op.publicAuthorized=true;op.route='public';ep.gateChecked=true;
    record(next,'route.public','Ten-minute delivery check accepted');ep.feedback='operation.public';
    next=advance(next,EVENING_COST.publicCheck);return setOperationNode(next,null);
  }
  if(node==='manifest'){
    if(choice==='recognize'&&(op.evidence==='unknown'||op.evidence==='naila_warning')&&operationClear(next)&&
      (Boolean(next.facts.known['fact.naila.cold_iron_pattern'])||hasLitAbility(next,'ability.spot_patterns'))){
      commitOperationGate(next,'gate.manifest_recognition');op.evidence='manifest_recognized';fact(next,'fact.cache.cold_iron_recognized','manifest');record(next,'manifest.recognized','Hidzu identity accelerators and verifier inference modules for Cold Iron');return setOperationNode(next,'manifest');
    }
    if(choice==='study'&&op.evidence==='unknown'&&operationClear(next)){
      commitOperationGate(next,'gate.manifest_recognition');op.evidence='manifest_recognized';fact(next,'fact.cache.cold_iron_recognized','manifest');record(next,'manifest.studied','Five-minute inspection identified the Cold Iron shipment');next=advance(next,5);return setOperationNode(next,'manifest');
    }
    if(choice==='copy'&&op.evidence==='manifest_recognized'&&operationClear(next)){
      op.evidence='manifest_copied';fact(next,'fact.cache.cold_iron_copied','manifest');record(next,'manifest.copied','Explicit five-minute copy');next=advance(next,5);return setOperationNode(next,'manifest');
    }
  }
  if((node==='coffee'||node==='shrine')&&choice==='ground'&&operationClear(next)){
    next=applyLevel0GroundingAction(next,node==='coffee'?'grounding.transit-road-vending-coffee':'grounding.market-ring-shrine').run;
    return setOperationNode(next,null);
  }
  if(node==='blend'&&choice==='blend'&&!next.surveillance.directlyObserved&&!next.worldClock.curfewActive&&hasLitAbility(next,'ability.blend_in')){
    op.network.blending=true;record(next,'context.blend','Waiting credibly in the transit queue');ep.feedback='operation.blending';return close();
  }
  if(node==='interception'){
    if(choice==='escape'&&!canPhysicallyEscape(next)){
      record(next,'interception.captured','Repeated unsupported breakaway; HIDZU identity custody');
      next.mission='L0_FAILED';next.failureCause='failure.capture';next.failureSourceId='interception.failed_breakaway';
      next.worldClock=acquirePauseOwner(releasePauseOwner(next.worldClock,'dialogue'),'failure');
      op.node=null;op.revision++;ep.feedback='operation.captured';ep.progress={...ep.progress,conversation:null};return next;
    }
    if(choice==='talk'&&hasLitAbility(next,'ability.steady_voice')&&!op.events.some(event=>event.id==='interception.social')){
      commitOperationGate(next,'gate.intercept_composure');
      record(next,'interception.social','Five-minute manual review; ordered to withdraw');next=advance(next,5);
    }else if(choice==='evade'&&hasLitAbility(next,'ability.slip_away')){
      commitOperationGate(next,'gate.intercept_evasion');record(next,'interception.evasion','Five-minute supported evasion');next=advance(next,5);
    }else if(choice==='escape'){
      record(next,'interception.escape','Ten minutes and increased Paranoia; escape remains live');next=stress(advance(next,10),PARANOIA_CHANGE.interception,'interception.escape');
    }else return run;
    if(next.mission==='L0_FAILED')return next;
    const live=next.hidzuEpisode!;live.phase=live.operation!.medkits?'return':'infiltrate';live.suspicion=65;
    live.operation!.network.escapeGrace=8;live.feedback='operation.withdraw';
    // A real escape window, not a teleport or an attention reset.
    const guards = live.zone === 'warehouse' ? live.warehouse : live;
    guards.security={mode:'return',patrolSeconds:18,facing:{x:-1,y:0},lastSeen:{...live.position},searchRemaining:8,recoverySeconds:0};
    return setOperationNode(next,null);
  }
  if(node==='debrief'){
    if(choice==='explore'){ep.phase='return';next.mission='L0_DEBRIEF';next.worldClock=releasePauseOwner(next.worldClock,'completion');return close();}
    if(choice==='end'){next.mission='L0_COMPLETE';next.worldClock=acquirePauseOwner(next.worldClock,'completion');return close();}
  }
  return run;
}
/** Join the physical scene to authoritative mission state; never turn a crossing into delivery. */
export function syncOperation(run:Level0RunState,episode:HidzuEpisodeState):Level0RunState {
  const previous = run.hidzuEpisode;
  const incoming = episode.operation!;
  const op = { ...incoming };
  const intercepted = episode.phase === 'captured' && previous?.phase !== 'captured';
  if (intercepted || previous?.operation.livingEyesWitnessed) op.livingEyesWitnessed = true;
  const ep = { ...episode, operation: op };
  let next: Level0RunState = {
    ...run,
    hidzuEpisode: ep,
    player: { position: ep.position, facing: ep.facing },
    safehouse: { ...run.safehouse, insideBoundary: ep.zone === 'street' && operationNear(ep.position, OPERATION_ANCHORS.safehouse, 2) },
    surveillance: {
      level: ep.suspicion > 65 ? 'pursuit' : ep.suspicion > 0 ? 'suspicious' : 'clear',
      directlyObserved: ep.progress.directlyObserved,
      lastKnownPosition: lastReportedPlayerPosition(activeSecurity(ep)) ?? undefined,
    },
  };
  if (op.accepted && ep.zone === 'street') {
    for (const [id, point] of Object.entries(OPERATION_HIDING_ENTRANCES)) {
      if (next.mapKnowledge.discoveredLocationIds.includes(id)) continue;
      const dx = point.x - ep.position.x;
      const dy = point.y - ep.position.y;
      const distance = Math.hypot(dx, dy);
      if (distance < 6 && episodeSightDistance(ep.position, {
        x: dx / (distance || 1), y: dy / (distance || 1),
      }, distance) >= distance - .01) {
        next.mapKnowledge = {
          ...next.mapKnowledge,
          discoveredLocationIds: [...next.mapKnowledge.discoveredLocationIds, id],
        };
      }
    }
  }
  if (next.mission === 'L0_FAILED') {
    refreshOperationObjectives(next);
    return next;
  }
  if (op.cameraHistory !== 'unused' && previous?.operation.cameraHistory === 'unused') {
    record(next, 'camera.loop', op.cameraHistory);
    if (op.cameraHistory === 'traced') next = stress(next, PARANOIA_CHANGE.unaidedLoop, 'camera.loop');
  }
  if (op.borrowedNameState === 'wiped_clean' && previous?.operation.borrowedNameState === 'traced_to_ban') {
    record(next, 'camera.wiped', 'Gate footage erased');
    if (!previous.operation.terminalAccess?.withClue) {
      next = stress(advance(next, UNAIDED_WIPE_MINUTES), PARANOIA_CHANGE.unaidedWipe, 'camera.wiped');
    }
  }
  if (next.mission === 'L0_FAILED') return next;
  if((op.medkits&&!previous?.operation?.medkits)||(ep.phase==='return'&&!op.medkits)){op.medkits=true;next.mission='L0_MEDKITS_SECURED';record(next,'medkits.secured','Case removed from locker');ep.feedback='operation.return';}
  if(op.network.verificationState==='incomplete'&&previous?.operation?.network.verificationState!=='incomplete'){record(next,'verification.incomplete','Left committed verification lane');ep.feedback='operation.incomplete';}
  if(op.network.needleVerified&&!previous?.operation?.network.needleVerified){
    record(next,'needle.verified','Confirmed local mobile verification');next=networkStress(next,'needle.verified',PARANOIA_CHANGE.needleLock,'needle');
  }
  if(next.surveillance.level==='pursuit'&&run.surveillance.level!=='pursuit')next=networkStress(next,'pursuit.start',PARANOIA_CHANGE.pursuit,op.network.witnessedSource??'security.human');
  if (next.mission === 'L0_FAILED') return next;
  if(op.medkits&&ep.progress?.directlyObserved&&(!previous?.operation?.medkits||op.network.sightings.length>(previous?.operation?.network.sightings.length??0))&&!op.events.some(event=>event.id==='cache.witnessed'))record(next,'cache.witnessed','Protected shipment observed outside its locker');
  if (next.worldClock.curfewActive && op.network.blending) {
    op.network = { ...op.network, blending: false };
  }
  const outsideGate = ep.zone === 'street' && !isHidzuRestrictedPoint(ep.position);
  const leftWithCase = op.medkits && previous?.zone === 'street' && isHidzuRestrictedPoint(previous.position);
  if(op.publicAuthorized && outsideGate && (leftWithCase || next.worldClock.curfewActive)){op.publicAuthorized=false;record(next,'public.closed','Delivery access ended on leaving the restricted zone');}
  if(op.departed&&!op.medkits&&(ep.zone === 'warehouse' || isHidzuRestrictedPoint(ep.position)))next.mission='L0_INFILTRATION';
  if(ep.zone === 'street' && isHidzuRestrictedPoint(ep.position)&&op.route==='unentered'&&level0Available('route.service_gap',next.worldClock.currentMinute)&&level0ContactPassed(next,'naila')){op.route='service';record(next,'route.service',next.worldClock.curfewActive?'curfew':'dusk');}
  if(ep.suspicion>65)op.peakNetwork='pursuit';else if(ep.suspicion>0&&op.peakNetwork==='clear')op.peakNetwork='suspicious';
  op.peakParanoia=Math.max(op.peakParanoia,next.paranoia);
  if(intercepted){
    op.interceptions++;ep.feedback='operation.interception';record(next,'interception','Security reached the protagonist');
    next=networkStress(next,'interception.start',PARANOIA_CHANGE.interception,'security.human');op.peakParanoia=Math.max(op.peakParanoia,next.paranoia);
    if (next.mission === 'L0_FAILED') {
      refreshOperationObjectives(next);
      return next;
    }
    return setOperationNode(next,'interception');
  }
  if((ep.progress?.recoveries??0)>(previous?.progress?.recoveries??0)){
    record(next,op.network.blending?'recovery.blend':'recovery.hide','Returned to Clear in a valid physical or social context');
    if(op.peakNetwork==='pursuit')next=applyLevel0DifficultEscapeRelief(next).run;
  }
  refreshOperationObjectives(next);
  // The scene adopts authoritative changes by revision. Nested updates above
  // replace events or network, so checking their references is sufficient.
  if ((Object.keys(op) as (keyof HidzuOperation)[]).some(key => op[key] !== incoming[key])) {
    op.revision++;
  }
  next.worldClock=ep.progress?.conversation?acquirePauseOwner(next.worldClock,'dialogue'):releasePauseOwner(next.worldClock,'dialogue');
  return next;
}
export const operationBeat = (run:Level0RunState,uk:boolean):string => {
  const op=run.hidzuEpisode?.operation;
  if(!op)return '';
  const pair=!op.accepted?["Find Lira at the crossing","Знайди Ліру біля переходу"]:
    !op.departed?["Talk to Ban or Naila","Поговори з Баном або Найлою"]:
    !op.medkits?["Get the insulin out of HIDZU","Винеси інсулін із HIDZU"]:
    !run.completion.medkitsReturned?["Take the insulin back to Lira","Віднеси інсулін Лірі"]:
    !run.completion.transitValidated?["Match the receipt at the safehouse before midnight","Звір квитанцію у сховку до півночі"]:
    ["Receipt matched. Tokyo job done.","Квитанцію звірено. Роботу в Токіо зроблено."];
  return pair[uk?1:0];
};
export const operationTier = (run: Level0RunState): Level0ParanoiaTier => deriveLevel0ParanoiaTier(run.paranoia);
