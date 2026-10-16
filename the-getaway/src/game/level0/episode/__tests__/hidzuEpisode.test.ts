import {createHidzuEpisode,stepHidzuEpisode,interactHidzuEpisode,episodeWalkable,guardSeesPlayer,EPISODE_CACHE,EPISODE_EXIT,EPISODE_CONTACT,episodeOccludingSources,chooseHidzuEpisode,resumeHidzuEpisode} from '../hidzuEpisode';
import {createInitialLevel0RunState} from '../../runtime/safehouse';
import {decodeLevel0Autosave,writeLevel0Autosave,LEVEL0_AUTOSAVE_KEY} from '../../runtime/persistence';

describe('HIDZU playable encounter',()=>{
 it('blocks the whole checkpoint and source buildings but leaves a service route',()=>{
  for(let y=10.6;y<15.1;y+=.25)expect(episodeWalkable({x:-.2,y})).toBe(false);
  expect(episodeWalkable({x:-8,y:7})).toBe(false);
  expect(episodeWalkable({x:4.2,y:12})).toBe(true);
  expect(episodeWalkable(EPISODE_CACHE)).toBe(true);
 });
 it('cannot walk through the checkpoint, even on a long browser frame',()=>{
  const state={...createHidzuEpisode(),position:{x:.21,y:12}};
  const next=stepHidzuEpisode(state,{x:-1,y:0},10);
  expect(next.position.x).toBeGreaterThanOrEqual(.21);
 });
 it('detects the forward cone and respects the service screen',()=>{
  expect(guardSeesPlayer({x:.8,y:14},{x:.8,y:17},{x:0,y:-1})).toBe(true);
  expect(guardSeesPlayer({x:.8,y:18},{x:.8,y:17},{x:0,y:-1})).toBe(false);
  expect(guardSeesPlayer({x:2,y:7},{x:4,y:7},{x:-1,y:0})).toBe(false);
 });
 it('slides along the service wall without crossing or choosing a route',()=>{
  let state={...createHidzuEpisode(),position:{x:2.39,y:6}};
  for(let i=0;i<20;i++)state=stepHidzuEpisode(state,{x:1,y:1},.05);
  expect(state.position.x).toBeLessThan(2.44);
  expect(state.position.y).toBeGreaterThan(8);
  const stopped=stepHidzuEpisode(state,{x:0,y:0},.05);
  expect(stopped.position).toEqual(state.position);
 });
 it('keeps the worker in front of the facade and identifies actual foreground cover',()=>{
  expect(episodeOccludingSources(EPISODE_CONTACT)).not.toContain('corner');
  expect(episodeOccludingSources(EPISODE_CONTACT)).not.toContain('corner-wing');
  expect(episodeOccludingSources({x:1,y:6})).toContain('wall');
  expect(episodeOccludingSources({x:4.2,y:12})).toContain('east-front');
 });
 it('requires the case and loss of attention before completing',()=>{
  let s=createHidzuEpisode();s.position={...EPISODE_EXIT};
  expect(interactHidzuEpisode(s).phase).not.toBe('complete');
  s.position={...EPISODE_CACHE};s.suspicion=20;
  expect(interactHidzuEpisode(s).feedback).toBe('episode.unsafe');
  s.suspicion=0;s.elapsed=17;s=chooseHidzuEpisode(interactHidzuEpisode(s),'extract');
  for(let i=0;i<120;i++)s=stepHidzuEpisode(s,{x:0,y:0},.05);
  expect(s.phase).toBe('return');
  s.position={...EPISODE_EXIT};
  for(let i=0;i<160;i++)s=stepHidzuEpisode(s,{x:0,y:0},.05);
  s=chooseHidzuEpisode(interactHidzuEpisode(s),'finish');expect(s.phase).toBe('complete');
  expect(stepHidzuEpisode(s,{x:1,y:0},.05)).toEqual(s);
 });
 it('captures and allows a fresh attempt',()=>{
  const s={...createHidzuEpisode(),position:{x:.8,y:16},suspicion:99,elapsed:0};
  const caught=stepHidzuEpisode(s,{x:0,y:0},.05);
  expect(caught.phase).toBe('captured');
  expect(interactHidzuEpisode(caught)).toMatchObject({...createHidzuEpisode(),progress:{attempt:2}});
 });
 it('pauses the patrol in optional dialogue and retains only selected knowledge',()=>{
  let s=interactHidzuEpisode({...createHidzuEpisode(),position:{...EPISODE_CONTACT}});
  expect(s.progress?.conversation).toBe('worker');
  expect(stepHidzuEpisode(s,{x:1,y:0},.05)).toBe(s);
  expect(chooseHidzuEpisode(s,'extract')).toBe(s);
  s=chooseHidzuEpisode(s,'route');expect(s.progress).toMatchObject({routeKnown:true,patrolKnown:false});
  s=chooseHidzuEpisode(s,'patrol');s=chooseHidzuEpisode(s,'leave');
  expect(s.progress).toMatchObject({conversation:null,routeKnown:true,patrolKnown:true});
  expect(stepHidzuEpisode(s,{x:1,y:0},.05).elapsed).toBeGreaterThan(s.elapsed);
 });
 it('lets the patrol run during extraction and gives nothing for an interrupted action',()=>{
  let s=chooseHidzuEpisode(interactHidzuEpisode({...createHidzuEpisode(),elapsed:17,position:{...EPISODE_CACHE}}),'extract');
  s=stepHidzuEpisode(s,{x:0,y:0},.05);
  const initialGuard=s.guardPosition;
  for(let i=0;i<39;i++)s=stepHidzuEpisode(s,{x:0,y:0},.05);
  expect(s.progress?.extractionSeconds).toBeCloseTo(2);
  expect(s.guardPosition).not.toEqual(initialGuard);expect(s.phase).toBe('infiltrate');
  s=interactHidzuEpisode(s);expect(s.progress).toMatchObject({extractionSeconds:null,interruptions:1});
  expect(s.phase).toBe('infiltrate');expect(s.elapsed).toBeCloseTo(19);
  s=chooseHidzuEpisode(interactHidzuEpisode(s),'extract');
  s=stepHidzuEpisode(s,{x:1,y:0},.05);
  expect(s.progress).toMatchObject({extractionSeconds:null,interruptions:2});
 });
 it('cannot use conversations to inject an unearned case or completion',()=>{
  const s=createHidzuEpisode();
  expect(chooseHidzuEpisode(s,'finish')).toBe(s);expect(chooseHidzuEpisode(s,'extract')).toBe(s);
  const preview=interactHidzuEpisode({...s,position:{...EPISODE_CACHE}});
  expect(chooseHidzuEpisode(preview,'finish')).toBe(preview);
  const waiting=chooseHidzuEpisode(preview,'leave');expect(waiting.phase).toBe('approach');
 });
 it('retains the case at an empty locker without restarting extraction',()=>{
  const s={...createHidzuEpisode(),phase:'return' as const,position:{...EPISODE_CACHE}};
  expect(interactHidzuEpisode(s)).toMatchObject({phase:'return',feedback:'episode.cache'});
  expect(interactHidzuEpisode(s).progress?.conversation).toBeNull();
 });
 it('records attention recovery from actual sight and preserves a truthful debrief',()=>{
  let s={...createHidzuEpisode(),position:{x:.8,y:16},elapsed:0};
  s=stepHidzuEpisode(s,{x:0,y:0},.05);
  expect(s.progress).toMatchObject({directlyObserved:true,wasDetected:true});
  s={...s,position:{...EPISODE_EXIT}};
  for(let i=0;i<10;i++)s=stepHidzuEpisode(s,{x:0,y:0},.05);
  expect(s.progress).toMatchObject({directlyObserved:false,wasDetected:true,recoveries:1});
  s={...s,phase:'complete'};
  expect(interactHidzuEpisode(s).progress?.conversation).toBe('debrief');
 });
 it('resumes old saves and cancels a transient action without granting the case',()=>{
  const legacy=createHidzuEpisode();delete legacy.progress;
  expect(resumeHidzuEpisode(legacy).progress?.historyRecorded).toBe(false);
  expect(resumeHidzuEpisode(createHidzuEpisode()).progress?.historyRecorded).toBe(true);
  let s=chooseHidzuEpisode(interactHidzuEpisode({...createHidzuEpisode(),position:{...EPISODE_CACHE}}),'extract');
  s=stepHidzuEpisode(s,{x:0,y:0},.05);
  const resumed=resumeHidzuEpisode(s);
  expect(resumed).toMatchObject({phase:'infiltrate',elapsed:s.elapsed,feedback:'episode.interrupted',progress:{extractionSeconds:null,interruptions:1}});
 });
 it('round-trips new coordinates, rejects a corrupt episode',()=>{
  const run=createInitialLevel0RunState('hidzu-save','cover.neighbor');
  run.hidzuEpisode=createHidzuEpisode();run.player={position:run.hidzuEpisode.position,facing:run.hidzuEpisode.facing};
  localStorage.clear();writeLevel0Autosave(localStorage,run,123);
  const raw=localStorage.getItem(LEVEL0_AUTOSAVE_KEY)!;
  expect(decodeLevel0Autosave(raw).status).toBe('compatible');
  const extended={...run,hidzuEpisode:resumeHidzuEpisode(run.hidzuEpisode)};
  writeLevel0Autosave(localStorage,extended,124);
  const saved=localStorage.getItem(LEVEL0_AUTOSAVE_KEY)!;
  expect(decodeLevel0Autosave(saved).status).toBe('compatible');
  for(const value of [-1,6,'6']){
   const corrupt=JSON.parse(saved);corrupt.payload.hidzuEpisode.progress.extractionSeconds=value;
   expect(decodeLevel0Autosave(JSON.stringify(corrupt)).status).not.toBe('compatible');
  }
  const bad=JSON.parse(raw);bad.payload.hidzuEpisode.position={x:-8,y:7};
  expect(decodeLevel0Autosave(JSON.stringify(bad)).status).not.toBe('compatible');
 });
});
