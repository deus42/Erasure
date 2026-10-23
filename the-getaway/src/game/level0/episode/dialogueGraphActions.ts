/** V4c command boundary: enforce visible choices before applying operation effects. */
import type { Level0RunState } from '../runtime/types';
import { chooseOperation } from './hidzuOperation';
import { level0DialogueContext, resolveLevel0Dialogue } from './dialogueGraph';

/** Recheck the displayed choice against current state, then use its existing
 * atomic command. Locale is deliberately absent from the mutation path.
 */
export function chooseLevel0DialogueOption(run: Level0RunState, choice: string): Level0RunState {
  const context = level0DialogueContext(run, false, []);
  const resolved = context && resolveLevel0Dialogue(context);
  // Safehouse, ending and Escape-to-street behavior remain owned by the operation.
  if (!resolved || choice === 'leave') return chooseOperation(run, choice);
  const answer = resolved.view.answers.find((item) => item.id === choice);
  const option = resolved.options.find((item) => item.id === choice);
  if (!answer || answer.locked || !option) return run;
  const next = chooseOperation(run, option.effect.choice);
  if (resolved.dialogueId !== 'interception' || choice !== 'escape' || next === run || next.mission === 'L0_FAILED') return next;
  // Only the newly committed physical breakaway gets the approved dock line.
  // A previous escape event must not give this line to a later talk/evade result.
  const priorCount = run.hidzuEpisode!.operation!.events.filter((event) => event.id === 'interception.escape').length;
  const committedCount = next.hidzuEpisode!.operation!.events.filter((event) => event.id === 'interception.escape').length;
  if (committedCount <= priorCount) return next;
  return { ...next, hidzuEpisode: { ...next.hidzuEpisode!, feedback: 'operation.escape' } };
}
