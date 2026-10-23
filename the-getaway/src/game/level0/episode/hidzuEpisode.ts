import { LEVEL0_DIALOGUE_COPY } from '../../../content/levels/level0/dialogueCopy';
import { HIDZU_CAMERA_TERMINAL, observeHidzuNetwork, type HidzuEveningConditions } from './hidzuNetwork';
import type { WorldPoint } from '../layout/types';
import { HIDZU_ACCEPTED_GEOMETRY as geometry } from './hidzuAcceptedGeometry';

export const HIDZU_EPISODE_VERSION = 'hidzu-accepted-2026-10-16';
export const HIDZU_EPISODE_INTERACT = 'hidzu-episode:interact';
export const HIDZU_EPISODE_CHOICE = 'hidzu-episode:choice';
// OPEN-INT-001: reversible six-second extraction trial in the accepted episode.
export const EPISODE_EXTRACTION_SECONDS = 6;
export type EpisodeConversation = 'operation' | 'worker' | 'route' | 'patrol' | 'gate' | 'gate_policy' | 'cache' | 'exit' | 'debrief';
export type EpisodeChoice = 'route' | 'patrol' | 'gate_policy' | 'extract' | 'finish' | 'leave';
export interface EpisodeProgress {
  historyRecorded: boolean;
  conversation: EpisodeConversation | null;
  extractionSeconds: number | null;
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
// Eight seconds facing away at the rear allow the six-second latch and a readable retreat.
export const EPISODE_PATROL_CYCLE_SECONDS = 26;
export const EPISODE_PURSUIT_RECOVERY_SECONDS = 4;
export const EPISODE_SUSPICIOUS_RECOVERY_SECONDS = 3;
export interface EpisodeSecurity {
  mode: 'patrol' | 'investigate' | 'return';
  patrolSeconds: number;
  facing: WorldPoint;
  lastSeen: WorldPoint | null;
  searchRemaining: number;
  recoverySeconds: number;
}
export type EpisodePhase = 'approach' | 'infiltrate' | 'return' | 'complete' | 'captured';
export interface HidzuEpisodeState {
  operation?: import('./hidzuOperation').HidzuOperation;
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
  progress?: EpisodeProgress;
  security?: EpisodeSecurity;
}
const INITIAL_PROGRESS: EpisodeProgress = {
  historyRecorded: true,
  conversation: null, extractionSeconds: null, routeKnown: false, patrolKnown: false,
  directlyObserved: false, wasDetected: false, recoveries: 0, interruptions: 0, attempt: 1,
};
export const episodeProgress = (state: HidzuEpisodeState): EpisodeProgress => state.progress ?? {
  ...INITIAL_PROGRESS, historyRecorded: false, wasDetected: state.suspicion > 0,
};
/** Saves retain consequences, but never reopen a modal or finish an unattended action. */
export const resumeHidzuEpisode = (state: HidzuEpisodeState): HidzuEpisodeState => {
  const progress = episodeProgress(state);
  const interrupted = progress.extractionSeconds !== null || state.operation?.cameraStartingSeconds != null;
  return {...state, feedback: interrupted ? 'episode.interrupted' : state.feedback, ...(state.operation ? {operation:{...state.operation,cameraStartingSeconds:null,node:state.phase==='captured'?'interception':null}} : {}), progress: {
    ...progress, conversation: state.operation&&state.phase==='captured'?'operation':null, extractionSeconds: null,
    interruptions: progress.interruptions + Number(interrupted),
  }};
};
export interface EpisodeRect { x: number; y: number; w: number; h: number }
// The hero starts at the safehouse door: the corner building's street entrance (Deus, 2026-10-19).
export const EPISODE_SPAWN = { x: -3.75, y: 6.3 };
export const EPISODE_CONTACT = { x: -7.59873, y: 3.52697 };
export const EPISODE_GATE = { x: -.2, y: 12.8 };
export const EPISODE_SECURITY = { x: -2.41887, y: 13.11089 };
export const EPISODE_CACHE = { x: 1.1, y: 17.4 };
export const EPISODE_EXIT = { x: 0, y: 0 };
export const EPISODE_TRANSIT = [{x:-5.36744,y:-4.11208},{x:-4.33407,y:-4.01563}];
// Ground-level native facade sections, exported from the accepted scene.
export const EPISODE_FOOTPRINTS = geometry.footprints;
export const EPISODE_BLOCKERS: EpisodeRect[] = [
  {x:-.32,y:10.68,w:.24,h:4.24}, // Physical barrier arm and posts.
  {x:2.66,y:3.89,w:.52,h:5.79}, // Reference frontage screen.
  {x:-5.49,y:-5.03,w:.14,h:3.06}, // Transit rear glazing.
];
// GET-224: collision-only closures; accepted source geometry and sight stay unchanged.
export const EPISODE_SERVICE_GATE: EpisodeRect = {x:-.32,y:10.4,w:6.5,h:.28};
export const EPISODE_NORTH_CLOSURE: EpisodeRect = {x:-.32,y:14.92,w:.24,h:6.58};
const distance = (a: WorldPoint, b: WorldPoint): number => Math.hypot(a.x-b.x,a.y-b.y);
export const insidePolygon = (p:WorldPoint,polygon:WorldPoint[]):boolean => {
  let inside=false;
  for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
    const a=polygon[i],b=polygon[j];
    if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)inside=!inside;
  }
  return inside;
};
const nearEdge=(p:WorldPoint,a:WorldPoint,b:WorldPoint,radius:number):boolean=>{
  const dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy;
  const t=l?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/l)):0;
  return distance(p,{x:a.x+dx*t,y:a.y+dy*t})<radius;
};
const hitsSource=(p:WorldPoint,radius:number):boolean=>EPISODE_FOOTPRINTS.some(({polygon})=>
  insidePolygon(p,polygon)||polygon.some((a,i)=>nearEdge(p,a,polygon[(i+1)%polygon.length],radius)));
/** A closing gate lets an existing occupant step out; it never grants delivery access. */
export const episodeGateOccupied = (p:WorldPoint,radius=.22):boolean => {
  const arm=EPISODE_BLOCKERS[0];
  return p.x>arm.x-radius&&p.x<arm.x+arm.w+radius&&p.y>arm.y-radius&&p.y<arm.y+arm.h+radius;
};
export const episodeWalkable = (p: WorldPoint, radius=.22, publicAuthorized=false, serviceGapOpen=false): boolean => {
  const px=geometry.origin.x+(p.x+p.y)*(geometry.axisX.x-geometry.origin.x);
  const py=geometry.origin.y+(p.x-p.y)*(geometry.axisX.y-geometry.origin.y);
  return px>65&&px<1505&&py>365&&py<900&&!hitsSource(p,radius)&&![...EPISODE_BLOCKERS.slice(publicAuthorized ? 1 : 0), EPISODE_NORTH_CLOSURE, ...(serviceGapOpen?[]:[EPISODE_SERVICE_GATE])].some(r=>
    p.x>r.x-radius&&p.x<r.x+r.w+radius&&p.y>r.y-radius&&p.y<r.y+r.h+radius);
};
/** Source footprints along the camera ground ray; sprite alpha decides actual screen overlap. */
export const episodeOccludingSources=(p:WorldPoint):string[]=>{
  const rayHits=(polygon:WorldPoint[]):boolean=>polygon.some((a,i)=>{
    const b=polygon[(i+1)%polygon.length],ex=b.x-a.x,ey=b.y-a.y,det=ey+ex;
    if(Math.abs(det)<1e-8)return false;
    const dx=a.x-p.x,dy=a.y-p.y;
    const t=(dx*ey-dy*ex)/det,u=-(dx+dy)/det;
    return t>0&&t<28&&u>=0&&u<=1;
  });
  const ids=EPISODE_FOOTPRINTS.filter(f=>rayHits(f.polygon)).map(f=>f.id);
  const w=EPISODE_BLOCKERS[1];
  if(rayHits([{x:w.x,y:w.y},{x:w.x+w.w,y:w.y},{x:w.x+w.w,y:w.y+w.h},{x:w.x,y:w.y+w.h}]))ids.push('wall');
  return ids;
};
export const episodeGroundHeight=(p:WorldPoint):number=>
  geometry.pavements.some(({polygon})=>insidePolygon(p,polygon))||
  (p.x>-11.55&&p.x<-1.25&&p.y>12.85&&p.y<24.15) ? .14 : 0;

export const guardPose = (seconds: number): { position: WorldPoint; facing: WorldPoint } => {
  const phase=seconds%EPISODE_PATROL_CYCLE_SECONDS;
  if(phase<8)return {position:{x:.8,y:19-phase*.75},facing:{x:0,y:-1}};
  if(phase<10)return {position:{x:.8,y:13},facing:{x:1,y:0}};
  if(phase<18)return {position:{x:.8,y:13+(phase-10)*.75},facing:{x:0,y:1}};
  return {position:{x:.8,y:19},facing:{x:-1,y:0}};
};
export const episodeSecurity = (state: HidzuEpisodeState): EpisodeSecurity => state.security ?? {
  // Saves without security were recorded against the original 20-second circuit.
  mode: 'patrol', patrolSeconds: state.elapsed % 20, facing: guardPose(state.elapsed % 20).facing,
  lastSeen: null, searchRemaining: 0, recoverySeconds: 0,
};
export const episodeGuardPose = (state: HidzuEpisodeState): {position: WorldPoint; facing: WorldPoint} => ({
  position: state.security ? state.guardPosition : guardPose(episodeSecurity(state).patrolSeconds).position,
  facing: episodeSecurity(state).facing,
});
const directionTo = (from: WorldPoint, to: WorldPoint, fallback: WorldPoint): WorldPoint => {
  const d = distance(from, to);
  return d > .001 ? {x:(to.x-from.x)/d,y:(to.y-from.y)/d} : fallback;
};
/** Direct physical steering only; never cut a corner, cross the gate or teleport to a route. */
const moveGuard = (from: WorldPoint, to: WorldPoint, dt: number): WorldPoint => {
  const d = distance(from,to);
  const amount = Math.min(.75*dt,d);
  const direction = directionTo(from,to,{x:0,y:0});
  const next = {x:from.x+direction.x*amount,y:from.y+direction.y*amount};
  return next.y >= 10.7 && episodeWalkable(next) ? next : from;
};

export const createHidzuEpisode = (): HidzuEpisodeState => ({
  version:HIDZU_EPISODE_VERSION,phase:'approach',position:{...EPISODE_SPAWN},facing:{x:-1,y:0},
  progress:{...INITIAL_PROGRESS},suspicion:0,elapsed:0,contactSpoken:false,gateChecked:false,feedback:'episode.intro',guardPosition:guardPose(0).position,
});
/** Analytic line of sight against the same source ground contours as collision. */
export const episodeSightDistance=(origin:WorldPoint,direction:WorldPoint,range=6.4):number=>{
  let nearest=range;
  const polygons=EPISODE_FOOTPRINTS.map(f=>f.polygon);
  for(const r of EPISODE_BLOCKERS.slice(1))polygons.push([{x:r.x,y:r.y},{x:r.x+r.w,y:r.y},{x:r.x+r.w,y:r.y+r.h},{x:r.x,y:r.y+r.h}]);
  for(const polygon of polygons)for(let i=0;i<polygon.length;i++){
    const a=polygon[i],b=polygon[(i+1)%polygon.length],ex=b.x-a.x,ey=b.y-a.y;
    const det=direction.x*ey-direction.y*ex;if(Math.abs(det)<1e-8)continue;
    const dx=a.x-origin.x,dy=a.y-origin.y;
    const t=(dx*ey-dy*ex)/det,u=(dx*direction.y-dy*direction.x)/det;
    if(t>0&&t<nearest&&u>=0&&u<=1)nearest=t;
  }
  return nearest;
};
export const guardSeesPlayer = (player:WorldPoint,guard:WorldPoint,facing:WorldPoint):boolean => {
  const d=distance(player,guard);if(d>6.4)return false;if(d<.01)return true;
  const direction={x:(player.x-guard.x)/d,y:(player.y-guard.y)/d};
  if(direction.x*facing.x+direction.y*facing.y<.55)return false;
  return episodeSightDistance(guard,direction,d)>=d;
};

export function stepHidzuEpisode(state:HidzuEpisodeState,input:WorldPoint,seconds:number,conditions:HidzuEveningConditions={needleActive:false,serviceGapOpen:false}):HidzuEpisodeState {
  const progress = {...episodeProgress(state)};
  if(state.phase==='captured'||state.phase==='complete'||progress.conversation)return state;
  const dt=Math.min(.05,Math.max(0,seconds));const length=Math.hypot(input.x,input.y);
  const velocity=length>.01?{x:input.x/length,y:input.y/length}:{x:0,y:0};
  const speed=3.4;let p={...state.position};
  const nx={x:p.x+velocity.x*speed*dt,y:p.y};if(episodeWalkable(nx,.22,state.operation?.publicAuthorized||episodeGateOccupied(state.position),conditions.serviceGapOpen))p=nx;
  const ny={x:p.x,y:p.y+velocity.y*speed*dt};if(episodeWalkable(ny,.22,state.operation?.publicAuthorized||episodeGateOccupied(state.position),conditions.serviceGapOpen))p=ny;
  const elapsed=state.elapsed+dt;
  const security = {...episodeSecurity(state)};
  let guard = episodeGuardPose(state);
  if (security.mode === 'patrol') {
    security.patrolSeconds = (security.patrolSeconds + dt) % EPISODE_PATROL_CYCLE_SECONDS;
    guard = guardPose(security.patrolSeconds);
  } else {
    const target = security.mode === 'return' ? guardPose(security.patrolSeconds).position : security.lastSeen;
    if (target) {
      const position = moveGuard(guard.position,target,dt);
      let facing = directionTo(position,target,guard.facing);
      if (security.mode === 'investigate' && distance(position,target) < .15) {
        const angle = Math.atan2(guard.facing.y,guard.facing.x) + dt*.8;
        facing = {x:Math.cos(angle),y:Math.sin(angle)};
      }
      guard = {position,facing};
      if (security.mode === 'return' && distance(position,target) < .001) {
        security.mode = 'patrol'; guard = guardPose(security.patrolSeconds);
      }
    }
  }
  const humanSees = guardSeesPlayer(p,guard.position,guard.facing) ||
    guardSeesPlayer(p,EPISODE_SECURITY,{x:.4,y:-Math.sqrt(.84)});
  const operation=state.operation ? {...state.operation} : undefined;
  let cameraFeedback:string|null=null;let feedConcern=false;
  if(operation&&operation.cameraStartingSeconds!==null){
    if(length>.01){operation.cameraStartingSeconds=null;progress.interruptions++;cameraFeedback='episode.interrupted';}
    else {
      operation.cameraStartingSeconds+=dt;
      if(operation.cameraStartingSeconds>=3-1e-8){
        operation.cameraStartingSeconds=null;operation.cameraHistory=operation.cameraStartClean?'clean':'traced';operation.cameraUntil=elapsed+12;
        cameraFeedback='operation.camera';feedConcern=!operation.cameraStartClean;
      }
    }
  }
  const observation=operation ? observeHidzuNetwork({network:operation.network,player:p,dt,elapsed,suspicion:state.suspicion,publicAuthorized:operation.publicAuthorized,handling:progress.extractionSeconds!==null,medkits:operation.medkits,cameraLoopActive:operation.cameraUntil>elapsed,humanSees,lastSeen:security.lastSeen,sees:(player,observer,facing)=>guardSeesPlayer(player,observer,facing)},conditions) : null;
  if(operation&&observation)operation.network=observation.network;
  const visible=observation?.visible??humanSees;
  const protectedHandling = progress.extractionSeconds !== null || Boolean(state.operation?.medkits);
  const breach = observation?.breach ?? (visible && p.y > 10.5 && (!state.operation?.publicAuthorized || protectedHandling));
  let suspicion = observation?.suspicion ?? Math.min(100,state.suspicion + (breach ? 32*dt : 0));
  const noticed=visible&&suspicion>0;
  let feedback=cameraFeedback??state.feedback;
  if(operation&&operation.network.needleMode!==state.operation?.network.needleMode){
    if(operation.network.needleMode==='dispatch')feedback='operation.needle_dispatch';
    if(operation.network.needleMode==='verify')feedback='operation.needle_verify';
  }
  if(feedConcern&&operation){
    suspicion=Math.max(suspicion,35);security.lastSeen={...HIDZU_CAMERA_TERMINAL};security.mode='investigate';security.searchRemaining=EPISODE_SEARCH_SECONDS;
    operation.network.witnessedSource='camera.feed_change';
    operation.network.sightings.push({position:{...HIDZU_CAMERA_TERMINAL},elapsed,source:'camera.feed_change'});
  }
  if(progress.extractionSeconds!==null&&length>.01){
    progress.extractionSeconds=null;progress.interruptions++;feedback='episode.interrupted';
  }
  progress.directlyObserved=visible;
  progress.wasDetected=progress.wasDetected||noticed;
  if (noticed) {
    security.mode = 'investigate'; security.lastSeen = {...p};
    security.searchRemaining = EPISODE_SEARCH_SECONDS; security.recoverySeconds = 0;
    guard.facing = directionTo(guard.position,p,guard.facing);
    if (!state.progress?.directlyObserved || state.suspicion === 0) feedback = 'episode.seen';
  } else if (suspicion > 0) {
    security.searchRemaining = Math.max(0,security.searchRemaining-dt);
    if (state.progress?.directlyObserved) feedback = 'episode.searching';
    const d = distance(p,guard.position);
    const screen = EPISODE_BLOCKERS[1];
    const besideScreen = p.y >= screen.y && p.y <= screen.y+screen.h &&
      p.x >= screen.x-1.8 && p.x <= screen.x+screen.w+1.8;
    const solidCover = d > .001 && episodeSightDistance(guard.position,directionTo(guard.position,p,guard.facing),d) < d-.01;
    // The authored screen remains a hiding context when the returning guard moves out of range.
    const blending=Boolean(operation&&operation.network.blending&&p.x>-4.5&&p.x<-2&&p.y>-5.5&&p.y<-3);
    const authoredHide=besideScreen||(p.x>3.7&&p.x<5.7&&p.y>10.7&&p.y<14.8);
    const covered = (solidCover&&(!operation||authoredHide)) || (besideScreen && d > 6.4) || blending;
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
    if (security.searchRemaining === 0 && security.mode === 'investigate') {
      security.mode = 'return';
      if (!covered) feedback = 'episode.cover_needed';
    }
  }
  security.facing = guard.facing;
  // GDR-INT-002: observation can raise pressure during a committed action, but
  // interception resolves after its declared result, never instead of it.
  const committed=state.progress?.extractionSeconds!=null||state.operation?.cameraStartingSeconds!=null||state.operation?.network.verificationSeconds!=null;
  const intercepted=operation ? !committed&&suspicion>65&&visible&&distance(p,guard.position)<1.1&&operation.network.escapeGrace===0 : suspicion>=100;
  let phase:EpisodePhase=intercepted?'captured':state.phase;
  if(phase==='captured'){
    feedback='episode.captured';progress.extractionSeconds=null;
  }else if(progress.extractionSeconds!==null){
    progress.extractionSeconds+=dt;
    if(progress.extractionSeconds>=EPISODE_EXTRACTION_SECONDS-1e-8){
      phase='return';feedback='episode.cache';progress.extractionSeconds=null;
      if(operation)operation.medkits=true;
    }
  }
  return {...state,...(operation?{operation}:{}),position:p,facing:length>.01?velocity:state.facing,elapsed,guardPosition:guard.position,suspicion,phase,feedback,progress,security};
}

export function interactHidzuEpisode(state:HidzuEpisodeState):HidzuEpisodeState {
  const progress={...episodeProgress(state)};
  const talk=(conversation:EpisodeConversation):HidzuEpisodeState=>({...state,progress:{...progress,conversation}});
  if(progress.conversation)return state;
  if(state.phase==='captured'){
    const fresh=createHidzuEpisode();
    return {...fresh,progress:{...episodeProgress(fresh),attempt:progress.attempt+1}};
  }
  if(state.phase==='complete')return talk('debrief');
  if(progress.extractionSeconds!==null)return {...state,feedback:'episode.interrupted',progress:{...progress,extractionSeconds:null,interruptions:progress.interruptions+1}};
  if(distance(state.position,EPISODE_CONTACT)<2.4)return {...talk('worker'),contactSpoken:true,phase:state.phase==='approach'?'infiltrate':state.phase,feedback:'episode.contact'};
  if(distance(state.position,EPISODE_GATE)<2.4)return {...talk('gate'),gateChecked:true,phase:state.phase==='approach'?'infiltrate':state.phase,feedback:'episode.gate'};
  if(distance(state.position,EPISODE_CACHE)<1.4){
    if(state.phase==='return')return {...state,feedback:'episode.cache'};
    if(state.suspicion>0||progress.directlyObserved)return {...state,feedback:'episode.unsafe'};
    return talk('cache');
  }
  if(state.phase==='return'&&distance(state.position,EPISODE_EXIT)<1.8){
    if(state.suspicion>0||progress.directlyObserved)return {...state,feedback:'episode.unsafe'};
    return talk('exit');
  }
  return {...state,feedback:'episode.no_interaction'};
}

/** Only choices offered by the currently open interaction can change the episode. */
export function chooseHidzuEpisode(state:HidzuEpisodeState,choice:EpisodeChoice):HidzuEpisodeState {
  const progress={...episodeProgress(state)};
  const conversation=progress.conversation;
  if(!conversation)return state;
  if(choice==='leave')return {...state,progress:{...progress,conversation:null}};
  if(['worker','route','patrol'].includes(conversation)&&(choice==='route'||choice==='patrol')){
    progress.conversation=choice;
    if(choice==='route')progress.routeKnown=true;else progress.patrolKnown=true;
    return {...state,progress};
  }
  if(conversation==='gate'&&choice==='gate_policy')return {...state,progress:{...progress,conversation:'gate_policy'}};
  if(conversation==='cache'&&choice==='extract')return {...state,phase:'infiltrate',feedback:'episode.extracting',progress:{...progress,conversation:null,extractionSeconds:0}};
  if(conversation==='exit'&&choice==='finish')return {...state,phase:'complete',feedback:'episode.complete',progress:{...progress,conversation:'debrief'}};
  return state;
}

export const EPISODE_COPY:Record<string,{en:string;uk:string}>={
  'operation.escape': {
    en: `George: ${LEVEL0_DIALOGUE_COPY['interception.escape.george'].en}`,
    uk: `George: ${LEVEL0_DIALOGUE_COPY['interception.escape.george'].uk}`,
  },
  'operation.cache_approach':{en:'George: Move up to the locker latch. Click Service locker to approach it; the entrance remains watched.',uk:'George: Підійдіть до засувки шафи. Натисніть «Сервісна шафа», щоб підійти; вхід залишається під наглядом.'},
  'operation.needle_dispatch':{en:'George: Needle is approaching the last reported position. Break its sightline; it does not know an unseen route.',uk:'George: Needle наближається до останнього зафіксованого місця. Розірвіть видимість; непомітного маршруту він не знає.'},
  'operation.needle_verify':{en:'George: Needle is verifying you. Two seconds of direct observation confirms Pursuit. Get behind solid cover.',uk:'George: Needle перевіряє вас. Дві секунди прямої видимості підтвердять переслідування. Сховайтеся за фізичним укриттям.'},
  'operation.camera_start':{en:'George: Hold position for three seconds. Moving or E interrupts access; elapsed time is not refunded.',uk:'George: Залишайтеся на місці три секунди. Рух або E перерве доступ; витрачений час не повертається.'},
  'operation.verifying':{en:'Security: Stay in the pedestrian lane for three seconds. Leaving now creates Suspicious; it does not authorize entry.',uk:'Охорона: Залишайтеся в пішохідній смузі три секунди. Вихід зараз створить підозру, але не дасть доступу.'},
  'operation.incomplete':{en:'George: Verification was left incomplete. Security is suspicious. Break observation and reach cover.',uk:'George: Ви залишили перевірку незавершеною. Охорона підозрює вас. Вийдіть з поля зору й дістаньтеся укриття.'},
  'operation.blending':{en:'George: Hold your place in the queue. Attention only clears while you remain unobserved in this context.',uk:'George: Залишайтеся в черзі. Увага спаде, лише поки ви непомітні в цьому контексті.'},
  'operation.curfew':{en:'George: Public processing has closed. The service side opens to anyone holding Naila’s camera map.',uk:'George: Публічний прийом закрито. Службовий бік відкритий для того, хто має схему камер Найли.'},
  'operation.interception':{en:'Security intercepted you. Read the available responses and their costs.',uk:'Охорона перехопила вас. Перевірте доступні відповіді та їхню ціну.'},
  'operation.captured':{en:'Identity confirmed. Restart Attempt restores your recorded departure.',uk:'Ідентичність підтверджено. Перезапуск відновить зафіксований вихід.'},
  'operation.intro':{en:'George: Lira is beside the crossing. Hear her offer before heading toward HIDZU.',uk:'George: Ліра біля переходу. Вислухайте її пропозицію перед виходом до HIDZU.'},
  'operation.prepare':{en:'George: Naila waits by the transit shelter; Ban is on the frontage. Prepare if you wish, then confirm departure at the crossing.',uk:'George: Найла біля зупинки; Бан біля фасаду. Можете підготуватися, потім підтвердьте вихід біля переходу.'},
  'operation.naila':{en:'George: Naila’s topology and Cold Iron warning are recorded. Her topology enables safehouse research.',uk:'George: Топологію й попередження Найли записано. Топологія відкриває дослідження у сховку.'},
  'operation.brant':{en:'George: Ban’s delivery protocol and service route are recorded. Public processing ends at 22:00.',uk:'George: Протокол Бана й сервісний обхід записано. Публічний прийом закінчується о 22:00.'},
  'operation.return':{en:'George: The medkits are with you. Lose attention and hand them to Lira at the crossing.',uk:'George: Аптечки у вас. Позбудьтеся уваги й передайте їх Лірі біля переходу.'},
  'operation.transit':{en:'George: Lira issued the credential. Validate it at the safehouse terminal before midnight.',uk:'George: Ліра видала пропуск. Підтвердьте його в терміналі сховку до півночі.'},
  'operation.complete':{en:'George: Medicine delivered. Outbound credential validated. The Tokyo operation is complete.',uk:'George: Ліки доставлено. Транзит підтверджено. Токійську операцію завершено.'},
  'operation.public':{en:'Security: Delivery cover accepted. Access does not authorize removal of seized goods.',uk:'Охорона: Легенду доставки прийнято. Доступ не дозволяє забирати конфісковане.'},
  'operation.withdraw':{en:'George: You have a moment to move. Reach physical cover; security still remembers you.',uk:'George: Є мить, щоб рушити. Дістаньтеся фізичного укриття; охорона ще пам’ятає вас.'},
  'operation.camera':{en:'George: The logistics feed is looping briefly. Other observers are still active.',uk:'George: Канал логістики коротко зациклено. Інші спостерігачі залишаються активними.'},
  'operation.no_interaction':{en:'George: Move close to a contact or terminal, then interact. The current beat names your next objective.',uk:'George: Підійдіть до контакту або термінала й взаємодійте. Поточний етап вказує наступну мету.'},
  'episode.intro':{en:'George: The medkits are in HIDZU’s service locker. The front gate is controlled. Find a way around; bring the case back here. Click to move · WASD · E interact · O observe.',uk:'George: Аптечки в сервісній шафі HIDZU. Головний вхід під охороною. Знайдіть обхід і поверніть ящик сюди. Клік / WASD — рух · E — дія · O — огляд.'},
  'episode.contact':{en:'George: The worker knows this frontage. You can ask about the service route or watch it yourself.',uk:'George: Робітник знає це подвір’я. Можете запитати про сервісний обхід або розвідати його самі.'},
  'episode.gate':{en:'HIDZU security: Authorized staff only. Step away from the barrier. George: The service route on the right stays open.',uk:'Охорона HIDZU: Лише для персоналу. Відійдіть від шлагбаума. George: Сервісний обхід праворуч відкритий.'},
  'episode.seen':{en:'Security has noticed you. Break the sightline behind the service screen or leave the yard.',uk:'Охорона вас помітила. Сховайтеся за сервісною огорожею або залиште подвір’я.'},
  'episode.searching':{en:'George: He is checking where he last saw you. Get behind the service screen and stay out of sight.',uk:'George: Він перевіряє місце, де бачив вас востаннє. Сховайтеся за сервісною огорожею й залишайтеся поза полем зору.'},
  'episode.recovering':{en:'George: The screen hides you. Hold this cover while the attention settles.',uk:'George: Огорожа вас приховує. Залишайтеся в укритті, доки увага охорони не спаде.'},
  'episode.cover_needed':{en:'George: He has stopped searching there, but still remembers you. Break his view behind the service screen.',uk:'George: Він закінчив перевірку, але ще пам’ятає вас. Сховайтеся за сервісною огорожею.'},
  'episode.hidden':{en:'George: He lost you. Wait for the patrol to turn before moving again.',uk:'George: Він вас загубив. Дочекайтеся розвороту патруля.'},
  'episode.cache':{en:'Medkits secured. Return to the south crossing and press E. Stay out of the patrol’s sight.',uk:'Аптечки у вас. Поверніться до південного переходу й натисніть E. Уникайте погляду патруля.'},
  'episode.extracting':{en:'Opening the service locker. The patrol is still moving. E or movement cancels; the case stays inside.',uk:'Відкриваєте сервісну шафу. Патруль продовжує рух. E або рух скасовує дію; ящик залишиться всередині.'},
  'episode.interrupted':{en:'You stopped opening the locker. The medkits are still inside. Pick a safer moment and try again.',uk:'Ви припинили відкривати шафу. Аптечки залишилися всередині. Оберіть безпечніший момент і спробуйте знову.'},
  'episode.unsafe':{en:'George: You are still being watched. Lose the attention before handling the case.',uk:'George: За вами ще стежать. Позбудьтеся уваги перед дією.'},
  'episode.captured':{en:'Intercepted by HIDZU security. Press E to retry the encounter from the crossing.',uk:'Вас затримала охорона HIDZU. Натисніть E, щоб повторити епізод.'},
  'episode.complete':{en:'The recovered case is secure at the crossing. HIDZU episode complete. E reviews the outcome; New Game starts another attempt.',uk:'Ящик з аптечками в безпеці біля переходу. Епізод HIDZU завершено. E — підсумок; Нова гра — нова спроба.'},
  'episode.no_interaction':{en:'Move close to the worker, checkpoint or service locker, then press E.',uk:'Підійдіть до робітника, КПП або сервісної шафи та натисніть E.'},
  'episode.movement_blocked':{en:'The way is blocked. Choose another point along the street or use WASD to move along the edge.',uk:'Шлях перекрито. Виберіть іншу точку на вулиці або рухайтеся вздовж перешкоди клавішами WASD.'},
};
