import * as hidingGeometry from '../hidzuEpisode';
import { operationNextAction, operationAdvisories, operationDossier, operationFeed, operationKnownMarkers } from '../hidzuKnowledge';
import {createHidzuOperation,chooseOperation,setOperationNode,syncOperation} from '../hidzuOperation';
import {createInitialLevel0RunState} from '../../runtime/safehouse';
import {getOperationDialogue} from '../hidzuOperationDialogue';
const start=()=>chooseOperation(syncOperation(createInitialLevel0RunState('knowledge','cover.neighbor'),createHidzuOperation()),'begin');
const accept=()=>chooseOperation(setOperationNode(start(),'lira'),'accept');
describe('operation information boundaries',()=>{
 it('never reveals cameras or exact objectives by opening an unknown map or feed',()=>{
  const run=start(),before=JSON.stringify(run);
  expect(operationKnownMarkers(run,false).map(m=>m.id)).toEqual(['safehouse','lira']);
  for(const uk of [false,true]){
   const feed=operationFeed(run,uk);expect(feed).toHaveLength(5);
   expect(feed.join(' ')).not.toMatch(/Cold Iron|Naila|Найла|manifest|накладн/);
   expect(operationDossier(run,uk).join(' ')).not.toMatch(/camera\.logistics|camera_topology/);
  }
  expect(JSON.stringify(run)).toBe(before);
 });
 it('separates district guidance from contact-supplied precision and physical discovery',()=>{
  let run=accept();expect(operationKnownMarkers(run,false).find(m=>m.id==='hidzu')?.exact).toBe(false);
  expect(operationKnownMarkers(run,false).some(m=>m.id==='camera-terminal')).toBe(false);
  run.hidzuEpisode!.operation!.network.discoveredCameraIds.push('camera.logistics.entry');
  expect(operationKnownMarkers(run,false).filter(m=>m.id.startsWith('camera.'))).toHaveLength(1);
  run=chooseOperation(setOperationNode(run,'naila'),'consult');
  expect(operationKnownMarkers(run,false).filter(m=>m.id.startsWith('camera.'))).toHaveLength(2);
  expect(operationKnownMarkers(run,false).some(m=>m.id==='camera-terminal')).toBe(true);
 });
 it('requires confirmed eligible local evidence and 15 world minutes for advisory text',()=>{
  const run=accept(),op=run.hidzuEpisode!.operation!,minute=run.worldClock.currentMinute;
  op.events.push({id:'camera.loop',detail:'clean',minute:minute-20},{id:'medkits.secured',detail:'unobserved',minute:minute-20});
  expect(operationAdvisories(run,false)).toEqual([]);
  op.events.push({id:'camera.loop',detail:'traced',minute});
  expect(operationAdvisories(run,false)).toEqual([]);
  run.worldClock.currentMinute+=15;expect(operationAdvisories(run,false)).toHaveLength(1);
  for(const id of ['verification.incomplete','needle.verified','public.closed','cache.witnessed'])op.events.push({id,detail:'confirmed',minute});
  for(const uk of [false,true])expect(operationAdvisories(run,uk)).toHaveLength(3);
  expect(operationAdvisories(run,false).join(' ')).not.toMatch(/protagonist|Neighbor|Lira|Cold Iron/);
 });
 it('identifies the delivery entrance only after the guard grants public cover, without exposing the locker',()=>{
  const run=accept();
  expect(operationKnownMarkers(run,false).find(m=>m.id==='hidzu')).toMatchObject({exact:false,label:'HIDZU'});
  run.hidzuEpisode!.operation!.route='public';run.hidzuEpisode!.operation!.publicAuthorized=true;
  expect(operationKnownMarkers(run,false).find(m=>m.id==='hidzu')).toMatchObject({exact:true,label:'HIDZU · delivery yard',position:{x:1,y:15.5}});
  expect(operationKnownMarkers(run,true).find(m=>m.id==='hidzu')?.label).toContain('двір доставок');
  expect(operationKnownMarkers(run,false).some(m=>m.id==='cache')).toBe(false);
  run.hidzuEpisode!.operation!.publicAuthorized=false;
  expect(operationKnownMarkers(run,false).find(m=>m.id==='hidzu')?.exact).toBe(true);
 });
 it('retains separate pause ownership and never awards facts or time for feed reading',()=>{
  let run=setOperationNode(accept(),'dossier');const facts=run.facts,minute=run.worldClock.currentMinute;
  run=chooseOperation(run,'social');expect(run.hidzuEpisode?.operation?.node).toBe('social');
  expect(run.worldClock.pauseOwners).toContain('dialogue');
  expect(getOperationDialogue(run,false)?.lines).toHaveLength(5);
  run=chooseOperation(run,'dossier');expect(run.hidzuEpisode?.operation?.node).toBe('dossier');
  expect(run.facts).toEqual(facts);expect(run.worldClock.currentMinute).toBe(minute);
  run=chooseOperation(run,'leave');expect(run.worldClock.pauseOwners).not.toContain('dialogue');
 });
 it('shows equivalent authored knowledge, provenance and real chronology in both languages',()=>{
  const run=chooseOperation(setOperationNode(accept(),'naila'),'consult');
  expect(operationDossier(run,false).join(' ')).toContain('Lira’s briefing');
  expect(operationDossier(run,true).join(' ')).toContain('Розмова з Лірою');
  expect(operationDossier(run,false).join(' ')).toContain('Consulted Naila');
  expect(operationDossier(run,false).join(' ')).not.toContain('Copied the manifest');
  for(const node of ['intro','lira','naila','brant','safehouse','departure','gate','cache','manifest','camera','interception','debrief','dossier','social','george','coffee','shrine','blend'] as const){
   for(const uk of [false,true]){const dialogue=getOperationDialogue(setOperationNode(run,node),uk);expect(dialogue?.choices.length).toBeGreaterThan(0);expect(JSON.stringify(dialogue)).not.toMatch(/undefined|NaN/);}
  }
 });
});

it('teaches the current transaction rather than sending preparation or delivery back to the patrol',()=>{
 const run=accept();
 expect(operationNextAction(run,false)).toContain('review departure');
 expect(operationNextAction(run,true)).toContain('підтвердьте вихід');
 run.hidzuEpisode!.operation!.departed=true;
 expect(operationNextAction(run,false)).toContain('From 21:00 the checkpoint takes deliveries: press E there with Ban’s protocol.');
 run.hidzuEpisode!.operation!.publicAuthorized=true;
 expect(operationNextAction(run,false)).toContain('Cross the open barrier');
 expect(operationNextAction(run,true)).toContain('Перетніть відкритий шлагбаум');
 run.hidzuEpisode!.position={x:1,y:14};run.worldClock.curfewActive=true;
 expect(operationNextAction(run,false)).toContain('Find the service locker');
 expect(operationNextAction(run,false)).not.toContain('Public processing is closed');
 run.hidzuEpisode!.operation!.medkits=true;
 expect(operationNextAction(run,false)).toContain('hand it over');
 run.completion.medkitsReturned=true;
 expect(operationNextAction(run,false)).toContain('validate');
 run.surveillance.level='pursuit';
 expect(operationNextAction(run,false)).toContain('Break sight');
});


it('distinguishes a watched latch from suspicion and keeps the unobserved start cue local',()=>{
 const run=accept();run.hidzuEpisode!.operation!.departed=true;run.hidzuEpisode!.position={x:1.1,y:17.2};
 run.surveillance={level:'clear',directlyObserved:true};
 expect(operationNextAction(run,false)).toContain('Move behind cover');
 run.hidzuEpisode!.operation!.publicAuthorized=true;expect(operationNextAction(run,false)).toContain('Remain at the latch');
 expect(getOperationDialogue(setOperationNode(run,'cache'),false)!.lines.join(' ')).toContain('Clear, but watched');
 expect(getOperationDialogue(setOperationNode(run,'cache'),true)!.lines.join(' ')).toContain('Підозри немає');
 run.surveillance.directlyObserved=false;
 expect(operationNextAction(run,false)).toContain('Locker clear');
 expect(operationNextAction(run,true)).toContain('Шафа поза наглядом');
 run.hidzuEpisode!.position={x:0,y:0};expect(operationNextAction(run,false)).not.toContain('Locker clear');
 run.hidzuEpisode!.position={x:1.1,y:17.2};run.surveillance.level='pursuit';
 expect(operationNextAction(run,false)).toContain('Break sight');
});


it('keeps authored recovery guidance visible while paused and distinguishes actual recovery',()=>{
 const run=accept();run.hidzuEpisode!.operation!.departed=true;
 run.surveillance={level:'pursuit',directlyObserved:false};
 const before=JSON.stringify(run);
 expect(operationNextAction(run,false)).toContain('low service screen');
 expect(operationNextAction(run,false)).toContain('crossing end');
 expect(operationNextAction(run,true)).toContain('край біля переходу');
 expect(JSON.stringify(run)).toBe(before);
 run.hidzuEpisode!.feedback='episode.recovering';
 expect(operationNextAction(run,false)).toContain('Cover is holding');
 expect(operationNextAction(run,false)).toContain('O also pauses recovery');
 expect(operationNextAction(run,true)).toContain('Укриття працює');
 run.hidzuEpisode!.feedback='episode.searching';
 expect(operationNextAction(run,false)).not.toContain('Cover is holding');
 run.surveillance.level='clear';
 expect(operationNextAction(run,false)).not.toContain('Cover is holding');
});


it('discovers physical hiding entrances only through nearby sight and remembers them without granting recovery',()=>{
 let run=accept();
 expect(operationKnownMarkers(run,false).some(m=>m.id.startsWith('hide.'))).toBe(false);
 run.hidzuEpisode!.position={x:-12,y:-6};run=syncOperation(run,run.hidzuEpisode!);
 expect(operationKnownMarkers(run,false).some(m=>m.id.startsWith('hide.'))).toBe(false);
 run.hidzuEpisode!.position={x:0,y:0};
 const sight=jest.spyOn(hidingGeometry,'episodeSightDistance').mockReturnValue(0);
 run=syncOperation(run,run.hidzuEpisode!);
 expect(operationKnownMarkers(run,false).some(m=>m.id.startsWith('hide.'))).toBe(false);sight.mockRestore();
 run=syncOperation(run,run.hidzuEpisode!);
 expect(operationKnownMarkers(run,false).find(m=>m.id==='hide.service_recess')).toMatchObject({position:{x:1.3,y:4.2},exact:true});
 expect(operationKnownMarkers(run,true).find(m=>m.id==='hide.service_recess')?.label).toContain('Укриття біля огорожі');
 expect(operationKnownMarkers(run,false).some(m=>m.id==='hide.maintenance_bay')).toBe(false);
 run.hidzuEpisode!.position={x:-12,y:-6};run.hidzuEpisode!.suspicion=80;run=syncOperation(run,run.hidzuEpisode!);
 expect(operationKnownMarkers(run,false).some(m=>m.id==='hide.service_recess')).toBe(true);
 expect(run.surveillance.level).toBe('pursuit');
 expect(run.hidzuEpisode!.progress?.recoveries).toBe(0);
});


it('marks actual cover on the current side without selecting a safe side from hidden observers',()=>{
 const run=accept();run.mapKnowledge.discoveredLocationIds.push('hide.service_recess');
 run.hidzuEpisode!.position={x:4.3,y:3.2};run.surveillance={level:'pursuit',directlyObserved:false};
 run.hidzuEpisode!.feedback='episode.cover_needed';
 expect(operationKnownMarkers(run,false).find(m=>m.id==='hide.service_recess')?.position).toEqual({x:4.2,y:4.2});
 expect(operationNextAction(run,false)).toContain('outside a hiding position');
 expect(operationNextAction(run,true)).toContain('поза місцем укриття');
 run.hidzuEpisode!.operation!.network.needlePosition={x:4.2,y:4.5};
 expect(operationKnownMarkers(run,false).find(m=>m.id==='hide.service_recess')?.position).toEqual({x:4.2,y:4.2});
 run.surveillance.directlyObserved=true;
 expect(operationNextAction(run,false)).not.toContain('Out of sight');
});
