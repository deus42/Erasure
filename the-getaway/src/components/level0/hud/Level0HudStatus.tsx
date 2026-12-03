import type { CSSProperties } from 'react';
import { CAMERA_LOOP_SECONDS } from '../../../game/level0/episode/hidzuEpisode';
import type { Level0SurveillanceRuntimeState } from '../../../game/level0/runtime/types';
import { OBSERVATION_COPY, observationStateOf } from './observation';
import './Level0HudStatus.css';

export interface Level0HudStatusProps {
  surveillance: Pick<Level0SurveillanceRuntimeState, 'level' | 'directlyObserved'>;
  ukrainian: boolean;
}

/** Top-right plate, shown only while something watches or hunts the hero. A clear street renders nothing. */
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

export interface Level0HudCameraLoopProps {
  /** Whole seconds left on the looped logistics cameras; 0 when no loop runs. */
  seconds: number;
  ukrainian: boolean;
}

/** Top-right cyan plate while the logistics cameras are looped: seconds left over a draining underline. */
export const Level0HudCameraLoop = ({ seconds, ukrainian }: Level0HudCameraLoopProps) => {
  const left = Math.max(0, Math.ceil(seconds));
  if (left === 0) return null;
  const share = Math.min(1, left / CAMERA_LOOP_SECONDS);
  return (
    <section
      className="level0-hud-camera-loop"
      data-testid="level0-camera-loop"
      aria-label={ukrainian ? `Камери на петлі, лишилось ${left} с` : `Cameras looped, ${left} s left`}
      style={{ '--loop-share': share } as CSSProperties}
    >
      <span>{ukrainian ? 'Камери на петлі' : 'Cameras looped'}</span>
      <b>{ukrainian ? `${left} с` : `${left} s`}</b>
    </section>
  );
};

export interface Level0HudZoneProps {
  ukrainian: boolean;
}

/** Top-right strip shown only inside the warehouse: where the hero stands. The street never shows it. */
export const Level0HudZone = ({ ukrainian }: Level0HudZoneProps) => (
  <section className="level0-hud-zone" data-testid="level0-zone-badge" data-zone="warehouse">
    {ukrainian ? 'СКЛАД HIDZU · ВИДАЧА' : 'HIDZU WAREHOUSE · BAY'}
  </section>
);

export interface Level0HudCarriedCaseProps {
  ukrainian: boolean;
}

/** Top-right frost-cyan pill while the hero carries lot 041, matching the glow of the cold-storage cooler. */
export const Level0HudCarriedCase = ({ ukrainian }: Level0HudCarriedCaseProps) => (
  <section className="level0-hud-carried" data-testid="level0-carried-case">
    <i aria-hidden="true" />
    <span>{ukrainian ? 'ІНСУЛІН · ПАРТІЯ 041' : 'INSULIN · LOT 041'}</span>
  </section>
);

export default Level0HudStatus;
