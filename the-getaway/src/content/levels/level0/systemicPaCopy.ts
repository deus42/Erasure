/*
 * Slice C, Wave C3: one-shot HIDZU street PA lines for systemic quarter reactions.
 * Each plays once, after the event lands. Polite institutional voice (`ви` in UK),
 * no exclamation marks, no kanji. The civic feed (`civicDisplayCopy.ts`) carries
 * the matching written notices.
 */
export type SystemicPaEventId = 'camera_loop' | 'camera_wipe' | 'traced_audit';

export interface SystemicPaLine {
  en: string;
  uk: string;
}

export const SYSTEMIC_PA_COPY: Record<SystemicPaEventId, SystemicPaLine> = {
  camera_loop: {
    en: "Sector 3 optical feeds have resynchronized after a brief playback lapse. Thank you for remaining verifiable while the street ran in reruns.",
    uk: "Оптичні канали сектора 3 знову синхронізовано після короткого збою відтворення. Дякуємо, що залишалися верифікованими, поки вулицю показували в повторі.",
  },
  camera_wipe: {
    en: "Gate archive retention has completed a routine integrity resync. Blank segments have been reconciled and filed under Nothing.",
    uk: "Архів брами завершив планову синхронізацію цілісності. Порожні фрагменти звірено й підшито в теку «Нічого».",
  },
  traced_audit: {
    en: "The Sector 3 delivery gate has moved to manual credential audit after a loading-bay discrepancy. We thank couriers for their patience, which is also being logged.",
    uk: "Брама доставки сектора 3 перейшла на ручний аудит посвідчень через розбіжність у зоні приймання. Дякуємо кур’єрам за терпіння, яке також заноситься до журналу.",
  },
};
