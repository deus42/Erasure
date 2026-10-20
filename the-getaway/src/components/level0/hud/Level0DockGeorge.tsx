import { resolveLevel0StageCopy } from '../../../game/level0/city/streetMoments';
import type { Level0ParanoiaTier } from '../../../game/level0/rpg/types';
import type { Level0SurveillanceRuntimeState } from '../../../game/level0/runtime/types';
import GeorgeOrb from './GeorgeOrb';
import type { Level0GeorgeStageLineState } from './useEveningCrossings';
import './Level0DockGeorge.css';

// A stage line holds for 10 world minutes or until a newer one (F0 §6).
const STAGE_LINE_MINUTES = 10;
const SHORT_TIERS: ReadonlySet<Level0ParanoiaTier> = new Set(['shaken', 'breaking', 'breakdown']);

// Same observation names as the V2a timeline.
const OBSERVATION_COPY = {
  unobserved: { en: 'Unobserved', uk: 'Не помічено' },
  watched: { en: 'Watched', uk: 'Під наглядом' },
  suspicious: { en: 'Suspicious', uk: 'Підозра' },
  pursuit: { en: 'Pursuit', uk: 'Погоня' },
} as const;

const firstSentence = (text: string): string => /^.*?[.!?](?=\s|$)/.exec(text)?.[0] ?? text;

export interface Level0DockGeorgeProps {
  ukrainian: boolean;
  minute: number;
  tier: Level0ParanoiaTier;
  surveillance: Pick<Level0SurveillanceRuntimeState, 'level' | 'directlyObserved'>;
  stageLine: Level0GeorgeStageLineState | null;
  /** World minute at which the stage line reached the dock (it holds 10 minutes from there). */
  stageLineArrivedAt: number;
  fallbackLine: string;
  observationActive: boolean;
  disabled: boolean;
  onObserve: () => void;
  /** Absent outside the HIDZU operation, where there is no dossier. */
  onDossier?: () => void;
}

const Level0DockGeorge = ({
  ukrainian,
  minute,
  tier,
  surveillance,
  stageLine,
  stageLineArrivedAt,
  fallbackLine,
  observationActive,
  disabled,
  onObserve,
  onDossier,
}: Level0DockGeorgeProps) => {
  const live = stageLine && minute >= stageLineArrivedAt && minute - stageLineArrivedAt < STAGE_LINE_MINUTES
    ? stageLine
    : null;
  const stageText = live ? resolveLevel0StageCopy(live.text, ukrainian) : null;
  const line = stageText ? (SHORT_TIERS.has(tier) ? firstSentence(stageText) : stageText) : fallbackLine;
  const observation = surveillance.level === 'pursuit'
    ? 'pursuit'
    : surveillance.level === 'suspicious'
      ? 'suspicious'
      : surveillance.directlyObserved ? 'watched' : 'unobserved';
  const pursuit = observation === 'pursuit';

  return (
    <section
      className={`level0-dock-lane level0-dock-george${pursuit ? ' is-pursuit' : ''}`}
      data-testid="level0-dock-george"
    >
      <div className="level0-dock-lane__head">
        <span className="level0-dock-george__who">
          <GeorgeOrb className="level0-dock-george__orb" />
          <span className="level0-dock-lane__cap">George</span>
        </span>
        <span className="level0-dock-pill level0-dock-george__status" data-observation={observation}>
          {OBSERVATION_COPY[observation][ukrainian ? 'uk' : 'en']}
        </span>
      </div>
      <div className="level0-dock-lane__body">
        <p
          className="level0-dock-george__message"
          role="status"
          aria-live="polite"
          data-testid="level0-george-line"
          data-source={stageText ? 'stage' : 'feedback'}
        >
          {line}
        </p>
        <div className="level0-dock-lane__row level0-dock-george__actions">
          {onDossier ? (
            <button type="button" className="level0-dock-btn level0-dock-btn--quiet" disabled={disabled} onClick={onDossier}>
              {ukrainian ? 'Що я знаю?' : 'What do I know?'}
            </button>
          ) : null}
          <button
            type="button"
            className="level0-dock-btn"
            data-testid="level0-observation"
            aria-pressed={observationActive}
            disabled={disabled}
            onClick={onObserve}
          >
            {observationActive
              ? ukrainian ? 'Продовжити' : 'Resume'
              : ukrainian ? 'Спостерігати' : 'Observe'} <span className="level0-dock-key">O</span>
          </button>
        </div>
      </div>
    </section>
  );
};

export default Level0DockGeorge;
