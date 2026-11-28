import { operationAdvisories, operationTime } from '../episode/hidzuKnowledge';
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

const statusFor = (index: number, run: Level0RunState): CivicStatusId => {
  if (index === 0) return run.worldClock.currentMinute >= FINAL_SERVICE_MINUTE ? 'final_service' : 'evening_services';
  if (index === 1) {
    const verification = run.hidzuEpisode?.operation?.network.verificationState;
    if (run.worldClock.curfewActive) return 'closed_2200';
    if (verification === 'accepted') return 'access_accepted';
    if (verification === 'manual_review' || verification === 'incomplete') return 'manual_review';
    if (verification === 'processing') return 'remain_in_lane';
    return 'deliveries_until_2200';
  }
  return operationAdvisories(run, false).length ? 'sector_review' : 'follow_verification';
};

/** Header and game-language status for one display. */
export const civicDisplayLines = (index: number, run: Level0RunState, uk: boolean): string[] => {
  const header = index === 0
    ? `${uk ? 'ТРАНЗИТ' : 'TRANSIT'} · ${operationTime(run.worldClock.currentMinute)}`
    : index === 1
      ? (uk ? 'ПЕРЕВІРКА' : 'VERIFICATION')
      : (uk ? 'HIDZU · ЛОГІСТИКА' : 'HIDZU · LOGISTICS');
  const copy = CIVIC_STATUS_COPY[statusFor(index, run)];
  return [header, uk ? copy.uk : copy.en];
};
