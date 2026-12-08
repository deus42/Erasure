import type { Level0RunState } from '../runtime/types';
import { deriveLevel0ParanoiaTier, PARANOIA_FLOORS } from './gates';
import type { Level0ParanoiaEvent } from './types';

export const PARANOIA_CHANGE = {
  watchedContact: 10, curfew: 10, exposurePerSecond: 6, pursuit: 22,
  interception: 30, needleLock: 15, unaidedLoop: 5, unaidedWipe: 12,
  grounding: -20, terracePause: -5, rest: -30, cleanEscape: -10,
} as const;

const CITY_RELIEF: Readonly<Partial<Record<string, number>>> = {
  'grounding.transit-road-vending-coffee': PARANOIA_CHANGE.grounding,
  'grounding.market-ring-shrine': PARANOIA_CHANGE.grounding,
  'grounding.cafe-terrace-pause': PARANOIA_CHANGE.terracePause,
  'relief.difficult_escape': PARANOIA_CHANGE.cleanEscape,
};

export interface Level0ParanoiaEffectInput {
  eventId: string;
  amount: number;
  sourceId: string;
  feedbackId: string;
}

export const paranoiaTiersCrossed = (before: number, after: number): Level0ParanoiaEvent['newlyEnteredTiers'] => {
  const crossed: Level0ParanoiaEvent['newlyEnteredTiers'] = [];
  if (before < PARANOIA_FLOORS.tense && after >= PARANOIA_FLOORS.tense) crossed.push('tense');
  if (before < PARANOIA_FLOORS.on_edge && after >= PARANOIA_FLOORS.on_edge) crossed.push('on_edge');
  return crossed;
};

const withFailurePause = (run: Level0RunState): Level0RunState['worldClock'] => ({
  ...run.worldClock,
  pauseOwners: run.worldClock.pauseOwners.includes('failure')
    ? [...run.worldClock.pauseOwners]
    : [...run.worldClock.pauseOwners, 'failure'],
});

export const applyLevel0ParanoiaEffect = (
  run: Level0RunState,
  input: Level0ParanoiaEffectInput
): { run: Level0RunState; event: Level0ParanoiaEvent | null; applied: boolean } => {
  if (!input.eventId.trim() || !input.sourceId.trim() || !input.feedbackId.trim() ||
    !Number.isFinite(input.amount) || input.amount === 0) {
    throw new Error('Level 0 Paranoia effects require stable IDs and a finite non-zero amount');
  }
  const existing = run.rpg.paranoiaEvents.find((event) => event.eventId === input.eventId);
  if (existing || run.mission === 'L0_FAILED' || run.mission === 'L0_COMPLETE') {
    return { run, event: existing ?? null, applied: false };
  }
  // The episode ledger owns the balance for city relief actions.
  const amount = CITY_RELIEF[input.sourceId] ?? input.amount;
  const before = run.paranoia;
  const after = Math.max(0, Math.min(100, Math.round(before + amount)));
  if (after === before) return { run, event: null, applied: false };
  const newlyEnteredTiers = paranoiaTiersCrossed(before, after);
  const event: Level0ParanoiaEvent = {
    eventId: input.eventId,
    sourceId: input.sourceId,
    amount: after - before,
    before,
    after,
    worldMinute: run.worldClock.currentMinute,
    feedbackId: input.feedbackId,
    attemptTreatment: run.safehouse.operationAttemptBaselineCreated
      ? 'discard-on-restart'
      : 'captured-in-baseline',
    newlyEnteredTiers,
  };
  const announced = [...run.rpg.announcedParanoiaTiers];
  newlyEnteredTiers.forEach((tier) => {
    if (!announced.includes(tier)) announced.push(tier);
  });
  const breakdown = deriveLevel0ParanoiaTier(after) === 'breakdown';
  return {
    applied: true,
    event,
    run: {
      ...run,
      paranoia: after,
      rpg: {
        ...run.rpg,
        paranoiaEvents: [...run.rpg.paranoiaEvents, event],
        announcedParanoiaTiers: announced,
      },
      ...(breakdown
        ? {
            mission: 'L0_FAILED' as const,
            failureCause: 'failure.breakdown' as const,
            failureSourceId: input.sourceId,
            failureMissingRequirements: [],
            worldClock: withFailurePause(run),
          }
        : {}),
    },
  };
};
