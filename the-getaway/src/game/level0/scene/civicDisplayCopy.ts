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
  evening_services: status('Evening services', 'Вечірні рейси'),
  final_service: status('Final service', 'Останній рейс'),
  closed_2200: status('Closed at 22:00', 'Зачинено о 22:00'),
  access_accepted: status('Access accepted', 'Доступ прийнято'),
  manual_review: status('Manual review', 'Ручна перевірка'),
  remain_in_lane: status('Remain in lane', 'Залишайтеся у смузі'),
  deliveries_until_2200: status('Deliveries until 22:00', 'Доставки до 22:00'),
  sector_review: status('Sector review active', 'Діє перевірка сектора'),
  follow_verification: status('Follow verification', 'Дотримуйтеся процедури'),
  reconciliation_complete: status('RECONCILIATION COMPLETE', 'ЗВІРКУ ЗАВЕРШЕНО'),
  // Shown once the lot 041 discrepancy is logged (the id is kept for the scene).
  cargo_route_verified: status('LOT 041 · DISCREPANCY LOGGED', 'ПАРТІЯ 041 · РОЗБІЖНІСТЬ ЗАФІКСОВАНО'),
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
      feedLine: uk ? 'Склад 04 · Розбіжність за партією 041 зафіксовано. Видача — за двома підписами.'
        : 'Warehouse 04 · Lot 041 discrepancy logged. Dual-signature release in effect tomorrow.',
    });
  }
  if (op?.borrowedNameState === 'traced_to_ban') {
    notices.push({
      id: 'shift.reassignment',
      shortStatus: uk ? 'Зміну передано іншому' : 'Shift reassignment queued',
      feedLine: uk ? 'Диспетчерська HIDZU · Зміну кур’єра передано іншому до перевірки вантажного двору.'
        : 'HIDZU Dispatch · One courier shift reassigned pending loading-bay review. No action needed.',
    });
  }
  if (op && (op.cameraHistory !== 'unused' || op.borrowedNameState === 'wiped_clean')) {
    notices.push({
      id: 'optical.resync',
      shortStatus: uk ? 'Камери пересинхронізовано' : 'Optical feed resynced',
      feedLine: uk ? 'Логістика Сектора 3 · Відеопотік пересинхронізовано. Пост переведено на ручний аудит.'
        : 'Sector 3 Logistics · Optical feed resynchronized. Manual gate audit enabled. Thank you.',
    });
  }
  if (run.facts.known['fact.lira.stakes'] || run.facts.known['fact.lira.medkits_seized']) {
    notices.push({
      id: 'clinic.suspended',
      shortStatus: uk ? 'Клініку 04 призупинено' : 'Clinic 04 suspended',
      feedLine: uk ? 'Клініка 04 · Статус одержувача призупинено за перевіркою. Пацієнти можуть звернутися повторно.'
        : 'Clinic 04 · Recipient status suspended per compliance review. Patients may reapply.',
    });
  }
  if (notices.length < 4) notices.push({
    id: 'curfew',
    shortStatus: uk ? 'Комендантська о 22:00' : 'Curfew at 22:00',
    feedLine: uk ? 'Сектор 3 · Вечірні перепустки обробляються штатно. Комендантська о 22:00.'
      : 'Sector 3 · Evening pass processing normal. Curfew at 22:00. Have a verified evening.',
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
