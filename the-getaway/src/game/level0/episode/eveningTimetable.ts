import type { Level0RunState } from '../runtime/types';
import { applyLevel0ParanoiaEffect, PARANOIA_CHANGE } from '../rpg/paranoia';

/** World minutes. Every window includes its opening and excludes its closing. */
export const EVENING = {
  start: 1230, gatesOpen: 1260, banLeaves: 1290,
  curfew: 1320, lastTrain: 1410, ledgerCloses: 1440,
} as const;

export const EVENING_COST = { contact: 15, publicCheck: 10, preparation: 20, wait: 30, grounding: 10 } as const;

export const LEVEL0_EVENING_TIMETABLE = {
  'contact.lira': { from: EVENING.start, until: EVENING.ledgerCloses },
  'contact.brant': { from: EVENING.start, until: EVENING.banLeaves },
  'contact.naila': { from: EVENING.start, until: EVENING.curfew },
  'route.public_check': { from: EVENING.gatesOpen, until: EVENING.curfew },
  'route.service_gap': { from: EVENING.gatesOpen, until: EVENING.ledgerCloses },
  'terminal.camera_loop': { from: EVENING.gatesOpen, until: EVENING.ledgerCloses },
  'blend.queue': { from: EVENING.start, until: EVENING.curfew },
  'blend.cafe': { from: EVENING.start, until: EVENING.curfew },
  'needle.active': { from: EVENING.curfew, until: EVENING.ledgerCloses },
  'safehouse.rest_research': { from: EVENING.start, until: EVENING.ledgerCloses },
  'patrol.cycle_26s': { from: EVENING.start, until: EVENING.ledgerCloses },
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
    eventId: 'curfew.onset', amount: PARANOIA_CHANGE.curfew, sourceId: 'clock.curfew', feedbackId: 'clock.curfew',
  }).run;
};
