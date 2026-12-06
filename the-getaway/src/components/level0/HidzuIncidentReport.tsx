import type { HidzuEpisodeState } from '../../game/level0/episode/hidzuEpisode';
import { describeLevel0Source } from './level0RpgCopy';

/** Only observed evidence. Never interpolate a route through unseen space. */
export function HidzuIncidentReport({episode,ukrainian}:{episode:HidzuEpisodeState;ukrainian:boolean}):React.JSX.Element|null {
  const operation=episode.operation;
  if(!operation)return null;
  const sightings=operation.network.sightings;
  const points=[...sightings.map(s=>s.position),episode.position];
  const left=Math.min(...points.map(p=>p.x))-1,right=Math.max(...points.map(p=>p.x))+1;
  const top=Math.min(...points.map(p=>p.y))-1,bottom=Math.max(...points.map(p=>p.y))+1;
  const project=(p:{x:number;y:number})=>({x:12+(p.x-left)/(right-left)*276,y:148-(p.y-top)/(bottom-top)*136});
  const capture=project(episode.position);
  return <div data-testid="hidzu-incident-report">
    <p>{ukrainian ? "Протокол затримання HIDZU · Лише підтверджені фіксації. Маршрут між фіксаціями невідомий." : "HIDZU custody record · Confirmed sightings only. Route between sightings unknown."}</p>
    <svg viewBox="0 0 300 160" width="300" height="160" role="img" aria-label={ukrainian?'Зафіксовані спостереження та місце затримання':'Recorded sightings and capture location'}>
      <rect x="1" y="1" width="298" height="158" fill="none" stroke="currentColor" opacity=".3" />
      {sightings.map((s,index)=>{const p=project(s.position);return <circle key={`${s.elapsed}-${index}`} cx={p.x} cy={p.y} r="2.5" fill="currentColor"><title>{describeLevel0Source(s.source,ukrainian)}</title></circle>;})}
      <path d={`M${capture.x-5},${capture.y-5}l10,10m0,-10l-10,10`} stroke="currentColor" strokeWidth="2"><title>{ukrainian?'Затримання':'Capture'}</title></path>
    </svg>
    <p>{[...new Set(sightings.map(s=>s.source))].map(id=>describeLevel0Source(id,ukrainian)).join(' · ')|| (ukrainian ? "До затримання підтверджених фіксацій немає." : "No confirmed sightings before detention.")}</p>
  </div>;
}
