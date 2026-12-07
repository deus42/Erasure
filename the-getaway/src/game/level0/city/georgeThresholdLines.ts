import type { Level0ParanoiaEvent, Level0ParanoiaTier, Level0RunState } from '../runtime/types';
import type { Level0CityCopy } from './routeNames';

type AnnouncedTier = Exclude<Level0ParanoiaTier, 'calm' | 'breakdown'>;

// Phone body-log lines, one per playable threshold. The pocket bot logs the
// body (breath, hands, voice) as dry sensor readings, never game terms; it never
// navigates for the player and never grants relief. Numberless per the tier-gauge rule.
export const LEVEL0_GEORGE_THRESHOLD_LINES: Record<AnnouncedTier, Level0CityCopy> = {
  tense: {
    en: "[BIO] Breathing: shallow. Hands: unsteady. Suggested: one minute of nothing.",
    uk: "[БІО] Дихання: поверхове. Руки: тремтять. Рекомендовано: хвилина нічого.",
  },
  on_edge: {
    en: "[BIO] Voice caught on the last word. Recommended: somewhere quiet until it comes back.",
    uk: "[БІО] Голос затнувся на останньому слові. Рекомендовано: тихе місце, доки не повернеться.",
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

// Returns the phone's authored line(s) for the tiers this event announced for the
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
