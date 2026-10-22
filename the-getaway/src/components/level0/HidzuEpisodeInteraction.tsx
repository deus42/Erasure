import { useCallback, useEffect, useMemo, useState } from 'react';
import { operationKnownMarkers } from '../../game/level0/episode/hidzuKnowledge';
import { OPERATION_CHOICE } from '../../game/level0/episode/hidzuOperation';
import type { Level0RunState } from '../../game/level0/runtime/types';
import { HIDZU_EPISODE_CHOICE, type EpisodeChoice, type HidzuEpisodeState } from '../../game/level0/episode/hidzuEpisode';
import { getEpisodeDialogue } from '../../game/level0/episode/hidzuEpisodeDialogue';
import {
  buildLevel0DialogueView,
  type Level0DialogueAnswer,
  type Level0DialogueView,
} from '../../game/level0/episode/dialogueView';
import Level0DialogueWindow from './dialogue/Level0DialogueWindow';
import './HidzuEpisodeInteraction.css';

function chooseEpisode(choice: EpisodeChoice): void {
  window.dispatchEvent(new CustomEvent(HIDZU_EPISODE_CHOICE, { detail: choice }));
}

/** The pre-operation episode keeps its own short scenes; draw them in the same window. */
const episodeView = (episode: HidzuEpisodeState, ukrainian: boolean): Level0DialogueView | null => {
  const dialogue = getEpisodeDialogue(episode, ukrainian);
  if (!dialogue) return null;
  return {
    kind: 'object',
    speakerId: episode.progress?.conversation ?? 'episode',
    name: dialogue.speaker,
    lines: [dialogue.title, ...dialogue.lines],
    answers: dialogue.choices.map((choice) => ({ id: choice.id, text: choice.label })),
  };
};

interface PendingReply {
  answer: Level0DialogueAnswer;
  node: string | null;
}

// Block 1, V4a/V4b (GDR-DLG-004, GDR-DLG-005): the open conversation drawn as
// a conversation. Effects stay in the operation; this only shows and sends choices.
export function HidzuEpisodeInteraction({ episode, ukrainian, run }: { episode: HidzuEpisodeState; ukrainian: boolean; run?: Level0RunState }): React.JSX.Element | null {
  const node = episode.operation?.node ?? episode.progress?.conversation ?? null;
  const [lastAnswer, setLastAnswer] = useState<{ id: string; node: string | null } | null>(null);
  const [pending, setPending] = useState<PendingReply | null>(null);
  const operation = Boolean(run && episode.operation);

  const send = useCallback((id: string) => {
    setLastAnswer({ id, node });
    if (operation) window.dispatchEvent(new CustomEvent(OPERATION_CHOICE, { detail: id }));
    else chooseEpisode(id as EpisodeChoice);
  }, [node, operation]);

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

  const base = useMemo(() => {
    if (run && episode.operation) {
      return buildLevel0DialogueView(run, ukrainian, lastAnswer && lastAnswer.node === node ? lastAnswer.id : undefined);
    }
    return episodeView(episode, ukrainian);
  }, [episode, lastAnswer, node, run, ukrainian]);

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
      aside={map}
    />
  );
}
