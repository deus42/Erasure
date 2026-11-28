import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { dialogueLine } from '../../../content/levels/level0/dialogueCopy';
import { describeLevel0ActionCost } from '../../../game/level0/episode/currentStep';
import type { Level0DialogueAnswer, Level0DialogueCost, Level0DialogueView } from '../../../game/level0/episode/dialogueView';
import GeorgeOrb from '../hud/GeorgeOrb';
import './Level0DialogueWindow.css';

export interface Level0DialogueWindowProps {
  view: Level0DialogueView;
  ukrainian: boolean;
  /** World minute, for the arrival time on time costs. */
  minute: number;
  onAnswer: (answerId: string) => void;
  /** Extra content under the text, such as the dossier's map. */
  aside?: ReactNode;
}

interface HistoryEntry {
  who: string;
  text: string;
}

const HISTORY_LIMIT = 6;

const costParts = (cost: Level0DialogueCost, minute: number, ukrainian: boolean): Array<{ kind: string; text: string }> => {
  const parts: Array<{ kind: string; text: string }> = [];
  if (cost.minutes) parts.push({ kind: 'time', text: describeLevel0ActionCost(minute, cost.minutes, ukrainian) });
  if (cost.seconds) parts.push({ kind: 'time', text: ukrainian ? `${cost.seconds} с` : `${cost.seconds} s` });
  if (cost.paranoia) parts.push({ kind: 'paranoia', text: ukrainian ? `+${cost.paranoia} параної` : `+${cost.paranoia} Paranoia` });
  if (cost.capture) parts.push({ kind: 'danger', text: dialogueLine('cost.capture', ukrainian) });
  return parts;
};

// Block 1, V4a (GDR-DLG-005): a conversation, not a rulebook. Portrait, gesture,
// the spoken line and numbered answers; a check is a chip, a cost sits on the right.
const Level0DialogueWindow = ({ view, ukrainian, minute, onAnswer, aside }: Level0DialogueWindowProps) => {
  const cardRef = useRef<HTMLElement>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const openAnswers = view.answers.filter((answer) => !answer.locked);
  const you = ukrainian ? 'Ви' : 'You';

  const choose = useCallback((answer: Level0DialogueAnswer) => {
    if (answer.locked) return;
    setHistory((current) => [
      ...current,
      ...(view.lines[0] ? [{ who: view.name, text: view.lines[0] }] : []),
      { who: you, text: answer.text },
    ].slice(-HISTORY_LIMIT));
    onAnswer(answer.id);
  }, [onAnswer, view.lines, view.name, you]);

  useEffect(() => {
    cardRef.current?.querySelector<HTMLButtonElement>('.level0-dialogue__answer:not(:disabled)')?.focus();
  }, [view]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (target && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))) return;
      if (/^[1-9]$/.test(event.key)) {
        const answer = openAnswers[Number(event.key) - 1];
        if (!answer) return;
        event.preventDefault();
        choose(answer);
        return;
      }
      if ((event.key === 'h' || event.key === 'H') && history.length > 0) {
        event.preventDefault();
        setHistoryOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [choose, history.length, openAnswers]);

  useEffect(() => {
    const card = cardRef.current;
    if (!card) return undefined;
    const trap = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const buttons = Array.from(card.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'));
      if (buttons.length === 0) return;
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    card.addEventListener('keydown', trap);
    return () => card.removeEventListener('keydown', trap);
  }, []);

  let number = 0;
  return (
    <div className="level0-dialogue-layer" data-testid="hidzu-interaction">
      <section
        ref={cardRef}
        className="level0-dialogue"
        data-kind={view.kind}
        data-speaker={view.speakerId}
        data-testid="level0-dialogue"
        role="dialog"
        aria-modal="true"
        aria-labelledby="level0-dialogue-name"
      >
        {view.kind === 'person' ? (
          <div className="level0-dialogue__who">
            {view.portrait ? <img className="level0-dialogue__portrait" src={view.portrait} alt="" /> : null}
            <span id="level0-dialogue-name" className="level0-dialogue__name">{view.name}</span>
          </div>
        ) : view.kind === 'george' ? (
          <div className="level0-dialogue__who">
            <GeorgeOrb className="level0-dialogue__orb" />
            <span id="level0-dialogue-name" className="level0-dialogue__name">{view.name}</span>
          </div>
        ) : null}

        <div className={aside ? 'level0-dialogue__main level0-dialogue__main--aside' : 'level0-dialogue__main'}>
          {view.kind === 'object' ? (
            <span id="level0-dialogue-name" className="level0-dialogue__plate">{view.name}</span>
          ) : null}
          {history.length > 0 ? (
            <span className="level0-dialogue__history-hint" aria-hidden="true">H · {ukrainian ? 'Історія' : 'History'}</span>
          ) : null}
          {historyOpen ? (
            <ol className="level0-dialogue__history" data-testid="level0-dialogue-history">
              {history.map((entry, index) => (
                <li key={index}><b>{entry.who}</b>{entry.text}</li>
              ))}
            </ol>
          ) : null}
          {view.outcome ? <p className="level0-dialogue__outcome" data-testid="level0-dialogue-outcome">{view.outcome}</p> : null}
          {view.gesture ? <p className="level0-dialogue__gesture" data-testid="level0-dialogue-gesture">{view.gesture}</p> : null}
          <div className="level0-dialogue__lines" data-testid="level0-dialogue-lines">
            {view.lines.map((text, index) => (
              <p key={index} className={index === 0 ? 'level0-dialogue__say' : 'level0-dialogue__more'}>{text}</p>
            ))}
            {view.hint ? <p className="level0-dialogue__hint">{view.hint}</p> : null}
          </div>
          {aside ? <div className="level0-dialogue__aside">{aside}</div> : null}

          <ol className="level0-dialogue__answers">
            {view.answers.map((answer) => {
              const key = answer.locked ? null : ++number;
              const parts = answer.cost && !answer.locked ? costParts(answer.cost, minute, ukrainian) : [];
              return (
                <li key={answer.id}>
                  <button
                    type="button"
                    className="level0-dialogue__answer"
                    data-testid={`level0-dialogue-answer-${answer.id}`}
                    disabled={Boolean(answer.locked)}
                    onClick={() => choose(answer)}
                  >
                    <span className="level0-dialogue__key" aria-hidden="true">{key ?? ''}</span>
                    <span className="level0-dialogue__text">
                      {answer.check ? (
                        <span
                          className="level0-dialogue__chip"
                          data-lit={answer.check.lit ? 'true' : 'false'}
                          title={answer.check.hint}
                        >
                          {answer.check.lit ? answer.check.label : `${answer.check.label} · ${dialogueLine('check.no', ukrainian)}`}
                        </span>
                      ) : null}
                      {answer.text}
                    </span>
                    <span className="level0-dialogue__cost">
                      {answer.locked ? (
                        <span data-kind="locked">{answer.locked}</span>
                      ) : parts.map((part) => <span key={part.kind + part.text} data-kind={part.kind}>{part.text}</span>)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </section>
    </div>
  );
};

export default Level0DialogueWindow;
