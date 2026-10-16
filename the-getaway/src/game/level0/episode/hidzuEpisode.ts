import type { WorldPoint } from '../layout/types';
import { HIDZU_ACCEPTED_GEOMETRY as geometry } from './hidzuAcceptedGeometry';

export const HIDZU_EPISODE_VERSION = 'hidzu-accepted-2026-10-16';
export const HIDZU_EPISODE_INTERACT = 'hidzu-episode:interact';
export const HIDZU_EPISODE_CHOICE = 'hidzu-episode:choice';
// OPEN-INT-001: reversible six-second extraction trial in the accepted episode.
export const EPISODE_EXTRACTION_SECONDS = 6;
export type EpisodeConversation = 'worker' | 'route' | 'patrol' | 'gate' | 'gate_policy' | 'cache' | 'exit' | 'debrief';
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
export type EpisodePhase = 'approach' | 'infiltrate' | 'return' | 'complete' | 'captured';
export interface HidzuEpisodeState {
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
  const interrupted = progress.extractionSeconds !== null;
  return {...state, feedback: interrupted ? 'episode.interrupted' : state.feedback, progress: {
    ...progress, conversation: null, extractionSeconds: null,
    interruptions: progress.interruptions + Number(interrupted),
  }};
};
export interface EpisodeRect { x: number; y: number; w: number; h: number }
export const EPISODE_SPAWN = { x: 0, y: 0 };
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
export const episodeWalkable = (p: WorldPoint, radius=.22): boolean => {
  const px=geometry.origin.x+(p.x+p.y)*(geometry.axisX.x-geometry.origin.x);
  const py=geometry.origin.y+(p.x-p.y)*(geometry.axisX.y-geometry.origin.y);
  return px>65&&px<1505&&py>365&&py<900&&!hitsSource(p,radius)&&!EPISODE_BLOCKERS.some(r=>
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
  const phase=seconds%20;
  if(phase<8)return {position:{x:.8,y:19-phase*.75},facing:{x:0,y:-1}};
  if(phase<10)return {position:{x:.8,y:13},facing:{x:1,y:0}};
  if(phase<18)return {position:{x:.8,y:13+(phase-10)*.75},facing:{x:0,y:1}};
  return {position:{x:.8,y:19},facing:{x:-1,y:0}};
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
export const guardSeesPlayer = (player:WorldPoint,guard:WorldPoint,facing:WorldPoint,sneaking=false):boolean => {
  const d=distance(player,guard);if(d>(sneaking?4.6:6.4)||d<.01)return false;
  const direction={x:(player.x-guard.x)/d,y:(player.y-guard.y)/d};
  if(direction.x*facing.x+direction.y*facing.y<.55)return false;
  return episodeSightDistance(guard,direction,d)>=d;
};

export function stepHidzuEpisode(state:HidzuEpisodeState,input:WorldPoint,seconds:number,sneaking=false):HidzuEpisodeState {
  const progress = {...episodeProgress(state)};
  if(state.phase==='captured'||state.phase==='complete'||progress.conversation)return state;
  const dt=Math.min(.05,Math.max(0,seconds));const length=Math.hypot(input.x,input.y);
  const velocity=length>.01?{x:input.x/length,y:input.y/length}:{x:0,y:0};
  const speed=sneaking?1.6:3.4;let p={...state.position};
  const nx={x:p.x+velocity.x*speed*dt,y:p.y};if(episodeWalkable(nx))p=nx;
  const ny={x:p.x,y:p.y+velocity.y*speed*dt};if(episodeWalkable(ny))p=ny;
  const elapsed=state.elapsed+dt;const guard=guardPose(elapsed);
  const seen=p.y>10.5&&(guardSeesPlayer(p,guard.position,guard.facing,sneaking)||
    guardSeesPlayer(p,EPISODE_SECURITY,{x:.4,y:-Math.sqrt(.84)},sneaking));
  const suspicion=Math.max(0,Math.min(100,state.suspicion+(seen?32:-13)*dt));
  let feedback=state.feedback;
  if(progress.extractionSeconds!==null&&length>.01){
    progress.extractionSeconds=null;progress.interruptions++;feedback='episode.interrupted';
  }
  progress.directlyObserved=seen;
  progress.wasDetected=progress.wasDetected||seen;
  if(!seen&&state.suspicion>0&&suspicion===0)progress.recoveries++;
  if(seen&&state.suspicion<1)feedback='episode.seen';
  if(!seen&&state.suspicion>0&&suspicion===0)feedback='episode.hidden';
  let phase:EpisodePhase=suspicion>=100?'captured':state.phase;
  if(phase==='captured'){
    feedback='episode.captured';progress.extractionSeconds=null;
  }else if(progress.extractionSeconds!==null){
    progress.extractionSeconds+=dt;
    if(progress.extractionSeconds>=EPISODE_EXTRACTION_SECONDS-1e-8){
      phase='return';feedback='episode.cache';progress.extractionSeconds=null;
    }
  }
  return {...state,position:p,facing:length>.01?velocity:state.facing,elapsed,guardPosition:guard.position,suspicion,phase,feedback,progress};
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
    if(state.suspicion>0)return {...state,feedback:'episode.unsafe'};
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
  'episode.intro':{en:'George: The medkits are in HIDZU’s service locker. The front gate is controlled. Find a way around; bring the case back here. Click to move · WASD · E interact · Shift walk quietly · O observe.',uk:'George: Аптечки в сервісній шафі HIDZU. Головний вхід під охороною. Знайдіть обхід і поверніть ящик сюди. Клік / WASD — рух · E — дія · Shift — тихий крок · O — огляд.'},
  'episode.contact':{en:'George: The worker knows this frontage. You can ask about the service route or watch it yourself.',uk:'George: Робітник знає це подвір’я. Можете запитати про сервісний обхід або розвідати його самі.'},
  'episode.gate':{en:'HIDZU security: Authorized staff only. Step away from the barrier. George: The service route on the right stays open.',uk:'Охорона HIDZU: Лише для персоналу. Відійдіть від шлагбаума. George: Сервісний обхід праворуч відкритий.'},
  'episode.seen':{en:'Security has noticed you. Break the sightline behind the service screen or leave the yard.',uk:'Охорона вас помітила. Сховайтеся за сервісною огорожею або залиште подвір’я.'},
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
