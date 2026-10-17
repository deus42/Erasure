import {createHidzuEpisode,stepHidzuEpisode,interactHidzuEpisode,episodeWalkable,guardSeesPlayer,EPISODE_CACHE,EPISODE_EXIT,EPISODE_CONTACT,EPISODE_GATE,episodeOccludingSources,episodeSecurity,episodeGuardPose,chooseHidzuEpisode,resumeHidzuEpisode} from '../hidzuEpisode';
import {getEpisodeDialogue} from '../hidzuEpisodeDialogue';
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
  s.suspicion=0;s.elapsed=3.2;s=chooseHidzuEpisode(interactHidzuEpisode(s),'extract');
  for(let i=0;i<120;i++)s=stepHidzuEpisode(s,{x:0,y:0},.05);
  expect(s.phase).toBe('return');
  s.position={...EPISODE_EXIT};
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
  let s=chooseHidzuEpisode(interactHidzuEpisode({...createHidzuEpisode(),elapsed:3.2,position:{...EPISODE_CACHE}}),'extract');
  s=stepHidzuEpisode(s,{x:0,y:0},.05);
  const initialGuard=s.guardPosition;
  for(let i=0;i<39;i++)s=stepHidzuEpisode(s,{x:0,y:0},.05);
  expect(s.progress?.extractionSeconds).toBeCloseTo(2);
  expect(s.guardPosition).not.toEqual(initialGuard);expect(s.phase).toBe('infiltrate');
  s=interactHidzuEpisode(s);expect(s.progress).toMatchObject({extractionSeconds:null,interruptions:1});
  expect(s.phase).toBe('infiltrate');expect(s.elapsed).toBeCloseTo(5.2);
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
  expect(s.progress).toMatchObject({directlyObserved:false,wasDetected:true,recoveries:0});
  expect(s.suspicion).toBeGreaterThan(0);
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

 it('retains earned delivery and its truthful debrief through Continue after an interrupted extraction',()=>{
  const roundTrip=(episode:ReturnType<typeof createHidzuEpisode>)=>{
   const run=createInitialLevel0RunState('hidzu-delivery-save','cover.neighbor');
   run.hidzuEpisode=episode;run.player={position:episode.position,facing:episode.facing};
   writeLevel0Autosave(localStorage,run,140);
   const decoded=decodeLevel0Autosave(localStorage.getItem(LEVEL0_AUTOSAVE_KEY)!);
   if(decoded.status!=='compatible'||!decoded.envelope.payload.hidzuEpisode)throw new Error('Episode save must remain compatible');
   return resumeHidzuEpisode(decoded.envelope.payload.hidzuEpisode);
  };
  let s=interactHidzuEpisode({...createHidzuEpisode(),position:{...EPISODE_GATE}});
  s=chooseHidzuEpisode(s,'gate_policy');
  expect(getEpisodeDialogue(s,false)?.lines.join(' ')).toContain('no authorization');
  s=chooseHidzuEpisode(s,'leave');
  s=interactHidzuEpisode({...s,position:{...EPISODE_CONTACT}});
  s=chooseHidzuEpisode(s,'route');s=chooseHidzuEpisode(s,'leave');
  for(let i=0;i<64;i++)s=stepHidzuEpisode(s,{x:0,y:0},.05);
  s=chooseHidzuEpisode(interactHidzuEpisode({...s,position:{...EPISODE_CACHE}}),'extract');
  s=roundTrip(s);
  expect(s).toMatchObject({phase:'infiltrate',progress:{interruptions:1,extractionSeconds:null,routeKnown:true,patrolKnown:false}});
  // Continue never awards the unfinished case; the complete live-duration action is still required.
  expect(interactHidzuEpisode({...s,position:{...EPISODE_EXIT}}).progress?.conversation).toBeNull();
  s=chooseHidzuEpisode(interactHidzuEpisode(s),'extract');
  for(let i=0;i<120;i++)s=stepHidzuEpisode(s,{x:0,y:0},.05);
  expect(s.phase).toBe('return');
  s=roundTrip({...s,position:{...EPISODE_EXIT}});
  expect(s.phase).toBe('return');
  expect(interactHidzuEpisode({...s,suspicion:20}).feedback).toBe('episode.unsafe');
  s=interactHidzuEpisode(s);
  expect(getEpisodeDialogue(s,false)?.choices.map(choice=>choice.id)).toEqual(['finish','leave']);
  s=chooseHidzuEpisode(s,'finish');
  const before=getEpisodeDialogue(s,false);
  s=roundTrip(s);
  expect(s).toMatchObject({phase:'complete',progress:{conversation:null,interruptions:1}});
  const after=interactHidzuEpisode(s);
  expect(getEpisodeDialogue(after,false)).toEqual(before);
  const report=getEpisodeDialogue(after,false)!.lines.join(' ');
  expect(report).toContain('service route learned');expect(report).toContain('patrol not discussed');
  expect(report).toContain('entry refused');expect(report).toContain('interrupted extractions: 1');
  expect(report).toContain('without being noticed');
 });

 it('uses only witnessed last-known evidence and never teleports the investigating guard',()=>{
  let s=stepHidzuEpisode({...createHidzuEpisode(),position:{x:.8,y:16}},{x:0,y:0},.05);
  const lastSeen={...s.security!.lastSeen!};
  s={...s,position:{x:4.2,y:6}};
  for(let i=0;i<240;i++){
   const before=s.guardPosition;
   s=stepHidzuEpisode(s,{x:0,y:0},.05);
   expect(Math.hypot(s.guardPosition.x-before.x,s.guardPosition.y-before.y)).toBeLessThanOrEqual(.03751);
   expect(episodeWalkable(s.guardPosition)).toBe(true);
   if(s.security!.lastSeen)expect(s.security!.lastSeen).toEqual(lastSeen);
  }
  expect(s.suspicion).toBe(0);expect(s.progress?.recoveries).toBe(1);
  expect(s.security?.mode).toBe('patrol');
 });
 it('never starts suspicion from ordinary public visibility or clears it just across the boundary',()=>{
  let clear={...createHidzuEpisode(),position:{x:.8,y:10},elapsed:8};
  for(let i=0;i<120;i++)clear=stepHidzuEpisode(clear,{x:0,y:0},.05);
  expect(clear.suspicion).toBe(0);expect(clear.progress?.wasDetected).toBe(false);
  let s=stepHidzuEpisode({...createHidzuEpisode(),position:{x:.8,y:16}},{x:0,y:0},.05);
  s={...s,position:{x:0,y:0}};
  for(let i=0;i<400;i++)s=stepHidzuEpisode(s,{x:0,y:0},.05);
  expect(s.suspicion).toBeGreaterThan(0);expect(s.progress?.recoveries).toBe(0);
 });
 it('requires continued physical cover and steps Pursuit down before Clear',()=>{
  let s=stepHidzuEpisode({...createHidzuEpisode(),position:{x:.8,y:16},suspicion:70},{x:0,y:0},.05);
  s={...s,position:{x:4.2,y:6}};
  for(let i=0;i<241;i++)s=stepHidzuEpisode(s,{x:0,y:0},.05);
  expect(s.suspicion).toBe(65);
  // Leaving cover resets the remaining recovery window; a resumed save does not clear attention.
  const resumed=resumeHidzuEpisode(s);expect(resumed.security).toEqual(s.security);
  s={...s,position:{x:0,y:0}};s=stepHidzuEpisode(s,{x:0,y:0},.05);
  expect(s.security?.recoverySeconds).toBe(0);
  s={...s,position:{x:4.2,y:6}};
  for(let i=0;i<59;i++)s=stepHidzuEpisode(s,{x:0,y:0},.05);
  expect(s.suspicion).toBe(65);
  for(let i=0;i<2;i++)s=stepHidzuEpisode(s,{x:0,y:0},.05);
  expect(s.suspicion).toBe(0);
 });
 it('freezes investigation in conversations and restores old patrol saves',()=>{
  let s=stepHidzuEpisode({...createHidzuEpisode(),position:{x:.8,y:16}},{x:0,y:0},.05);
  s={...s,position:{...EPISODE_CONTACT}};s=interactHidzuEpisode(s);
  expect(stepHidzuEpisode(s,{x:0,y:0},.05)).toBe(s);
  const legacy={...createHidzuEpisode(),elapsed:31};delete legacy.security;
  expect(episodeSecurity(legacy)).toMatchObject({mode:'patrol',patrolSeconds:11,lastSeen:null});
  expect(episodeGuardPose(legacy).position).toEqual({x:.8,y:13.75});
 });
 it('round-trips search evidence and rejects corrupt search state',()=>{
  const run=createInitialLevel0RunState('search-save','cover.neighbor');
  run.hidzuEpisode=stepHidzuEpisode({...createHidzuEpisode(),position:{x:.8,y:16}},{x:0,y:0},.05);
  run.player={position:run.hidzuEpisode.position,facing:run.hidzuEpisode.facing};
  writeLevel0Autosave(localStorage,run,130);
  const saved=localStorage.getItem(LEVEL0_AUTOSAVE_KEY)!;
  const decoded=decodeLevel0Autosave(saved);expect(decoded.status).toBe('compatible');
  if(decoded.status==='compatible')expect(decoded.envelope.payload.hidzuEpisode?.security).toEqual(run.hidzuEpisode.security);
  for(const [key,value] of [['searchRemaining',-1],['searchRemaining',9],['recoverySeconds',4],['mode','chase'],['lastSeen',null],['facing',{x:20,y:1}],['patrolSeconds',26]]){
   const bad=JSON.parse(saved);bad.payload.hidzuEpisode.security[key as string]=value;
   expect(decodeLevel0Autosave(JSON.stringify(bad)).status).not.toBe('compatible');
  }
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
