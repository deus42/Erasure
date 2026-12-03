import { WAREHOUSE_CAMERA, inWarehouseReceivingBay, warehouseCameraPose } from './warehouseGeometry';
import type { EpisodeZoneId } from './zoneRegistry';
import { AUGUST_ANCHORS, AUGUST_POST, inQueue, onApron } from './augustGeometry';
import { SNEAK_CONCERN_FACTOR } from './steering';
import { PARANOIA_CHANGE } from '../rpg/paranoia';
import type { WorldPoint } from '../layout/types';

export const HIDZU_CAMERA_TERMINAL = AUGUST_ANCHORS.camera;
export const HIDZU_EXPOSURE_PARANOIA_PER_SECOND = PARANOIA_CHANGE.exposurePerSecond;
const BREACH_CONCERN_PER_SECOND = 50;
const SILHOUETTE_CONCERN_PER_SECOND = BREACH_CONCERN_PER_SECOND * 0.45;
export const CAMERA_TAMPER_GRACE = 0.8;
export const CLOSE_GUARD_SECONDS = 1.4;
export const INTERCEPTION_RADIUS = 1.1;
const FULL_CONCERN = 100;
const CONFIRM_SECONDS = 1.25;
const ALERT = 35;
const PURSUIT = 80;
export const isHidzuRestrictedPoint = onApron;
export const LOGISTICS_CAMERAS = [
  { id: 'camera.logistics.entry', position: AUGUST_POST.entryCamera, facing: {x: 0, y: -1}, range: 6.4 },
  { id: 'camera.logistics.cache', position: AUGUST_POST.lockerCamera, facing: {x: 0, y: -1}, range: 6.4 },
] as const;
export const logisticsCameraPoses = (seconds: number) => LOGISTICS_CAMERAS.map(camera => ({
  ...camera, facing: camera.id === 'camera.logistics.cache' && seconds % 26 >= 10 ? {x: 0, y: 1} : camera.facing,
}));
type CameraId = typeof LOGISTICS_CAMERAS[number]['id'] | typeof WAREHOUSE_CAMERA.id;
export const zoneCameraPoses = (zone: EpisodeZoneId, seconds: number) =>
  zone === 'warehouse' ? [warehouseCameraPose(seconds)] : logisticsCameraPoses(seconds);
type CameraExposure = Partial<Record<CameraId, { tamper: number; theft: number }>>;

export interface HidzuNetwork {
  blending:boolean;
  verificationSeconds:number|null;
  verificationOrigin:WorldPoint|null;
  verificationState:'unused'|'processing'|'accepted'|'manual_review'|'incomplete';
  concern:number;
  confirmation:number;
  exposureSeconds:number;
  cameraExposure: CameraExposure;
  closeGuardSeconds: number;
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
  concern:0,confirmation:0,exposureSeconds:0,cameraExposure:{},closeGuardSeconds:0,witnessedSource:null,discoveredCameraIds:[],
  needlePosition:{...AUGUST_POST.droneCenter},needleMode:'patrol',needleTimer:0,needleVerified:false,escapeGrace:0,sightings:[],
});
export interface HidzuEveningConditions { needleActive:boolean; serviceGapOpen:boolean; medkitsReturned?:boolean }
interface NetworkInput {
  zone: EpisodeZoneId;
  network:HidzuNetwork;player:WorldPoint;dt:number;elapsed:number;suspicion:number;
  publicAuthorized:boolean;handling:boolean;medkits:boolean;cameraLoopActive:boolean;
  usingTerminal: boolean;
  umbrellaBlocksCameras: boolean;
  sneaking: boolean;
  emptyTag: boolean;
  closeGuardSees: boolean;
  humanSees:boolean;lastSeen:WorldPoint|null;
  sees:(player:WorldPoint,observer:WorldPoint,facing:WorldPoint,range?:number)=>boolean;
}
export interface NetworkObservation {
  network: HidzuNetwork;
  visible: boolean;
  noticed: boolean;
  breach: boolean;
  suspicion: number;
  theftCaptured: boolean;
  humanWitnessed: boolean;
}
const distance=(a:WorldPoint,b:WorldPoint)=>Math.hypot(a.x-b.x,a.y-b.y);
const direction=(a:WorldPoint,b:WorldPoint):WorldPoint=>{const d=distance(a,b);return d>.001?{x:(b.x-a.x)/d,y:(b.y-a.y)/d}:{x:0,y:-1};};
/** OPEN-SUR-001..004 trial. Detection, discovery and display consume these exact observers. */
export function observeHidzuNetwork(input:NetworkInput,conditions:HidzuEveningConditions={needleActive:false,serviceGapOpen:false}):NetworkObservation {
  const n:HidzuNetwork={...input.network,discoveredCameraIds:[...input.network.discoveredCameraIds],sightings:[...input.network.sightings]};
  const {player,dt}=input;
  const indoors = input.zone === 'warehouse';
  const needleActive = !indoors && conditions.needleActive;
  const poses = zoneCameraPoses(input.zone, input.elapsed);
  n.escapeGrace=Math.max(0,n.escapeGrace-dt);
  for(const camera of poses){
    // Ordinary sight can discover a physical device; contact knowledge is a separate route.
    if(distance(player,camera.position)<7&&input.sees(camera.position,player,direction(player,camera.position))&&!n.discoveredCameraIds.includes(camera.id))n.discoveredCameraIds.push(camera.id);
  }
  const cameras = input.cameraLoopActive || input.umbrellaBlocksCameras ? [] : poses
    .filter(camera => input.sees(player, camera.position, camera.facing, camera.range));
  let target:WorldPoint;
  if(!needleActive){
    n.needleMode='patrol';n.needleTimer=0;target=n.needlePosition;
  }else if(input.suspicion===0){
    n.needleMode='patrol';n.needleTimer=0;
    target={x:AUGUST_POST.droneCenter.x+Math.sin(input.elapsed*.15)*1.2,y:AUGUST_POST.droneCenter.y+Math.cos(input.elapsed*.15)*2};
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
  const visible=input.humanSees || cameras.length > 0 || needleSees;
  // The public frontage is left of the barrier; approaching its desk is lawful.
  const restricted = indoors ? !(inWarehouseReceivingBay(player) && input.publicAuthorized && !input.medkits)
    : isHidzuRestrictedPoint(player);
  const theft = input.handling || input.medkits;
  const tampering = theft || input.usingTerminal;
  // Each recording needs one unbroken sightline, including where the cones overlap.
  n.cameraExposure = {};
  let capturingCamera: CameraId | undefined;
  let theftCaptured = false;
  let newCapture: CameraId | undefined;
  if (tampering) {
    for (const camera of cameras) {
      const previous = input.network.cameraExposure[camera.id];
      const tamperSeconds = (previous?.tamper ?? 0) + dt;
      const theftSeconds = theft ? (previous?.theft ?? 0) + dt : 0;
      n.cameraExposure[camera.id] = { tamper: tamperSeconds, theft: theftSeconds };
      if (tamperSeconds >= CAMERA_TAMPER_GRACE - 1e-8) {
        capturingCamera = camera.id;
        if ((previous?.tamper ?? 0) < CAMERA_TAMPER_GRACE - 1e-8) newCapture = camera.id;
      }
      if (theftSeconds >= CAMERA_TAMPER_GRACE - 1e-8) theftCaptured = true;
    }
  }
  n.closeGuardSeconds = restricted && input.emptyTag && input.closeGuardSees ? n.closeGuardSeconds + dt : 0;
  const cameraConcern = cameras.length > 0 && restricted && input.emptyTag && !tampering;
  const restrictedBreach = restricted && (indoors || !input.publicAuthorized || input.medkits);
  const humanBreach = input.humanSees && (input.handling || restrictedBreach);
  const needleBreach = needleSees && (input.handling || restrictedBreach);
  let suspicion=input.suspicion;
  if(n.verificationSeconds!==null&&n.verificationOrigin){
    if(distance(player,n.verificationOrigin)>1.2){n.verificationSeconds=null;n.verificationState='incomplete';n.concern=100;suspicion=35;n.witnessedSource='verification.incomplete';}
    else {n.verificationSeconds+=dt;if(n.verificationSeconds>=3){n.verificationSeconds=null;n.verificationState='accepted';}}
  }
  if(indoors || visible || !inQueue(player))n.blending=false;
  if (capturingCamera) n.concern = FULL_CONCERN;
  else if (humanBreach || needleBreach || cameraConcern) {
    const rate = humanBreach || needleBreach ? BREACH_CONCERN_PER_SECOND : SILHOUETTE_CONCERN_PER_SECOND;
    n.concern = Math.min(FULL_CONCERN, n.concern + rate * (input.sneaking ? SNEAK_CONCERN_FACTOR : 1) * dt);
  } else if (suspicion === 0) n.concern = 0;

  const newAlert = n.concern >= FULL_CONCERN && suspicion === 0;
  if (newAlert) suspicion = ALERT;
  let source: string | undefined = newCapture ?? capturingCamera;
  if (!source && humanBreach) source = 'security.human';
  if (!source && needleBreach) source = 'needle';
  if (!source && cameraConcern && suspicion > 0) source = cameras[0].id;
  if (source) {
    n.exposureSeconds += dt;
    n.witnessedSource = source;
    if (suspicion > 0 && !newAlert) {
      n.confirmation += dt;
      if (n.confirmation >= CONFIRM_SECONDS) suspicion = PURSUIT;
    }
    const previous = n.sightings[n.sightings.length - 1];
    if (!previous || input.elapsed - previous.elapsed >= 1 || newCapture) {
      n.sightings.push({ position: { ...player }, elapsed: input.elapsed, source });
    }
  } else n.confirmation = 0;
  if (n.closeGuardSeconds >= CLOSE_GUARD_SECONDS - 1e-8) suspicion = PURSUIT;
  if(needleSees&&n.needleTimer>=2){suspicion=80;n.witnessedSource='needle';}
  if (suspicion === 0 && !source) n.witnessedSource = null;
  // Physical visibility still drives Observation and protected interactions. A camera
  // that accepts ordinary walking does not dispatch the patrol to that position.
  const noticed = suspicion > 0 && (input.humanSees || needleSees || Boolean(source));
  return { network: n, visible, noticed, breach: Boolean(source), suspicion, theftCaptured,
    humanWitnessed: Boolean(humanBreach || n.closeGuardSeconds > 0) };
}
