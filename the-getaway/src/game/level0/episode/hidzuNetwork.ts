import type { WorldPoint } from '../layout/types';

export const HIDZU_CAMERA_TERMINAL={x:4.2,y:7};
/** OPEN-PAR-001 trial: one global, whole-second observed-breach accumulator. */
export const HIDZU_EXPOSURE_PARANOIA_PER_SECOND=2;
/** The public frontage is left of the barrier; all domains use the same boundary. */
export const isHidzuRestrictedPoint=(point:WorldPoint):boolean=>point.y>10.5&&point.x>0;
export const LOGISTICS_CAMERAS = [
  {id:'camera.logistics.entry',position:{x:-3,y:12},facing:{x:1,y:0},range:6.4},
  {id:'camera.logistics.cache',position:{x:1.7,y:20},facing:{x:0,y:-1},range:6.4},
] as const;
export const logisticsCameraPoses=(seconds:number)=>LOGISTICS_CAMERAS.map(camera=>({...camera,facing:camera.id==='camera.logistics.cache'?{x:0,y:seconds%26<10?-1:1}:camera.facing}));
export interface HidzuNetwork {
  blending:boolean;
  verificationSeconds:number|null;
  verificationOrigin:WorldPoint|null;
  verificationState:'unused'|'processing'|'accepted'|'manual_review'|'incomplete';
  concern:number;
  confirmation:number;
  exposureSeconds:number;
  witnessedSource:string|null;
  discoveredCameraIds:string[];
  needlePosition:WorldPoint;
  needleMode:'patrol'|'dispatch'|'verify'|'search';
  needleTimer:number;
  needleVerified:boolean;
  escapeGrace:number;
  sightings:{position:WorldPoint;elapsed:number;source:string}[];
}
export const createHidzuNetwork=():HidzuNetwork=>({
  blending:false,verificationSeconds:null,verificationOrigin:null,verificationState:'unused',
  concern:0,confirmation:0,exposureSeconds:0,witnessedSource:null,discoveredCameraIds:[],
  needlePosition:{x:-1,y:19},needleMode:'patrol',needleTimer:0,needleVerified:false,escapeGrace:0,sightings:[],
});
export interface HidzuEveningConditions { needleActive:boolean; serviceGapOpen:boolean }
interface NetworkInput {
  network:HidzuNetwork;player:WorldPoint;dt:number;elapsed:number;suspicion:number;
  publicAuthorized:boolean;handling:boolean;medkits:boolean;cameraLoopActive:boolean;
  humanSees:boolean;lastSeen:WorldPoint|null;
  sees:(player:WorldPoint,observer:WorldPoint,facing:WorldPoint)=>boolean;
}
export interface NetworkObservation { network:HidzuNetwork;visible:boolean;breach:boolean;suspicion:number }
const distance=(a:WorldPoint,b:WorldPoint)=>Math.hypot(a.x-b.x,a.y-b.y);
const direction=(a:WorldPoint,b:WorldPoint):WorldPoint=>{const d=distance(a,b);return d>.001?{x:(b.x-a.x)/d,y:(b.y-a.y)/d}:{x:0,y:-1};};
/** OPEN-SUR-001..004 trial. Detection, discovery and display consume these exact observers. */
export function observeHidzuNetwork(input:NetworkInput,{needleActive}:HidzuEveningConditions={needleActive:false,serviceGapOpen:false}):NetworkObservation {
  const n:HidzuNetwork={...input.network,discoveredCameraIds:[...input.network.discoveredCameraIds],sightings:[...input.network.sightings]};
  const {player,dt}=input;
  n.escapeGrace=Math.max(0,n.escapeGrace-dt);
  for(const camera of LOGISTICS_CAMERAS){
    // Ordinary sight can discover a physical device; contact knowledge is a separate route.
    if(distance(player,camera.position)<7&&input.sees(camera.position,player,direction(player,camera.position))&&!n.discoveredCameraIds.includes(camera.id))n.discoveredCameraIds.push(camera.id);
  }
  const camera=!input.cameraLoopActive?logisticsCameraPoses(input.elapsed).find(c=>input.sees(player,c.position,c.facing)):undefined;
  let target:WorldPoint;
  if(!needleActive){
    n.needleMode='patrol';n.needleTimer=0;target=n.needlePosition;
  }else if(input.suspicion===0){
    n.needleMode='patrol';n.needleTimer=0;
    target={x:-1+Math.sin(input.elapsed*.15)*1.2,y:17+Math.cos(input.elapsed*.15)*2};
  }else{
    if(n.needleMode==='patrol'){n.needleMode='dispatch';n.needleTimer=0;}
    n.needleTimer+=dt;
    if(n.needleMode==='dispatch'&&n.needleTimer>=2){n.needleMode='search';n.needleTimer=0;}
    target=input.lastSeen??n.needlePosition;
  }
  if(needleActive&&n.needleMode!=='dispatch'){
    const d=distance(n.needlePosition,target),amount=Math.min(d,dt*1.2),f=direction(n.needlePosition,target);
    n.needlePosition={x:n.needlePosition.x+f.x*amount,y:n.needlePosition.y+f.y*amount};
  }
  const needleSees=needleActive&&input.suspicion>0&&n.needleMode!=='dispatch'&&distance(player,n.needlePosition)<4&&input.sees(player,n.needlePosition,direction(n.needlePosition,input.lastSeen??target));
  if(needleSees){
    if(n.needleMode!=='verify'){n.needleMode='verify';n.needleTimer=0;n.needleVerified=false;}
    else if(n.needleTimer>=2)n.needleVerified=true;
  }else if(n.needleMode==='verify'){n.needleMode='search';n.needleTimer=0;}
  const visible=input.humanSees||Boolean(camera)||needleSees;
  // The public frontage is left of the barrier; approaching its desk is lawful.
  const restricted=isHidzuRestrictedPoint(player);
  const breach=visible&&(input.handling||(restricted&&(!input.publicAuthorized||input.medkits)));
  const source=camera?.id??(needleSees?'needle':'security.human');
  let suspicion=input.suspicion;
  if(n.verificationSeconds!==null&&n.verificationOrigin){
    if(distance(player,n.verificationOrigin)>1.2){n.verificationSeconds=null;n.verificationState='incomplete';n.concern=100;suspicion=35;n.witnessedSource='verification.incomplete';}
    else {n.verificationSeconds+=dt;if(n.verificationSeconds>=3){n.verificationSeconds=null;n.verificationState='accepted';}}
  }
  if(visible||player.x<=-4.5||player.x>=-2||player.y<=-5.5||player.y>=-3)n.blending=false;
  if(breach){
    n.concern=Math.min(100,n.concern+50*dt);n.exposureSeconds+=dt;n.witnessedSource=source;
    if(n.concern>=100&&suspicion===0)suspicion=35;
    else if(suspicion>0){n.confirmation+=dt;if(n.confirmation>=1.25)suspicion=80;}
    const previous=n.sightings[n.sightings.length-1];
    if(!previous||input.elapsed-previous.elapsed>=1)n.sightings.push({position:{...player},elapsed:input.elapsed,source});
  }else n.confirmation=0;
  if(needleSees&&n.needleTimer>=2){suspicion=80;n.witnessedSource='needle';}
  if(suspicion===0&&!breach){n.concern=0;n.witnessedSource=null;}
  return {network:n,visible,breach,suspicion};
}
