import { resolveLevel0StageCopy, type Level0StageCopy } from '../city/streetMoments';
import { LEVEL0_CURFEW_MINUTE, LEVEL0_STREET_WIND_DOWN_SECOND_MINUTE } from '../runtime/worldClock';
import type { Level0RunState } from '../runtime/types';
import { level0ContactPassed } from './eveningTimetable';

/** Ids of the places the current step points at (V3 marks them in amber). */
export type Level0StepTargetId = 'lira' | 'brant' | 'naila' | 'safehouse' | 'gate' | 'hidzu';

export interface Level0CurrentStep {
  number: 1 | 2 | 3 | 4 | 5;
  title: string;
  hint: string;
  targets: Level0StepTargetId[];
}

interface StepRow {
  number: Level0CurrentStep['number'];
  title: Level0StageCopy;
  hint: Level0StageCopy;
  targets: Level0StepTargetId[];
}

// The single step table of V2 §V2b (GDR-UI-010). Rows are read top to bottom.
const ROWS = {
  meetLira: {
    number: 1,
    title: { en: 'Meet Lira at the crossing', uk: 'Зустріньте Ліру біля переходу' },
    hint: { en: 'She waits by the lamp at the crossing. Walk close and press E.', uk: 'Вона чекає біля ліхтаря на переході. Підійдіть і натисніть E.' },
    targets: ['lira'],
  },
  findWayIn: {
    number: 2,
    title: { en: 'Find a way in: {courier} or Naila', uk: 'Знайдіть шлях: {courier} або Найла' },
    hint: { en: '{courier} knows the deliveries. Naila knows the cameras.', uk: '{courier} знає доставки. Найла знає камери.' },
    targets: ['brant', 'naila'],
  },
  talkToNaila: {
    number: 2,
    title: { en: 'Talk to Naila before she leaves at 22:00', uk: 'Поговоріть із Найлою до 22:00' },
    hint: { en: 'She knows their cameras. Without her there is no way in tonight.', uk: 'Вона знає їхні камери. Без неї сьогодні шляху всередину немає.' },
    targets: ['naila'],
  },
  noContactLeft: {
    number: 2,
    title: { en: 'No way in tonight', uk: 'Сьогодні шляху всередину немає' },
    hint: { en: 'Neither contact is left. The route closes at midnight.', uk: 'Жодного контакту не лишилося. Маршрут закриється опівночі.' },
    targets: [],
  },
  depart: {
    number: 3,
    title: { en: 'Depart from the safehouse', uk: 'Вирушайте зі сховку' },
    hint: { en: 'Rest or research first, or leave now. Departure is your restart point.', uk: 'Спершу відпочиньте чи дослідіть — або йдіть одразу. Вихід — ваша точка перезапуску.' },
    targets: ['safehouse'],
  },
  gateCheck: {
    number: 3,
    title: { en: 'Pass the gate check before 22:00', uk: 'Пройдіть перевірку на посту до 22:00' },
    hint: { en: "Use {courier}'s delivery protocol at the gate.", uk: 'Скористайтеся протоколом доставки {courierGen} на посту.' },
    targets: ['gate'],
  },
  recoverCase: {
    number: 3,
    title: { en: 'Recover the medkit case', uk: 'Заберіть кейс з аптечками' },
    hint: { en: 'Delivery access is valid until you leave the restricted zone', uk: 'Допуск діє до виходу із закритої зони' },
    targets: ['hidzu'],
  },
  serviceSide: {
    number: 3,
    title: { en: 'Get in through the service side', uk: 'Пройдіть зі службового боку' },
    hint: { en: "Naila's camera map shows the gap behind the screen.", uk: 'Схема камер Найли показує щілину за екраном.' },
    targets: ['hidzu'],
  },
  waitForCurfew: {
    number: 3,
    title: { en: 'Wait for curfew, then use the service side', uk: 'Дочекайтеся комендантської, потім — службовий бік' },
    hint: { en: 'The service door opens at 22:00.', uk: 'Службові двері відкриються о 22:00.' },
    targets: [],
  },
  gateClosed: {
    number: 3,
    title: { en: 'The gate is closed. No way in tonight', uk: 'Пост зачинено. Сьогодні шляху немає' },
    hint: { en: 'Public processing ended at 22:00.', uk: 'Публічна перевірка скінчилася о 22:00.' },
    targets: [],
  },
  bringCase: {
    number: 4,
    title: { en: 'Bring the case to Lira', uk: 'Віднесіть кейс Лірі' },
    hint: { en: 'Stay out of sight on the way back.', uk: 'Тримайтеся поза увагою дорогою назад.' },
    targets: ['lira'],
  },
  validateRoute: {
    number: 5,
    title: { en: 'Validate the route before midnight', uk: 'Підтвердьте маршрут до півночі' },
    hint: { en: 'At the safehouse terminal.', uk: 'На терміналі в сховку.' },
    targets: ['safehouse'],
  },
  // After validation the debrief takes over; the title is the operation's existing completion line.
  complete: {
    number: 5,
    title: { en: 'Passage secured · Tokyo operation complete', uk: 'Транзит підтверджено · операцію завершено' },
    hint: { en: '', uk: '' },
    targets: [],
  },
} satisfies Record<string, StepRow>;

const selectRow = (run: Level0RunState): StepRow => {
  const op = run.hidzuEpisode?.operation;
  const minute = run.worldClock.currentMinute;
  const courier = level0ContactPassed(run, 'brant');
  const naila = level0ContactPassed(run, 'naila');
  const curfew = minute >= LEVEL0_CURFEW_MINUTE;

  if (!op?.accepted) return ROWS.meetLira;
  if (!courier && !naila) {
    if (minute < LEVEL0_STREET_WIND_DOWN_SECOND_MINUTE) return ROWS.findWayIn;
    return curfew ? ROWS.noContactLeft : ROWS.talkToNaila;
  }
  if (!op.departed) return ROWS.depart;
  if (!op.medkits) {
    if (op.publicAuthorized) return ROWS.recoverCase;
    if (courier && !curfew) return ROWS.gateCheck;
    if (naila && curfew) return ROWS.serviceSide;
    return naila ? ROWS.waitForCurfew : ROWS.gateClosed;
  }
  if (!run.completion.medkitsReturned) return ROWS.bringCase;
  if (!run.completion.transitValidated) return ROWS.validateRoute;
  return ROWS.complete;
};

/** The current step: one deterministic function for the dock and the world labels. */
export const currentStep = (run: Level0RunState, ukrainian: boolean): Level0CurrentStep => {
  const row = selectRow(run);
  return {
    number: row.number,
    title: resolveLevel0StageCopy(row.title, ukrainian),
    hint: resolveLevel0StageCopy(row.hint, ukrainian),
    targets: [...row.targets],
  };
};

// Action cost (F0 §6): "{cost} min → {HH:MM}", plus how close it lands to the next boundary.
const COST_BOUNDARIES: ReadonlyArray<{ minute: number; en: string; ukGenitive: string }> = [
  { minute: 21 * 60, en: 'deliveries', ukGenitive: 'доставок' },
  { minute: 22 * 60, en: 'curfew', ukGenitive: 'комендантської' },
  { minute: 23 * 60 + 30, en: 'the last train', ukGenitive: 'останнього потяга' },
  { minute: 24 * 60, en: 'reconciliation', ukGenitive: 'звірки' },
];
const COST_MARGIN_MINUTES = 15;

const clockText = (minute: number): string => {
  const clamped = Math.max(0, Math.min(24 * 60, Math.floor(minute)));
  return `${String(Math.floor(clamped / 60)).padStart(2, '0')}:${String(clamped % 60).padStart(2, '0')}`;
};

export const describeLevel0ActionCost = (minute: number, cost: number, ukrainian: boolean): string => {
  const end = minute + cost;
  const base = ukrainian ? `${cost} хв → ${clockText(end)}` : `${cost} min → ${clockText(end)}`;
  const next = COST_BOUNDARIES.find((boundary) => boundary.minute > minute);
  if (!next) return base;
  if (end >= next.minute) {
    return ukrainian ? `${base} · після початку ${next.ukGenitive}` : `${base} · after ${next.en} starts`;
  }
  const margin = Math.ceil(next.minute - end);
  if (margin > COST_MARGIN_MINUTES) return base;
  return ukrainian ? `${base} · ${margin} хв до ${next.ukGenitive}` : `${base} · ${margin} min before ${next.en}`;
};
