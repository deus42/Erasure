import { operationAdvisories, operationTime } from '../episode/hidzuKnowledge';
import type { Level0RunState } from '../runtime/types';

/*
 * Block 1, V3 (GDR-UI-009): civic displays speak the game language with a
 * Japanese status line under it, in both languages, as in Tokyo.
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

export const CIVIC_STATUS_COPY: Record<CivicStatusId, { en: string; uk: string; ja: string }> = {
  evening_services: { en: 'Evening services', uk: 'Вечірні рейси', ja: '夜間運行中' },
  final_service: { en: 'Final service', uk: 'Останній рейс', ja: '最終便' },
  closed_2200: { en: 'Closed at 22:00', uk: 'Зачинено о 22:00', ja: '22時に受付終了' },
  access_accepted: { en: 'Access accepted', uk: 'Доступ прийнято', ja: '認証済み' },
  manual_review: { en: 'Manual review', uk: 'Ручна перевірка', ja: '手動確認中' },
  remain_in_lane: { en: 'Remain in lane', uk: 'Залишайтеся у смузі', ja: 'レーン内でお待ちください' },
  deliveries_until_2200: { en: 'Deliveries until 22:00', uk: 'Доставки до 22:00', ja: '配送受付は22時まで' },
  sector_review: { en: 'Sector review active', uk: 'Діє перевірка сектора', ja: '区域確認中' },
  follow_verification: { en: 'Follow verification', uk: 'Дотримуйтеся процедури', ja: '確認手順に従ってください' },
  reconciliation_complete: { en: 'RECONCILIATION COMPLETE', uk: 'ЗВІРКУ ЗАВЕРШЕНО', ja: '照合完了' },
  // Shown once the lot 041 discrepancy is logged (the id is kept for the scene).
  cargo_route_verified: { en: 'LOT 041 · DISCREPANCY LOGGED', uk: 'ПАРТІЯ 041 · РОЗБІЖНІСТЬ ЗАФІКСОВАНО', ja: '照合不一致' },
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

/** Header, game-language status and Japanese status for one display. */
export const civicDisplayLines = (index: number, run: Level0RunState, uk: boolean): [string, string, string] => {
  const header = index === 0
    ? `${uk ? 'ТРАНЗИТ' : 'TRANSIT'} · ${operationTime(run.worldClock.currentMinute)}`
    : index === 1
      ? (uk ? 'ПЕРЕВІРКА' : 'VERIFICATION')
      : (uk ? 'HIDZU · ЛОГІСТИКА' : 'HIDZU · LOGISTICS');
  const status = CIVIC_STATUS_COPY[statusFor(index, run)];
  return [header, uk ? status.uk : status.en, status.ja];
};
