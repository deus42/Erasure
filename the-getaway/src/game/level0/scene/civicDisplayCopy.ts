import { operationTime } from '../episode/hidzuKnowledge';
import type { Level0RunState } from '../runtime/types';

/*
 * Block 1, V3 (GDR-UI-009): civic displays speak the game language only:
 * a header and a status line, no Japanese (Deus, 2026-11-28).
 */
export type CivicStatusId =
  | 'evening_services'
  | 'final_service'
  | 'closed_2200'
  | 'access_accepted'
  | 'manual_review'
  | 'remain_in_lane'
  | 'deliveries_until_2200'
  | 'sector_review'
  | 'follow_verification'
  // V5 §4: the stop board at the evening's end; the scene (E1, Astra) shows them.
  | 'reconciliation_complete'
  | 'cargo_route_verified';

interface CivicStatusCopy {
  en: string;
  uk: string;
}

const status = (en: string, uk: string): CivicStatusCopy => ({ en, uk });

export const CIVIC_STATUS_COPY: Record<CivicStatusId, CivicStatusCopy> = {
  evening_services: status("Evening trains running", "Вечірні потяги курсують"),
  final_service: status("Final departure", "Останнє відправлення"),
  closed_2200: status("Service ends at 22:00", "Обслуговування до 22:00"),
  access_accepted: status("Entry approved", "Вхід дозволено"),
  manual_review: status("Staff review", "Розгляд персоналом"),
  remain_in_lane: status("Please stay in lane", "Просимо залишатися у смузі"),
  deliveries_until_2200: status("Delivery intake until 22:00", "Приймання доставок до 22:00"),
  sector_review: status("Sector under review", "Сектор на розгляді"),
  follow_verification: status("Please follow verification instructions", "Просимо виконувати вказівки з верифікації"),
  reconciliation_complete: status("LEDGER RECONCILED", "ВІДОМІСТЬ ЗВІРЕНО"),
  cargo_route_verified: status("LOT 041 · DISCREPANCY ON FILE", "ПАРТІЯ 041 · РОЗБІЖНІСТЬ ЗАФІКСОВАНО"),
};

/** The three displays in scene order: transit, delivery verification, HIDZU logistics. */
export const CIVIC_DISPLAY_COUNT = 3;

const FINAL_SERVICE_MINUTE = 23 * 60 + 30;

export interface CityBureaucraticNotice {
  id: string;
  shortStatus: string;
  feedLine: string;
}

export function deriveCityBureaucraticNotices(run: Level0RunState, uk: boolean): CityBureaucraticNotice[] {
  const op = run.hidzuEpisode?.operation;
  const notices: CityBureaucraticNotice[] = [];
  if (run.completion.transitValidated || op?.events.some(event => event.id === 'cache.witnessed')) {
    notices.push({
      id: 'lot.discrepancy',
      shortStatus: uk ? 'Партія 041 · розбіжність' : 'Lot 041 discrepancy',
      feedLine: uk ? "Склад 04 · Зафіксовано розбіжність щодо партії 041. Як запобіжний захід завтрашні видачі потребуватимуть двох підписів."
        : "Warehouse 04 · Lot 041 discrepancy on file. As a precaution, tomorrow’s releases will require two signatures.",
    });
  }
  if (op?.borrowedNameState === 'traced_to_ban') {
    notices.push({
      id: 'shift.reassignment',
      shortStatus: uk ? 'Ручний аудит брами · зміну передано' : 'Manual gate audit · shift reassigned',
      feedLine: uk ? "Диспетчерська HIDZU · Брама доставки сектора 3 перейшла на ручний аудит посвідчень через розбіжність у зоні приймання. Одну кур’єрську зміну перепризначено на час аудиту. Дякуємо кур’єрові за гнучкість."
        : "HIDZU Dispatch · The Sector 3 delivery gate is on manual credential audit after a loading-bay discrepancy. One courier shift has been reassigned for the duration. We thank the courier for his flexibility.",
    });
  }
  if (op && (op.cameraHistory !== 'unused' || op.borrowedNameState === 'wiped_clean')) {
    // Select the latest recorded terminal action when both a wipe and a normal loop occurred.
    let lastLoop = -1;
    let lastWipe = -1;
    for (let i = 0; i < op.events.length; i++) {
      if (op.events[i].id === 'camera.loop') lastLoop = i;
      else if (op.events[i].id === 'camera.wiped') lastWipe = i;
    }
    const archiveWiped = op.borrowedNameState === 'wiped_clean' && lastWipe >= lastLoop;
    notices.push({
      id: 'optical.resync',
      shortStatus: archiveWiped
        ? (uk ? 'Архів брами звірено' : 'Gate archive reconciled')
        : (uk ? 'Камери пересинхронізовано' : 'Optical feed resynced'),
      feedLine: archiveWiped
        ? (uk ? "Логістика, сектор 3 · Архів брами завершив планову синхронізацію цілісності. Порожні фрагменти звірено й підшито до справи. Розбіжностей не виявлено."
          : "Sector 3 Logistics · Gate archive retention has completed a routine integrity resync. Blank segments have been reconciled and filed. No discrepancies found.")
        : (uk ? "Логістика, сектор 3 · Оптичні канали знову синхронізовано після короткого збою відтворення. Перепрошуємо за хвилини, які вулиця провела в повторі."
          : "Sector 3 Logistics · Optical feeds back in sync after a brief playback lapse. We apologize for the minutes the street spent in reruns."),
    });
  }
  if (run.facts.known['fact.lira.stakes'] || run.facts.known['fact.lira.medkits_seized']) {
    notices.push({
      id: 'clinic.suspended',
      shortStatus: uk ? 'Клініку 04 призупинено' : 'Clinic 04 suspended',
      feedLine: uk ? "Клініка 04 · Статус отримувача призупинено за підсумками перевірки відповідності. Пацієнтів запрошуємо подати заяву повторно."
        : "Clinic 04 · Recipient status suspended after compliance review. Patients are welcome to reapply.",
    });
  }
  if (notices.length < 4) notices.push({
    id: 'curfew',
    shortStatus: uk ? 'Комендантська о 22:00' : 'Curfew at 22:00',
    feedLine: uk ? "Сектор 3 · Вечірні перепустки опрацьовуються у звичайному режимі. Комендантська о 22:00. Верифікованого вам вечора."
        : "Sector 3 · Evening passes are processing as usual. Curfew starts at 22:00. Have a verified evening.",
  });
  return notices;
}

const verificationStatus = (run: Level0RunState): CivicStatusId => {
  const verification = run.hidzuEpisode?.operation?.network.verificationState;
  if (run.worldClock.curfewActive) return 'closed_2200';
  if (verification === 'accepted') return 'access_accepted';
  if (verification === 'manual_review' || verification === 'incomplete') return 'manual_review';
  if (verification === 'processing') return 'remain_in_lane';
  return 'deliveries_until_2200';
};

/** Header and game-language status for one display. */
export const civicDisplayLines = (index: number, run: Level0RunState, uk: boolean): string[] => {
  const header = index === 0
    ? `${uk ? 'ТРАНЗИТ' : 'TRANSIT'} · ${operationTime(run.worldClock.currentMinute)}`
    : index === 1
      ? (uk ? 'ПЕРЕВІРКА' : 'VERIFICATION')
      : (uk ? 'HIDZU · ЛОГІСТИКА' : 'HIDZU · LOGISTICS');
  if (index === 2) return [header, deriveCityBureaucraticNotices(run, uk)[0].shortStatus];
  const transitStatus = run.worldClock.currentMinute >= FINAL_SERVICE_MINUTE ? 'final_service' : 'evening_services';
  const copy = CIVIC_STATUS_COPY[index === 0 ? transitStatus : verificationStatus(run)];
  return [header, uk ? copy.uk : copy.en];
};
