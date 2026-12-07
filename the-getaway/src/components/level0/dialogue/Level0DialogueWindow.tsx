import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { HIDZU_EPISODE_ACTOR_MANIFEST } from '../../../content/characters/spriteManifest';
import { dialogueLine } from '../../../content/levels/level0/dialogueCopy';
import { describeLevel0ActionCost } from '../../../game/level0/episode/currentStep';
import {
  LEVEL0_DIALOGUE_PORTRAITS,
  type Level0DialogueAnswer,
  type Level0DialogueCost,
  type Level0DialogueView,
} from '../../../game/level0/episode/dialogueView';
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
// A leading micro-tag such as [LOG] or [КАМ] is set apart from the phone log entry.
const LOG_TAG = /^(\[[^\]\s]{1,12}\])\s*/u;

const phoneTime = (minute: number): string => {
  const whole = Math.max(0, Math.floor(minute));
  return `${String(Math.floor(whole / 60)).padStart(2, '0')}:${String(whole % 60).padStart(2, '0')}`;
};

/** One timestamped entry in the phone log: the time, the micro-tag, then the line. */
const PhoneLogEntry = ({ text, stamp, first }: { text: string; stamp: string; first: boolean }) => {
  const tag = LOG_TAG.exec(text);
  return (
    <p className="level0-dialogue__log" data-first={first ? 'true' : undefined}>
      <time className="level0-dialogue__stamp">{stamp}</time>
      <span className="level0-dialogue__entry">
        {tag ? <b className="level0-dialogue__tag">{tag[1]}</b> : null}
        {tag ? ' ' : null}
        {tag ? text.slice(tag[0].length) : text}
      </span>
    </p>
  );
};

/** Data-heavy object windows keep the full width for their text, map and timetable. */
const WIDE_OBJECTS: ReadonlySet<string> = new Set(['dossier', 'feed']);

/** Minimal line emblems for street objects that have no painted prop. */
const OBJECT_EMBLEMS: Readonly<Record<string, ReactNode>> = {
  // A doorway and an arrow out of it.
  departure: (
    <>
      <path d="M13 8h16v32H13z" />
      <path d="M22 24h19M35 18l6 6-6 6" />
    </>
  ),
  // A shelter roof over a bench and two waiting figures.
  blend: (
    <>
      <path d="M7 12h34M10 12v28M38 12v28M14 32h20" />
      <circle cx="20" cy="20" r="2.5" />
      <circle cx="28" cy="20" r="2.5" />
      <path d="M20 23v9M28 23v9" />
    </>
  ),
  // A paper cup with a lid and a thread of steam.
  coffee: (
    <>
      <path d="M15 17h18l-2.5 23h-13z" />
      <path d="M13 13h22v4H13z" />
      <path d="M21 4c-2 3 2 4 0 7M27 4c-2 3 2 4 0 7" />
    </>
  ),
  // A hanging paper lantern with a small flame.
  shrine: (
    <>
      <path d="M24 4v5M17 9h14M17 37h14M24 37v6" />
      <path d="M18 9c-4 6-4 22 0 28h12c4-6 4-22 0-28z" />
      <path d="M24 20c-2 3-2 5 0 7 2-2 2-4 0-7z" />
    </>
  ),
};

const ObjectEmblem = ({ id }: { id: string }) => (
  <svg className="level0-dialogue__emblem" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
    {OBJECT_EMBLEMS[id] ?? <circle cx="24" cy="24" r="10" />}
  </svg>
);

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
  const you = ukrainian ? "Ти" : "You";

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
      // Digit codes keep 1–9 working on every keyboard layout, Ukrainian included.
      const digit = /^Digit([1-9])$/.exec(event.code)?.[1] ?? (/^[1-9]$/.test(event.key) ? event.key : null);
      if (digit) {
        const answer = openAnswers[Number(digit) - 1];
        if (!answer) return;
        event.preventDefault();
        choose(answer);
        return;
      }
      if ((event.key === 'h' || event.key === 'H' || event.code === 'KeyH') && history.length > 0) {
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

  const objectCard = view.kind === 'object' && !WIDE_OBJECTS.has(view.speakerId);
  // G opens the pocket phone: a narrow local log, not a conversation band.
  const phone = view.kind === 'george';
  const stamp = phoneTime(minute);
  const historyHint = (
    <span className="level0-dialogue__history-hint" aria-hidden="true">H · {ukrainian ? 'Історія' : 'History'}</span>
  );
  let number = 0;
  return (
    <div className="level0-dialogue-layer" data-testid="hidzu-interaction">
      <section
        ref={cardRef}
        className="level0-dialogue"
        data-kind={view.kind}
        data-speaker={view.speakerId}
        data-card={objectCard ? 'object' : undefined}
        data-wide={view.kind === 'object' && WIDE_OBJECTS.has(view.speakerId) ? 'true' : undefined}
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
        ) : phone ? (
          <div className="level0-dialogue__phonebar">
            <img
              className="level0-dialogue__phone-badge"
              src={view.portrait ?? LEVEL0_DIALOGUE_PORTRAITS.george}
              alt=""
            />
            <span id="level0-dialogue-name" className="level0-dialogue__name">{view.name}</span>
            <span className="level0-dialogue__phone-status">
              <time>{stamp}</time> · {ukrainian ? 'Локально · офлайн' : 'Local · offline'}
            </span>
            {history.length > 0 ? historyHint : null}
          </div>
        ) : objectCard ? (
          <div className="level0-dialogue__who level0-dialogue__who--object" aria-hidden="true">
            <div className="level0-dialogue__object">
              {view.portrait ? <img className="level0-dialogue__prop" src={view.portrait} alt="" /> : <ObjectEmblem id={view.speakerId} />}
            </div>
          </div>
        ) : null}

        <div className={aside ? 'level0-dialogue__main level0-dialogue__main--aside' : 'level0-dialogue__main'}>
          {view.kind === 'object' ? (
            <span id="level0-dialogue-name" className="level0-dialogue__plate">{view.name}</span>
          ) : null}
          {view.kind === 'object' && history.length > 0 ? historyHint : null}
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
            {view.lines.map((text, index) => (phone ? (
              <PhoneLogEntry key={index} text={text} stamp={stamp} first={index === 0} />
            ) : (
              <p key={index} className={index === 0 ? 'level0-dialogue__say' : 'level0-dialogue__more'}>{text}</p>
            )))}
            {view.hint ? <p className="level0-dialogue__hint">{view.hint}</p> : null}
          </div>
          {aside ? <div className="level0-dialogue__aside">{aside}</div> : null}

          {view.kind !== 'object' && !phone ? (
            <div className="level0-dialogue__reply-who" aria-hidden="true">
              <img className="level0-dialogue__reply-avatar" src={HIDZU_EPISODE_ACTOR_MANIFEST.portrait} alt="" />
              <span>{you}</span>
              <i className="level0-dialogue__reply-rule" />
              {history.length > 0 ? historyHint : null}
            </div>
          ) : null}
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
                          aria-label={answer.check.hint}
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
