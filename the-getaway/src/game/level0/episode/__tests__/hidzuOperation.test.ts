import level0Reducer,{setHidzuEpisodeState,initialLevel0RuntimeState} from '../../../../store/level0RuntimeSlice';
import {jumpWorldClockMinutes} from '../../runtime/worldClock';
import {createHidzuOperation,syncOperation,setOperationNode,chooseOperation,OPERATION_ANCHORS,interactOperation} from '../hidzuOperation';
import {applyClockResult,applySafehouseResearch,createInitialLevel0RunState,departLevel0Operation,restartLevel0Attempt} from '../../runtime/safehouse';
import {decodeLevel0Autosave,writeLevel0Autosave,writeLevel0DepartureTransaction,readLevel0OperationAttemptBaseline,LEVEL0_AUTOSAVE_KEY} from '../../runtime/persistence';
import {getOperationDialogue} from '../hidzuOperationDialogue';
import {stepHidzuEpisode,EPISODE_CACHE} from '../hidzuEpisode';
import type {Level0RunState} from '../../runtime/types';

const start=()=>chooseOperation(syncOperation(createInitialLevel0RunState('operation-test','cover.neighbor'),createHidzuOperation()),'begin');
const choose=(run:Level0RunState,node:Parameters<typeof setOperationNode>[1],id:string)=>chooseOperation(setOperationNode(run,node),id);
const accept=()=>choose(start(),'lira','accept');
const researchBrant=()=>applySafehouseResearch(setOperationNode(choose(accept(),'brant','consult'),null),'research.brant_delivery_protocol').run;
const atMinute=(run:Level0RunState,minute:number)=>applyClockResult(run,jumpWorldClockMinutes(run.worldClock,minute-run.worldClock.currentMinute,run.completion));
const depart=(run=accept())=>{
 const prepared=setOperationNode(run,null);
 const result=departLevel0Operation(prepared,prepared.player.position);
 if(!result.baseline)throw new Error('Departure failed');
 result.run.hidzuEpisode!.operation!.departed=true;
 result.run.hidzuEpisode!.operation!.revision++;
 result.baseline.hidzuEpisode=JSON.parse(JSON.stringify(result.run.hidzuEpisode));
 return result;
};

describe('full Tokyo operation lifecycle',()=>{
 beforeEach(()=>localStorage.clear());
 it('requires reaching the locker latch before opening its action dialogue',()=>{
  let run=depart().run;
  run.hidzuEpisode!.position={x:1.1,y:16.5};
  run=interactOperation(run);
  expect(run.hidzuEpisode?.operation?.node).toBeNull();
  expect(run.hidzuEpisode?.feedback).toBe('operation.cache_approach');
  expect(run.worldClock.pauseOwners).not.toContain('dialogue');
  run.hidzuEpisode!.position={x:1.1,y:17.2};
  run=interactOperation(run);
  expect(run.hidzuEpisode?.operation?.node).toBe('cache');
  expect(run.hidzuEpisode?.operation?.medkits).toBe(false);
 });
 it('starts before acceptance and does not grant medicine or passage at the crossing',()=>{
  const run=start();expect(run.mission).toBe('L0_SAFEHOUSE_INTRO');expect(run.safehouse.insideBoundary).toBe(true);
  expect(run.completion).toEqual({medkitsReturned:false,transitValidated:false});
  expect(choose(run,'safehouse','validate').completion.transitValidated).toBe(false);
  expect(choose(run,'cache','extract').hidzuEpisode?.progress?.extractionSeconds).toBeNull();
  expect(getOperationDialogue(setOperationNode(run,'cache'),false)?.choices.find(choice=>choice.id==='manifest')?.disabled).toBe(true);
 });
 it('records optional knowledge without requiring either contact for departure',()=>{
  const none=depart();expect(none.created).toBe(true);expect(none.run.contacts.naila.consulted).toBe(false);
  let both=choose(accept(),'naila','consult');both=choose(both,'brant','consult');
  expect(both.contacts.naila.consulted&&both.contacts.brant.consulted).toBe(true);
  expect(both.hidzuEpisode?.operation?.evidence).toBe('naila_warning');
  expect(both.abilities.researchState['research.naila_camera_topology']).toBe('available');
 });
 it('persists an immutable departure baseline containing the accepted scene and complete preparation',()=>{
  const prepared=choose(accept(),'naila','consult');
  prepared.worldClock.currentMinute+=.25;prepared.worldClock.currentWorldMillisecond+=15000;
  prepared.hidzuEpisode!.operation!.events[0].minute+=.125;
  const {run,baseline}=depart(prepared);
  expect(writeLevel0DepartureTransaction(localStorage,run,baseline!)).toEqual({status:'written'});
  const read=readLevel0OperationAttemptBaseline(localStorage);expect(read.status).toBe('compatible');
  if(read.status!=='compatible')return;
  const restored=restartLevel0Attempt(read.envelope.payload);
  expect(restored.hidzuEpisode).toEqual(run.hidzuEpisode);
  expect(restored.contacts.naila.consulted).toBe(true);
 });
 it('requires separate handoff and transit validation after live extraction',()=>{
  let run=depart().run;run.hidzuEpisode!.position={...EPISODE_CACHE};run.player.position={...EPISODE_CACHE};
  run=choose(run,'cache','extract');
  let ep:import('../hidzuEpisode').HidzuEpisodeState={...run.hidzuEpisode!,elapsed:18,guardPosition:{x:.8,y:19},security:{mode:'patrol' as const,patrolSeconds:18,facing:{x:-1,y:0},lastSeen:null,searchRemaining:0,recoverySeconds:0}};
  for(let i=0;i<120;i++)ep=stepHidzuEpisode(ep,{x:0,y:0},.05);
  run=syncOperation(run,ep);
  expect(run.hidzuEpisode?.operation?.medkits).toBe(true);
  expect(run.completion.medkitsReturned).toBe(false);
  run=syncOperation(run,{...run.hidzuEpisode!,position:{...OPERATION_ANCHORS.safehouse}});
  expect(run.completion.medkitsReturned).toBe(false);
  run=choose(run,'lira','handoff');expect(run.completion).toEqual({medkitsReturned:true,transitValidated:false});
  run=choose(run,'safehouse','validate');expect(run.completion).toEqual({medkitsReturned:true,transitValidated:true});
  expect(Object.values(run.objectives).every(objective=>objective.status==='completed')).toBe(true);
  expect(run.mission).toBe('L0_DEBRIEF');expect(run.hidzuEpisode?.operation?.node).toBe('debrief');
  expect(getOperationDialogue(run,false)?.choices.map(x=>x.id)).toEqual(['explore','end']);
  writeLevel0Autosave(localStorage,run);expect(decodeLevel0Autosave(localStorage.getItem(LEVEL0_AUTOSAVE_KEY)).status).toBe('compatible');
 });
 it('resolves a committed latch before interception and retains its result between scene checkpoints',()=>{
  let run=depart().run;run.hidzuEpisode!.position={...EPISODE_CACHE};run.player.position={...EPISODE_CACHE};
  run.hidzuEpisode!.operation!.publicAuthorized=true;
  run=choose(run,'cache','extract');
  let ep={...run.hidzuEpisode!,elapsed:25.5,guardPosition:{x:.8,y:19},security:{mode:'patrol' as const,patrolSeconds:25.5,facing:{x:-1,y:0},lastSeen:null,searchRemaining:0,recoverySeconds:0}};
  for(let i=0;i<119;i++)ep=stepHidzuEpisode(ep,{x:0,y:0},.05) as typeof ep;
  expect(ep.operation?.medkits).toBe(false);expect(ep.phase).not.toBe('captured');
  ep=stepHidzuEpisode(ep,{x:0,y:0},.05) as typeof ep;
  expect(ep.operation?.medkits).toBe(true);expect(ep.phase).toBe('return');
  for(let i=0;i<5;i++)ep=stepHidzuEpisode(ep,{x:0,y:0},.05) as typeof ep;
  expect(ep.phase).toBe('captured');
  run=syncOperation(run,ep);
  expect(run.hidzuEpisode?.operation?.node).toBe('interception');
  expect(run.hidzuEpisode?.operation?.medkits).toBe(true);
  expect(run.hidzuEpisode?.operation?.events.filter(e=>e.id==='medkits.secured')).toHaveLength(1);
  expect(run.hidzuEpisode?.operation?.events.some(e=>e.id==='cache.witnessed')).toBe(true);
  expect(run.completion).toEqual({medkitsReturned:false,transitValidated:false});
 });
 it('keeps a six-second observed commitment recoverable through researched Steady Voice',()=>{
  let run=depart(researchBrant()).run;run.hidzuEpisode!.position={...EPISODE_CACHE};run.player.position={...EPISODE_CACHE};
  run.hidzuEpisode!.operation!.publicAuthorized=true;
  run=choose(run,'cache','extract');
  run.hidzuEpisode={...run.hidzuEpisode!,elapsed:25.5,guardPosition:{x:.8,y:19},security:{mode:'patrol',patrolSeconds:25.5,facing:{x:-1,y:0},lastSeen:null,searchRemaining:0,recoverySeconds:0}};
  let state={...initialLevel0RuntimeState,run};
  for(let i=0;i<125;i++)state=level0Reducer(state,setHidzuEpisodeState(stepHidzuEpisode(state.run!.hidzuEpisode!,{x:0,y:0},.05))) as typeof state;
  expect(state.run!.hidzuEpisode!.operation!.medkits).toBe(true);
  expect(state.run!.hidzuEpisode!.operation!.node).toBe('interception');
  expect(state.run!.paranoia).toBeGreaterThan(0);
  expect(getOperationDialogue(state.run!,false)!.choices.find(choice=>choice.id==='talk')!.disabled).toBe(false);
  const resolved=chooseOperation(state.run!,'talk');
  expect(resolved.mission).not.toBe('L0_FAILED');
  expect(resolved.hidzuEpisode!.operation!.medkits).toBe(true);
  expect(resolved.hidzuEpisode!.operation!.network.escapeGrace).toBe(8);
  expect(resolved.hidzuEpisode!.operation!.publicAuthorized).toBe(true);
  const exited=syncOperation(resolved,{...resolved.hidzuEpisode!,position:{x:-1,y:12}});
  expect(exited.hidzuEpisode!.operation!.publicAuthorized).toBe(false);
 });
 it('does not describe an earlier sighting as witnessed case removal',()=>{
  const run=depart().run,ep=JSON.parse(JSON.stringify(run.hidzuEpisode!));
  ep.phase='return';ep.operation.medkits=true;ep.progress.directlyObserved=false;
  ep.operation.network.sightings=[{position:{x:1,y:16},elapsed:5,source:'camera.logistics.entry'}];
  const next=syncOperation(run,ep);
  expect(next.hidzuEpisode?.operation?.medkits).toBe(true);
  expect(next.hidzuEpisode?.operation?.events.some(e=>e.id==='cache.witnessed')).toBe(false);
 });
 it('keeps recognition and the five-minute copy separate and idempotent',()=>{
  let run=depart(choose(accept(),'naila','consult')).run;
  const before=run.worldClock.currentMinute;
  run=choose(run,'manifest','recognize');expect(run.hidzuEpisode?.operation?.evidence).toBe('manifest_recognized');
  expect(run.worldClock.currentMinute).toBe(before);
  run=chooseOperation(run,'copy');expect(run.worldClock.currentMinute).toBe(before+5);
  expect(run.hidzuEpisode?.operation?.evidence).toBe('manifest_copied');
  expect(chooseOperation(run,'copy').worldClock.currentMinute).toBe(before+5);
 });
 it('does not clear attention at the safehouse or allow a watched handoff',()=>{
  let run=depart().run;
  run=syncOperation(run,{...run.hidzuEpisode!,position:OPERATION_ANCHORS.safehouse,suspicion:65,phase:'return'});
  expect(run.surveillance.level).toBe('suspicious');expect(run.safehouse.insideBoundary).toBe(true);
  expect(choose(run,'lira','handoff').completion.medkitsReturned).toBe(false);
 });
 it('preserves interrupted extraction without granting the mission item on Continue',()=>{
  let run=depart().run;run=choose(run,'cache','extract');
  run=syncOperation(run,{...run.hidzuEpisode!,progress:{...run.hidzuEpisode!.progress!,extractionSeconds:2}});
  writeLevel0Autosave(localStorage,run);const read=decodeLevel0Autosave(localStorage.getItem(LEVEL0_AUTOSAVE_KEY));
  expect(read.status).toBe('compatible');if(read.status!=='compatible')return;
  expect(read.envelope.payload.hidzuEpisode?.operation?.medkits).toBe(false);
  expect(read.envelope.payload.hidzuEpisode?.progress?.extractionSeconds).toBeNull();
 });
 it('presents identical action identities in English and Ukrainian',()=>{
  const run=setOperationNode(accept(),'naila');
  expect(getOperationDialogue(run,true)?.choices.map(x=>x.id)).toEqual(getOperationDialogue(run,false)?.choices.map(x=>x.id));
  expect(interactOperation(setOperationNode(run,null)).hidzuEpisode?.operation?.node).toBe('safehouse');
 });
 it('runs a scheduled clean camera loop, permits interruption, and preserves once-only history',()=>{
  let run=depart(applySafehouseResearch(setOperationNode(choose(accept(),'naila','consult'),null),'research.naila_camera_topology').run).run;
  run=atMinute(run,1320);
  run.hidzuEpisode!.position={...OPERATION_ANCHORS.camera};run.player.position={...OPERATION_ANCHORS.camera};
  run=choose(run,'camera','loop');expect(run.hidzuEpisode!.operation!.cameraHistory).toBe('unused');
  let ep=run.hidzuEpisode!;
  for(let i=0;i<20;i++)ep=stepHidzuEpisode(ep,{x:0,y:0},.05);
  run=syncOperation(run,ep);run=interactOperation(run);
  expect(run.hidzuEpisode!.operation!.cameraStartingSeconds).toBeNull();expect(run.hidzuEpisode!.operation!.cameraHistory).toBe('unused');
  run=choose(run,'camera','loop');ep=run.hidzuEpisode!;
  for(let i=0;i<60;i++)ep=stepHidzuEpisode(ep,{x:0,y:0},.05);
  run=syncOperation(run,ep);
  expect(ep.operation!.cameraHistory).toBe('clean');expect(ep.operation!.cameraUntil).toBeCloseTo(ep.elapsed+12);
  expect(ep.suspicion).toBe(0);expect(ep.operation!.network.sightings.some(s=>s.source==='camera.feed_change')).toBe(false);
  const until=ep.operation!.cameraUntil;run=choose(run,'camera','loop');expect(run.hidzuEpisode!.operation!.cameraUntil).toBe(until);
  writeLevel0Autosave(localStorage,run);expect(decodeLevel0Autosave(localStorage.getItem(LEVEL0_AUTOSAVE_KEY)).status).toBe('compatible');
 });
 it('makes repeated unsupported breakaway a factual capture and restores the baseline exactly',()=>{
  const {run:initial,baseline}=depart();
  let run=syncOperation(initial,{...initial.hidzuEpisode!,phase:'captured',suspicion:80});
  expect(chooseOperation(run,'leave')).toBe(run);
  run=chooseOperation(run,'escape');expect(run.mission).not.toBe('L0_FAILED');expect(run.paranoia).toBe(40);
  expect(run.hidzuEpisode!.operation!.network.escapeGrace).toBe(8);
  run=syncOperation(run,{...run.hidzuEpisode!,phase:'captured'});
  expect(getOperationDialogue(run,false)!.choices.slice(-1)[0]!.label).toContain('capture');
  run=chooseOperation(run,'escape');expect(run.failureCause).toBe('failure.capture');
  expect(run.failureSourceId).toBe('interception.failed_breakaway');
  writeLevel0Autosave(localStorage,run);expect(decodeLevel0Autosave(localStorage.getItem(LEVEL0_AUTOSAVE_KEY)).status).toBe('compatible');
  const restored=restartLevel0Attempt(baseline!);expect(restored.paranoia).toBe(0);expect(restored.hidzuEpisode!.operation!.interceptions).toBe(0);
 });
 it('requires lit Steady Voice for social resolution and permits it only once',()=>{
  let unsupported=depart(choose(accept(),'brant','consult')).run;
  unsupported=syncOperation(unsupported,{...unsupported.hidzuEpisode!,phase:'captured',suspicion:80});
  expect(unsupported.abilities.heldAbilityIds).toContain('ability.negotiate');
  expect(unsupported.facts.known['fact.brant.delivery_protocol']).toBeDefined();
  expect(getOperationDialogue(unsupported,false)!.choices.find(c=>c.id==='talk')!.disabled).toBe(true);
  expect(chooseOperation(unsupported,'talk')).toEqual(unsupported);
  let run=depart(researchBrant()).run;
  run=syncOperation(run,{...run.hidzuEpisode!,phase:'captured',suspicion:80});
  const before=run.worldClock.currentMinute;run=chooseOperation(run,'talk');
  expect(run.worldClock.currentMinute).toBe(before+5);expect(run.surveillance.level).toBe('pursuit');
  expect(run.hidzuEpisode!.suspicion).toBe(65);expect(Object.values(run.rpg.gateResolutions).slice(-1)[0]?.status).toBe('met');
  run=setOperationNode(run,'interception');
  expect(getOperationDialogue(run,false)!.choices.find(c=>c.id==='talk')!.disabled).toBe(true);
  expect(chooseOperation(run,'talk')).toEqual(run);
  const locked=depart(researchBrant()).run;locked.paranoia=40;
  const intercepted=setOperationNode(locked,'interception');
  expect(getOperationDialogue(intercepted,false)!.choices.find(c=>c.id==='talk')!.disabled).toBe(true);
  expect(chooseOperation(intercepted,'talk')).toEqual(intercepted);
 });
 it('aborts an extraction through the normal interaction without granting medicine',()=>{
  let run=choose(depart().run,'cache','extract');run=interactOperation(run);
  expect(run.hidzuEpisode!.progress!.extractionSeconds).toBeNull();expect(run.hidzuEpisode!.operation!.medkits).toBe(false);
  expect(run.hidzuEpisode!.progress!.interruptions).toBe(1);
 });

});

it('preserves a 21:55 delivery check through curfew and Continue until the player exits',()=>{
 let run=depart(choose(accept(),'brant','consult')).run;
 run=syncOperation(run,{...run.hidzuEpisode!,position:{x:-3.6,y:13.3}});
 run=atMinute(run,1315);
 run=choose(run,'gate','public_entry');
 expect(run.worldClock.currentMinute).toBe(1325);
 expect(run.hidzuEpisode?.operation?.publicAuthorized).toBe(true);
 writeLevel0Autosave(localStorage,run);
 const saved=decodeLevel0Autosave(localStorage.getItem(LEVEL0_AUTOSAVE_KEY));
 expect(saved.status).toBe('compatible');if(saved.status!=='compatible')return;
 run=saved.envelope.payload;
 expect(run.hidzuEpisode?.operation?.publicAuthorized).toBe(true);
 run=syncOperation(run,{...run.hidzuEpisode!,position:{x:1,y:12}});
 expect(run.hidzuEpisode?.operation?.publicAuthorized).toBe(true);
 run=syncOperation(run,{...run.hidzuEpisode!,position:{x:-1,y:12}});
 expect(run.hidzuEpisode?.operation?.publicAuthorized).toBe(false);
 expect(choose(run,'gate','public_entry').hidzuEpisode?.operation?.publicAuthorized).toBe(false);
 writeLevel0Autosave(localStorage,run);
 const exited=decodeLevel0Autosave(localStorage.getItem(LEVEL0_AUTOSAVE_KEY));
 expect(exited.status).toBe('compatible');
 if(exited.status==='compatible')expect(exited.envelope.payload.hidzuEpisode?.operation?.publicAuthorized).toBe(false);
});
