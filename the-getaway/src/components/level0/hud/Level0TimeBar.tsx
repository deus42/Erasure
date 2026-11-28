import { EVENING } from '../../../game/level0/episode/eveningTimetable';
import {
  LEVEL0_EVENING_STAGES,
  type Level0StageCopy,
} from '../../../game/level0/city/streetMoments';
import './Level0TimeBar.css';

const EVENING_END = LEVEL0_EVENING_STAGES[LEVEL0_EVENING_STAGES.length - 1].endMinute;

// Countdown label by the next boundary of the evening.
const COUNTDOWN_LABELS: ReadonlyArray<{ minute: number; label: Level0StageCopy }> = [
  { minute: EVENING.gatesOpen, label: { en: 'Gates and terminal in', uk: 'Входи й термінал через' } },
  { minute: EVENING.banLeaves, label: { en: 'Ban leaves in', uk: 'Бан піде через' } },
  { minute: EVENING.curfew, label: { en: 'Curfew in', uk: 'Комендантська через' } },
  { minute: EVENING.lastTrain, label: { en: 'Last train in', uk: 'Потяг через' } },
  { minute: EVENING.ledgerCloses, label: { en: 'Ledger closes in', uk: 'Відомість закриють через' } },
];

const formatEveningClock = (minute: number): string => {
  const clamped = Math.max(0, Math.min(24 * 60, Math.floor(minute)));
  return `${String(Math.floor(clamped / 60)).padStart(2, '0')}:${String(clamped % 60).padStart(2, '0')}`;
};

interface Level0EveningCountdown {
  label: string;
  value: string;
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
    pulse: minutes <= 10,
    final: next.minute === EVENING_END,
  };
};

export interface Level0TimeBarProps {
  minute: number;
  ukrainian: boolean;
}

/** Top-left capsule: the clock and the next boundary of the evening. */
const Level0TimeBar = ({ minute, ukrainian }: Level0TimeBarProps) => {
  const countdown = describeEveningCountdown(minute, ukrainian);
  return (
    <section className="level0-timebar" data-testid="level0-timebar" aria-label={ukrainian ? 'Вечір' : 'Evening'}>
      <b className="level0-timebar__clock" data-testid="level0-clock">{formatEveningClock(minute)}</b>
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
