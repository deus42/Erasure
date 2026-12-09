import { WAREHOUSE_CAMERA, WAREHOUSE_PATROL_SECONDS } from '../episode/warehouseGeometry';
import type { EpisodeZoneId } from '../episode/zoneRegistry';
import { paranoiaTiersCrossed } from '../rpg/paranoia';
import { PLAYABLE_PARANOIA_STATES } from '../rpg/types';
import { createInitialTacticalState, DISTRACTION_VISUAL_RADIUS, type TacticalState } from '../episode/steering';
import { onApron } from '../episode/augustGeometry';
import { LOGISTICS_CAMERAS } from '../episode/hidzuNetwork';
import { OPERATION_NODES } from '../episode/hidzuOperation';
import { LEVEL0_LAYOUT_CONTRACT } from '../../../content/levels/level0/layoutContract';
import { HIDZU_EPISODE_VERSION, LATCH_SECONDS, terminalAccessSeconds, EPISODE_SEARCH_SECONDS, EPISODE_PURSUIT_RECOVERY_SECONDS, EPISODE_PATROL_CYCLE_SECONDS, createInitialWarehouseState, BREAKER_BLACKOUT_SECONDS, warehouseWalkable, zoneWalkable, episodeWalkable, resumeHidzuEpisode, type HidzuEpisodeState } from '../episode/hidzuEpisode';
import type { WorldPoint } from '../layout/types';
import { LEVEL0_COVER_CATALOG, isLevel0CoverId } from '../rpg/creation';
import {
  LEVEL0_ABILITY_CATALOG,
  LEVEL0_GATE_CATALOG,
} from '../rpg/gates';
import { LEVEL0_RESEARCH_CATALOG } from '../rpg/research';
import type {
  Level0AbilityId,
  Level0ResearchOptionId,
} from '../rpg/types';
import {
  LEVEL0_CONTENT_VERSIONS,
  LEVEL0_RUN_SCHEMA_VERSION,
  LEVEL0_RUNTIME_CONTENT_VERSION,
  normalizeLevel0RunForHydration,
} from './safehouse';
import type {
  ContactState,
  Level0DeadlineRequirement,
  Level0RunState,
  OperationAttemptBaseline,
  PauseOwner,
} from './types';

export const LEVEL0_AUTOSAVE_KEY = 'the-getaway-level0-august-autosave-v3';
export const LEVEL0_ATTEMPT_BASELINE_KEY = 'the-getaway-level0-august-attempt-baseline-v3';

export interface Level0PersistenceEnvelope<T> {
  kind: 'autosave' | 'operation-attempt-baseline';
  schemaVersion: 3;
  contentVersions: Record<string, string>;
  timestamp: number;
  payload: T;
}

type DecodeResult<T> =
  | { status: 'absent' }
  | { status: 'incompatible'; reason: 'malformed' | 'schema-version' | 'content-version' | 'payload' }
  | { status: 'compatible'; envelope: Level0PersistenceEnvelope<T> };

export type DepartureTransactionResult =
  | { status: 'written' | 'reused' }
  | { status: 'conflict'; reason: 'baseline-payload' | 'baseline-session' | 'baseline-state' };

const PAUSE_OWNERS: PauseOwner[] = [
  'menu',
  'settings',
  'cover_select',
  'character',
  'dossier',
  'social_feed',
  'dialogue',
  'observation',
  'terminal',
  'safehouse_action',
  'george_consultation',
  'interception',
  'restart_attempt_confirmation',
  'research',
  'debrief',
  'mission_recap',
  'failure',
  'completion',
  'stage',
];

const MISSION_STATES = new Set([
  'L0_COVER_SELECT',
  'L0_SAFEHOUSE_INTRO',
  'L0_LIRA_BRIEFING',
  'L0_PREPARATION',
  'L0_OPERATION_DEPARTED',
  'L0_INFILTRATION',
  'L0_MEDKITS_SECURED',
  'L0_ESCAPE',
  'L0_LIRA_RETURN',
  'L0_TRANSIT_VALIDATION',
  'L0_DEBRIEF',
  'L0_COMPLETE',
  'L0_FAILED',
]);

const RUN_KEYS = [
  'schemaVersion',
  'contentVersions',
  'sessionId',
  'identity',
  'abilities',
  'rpg',
  'paranoia',
  'worldClock',
  'mission',
  'objectives',
  'facts',
  'mapKnowledge',
  'contacts',
  'safehouse',
  'recovery',
  'surveillance',
  'player',
  'runtimeGeneration',
  'completion',
  'failureCause',
  'failureSourceId',
  'failureMissingRequirements',
] as const;

const BASELINE_KEYS = [
  'schemaVersion',
  'contentVersions',
  'sessionId',
  'createdAtWorldMinute',
  'identity',
  'abilities',
  'rpg',
  'paranoia',
  'worldClock',
  'mission',
  'objectives',
  'facts',
  'mapKnowledge',
  'contacts',
  'safehouse',
  'recovery',
  'surveillance',
  'player',
  'runtimeGeneration',
  'completion',
] as const;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const hasExactKeys = (value: Record<string, unknown>, keys: readonly string[]): boolean => {
  const actual = Object.keys(value).sort();
  const expected = [...keys].sort();
  return actual.length === expected.length && actual.every((key, index) => key === expected[index]);
};

const hasAllowedKeys = (
  value: Record<string, unknown>,
  required: readonly string[],
  optional: readonly string[] = []
): boolean => required.every((key) => key in value) &&
  Object.keys(value).every((key) => required.includes(key) || optional.includes(key));

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

const isIntegerInRange = (value: unknown, minimum: number, maximum: number): boolean =>
  Number.isInteger(value) && Number(value) >= minimum && Number(value) <= maximum;

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === 'string' && value.length > 0;

const isUniqueStringArray = (value: unknown, allowEmpty = true): value is string[] =>
  Array.isArray(value) && (allowEmpty || value.length > 0) &&
  value.every(isNonEmptyString) && new Set(value).size === value.length;

const isWorldPoint = (value: unknown): value is WorldPoint =>
  isRecord(value) && hasExactKeys(value, ['x', 'y']) &&
  isFiniteNumber(value.x) && isFiniteNumber(value.y);

const isNormalizedFacing = (value: unknown): boolean => {
  if (!isWorldPoint(value)) return false;
  const length = Math.hypot(value.x, value.y);
  return length > 0.000001 && Math.abs(length - 1) <= 0.001;
};

const hasCurrentContentVersions = (value: unknown): boolean =>
  isRecord(value) && hasExactKeys(value, ['layout', 'runtime']) &&
  value.layout === LEVEL0_CONTENT_VERSIONS.layout &&
  value.runtime === LEVEL0_CONTENT_VERSIONS.runtime;

const expectedClockPhase = (minute: number) =>
  minute >= 22 * 60 ? 'curfew' : minute >= 20 * 60 ? 'blue-hour' : 'dusk';

const expectedProcessedBoundaries = (minute: number): string[] => {
  const ids: string[] = [];
  if (minute >= 21 * 60) ids.push('clock.2100');
  if (minute >= 21 * 60 + 30) ids.push('clock.2130');
  if (minute >= 22 * 60) ids.push('clock.2200');
  if (minute >= 23 * 60 + 30) ids.push('clock.2330');
  return ids;
};

const isWorldClock = (value: unknown): boolean => {
  if (!isRecord(value) || !isFiniteNumber(value.currentMinute)) return false;
  const minute = value.currentMinute;
  const boundaries = expectedProcessedBoundaries(minute);
  const lastBoundary = boundaries[boundaries.length - 1];
  return hasAllowedKeys(value, [
    'currentWorldMillisecond',
    'currentMinute',
    'phase',
    'curfewActive',
    'deadlineReached',
    'processedBoundaryIds',
    'pauseOwners',
    'scheduleStates',
  ], ['lastProcessedScheduleBoundaryId']) &&
    minute >= 0 && minute <= 24 * 60 &&
    isFiniteNumber(value.currentWorldMillisecond) &&
    Math.abs(value.currentWorldMillisecond - minute * 60_000) < 0.001 &&
    value.phase === expectedClockPhase(minute) &&
    value.curfewActive === (minute >= 22 * 60) &&
    value.deadlineReached === (minute >= 24 * 60) &&
    isUniqueStringArray(value.processedBoundaryIds) &&
    JSON.stringify(value.processedBoundaryIds) === JSON.stringify(boundaries) &&
    (lastBoundary === undefined
      ? value.lastProcessedScheduleBoundaryId === undefined
      : value.lastProcessedScheduleBoundaryId === lastBoundary) &&
    isUniqueStringArray(value.pauseOwners) &&
    value.pauseOwners.every((owner) => PAUSE_OWNERS.includes(owner as PauseOwner)) &&
    isRecord(value.scheduleStates) &&
    value.scheduleStates.lighting === expectedClockPhase(minute) &&
    value.scheduleStates.publicActivity === (minute >= 22 * 60 ? 'curfew' : 'active') &&
    Object.values(value.scheduleStates).every(isNonEmptyString);
};

const isIdentity = (value: unknown): boolean => {
  if (!isRecord(value) || !hasExactKeys(value, ['coverId', 'appearancePresetId']) ||
    !isLevel0CoverId(value.coverId)) return false;
  const cover = LEVEL0_COVER_CATALOG[value.coverId];
  return cover.playable && value.appearancePresetId === cover.appearancePresetId;
};

const ABILITY_IDS = new Set(Object.keys(LEVEL0_ABILITY_CATALOG));
const RESEARCH_IDS = Object.keys(LEVEL0_RESEARCH_CATALOG) as Level0ResearchOptionId[];

const isAbilities = (value: unknown, identity: unknown, facts: unknown, rpg: unknown): boolean => {
  if (!isRecord(value) || !hasExactKeys(value, ['heldAbilityIds', 'researchState']) ||
    !isUniqueStringArray(value.heldAbilityIds, false) ||
    !value.heldAbilityIds.every((id) => ABILITY_IDS.has(id)) ||
    !isRecord(value.researchState) || !hasExactKeys(value.researchState, RESEARCH_IDS) ||
    !Object.values(value.researchState).every((state) =>
      ['unavailable', 'available', 'consumed'].includes(String(state))
    ) || !isRecord(identity) || !isLevel0CoverId(identity.coverId) ||
    !isRecord(facts) || !isRecord(facts.known) || !isRecord(rpg) || !Array.isArray(rpg.researchEvents)) {
    return false;
  }
  const expected = new Set<Level0AbilityId>(
    LEVEL0_COVER_CATALOG[identity.coverId].startingAbilityIds
  );
  const eventByOption = new Map<string, Record<string, unknown>>();
  for (const rawEvent of rpg.researchEvents) {
    if (!isRecord(rawEvent) || !isNonEmptyString(rawEvent.optionId)) return false;
    eventByOption.set(rawEvent.optionId, rawEvent);
    if (isNonEmptyString(rawEvent.grantedAbilityId)) {
      expected.add(rawEvent.grantedAbilityId as Level0AbilityId);
    }
  }
  if (JSON.stringify([...expected]) !== JSON.stringify(value.heldAbilityIds)) return false;
  for (const optionId of RESEARCH_IDS) {
    const option = LEVEL0_RESEARCH_CATALOG[optionId];
    const state = value.researchState[optionId];
    const factKnown = option.requiredFactId in facts.known;
    const completed = eventByOption.has(optionId);
    if (state === 'consumed' ? !completed : completed) return false;
    if (state === 'available' && !factKnown) return false;
    if (state === 'unavailable' && factKnown) return false;
  }
  return true;
};

const isParanoiaLedger = (
  value: unknown,
  expectedParanoia: number,
  currentWorldMinute: number,
  baselineCreated: boolean
): { valid: boolean; announced: string[] } => {
  if (!Array.isArray(value)) return { valid: false, announced: [] };
  const ids = new Set<string>();
  const announced: string[] = [];
  let paranoia = 0;
  for (const event of value) {
    if (!isRecord(event) || !hasExactKeys(event, [
      'eventId',
      'sourceId',
      'amount',
      'before',
      'after',
      'worldMinute',
      'feedbackId',
      'attemptTreatment',
      'newlyEnteredTiers',
    ]) || !isNonEmptyString(event.eventId) || ids.has(event.eventId) ||
      !isNonEmptyString(event.sourceId) || !isNonEmptyString(event.feedbackId) ||
      !isFiniteNumber(event.amount) || !Number.isInteger(event.amount) || event.amount === 0 ||
      !isIntegerInRange(event.before, 0, 100) || !isIntegerInRange(event.after, 0, 100) ||
      Number(event.before) !== paranoia || Number(event.after) - Number(event.before) !== event.amount ||
      !isFiniteNumber(event.worldMinute) || event.worldMinute < 0 || event.worldMinute > currentWorldMinute ||
      !['captured-in-baseline', 'discard-on-restart'].includes(String(event.attemptTreatment)) ||
      !isUniqueStringArray(event.newlyEnteredTiers) ||
      JSON.stringify(event.newlyEnteredTiers) !==
        JSON.stringify(paranoiaTiersCrossed(Number(event.before), Number(event.after)))) {
      return { valid: false, announced: [] };
    }
    if (!baselineCreated && event.attemptTreatment !== 'captured-in-baseline') {
      return { valid: false, announced: [] };
    }
    ids.add(event.eventId);
    paranoia = Number(event.after);
    (event.newlyEnteredTiers as string[]).forEach((tier) => {
      if (!announced.includes(tier)) announced.push(tier);
    });
  }
  return { valid: paranoia === expectedParanoia, announced };
};

const isGateResolutions = (value: unknown, currentWorldMinute: number): boolean => {
  if (!isRecord(value)) return false;
  const attempts = new Set<string>();
  return Object.entries(value).every(([key, raw]) => {
    if (!isRecord(raw) || !hasExactKeys(raw, [
      'gateId',
      'path',
      'status',
      'reasonId',
      'presentation',
      'abilityId',
      'factId',
      'costedPathId',
      'paranoiaTier',
      'resolutionId',
      'attemptKey',
      'resolvedAtWorldMinute',
    ]) || raw.resolutionId !== key || !isNonEmptyString(raw.gateId) ||
      !(raw.gateId in LEVEL0_GATE_CATALOG) ||
      !['ability', 'fact', 'costed'].includes(String(raw.path)) ||
      !['met', 'not-met'].includes(String(raw.status)) || !isNonEmptyString(raw.reasonId) ||
      raw.presentation !== 'result' || !isNonEmptyString(raw.attemptKey) ||
      attempts.has(raw.attemptKey) || !isFiniteNumber(raw.resolvedAtWorldMinute) ||
      raw.resolvedAtWorldMinute < 0 || raw.resolvedAtWorldMinute > currentWorldMinute ||
      !PLAYABLE_PARANOIA_STATES.some((tier) => tier === raw.paranoiaTier)) return false;
    const requirement = LEVEL0_GATE_CATALOG[raw.gateId as keyof typeof LEVEL0_GATE_CATALOG];
    if (raw.abilityId !== requirement.abilityPath || raw.factId !== requirement.factPath ||
      raw.costedPathId !== requirement.costedPath) return false;
    attempts.add(raw.attemptKey);
    return true;
  });
};

const isResearchEvents = (value: unknown, currentWorldMinute: number): boolean => {
  if (!Array.isArray(value)) return false;
  const ids = new Set<string>();
  const options = new Set<string>();
  return value.every((raw) => {
    if (!isRecord(raw) || !hasExactKeys(raw, [
      'eventId',
      'optionId',
      'consumedFactId',
      'grantedAbilityId',
      'worldMinuteCost',
      'completedAtWorldMinute',
    ]) || !isNonEmptyString(raw.eventId) || ids.has(raw.eventId) ||
      !isNonEmptyString(raw.optionId) || !(raw.optionId in LEVEL0_RESEARCH_CATALOG) ||
      options.has(raw.optionId) || !isFiniteNumber(raw.completedAtWorldMinute) ||
      raw.completedAtWorldMinute < 0 || raw.completedAtWorldMinute > currentWorldMinute) return false;
    const option = LEVEL0_RESEARCH_CATALOG[raw.optionId as Level0ResearchOptionId];
    if (raw.consumedFactId !== option.requiredFactId ||
      raw.grantedAbilityId !== option.grantedAbilityId ||
      raw.worldMinuteCost !== option.worldMinuteCost) return false;
    ids.add(raw.eventId);
    options.add(raw.optionId);
    return true;
  });
};

const isRpgLedger = (
  value: unknown,
  paranoia: number,
  currentWorldMinute: number,
  baselineCreated: boolean
): boolean => {
  if (!isRecord(value) || !hasExactKeys(value, [
    'gateResolutions',
    'paranoiaEvents',
    'announcedParanoiaTiers',
    'researchEvents',
  ]) || !isGateResolutions(value.gateResolutions, currentWorldMinute) ||
    !isResearchEvents(value.researchEvents, currentWorldMinute)) return false;
  const paranoiaLedger = isParanoiaLedger(
    value.paranoiaEvents,
    paranoia,
    currentWorldMinute,
    baselineCreated
  );
  return paranoiaLedger.valid && isUniqueStringArray(value.announcedParanoiaTiers) &&
    JSON.stringify(value.announcedParanoiaTiers) === JSON.stringify(paranoiaLedger.announced);
};

const isFacts = (value: unknown): boolean =>
  isRecord(value) && hasExactKeys(value, ['known']) && isRecord(value.known) &&
  Object.entries(value.known).every(([id, fact]) =>
    isRecord(fact) && hasExactKeys(fact, ['factId', 'acquisitionIds']) &&
    fact.factId === id && isUniqueStringArray(fact.acquisitionIds, false)
  );

const isObjectives = (value: unknown): boolean =>
  isRecord(value) && Object.keys(value).length > 0 && Object.entries(value).every(([id, entry]) =>
    isRecord(entry) && hasAllowedKeys(entry, ['objectiveId', 'status'], ['completedAtWorldMinute']) &&
    entry.objectiveId === id &&
    ['hidden', 'available', 'active', 'completed', 'failed', 'superseded'].includes(String(entry.status)) &&
    (entry.completedAtWorldMinute === undefined || isFiniteNumber(entry.completedAtWorldMinute))
  );

const isMapKnowledge = (value: unknown): boolean =>
  isRecord(value) && hasExactKeys(value, [
    'discoveredLocationIds',
    'discoveredCameraIds',
    'discoveredTerminalIds',
    'discoveredHidingContextIds',
    'discoveredBlendingContextIds',
    'objectivePrecision',
  ]) && isUniqueStringArray(value.discoveredLocationIds, false) &&
  isUniqueStringArray(value.discoveredCameraIds) &&
  isUniqueStringArray(value.discoveredTerminalIds, false) &&
  isUniqueStringArray(value.discoveredHidingContextIds) &&
  isUniqueStringArray(value.discoveredBlendingContextIds) &&
  isRecord(value.objectivePrecision) && Object.keys(value.objectivePrecision).length > 0 &&
  Object.values(value.objectivePrecision).every((precision) =>
    ['hidden', 'district', 'area', 'entrance', 'exact'].includes(String(precision))
  );

const isContact = (value: unknown): value is ContactState =>
  isRecord(value) && hasAllowedKeys(value, ['consulted', 'acquiredFactIds'], ['lastDialogueNodeId']) &&
  typeof value.consulted === 'boolean' &&
  (value.lastDialogueNodeId === undefined || isNonEmptyString(value.lastDialogueNodeId)) &&
  isUniqueStringArray(value.acquiredFactIds);

const isContacts = (value: unknown): boolean =>
  isRecord(value) && hasExactKeys(value, ['lira', 'naila', 'brant']) &&
  ['lira', 'naila', 'brant'].every((key) => isContact(value[key]));

const isSafehouse = (value: unknown): boolean =>
  isRecord(value) && hasExactKeys(value, [
    'insideBoundary',
    'operationAttemptBaselineCreated',
    'recoveryAvailable',
    'transitCredentialState',
    'debriefAvailable',
    'usedActionIds',
  ]) && typeof value.insideBoundary === 'boolean' &&
  typeof value.operationAttemptBaselineCreated === 'boolean' &&
  typeof value.recoveryAvailable === 'boolean' &&
  ['not-issued', 'issued', 'validated'].includes(String(value.transitCredentialState)) &&
  typeof value.debriefAvailable === 'boolean' && isUniqueStringArray(value.usedActionIds);

const isSurveillance = (value: unknown, zone: EpisodeZoneId): boolean =>
  isRecord(value) && hasAllowedKeys(value, ['level', 'directlyObserved'], [
    'sourceDeviceId', 'lastKnownPosition',
  ]) && ['clear', 'suspicious', 'pursuit'].includes(String(value.level)) &&
  typeof value.directlyObserved === 'boolean' &&
  (value.sourceDeviceId === undefined || isNonEmptyString(value.sourceDeviceId)) &&
  (value.lastKnownPosition === undefined || (isWorldPoint(value.lastKnownPosition) && zoneWalkable(zone,value.lastKnownPosition,.22,true,true)));

const isRuntimeGeneration = (value: unknown, sessionId: string): boolean =>
  isRecord(value) && hasExactKeys(value, ['generationVersion', 'seed', 'authoredVariantIds']) &&
  value.generationVersion === LEVEL0_RUNTIME_CONTENT_VERSION && value.seed === `level0:${sessionId}` &&
  isRecord(value.authoredVariantIds) && hasExactKeys(value.authoredVariantIds, ['layout']) &&
  value.authoredVariantIds.layout === LEVEL0_LAYOUT_CONTRACT.id;

const isCompletion = (value: unknown): boolean =>
  isRecord(value) && hasExactKeys(value, ['medkitsReturned', 'transitValidated']) &&
  typeof value.medkitsReturned === 'boolean' && typeof value.transitValidated === 'boolean';

const GROUNDING_ACTION_IDS = [
  'grounding.transit-road-vending-coffee',
  'grounding.market-ring-shrine',
  'grounding.cafe-terrace-pause',
] as const;

const isAttemptRecovery = (value: unknown): boolean =>
  isRecord(value) &&
  hasExactKeys(value, ['usedGroundingActionIds', 'difficultSurveillanceEscapeReliefUsed']) &&
  isUniqueStringArray(value.usedGroundingActionIds) &&
  (value.usedGroundingActionIds as string[]).every((id) =>
    (GROUNDING_ACTION_IDS as readonly string[]).includes(id)
  ) &&
  typeof value.difficultSurveillanceEscapeReliefUsed === 'boolean';

const hasSharedFields = (value: unknown): boolean => {
  if (!isRecord(value) || !isHidzuEpisode(value.hidzuEpisode)) return false;
  const episodePlayer = isRecord(value.player) && isWorldPoint(value.player.position) && isNormalizedFacing(value.player.facing) &&
    value.player.position.x === value.hidzuEpisode.position.x && value.player.position.y === value.hidzuEpisode.position.y;
  if (value.schemaVersion !== LEVEL0_RUN_SCHEMA_VERSION ||
    !hasCurrentContentVersions(value.contentVersions) || !isNonEmptyString(value.sessionId) ||
    !isIdentity(value.identity) || !isIntegerInRange(value.paranoia, 0, 100) ||
    !isWorldClock(value.worldClock) || !isNonEmptyString(value.mission) ||
    !MISSION_STATES.has(value.mission) || !isObjectives(value.objectives) ||
    !isFacts(value.facts) || !isMapKnowledge(value.mapKnowledge) || !isContacts(value.contacts) ||
    !isSafehouse(value.safehouse) || !isAttemptRecovery(value.recovery) ||
    !episodePlayer || !isSurveillance(value.surveillance, value.hidzuEpisode.zone) ||
    !isRuntimeGeneration(value.runtimeGeneration, value.sessionId) ||
    !isCompletion(value.completion)) return false;
  const currentWorldMinute = Number((value.worldClock as Record<string, unknown>).currentMinute);
  const baselineCreated = Boolean(
    (value.safehouse as Record<string, unknown>).operationAttemptBaselineCreated
  );
  return isRpgLedger(value.rpg, Number(value.paranoia), currentWorldMinute, baselineCreated) &&
    isAbilities(value.abilities, value.identity, value.facts, value.rpg);
};

const deadlineRequirements = (completion: Level0RunState['completion']): Level0DeadlineRequirement[] => {
  const missing: Level0DeadlineRequirement[] = [];
  if (!completion.medkitsReturned) missing.push('medkits-returned');
  if (!completion.transitValidated) missing.push('transit-validated');
  return missing;
};

const isEpisodeProgress = (value: unknown): boolean =>
  isRecord(value) && hasExactKeys(value, ['historyRecorded','conversation','extractionSeconds','latchDuration','routeKnown','patrolKnown','directlyObserved','wasDetected','recoveries','interruptions','attempt']) &&
  (value.conversation === null || value.conversation === 'operation') &&
  isFiniteNumber(value.latchDuration) && Object.values(LATCH_SECONDS).some(seconds => seconds === value.latchDuration) &&
  (value.extractionSeconds === null || (isFiniteNumber(value.extractionSeconds) && value.extractionSeconds >= 0 && value.extractionSeconds < value.latchDuration)) &&
  ['historyRecorded','routeKnown','patrolKnown','directlyObserved','wasDetected'].every(key => typeof value[key] === 'boolean') &&
  ['recoveries','interruptions','attempt'].every(key => isFiniteNumber(value[key]) && Number.isInteger(value[key]) && value[key] >= (key === 'attempt' ? 1 : 0));

const isSecurityTarget = (value: unknown, zone: EpisodeZoneId): boolean =>
  value === null || (isWorldPoint(value) && zoneWalkable(zone, value, .22, true, true));

const isEpisodeSecurity = (value: unknown, zone: EpisodeZoneId = 'street'): boolean =>
  isRecord(value) && hasAllowedKeys(value, ['mode','patrolSeconds','facing','lastSeen','searchRemaining','recoverySeconds'],
    ['lastReportBeforeSound']) &&
  ['patrol','investigate','return'].includes(String(value.mode)) &&
  isFiniteNumber(value.patrolSeconds) && value.patrolSeconds >= 0 && value.patrolSeconds < (zone === 'warehouse' ? WAREHOUSE_PATROL_SECONDS : EPISODE_PATROL_CYCLE_SECONDS) &&
  isNormalizedFacing(value.facing) && isSecurityTarget(value.lastSeen, zone) &&
  (value.lastReportBeforeSound === undefined || (value.mode === 'investigate' && isSecurityTarget(value.lastReportBeforeSound, zone))) &&
  (value.mode !== 'investigate' || value.lastSeen !== null) &&
  isFiniteNumber(value.searchRemaining) && value.searchRemaining >= 0 && value.searchRemaining <= Math.max(EPISODE_SEARCH_SECONDS, BREAKER_BLACKOUT_SECONDS) &&
  isFiniteNumber(value.recoverySeconds) && value.recoverySeconds >= 0 && value.recoverySeconds < EPISODE_PURSUIT_RECOVERY_SECONDS;

const isCameraExposure = (value: unknown): boolean =>
  isRecord(value) && Object.entries(value).every(([id, time]) =>
    (id === WAREHOUSE_CAMERA.id || LOGISTICS_CAMERAS.some(camera => camera.id === id)) && isRecord(time) && hasExactKeys(time, ['tamper', 'theft']) &&
    isFiniteNumber(time.tamper) && isFiniteNumber(time.theft) && time.theft >= 0 && time.theft <= time.tamper);

const isHidzuNetwork = (value: unknown):boolean => isRecord(value) &&
  hasExactKeys(value,['blending','verificationSeconds','verificationOrigin','verificationState','concern','confirmation','exposureSeconds','cameraExposure','closeGuardSeconds','witnessedSource','discoveredCameraIds','needlePosition','needleMode','needleTimer','needleVerified','escapeGrace','sightings']) &&
  typeof value.blending==='boolean' && (value.verificationSeconds===null || isFiniteNumber(value.verificationSeconds) && value.verificationSeconds>=0 && value.verificationSeconds<3) &&
  (value.verificationOrigin===null || isWorldPoint(value.verificationOrigin)) && ['unused','processing','accepted','manual_review','incomplete'].includes(String(value.verificationState)) &&
  isCameraExposure(value.cameraExposure) &&
  ['concern','confirmation','exposureSeconds','closeGuardSeconds','needleTimer','escapeGrace'].every(key=>isFiniteNumber(value[key]) && Number(value[key])>=0) && Number(value.concern)<=100 &&
  (value.witnessedSource===null || isNonEmptyString(value.witnessedSource)) && isUniqueStringArray(value.discoveredCameraIds) &&
  isWorldPoint(value.needlePosition) && ['patrol','dispatch','verify','search'].includes(String(value.needleMode)) && typeof value.needleVerified==='boolean' &&
  Array.isArray(value.sightings) && value.sightings.every(s=>isRecord(s)&&hasExactKeys(s,['position','elapsed','source'])&&isWorldPoint(s.position)&&isFiniteNumber(s.elapsed)&&s.elapsed>=0&&isNonEmptyString(s.source));

const isTerminalAccess = (value: unknown): boolean =>
  isRecord(value) && hasExactKeys(value, ['action', 'withClue', 'seconds']) &&
  (value.action === 'loop' || value.action === 'wipe') && typeof value.withClue === 'boolean' &&
  isFiniteNumber(value.seconds) && value.seconds >= 0 && value.seconds < terminalAccessSeconds(value.action, value.withClue);

const isHidzuOperation = (value: unknown): boolean =>
  isRecord(value) && hasExactKeys(value, ['untaggedCueShown','livingEyesWitnessed','network','version','revision','node','accepted','departed','publicAuthorized','medkits','evidence','cameraHistory','cameraUntil','terminalAccess','borrowedNameState','route','peakNetwork','peakParanoia','interceptions','completedMinute','events']) &&
  typeof value.untaggedCueShown === 'boolean' &&
  typeof value.livingEyesWitnessed === 'boolean' &&
  isHidzuNetwork(value.network) && value.version === 1 && isIntegerInRange(value.revision,0,Number.MAX_SAFE_INTEGER) &&
  (value.node === null || (OPERATION_NODES as readonly string[]).includes(String(value.node))) &&
  ['accepted','departed','publicAuthorized','medkits'].every(key=>typeof value[key] === 'boolean') &&
  ['unknown','naila_warning','manifest_recognized','manifest_copied'].includes(String(value.evidence)) &&
  ['unused','clean','traced'].includes(String(value.cameraHistory)) &&
  isFiniteNumber(value.cameraUntil) && value.cameraUntil >= 0 &&
  ['unused','signed_in','traced_to_ban','wiped_clean'].includes(String(value.borrowedNameState)) &&
  (value.terminalAccess === null || isTerminalAccess(value.terminalAccess)) &&
  ['unentered','public','service'].includes(String(value.route)) &&
  ['clear','suspicious','pursuit'].includes(String(value.peakNetwork)) && isIntegerInRange(value.peakParanoia,0,100) &&
  isIntegerInRange(value.interceptions,0,Number.MAX_SAFE_INTEGER) &&
  (value.completedMinute === null || isFiniteNumber(value.completedMinute) && value.completedMinute >= 0 && value.completedMinute < 1440) &&
  Array.isArray(value.events) && value.events.every(event=>isRecord(event) && hasExactKeys(event,['id','minute','detail']) && isNonEmptyString(event.id) && isFiniteNumber(event.minute) && event.minute >= 0 && isNonEmptyString(event.detail));

const isTacticalState = (value: unknown, zone: EpisodeZoneId): value is TacticalState => {
  if (!isRecord(value) || !hasExactKeys(value, ['stance', 'inCover', 'umbrellaOwned', 'umbrellaOpen', 'activeDistraction'])) return false;
  const active = value.activeDistraction;
  return (value.stance === 'walk' || value.stance === 'sneak') &&
    typeof value.inCover === 'boolean' && (!value.inCover || value.stance === 'sneak') &&
    typeof value.umbrellaOwned === 'boolean' && typeof value.umbrellaOpen === 'boolean' &&
    (!value.umbrellaOpen || (value.umbrellaOwned && zone === 'street')) &&
    (active === null || (isRecord(active) && hasExactKeys(active, ['source', 'position', 'remaining', 'radius']) &&
      active.source === 'breaker' && zone === 'warehouse' &&
      isWorldPoint(active.position) && zoneWalkable(zone, active.position, .15, true, true) &&
      isFiniteNumber(active.remaining) && active.remaining > 0 && active.remaining <= BREAKER_BLACKOUT_SECONDS &&
      active.radius === DISTRACTION_VISUAL_RADIUS));
};

const isWarehouse = (value: unknown): boolean => isRecord(value) &&
  hasExactKeys(value, ['guardPosition','security','breakerBlackoutUntil','breakerCooldownUntil','breakerUses','emergencyExitSpillUntil','enteredVia']) &&
  isWorldPoint(value.guardPosition) && warehouseWalkable(value.guardPosition) && isEpisodeSecurity(value.security, 'warehouse') &&
  (value.enteredVia === null || value.enteredVia === 'public' || value.enteredVia === 'service') &&
  isIntegerInRange(value.breakerUses, 0, Number.MAX_SAFE_INTEGER) &&
  ['breakerBlackoutUntil','breakerCooldownUntil','emergencyExitSpillUntil'].every(k => isFiniteNumber(value[k]) && value[k] >= 0);

const isHidzuEpisode = (value: unknown): value is HidzuEpisodeState =>
  isRecord(value) && value.version === HIDZU_EPISODE_VERSION &&
  hasExactKeys(value, ['version','phase','position','facing','suspicion','elapsed','contactSpoken','gateChecked','feedback','guardPosition', 'progress','security','operation','tactical','zone','warehouse']) &&
  (value.zone === 'street' || value.zone === 'warehouse') && isWarehouse(value.warehouse) &&
  isTacticalState(value.tactical, value.zone) && isHidzuOperation(value.operation) &&
  isEpisodeProgress(value.progress) &&
  (isEpisodeSecurity(value.security) && isWorldPoint(value.guardPosition) && episodeWalkable(value.guardPosition, .22, true, true) && onApron(value.guardPosition)) &&
  ['approach','infiltrate','return','complete','captured'].includes(String(value.phase)) &&
  isWorldPoint(value.position) && zoneWalkable(value.zone, value.position,.22,true,true) && isNormalizedFacing(value.facing) &&
  isFiniteNumber(value.suspicion) && value.suspicion >= 0 && value.suspicion <= 100 &&
  isFiniteNumber(value.elapsed) && value.elapsed >= 0 &&
  typeof value.contactSpoken === 'boolean' && typeof value.gateChecked === 'boolean' &&
  isNonEmptyString(value.feedback) && isWorldPoint(value.guardPosition);

const isLevel0RunState = (value: unknown): value is Level0RunState => {
  const keys = [...RUN_KEYS, 'hidzuEpisode'];
  if (!isRecord(value) || !hasExactKeys(value, keys) ||
    !hasSharedFields(value) ||
    !isUniqueStringArray(value.failureMissingRequirements)) return false;
  const failed = value.mission === 'L0_FAILED';
  const failureCause = value.failureCause;
  const clock = value.worldClock as Level0RunState['worldClock'];
  const completion = value.completion as Level0RunState['completion'];
  const expectedMissing = deadlineRequirements(completion);
  if (!failed) {
    return failureCause === null && value.failureSourceId === null &&
      value.failureMissingRequirements.length === 0 &&
      !(clock.deadlineReached && expectedMissing.length > 0) && Number(value.paranoia) < 100;
  }
  if (!isNonEmptyString(value.failureSourceId) || !clock.pauseOwners.includes('failure')) return false;
  if (failureCause === 'failure.breakdown') {
    const events = (value.rpg as Level0RunState['rpg']).paranoiaEvents;
    return Number(value.paranoia) === 100 && value.failureMissingRequirements.length === 0 &&
      events[events.length - 1]?.sourceId === value.failureSourceId;
  }
  if (failureCause === 'failure.deadline') {
    return clock.deadlineReached && value.failureSourceId === 'clock.deadline' &&
      JSON.stringify(value.failureMissingRequirements) === JSON.stringify(expectedMissing) &&
      expectedMissing.length > 0;
  }
  return failureCause === 'failure.capture' && value.failureMissingRequirements.length === 0;
};

const isOperationAttemptBaseline = (value: unknown): value is OperationAttemptBaseline => {
  if (!isRecord(value) || !hasExactKeys(value, [...BASELINE_KEYS,'hidzuEpisode']) || !hasSharedFields(value) ||
    value.mission !== 'L0_OPERATION_DEPARTED' ||
    !isFiniteNumber(value.createdAtWorldMinute) ||
    value.createdAtWorldMinute !== (value.worldClock as Record<string, unknown>).currentMinute ||
    (value.safehouse as Record<string, unknown>).operationAttemptBaselineCreated !== true) return false;
  return isHidzuEpisode(value.hidzuEpisode) && value.hidzuEpisode.operation?.departed === true;
};

const normalizeBaseline = (baseline: OperationAttemptBaseline): OperationAttemptBaseline => {
  const snapshot = JSON.parse(JSON.stringify(baseline)) as OperationAttemptBaseline;
  if (snapshot.hidzuEpisode) snapshot.hidzuEpisode = resumeHidzuEpisode(snapshot.hidzuEpisode);
  snapshot.worldClock.pauseOwners = [];
  return snapshot;
};

// A migrated field can appear last in an older snapshot. Compare JSON values
// independently of object key order, preserving the order of events and other arrays.
const baselineSignature = (baseline: OperationAttemptBaseline): string =>
  JSON.stringify(baseline, (_key, value: unknown) =>
    isRecord(value) ? Object.fromEntries(Object.keys(value).sort().map(key => [key, value[key]])) : value);

const projectBaselineFromRun = (run: Level0RunState): OperationAttemptBaseline => ({
  hidzuEpisode: run.hidzuEpisode,
  schemaVersion: run.schemaVersion,
  contentVersions: run.contentVersions,
  sessionId: run.sessionId,
  createdAtWorldMinute: run.worldClock.currentMinute,
  identity: run.identity,
  abilities: run.abilities,
  rpg: run.rpg,
  paranoia: run.paranoia,
  worldClock: run.worldClock,
  mission: run.mission,
  objectives: run.objectives,
  facts: run.facts,
  mapKnowledge: run.mapKnowledge,
  contacts: run.contacts,
  safehouse: run.safehouse,
  recovery: run.recovery,
  surveillance: run.surveillance,
  player: run.player,
  runtimeGeneration: run.runtimeGeneration,
  completion: run.completion,
});

// Legacy v3 token schema limits, retained strictly for validating saves made before token removal.
const LEGACY_INITIAL_DISTRACTIONS = 3;
const LEGACY_DISTRACTION_COOLDOWN_SECONDS = 2.5;
const LEGACY_DISTRACTION_DURATION_SECONDS = 7;

const migrateLegacySecurityField = (security: unknown, zone: EpisodeZoneId): boolean => {
  if (!isRecord(security) || !('lastReportBeforeToken' in security)) return true;
  if ('lastReportBeforeSound' in security) return false;
  if (security.mode !== 'investigate' || !isSecurityTarget(security.lastReportBeforeToken, zone)) return false;
  security.lastReportBeforeSound = security.lastReportBeforeToken;
  delete security.lastReportBeforeToken;
  return true;
};

const migrateLegacyEpisodeFields = (episode: Record<string, unknown>): boolean => {
  episode.zone ??= 'street';
  if (episode.zone !== 'street' && episode.zone !== 'warehouse') return false;
  const zone: EpisodeZoneId = episode.zone;
  if (!isRecord(episode.warehouse)) episode.warehouse = createInitialWarehouseState();
  const tactical = episode.tactical;
  if (isRecord(tactical)) {
    if ('distractionsLeft' in tactical) {
      if (!isIntegerInRange(tactical.distractionsLeft, 0, LEGACY_INITIAL_DISTRACTIONS)) return false;
      delete tactical.distractionsLeft;
    }
    if ('distractionCooldown' in tactical) {
      if (!isFiniteNumber(tactical.distractionCooldown) ||
          tactical.distractionCooldown < 0 ||
          tactical.distractionCooldown > LEGACY_DISTRACTION_COOLDOWN_SECONDS) return false;
      delete tactical.distractionCooldown;
    }
    const active = tactical.activeDistraction;
    if (isRecord(active) && active.source === 'token') {
      if (!hasExactKeys(active, ['source', 'position', 'remaining', 'radius']) ||
          !isWorldPoint(active.position) || !zoneWalkable(zone, active.position, .15, true, true) ||
          !isFiniteNumber(active.remaining) || active.remaining <= 0 ||
          active.remaining > LEGACY_DISTRACTION_DURATION_SECONDS ||
          active.radius !== DISTRACTION_VISUAL_RADIUS) return false;
      tactical.activeDistraction = null;
    }
  } else episode.tactical = createInitialTacticalState();
  if (!migrateLegacySecurityField(episode.security, 'street')) return false;
  if (isRecord(episode.warehouse) && !migrateLegacySecurityField(episode.warehouse.security, 'warehouse')) return false;
  if (isRecord(episode.operation)) {
    if (!('untaggedCueShown' in episode.operation)) episode.operation.untaggedCueShown = false;
    episode.operation.livingEyesWitnessed ??= false;
  }
  return true;
};

const decodeEnvelope = <T>(
  raw: string | null,
  expectedKind: Level0PersistenceEnvelope<T>['kind'],
  payloadGuard: (value: unknown) => value is T,
  normalize: (payload: T) => T
): DecodeResult<T> => {
  if (raw === null) return { status: 'absent' };
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { status: 'incompatible', reason: 'malformed' };
  }
  if (!isRecord(parsed) || parsed.kind !== expectedKind || !isFiniteNumber(parsed.timestamp)) {
    return { status: 'incompatible', reason: 'malformed' };
  }
  if (parsed.schemaVersion !== LEVEL0_RUN_SCHEMA_VERSION) {
    return { status: 'incompatible', reason: 'schema-version' };
  }
  if (!hasCurrentContentVersions(parsed.contentVersions)) {
    return { status: 'incompatible', reason: 'content-version' };
  }
  // Both save kinds share the same validated episode upgrades before strict validation.
  const episode = isRecord(parsed.payload) ? parsed.payload.hidzuEpisode : null;
  if (isRecord(episode) && isRecord(episode.operation)) {
    if (!migrateLegacyEpisodeFields(episode)) return { status: 'incompatible', reason: 'payload' };
  }
  if (!payloadGuard(parsed.payload)) return { status: 'incompatible', reason: 'payload' };
  return {
    status: 'compatible',
    envelope: {
      kind: expectedKind,
      schemaVersion: LEVEL0_RUN_SCHEMA_VERSION,
      contentVersions: { ...LEVEL0_CONTENT_VERSIONS },
      timestamp: parsed.timestamp,
      payload: normalize(parsed.payload),
    },
  };
};

const serializeEnvelope = <T>(
  kind: Level0PersistenceEnvelope<T>['kind'],
  payload: T,
  timestamp: number
): string => JSON.stringify({
  kind,
  schemaVersion: LEVEL0_RUN_SCHEMA_VERSION,
  contentVersions: { ...LEVEL0_CONTENT_VERSIONS },
  timestamp,
  payload,
});

export const decodeLevel0Autosave = (raw: string | null): DecodeResult<Level0RunState> =>
  decodeEnvelope(raw, 'autosave', isLevel0RunState, normalizeLevel0RunForHydration);

export const writeLevel0Autosave = (
  storage: Storage,
  run: Level0RunState,
  timestamp = Date.now()
): void => {
  if (!isLevel0RunState(run)) {
    throw new Error('Refusing to persist an invalid Level 0 autosave payload');
  }
  storage.setItem(
    LEVEL0_AUTOSAVE_KEY,
    serializeEnvelope('autosave', normalizeLevel0RunForHydration(run), timestamp)
  );
};

export const writeLevel0DepartureTransaction = (
  storage: Storage,
  departedRun: Level0RunState,
  baseline: OperationAttemptBaseline,
  timestamp = Date.now()
): DepartureTransactionResult => {
  if (!isLevel0RunState(departedRun) || !isOperationAttemptBaseline(baseline)) {
    throw new Error('Refusing to persist an invalid Level 0 departure transaction');
  }
  if (departedRun.sessionId !== baseline.sessionId) {
    return { status: 'conflict', reason: 'baseline-session' };
  }
  const normalizedRun = normalizeLevel0RunForHydration(departedRun);
  const normalizedBaseline = normalizeBaseline(baseline);
  const signature = baselineSignature(normalizedBaseline);
  const expected = normalizeBaseline(projectBaselineFromRun(normalizedRun));
  if (signature !== baselineSignature(expected)) {
    return { status: 'conflict', reason: 'baseline-state' };
  }
  const existingBytes = storage.getItem(LEVEL0_ATTEMPT_BASELINE_KEY);
  let wroteBaseline = false;
  let status: DepartureTransactionResult['status'] = 'written';
  if (existingBytes !== null) {
    const existing = decodeEnvelope(
      existingBytes,
      'operation-attempt-baseline',
      isOperationAttemptBaseline,
      normalizeBaseline
    );
    if (existing.status !== 'compatible') {
      return { status: 'conflict', reason: 'baseline-payload' };
    }
    if (existing.envelope.payload.sessionId !== normalizedBaseline.sessionId) {
      return { status: 'conflict', reason: 'baseline-session' };
    }
    if (baselineSignature(existing.envelope.payload) !== signature) {
      return { status: 'conflict', reason: 'baseline-state' };
    }
    status = 'reused';
  } else {
    storage.setItem(
      LEVEL0_ATTEMPT_BASELINE_KEY,
      serializeEnvelope('operation-attempt-baseline', normalizedBaseline, timestamp)
    );
    wroteBaseline = true;
  }
  try {
    storage.setItem(
      LEVEL0_AUTOSAVE_KEY,
      serializeEnvelope('autosave', normalizedRun, timestamp)
    );
  } catch (error) {
    if (wroteBaseline) storage.removeItem(LEVEL0_ATTEMPT_BASELINE_KEY);
    throw error;
  }
  return { status };
};

export const readLevel0OperationAttemptBaseline = (
  storage: Storage
): DecodeResult<OperationAttemptBaseline> => decodeEnvelope(
  storage.getItem(LEVEL0_ATTEMPT_BASELINE_KEY),
  'operation-attempt-baseline',
  isOperationAttemptBaseline,
  normalizeBaseline
);

export const readLevel0Autosave = (storage: Storage): DecodeResult<Level0RunState> =>
  decodeLevel0Autosave(storage.getItem(LEVEL0_AUTOSAVE_KEY));

export const clearLevel0Persistence = (storage: Storage): void => {
  storage.removeItem(LEVEL0_AUTOSAVE_KEY);
  storage.removeItem(LEVEL0_ATTEMPT_BASELINE_KEY);
};
