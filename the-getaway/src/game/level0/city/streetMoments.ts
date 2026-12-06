import { EVENING } from '../episode/eveningTimetable';
import {
  LEVEL0_CURFEW_MINUTE,
  LEVEL0_STREET_LAST_TRAIN_MINUTE,
  LEVEL0_STREET_MOMENTS,
  LEVEL0_STREET_WIND_DOWN_FIRST_MINUTE,
  LEVEL0_STREET_WIND_DOWN_SECOND_MINUTE,
} from '../runtime/worldClock';
import type { StreetMomentId } from '../runtime/worldClock';
import type { Level0CityCopy } from './routeNames';

export type StreetStage =
  | 'evening'
  | 'wind-down-first'
  | 'wind-down-second'
  | 'curfew'
  | 'last-train';

export type ShutterState = 'open' | 'closing' | 'closed';
export type CrowdState = 'evening' | 'thinning' | 'sparse' | 'cleared';

export interface StreetMomentContent {
  id: StreetMomentId;
  boundaryMinute: number;
  cueId: string;
  announcement: Level0CityCopy;
  subtitle: Level0CityCopy;
}

// PA copy is restrained and single-purpose per moment. Ukrainian lines use the
// grammatically declined forms of the GDR-SET-007 route names.
export const LEVEL0_STREET_MOMENT_CONTENT: Record<StreetMomentId, StreetMomentContent> = {
  'clock.2100': {
    id: 'clock.2100',
    boundaryMinute: LEVEL0_STREET_WIND_DOWN_FIRST_MINUTE,
    cueId: 'cue.street.wind_down_first',
    announcement: { en: "Evening services are winding down. Please be indoors by 22:00. Your home is expecting you.", uk: "Вечірнє обслуговування добігає кінця. Просимо до 22:00 бути в приміщенні. Ваш дім на вас чекає." },
    subtitle: { en: "PA · Evening services winding down", uk: "Гучномовець · Вечірнє обслуговування завершується" },
  },
  'clock.2130': {
    id: 'clock.2130',
    boundaryMinute: LEVEL0_STREET_WIND_DOWN_SECOND_MINUTE,
    cueId: 'cue.street.wind_down_second',
    announcement: { en: "Market Ring stalls are closing. Please take your evening with you and leave the lanes clear for curfew.", uk: "Ятки Ринкового кільця зачиняються. Просимо забрати свій вечір із собою і залишити ряди вільними для комендантської години." },
    subtitle: { en: "PA · Market Ring closing", uk: "Гучномовець · Ринкове кільце зачиняється" },
  },
  'clock.2200': {
    id: 'clock.2200',
    boundaryMinute: LEVEL0_CURFEW_MINUTE,
    cueId: 'cue.street.curfew_lockdown',
    announcement: { en: "Curfew has begun. HIDZU is watching the district so you don’t have to. Please remain indoors until 06:00.", uk: "Комендантська година почалася. HIDZU пильнує район, щоб вам не довелося. Просимо залишатися в приміщенні до 06:00." },
    subtitle: { en: "PA · Curfew in force", uk: "Гучномовець · Діє комендантська година" },
  },
  'clock.2330': {
    id: 'clock.2330',
    boundaryMinute: LEVEL0_STREET_LAST_TRAIN_MINUTE,
    cueId: 'cue.street.last_train',
    announcement: { en: "The last train is leaving Transit Road. We hope you are on it. The warehouse ledger stays open until midnight.", uk: "Останній потяг відправляється з Транзитної дороги. Сподіваємося, ви в ньому. Складська відомість відкрита до півночі." },
    subtitle: { en: "Last-train chime · Final call", uk: "Сигнал останнього потяга · Посадка закінчується" },
  },
};

export const streetStageAt = (minute: number): StreetStage => {
  if (minute >= LEVEL0_STREET_LAST_TRAIN_MINUTE) return 'last-train';
  if (minute >= LEVEL0_CURFEW_MINUTE) return 'curfew';
  if (minute >= LEVEL0_STREET_WIND_DOWN_SECOND_MINUTE) return 'wind-down-second';
  if (minute >= LEVEL0_STREET_WIND_DOWN_FIRST_MINUTE) return 'wind-down-first';
  return 'evening';
};

export const shutterStateAt = (minute: number): ShutterState => {
  if (minute >= LEVEL0_CURFEW_MINUTE) return 'closed';
  if (minute >= LEVEL0_STREET_WIND_DOWN_FIRST_MINUTE) return 'closing';
  return 'open';
};

export const crowdStateAt = (minute: number): CrowdState => {
  if (minute >= LEVEL0_CURFEW_MINUTE) return 'cleared';
  if (minute >= LEVEL0_STREET_WIND_DOWN_SECOND_MINUTE) return 'sparse';
  if (minute >= LEVEL0_STREET_WIND_DOWN_FIRST_MINUTE) return 'thinning';
  return 'evening';
};

export const lastTrainCadenceActiveAt = (minute: number): boolean =>
  minute >= LEVEL0_STREET_LAST_TRAIN_MINUTE;

// Distinct street-stage modulation of the phase atmosphere (OPEN-ART-004
// provisional trial values): each boundary produces one measurable lighting
// step without swapping geometry or the aligned phase plates.
export const STREET_STAGE_ATMOSPHERE_MULTIPLIER: Record<StreetStage, number> = {
  evening: 1,
  'wind-down-first': 1.18,
  'wind-down-second': 1.35,
  curfew: 1,
  'last-train': 1.12,
};

// Commerce doors whose shutters visibly close across the wind-down. Positions
// are the authored GET-204 door props; presentation-only overlays.
export const LEVEL0_SHUTTER_DOORS: ReadonlyArray<{
  id: string;
  position: { x: number; y: number };
}> = [
  { id: 'shutter.market-door', position: { x: 23.2, y: 20.03 } },
  { id: 'shutter.kiosk-door', position: { x: 10.5, y: 20.03 } },
  { id: 'shutter.threshold-door', position: { x: 36.0, y: 20.03 } },
];

export const shutterOverlayAlphaAt = (minute: number): number => {
  const state = shutterStateAt(minute);
  if (state === 'closed') return 0.92;
  if (state === 'closing') return 0.55;
  return 0;
};

export const getStreetMomentContent = (id: StreetMomentId): StreetMomentContent =>
  LEVEL0_STREET_MOMENT_CONTENT[id];

export const orderedStreetMomentContent = (): StreetMomentContent[] =>
  LEVEL0_STREET_MOMENTS.map((moment) => LEVEL0_STREET_MOMENT_CONTENT[moment.id]);

// ---------------------------------------------------------------------------
// Block 1 evening stages (F0 §4–§6, GDR-TIME-006). The interface notices stage
// boundaries by comparing minutes, not clock events: operation actions jump the
// clock without reporting events. Clock events, saves and processedBoundaryIds
// are unchanged.

export type Level0EveningStageId = 'evening' | 'deliveries' | 'curfew' | 'last-train';
export type Level0StageMomentId = 'stage.2100' | 'stage.2200' | 'stage.2330';

export interface Level0StageCopy {
  en: string;
  uk: string;
}

export interface Level0EveningStage {
  id: Level0EveningStageId;
  startMinute: number;
  endMinute: number;
  label: Level0StageCopy;
}

export const LEVEL0_EVENING_STAGES: ReadonlyArray<Level0EveningStage> = [
  { id: 'evening', startMinute: EVENING.start, endMinute: EVENING.gatesOpen, label: { en: "Evening service", uk: "Вечірнє обслуговування" } },
  { id: 'deliveries', startMinute: EVENING.gatesOpen, endMinute: EVENING.curfew, label: { en: "Delivery hours", uk: "Години доставки" } },
  { id: 'curfew', startMinute: EVENING.curfew, endMinute: EVENING.lastTrain, label: { en: "Curfew hours", uk: "Комендантська година" } },
  { id: 'last-train', startMinute: EVENING.lastTrain, endMinute: EVENING.ledgerCloses, label: { en: "Final departure", uk: "Останнє відправлення" } },
];

// The courier keeps this name until C0 renames him (F0 §5).
export const LEVEL0_COURIER_NAME = { en: 'Ban', uk: 'Бан', ukGenitive: 'Бана' } as const;

export const resolveLevel0StageCopy = (copy: Level0StageCopy, ukrainian: boolean): string =>
  ukrainian
    ? copy.uk
      .split('{courierGen}').join(LEVEL0_COURIER_NAME.ukGenitive)
      .split('{courier}').join(LEVEL0_COURIER_NAME.uk)
    : copy.en.split('{courier}').join(LEVEL0_COURIER_NAME.en);

export interface Level0EveningContext {
  courierPassed: boolean;
  nailaPassed: boolean;
  insideSafehouse: boolean;
}

export type Level0EveningCondition =
  | 'always'
  | 'courier-not-passed'
  | 'naila-passed'
  | 'naila-not-passed'
  | 'outside-safehouse'
  | 'no-contact-passed'
  | 'some-contact-passed';

const conditionHolds = (condition: Level0EveningCondition, context: Level0EveningContext): boolean => {
  switch (condition) {
    case 'always': return true;
    case 'courier-not-passed': return !context.courierPassed;
    case 'naila-passed': return context.nailaPassed;
    case 'naila-not-passed': return !context.nailaPassed;
    case 'outside-safehouse': return !context.insideSafehouse;
    case 'no-contact-passed': return !context.courierPassed && !context.nailaPassed;
    case 'some-contact-passed': return context.courierPassed || context.nailaPassed;
  }
};

export type Level0StageChipTone = 'plain' | 'blue' | 'red';

export interface Level0StageMoment {
  id: Level0StageMomentId;
  minute: number;
  name: Level0StageCopy;
  chips: ReadonlyArray<{ text: Level0StageCopy; tone: Level0StageChipTone; when: Level0EveningCondition }>;
}

export const LEVEL0_STAGE_MOMENTS: ReadonlyArray<Level0StageMoment> = [
  {
    id: 'stage.2100',
    minute: EVENING.gatesOpen,
    name: { en: "Delivery gate open", uk: "Браму доставки відчинено" },
    chips: [
      { text: { en: "Service gap open · Camera terminal live", uk: "Службовий прохід відкрито · Термінал камер увімкнено" }, tone: 'blue', when: 'always' },
      { text: { en: "Deliveries accepted until 22:00", uk: "Доставки приймають до 22:00" }, tone: 'blue', when: 'always' },
      { text: { en: "{courier}'s delivery protocol required", uk: "Потрібен протокол доставки {courierGen}" }, tone: 'plain', when: 'courier-not-passed' },
      { text: { en: "{courier} off shift at 21:30", uk: "{courier} закінчує зміну о 21:30" }, tone: 'plain', when: 'courier-not-passed' },
    ],
  },
  {
    id: 'stage.2200',
    minute: EVENING.curfew,
    name: { en: "Curfew in force", uk: "Діє комендантська година" },
    chips: [
      { text: { en: "Transit queue dispersed", uk: "Черга на зупинці розійшлася" }, tone: 'plain', when: 'always' },
      { text: { en: "Public delivery gate shut", uk: "Загальну браму доставки зачинено" }, tone: 'plain', when: 'always' },
      { text: { en: "Needle airborne", uk: "Needle у повітрі" }, tone: 'red', when: 'always' },
      { text: { en: "+10 Paranoia outdoors", uk: "+10 Параної надворі" }, tone: 'blue', when: 'outside-safehouse' },
    ],
  },
  {
    id: 'stage.2330',
    minute: EVENING.lastTrain,
    name: { en: "Last train departing", uk: "Останній потяг відправляється" },
    chips: [
      { text: { en: "Warehouse ledger closes at 24:00", uk: "Складська відомість закривається о 24:00" }, tone: 'red', when: 'always' },
    ],
  },
];

export interface Level0PaAnnouncement {
  minute: number;
  en: string;
  uk: string;
}

// Pre-warnings only. At 21:00, 22:00 and 23:30 the stage banner speaks for the
// street (and rings the chime), so no PA line repeats it on top.
export const LEVEL0_PA_SCHEDULE: ReadonlyArray<Level0PaAnnouncement> = [
  { minute: 20 * 60 + 50, en: "The public delivery gate opens at 21:00. Please have your papers ready and kindly resemble them.", uk: "Загальна брама доставки відчиняється о 21:00. Приготуйте, будь ласка, документи. Люб’язно просимо бути на них схожими." },
  { minute: EVENING.banLeaves, en: "The public delivery gate closes at 22:00. Please allow enough time to be reviewed.", uk: "Загальна брама доставки зачиняється о 22:00. Просимо залишити достатньо часу, щоб вас устигли розглянути." },
  { minute: EVENING.gatesOpen + 50, en: "Curfew begins at 22:00. Please complete your journey. Thank you for being verifiable.", uk: "Комендантська година починається о 22:00. Просимо завершити свій маршрут. Дякуємо, що піддаєтеся верифікації." },
  { minute: 23 * 60, en: "The last train leaves Transit Road at 23:30. Please have your pass ready. The train regrets it cannot wait.", uk: "Останній потяг відправляється з Транзитної дороги о 23:30. Приготуйте, будь ласка, перепустку. Потяг шкодує, що не може чекати." },
  { minute: 23 * 60 + 20, en: "Ten minutes to the final departure from Transit Road. Please do not run. The platform is wet.", uk: "До останнього відправлення з Транзитної дороги десять хвилин. Просимо не бігти. Платформа мокра." },
  { minute: 23 * 60 + 50, en: "The warehouse ledger closes at 24:00. Please submit any corrections now. After midnight, the ledger will be correct.", uk: "Складська відомість закривається о 24:00. Просимо подати виправлення зараз. Після півночі відомість буде правильною." },
];

export interface Level0GeorgeStageLine {
  minute: number;
  when: Level0EveningCondition;
  text: Level0StageCopy;
}

export const LEVEL0_GEORGE_STAGE_LINES: ReadonlyArray<Level0GeorgeStageLine> = [
  { minute: 20 * 60 + 50, when: 'always', text: { en: "The delivery gate opens at 21:00. The forms will be dry on their side of the glass.", uk: "Брама доставки відчиняється о 21:00. По їхній бік скла бланки будуть сухі." } },
  { minute: EVENING.gatesOpen, when: 'courier-not-passed', text: { en: "The gate takes deliveries until 22:00. It won’t take us without {courier}'s delivery protocol.", uk: "Брама бере доставки до 22:00. Нас без протоколу {courierGen} не візьме." } },
  { minute: EVENING.banLeaves, when: 'courier-not-passed', text: { en: "{courier} just left with his last delivery. His side of the awning is empty.", uk: "{courier} щойно пішов з останньою доставкою. З його боку під навісом порожньо." } },
  { minute: EVENING.gatesOpen + 50, when: 'no-contact-passed', text: { en: "We have ten minutes of street left. Without {courier} or Naila, I don’t know a way in tonight.", uk: "Вулиці нам лишилося на десять хвилин. Без {courierGen} чи Найли я не знаю, як сьогодні потрапити всередину." } },
  { minute: EVENING.gatesOpen + 50, when: 'some-contact-passed', text: { en: "Curfew in ten. Needle goes up at 22:00. I’ve never seen it run late.", uk: "До комендантської десять хвилин. Needle злітає о 22:00. Я ще не бачив, щоб він спізнився." } },
  { minute: EVENING.curfew, when: 'outside-safehouse', text: { en: "Needle’s up. We’re still in the street. Let’s get under something solid.", uk: "Needle у повітрі. А ми досі на вулиці. Ходімо під щось міцне." } },
  { minute: 23 * 60, when: 'always', text: { en: "Half an hour to the last train from Transit Road. Nobody’s waiting for it that I can see.", uk: "До останнього потяга з Транзитної дороги пів години. Наскільки мені видно, його ніхто не чекає." } },
  { minute: 23 * 60 + 20, when: 'always', text: { en: "Ten minutes to the last train. After that the stop is a bench with cameras.", uk: "До останнього потяга десять хвилин. Потім зупинка стане лавкою з камерами." } },
  { minute: 23 * 60 + 50, when: 'always', text: { en: "The warehouse has ten minutes left in its day. The ledger shuts at midnight.", uk: "У складу лишилося десять хвилин до кінця дня. Відомість закривають опівночі." } },
];

// Replaces the 22:00 line when curfew began inside an action (F0 §5).
export const LEVEL0_GEORGE_CURFEW_WHILE_BUSY: Level0StageCopy = {
  en: "22:00 went past while we were busy. I should have said. Curfew’s in force.",
  uk: "22:00 минула, поки ми були зайняті. Я мав би сказати. Комендантська вже діє.",
};

// The boundaries that end a stage: 21:00, 22:00, 23:30 and 24:00.
export const LEVEL0_EVENING_BOUNDARY_MINUTES: ReadonlyArray<number> =
  LEVEL0_EVENING_STAGES.map((stage) => stage.endMinute);

// A development clock jump announces its target minute with this event so the
// interface treats it as silent: no moment, PA or George line.
export const LEVEL0_SILENT_CLOCK_JUMP_EVENT = 'level0:silent-clock-jump';

export interface Level0EveningCrossing {
  moments: Array<{
    id: Level0StageMomentId;
    minute: number;
    name: Level0StageCopy;
    chips: Array<{ text: Level0StageCopy; tone: Level0StageChipTone }>;
  }>;
  pa: Level0PaAnnouncement | null;
  george: { minute: number; text: Level0StageCopy } | null;
}

const crossed = (previousMinute: number, minute: number, at: number): boolean =>
  previousMinute < at && at <= minute;

const CURFEW_BUSY_THRESHOLD = EVENING.curfew + 2;

/**
 * Everything the interface owes the player for the clock moving from
 * `previousMinute` to `minute`: every stage moment crossed, in order; at most
 * one PA (the latest crossed, unless an even later boundary was crossed); and
 * at most one George line (the latest crossed minute whose condition holds).
 */
export const crossedSince = (
  previousMinute: number,
  minute: number,
  context: Level0EveningContext
): Level0EveningCrossing => {
  if (!(minute > previousMinute)) return { moments: [], pa: null, george: null };

  const moments = LEVEL0_STAGE_MOMENTS
    .filter((moment) => crossed(previousMinute, minute, moment.minute))
    .map((moment) => ({
      id: moment.id,
      minute: moment.minute,
      name: moment.name,
      chips: moment.chips
        .filter((chip) => conditionHolds(chip.when, context))
        .map((chip) => ({ text: chip.text, tone: chip.tone })),
    }));

  const crossedBoundaries = LEVEL0_EVENING_BOUNDARY_MINUTES
    .filter((boundary) => crossed(previousMinute, minute, boundary));
  const latestBoundary = crossedBoundaries.length > 0
    ? crossedBoundaries[crossedBoundaries.length - 1]
    : null;
  const crossedPa = LEVEL0_PA_SCHEDULE.filter((entry) => crossed(previousMinute, minute, entry.minute));
  const latestPa = crossedPa.length > 0 ? crossedPa[crossedPa.length - 1] : null;
  const pa = latestPa && (latestBoundary === null || latestPa.minute >= latestBoundary)
    ? latestPa
    : null;

  const crossedGeorgeMinutes = LEVEL0_GEORGE_STAGE_LINES
    .filter((line) => crossed(previousMinute, minute, line.minute))
    .map((line) => line.minute);
  const latestGeorgeMinute = crossedGeorgeMinutes.length > 0
    ? crossedGeorgeMinutes[crossedGeorgeMinutes.length - 1]
    : null;
  let george: Level0EveningCrossing['george'] = null;
  if (latestGeorgeMinute !== null) {
    if (
      latestGeorgeMinute === LEVEL0_CURFEW_MINUTE &&
      previousMinute < LEVEL0_CURFEW_MINUTE &&
      minute >= CURFEW_BUSY_THRESHOLD
    ) {
      george = { minute: latestGeorgeMinute, text: LEVEL0_GEORGE_CURFEW_WHILE_BUSY };
    } else {
      const line = LEVEL0_GEORGE_STAGE_LINES.find((candidate) =>
        candidate.minute === latestGeorgeMinute && conditionHolds(candidate.when, context));
      george = line ? { minute: line.minute, text: line.text } : null;
    }
  }

  return { moments, pa, george };
};
