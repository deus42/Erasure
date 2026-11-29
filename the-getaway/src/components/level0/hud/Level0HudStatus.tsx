import type { Level0SurveillanceRuntimeState } from '../../../game/level0/runtime/types';
import { OBSERVATION_COPY, observationStateOf } from './observation';
import './Level0HudStatus.css';

export interface Level0HudStatusProps {
  surveillance: Pick<Level0SurveillanceRuntimeState, 'level' | 'directlyObserved'>;
  ukrainian: boolean;
}

/** Top-right hairline strip, shown only while something watches or hunts the hero. */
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
      <i aria-hidden="true" />
      <span>{OBSERVATION_COPY[state][ukrainian ? 'uk' : 'en']}</span>
    </section>
  );
};

export default Level0HudStatus;
