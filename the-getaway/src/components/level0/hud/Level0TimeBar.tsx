import type { CSSProperties } from 'react';
import {
  LEVEL0_EVENING_STAGES,
  type Level0StageCopy,
} from '../../../game/level0/city/streetMoments';
import type { Level0SurveillanceRuntimeState } from '../../../game/level0/runtime/types';
import './Level0TimeBar.css';

const EVENING_START = LEVEL0_EVENING_STAGES[0].startMinute;
const EVENING_END = LEVEL0_EVENING_STAGES[LEVEL0_EVENING_STAGES.length - 1].endMinute;
const EVENING_LENGTH = EVENING_END - EVENING_START;

// Countdown label by the next boundary (V2 §4, «Следующая граница»).
const COUNTDOWN_LABELS: ReadonlyArray<{ minute: number; label: Level0StageCopy }> = [
  { minute: 21 * 60, label: { en: 'Deliveries in', uk: 'Доставки через' } },
  { minute: 22 * 60, label: { en: 'Curfew in', uk: 'Комендантська через' } },
  { minute: 23 * 60 + 30, label: { en: 'Last train in', uk: 'Потяг через' } },
  { minute: 24 * 60, label: { en: 'Route closes in', uk: 'Звірка через' } },
];

const OBSERVATION_COPY = {
  unobserved: { en: 'Unobserved', uk: 'Не помічено' },
  watched: { en: 'Watched', uk: 'Під наглядом' },
  suspicious: { en: 'Suspicious', uk: 'Підозра' },
  pursuit: { en: 'Pursuit', uk: 'Погоня' },
} as const;

type Level0ObservationState = keyof typeof OBSERVATION_COPY;

const observationStateOf = (
  surveillance: Pick<Level0SurveillanceRuntimeState, 'level' | 'directlyObserved'>
): Level0ObservationState => {
  if (surveillance.level === 'pursuit') return 'pursuit';
  if (surveillance.level === 'suspicious') return 'suspicious';
  return surveillance.directlyObserved ? 'watched' : 'unobserved';
};

const describeObservation = (
  surveillance: Pick<Level0SurveillanceRuntimeState, 'level' | 'directlyObserved'>,
  ukrainian: boolean
): string => OBSERVATION_COPY[observationStateOf(surveillance)][ukrainian ? 'uk' : 'en'];

const formatEveningClock = (minute: number): string => {
  const clamped = Math.max(0, Math.min(24 * 60, Math.floor(minute)));
  return `${String(Math.floor(clamped / 60)).padStart(2, '0')}:${String(clamped % 60).padStart(2, '0')}`;
};

interface Level0EveningCountdown {
  label: string;
  value: string;
  minutes: number;
  pulse: boolean;
  final: boolean;
}

const describeEveningCountdown = (minute: number, ukrainian: boolean): Level0EveningCountdown => {
  const next = COUNTDOWN_LABELS.find((entry) => entry.minute > minute) ??
    COUNTDOWN_LABELS[COUNTDOWN_LABELS.length - 1];
  const minutes = Math.max(0, Math.ceil(next.minute - minute));
  return {
    label: ukrainian ? next.label.uk : next.label.en,
    value: ukrainian ? `${minutes} хв` : `${minutes} min`,
    minutes,
    pulse: minutes <= 10,
    final: next.minute === EVENING_END,
  };
};

const percentOf = (minute: number): number =>
  (Math.max(0, Math.min(EVENING_LENGTH, minute - EVENING_START)) / EVENING_LENGTH) * 100;

const TICKS: ReadonlyArray<{ minute: number; kind: 'first' | 'mid' | 'end' }> = [
  { minute: EVENING_START, kind: 'first' },
  { minute: 21 * 60, kind: 'mid' },
  { minute: 22 * 60, kind: 'mid' },
  { minute: 23 * 60 + 30, kind: 'mid' },
  { minute: EVENING_END, kind: 'end' },
];

export interface Level0TimeBarProps {
  minute: number;
  surveillance: Pick<Level0SurveillanceRuntimeState, 'level' | 'directlyObserved'>;
  ukrainian: boolean;
}

const Level0TimeBar = ({ minute, surveillance, ukrainian }: Level0TimeBarProps) => {
  const countdown = describeEveningCountdown(minute, ukrainian);
  const observation = observationStateOf(surveillance);
  return (
    <section
      className="level0-timebar"
      data-testid="level0-timebar"
      aria-label={ukrainian ? 'Вечір' : 'Evening'}
    >
      <div className="level0-timebar__clock">
        <b data-testid="level0-clock">{formatEveningClock(minute)}</b>
        <span className="level0-timebar__observation" data-observation={observation}>
          <svg className="level0-timebar__eye" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M2 12 C5 6.5 9 4 12 4 C15 4 19 6.5 22 12 C19 17.5 15 20 12 20 C9 20 5 17.5 2 12 Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
            />
            <circle cx="12" cy="12" r="3.3" fill="currentColor" />
          </svg>
          {describeObservation(surveillance, ukrainian)}
        </span>
      </div>
      <div className="level0-timebar__track" aria-hidden="true">
        {LEVEL0_EVENING_STAGES.map((stage) => {
          const state = minute >= stage.endMinute
            ? 'past'
            : minute >= stage.startMinute ? 'current' : 'future';
          const style = {
            left: `${percentOf(stage.startMinute)}%`,
            width: `${percentOf(stage.endMinute) - percentOf(stage.startMinute)}%`,
          } as CSSProperties;
          return (
            <div
              key={stage.id}
              className={`level0-timebar__segment is-${state}`}
              data-stage={stage.id}
              style={style}
            >
              <span>{ukrainian ? stage.label.uk : stage.label.en}</span>
            </div>
          );
        })}
        <div className="level0-timebar__now" style={{ left: `${percentOf(minute)}%` }} />
        {TICKS.map((tick) => (
          <i
            key={tick.minute}
            className={`level0-timebar__tick is-${tick.kind}`}
            style={{ left: `${percentOf(tick.minute)}%` }}
          >
            {formatEveningClock(tick.minute)}
          </i>
        ))}
      </div>
      <div
        className={`level0-timebar__countdown${countdown.pulse ? ' is-pulse' : ''}${countdown.final ? ' is-final' : ''}`}
        data-testid="level0-countdown"
      >
        <span>{countdown.label}</span>
        <b>{countdown.value}</b>
      </div>
    </section>
  );
};

export default Level0TimeBar;
