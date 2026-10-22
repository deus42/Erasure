import type { Level0RunState } from '../runtime/types';
import { applyLevel0ParanoiaEffect } from '../rpg/paranoia';

/** GDR-TIME-007: inclusive opening, exclusive closing, in world minutes. */
export const LEVEL0_EVENING_TIMETABLE = {
  'contact.lira': { from: 1110, until: 1440 },
  'contact.brant': { from: 1110, until: 1290 },
  'contact.naila': { from: 1110, until: 1320 },
  'route.public_check': { from: 1260, until: 1320 },
  'route.service_gap': { from: 1320, until: 1440 },
  'terminal.camera_loop': { from: 1320, until: 1440 },
  'blend.queue': { from: 1110, until: 1410 },
  'blend.cafe': { from: 1110, until: 1320 },
  'needle.active': { from: 1320, until: 1440 },
  'safehouse.rest_research': { from: 1110, until: 1440 },
  'patrol.cycle_90s': { from: 1110, until: 1320 },
  'patrol.cycle_60s': { from: 1320, until: 1440 },
} as const;

export type Level0EveningAvailabilityId = keyof typeof LEVEL0_EVENING_TIMETABLE;

export const level0Available = (id: Level0EveningAvailabilityId, minute: number): boolean => {
  const window = LEVEL0_EVENING_TIMETABLE[id];
  return minute >= window.from && minute < window.until;
};

const CONTACT_FACTS = {
  brant: 'fact.brant.delivery_protocol',
  naila: 'fact.naila.camera_topology',
} as const;

export const level0ContactPassed = (run: Level0RunState, contact: keyof typeof CONTACT_FACTS): boolean => {
  const factId = CONTACT_FACTS[contact];
  return Boolean(run.facts.known[factId]) || run.rpg.researchEvents.some(event => event.consumedFactId === factId);
};

/** All clock writers apply this after advancing, before resolving the deadline. */
export const applyEveningClockRules = (run: Level0RunState, previousMinute: number): Level0RunState => {
  const curfew = LEVEL0_EVENING_TIMETABLE['needle.active'].from;
  if (previousMinute >= curfew || run.worldClock.currentMinute < curfew || run.safehouse.insideBoundary) return run;
  return applyLevel0ParanoiaEffect(run, {
    eventId: 'curfew.onset', amount: 5, sourceId: 'clock.curfew', feedbackId: 'clock.curfew',
  }).run;
};
