import { useCallback, useEffect, useRef, useState } from 'react';
import { resolveLevel0StageCopy } from '../../../game/level0/city/streetMoments';
import type { Level0QueuedStageMoment } from './useEveningCrossings';
import './Level0StageMoment.css';

// Timeline of a stage moment in real milliseconds (F0 §5).
export const STAGE_MOMENT_ENTER_MS = 300;
export const STAGE_MOMENT_INPUT_MS = 2_500;
export const STAGE_MOMENT_AUTO_CLOSE_MS = 6_000;
export const STAGE_MOMENT_EXIT_MS = 300;

export interface Level0StageMomentProps {
  moment: Level0QueuedStageMoment;
  ukrainian: boolean;
  /** Called once, after the band and the dim have finished leaving. */
  onClosed: () => void;
}

type Phase = 'entering' | 'shown' | 'ready' | 'leaving';

const formatMomentTime = (minute: number): string =>
  `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;

const Level0StageMoment = ({ moment, ukrainian, onClosed }: Level0StageMomentProps) => {
  const [phase, setPhase] = useState<Phase>('entering');
  const phaseRef = useRef<Phase>('entering');
  const onClosedRef = useRef(onClosed);
  onClosedRef.current = onClosed;

  const moveTo = useCallback((next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const close = useCallback(() => {
    if (phaseRef.current === 'leaving') return;
    moveTo('leaving');
  }, [moveTo]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      if (phaseRef.current === 'entering') moveTo('shown');
    });
    const ready = window.setTimeout(() => {
      if (phaseRef.current !== 'leaving') moveTo('ready');
    }, STAGE_MOMENT_INPUT_MS);
    const auto = window.setTimeout(close, STAGE_MOMENT_AUTO_CLOSE_MS);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(ready);
      window.clearTimeout(auto);
    };
  }, [close, moveTo]);

  useEffect(() => {
    if (phase !== 'leaving') return undefined;
    const done = window.setTimeout(() => onClosedRef.current(), STAGE_MOMENT_EXIT_MS);
    return () => window.clearTimeout(done);
  }, [phase]);

  // Every key is captured so nothing reaches the scene, the shell or the menu.
  // Before 2.5 s input is ignored; after it any key, Esc included, closes.
  useEffect(() => {
    const swallow = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.type === 'keydown' && phaseRef.current === 'ready') close();
    };
    window.addEventListener('keydown', swallow, true);
    window.addEventListener('keyup', swallow, true);
    return () => {
      window.removeEventListener('keydown', swallow, true);
      window.removeEventListener('keyup', swallow, true);
    };
  }, [close]);

  const onPointer = () => {
    if (phaseRef.current === 'ready') close();
  };

  const name = resolveLevel0StageCopy(moment.name, ukrainian);
  return (
    <>
      <div
        className={`level0-stage-moment__dim is-${phase}`}
        data-testid="level0-stage-moment-dim"
        aria-hidden="true"
        onPointerDown={onPointer}
      />
      <section
        className={`level0-stage-moment is-${phase}`}
        data-testid="level0-stage-moment"
        data-moment-id={moment.id}
        role="dialog"
        aria-modal="true"
        aria-label={`${formatMomentTime(moment.minute)} ${name}`}
        onPointerDown={onPointer}
      >
        <div className="level0-stage-moment__time">{formatMomentTime(moment.minute)}</div>
        <div className="level0-stage-moment__name">{name}</div>
        <div className="level0-stage-moment__japanese" lang="ja">{moment.japanese}</div>
        {moment.chips.length > 0 ? (
          <div className="level0-stage-moment__chips">
            {moment.chips.map((chip) => (
              <span key={chip.text.en} className={`is-${chip.tone}`}>
                {resolveLevel0StageCopy(chip.text, ukrainian)}
              </span>
            ))}
          </div>
        ) : null}
        <div className="level0-stage-moment__hint" data-testid="level0-stage-moment-hint">
          {ukrainian ? 'Будь-яка клавіша — далі' : 'Any key — continue'}
        </div>
      </section>
    </>
  );
};

export default Level0StageMoment;
