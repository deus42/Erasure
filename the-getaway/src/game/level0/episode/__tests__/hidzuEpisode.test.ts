import {createHidzuEpisode,stepHidzuEpisode,interactHidzuEpisode,episodeWalkable,guardSeesPlayer,EPISODE_CACHE,EPISODE_EXIT,EPISODE_CONTACT,episodeOccludingSources} from '../hidzuEpisode';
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
  s.suspicion=0;s=interactHidzuEpisode(s);expect(s.phase).toBe('return');
  s.position={...EPISODE_EXIT};s=interactHidzuEpisode(s);expect(s.phase).toBe('complete');
  expect(stepHidzuEpisode(s,{x:1,y:0},.05)).toEqual(s);
 });
 it('captures and allows a fresh attempt',()=>{
  const s={...createHidzuEpisode(),position:{x:.8,y:16},suspicion:99,elapsed:0};
  const caught=stepHidzuEpisode(s,{x:0,y:0},.05);
  expect(caught.phase).toBe('captured');
  expect(interactHidzuEpisode(caught)).toEqual(createHidzuEpisode());
 });
 it('round-trips new coordinates, rejects a corrupt episode',()=>{
  const run=createInitialLevel0RunState('hidzu-save','cover.neighbor');
  run.hidzuEpisode=createHidzuEpisode();run.player={position:run.hidzuEpisode.position,facing:run.hidzuEpisode.facing};
  localStorage.clear();writeLevel0Autosave(localStorage,run,123);
  const raw=localStorage.getItem(LEVEL0_AUTOSAVE_KEY)!;
  expect(decodeLevel0Autosave(raw).status).toBe('compatible');
  const bad=JSON.parse(raw);bad.payload.hidzuEpisode.position={x:-8,y:7};
  expect(decodeLevel0Autosave(JSON.stringify(bad)).status).not.toBe('compatible');
 });
});
