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
    announcement: {
      en: 'District notice: evening services are ending. Curfew begins at 22:00.',
      uk: 'Повідомлення по району: вечірні служби завершують роботу. Комендантська година починається о 22:00.',
    },
    subtitle: {
      en: 'PA announcement: evening wind-down',
      uk: 'Оголошення гучномовця: згортання вечора',
    },
  },
  'clock.2130': {
    id: 'clock.2130',
    boundaryMinute: LEVEL0_STREET_WIND_DOWN_SECOND_MINUTE,
    cueId: 'cue.street.wind_down_second',
    announcement: {
      en: 'Reminder: stalls along Market Ring are closing. Clear the lanes before curfew.',
      uk: 'Нагадування: ятки вздовж Ринкового кільця зачиняються. Звільніть проїзди до комендантської години.',
    },
    subtitle: {
      en: 'PA announcement: market closing',
      uk: 'Оголошення гучномовця: ринок зачиняється',
    },
  },
  'clock.2200': {
    id: 'clock.2200',
    boundaryMinute: LEVEL0_CURFEW_MINUTE,
    cueId: 'cue.street.curfew_lockdown',
    announcement: {
      en: 'Curfew is in effect. Hidzu Corporation monitoring is active. Remain indoors until 06:00.',
      uk: 'Комендантська година діє. Моніторинг корпорації Хідзу активний. Залишайтеся в приміщеннях до 06:00.',
    },
    subtitle: {
      en: 'PA announcement: curfew in effect',
      uk: 'Оголошення гучномовця: комендантська година діє',
    },
  },
  'clock.2330': {
    id: 'clock.2330',
    boundaryMinute: LEVEL0_STREET_LAST_TRAIN_MINUTE,
    cueId: 'cue.street.last_train',
    announcement: {
      en: 'Final service: the last train is leaving Transit Road. Transit access closes at midnight.',
      uk: 'Останній рейс: останній потяг відходить із Транзитної дороги. Транзитний доступ закривається опівночі.',
    },
    subtitle: {
      en: 'Last-train chime and final call',
      uk: 'Сигнал останнього потяга й фінальне оголошення',
    },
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
  { id: 'evening', startMinute: 18 * 60 + 30, endMinute: 21 * 60, label: { en: 'Evening', uk: 'Вечір' } },
  { id: 'deliveries', startMinute: 21 * 60, endMinute: 22 * 60, label: { en: 'Deliveries', uk: 'Доставки' } },
  { id: 'curfew', startMinute: 22 * 60, endMinute: 23 * 60 + 30, label: { en: 'Curfew', uk: 'Комендантська' } },
  { id: 'last-train', startMinute: 23 * 60 + 30, endMinute: 24 * 60, label: { en: 'Last train', uk: 'Потяг' } },
];

// The courier keeps this name until C0 renames him (F0 §5).
export const LEVEL0_COURIER_NAME = { en: 'Brant', uk: 'Брант', ukGenitive: 'Бранта' } as const;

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
  japanese: string;
  chips: ReadonlyArray<{ text: Level0StageCopy; tone: Level0StageChipTone; when: Level0EveningCondition }>;
}

export const LEVEL0_STAGE_MOMENTS: ReadonlyArray<Level0StageMoment> = [
  {
    id: 'stage.2100',
    minute: 21 * 60,
    name: { en: 'Delivery window', uk: 'Вікно доставок' },
    japanese: '配送受付を開始しました',
    chips: [
      { text: { en: 'Gate accepts deliveries until 22:00', uk: 'Пост приймає доставки до 22:00' }, tone: 'blue', when: 'always' },
      { text: { en: "Needs {courier}'s protocol", uk: 'Потрібен протокол {courierGen}' }, tone: 'plain', when: 'courier-not-passed' },
      { text: { en: '{courier} leaves at 21:30', uk: '{courier} піде о 21:30' }, tone: 'plain', when: 'courier-not-passed' },
    ],
  },
  {
    id: 'stage.2200',
    minute: 22 * 60,
    name: { en: 'Curfew', uk: 'Комендантська година' },
    japanese: '夜間外出制限のお知らせ',
    chips: [
      { text: { en: 'Café closes', uk: 'Кафе зачиняється' }, tone: 'plain', when: 'always' },
      { text: { en: 'Public gate closed', uk: 'Публічний пост зачинено' }, tone: 'plain', when: 'always' },
      { text: { en: 'Service door opens', uk: 'Службові двері відкрито' }, tone: 'blue', when: 'naila-passed' },
      { text: { en: 'Service door opens · needs Naila', uk: 'Службові двері відкрито · потрібна Найла' }, tone: 'plain', when: 'naila-not-passed' },
      { text: { en: 'Needle drone on patrol', uk: 'Дрон Needle патрулює' }, tone: 'red', when: 'always' },
      { text: { en: 'Outside now: +5 Paranoia', uk: 'Ви надворі: +5 до параної' }, tone: 'blue', when: 'outside-safehouse' },
    ],
  },
  {
    id: 'stage.2330',
    minute: 23 * 60 + 30,
    name: { en: 'Last train', uk: 'Останній потяг' },
    japanese: '終電が発車します',
    chips: [
      { text: { en: 'Stop queue gone', uk: 'Черги на зупинці немає' }, tone: 'plain', when: 'always' },
      { text: { en: 'Nowhere to blend', uk: 'Ніде розчинитися' }, tone: 'plain', when: 'always' },
      { text: { en: 'Route closes at 24:00', uk: 'Маршрут закриється о 24:00' }, tone: 'red', when: 'always' },
    ],
  },
];

export interface Level0PaAnnouncement {
  minute: number;
  en: string;
  uk: string;
  ja: string;
}

export const LEVEL0_PA_SCHEDULE: ReadonlyArray<Level0PaAnnouncement> = [
  { minute: 20 * 60 + 30, en: 'Public delivery processing opens at 21:00.', uk: 'Публічний прийом доставок відкриється о 21:00.', ja: '公共配送の受付は21時からです。' },
  { minute: 20 * 60 + 50, en: 'Public delivery processing opens in 10 minutes.', uk: 'Публічний прийом доставок відкриється за 10 хвилин.', ja: '配送受付の開始まであと10分です。' },
  { minute: 21 * 60, en: 'Public delivery processing is open until 22:00.', uk: 'Публічний прийом доставок відкрито до 22:00.', ja: '公共配送の受付を開始しました。受付は22時までです。' },
  { minute: 21 * 60 + 30, en: 'Public delivery processing closes in 30 minutes.', uk: 'Публічний прийом доставок закриється за 30 хвилин.', ja: '配送受付の終了まであと30分です。' },
  { minute: 21 * 60 + 50, en: 'Curfew begins in 10 minutes. Please complete your journey. Thank you for being verifiable.', uk: 'Комендантська година почнеться за 10 хвилин. Будь ласка, завершіть поїздку. Дякуємо, що ви доступні для перевірки.', ja: '夜間外出制限まであと10分です。移動を完了してください。' },
  { minute: 22 * 60, en: 'Curfew is now in effect.', uk: 'Комендантська година діє.', ja: '夜間外出制限が始まりました。' },
  { minute: 23 * 60, en: 'The final service departs in 30 minutes.', uk: 'Останній потяг відправляється за 30 хвилин.', ja: '終電の発車まであと30分です。' },
  { minute: 23 * 60 + 20, en: 'The final service departs in 10 minutes.', uk: 'Останній потяг відправляється за 10 хвилин.', ja: '終電の発車まであと10分です。' },
  { minute: 23 * 60 + 30, en: 'The final service is departing. Route reconciliation at midnight.', uk: 'Останній потяг відправляється. Звірка маршрутів опівночі.', ja: '終電が発車します。ルート照合は午前0時です。' },
  { minute: 23 * 60 + 50, en: 'Route reconciliation in 10 minutes.', uk: 'Звірка маршрутів за 10 хвилин.', ja: 'ルート照合まであと10分です。' },
];

export interface Level0GeorgeStageLine {
  minute: number;
  when: Level0EveningCondition;
  text: Level0StageCopy;
}

export const LEVEL0_GEORGE_STAGE_LINES: ReadonlyArray<Level0GeorgeStageLine> = [
  { minute: 20 * 60 + 30, when: 'courier-not-passed', text: { en: 'Half an hour until deliveries open. {courier} is the one who knows how they work.', uk: 'Пів години до відкриття доставок. Як вони влаштовані, знає {courier}.' } },
  { minute: 20 * 60 + 50, when: 'always', text: { en: 'Ten minutes until the gate takes deliveries.', uk: 'Десять хвилин — і пост почне приймати доставки.' } },
  { minute: 21 * 60, when: 'courier-not-passed', text: { en: "The gate takes deliveries until ten. Without {courier}'s protocol, it takes nothing from us.", uk: 'Пост приймає доставки до десятої. Без протоколу {courierGen} нас він не прийме.' } },
  { minute: 21 * 60 + 30, when: 'courier-not-passed', text: { en: '{courier} just took his last delivery out. If we needed him, that was him leaving.', uk: '{courier} щойно вивіз останню доставку. Якщо він був нам потрібен — це він пішов.' } },
  { minute: 21 * 60 + 50, when: 'no-contact-passed', text: { en: 'Neither {courier} nor Naila. Without one of them, there is no way in tonight.', uk: 'Ні {courierGen}, ні Найли. Без когось із них сьогодні всередину не потрапимо.' } },
  { minute: 21 * 60 + 50, when: 'some-contact-passed', text: { en: 'Ten minutes to curfew. The café is stacking chairs.', uk: 'Десять хвилин до комендантської. Кафе вже складає стільці.' } },
  { minute: 22 * 60, when: 'outside-safehouse', text: { en: "We're outside after curfew. That's +5, and the drone is up.", uk: 'Ми надворі після комендантської. Це +5, і дрон уже в небі.' } },
  { minute: 23 * 60, when: 'always', text: { en: 'Thirty minutes to the last train.', uk: 'Тридцять хвилин до останнього потяга.' } },
  { minute: 23 * 60 + 20, when: 'always', text: { en: 'Ten minutes to the last train. After that the stop is a bench with cameras.', uk: 'Десять хвилин до останнього потяга. Потім зупинка — це лавка з камерами.' } },
  { minute: 23 * 60 + 50, when: 'always', text: { en: 'Ten minutes. The route closes at midnight, with or without us.', uk: 'Десять хвилин. Маршрут закриється опівночі — з нами чи без нас.' } },
];

// Replaces the 22:00 line when curfew began inside an action (F0 §5).
export const LEVEL0_GEORGE_CURFEW_WHILE_BUSY: Level0StageCopy = {
  en: 'Curfew started at 22:00 while we were busy.',
  uk: 'Комендантська почалася о 22:00, поки ми були зайняті.',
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
    japanese: string;
    chips: Array<{ text: Level0StageCopy; tone: Level0StageChipTone }>;
  }>;
  pa: Level0PaAnnouncement | null;
  george: { minute: number; text: Level0StageCopy } | null;
}

const crossed = (previousMinute: number, minute: number, at: number): boolean =>
  previousMinute < at && at <= minute;

const CURFEW_BUSY_THRESHOLD = 22 * 60 + 2;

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
      japanese: moment.japanese,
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
