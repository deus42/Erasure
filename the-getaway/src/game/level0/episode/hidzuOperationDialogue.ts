import type { Level0RunState } from '../runtime/types';
import { operationClear } from './hidzuOperation';

export function getSafehouseChoices(run: Level0RunState, ukrainian: boolean) {
  const op = run.hidzuEpisode?.operation;
  if (op?.node !== 'safehouse') return [];
  const clear = operationClear(run);
  const choice = (id: string, en: string, uk: string, disabled = false) =>
    ({ id, label: ukrainian ? uk : en, disabled });
  return [
    ...(!op.departed ? [choice('departure', 'Review departure', 'Перевірити готовність до виходу', !op.accepted || !clear)] : []),
    choice('validate', 'Validate outbound credential', 'Підтвердити транзитний пропуск', !clear || run.safehouse.transitCredentialState !== 'issued'),
    choice('dossier', 'Dossier · known facts', 'Досьє · відомі факти'),
    choice('george', 'Ask George about the operation', 'Запитати George про операцію'),
    choice('leave', 'Return to the street', 'Повернутися на вулицю'),
  ];
}
