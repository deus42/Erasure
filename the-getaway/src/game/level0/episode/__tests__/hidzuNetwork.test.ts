import {createHidzuNetwork,observeHidzuNetwork} from '../hidzuNetwork';
import type {HidzuNetwork,HidzuEveningConditions} from '../hidzuNetwork';

const input=(network=createHidzuNetwork())=>({network,player:{x:1,y:17},dt:.05,elapsed:0,suspicion:0,publicAuthorized:false,handling:false,medkits:false,cameraLoopActive:false,humanSees:false,lastSeen:null as {x:number;y:number}|null,sees:()=>false});
function frames(source:ReturnType<typeof input>,count:number,conditions?:HidzuEveningConditions){let result=observeHidzuNetwork(source,conditions);for(let i=1;i<count;i++)result=observeHidzuNetwork({...source,network:result.network,suspicion:result.suspicion,elapsed:i*.05},conditions);return result;}

describe('attributable HIDZU network',()=>{
 it('does not criminalize ordinary public visibility or authorized delivery access',()=>{
  for(const player of [{x:0,y:5},{x:1,y:17}]){
   const result=frames({...input(),player,publicAuthorized:true,sees:()=>true},160);
   expect(result.suspicion).toBe(0);expect(result.network.exposureSeconds).toBe(0);expect(result.network.sightings).toEqual([]);
  }
 });
 it('keeps an uncredentialed person on the public side of the checkpoint harmless, while restricted handling remains attributable',()=>{
  for(const player of [{x:-1,y:12},{x:-2,y:14}]){
   const result=frames({...input(),player,humanSees:true,sees:()=>true},100);
   expect(result.suspicion).toBe(0);expect(result.network.sightings).toEqual([]);
  }
  const handling=frames({...input(),player:{x:-.1,y:17.4},handling:true,humanSees:true},41);
  expect(handling.suspicion).toBe(35);
 });
 it('requires two seconds of valid rule-break sight and resets confirmation at a sight break',()=>{
  const source={...input(),humanSees:true};
  let result=frames(source,39);expect(result.suspicion).toBe(0);
  result=observeHidzuNetwork({...source,network:result.network});expect(result.suspicion).toBe(35);
  const partial=frames({...source,network:result.network,suspicion:35},10);expect(partial.suspicion).toBe(35);
  const lost=observeHidzuNetwork({...source,network:partial.network,suspicion:35,humanSees:false});expect(lost.network.confirmation).toBe(0);
  result=frames({...source,network:lost.network,suspicion:35},26);expect(result.suspicion).toBe(80);
 });
 it('keeps human observation active during the camera loop and records only witnessed positions',()=>{
  const camera=frames({...input(),cameraLoopActive:true,sees:()=>true},50);expect(camera.suspicion).toBe(0);
  const human=frames({...input(),cameraLoopActive:true,humanSees:true},50);expect(human.suspicion).toBe(35);
  expect(human.network.sightings.every(s=>s.source==='security.human'&&s.position.x===1)).toBe(true);
  const lost=frames({...input(human.network),player:{x:4,y:9},suspicion:35,lastSeen:{x:1,y:17}},10);
  expect(lost.network.sightings).toEqual(human.network.sightings);
 });
 it('makes medkit removal reportable even under a valid cover',()=>{
  for(const extra of [{medkits:true},{handling:true}])expect(frames({...input(),publicAuthorized:true,humanSees:true,...extra},41).suspicion).toBe(35);
 });
 it('resumes a legacy in-flight pedestrian commitment after three seconds and makes early departure Suspicious only',()=>{
  const network:HidzuNetwork={...createHidzuNetwork(),verificationSeconds:0,verificationOrigin:{x:0,y:9},verificationState:'processing'};
  const completed=frames({...input(network),player:{x:0,y:9}},61);
  expect(completed.network.verificationState).toBe('accepted');expect(completed.suspicion).toBe(0);
  const left=observeHidzuNetwork({...input(network),player:{x:2,y:9}});
  expect(left.network.verificationState).toBe('incomplete');expect(left.suspicion).toBe(35);
 });
 it('dispatches Needle to last observed evidence without acquiring the hidden player',()=>{
  let result=frames({...input(),suspicion:35,lastSeen:{x:1,y:15}},45,{needleActive:true,serviceGapOpen:false});
  expect(result.network.needleMode).toBe('search');expect(result.network.needleVerified).toBe(false);
  const position=result.network.needlePosition;
  result=frames({...input(result.network),player:{x:-10,y:-5},suspicion:35,lastSeen:{x:1,y:15}},50,{needleActive:true,serviceGapOpen:false});
  expect(Math.hypot(result.network.needlePosition.x-1,result.network.needlePosition.y-15)).toBeLessThan(Math.hypot(position.x-1,position.y-15));
  expect(result.network.needleVerified).toBe(false);expect(result.network.sightings).toHaveLength(0);
 });
 it('does not grant blending when watched or outside the authored queue',()=>{
  const n={...createHidzuNetwork(),blending:true};
  expect(observeHidzuNetwork({...input(n),player:{x:-3,y:-4}}).network.blending).toBe(true);
  expect(observeHidzuNetwork({...input(n),player:{x:-3,y:-4},humanSees:true}).network.blending).toBe(false);
  expect(observeHidzuNetwork({...input(n),player:{x:0,y:0}}).network.blending).toBe(false);
 });
});
