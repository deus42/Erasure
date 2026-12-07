import type { Level0RunState } from '../runtime/types';
import { operationClear } from './hidzuOperation';

export function getSafehouseChoices(run: Level0RunState, ukrainian: boolean) {
  const op = run.hidzuEpisode?.operation;
  if (op?.node !== 'safehouse') return [];
  const clear = operationClear(run);
  const choice = (id: string, en: string, uk: string, disabled = false) =>
    ({ id, label: ukrainian ? uk : en, disabled });
  return [
    ...(!op.departed ? [choice('departure', "Review your departure", "Переглянь усе перед виходом", !op.accepted || !clear)] : []),
    choice('validate', "Match the clinic receipt to the ledger", "Звір квитанцію клініки з відомістю", !clear || run.safehouse.transitCredentialState !== 'issued'),
    choice('dossier', "Open your dossier", "Відкрий своє досьє"),
    choice('george', "Check your phone", "Глянь у телефон"),
    choice('leave', "Go back out into the rain", "Вийди назад під дощ"),
  ];
}
