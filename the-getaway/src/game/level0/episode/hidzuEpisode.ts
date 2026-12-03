import { getZoneGeometry, type EpisodeZoneId } from './zoneRegistry';
import { WAREHOUSE_ANCHORS, WAREHOUSE_PATROL_SECONDS, warehouseGuardPose } from './warehouseGeometry';
export { warehouseGuardPose } from './warehouseGeometry';
import { LEVEL0_DIALOGUE_COPY } from '../../../content/levels/level0/dialogueCopy';
import { INTERCEPTION_RADIUS, zoneCameraPoses, observeHidzuNetwork, type HidzuEveningConditions } from './hidzuNetwork';
import type { WorldPoint } from '../layout/types';
import { AUGUST_ANCHORS, AUGUST_POST, inAlleyCover, inQueue, onApron } from './augustGeometry';
import {
  COVER_SIGHT_RANGE, createInitialTacticalState, DISTRACTION_COOLDOWN_SECONDS, DISTRACTION_DURATION_SECONDS,
  DISTRACTION_HEARING_RANGE, DISTRACTION_VISUAL_RADIUS, edgeDistanceSquared, GUARD_INVESTIGATE_SPEED,
  isPointInTacticalCover, MAX_THROW_RANGE, MOVE_SPEED, moveWithPolygonSlide, nearestWalkableTarget,
  SNEAK_SIGHT_RANGE, UMBRELLA_SPEED_FACTOR, type TacticalState,
} from './steering';
import { isPointInPolygon } from '../layout/validator';

export const HIDZU_EPISODE_VERSION = 'hidzu-evening-2026-11-28';
export const LATCH_SECONDS = { calm: 3.5, tense: 4, on_edge: 5.5 } as const;
export const CAMERA_LOOP_SECONDS = 15;
export const CAMERA_ACCESS_SECONDS = { withClue: 2, withoutClue: 3.5 } as const;
export const WIPE_HOLD_SECONDS = { withClue: 2.5, withoutClue: 4.5 } as const;
export const WIPE_LOOP_SECONDS = 10;
export const UNAIDED_WIPE_MINUTES = 5;
export interface TerminalAccess {
  action: 'loop' | 'wipe';
  withClue: boolean;
  seconds: number;
}
export const terminalAccessSeconds = (action: TerminalAccess['action'], withClue: boolean): number => {
  const durations = action === 'wipe' ? WIPE_HOLD_SECONDS : CAMERA_ACCESS_SECONDS;
  return withClue ? durations.withClue : durations.withoutClue;
};
export interface EpisodeProgress {
  historyRecorded: boolean;
  conversation: 'operation' | null;
  extractionSeconds: number | null;
  latchDuration: number;
  routeKnown: boolean;
  patrolKnown: boolean;
  directlyObserved: boolean;
  wasDetected: boolean;
  recoveries: number;
  interruptions: number;
  attempt: number;
}
// OPEN-SUR-003: reversible episode-local search/recovery tuning.
export const EPISODE_SEARCH_SECONDS = 8;
// The patrol faces away from the mouth throughout its outbound walk and bay inspection.
export const EPISODE_PATROL_CYCLE_SECONDS = 26;
export const PATROL_BLIND_SECONDS = 9;
const PATROL_LEAVE_MOUTH_SECONDS = 12;
const PATROL_WALK_TO_BAY_SECONDS = 4;
export const EPISODE_PURSUIT_RECOVERY_SECONDS = 4;
export const EPISODE_SUSPICIOUS_RECOVERY_SECONDS = 3;
export interface EpisodeSecurity {
  mode: 'patrol' | 'investigate' | 'return';
  patrolSeconds: number;
  facing: WorldPoint;
  lastSeen: WorldPoint | null;
  // The patrol investigates a sound locally. Other observers retain their last visual report.
  lastReportBeforeToken?: WorldPoint | null;
  searchRemaining: number;
  recoverySeconds: number;
}
export type EpisodePhase = 'approach' | 'infiltrate' | 'return' | 'complete' | 'captured';
export const BREAKER_BLACKOUT_SECONDS = 8;
export const BREAKER_COOLDOWN_SECONDS = 15;
export const EMERGENCY_EXIT_SPILL_SECONDS = 30;

export interface WarehouseState {
  guardPosition: WorldPoint;
  security: EpisodeSecurity;
  breakerBlackoutUntil: number;
  breakerCooldownUntil: number;
  breakerUses: number;
  emergencyExitSpillUntil: number;
  enteredVia: 'public' | 'service' | null;
}

export function createInitialWarehouseState(): WarehouseState {
  const { position, facing } = warehouseGuardPose(0);
  return {
    guardPosition: position, security: { mode: 'patrol', patrolSeconds: 0, facing,
      lastSeen: null, searchRemaining: 0, recoverySeconds: 0 },
    breakerBlackoutUntil: 0, breakerCooldownUntil: 0, breakerUses: 0, emergencyExitSpillUntil: 0, enteredVia: null,
  };
}

export interface HidzuEpisodeState {
  zone: EpisodeZoneId;
  warehouse: WarehouseState;
  operation: import('./hidzuOperation').HidzuOperation;
  version: typeof HIDZU_EPISODE_VERSION;
  phase: EpisodePhase;
  position: WorldPoint;
  facing: WorldPoint;
  suspicion: number;
  elapsed: number;
  contactSpoken: boolean;
  gateChecked: boolean;
  feedback: string;
  guardPosition: WorldPoint;
  progress: EpisodeProgress;
  security: EpisodeSecurity;
  tactical: TacticalState;
}
const INITIAL_PROGRESS: EpisodeProgress = {
  historyRecorded: true,
  conversation: null, extractionSeconds: null, latchDuration: LATCH_SECONDS.calm, routeKnown: false, patrolKnown: false,
  directlyObserved: false, wasDetected: false, recoveries: 0, interruptions: 0, attempt: 1,
};
export const lastReportedPlayerPosition = (security: EpisodeSecurity): WorldPoint | null =>
  security.lastReportBeforeToken === undefined ? security.lastSeen : security.lastReportBeforeToken;

function finishTokenInvestigation(security: EpisodeSecurity): void {
  security.lastSeen = lastReportedPlayerPosition(security);
  delete security.lastReportBeforeToken;
}

export function clearSoundInvestigation(saved: EpisodeSecurity, suspicion: number): EpisodeSecurity {
  if (saved.lastReportBeforeToken === undefined) return saved;
  const security = { ...saved };
  finishTokenInvestigation(security);
  if (suspicion === 0 || !security.lastSeen) {
    security.mode = 'return';
    security.searchRemaining = 0;
  }
  return security;
}

/** Saves retain consequences, but never reopen a modal or finish an unattended action. */
export const resumeHidzuEpisode = (state: HidzuEpisodeState): HidzuEpisodeState => {
  const progress = state.progress;
  const interrupted = progress.extractionSeconds !== null || state.operation.terminalAccess !== null;
  const captured = state.phase === 'captured';
  return {
    ...state,
    tactical: { ...state.tactical, inCover: false, distractionCooldown: 0, activeDistraction: null },
    security: clearSoundInvestigation(state.security, state.suspicion),
    warehouse: { ...state.warehouse, security: clearSoundInvestigation(state.warehouse.security, state.suspicion) },
    feedback: interrupted ? 'episode.interrupted' : state.feedback,
    operation: {
      ...state.operation, terminalAccess: null, node: captured ? 'interception' : null,
      network: { ...state.operation.network, cameraExposure: {}, closeGuardSeconds: 0 },
    },
    progress: {
      ...progress, conversation: captured ? 'operation' : null, extractionSeconds: null,
      interruptions: progress.interruptions + Number(interrupted),
    },
  };
};
export const EPISODE_SPAWN = AUGUST_POST.spawn;
export const EPISODE_CONTACT = AUGUST_ANCHORS.brant;
export const EPISODE_SECURITY = AUGUST_POST.fixedGuard;
export const EPISODE_CACHE = WAREHOUSE_ANCHORS.lockerLot041;
export const EPISODE_TRANSIT = [AUGUST_POST.commuter, AUGUST_ANCHORS.naila];

const distance = (a: WorldPoint, b: WorldPoint): number => Math.hypot(a.x - b.x, a.y - b.y);

function touches(point: WorldPoint, polygon: WorldPoint[], radius: number): boolean {
  if (isPointInPolygon(point, polygon)) return true;
  return polygon.some((a, i) => edgeDistanceSquared(point, a, polygon[(i + 1) % polygon.length]) < radius * radius);
}

export const episodeGateOccupied = (p: WorldPoint, radius = .22): boolean =>
  touches(p, AUGUST_POST.publicMouth.polygon, radius);

export function episodeWalkable(p: WorldPoint, radius = .22, publicAuthorized = false, serviceGapOpen = false): boolean {
  return zoneWalkable('street', p, radius, publicAuthorized, serviceGapOpen);
}

export const warehouseWalkable = (p: WorldPoint, radius = .22): boolean => zoneWalkable('warehouse', p, radius);

export function zoneWalkable(zone: EpisodeZoneId, p: WorldPoint, radius = .22, publicAuthorized = false, serviceGapOpen = false): boolean {
  const { floor, footprints } = getZoneGeometry(zone);
  return floor.some(({ polygon }) => isPointInPolygon(p, polygon)) &&
    !footprints.some(({ polygon }) => touches(p, polygon, radius)) &&
    (zone !== 'street' || publicAuthorized || !episodeGateOccupied(p, radius)) &&
    (zone !== 'street' || serviceGapOpen || !touches(p, AUGUST_POST.serviceMouth.polygon, radius));
}

export const guardPose = (seconds: number): { position: WorldPoint; facing: WorldPoint } => {
  const phase = seconds % EPISODE_PATROL_CYCLE_SECONDS;
  const { patrolNear, patrolFar } = AUGUST_POST;
  const away = directionTo(patrolNear, patrolFar, { x: 0, y: 1 });
  const toward = { x: -away.x, y: -away.y };
  // Check the service mouth, walk the apron, inspect the bay, then return.
  const leave = PATROL_LEAVE_MOUTH_SECONDS;
  const reachBay = leave + PATROL_WALK_TO_BAY_SECONDS;
  const returnFromBay = leave + PATROL_BLIND_SECONDS;
  if (phase < leave) return { position: patrolNear, facing: toward };
  const returning = phase >= returnFromBay;
  const fraction = returning ? 1 - (phase - returnFromBay) / (EPISODE_PATROL_CYCLE_SECONDS - returnFromBay)
    : Math.min(1, (phase - leave) / (reachBay - leave));
  return {
    position: { x: patrolNear.x + (patrolFar.x - patrolNear.x) * fraction, y: patrolNear.y + (patrolFar.y - patrolNear.y) * fraction },
    facing: returning ? toward : away,
  };
};
export const episodeGuardPose = (state: HidzuEpisodeState): {position: WorldPoint; facing: WorldPoint} => ({
  position: state.guardPosition,
  facing: state.security.facing,
});
const directionTo = (from: WorldPoint, to: WorldPoint, fallback: WorldPoint): WorldPoint => {
  const d = distance(from, to);
  return d > .001 ? {x:(to.x-from.x)/d,y:(to.y-from.y)/d} : fallback;
};
export const activeSecurity = (state: HidzuEpisodeState): EpisodeSecurity =>
  state.zone === 'warehouse' ? state.warehouse.security : state.security;
export const episodeActiveGuardPose = (state: HidzuEpisodeState) => state.zone === 'warehouse'
  ? { position: state.warehouse.guardPosition, facing: state.warehouse.security.facing } : episodeGuardPose(state);
export const zoneCameraDisabled = (state: HidzuEpisodeState, time = state.elapsed): boolean =>
  state.operation.cameraUntil > time || (state.zone === 'warehouse' && state.warehouse.breakerBlackoutUntil > time);
const streetGuardCanStand = (point: WorldPoint): boolean => onApron(point) && episodeWalkable(point, .22, true, true);
const guardStand = (zone: EpisodeZoneId) => zone === 'warehouse' ? warehouseWalkable : streetGuardCanStand;

const moveGuard = (from: WorldPoint, to: WorldPoint, dt: number, zone: EpisodeZoneId): WorldPoint =>
  moveWithPolygonSlide(from, directionTo(from, to, { x: 0, y: 0 }),
    Math.min(GUARD_INVESTIGATE_SPEED * dt, distance(from, to)), guardStand(zone), getZoneGeometry(zone).slidePolygons);

export function toggleStreetEquipment(state: HidzuEpisodeState, command: 'toggle-sneak' | 'toggle-umbrella'): HidzuEpisodeState {
  const { tactical } = state;
  if (command === 'toggle-sneak') {
    return { ...state, tactical: { ...tactical, stance: tactical.stance === 'walk' ? 'sneak' : 'walk', inCover: false } };
  }
  if (state.zone === 'warehouse') return { ...state, feedback: 'tactical.umbrella_indoors', tactical: { ...tactical, umbrellaOpen: false } };
  if (!tactical.umbrellaOwned) return state;
  if (state.progress.extractionSeconds !== null || state.operation.terminalAccess !== null) {
    return { ...state, feedback: 'tactical.umbrella_hands_busy', tactical: { ...tactical, umbrellaOpen: false } };
  }
  const umbrellaOpen = !tactical.umbrellaOpen;
  return { ...state, feedback: umbrellaOpen ? 'tactical.umbrella_opened' : 'tactical.umbrella_folded',
    tactical: { ...tactical, umbrellaOpen } };
}

export const canThrowTokenAt = (origin: WorldPoint, target: WorldPoint, zone: EpisodeZoneId = 'street'): boolean =>
  distance(origin, target) <= MAX_THROW_RANGE && zoneWalkable(zone, target, .15, true, true);

export function triggerTokenDistraction(state: HidzuEpisodeState, target: WorldPoint): HidzuEpisodeState | null {
  const { tactical } = state;
  const guardPosition = episodeActiveGuardPose(state).position;
  if (tactical.distractionsLeft <= 0 || tactical.distractionCooldown > 0 || !canThrowTokenAt(state.position, target, state.zone)) {
    return null;
  }
  let security = activeSecurity(state);
  if (state.suspicion <= 65 && distance(guardPosition, target) <= DISTRACTION_HEARING_RANGE) {
    security = {
      ...security, mode: 'investigate', lastReportBeforeToken: lastReportedPlayerPosition(security),
      lastSeen: nearestWalkableTarget(target, guardPosition, guardStand(state.zone)),
      searchRemaining: DISTRACTION_DURATION_SECONDS, facing: directionTo(guardPosition, target, security.facing),
    };
  }
  return {
    ...state, ...(state.zone === 'warehouse' ? { warehouse: { ...state.warehouse, security } } : { security }),
    feedback: 'tactical.distraction_thrown',
    tactical: {
      ...tactical, distractionsLeft: tactical.distractionsLeft - 1, distractionCooldown: DISTRACTION_COOLDOWN_SECONDS,
      activeDistraction: { position: { ...target }, remaining: DISTRACTION_DURATION_SECONDS,
        radius: DISTRACTION_VISUAL_RADIUS, source: 'token' },
    },
  };
}

export const createHidzuEpisode = (operation: HidzuEpisodeState['operation']): HidzuEpisodeState => ({
  zone: 'street', warehouse: createInitialWarehouseState(),
  version: HIDZU_EPISODE_VERSION, phase: 'approach', position: { ...EPISODE_SPAWN },
  facing: directionTo(EPISODE_SPAWN, AUGUST_ANCHORS.lira, { x: 0, y: 1 }),
  progress: { ...INITIAL_PROGRESS, conversation: 'operation' }, suspicion: 0, elapsed: 0,
  contactSpoken: false, gateChecked: false, feedback: 'operation.intro', guardPosition: guardPose(0).position,
  security: {
    mode: 'patrol', patrolSeconds: 0, facing: guardPose(0).facing,
    lastSeen: null, searchRemaining: 0, recoverySeconds: 0,
  },
  operation, tactical: createInitialTacticalState(),
});
export const SIGHT_RANGE = 6.4;
export const SIGHT_MIN_DOT = .55;

/** Analytic line of sight against the same source ground contours as collision. */
export const episodeSightDistance = (origin: WorldPoint, direction: WorldPoint, range = SIGHT_RANGE): number =>
  zoneSightDistance('street', origin, direction, range);
export const zoneSightDistance=(zone: EpisodeZoneId,origin:WorldPoint,direction:WorldPoint,range=SIGHT_RANGE):number=>{
  let nearest=range;
  for(const {polygon} of getZoneGeometry(zone).footprints)for(let i=0;i<polygon.length;i++){
    const a=polygon[i],b=polygon[(i+1)%polygon.length],ex=b.x-a.x,ey=b.y-a.y;
    const det=direction.x*ey-direction.y*ex;if(Math.abs(det)<1e-8)continue;
    const dx=a.x-origin.x,dy=a.y-origin.y;
    const t=(dx*ey-dy*ex)/det,u=(dx*direction.y-dy*direction.x)/det;
    if(t>0&&t<nearest&&u>=0&&u<=1)nearest=t;
  }
  return nearest;
};
export function guardSightRange(tactical: TacticalState): number {
  if (tactical.stance === 'walk') return SIGHT_RANGE;
  return tactical.inCover ? COVER_SIGHT_RANGE : SNEAK_SIGHT_RANGE;
}

export const umbrellaShieldsFromCameras = (state: HidzuEpisodeState): boolean =>
  state.tactical.umbrellaOpen && state.progress.extractionSeconds === null && state.operation.terminalAccess === null;

export const guardSeesPlayer = (player:WorldPoint,guard:WorldPoint,facing:WorldPoint,range = SIGHT_RANGE, zone: EpisodeZoneId = 'street'):boolean => {
  const d=distance(player,guard);if(d>range)return false;if(d<.01)return true;
  const direction={x:(player.x-guard.x)/d,y:(player.y-guard.y)/d};
  if(direction.x*facing.x+direction.y*facing.y<SIGHT_MIN_DOT)return false;
  return zoneSightDistance(zone,guard,direction,d)>=d;
};

export function stepHidzuEpisode(state:HidzuEpisodeState,input:WorldPoint,seconds:number,conditions:HidzuEveningConditions={needleActive:false,serviceGapOpen:false}):HidzuEpisodeState {
  const progress = {...state.progress};
  if(state.phase==='captured'||state.phase==='complete'||progress.conversation)return state;
  const dt=Math.min(.05,Math.max(0,seconds));const length=Math.hypot(input.x,input.y);
  const velocity=length>.01?{x:input.x/length,y:input.y/length}:{x:0,y:0};
  const tactical = { ...state.tactical };
  if (progress.extractionSeconds !== null || state.operation.terminalAccess !== null) tactical.umbrellaOpen = false;
  const speed = MOVE_SPEED[tactical.stance] * (tactical.umbrellaOpen ? UMBRELLA_SPEED_FACTOR : 1);
  const indoors = state.zone === 'warehouse';
  const sight = (origin: WorldPoint, direction: WorldPoint, range: number) => zoneSightDistance(state.zone, origin, direction, range);
  const sees = (p: WorldPoint, eye: WorldPoint, facing: WorldPoint, range?: number) => guardSeesPlayer(p, eye, facing, range, state.zone);
  const allowGate = state.operation.publicAuthorized || episodeGateOccupied(state.position);
  const p = moveWithPolygonSlide(state.position, velocity, speed * dt,
    point => zoneWalkable(state.zone, point, .22, allowGate, conditions.serviceGapOpen), getZoneGeometry(state.zone).slidePolygons);
  tactical.distractionCooldown = Math.max(0, tactical.distractionCooldown - dt);
  if (tactical.activeDistraction) {
    const remaining = tactical.activeDistraction.remaining - dt;
    tactical.activeDistraction = remaining > 1e-8 ? { ...tactical.activeDistraction, remaining } : null;
  }
  const elapsed=state.elapsed+dt;
  const security = { ...activeSecurity(state) };
  const pose = indoors ? warehouseGuardPose : guardPose;
  let guard = episodeActiveGuardPose(state);
  if (security.mode === 'patrol') {
    security.patrolSeconds = (security.patrolSeconds + dt) % (indoors ? WAREHOUSE_PATROL_SECONDS : EPISODE_PATROL_CYCLE_SECONDS);
    guard = pose(security.patrolSeconds);
  } else {
    const target = security.mode === 'return' ? pose(security.patrolSeconds).position : security.lastSeen;
    if (target) {
      const position = moveGuard(guard.position,target,dt,state.zone);
      let facing = directionTo(position,target,guard.facing);
      if (security.mode === 'investigate' && distance(position,target) < .15) {
        const angle = Math.atan2(guard.facing.y,guard.facing.x) + dt*.8;
        facing = {x:Math.cos(angle),y:Math.sin(angle)};
      }
      guard = {position,facing};
      if (security.mode === 'return' && distance(position,target) < .001) {
        security.mode = 'patrol'; guard = pose(security.patrolSeconds);
      }
    }
  }
  const umbrellaBlocksCameras = umbrellaShieldsFromCameras(state);
  if (tactical.stance === 'sneak') {
    const observers = indoors ? [guard.position] : [guard.position, EPISODE_SECURITY];
    if (!umbrellaBlocksCameras && !zoneCameraDisabled(state, elapsed)) {
      observers.push(...zoneCameraPoses(state.zone, elapsed).map(camera => camera.position));
    }
    if (!indoors && conditions.needleActive) observers.push(state.operation.network.needlePosition);
    tactical.inCover = isPointInTacticalCover(p, tactical.stance, observers, sight, state.zone);
  } else tactical.inCover = false;
  const range = guardSightRange(tactical);
  const patrolSees = sees(p, guard.position, guard.facing, range);
  const officerSees = !indoors && sees(p, EPISODE_SECURITY, AUGUST_POST.publicFacing, range);
  const closeGuardSees = (patrolSees && distance(p, guard.position) < INTERCEPTION_RADIUS) ||
    (officerSees && distance(p, EPISODE_SECURITY) < INTERCEPTION_RADIUS);
  const humanSees = patrolSees || officerSees;
  const operation = { ...state.operation };
  const moving = length > .01;
  let feedback = state.feedback;
  if (progress.extractionSeconds !== null && moving) {
    progress.extractionSeconds = null;
    progress.interruptions++;
    feedback = 'episode.interrupted';
  }
  const access = operation.terminalAccess;
  const observation = observeHidzuNetwork({
    zone: state.zone, network: operation.network, player: p, dt, elapsed, suspicion: state.suspicion,
    publicAuthorized: operation.publicAuthorized, emptyTag: operation.borrowedNameState === 'unused',
    handling: progress.extractionSeconds !== null, medkits: operation.medkits && !conditions.medkitsReturned,
    usingTerminal: access !== null && !moving, cameraLoopActive: zoneCameraDisabled(state, elapsed),
    umbrellaBlocksCameras, sneaking: tactical.stance === 'sneak',
    humanSees, closeGuardSees, lastSeen: lastReportedPlayerPosition(security), sees,
  }, conditions);
  if (access) {
    if (moving || (access.action === 'wipe' && (humanSees || observation.suspicion > 0))) {
      operation.terminalAccess = null;
      progress.interruptions++;
      feedback = 'episode.interrupted';
    } else {
      const seconds = access.seconds + dt;
      if (seconds < terminalAccessSeconds(access.action, access.withClue) - 1e-8) {
        operation.terminalAccess = { ...access, seconds };
      } else {
        operation.terminalAccess = null;
        if (access.action === 'wipe') {
          operation.borrowedNameState = 'wiped_clean';
          operation.cameraUntil = elapsed + WIPE_LOOP_SECONDS;
          feedback = 'operation.wiped';
        } else {
          operation.cameraHistory = access.withClue ? 'clean' : 'traced';
          operation.cameraUntil = elapsed + CAMERA_LOOP_SECONDS;
          feedback = 'operation.camera';
        }
      }
    }
  }
  operation.network = observation.network;
  if (observation.humanWitnessed) operation.livingEyesWitnessed = true;
  const visible = observation.visible;
  let suspicion = observation.suspicion;
  const noticed = observation.noticed;
  if(operation.network.needleMode!==state.operation?.network.needleMode){
    if(operation.network.needleMode==='dispatch')feedback='operation.needle_dispatch';
    if(operation.network.needleMode==='verify')feedback='operation.needle_verify';
  }
  progress.directlyObserved=visible;
  progress.wasDetected=progress.wasDetected||noticed;
  if (noticed) {
    delete security.lastReportBeforeToken;
    security.mode = 'investigate'; security.lastSeen = {...p};
    security.searchRemaining = EPISODE_SEARCH_SECONDS; security.recoverySeconds = 0;
    guard.facing = directionTo(guard.position,p,guard.facing);
    if (!state.progress?.directlyObserved || state.suspicion === 0) feedback = 'episode.seen';
  } else if (security.mode === 'investigate' || suspicion > 0) {
    const remaining = security.searchRemaining - dt;
    security.searchRemaining = remaining > 1e-8 ? remaining : 0;
  }
  if (!noticed && suspicion > 0) {
    if (state.progress?.directlyObserved) feedback = 'episode.searching';
    const d = distance(p,guard.position);
    const solidCover = d > .001 && sight(guard.position,directionTo(guard.position,p,guard.facing),d) < d-.01;
    const blending = operation.network.blending && inQueue(p);
    const covered = tactical.inCover || (!indoors && inAlleyCover(p) && (solidCover || d > SIGHT_RANGE)) || blending;
    // Looking away or crossing a line is not cover. Recovery uses the same solid geometry as sight.
    if (covered && !visible && security.searchRemaining === 0) {
      security.recoverySeconds += dt; feedback = 'episode.recovering';
      const required = suspicion > 65 ? EPISODE_PURSUIT_RECOVERY_SECONDS : EPISODE_SUSPICIOUS_RECOVERY_SECONDS;
      if (security.recoverySeconds >= required-1e-8) {
        security.recoverySeconds = 0;
        suspicion = suspicion > 65 ? 65 : 0;
        if (suspicion === 0) {
          progress.recoveries++; security.lastSeen = null; feedback = 'episode.hidden';
        }
      }
    } else security.recoverySeconds = 0;
    if (!covered && security.searchRemaining === 0 && security.mode === 'investigate') feedback = 'episode.cover_needed';
  }
  if (security.mode === 'investigate' && security.searchRemaining === 0) {
    security.mode = 'return';
    finishTokenInvestigation(security);
    if (suspicion === 0) security.lastSeen = null;
  }
  security.facing = guard.facing;
  // GDR-INT-002: observation can raise pressure during a committed action, but
  // interception resolves after its declared result, never instead of it.
  const committed = state.progress.extractionSeconds !== null || access !== null ||
    state.operation.network.verificationSeconds !== null;
  const patrolInReach = visible && distance(p, guard.position) < INTERCEPTION_RADIUS;
  const emptyTagChallenge = (indoors || onApron(p)) && operation.borrowedNameState === 'unused' && closeGuardSees;
  const intercepted = !committed && suspicion > 65 && (patrolInReach || emptyTagChallenge) &&
    operation.network.escapeGrace === 0;
  let phase:EpisodePhase=intercepted?'captured':state.phase;
  if(phase==='captured'){
    feedback='episode.captured';progress.extractionSeconds=null;
  }else if(progress.extractionSeconds!==null){
    progress.extractionSeconds+=dt;
    if(progress.extractionSeconds>=progress.latchDuration-1e-8){
      phase='return';feedback='episode.cache';progress.extractionSeconds=null;
      operation.medkits=true;
    }
  }
  if (operation.borrowedNameState === 'signed_in' && observation.theftCaptured) {
    operation.borrowedNameState = 'traced_to_ban';
    if (phase !== 'captured') feedback = 'operation.trace';
  }
  return {...state,operation,tactical,position:p,facing:length>.01?velocity:state.facing,elapsed,suspicion,phase,feedback,progress,
    ...(indoors ? { warehouse: { ...state.warehouse, guardPosition: guard.position, security } } : { guardPosition: guard.position, security })};
}

export const EPISODE_COPY:Record<string,{en:string;uk:string}>={
  'tactical.umbrella_indoors': { en: 'No rain in here.', uk: 'Тут дощу немає.' },
  'warehouse.entered_public': { en: 'Receiving bay.', uk: 'Зона приймання.' },
  'warehouse.entered_service': { en: 'Service entrance.', uk: 'Службовий вхід.' },
  'warehouse.exit_public': { en: 'Back in the loading yard.', uk: 'Ви у дворі приймання.' },
  'warehouse.exit_service': { en: 'Back at the service hatch.', uk: 'Ви біля службового входу.' },
  'warehouse.exit_emergency': { en: 'The exit opens into the alley.', uk: 'Двері ведуть у провулок.' },
  'warehouse.emergency_spill': { en: 'Street patrol alerted. Stay in cover.', uk: 'Вуличний патруль попереджено. Залишайтеся в укритті.' },
  'warehouse.breaker_tripped': { en: 'Power cut for eight seconds.', uk: 'Живлення вимкнено на вісім секунд.' },
  'warehouse.breaker_cooldown': { en: 'The breaker is resetting.', uk: 'Щиток ще перезавантажується.' },
  'warehouse.cooler_empty': { en: 'You already took lot 041.', uk: 'Партію 041 уже забрано.' },
  'warehouse.cooler_watched': { en: 'Wait for the camera and the guard to look away.', uk: 'Дочекайтеся, поки камера й охоронець відвернуться.' },
  'operation.depart_first': { en: 'Speak to a contact before using this device.', uk: 'Спершу поговоріть зі зв’язковим.' },
  'operation.camera_early': { en: 'The terminal comes online at 21:00.', uk: 'Термінал запрацює о 21:00.' },
  'operation.camera_used': { en: 'The loop has already been used.', uk: 'Повтор запису вже використано.' },
  'operation.watched_blocked': { en: 'Someone is watching the terminal.', uk: 'За терміналом стежать.' },
  'tactical.distraction_thrown': { en: 'Token thrown.', uk: 'Жетон кинуто.' },
  'tactical.umbrella_opened': { en: 'Umbrella open.', uk: 'Парасольку розкрито.' },
  'tactical.umbrella_folded': { en: 'Umbrella folded.', uk: 'Парасольку складено.' },
  'tactical.umbrella_hands_busy': { en: 'Your hands are busy.', uk: 'Руки зайняті.' },
  'operation.escape': {
    en: `George: ${LEVEL0_DIALOGUE_COPY['interception.escape.george'].en}`,
    uk: `Джордж: ${LEVEL0_DIALOGUE_COPY['interception.escape.george'].uk}`,
  },
  'operation.cache_approach':{en:'George: Move up to the locker latch. Click Service locker to approach it; the entrance remains watched.',uk:'Джордж: Натисни на шафку, щоб підійти до засувки. Біля входу тебе можуть побачити.'},
  'operation.needle_dispatch':{en:'George: Needle is approaching the last reported position. Break its sightline; it does not know an unseen route.',uk:'Джордж: Needle летить туди, де тебе востаннє бачили. Зникни з поля зору.'},
  'operation.needle_verify':{en:'George: Needle is verifying you. Two seconds of direct observation confirms Pursuit. Get behind solid cover.',uk:'Джордж: Needle сканує тебе. Сховайся за укриттям, поки не ввімкнули погоню.'},
  'operation.trace': {
    en: LEVEL0_DIALOGUE_COPY['identity.trace.cue'].en,
    uk: 'Джордж: На записі тепер ім’я Бана. Йди або зітри запис на терміналі.',
  },
  'operation.wiped': LEVEL0_DIALOGUE_COPY['identity.wiped'],
  'operation.camera_start':{en:'George: Stay still while the terminal connects. Move or press E to cancel.',uk:'Джордж: Не рухайся, термінал підключається. Щоб перервати зв’язок, відійди або натисни E.'},
  'operation.verifying':{en:'Security: Stay in the pedestrian lane for three seconds. Leaving now creates Suspicious; it does not authorize entry.',uk:'Охорона: Залишайтеся в смузі перевірки ще три секунди. Якщо вийдете, пост вас не пропустить.'},
  'operation.incomplete':{en:'George: Verification was left incomplete. Security is suspicious. Break observation and reach cover.',uk:'Джордж: Ти вийшов зі смуги зарано. Охорона придивляється. Знайди укриття.'},
  'operation.blending':{en:'George: Hold your place in the queue. Attention only clears while you remain unobserved in this context.',uk:'Джордж: Стій у черзі. Коли охорона відвернеться, загубишся серед людей.'},
  'operation.curfew':{en:'George: The gate is closed. The service gap is still open with Naila’s map.',uk:'Джордж: Пост уже зачинено. Схема Найли ще проведе тебе службовим проходом.'},
  'operation.interception':{en:'Security intercepted you. Read the available responses and their costs.',uk:'Тебе зупинила охорона. Виріши, що відповісти.'},
  'operation.captured':{en:'Identity confirmed. Restart Attempt restores your recorded departure.',uk:'Особу підтверджено. Можеш почати знову з моменту виходу.'},
  'operation.intro':{en:'George: Lira is beside the crossing. Hear her offer before heading toward HIDZU.',uk:'Джордж: Ліра біля переходу. Вислухай її, перш ніж іти до HIDZU.'},
  'operation.prepare':{en:'George: Naila waits by the transit shelter; Ban is on the frontage. Speak to either contact or head to the checkpoint.',uk:'Джордж: Найла біля зупинки, Бан біля фасаду. Поговори з кимось із них або йди на пост.'},
  'operation.naila':{en:'George: Naila’s topology and Cold Iron warning are recorded. Her topology enables safehouse research.',uk:'Джордж: Маєш схему Найли й попередження про Cold Iron. У сховку зможеш розібратися зі схемою.'},
  'operation.brant':{en:'George: Ban’s delivery protocol and service route are recorded. Public processing ends at 22:00.',uk:'Джордж: Бан пояснив, як приймають доставки, і показав службовий обхід. Пост працює до 22:00.'},
  'operation.return':{en:'George: The medkits are with you. Lose attention and hand them to Lira at the crossing.',uk:'Джордж: Коробка в тебе. Відірвися від охорони й віднеси її Лірі на перехід.'},
  'operation.transit':{en:'George: Lira issued the credential. Validate it at the safehouse terminal before midnight.',uk:'Джордж: Квитанція Ліри в тебе. До півночі звір її з витягом на терміналі у сховку.'},
  'operation.complete':{en:'George: Medicine delivered. Outbound credential validated. The Tokyo operation is complete.',uk:'Джордж: Ліки в Ліри. Розбіжність у відомості зафіксовано.'},
  'operation.public':{en:'Security: Delivery cover accepted. Access does not authorize removal of seized goods.',uk:'Охорона: Доставку зареєстровано. Виносити конфісковане заборонено.'},
  'operation.withdraw':{en:'George: You have a moment to move. Reach physical cover; security still remembers you.',uk:'Джордж: Зараз! Сховайся за огорожею, поки тебе знову не помітили.'},
  'operation.camera':{en:'George: The logistics feed is looping briefly. Other observers are still active.',uk:'Джордж: На камерах поки крутиться той самий запис. Стережися патруля.'},
  'operation.no_interaction':{en:'George: Move close to a contact or terminal, then interact. The current beat names your next objective.',uk:'Джордж: Підійди ближче. Натисни на співрозмовника чи термінал.'},
  'episode.seen':{en:'Security has noticed you. Break the sightline behind the service screen or leave the yard.',uk:'Охорона тебе помітила. Сховайся за службовою огорожею або вийди з двору.'},
  'episode.searching':{en:'George: He is checking where he last saw you. Get behind the service screen and stay out of sight.',uk:'Джордж: Він перевіряє місце, де бачив тебе востаннє. Перечекай за огорожею.'},
  'episode.recovering':{en:'George: The screen hides you. Hold this cover while the attention settles.',uk:'Джордж: За огорожею тебе не видно. Зачекай, поки він заспокоїться.'},
  'episode.cover_needed':{en:'George: He has stopped searching there, but still remembers you. Break his view behind the service screen.',uk:'Джордж: Він уже не шукає там, але пам’ятає тебе. Сховайся за огорожею.'},
  'episode.hidden':{en:'George: He lost you. Wait for the patrol to turn before moving again.',uk:'Джордж: Він тебе загубив. Рушай, коли патруль відвернеться.'},
  'episode.cache':{en:'Medkits secured. Return to the south crossing and press E. Stay out of the patrol’s sight.',uk:'Коробка в тебе. Повернися до Ліри на переході. Оминай патруль.'},
  'episode.extracting':{en:'Opening the service locker. The patrol is still moving. E or movement cancels; the case stays inside.',uk:'Засувка піддається. Рух або E перерве дію. Патруль ще тут.'},
  'episode.interrupted':{en:'You stopped opening the locker. The medkits are still inside. Pick a safer moment and try again.',uk:'Дію перервано. Дочекайся слушної миті й спробуй знову.'},
  'episode.movement_blocked':{en:'The way is blocked. Choose another point along the street or use WASD to move along the edge.',uk:'Далі не пройти. Натисни на вільне місце або обійди перешкоду клавішами WASD.'},
};
