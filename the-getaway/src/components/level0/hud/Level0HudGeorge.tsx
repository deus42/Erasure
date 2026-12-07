import { useEffect, useState } from 'react';
import { resolveLevel0StageCopy } from '../../../game/level0/city/streetMoments';
import { LEVEL0_DIALOGUE_PORTRAITS } from '../../../game/level0/episode/dialogueView';
import type { Level0ParanoiaTier } from '../../../game/level0/rpg/types';
import type { Level0SurveillanceRuntimeState } from '../../../game/level0/runtime/types';
import { observationStateOf } from './observation';
import type { Level0GeorgeStageLineState } from './useEveningCrossings';
import './Level0HudGeorge.css';

// A stage line holds for 10 world minutes or until a newer one (F0 §6).
const STAGE_LINE_MINUTES = 10;
// A new line stays on screen this long, then fades; G or the dossier repeat it.
const TOAST_VISIBLE_MS = 7000;
const PHONE_THUMB = LEVEL0_DIALOGUE_PORTRAITS.george;
const SHORT_TIERS: ReadonlySet<Level0ParanoiaTier> = new Set(['on_edge', 'breakdown']);
// A leading micro-tag such as [LOG] or [КАМ] is set in mono, apart from the entry.
const LOG_TAG = /^(\[[^\]\s]{1,12}\])\s*/u;

const firstSentence = (text: string): string => /^.*?[.!?](?=\s|$)/.exec(text)?.[0] ?? text;
// Feedback copy is written as a transcript line; the slip header already says Phone.
const withoutSpeaker = (text: string): string => text.replace(/^(George|Джордж|Phone|Телефон):\s*/u, '');
const lockScreenTime = (minute: number): string => {
  const whole = Math.max(0, Math.floor(minute));
  return `${String(Math.floor(whole / 60)).padStart(2, '0')}:${String(whole % 60).padStart(2, '0')}`;
};

export interface Level0HudGeorgeProps {
  ukrainian: boolean;
  minute: number;
  tier: Level0ParanoiaTier;
  surveillance: Pick<Level0SurveillanceRuntimeState, 'level' | 'directlyObserved'>;
  stageLine: Level0GeorgeStageLineState | null;
  /** World minute at which the stage line arrived (it holds 10 minutes from there). */
  stageLineArrivedAt: number;
  fallbackLine: string;
  /** Opens the phone log (the same screen as G). Omitted when the phone cannot open. */
  onOpen?: () => void;
}

/** The phone's latest entry as a lock-screen notification slip above the hero strip. */
const Level0HudGeorge = ({
  ukrainian,
  minute,
  tier,
  surveillance,
  stageLine,
  stageLineArrivedAt,
  fallbackLine,
  onOpen,
}: Level0HudGeorgeProps) => {
  const live = stageLine && minute >= stageLineArrivedAt && minute - stageLineArrivedAt < STAGE_LINE_MINUTES
    ? stageLine
    : null;
  const stageText = live ? resolveLevel0StageCopy(live.text, ukrainian) : null;
  // Show whichever line arrived most recently so a live event (e.g. first camera tag) is never hidden behind a 10-minute stage notice.
  const stageKey = live ? `${stageLineArrivedAt}:${live.minute}:${live.text.en}` : null;
  const [feed, setFeed] = useState<{
    stageKey: string | null;
    ukrainian: boolean;
    lastFallback: string;
    preferStage: boolean;
  }>({ stageKey, ukrainian, lastFallback: fallbackLine, preferStage: Boolean(stageKey) });

  let next = feed;
  if (feed.stageKey !== stageKey) {
    next = { stageKey, ukrainian, lastFallback: fallbackLine, preferStage: Boolean(stageKey) };
  } else if (feed.ukrainian !== ukrainian) {
    next = { ...feed, ukrainian, lastFallback: fallbackLine };
  } else if (feed.lastFallback !== fallbackLine) {
    next = { ...feed, lastFallback: fallbackLine, preferStage: !fallbackLine && Boolean(stageKey) };
  }
  if (next !== feed) setFeed(next);

  const showStage = Boolean(stageText) && next.preferStage;
  const line = withoutSpeaker(showStage ? (SHORT_TIERS.has(tier) ? firstSentence(stageText!) : stageText!) : fallbackLine);
  const pursuit = observationStateOf(surveillance) === 'pursuit';
  const tagMatch = LOG_TAG.exec(line);
  const tag = tagMatch?.[1] ?? null;
  const body = tagMatch ? line.slice(tagMatch[0].length) : line;
  const status = pursuit
    ? (ukrainian ? 'Тривога' : 'Alert')
    : showStage
      ? (ukrainian ? 'Розклад' : 'Schedule')
      : (ukrainian ? 'Локально' : 'Local');

  // The line text is the toast's identity: a new line shows again, an old one stays hidden.
  const [hiddenLine, setHiddenLine] = useState<string | null>(null);
  useEffect(() => {
    if (!line) return undefined;
    const timer = window.setTimeout(() => setHiddenLine(line), TOAST_VISIBLE_MS);
    return () => window.clearTimeout(timer);
  }, [line]);
  const visible = Boolean(line) && (pursuit || line !== hiddenLine);

  return (
    <section
      className={`level0-hud-george${pursuit ? ' is-pursuit' : ''}${onOpen ? ' is-openable' : ''}`}
      data-testid="level0-hud-george"
      data-visible={visible}
    >
      {onOpen ? (
        <button
          type="button"
          className="level0-hud-george__open"
          aria-label={ukrainian ? 'Відкрити телефон · G' : 'Open phone · G'}
          tabIndex={visible ? 0 : -1}
          onClick={onOpen}
        />
      ) : null}
      <header className="level0-hud-george__head">
        <img className="level0-hud-george__thumb" src={PHONE_THUMB} alt="" />
        <span className="level0-hud-george__app">{ukrainian ? 'Телефон' : 'Phone'}</span>
        <time className="level0-hud-george__clock">{lockScreenTime(minute)}</time>
        <span className="level0-hud-george__status">{status}</span>
        <button
          type="button"
          className="level0-hud-george__close"
          aria-label={ukrainian ? 'Сховати' : 'Hide'}
          tabIndex={visible ? 0 : -1}
          onClick={(event) => {
            event.stopPropagation();
            setHiddenLine(line);
          }}
        >
          ×
        </button>
      </header>
      <p
        className="level0-hud-george__message"
        role="status"
        aria-live="polite"
        data-testid="level0-george-line"
        data-source={showStage ? 'stage' : 'feedback'}
      >
        {tag ? <span className="level0-hud-george__tag">{tag}</span> : null}
        {tag ? ' ' : null}
        {body}
      </p>
    </section>
  );
};

export default Level0HudGeorge;
