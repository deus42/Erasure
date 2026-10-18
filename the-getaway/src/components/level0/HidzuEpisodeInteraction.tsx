import { operationKnownMarkers } from '../../game/level0/episode/hidzuKnowledge';
import { operationGate } from '../../game/level0/episode/hidzuOperation';
import { LEVEL0_GATE_CATALOG } from '../../game/level0/rpg/gates';
import type { Level0GateId } from '../../game/level0/rpg/types';
import Level0GateVerdict from './Level0GateVerdict';
import type { Level0RunState } from '../../game/level0/runtime/types';
import { getOperationDialogue } from '../../game/level0/episode/hidzuOperationDialogue';
import { OPERATION_CHOICE } from '../../game/level0/episode/hidzuOperation';
import './HidzuEpisodeInteraction.css';
import { useEffect, useRef } from 'react';
import { HIDZU_EPISODE_CHOICE, type EpisodeChoice, type HidzuEpisodeState } from '../../game/level0/episode/hidzuEpisode';
import { getEpisodeDialogue } from '../../game/level0/episode/hidzuEpisodeDialogue';

function chooseEpisode(choice: EpisodeChoice): void {
  window.dispatchEvent(new CustomEvent(HIDZU_EPISODE_CHOICE, { detail: choice }));
}

export function HidzuEpisodeInteraction({ episode, ukrainian, run }: { episode: HidzuEpisodeState; ukrainian: boolean; run?: Level0RunState }): React.JSX.Element | null {
  const panel = useRef<HTMLElement>(null);
  const dialogue = run && episode.operation ? getOperationDialogue(run, ukrainian) : getEpisodeDialogue(episode, ukrainian);
  const node = episode.operation?.node ?? episode.progress?.conversation;
  useEffect(() => {
    if (!node) return;
    const previous = document.activeElement as HTMLElement | null;
    panel.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
    const trap = (event: KeyboardEvent): void => {
      if (event.key !== 'Tab') return;
      const buttons = Array.from(panel.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? []);
      const first = buttons[0], last = buttons[buttons.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    window.addEventListener('keydown', trap);
    return () => { window.removeEventListener('keydown', trap); previous?.focus(); };
  }, [node]);
  if (!dialogue) return null;
  const gates:Partial<Record<string,Level0GateId[]>>={lira:['gate.lira_read_stakes'],naila:['gate.naila_opsec'],brant:['gate.brant_credibility'],gate:['gate.public_blend'],manifest:['gate.manifest_recognition'],camera:['gate.camera_loop','gate.camera_trace'],interception:['gate.intercept_social','gate.intercept_composure','gate.intercept_evasion']};
  const markers=run&&node==='dossier'?operationKnownMarkers(run,ukrainian):[];
  return <section ref={panel} className="level0-runtime__confirmation hidzu-interaction" role="dialog" aria-modal="true" aria-labelledby="hidzu-dialogue-title" data-testid="hidzu-interaction">
    <div>
      <p>{dialogue.speaker}</p>
      <h2 id="hidzu-dialogue-title">{dialogue.title}</h2>
      {markers.length>0&&<svg viewBox="0 0 360 190" width="100%" height="190" role="img" aria-label={ukrainian?'Відомі місця; без прокладання маршруту':'Known places; no route planning'}>
        {markers.map(marker=><g key={marker.id} transform={`translate(${160+marker.position.x*10},${30+marker.position.y*6})`}>
          <circle r={marker.exact?3:16} fill={marker.exact?'currentColor':'none'} stroke="currentColor" strokeDasharray={marker.exact?undefined:'3 3'}/>
          <text x="6" y="-5" fill="currentColor" fontSize="9">{marker.label}</text>
        </g>)}
        {run&&<circle cx={160+run.player.position.x*10} cy={30+run.player.position.y*6} r="5" fill="none" stroke="currentColor"/>}
      </svg>}
      {run&&episode.operation&&(gates[node??'']??[]).map(id=><Level0GateVerdict key={id} requirement={LEVEL0_GATE_CATALOG[id]} verdict={operationGate(run,id,id!=='gate.camera_loop'&&!id.startsWith('gate.intercept_'))} ukrainian={ukrainian}/>)}
      <div className="hidzu-interaction__lines">{dialogue.lines.map((line, index) => <div key={index}>{line}</div>)}</div>
      <div className="level0-runtime__controls">
        {dialogue.choices.map(choice => <button key={choice.id} type="button" disabled={'disabled' in choice && Boolean(choice.disabled)} onClick={() => episode.operation ? window.dispatchEvent(new CustomEvent(OPERATION_CHOICE, {detail:choice.id})) : chooseEpisode(choice.id as EpisodeChoice)}>{choice.label}</button>)}
      </div>
    </div>
  </section>;
}
