import { LEVEL0_DIALOGUE_COPY } from '../../../content/levels/level0/dialogueCopy';
import { isHidzuRestrictedPoint } from './hidzuNetwork';
import { resolveLevel0StageCopy, type Level0StageCopy } from '../city/streetMoments';
import type { Level0RunState } from '../runtime/types';
import { EVENING, level0Available, level0ContactPassed } from './eveningTimetable';

/** Ids of the places the current step points at (V3 marks them in amber). Device ids match `DEVICE_NAMES`. */
export type Level0StepTargetId =
  | 'lira' | 'brant' | 'naila' | 'safehouse' | 'gate' | 'hidzu'
  | 'warehouse_public' | 'warehouse_service' | 'cache' | 'exit_emergency' | 'exit_public'
  | 'hide.service_recess';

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
    hint: { en: 'Neither contact is left. The ledger closes at midnight.', uk: 'Жодного контакту не лишилося. Відомість закриють опівночі.' },
    targets: [],
  },
  gateCheck: {
    number: 3,
    title: { en: 'Pass the gate check before 22:00', uk: 'Пройдіть перевірку на посту до 22:00' },
    hint: { en: "Use {courier}'s delivery protocol at the gate.", uk: 'Скористайтеся протоколом доставки {courierGen} на посту.' },
    targets: ['gate'],
  },
  enterWarehouse: {
    number: 3,
    title: { en: 'Enter HIDZU Warehouse', uk: 'Увійдіть на склад HIDZU' },
    hint: { en: 'Cross the open gate and step into the receiving bay.', uk: 'Перетніть відкритий пост і зайдіть у ворота приймання.' },
    targets: ['warehouse_public'],
  },
  serviceHatch: {
    number: 3,
    title: { en: 'Enter via the service hatch', uk: 'Пройдіть на склад службовим входом' },
    hint: { en: 'Behind the guard booth. Slip past when the patrol turns away.', uk: 'Люк за будкою охорони. Прослизніть, коли патруль відвернеться.' },
    targets: ['warehouse_service'],
  },
  takeFromCooler: {
    number: 3,
    title: { en: 'Take Lot 041 insulin from the cooler', uk: 'Заберіть інсулін із холодильника (Партія 041)' },
    hint: { en: 'Use racks for cover (Shift), toss a token (2), or trip the breaker.', uk: 'Ховайтеся за стелажами (Shift), киньте жетон (2) або вимкніть щиток.' },
    targets: ['cache'],
  },
  leaveWarehouse: {
    number: 4,
    title: { en: 'Leave the warehouse with the box', uk: 'Вийдіть зі складу з коробкою' },
    hint: { en: 'Emergency EXIT on the left leads to the alley; the bay door to the gate.', uk: 'Аварійний EXIT ліворуч — у провулок, ворота — на пост.' },
    targets: ['exit_emergency'],
  },
  approach: {
    number: 3,
    title: { en: 'Head to the checkpoint', uk: 'Прямуйте до поста' },
    hint: { en: 'Both entrances open at 21:00.', uk: 'Обидва входи відкриються о 21:00.' },
    targets: ['gate'],
  },
  serviceWithoutMap: {
    number: 3,
    title: { en: 'The service gap is open', uk: 'Службовий прохід відкрито' },
    hint: { en: 'You need Naila’s map to cross.', uk: 'Для переходу потрібна схема Найли.' },
    targets: ['hidzu'],
  },
  tracedAtLocker: {
    number: 3,
    title: LEVEL0_DIALOGUE_COPY['identity.trace.locker'],
    hint: LEVEL0_DIALOGUE_COPY['identity.trace.hint'],
    targets: ['hidzu'],
  },
  tracedInWarehouse: {
    number: 3,
    title: LEVEL0_DIALOGUE_COPY['identity.trace.locker'],
    hint: LEVEL0_DIALOGUE_COPY['identity.trace.hint'],
    targets: ['cache'],
  },
  traceChoice: {
    number: 4,
    title: LEVEL0_DIALOGUE_COPY['identity.trace.choice'],
    hint: LEVEL0_DIALOGUE_COPY['identity.trace.hint'],
    targets: [],
  },
  // Indoors the bay door is the way back to the booth and its terminal.
  traceChoiceInWarehouse: {
    number: 4,
    title: LEVEL0_DIALOGUE_COPY['identity.trace.choice'],
    hint: LEVEL0_DIALOGUE_COPY['identity.trace.hint'],
    targets: ['exit_public'],
  },
  loseAttention: {
    number: 4,
    title: { en: 'Lose security attention before meeting Lira', uk: 'Скиньте увагу охорони перед зустріччю з Лірою' },
    hint: { en: 'Hide in cover (Shift) and wait. Lira won’t take the box while you’re hunted.', uk: 'Сховайтеся в укритті (Shift) й перечекайте. Поки вас шукають, Ліра коробку не візьме.' },
    targets: ['hide.service_recess'],
  },
  bringCase: {
    number: 4,
    title: { en: 'Bring the box to Lira', uk: 'Віднесіть коробку Лірі' },
    hint: { en: 'Lira waits by the lamp at the crossing.', uk: 'Ліра чекає біля ліхтаря на переході.' },
    targets: ['lira'],
  },
  validateRoute: {
    number: 5,
    title: { en: 'Match lot 041 at the safehouse before midnight', uk: 'Звірте партію 041 у сховку до півночі' },
    hint: { en: 'Lira’s receipt against the warehouse extract.', uk: 'Квитанція Ліри проти витягу складу.' },
    targets: ['safehouse'],
  },
  // After the discrepancy is logged the success ending takes over.
  complete: {
    number: 5,
    title: { en: 'Lot 041 exposed · discrepancy logged', uk: 'Партію 041 викрито · розбіжність зафіксовано' },
    hint: { en: '', uk: '' },
    targets: [],
  },
} satisfies Record<string, StepRow>;

const selectRow = (run: Level0RunState): StepRow => {
  const op = run.hidzuEpisode?.operation;
  const minute = run.worldClock.currentMinute;
  const courier = level0ContactPassed(run, 'brant');
  const naila = level0ContactPassed(run, 'naila');

  if (!op?.accepted) return ROWS.meetLira;
  // Warehouse coordinates are a separate plane: never test them against street zones.
  const indoors = run.hidzuEpisode?.zone === 'warehouse';
  if (op.borrowedNameState === 'traced_to_ban') {
    if (indoors) return op.medkits ? ROWS.traceChoiceInWarehouse : ROWS.tracedInWarehouse;
    if (isHidzuRestrictedPoint(run.player.position)) return op.medkits ? ROWS.traceChoice : ROWS.tracedAtLocker;
  }
  if (indoors) return op.medkits ? ROWS.leaveWarehouse : ROWS.takeFromCooler;
  if (!op.medkits) {
    if (op.publicAuthorized) return ROWS.enterWarehouse;
    if (courier && level0Available('route.public_check', minute)) return ROWS.gateCheck;
    if (naila && level0Available('route.service_gap', minute)) return ROWS.serviceHatch;
    if (!courier && !naila) {
      if (level0Available('contact.brant', minute)) return ROWS.findWayIn;
      if (level0Available('contact.naila', minute)) return ROWS.talkToNaila;
    }
    if (minute < EVENING.gatesOpen) return ROWS.approach;
    if (level0Available('route.service_gap', minute)) return ROWS.serviceWithoutMap;
    return ROWS.noContactLeft;
  }
  if (!run.completion.medkitsReturned) {
    if (run.surveillance.level === 'clear') return ROWS.bringCase;
    // Point at the cover only once the player has found it.
    return run.mapKnowledge.discoveredLocationIds.includes('hide.service_recess')
      ? ROWS.loseAttention : { ...ROWS.loseAttention, targets: [] };
  }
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
  { minute: EVENING.gatesOpen, en: 'deliveries', ukGenitive: 'доставок' },
  { minute: EVENING.curfew, en: 'curfew', ukGenitive: 'комендантської' },
  { minute: EVENING.lastTrain, en: 'the last train', ukGenitive: 'останнього потяга' },
  { minute: EVENING.ledgerCloses, en: 'reconciliation', ukGenitive: 'звірки' },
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
