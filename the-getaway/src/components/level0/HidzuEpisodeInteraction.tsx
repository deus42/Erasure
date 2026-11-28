import { EVENING, LEVEL0_EVENING_TIMETABLE } from '../../game/level0/episode/eveningTimetable';
import { EPISODE_PATROL_CYCLE_SECONDS } from '../../game/level0/episode/hidzuEpisode';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { operationKnownMarkers } from '../../game/level0/episode/hidzuKnowledge';
import { OPERATION_CHOICE } from '../../game/level0/episode/hidzuOperation';
import type { Level0RunState } from '../../game/level0/runtime/types';
import {
  buildLevel0DialogueView,
  type Level0DialogueAnswer,
  type Level0DialogueView,
} from '../../game/level0/episode/dialogueView';
import Level0DialogueWindow from './dialogue/Level0DialogueWindow';
import './HidzuEpisodeInteraction.css';

const schedule = LEVEL0_EVENING_TIMETABLE;
const dossierWindows = [
  { ...schedule['contact.lira'], en: 'Lira · safehouse', uk: 'Ліра · сховок' },
  { ...schedule['contact.brant'], en: 'Ban', uk: 'Бан' },
  { ...schedule['contact.naila'], en: 'Naila · café · queue', uk: 'Найла · кафе · черга' },
  { ...schedule['route.public_check'], en: 'Delivery gate', uk: 'Пост доставок' },
  { ...schedule['route.service_gap'], en: 'Service gap · terminal', uk: 'Службовий прохід · термінал' },
  { ...schedule['needle.active'], en: 'Curfew · Needle', uk: 'Комендантська · Needle' },
  { from: EVENING.lastTrain, en: 'Last train', uk: 'Останній потяг' },
  { from: EVENING.ledgerCloses, en: 'Ledger closes', uk: 'Реєстр закривається' },
  { ...schedule['patrol.cycle_26s'], en: `Patrol · ${EPISODE_PATROL_CYCLE_SECONDS} s`, uk: `Патруль · ${EPISODE_PATROL_CYCLE_SECONDS} с` },
];

const clockTime = (minute: number): string =>
  `${Math.floor(minute / 60)}:${String(minute % 60).padStart(2, '0')}`;

function DossierTimetable({ minute, uk }: { minute: number; uk: boolean }) {
  return (
    <section className="hidzu-interaction__timetable">
      <h3>{uk ? 'Розклад вечора' : 'Evening timetable'}</h3>
      <ul>
        {dossierWindows.map(row => {
          const until = 'until' in row ? row.until : undefined;
          const past = minute >= (until ?? row.from + 1);
          const current = minute >= row.from && !past;
          return (
            <li key={row.en} data-past={past} aria-current={current ? 'time' : undefined}>
              <time>{clockTime(row.from)}{until && `–${clockTime(until)}`}</time>
              <span>{uk ? row.uk : row.en}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

interface PendingReply {
  answer: Level0DialogueAnswer;
  node: string | null;
}

// Block 1, V4a/V4b (GDR-DLG-004, GDR-DLG-005): the open conversation drawn as
// a conversation. Effects stay in the operation; this only shows and sends choices.
export function HidzuEpisodeInteraction({ ukrainian, run }: { ukrainian: boolean; run: Level0RunState }): React.JSX.Element | null {
  const node = run.hidzuEpisode?.operation?.node ?? null;
  const [lastAnswer, setLastAnswer] = useState<{ id: string; node: string | null } | null>(null);
  const [pending, setPending] = useState<PendingReply | null>(null);

  const send = useCallback((id: string) => {
    setLastAnswer({ id, node });
    window.dispatchEvent(new CustomEvent(OPERATION_CHOICE, { detail: id }));
  }, [node]);

  // A reply belongs to the node it was opened on.
  const reply = pending && pending.node === node ? pending : null;
  useEffect(() => {
    if (pending && pending.node !== node) setPending(null);
  }, [node, pending]);

  // While a reply is shown, Esc means "I heard you": it sends the choice the player already made.
  useEffect(() => {
    if (!reply) return undefined;
    const onEscape = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopImmediatePropagation();
      setPending(null);
      send(reply.answer.id);
    };
    window.addEventListener('keydown', onEscape, true);
    return () => window.removeEventListener('keydown', onEscape, true);
  }, [reply, send]);

  const base = useMemo(() => buildLevel0DialogueView(run, ukrainian,
    lastAnswer && lastAnswer.node === node ? lastAnswer.id : undefined),
  [lastAnswer, node, run, ukrainian]);

  if (!base) return null;
  const view: Level0DialogueView = reply?.answer.reply
    ? {
        ...base,
        gesture: undefined,
        outcome: reply.answer.reply.outcome,
        lines: reply.answer.reply.lines,
        answers: [{ id: reply.answer.id, text: reply.answer.reply.continueText }],
      }
    : base;

  const onAnswer = (id: string): void => {
    if (reply) {
      setPending(null);
      send(id);
      return;
    }
    const answer = base.answers.find((candidate) => candidate.id === id);
    if (answer?.reply) {
      setPending({ answer, node });
      return;
    }
    send(id);
  };

  const markers = run && node === 'dossier' ? operationKnownMarkers(run, ukrainian) : [];
  const map = markers.length > 0 ? (
    <svg className="hidzu-interaction__map" viewBox="0 0 360 190" width="100%" height="190" role="img" aria-label={ukrainian ? 'Відомі місця; без прокладання маршруту' : 'Known places; no route planning'}>
      {markers.map((marker) => (
        <g key={marker.id} transform={`translate(${160 + marker.position.x * 10},${30 + marker.position.y * 6})`}>
          <circle r={marker.exact ? 3 : 16} fill={marker.exact ? 'currentColor' : 'none'} stroke="currentColor" strokeDasharray={marker.exact ? undefined : '3 3'} />
          <text x="6" y="-5" fill="currentColor" fontSize="9">{marker.label}</text>
        </g>
      ))}
      {run ? <circle cx={160 + run.player.position.x * 10} cy={30 + run.player.position.y * 6} r="5" fill="none" stroke="currentColor" /> : null}
    </svg>
  ) : null;

  return (
    <Level0DialogueWindow
      key={node ?? 'none'}
      view={view}
      ukrainian={ukrainian}
      minute={run?.worldClock.currentMinute ?? 0}
      onAnswer={onAnswer}
      aside={node === 'dossier'
        ? <div className="hidzu-interaction__dossier"><DossierTimetable minute={run.worldClock.currentMinute} uk={ukrainian} />{map}</div>
        : map}
    />
  );
}
