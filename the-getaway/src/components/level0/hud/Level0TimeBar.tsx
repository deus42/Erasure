import { EVENING } from '../../../game/level0/episode/eveningTimetable';
import type { Level0StageCopy } from '../../../game/level0/city/streetMoments';
import './Level0TimeBar.css';

// What the evening does next, once Lira has given the job. Each entry holds until its minute.
const NEXT_EVENT: ReadonlyArray<{ until: number; text: Level0StageCopy }> = [
  { until: EVENING.gatesOpen, text: { en: 'Gates open at 21:00', uk: 'Пост і прохід о 21:00' } },
  { until: EVENING.banLeaves, text: { en: 'Ban leaves at 21:30', uk: 'Бан піде о 21:30' } },
  { until: EVENING.curfew, text: { en: 'Curfew at 22:00', uk: 'Комендантська о 22:00' } },
  { until: EVENING.lastTrain, text: { en: 'Curfew · drone active', uk: 'Комендантська · дрон у дворі' } },
  { until: EVENING.ledgerCloses, text: { en: 'Final window until 24:00', uk: 'Останній шанс до 24:00' } },
];

const BEFORE_JOB: Level0StageCopy = { en: 'Curfew at 22:00', uk: 'Комендантська о 22:00' };

const formatEveningClock = (minute: number): string => {
  const clamped = Math.max(0, Math.min(24 * 60, Math.floor(minute)));
  return `${String(Math.floor(clamped / 60)).padStart(2, '0')}:${String(clamped % 60).padStart(2, '0')}`;
};

const formatTimeLeft = (minutesLeft: number, ukrainian: boolean): string => {
  const hours = Math.floor(minutesLeft / 60);
  const minutes = minutesLeft % 60;
  if (hours === 0) return ukrainian ? `${minutes} хв` : `${minutes}m`;
  if (minutes === 0) return ukrainian ? `${hours} г` : `${hours}h`;
  return ukrainian ? `${hours} г ${minutes} хв` : `${hours}h ${minutes}m`;
};

export interface Level0TimeBarProps {
  minute: number;
  /** Whether Lira's job is taken; before it the next event is meeting her. */
  accepted: boolean;
  ukrainian: boolean;
}

/** Top-left smoked-glass plate: the clock, the midnight deadline in amber and the evening's next event. */
const Level0TimeBar = ({ minute, accepted, ukrainian }: Level0TimeBarProps) => {
  const minutesLeft = Math.max(0, Math.ceil(EVENING.ledgerCloses - minute));
  const next = accepted
    ? (NEXT_EVENT.find((entry) => minute < entry.until) ?? NEXT_EVENT[NEXT_EVENT.length - 1]).text
    : BEFORE_JOB;
  const urgent = minutesLeft < 60;
  const pulse = minutesLeft <= 10;
  return (
    <section className="level0-timebar" data-testid="level0-timebar" aria-label={ukrainian ? 'Вечір' : 'Evening'}>
      <b className="level0-timebar__clock" data-testid="level0-clock">{formatEveningClock(minute)}</b>
      <div
        className={`level0-timebar__countdown${urgent ? ' is-final' : ''}${pulse ? ' is-pulse' : ''}`}
        data-testid="level0-countdown"
      >
        <span className="level0-timebar__deadline">
          {ukrainian ? 'Дедлайн 24:00' : 'Deadline 24:00'} · <em>{formatTimeLeft(minutesLeft, ukrainian)}</em>
        </span>
        <span className="level0-timebar__next" data-testid="level0-next-event">{ukrainian ? next.uk : next.en}</span>
      </div>
    </section>
  );
};

export default Level0TimeBar;
