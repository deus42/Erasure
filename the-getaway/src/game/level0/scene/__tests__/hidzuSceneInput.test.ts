jest.mock('phaser',()=>({__esModule:true,default:{Scene:class {},GameObjects:{Container:class {}},Input:{Keyboard:{JustDown:()=>false}},Math:{Clamp:(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n)),Distance:{Between:(x:number,y:number,a:number,b:number)=>Math.hypot(x-a,y-b)}}}}));
import { HidzuEpisodeScene, type HidzuSceneRuntime } from '../HidzuEpisodeScene';
import {createInitialLevel0RunState} from '../../runtime/safehouse';
import {chooseOperation,createHidzuOperation,syncOperation,setOperationNode,interactOperation,type OperationAnchor} from '../../episode/hidzuOperation';
import {EPISODE_SPAWN,type HidzuEpisodeState} from '../../episode/hidzuEpisode';
import type {WorldPoint} from '../../layout/types';

type TestScene={model:HidzuEpisodeState;hero:object;manifest:object;destination:WorldPoint|null;controls:Record<string,{isDown:boolean;reset:jest.Mock}>;cameras:object;present:jest.Mock;footstep:jest.Mock;startAudio:jest.Mock;load:Record<string,jest.Mock>;interaction():void;approachContact(id:OperationAnchor):void;approachKnownPlace(id:string):void;preload():void;update(time:number,delta:number):void;};
function fixture(){
 let run=chooseOperation(syncOperation(createInitialLevel0RunState('scene-input','cover.neighbor'),createHidzuOperation()),'begin');
 const runtime={getRun:()=>run,isMovementPaused:()=>run.worldClock.pauseOwners.length>0,isObservationActive:()=>run.worldClock.pauseOwners.includes('observation'),onEpisodeCheckpoint:jest.fn((ep:HidzuEpisodeState)=>{run=syncOperation(run,ep);}),onOperationInteraction:jest.fn((id?:OperationAnchor)=>{run=interactOperation(run,id);}),onSceneFailure:jest.fn()};
 const scene=new HidzuEpisodeScene(runtime as unknown as HidzuSceneRuntime) as unknown as TestScene;
 scene.model=JSON.parse(JSON.stringify(run.hidzuEpisode));scene.hero={};scene.destination={x:0,y:2};
 scene.manifest={width:1600,height:1000,origin:{x:800,y:500},axisX:{x:820,y:510},axisY:{x:780,y:510}};
 scene.controls=Object.fromEntries(['W','A','S','D','E','O','SHIFT','UP','LEFT','DOWN','RIGHT'].map(key=>[key,{isDown:false,reset:jest.fn()}]));
 scene.cameras={main:{width:800,height:600,zoom:1,midPoint:{x:800,y:500},centerOn:jest.fn()}};
 scene.present=jest.fn();scene.footstep=jest.fn();scene.startAudio=jest.fn();
 return {scene,runtime,getRun:()=>run,setRun:(next:typeof run)=>{run=next;}};
}
describe('accepted scene control continuity',()=>{
 it('keeps a clicked destination through unrelated ledger revisions',()=>{
  const f=fixture();const next=JSON.parse(JSON.stringify(f.getRun()));next.hidzuEpisode.operation.revision++;next.paranoia=5;f.setRun(next);
  f.scene.update(1000,50);
  expect(f.scene.destination).toEqual({x:0,y:2});expect(f.scene.model.position.y).toBeGreaterThan(0);
  expect(f.scene.controls.W.reset).not.toHaveBeenCalled();expect(f.scene.present).toHaveBeenCalledWith(true);
 });
 it('cancels the prior destination when dialogue acquires control, without moving during pause',()=>{
  const f=fixture();f.setRun(setOperationNode(f.getRun(),'lira'));
  f.scene.update(1000,50);
  expect(f.scene.destination).toBeNull();expect(f.scene.controls.W.reset).toHaveBeenCalled();
  expect(f.scene.model.position).toEqual(EPISODE_SPAWN);expect(f.scene.present).toHaveBeenCalledWith(false);
 });
 it('accepts the first click after dialogue closes even before the next scene synchronization',()=>{
  const f=fixture();
  const opened=setOperationNode(f.getRun(),'lira');
  f.scene.model=opened.hidzuEpisode!;
  f.setRun(setOperationNode(opened,null));
  f.scene.destination={x:0,y:2};
  f.scene.update(1000,50);
  expect(f.scene.destination).toEqual({x:0,y:2});
  expect(f.scene.model.position.y).toBeGreaterThan(0);
  expect(f.scene.controls.W.reset).not.toHaveBeenCalled();
 });
 it('replaces a clicked path with a new physical keyboard direction immediately',()=>{
  const f=fixture();f.scene.controls.D.isDown=true;f.scene.update(1000,50);
  expect(f.scene.destination).toBeNull();expect(f.scene.model.position.x).not.toBe(0);
  expect(f.scene.footstep).toHaveBeenCalled();
 });
 it('approaches a clicked contact on the ground and talks on a second click within reach',()=>{
  const f=fixture();f.scene.approachContact('lira');
  expect(f.scene.destination).toEqual({x:-2.5,y:.8});expect(f.runtime.onOperationInteraction).not.toHaveBeenCalled();
  for(let i=0;i<30;i++)f.scene.update(1000+i*50,50);
  const distance=Math.hypot(f.scene.model.position.x+2.5,f.scene.model.position.y-.8);
  expect(distance).toBeLessThan(1.4);expect(distance).toBeGreaterThan(.5);
  f.scene.approachContact('lira');
  expect(f.runtime.onOperationInteraction).toHaveBeenCalledWith('lira');
  expect(f.getRun().hidzuEpisode?.operation?.node).toBe('lira');expect(f.scene.destination).toBeNull();
 });
 it('publishes actual simulation checkpoints while retaining accepted cast and separate named contacts',()=>{
  const f=fixture();f.scene.load={json:jest.fn(),image:jest.fn(),spritesheet:jest.fn(),on:jest.fn()};f.scene.preload();
  expect(f.scene.load.spritesheet).toHaveBeenCalledWith('hidzu-episode:cast','/characters/hidzu-cast/atlas.png',{frameWidth:256,frameHeight:256});
  expect(f.scene.load.image).toHaveBeenCalledWith('hidzu-episode:contacts','/characters/hidzu-contacts/atlas.png');
  expect(f.scene.load.json).toHaveBeenCalledWith('episode:contact-frames','/characters/hidzu-contacts/source.json');
  for(let i=0;i<5;i++)f.scene.update(1000+i*50,50);
  expect(f.runtime.onEpisodeCheckpoint).toHaveBeenCalled();expect(f.getRun().hidzuEpisode?.position.y).toBeGreaterThan(0);
 });
 it('targets the visible checkpoint guard from adjacent public pavement',()=>{
  const f=fixture();f.scene.model.position={x:-3.6,y:13.3};
  f.scene.approachContact('gate');
  expect(f.runtime.onOperationInteraction).toHaveBeenCalledWith('gate');
  expect(f.getRun().hidzuEpisode?.operation?.node).toBe('gate');
  expect(f.scene.destination).toBeNull();
 });
 it('makes a verified yard-label click an ordinary movement command without revealing or awarding the case',()=>{
  const f=fixture();f.scene.destination=null;
  f.scene.approachKnownPlace('hidzu');expect(f.scene.destination).toBeNull();
  let run=chooseOperation(setOperationNode(f.getRun(),'lira'),'accept');
  run.hidzuEpisode!.operation!.route='public';run.hidzuEpisode!.operation!.publicAuthorized=true;f.setRun(run);
  const before=JSON.stringify(run);f.scene.approachKnownPlace('hidzu');
  expect(f.scene.destination).toEqual({x:1,y:15.5});expect(JSON.stringify(f.getRun())).toBe(before);
  expect(f.runtime.onOperationInteraction).not.toHaveBeenCalled();
  f.scene.destination=null;run=setOperationNode(run,'george');f.setRun(run);
  f.scene.approachKnownPlace('hidzu');expect(f.scene.destination).toBeNull();
  run=setOperationNode(run,null);run.hidzuEpisode!.operation!.publicAuthorized=false;f.setRun(run);
  f.scene.approachKnownPlace('hidzu');expect(f.scene.destination).toBeNull();
 });
 it('walks to the locker latch instead of stopping at the exposed outer interaction radius',()=>{
  const f=fixture(),run=f.getRun();run.hidzuEpisode!.position={x:1,y:16.5};run.hidzuEpisode!.operation!.departed=true;run.hidzuEpisode!.operation!.publicAuthorized=true;
  f.scene.model=JSON.parse(JSON.stringify(run.hidzuEpisode));f.scene.approachContact('cache');
  expect(f.runtime.onOperationInteraction).not.toHaveBeenCalled();
  for(let i=0;i<12;i++)f.scene.update(1000+i*50,50);
  expect(Math.hypot(f.scene.model.position.x-1.1,f.scene.model.position.y-17.4)).toBeLessThan(.35);
  expect(f.scene.model.operation?.medkits).toBe(false);
  f.scene.approachContact('cache');expect(f.runtime.onOperationInteraction).toHaveBeenCalledWith('cache');
  expect(f.getRun().hidzuEpisode?.operation?.node).toBe('cache');
 });
 it('makes Interact near the locker approach its latch before opening the same physical interaction',()=>{
  const f=fixture(),run=f.getRun();run.hidzuEpisode!.position={x:1.1,y:16.5};run.hidzuEpisode!.operation!.departed=true;run.hidzuEpisode!.operation!.publicAuthorized=true;
  f.scene.model=JSON.parse(JSON.stringify(run.hidzuEpisode));f.scene.interaction();
  expect(f.runtime.onOperationInteraction).not.toHaveBeenCalled();
  for(let i=0;i<12;i++)f.scene.update(1000+i*50,50);
  expect(Math.hypot(f.scene.model.position.x-1.1,f.scene.model.position.y-17.4)).toBeLessThan(.35);
  f.scene.interaction();
  expect(f.getRun().hidzuEpisode?.operation?.node).toBe('cache');
  expect(f.getRun().hidzuEpisode?.operation?.medkits).toBe(false);
 });
});


it('steers toward a physically discovered cover entrance without granting recovery or bypassing pause',()=>{
 const f=fixture();f.scene.destination=null;
 f.scene.approachKnownPlace('hide.service_recess');expect(f.scene.destination).toBeNull();
 let run=chooseOperation(setOperationNode(f.getRun(),'lira'),'accept');
 // Stand beside the service screen so its entrance is physically discovered.
 run.hidzuEpisode!.position={x:0,y:0};run=syncOperation(run,run.hidzuEpisode!);f.setRun(run);
 const before=JSON.stringify(run);f.scene.approachKnownPlace('hide.service_recess');
 expect(f.scene.destination).toEqual({x:1.3,y:4.2});expect(JSON.stringify(f.getRun())).toBe(before);
 expect(f.runtime.onOperationInteraction).not.toHaveBeenCalled();
 f.scene.destination=null;f.setRun(setOperationNode(run,'george'));
 f.scene.approachKnownPlace('hide.service_recess');expect(f.scene.destination).toBeNull();
});


it('uses a known contact name for the same physical approach and explicit conversation, respecting pause',()=>{
 const f=fixture();f.scene.destination=null;
 f.scene.approachKnownPlace('naila');expect(f.scene.destination).toBeNull();
 let run=chooseOperation(setOperationNode(f.getRun(),'lira'),'accept');f.setRun(run);
 f.scene.approachKnownPlace('naila');
 expect(f.scene.destination).toEqual({x:-4.33407,y:-4.01563});
 expect(f.runtime.onOperationInteraction).not.toHaveBeenCalled();
 f.scene.model.position={x:-4.33407,y:-4.01563};
 f.scene.approachKnownPlace('naila');
 expect(f.runtime.onOperationInteraction).toHaveBeenCalledWith('naila');
 expect(f.getRun().hidzuEpisode?.operation?.node).toBe('naila');
 run=setOperationNode(f.getRun(),'george');f.setRun(run);f.scene.destination=null;f.runtime.onOperationInteraction.mockClear();
 f.scene.approachKnownPlace('brant');
 expect(f.scene.destination).toBeNull();expect(f.runtime.onOperationInteraction).not.toHaveBeenCalled();
});
