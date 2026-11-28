import type { Level0SurveillanceRuntimeState } from '../../../game/level0/runtime/types';
import { OBSERVATION_COPY, observationStateOf } from './observation';
import './Level0HudStatus.css';

export interface Level0HudStatusProps {
  surveillance: Pick<Level0SurveillanceRuntimeState, 'level' | 'directlyObserved'>;
  ukrainian: boolean;
}

/** Top-right pill, shown only while something watches or hunts the hero. */
const Level0HudStatus = ({ surveillance, ukrainian }: Level0HudStatusProps) => {
  const state = observationStateOf(surveillance);
  if (state === 'unobserved') return null;
  return (
    <section
      className="level0-hud-status"
      data-observation={state}
      data-testid="level0-observation-status"
      role="status"
      aria-live="polite"
    >
      <svg className="level0-hud-status__eye" viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M2 12 C5 6.5 9 4 12 4 C15 4 19 6.5 22 12 C19 17.5 15 20 12 20 C9 20 5 17.5 2 12 Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
        />
        <circle cx="12" cy="12" r="3.3" fill="currentColor" />
      </svg>
      <span>{OBSERVATION_COPY[state][ukrainian ? 'uk' : 'en']}</span>
      <i aria-hidden="true" />
    </section>
  );
};

export default Level0HudStatus;
