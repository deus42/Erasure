/** V4 window contract. The graph builds the view; the window only renders it. */
import { dialogueLine } from '../../../content/levels/level0/dialogueCopy';
import type { Level0RunState } from '../runtime/types';
import { level0DialogueContext, resolveLevel0Dialogue, watchedReason } from './dialogueGraph';
import { getOperationDialogue } from './hidzuOperationDialogue';
import { level0DebriefVariant } from './endings';

export { LEVEL0_DIALOGUE_PORTRAITS } from './dialogueGraph';

export type Level0DialogueKind = 'person' | 'object' | 'george';

export interface Level0DialogueCheck {
  /** Ability or fact name, shown on the chip. */
  label: string;
  lit: boolean;
  /** Why it is lit or not; shown on hover only. */
  hint?: string;
}

export interface Level0DialogueCost {
  minutes?: number;
  /** Live seconds, for the latch and the camera loop. */
  seconds?: number;
  paranoia?: number;
  /** The answer ends the night in capture. */
  capture?: boolean;
}

/**
 * The other person's answer, shown before the choice is sent when the choice
 * closes the conversation (the briefing, the handoff, the gate): the player
 * reads it, then the continue answer sends the original choice.
 */
export interface Level0DialogueReply {
  lines: string[];
  outcome?: string;
  continueText: string;
}

export interface Level0DialogueAnswer {
  /** The id sent as the operation choice. */
  id: string;
  /** The player's words or action, with no checks or costs in it. */
  text: string;
  check?: Level0DialogueCheck;
  cost?: Level0DialogueCost;
  /** The answer stays visible but cannot be taken; the reason in one line. */
  locked?: string;
  reply?: Level0DialogueReply;
}

export interface Level0DialogueView {
  kind: Level0DialogueKind;
  speakerId: string;
  /** Person or George's name; an object's plate. */
  name: string;
  portrait?: string;
  gesture?: string;
  /** The spoken line first, then at most a few shorter paragraphs. */
  lines: string[];
  /** One narrator line about the previous choice. */
  outcome?: string;
  /** A muted line under the text, such as the controls in George's intro. */
  hint?: string;
  answers: Level0DialogueAnswer[];
}

/** Keep the V4a entry point and V5's after-handoff lines unchanged. */
export function buildLevel0DialogueView(run: Level0RunState, uk: boolean, lastAnswer?: string): Level0DialogueView | null {
  const node = run.hidzuEpisode?.operation?.node;
  if (!node || run.mission === 'L0_FAILED') return null;
  const context = level0DialogueContext(run, uk, [
    dialogueLine('lira.after.say', uk),
    dialogueLine(`lira.debrief.${level0DebriefVariant(run)}`, uk),
  ], lastAnswer);
  const resolved = context && resolveLevel0Dialogue(context);
  if (resolved) return resolved.view;

  // Debrief, safehouse and grounding remain owned by their existing operation.
  const legacy = getOperationDialogue(run, uk);
  if (!legacy) return null;
  return {
    kind: 'object',
    speakerId: node,
    name: legacy.title,
    lines: legacy.lines,
    answers: legacy.choices.map((choice) => ({
      id: choice.id,
      text: choice.label,
      ...(choice.disabled ? { locked: watchedReason(run, uk) ?? dialogueLine('locked.late', uk) } : {}),
    })),
  };
}
