import { LEVEL0_DIALOGUE_COPY } from '../../../content/levels/level0/dialogueCopy';
import { EVENING } from '../episode/eveningTimetable';
import { applyLevel0ParanoiaEffect, PARANOIA_CHANGE } from '../rpg/paranoia';
import { applyClockResult } from '../runtime/safehouse';
import type { Level0GroundingActionId, Level0RunState } from '../runtime/types';
import { jumpWorldClockMinutes } from '../runtime/worldClock';
import type { Level0CityCopy } from './routeNames';

// Canonical action IDs per Architecture §Grounding.
export type GroundingActionId = Level0GroundingActionId;

export interface GroundingActionDefinition {
  actionId: GroundingActionId;
  anchorId: string;
  // Approved fixed values (GDR-PAR-006): not tunable content.
  worldMinuteCost: 5 | 10;
  paranoiaDelta: -5 | -10;
  availableUntilMinute?: number;
  closedReason?: Level0CityCopy;
  usesPerAttempt: 1;
  title: Level0CityCopy;
  confirmPreview: Level0CityCopy;
  beatText: Level0CityCopy;
  usedReason: Level0CityCopy;
  cueId: string;
}

export const LEVEL0_GROUNDING_ACTIONS: Record<GroundingActionId, GroundingActionDefinition> = {
  'grounding.cafe-terrace-pause': {
    actionId: 'grounding.cafe-terrace-pause',
    anchorId: 'interaction.grounding.cafe_terrace',
    worldMinuteCost: 5,
    paranoiaDelta: PARANOIA_CHANGE.terracePause,
    usesPerAttempt: 1,
    availableUntilMinute: EVENING.curfew,
    title: LEVEL0_DIALOGUE_COPY['terrace.source'],
    confirmPreview: LEVEL0_DIALOGUE_COPY['terrace.prompt'],
    beatText: LEVEL0_DIALOGUE_COPY['terrace.applied'],
    usedReason: LEVEL0_DIALOGUE_COPY['terrace.used'],
    closedReason: LEVEL0_DIALOGUE_COPY['terrace.closed'],
    cueId: 'cue.grounding.cafe_terrace',
  },
  'grounding.transit-road-vending-coffee': {
    actionId: 'grounding.transit-road-vending-coffee',
    anchorId: 'interaction.grounding.vending_coffee',
    worldMinuteCost: 10,
    paranoiaDelta: -10,
    usesPerAttempt: 1,
    title: { en: "Vending-machine coffee", uk: "Кава з автомата" },
    confirmPreview: {
      en: "Hold a hot can of coffee until your hands settle. (+10 minutes)",
      uk: "Потримай гарячу бляшанку кави, доки руки не вгамуються. (+10 хвилин)",
    },
    beatText: {
      en: "The can is too hot, so you pass it hand to hand like something borrowed. By the time Transit Road empties, the last mouthful is cold and sweet and nobody’s business.",
      uk: "Бляшанка надто гаряча, тож ти перекладаєш її з руки в руку, наче щось позичене. Коли Транзитна дорога порожніє, останній ковток уже холодний, і солодкий, і нікого не обходить.",
    },
    usedReason: {
      en: "The machine remembers your face. It suggests water this time.",
      uk: "Автомат пам’ятає твоє обличчя. Цього разу він радить воду.",
    },
    cueId: 'cue.grounding.vending_coffee',
  },
  'grounding.market-ring-shrine': {
    actionId: 'grounding.market-ring-shrine',
    anchorId: 'interaction.grounding.shrine',
    worldMinuteCost: 10,
    paranoiaDelta: -10,
    usesPerAttempt: 1,
    title: { en: "Street shrine", uk: "Вуличне святилище" },
    confirmPreview: {
      en: "Stop at the shrine and let the traffic go quiet. (+10 minutes)",
      uk: "Зупинися біля святилища й дай вулиці стихнути. (+10 хвилин)",
    },
    beatText: {
      en: "Where Market Ring meets Outer Space, a ten-yen coin holds down a badge with the name scratched off. You bow like the old man did this morning, a little too low, in case it counts.",
      uk: "На розі Ринкового кільця й Відкритого космосу монета в десять єн притискає бейдж із зішкрябаним іменем. Ти вклоняєшся, як той старий уранці, трохи занизько: ану ж зарахується.",
    },
    usedReason: {
      en: "You’ve already bowed here tonight. The coin hasn’t moved.",
      uk: "Цього вечора ти тут уже кланявся. Монета лежить, де лежала.",
    },
    cueId: 'cue.grounding.shrine',
  },
};

// T8A/GET-212 supplies the qualifying difficult-surveillance-escape event; the
// relief value itself is approved content (GDR-PAR-007) and lives here.
export const LEVEL0_DIFFICULT_ESCAPE_RELIEF = {
  eventId: 'relief.difficult_escape',
  paranoiaDelta: -5,
  usesPerAttempt: 1,
} as const;

export interface GroundingVerdict {
  allowed: boolean;
  reasonId?: 'grounding.blocked.used' | 'grounding.blocked.deadline' | 'grounding.blocked.closed';
  reason?: Level0CityCopy;
}

const DEADLINE_MINUTE = 24 * 60;

export const getGroundingActionByAnchor = (
  anchorId: string | undefined
): GroundingActionDefinition | null => {
  if (!anchorId) return null;
  const match = Object.values(LEVEL0_GROUNDING_ACTIONS).find(
    (action) => action.anchorId === anchorId
  );
  return match ?? null;
};

export function groundingOpenAt(action: GroundingActionDefinition, minute: number): boolean {
  return action.availableUntilMinute === undefined || minute + action.worldMinuteCost < action.availableUntilMinute;
}

export const resolveGroundingVerdict = (
  action: GroundingActionDefinition,
  options: { usedGroundingIds: readonly string[]; currentMinute: number }
): GroundingVerdict => {
  if (!groundingOpenAt(action, options.currentMinute)) {
    return { allowed: false, reasonId: 'grounding.blocked.closed', reason: action.closedReason };
  }
  if (options.usedGroundingIds.includes(action.actionId)) {
    return { allowed: false, reasonId: 'grounding.blocked.used', reason: action.usedReason };
  }
  if (options.currentMinute + action.worldMinuteCost > DEADLINE_MINUTE) {
    return {
      allowed: false,
      reasonId: 'grounding.blocked.deadline',
      reason: {
        en: "Too close to midnight for a ten-minute stop.",
        uk: "Північ надто близько, щоб спинятися на десять хвилин.",
      },
    };
  }
  return { allowed: true };
};

export interface GroundingEffectResult {
  applied: boolean;
  run: Level0RunState;
  blockedReasonId?: string;
  clockEventIds: string[];
}

export const applyLevel0GroundingAction = (
  run: Level0RunState,
  actionId: GroundingActionId
): GroundingEffectResult => {
  const action = LEVEL0_GROUNDING_ACTIONS[actionId];
  if (!action) return { applied: false, run, blockedReasonId: 'grounding.blocked.unknown', clockEventIds: [] };
  if (run.mission === 'L0_FAILED' || run.mission === 'L0_COMPLETE') {
    return { applied: false, run, blockedReasonId: 'grounding.blocked.terminal', clockEventIds: [] };
  }
  const verdict = resolveGroundingVerdict(action, {
    usedGroundingIds: run.recovery.usedGroundingActionIds,
    currentMinute: run.worldClock.currentMinute,
  });
  if (!verdict.allowed) {
    return { applied: false, run, blockedReasonId: verdict.reasonId, clockEventIds: [] };
  }
  const clockResult = jumpWorldClockMinutes(
    run.worldClock,
    action.worldMinuteCost,
    run.completion
  );
  let next = applyClockResult(run, clockResult);
  next = {
    ...next,
    recovery: {
      ...next.recovery,
      usedGroundingActionIds: [...next.recovery.usedGroundingActionIds, action.actionId],
    },
  };
  if (next.mission !== 'L0_FAILED' && next.paranoia > 0) {
    next = applyLevel0ParanoiaEffect(next, {
      eventId: action.actionId,
      amount: action.paranoiaDelta,
      sourceId: action.actionId,
      feedbackId: 'paranoia.grounding_relief',
    }).run;
  }
  return {
    applied: true,
    run: next,
    clockEventIds: clockResult.events.map((event) => event.id),
  };
};

export const applyLevel0DifficultEscapeRelief = (
  run: Level0RunState
): GroundingEffectResult => {
  if (run.mission === 'L0_FAILED' || run.mission === 'L0_COMPLETE') {
    return { applied: false, run, blockedReasonId: 'relief.blocked.terminal', clockEventIds: [] };
  }
  if (run.recovery.difficultSurveillanceEscapeReliefUsed) {
    return { applied: false, run, blockedReasonId: 'relief.blocked.used', clockEventIds: [] };
  }
  let next: Level0RunState = {
    ...run,
    recovery: { ...run.recovery, difficultSurveillanceEscapeReliefUsed: true },
  };
  if (next.paranoia > 0) {
    next = applyLevel0ParanoiaEffect(next, {
      eventId: LEVEL0_DIFFICULT_ESCAPE_RELIEF.eventId,
      amount: LEVEL0_DIFFICULT_ESCAPE_RELIEF.paranoiaDelta,
      sourceId: LEVEL0_DIFFICULT_ESCAPE_RELIEF.eventId,
      feedbackId: 'paranoia.difficult_escape_relief',
    }).run;
  }
  return { applied: true, run: next, clockEventIds: [] };
};
