import type { Level0ParanoiaEvent, Level0ParanoiaTier, Level0RunState } from '../runtime/types';
import type { Level0CityCopy } from './routeNames';

type AnnouncedTier = Exclude<Level0ParanoiaTier, 'calm' | 'breakdown'>;

// George lines, one per playable threshold. George notices the body (breath,
// hands, voice), never the game terms; he never navigates for the player and
// never grants relief himself. Numberless per the tier-gauge rule.
export const LEVEL0_GEORGE_THRESHOLD_LINES: Record<AnnouncedTier, Level0CityCopy> = {
  tense: {
    en: "Your breathing’s gone shallow. Give your hands a moment to settle.",
    uk: "Ти дихаєш поверхово. Дай рукам хвилину, хай заспокояться.",
  },
  on_edge: {
    en: "Your voice caught on that last word. Find somewhere quiet and let it come back.",
    uk: "Голос у тебе затнувся на останньому слові. Знайди тихе місце й дай йому повернутися.",
  },
};

const isFirstAnnouncementOf = (
  run: Level0RunState,
  event: Level0ParanoiaEvent,
  tier: AnnouncedTier
): boolean => {
  const first = run.rpg.paranoiaEvents.find((candidate) =>
    candidate.newlyEnteredTiers.includes(tier)
  );
  return first?.eventId === event.eventId;
};

// Returns George's authored line(s) for the tiers this event announced for the
// first time this attempt, or null when the event announces nothing new.
export const getGeorgeThresholdLine = (
  run: Level0RunState,
  event: Level0ParanoiaEvent,
  ukrainian: boolean
): string | null => {
  const lines = event.newlyEnteredTiers
    .filter((tier) => isFirstAnnouncementOf(run, event, tier))
    .map((tier) =>
      ukrainian
        ? LEVEL0_GEORGE_THRESHOLD_LINES[tier].uk
        : LEVEL0_GEORGE_THRESHOLD_LINES[tier].en
    );
  return lines.length > 0 ? lines.join(' ') : null;
};
