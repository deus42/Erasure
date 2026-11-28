import { useCallback, useEffect, useRef, useState } from 'react';
import { playLevel0FeedbackCue } from '../../../game/feedback/audioCues';
import { EVENING } from '../../../game/level0/episode/eveningTimetable';
import { resolveLevel0StageCopy } from '../../../game/level0/city/streetMoments';
import type { Level0QueuedStageMoment } from './useEveningCrossings';
import './Level0StageMoment.css';

// A stage boundary is a short banner under the goal: it never pauses the clock or takes input.
export const STAGE_MOMENT_AUTO_CLOSE_MS = 4_500;
export const STAGE_MOMENT_EXIT_MS = 250;

export interface Level0StageMomentProps {
  moment: Level0QueuedStageMoment;
  ukrainian: boolean;
  /** Called once, after the banner has finished leaving. */
  onClosed: () => void;
}

type Phase = 'entering' | 'shown' | 'leaving';

// The banner remounts when an overlay hides it for a moment; the chime rings once per crossing.
const chimedMoments = new WeakSet<Level0QueuedStageMoment>();

const formatMomentTime = (minute: number): string =>
  `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;

const Level0StageMoment = ({ moment, ukrainian, onClosed }: Level0StageMomentProps) => {
  const [phase, setPhase] = useState<Phase>('entering');
  const onClosedRef = useRef(onClosed);
  onClosedRef.current = onClosed;

  const close = useCallback(() => {
    setPhase((current) => (current === 'leaving' ? current : 'leaving'));
  }, []);

  useEffect(() => {
    if (chimedMoments.has(moment)) return;
    chimedMoments.add(moment);
    playLevel0FeedbackCue(moment.minute === EVENING.lastTrain ? 'last-train' : 'street-pa');
  }, [moment]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setPhase((current) => (current === 'entering' ? 'shown' : current));
    });
    const auto = window.setTimeout(close, STAGE_MOMENT_AUTO_CLOSE_MS);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(auto);
    };
  }, [close]);

  useEffect(() => {
    if (phase !== 'leaving') return undefined;
    const done = window.setTimeout(() => onClosedRef.current(), STAGE_MOMENT_EXIT_MS);
    return () => window.clearTimeout(done);
  }, [phase]);

  const name = resolveLevel0StageCopy(moment.name, ukrainian);
  const time = formatMomentTime(moment.minute);
  return (
    <div className="level0-stage-moment-layer">
      <section
        className={`level0-stage-moment is-${phase}`}
        data-testid="level0-stage-moment"
        data-moment-id={moment.id}
        role="status"
        aria-live="polite"
        aria-label={`${time} ${name}`}
      >
        <div className="level0-stage-moment__head">
          <span className="level0-stage-moment__time">{time}</span>
          <span className="level0-stage-moment__name">{name}</span>
          <button
            type="button"
            className="level0-stage-moment__close"
            data-testid="level0-stage-moment-close"
            aria-label={ukrainian ? 'Закрити' : 'Close'}
            onClick={close}
          >
            ×
          </button>
        </div>
        {moment.chips.length > 0 ? (
          <div className="level0-stage-moment__chips">
            {moment.chips.map((chip) => (
              <span key={chip.text.en} className={`is-${chip.tone}`}>
                {resolveLevel0StageCopy(chip.text, ukrainian)}
              </span>
            ))}
          </div>
        ) : null}
      </section>
    </div>
  );
};

export default Level0StageMoment;
