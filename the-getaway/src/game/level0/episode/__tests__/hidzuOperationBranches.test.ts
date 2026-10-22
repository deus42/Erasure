import {createHidzuOperation,syncOperation,setOperationNode,chooseOperation,operationGate,operationBeat,interactOperation} from '../hidzuOperation';
import {applyClockResult,createInitialLevel0RunState,departLevel0Operation} from '../../runtime/safehouse';
import {getOperationDialogue} from '../hidzuOperationDialogue';
import {jumpWorldClockMinutes} from '../../runtime/worldClock';
import {episodeProgress} from '../hidzuEpisode';
import type {Level0RunState} from '../../runtime/types';
const start=()=>chooseOperation(syncOperation(createInitialLevel0RunState('branch-proof','cover.neighbor'),createHidzuOperation()),'begin');
const choose=(run:Level0RunState,node:Parameters<typeof setOperationNode>[1],id:string)=>chooseOperation(setOperationNode(run,node),id);
const accepted=()=>choose(start(),'lira','accept');
const atMinute=(run:Level0RunState,minute:number)=>applyClockResult(run,jumpWorldClockMinutes(run.worldClock,minute-run.worldClock.currentMinute,run.completion));
const departed=(prepared=accepted())=>{const run=departLevel0Operation(setOperationNode(prepared,null),{x:0,y:0}).run;run.hidzuEpisode!.operation!.departed=true;return run;};
describe('authored operation consequences',()=>{
 it('charges the previewed information cost once, while optional refusals leave the mission viable',()=>{
  let run=accepted();run.abilities.heldAbilityIds=[];const initial=run.worldClock.currentMinute;
  run=choose(run,'lira','read_stakes');expect(run.worldClock.currentMinute).toBe(initial+5);
  expect(chooseOperation(run,'read_stakes').worldClock.currentMinute).toBe(initial+5);
  run=choose(run,'brant','consult');expect(run.worldClock.currentMinute).toBe(initial+20);
  expect(Object.values(run.rpg.gateResolutions).some(v=>v.gateId==='gate.brant_credibility'&&v.path==='costed')).toBe(true);
  run=choose(run,'brant','consult');expect(run.worldClock.currentMinute).toBe(initial+20);
  const none=departed();expect(operationBeat(none,false)).toContain('Recover');
 });
 it('retains a protected Naila contact and explicit departure confirmation without granting the mission item',()=>{
  let run=accepted();run.abilities.heldAbilityIds.push('ability.trace_discipline');
  run=choose(run,'naila','consult');expect(run.paranoia).toBe(0);
  run=choose(run,'safehouse','departure');expect(run.hidzuEpisode?.operation?.node).toBe('departure');
  expect(run.hidzuEpisode?.operation?.departed).toBe(false);expect(run.completion.medkitsReturned).toBe(false);
  const cancelled=chooseOperation(run,'leave');expect(cancelled.hidzuEpisode?.operation?.node).toBeNull();
 });
 it('requires Brant and the public window, rejects manual review, and retains legacy interruption feedback',()=>{
  let missing=atMinute(departed(),1270);
  missing=setOperationNode(missing,'gate');
  expect(chooseOperation(missing,'public_entry')).toEqual(missing);
  expect(chooseOperation(missing,'manual_review')).toEqual(missing);
  expect(getOperationDialogue(missing,false)!.choices.some(c=>c.id==='manual_review')).toBe(false);
  let run=departed(choose(accepted(),'brant','consult'));
  const early=setOperationNode(atMinute(run,1259),'gate');
  expect(chooseOperation(early,'public_entry')).toEqual(early);
  run=choose(atMinute(run,1270),'gate','public_entry');
  expect(run.worldClock.currentMinute).toBe(1280);
  expect(run.hidzuEpisode?.operation?.network.verificationSeconds).toBeNull();
  expect(run.hidzuEpisode?.operation?.network.verificationState).toBe('accepted');
  expect(run.hidzuEpisode?.operation?.publicAuthorized).toBe(true);
  const late=setOperationNode(atMinute(departed(choose(accepted(),'brant','consult')),1320),'gate');
  expect(chooseOperation(late,'public_entry')).toEqual(late);
  const interrupted=JSON.parse(JSON.stringify(departed().hidzuEpisode!));interrupted.operation.network.verificationState='incomplete';
  expect(syncOperation(departed(),interrupted).hidzuEpisode?.feedback).toBe('operation.incomplete');
 });
 it('uses a separate study and copy transaction and never grants a copy on inspection',()=>{
  let run=departed();const minute=run.worldClock.currentMinute;
  run=choose(run,'cache','manifest');expect(run.facts.known['fact.cache.manifest_present']).toBeDefined();
  expect(chooseOperation(run,'copy').hidzuEpisode?.operation?.evidence).toBe('unknown');
  run=chooseOperation(run,'study');expect(run.worldClock.currentMinute).toBe(minute+5);expect(run.hidzuEpisode?.operation?.evidence).toBe('manifest_recognized');
  run=chooseOperation(run,'copy');expect(run.worldClock.currentMinute).toBe(minute+10);expect(run.hidzuEpisode?.operation?.evidence).toBe('manifest_copied');
  expect(chooseOperation(run,'copy')).toEqual(run);
 });
 it('uses grounding once, and blending requires its actual schedule, ability and observation state',()=>{
  let run=departed();run.paranoia=25;const minute=run.worldClock.currentMinute;
  run=choose(run,'coffee','ground');expect(run.paranoia).toBe(15);expect(run.worldClock.currentMinute).toBe(minute+10);
  run=choose(run,'coffee','ground');expect(run.worldClock.currentMinute).toBe(minute+10);
  run=choose(run,'shrine','ground');expect(run.paranoia).toBe(5);
  run=choose(run,'blend','blend');expect(run.hidzuEpisode?.operation?.network.blending).toBe(true);
  run.worldClock.curfewActive=true;run=syncOperation(run,run.hidzuEpisode!);expect(run.hidzuEpisode?.operation?.network.blending).toBe(false);
  run.surveillance.directlyObserved=true;expect(choose(run,'blend','blend').hidzuEpisode?.operation?.network.blending).toBe(false);
 });
 it('shows missing systems as NOT MET, records clean access separately and limits the action to one use',()=>{
  let run=atMinute(departed(choose(accepted(),'naila','consult')),1320);expect(operationGate(run,'gate.camera_loop',false).status).toBe('not-met');
  run.abilities.heldAbilityIds.push('ability.terminal_craft','ability.trace_discipline');
  expect(operationGate(run,'gate.camera_loop',false).status).toBe('met');
  run=choose(run,'camera','loop');expect(run.hidzuEpisode?.operation?.cameraStartClean).toBe(true);expect(run.hidzuEpisode?.operation?.cameraStartingSeconds).toBe(0);
  run.hidzuEpisode!.operation!.cameraHistory='clean';run.hidzuEpisode!.operation!.cameraStartingSeconds=null;
  expect(choose(run,'camera','loop').hidzuEpisode?.operation?.cameraStartingSeconds).toBeNull();
 });
 it('offers supported evasion with exact cost and never teleports or resets attention',()=>{
  let run=departed();run.abilities.heldAbilityIds.push('ability.slip_away');run.hidzuEpisode!.operation!.interceptions=2;run.hidzuEpisode!.phase='captured';
  const position=run.hidzuEpisode!.position,minute=run.worldClock.currentMinute;
  run=choose(run,'interception','evade');expect(run.worldClock.currentMinute).toBe(minute+5);expect(run.hidzuEpisode?.position).toEqual(position);expect(run.hidzuEpisode?.suspicion).toBe(65);expect(run.hidzuEpisode?.operation?.network.escapeGrace).toBe(8);
  const modal=setOperationNode(run,'interception');expect(chooseOperation(modal,'leave')).toBe(modal);
 });
 it('records confirmed local events once and provides factual recovery/debrief states',()=>{
  let run=departed(),ep=JSON.parse(JSON.stringify(run.hidzuEpisode!));ep.phase='return';ep.progress.directlyObserved=true;ep.operation.network.needleVerified=true;ep.operation.network.sightings=[{position:{x:1,y:17},source:'security.human',elapsed:5}];ep.suspicion=80;
  run=syncOperation(run,ep);expect(run.hidzuEpisode?.operation?.medkits).toBe(true);expect(run.hidzuEpisode?.operation?.peakNetwork).toBe('pursuit');
  expect(run.hidzuEpisode?.operation?.events.filter(e=>e.id==='cache.witnessed')).toHaveLength(1);
  ep=JSON.parse(JSON.stringify(run.hidzuEpisode!));ep.progress={...episodeProgress(ep),recoveries:1,directlyObserved:false};ep.suspicion=0;run=syncOperation(run,ep);
  run=choose(run,'lira','handoff');run=choose(run,'safehouse','validate');expect(operationBeat(run,true)).toBeTruthy();
  const debrief=getOperationDialogue(run,true);expect(debrief?.lines.join(' ')).toContain('підтверджена');
  const ended=chooseOperation(run,'end');expect(ended.mission).toBe('L0_COMPLETE');expect(ended.worldClock.pauseOwners).toContain('completion');
 });
 it('resolves nearby interaction anchors and declines invalid/failure actions without changing facts',()=>{
  const run=start();expect(interactOperation(run).hidzuEpisode?.operation?.node).toBe('safehouse');
  run.hidzuEpisode!.position={x:0,y:5};expect(interactOperation(run).hidzuEpisode?.feedback).toBe('operation.no_interaction');
  run.mission='L0_FAILED';expect(interactOperation(run)).toBe(run);expect(chooseOperation(run,'accept')).toBe(run);expect(getOperationDialogue(run,false)).toBeNull();
 });
});

it('resolves an explicit nearby contact over a closer queue and rejects a distant target',()=>{
 const run=accepted();run.hidzuEpisode!.position={x:-3.3,y:-4.1};
 expect(interactOperation(run).hidzuEpisode?.operation?.node).toBe('blend');
 expect(interactOperation(run,'naila').hidzuEpisode?.operation?.node).toBe('naila');
 expect(interactOperation(run,'brant').hidzuEpisode?.operation?.node).toBeNull();
 expect(run.contacts.naila.consulted).toBe(false);
});

it('opens delivery verification beside the visible guard on the public pavement',()=>{
 const run=atMinute(departed(choose(accepted(),'brant','consult')),1270);run.hidzuEpisode!.position={x:-3.6,y:13.3};
 const opened=interactOperation(run);
 expect(opened.hidzuEpisode?.operation?.node).toBe('gate');
 expect(opened.hidzuEpisode?.operation?.publicAuthorized).toBe(false);
 const committed=chooseOperation(opened,'public_entry');
 expect(committed.hidzuEpisode?.operation?.network.verificationSeconds).toBeNull();
 expect(committed.hidzuEpisode?.operation?.publicAuthorized).toBe(true);
 expect(committed.worldClock.currentMinute).toBe(1280);
});

it('publishes a missed interaction so the scene cannot overwrite it with stale blocked feedback',()=>{
 const run=accepted();run.hidzuEpisode!.position={x:0,y:5};run.hidzuEpisode!.feedback='episode.movement_blocked';
 const missed=interactOperation(run);
 expect(missed.hidzuEpisode?.feedback).toBe('operation.no_interaction');
 expect(missed.hidzuEpisode?.operation?.revision).toBe(run.hidzuEpisode!.operation!.revision+1);
 expect(missed.hidzuEpisode?.position).toEqual(run.hidzuEpisode?.position);
});

it('keeps George factual about harmless public visibility and the available next action',()=>{
 const run=departed();run.surveillance.directlyObserved=true;
 const dialogue=getOperationDialogue(setOperationNode(run,'george'),false)!;
 expect(dialogue.lines.join(' ')).toContain('Delivery verification remains available');
 expect(dialogue.lines.join(' ')).toContain('From 21:00 the checkpoint takes deliveries');
 expect(dialogue.lines.join(' ')).not.toContain('Unavailable:');
});

it('does not report scheduled Naila service entry while still on the public frontage',()=>{
 let run=atMinute(departed(choose(accepted(),'naila','consult')),1320);
 run=syncOperation(run,{...run.hidzuEpisode!,position:{x:-3.6,y:13.3}});
 expect(run.mission).toBe('L0_OPERATION_DEPARTED');
 expect(run.hidzuEpisode?.operation?.route).toBe('unentered');
 expect(run.hidzuEpisode?.operation?.events.some(e=>e.id==='route.service')).toBe(false);
 run=syncOperation(run,{...run.hidzuEpisode!,position:{x:1,y:14}});
 expect(run.mission).toBe('L0_INFILTRATION');
 expect(run.hidzuEpisode?.operation?.route).toBe('service');
 expect(run.hidzuEpisode?.operation?.events.filter(e=>e.id==='route.service')).toHaveLength(1);
});
