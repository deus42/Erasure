import './HidzuEpisodeInteraction.css';
import { useEffect, useRef } from 'react';
import { HIDZU_EPISODE_CHOICE, type EpisodeChoice, type HidzuEpisodeState } from '../../game/level0/episode/hidzuEpisode';
import { getEpisodeDialogue } from '../../game/level0/episode/hidzuEpisodeDialogue';

function chooseEpisode(choice: EpisodeChoice): void {
  window.dispatchEvent(new CustomEvent(HIDZU_EPISODE_CHOICE, { detail: choice }));
}

export function HidzuEpisodeInteraction({ episode, ukrainian }: { episode: HidzuEpisodeState; ukrainian: boolean }): React.JSX.Element | null {
  const panel = useRef<HTMLElement>(null);
  const dialogue = getEpisodeDialogue(episode, ukrainian);
  const node = episode.progress?.conversation;
  useEffect(() => {
    if (!node) return;
    const previous = document.activeElement as HTMLElement | null;
    panel.current?.querySelector('button')?.focus();
    const trap = (event: KeyboardEvent): void => {
      if (event.key !== 'Tab') return;
      const buttons = Array.from(panel.current?.querySelectorAll('button') ?? []);
      const first = buttons[0], last = buttons[buttons.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    window.addEventListener('keydown', trap);
    return () => { window.removeEventListener('keydown', trap); previous?.focus(); };
  }, [node]);
  if (!dialogue) return null;
  return <section ref={panel} className="level0-runtime__confirmation hidzu-interaction" role="dialog" aria-modal="true" aria-labelledby="hidzu-dialogue-title" data-testid="hidzu-interaction">
    <div>
      <p>{dialogue.speaker}</p>
      <h2 id="hidzu-dialogue-title">{dialogue.title}</h2>
      <div className="hidzu-interaction__lines">{dialogue.lines.map((line, index) => <div key={index}>{line}</div>)}</div>
      <div className="level0-runtime__controls">
        {dialogue.choices.map(choice => <button key={choice.id} type="button" onClick={() => chooseEpisode(choice.id)}>{choice.label}</button>)}
      </div>
    </div>
  </section>;
}
