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
    title: { en: "Meet Lira at the crossing", uk: "Зустрінься з Лірою біля переходу" },
    hint: { en: "Lira’s under the crossing lamp. Walk up and press E.", uk: "Ліра під ліхтарем біля переходу. Підійди й натисни E." },
    targets: ['lira'],
  },
  findWayIn: {
    number: 2,
    title: { en: "Talk to {courier} or Naila", uk: "Розпитай {courierGen} або Найлу" },
    hint: { en: "{courier} has the delivery protocol. Naila has the camera map.", uk: "{courier} знає протокол доставки. У Найли є карта камер." },
    targets: ['brant', 'naila'],
  },
  talkToNaila: {
    number: 2,
    title: { en: "Catch Naila before 22:00", uk: "Застань Найлу до 22:00" },
    hint: { en: "Naila has the camera map. Once she leaves, there’s no way in tonight.", uk: "У Найли карта камер. Щойно вона піде, сьогодні всередину вже не потрапити." },
    targets: ['naila'],
  },
  noContactLeft: {
    number: 2,
    title: { en: "Both contacts have left", uk: "Обидва контакти пішли" },
    hint: { en: "There’s no way in tonight. The ledger still closes at midnight.", uk: "Сьогодні всередину не потрапити. Відомість однаково закриється опівночі." },
    targets: [],
  },
  gateCheck: {
    number: 3,
    title: { en: "Clear the delivery gate before 22:00", uk: "Пройди браму доставки до 22:00" },
    hint: { en: "Give the gate officer {courier}'s delivery protocol.", uk: "Відповідай офіцерові на брамі за протоколом доставки {courierGen}." },
    targets: ['gate'],
  },
  enterWarehouse: {
    number: 3,
    title: { en: "Go into HIDZU’s receiving bay", uk: "Зайди в зону приймання HIDZU" },
    hint: { en: "Walk through the open gate and in by the bay door.", uk: "Пройди крізь відчинену браму й зайди в двері приймання." },
    targets: ['warehouse_public'],
  },
  serviceHatch: {
    number: 3,
    title: { en: "Go in through the service hatch", uk: "Зайди через службовий люк" },
    hint: { en: "The hatch is behind the guard booth. Go when the patrol turns away.", uk: "Люк за будкою охорони. Іди, коли патруль відвернеться." },
    targets: ['warehouse_service'],
  },
  takeFromCooler: {
    number: 3,
    title: { en: "Take the insulin from the Lot 041 cooler", uk: "Забери інсулін із холодильника партії 041" },
    hint: { en: "Crouch behind racks (Shift), throw a token (2), or trip the breaker.", uk: "Присядь за стелажами (Shift), кинь жетон (2) або вимкни щиток." },
    targets: ['cache'],
  },
  leaveWarehouse: {
    number: 4,
    title: { en: "Get the box out of the warehouse", uk: "Винеси коробку зі складу" },
    hint: { en: "The EXIT on the left leads to the alley. The bay door leads back to the gate.", uk: "Двері EXIT ліворуч ведуть у провулок. Двері приймання ведуть назад до брами." },
    targets: ['exit_emergency'],
  },
  approach: {
    number: 3,
    title: { en: "Go to the delivery checkpoint", uk: "Іди до пропускного пункту доставки" },
    hint: { en: "Both entrances open at 21:00.", uk: "Обидва входи відкриваються о 21:00." },
    targets: ['gate'],
  },
  serviceWithoutMap: {
    number: 3,
    title: { en: "Get Naila’s map for the service gap", uk: "Здобудь Найлину карту для службового проходу" },
    hint: { en: "The gap is open. Without Naila’s camera map, you’d be crossing it blind.", uk: "Прохід відкритий. Без Найлиної карти камер ти йтимеш ним наосліп." },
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
    title: { en: "Shake security before you go to Lira", uk: "Скинь охорону з хвоста, перш ніж іти до Ліри" },
    hint: { en: "Hold in cover (Shift). Lira will take the box once security stops looking.", uk: "Пересидь в укритті (Shift). Ліра чекає, поки охорона піде." },
    targets: ['hide.service_recess'],
  },
  bringCase: {
    number: 4,
    title: { en: "Take the insulin to Lira", uk: "Віднеси інсулін Лірі" },
    hint: { en: "Look for Lira under the lamp at the crossing.", uk: "Шукай Ліру під ліхтарем біля переходу." },
    targets: ['lira'],
  },
  validateRoute: {
    number: 5,
    title: { en: "Reconcile Lot 041 at the safehouse by midnight", uk: "Звір партію 041 у сховку до півночі" },
    hint: { en: "Match Lira’s clinic receipt to the warehouse extract.", uk: "Звір квитанцію Ліриної клініки зі складською випискою." },
    targets: ['safehouse'],
  },
  // After the discrepancy is logged the success ending takes over.
  complete: {
    number: 5,
    title: { en: "Lot 041 exposed · discrepancy on file", uk: "Партію 041 викрито · розбіжність зафіксовано" },
    hint: { en: "", uk: "" },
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
