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
const GEORGE_PORTRAIT = LEVEL0_DIALOGUE_PORTRAITS.george;
const SHORT_TIERS: ReadonlySet<Level0ParanoiaTier> = new Set(['on_edge', 'breakdown']);

const firstSentence = (text: string): string => /^.*?[.!?](?=\s|$)/.exec(text)?.[0] ?? text;
// Feedback copy is written as a transcript line; the toast header already names George.
const withoutSpeaker = (text: string): string => text.replace(/^(George|Джордж):\s*/u, '');

export interface Level0HudGeorgeProps {
  ukrainian: boolean;
  minute: number;
  tier: Level0ParanoiaTier;
  surveillance: Pick<Level0SurveillanceRuntimeState, 'level' | 'directlyObserved'>;
  stageLine: Level0GeorgeStageLineState | null;
  /** World minute at which the stage line arrived (it holds 10 minutes from there). */
  stageLineArrivedAt: number;
  fallbackLine: string;
}

/** George's latest line as a borderless whisper above the hero. */
const Level0HudGeorge = ({
  ukrainian,
  minute,
  tier,
  surveillance,
  stageLine,
  stageLineArrivedAt,
  fallbackLine,
}: Level0HudGeorgeProps) => {
  const live = stageLine && minute >= stageLineArrivedAt && minute - stageLineArrivedAt < STAGE_LINE_MINUTES
    ? stageLine
    : null;
  const stageText = live ? resolveLevel0StageCopy(live.text, ukrainian) : null;
  const line = withoutSpeaker(stageText ? (SHORT_TIERS.has(tier) ? firstSentence(stageText) : stageText) : fallbackLine);
  const pursuit = observationStateOf(surveillance) === 'pursuit';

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
      className={`level0-hud-george${pursuit ? ' is-pursuit' : ''}`}
      data-testid="level0-hud-george"
      data-visible={visible}
    >
      <img className="level0-hud-george__avatar" src={GEORGE_PORTRAIT} alt="" />
      <header className="level0-hud-george__head">
        <span>{ukrainian ? 'Джордж' : 'George'}</span>
        <button
          type="button"
          className="level0-hud-george__close"
          aria-label={ukrainian ? 'Сховати' : 'Hide'}
          tabIndex={visible ? 0 : -1}
          onClick={() => setHiddenLine(line)}
        >
          ×
        </button>
      </header>
      <p
        className="level0-hud-george__message"
        role="status"
        aria-live="polite"
        data-testid="level0-george-line"
        data-source={stageText ? 'stage' : 'feedback'}
      >
        {line}
      </p>
    </section>
  );
};

export default Level0HudGeorge;
