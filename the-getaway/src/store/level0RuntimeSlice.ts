import { interactOperation, syncOperation, createHidzuOperation, setOperationNode, type OperationNode, type OperationAnchor } from '../game/level0/episode/hidzuOperation';
import { chooseLevel0DialogueOption } from '../game/level0/episode/dialogueGraphActions';
import { applyEveningClockRules } from '../game/level0/episode/eveningTimetable';
import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { HidzuEpisodeState } from '../game/level0/episode/hidzuEpisode';
import { LEVEL0_LAYOUT_CONTRACT } from '../content/levels/level0/layoutContract';
import type { WorldPoint } from '../game/level0/layout/types';
import { applyLevel0ParanoiaEffect, PARANOIA_CHANGE } from '../game/level0/rpg/paranoia';
import {
  applySafehouseResearch,
  applySafehouseRest,
  applySafehouseWait,
  createInitialLevel0RunState,
  normalizeLevel0RunForHydration,
  restartLevel0Attempt,
} from '../game/level0/runtime/safehouse';
import type {
  Level0CoverId,
  Level0ResearchOptionId,
  Level0RunState,
  OperationAttemptBaseline,
  PauseOwner,
  SafehouseActionId,
} from '../game/level0/runtime/types';
import {
  acquirePauseOwner,
  advanceWorldClock,
  jumpWorldClockMinutes,
  releasePauseOwner,
} from '../game/level0/runtime/worldClock';
import type { Level0StageMomentId } from '../game/level0/city/streetMoments';
import type { WorldClockEvent } from '../game/level0/runtime/worldClock';

export interface Level0RuntimeState {
  status: 'idle' | 'active';
  run: Level0RunState | null;
  feedbackId: string | null;
  feedbackParanoiaEventIds: string[];
  clockEventIds: string[];
  sceneRevision: number;
}

export const initialLevel0RuntimeState: Level0RuntimeState = {
  status: 'idle',
  run: null,
  feedbackId: null,
  feedbackParanoiaEventIds: [],
  clockEventIds: [],
  sceneRevision: 0,
};

const safehouseBoundary = LEVEL0_LAYOUT_CONTRACT.anchors.find(
  (anchor) => anchor.id === 'safehouse.boundary'
);

if (!safehouseBoundary) throw new Error('Level 0 layout requires safehouse.boundary');

const isInsideSafehouseBoundary = (position: WorldPoint): boolean => Math.hypot(
  position.x - safehouseBoundary.position.x,
  position.y - safehouseBoundary.position.y
) <= safehouseBoundary.radius;

const applyClockFailure = (run: Level0RunState, events: WorldClockEvent[]): Level0RunState => {
  const deadline = events.find((event) => event.kind === 'deadline-failure');
  if (!deadline || deadline.kind !== 'deadline-failure') return run;
  return {
    ...run,
    worldClock: acquirePauseOwner(run.worldClock, 'failure'),
    mission: 'L0_FAILED',
    failureCause: 'failure.deadline',
    failureSourceId: 'clock.deadline',
    failureMissingRequirements: [...deadline.missing],
  };
};

const level0RuntimeSlice = createSlice({
  name: 'level0Runtime',
  initialState: initialLevel0RuntimeState,
  reducers: {
    openHidzuOperation: (state, action: PayloadAction<OperationNode>) => { if (state.run?.hidzuEpisode?.operation) state.run = setOperationNode(state.run, action.payload); },
    initializeHidzuOperation: (state) => {
      if (!state.run) return;
      state.run = syncOperation(state.run, createHidzuOperation());
      state.feedbackId = 'operation.intro';
    },
    interactHidzuOperation: (state, action: PayloadAction<OperationAnchor | undefined>) => {
      if (!state.run) return;
      const priorFeedback = state.run.hidzuEpisode?.feedback;
      const priorRevision = state.run.hidzuEpisode?.operation.revision;
      state.run = interactOperation(state.run, action.payload);
      const nextFeedback = state.run.hidzuEpisode?.feedback ?? null;
      const changed = nextFeedback !== priorFeedback ||
        state.run.hidzuEpisode?.operation.revision !== priorRevision;
      if (changed && nextFeedback) {
        state.feedbackId = nextFeedback;
        if (nextFeedback.startsWith('terrace.')) {
          state.feedbackParanoiaEventIds = [];
        }
      }
    },
    chooseHidzuOperation: (state, action: PayloadAction<string>) => {
      if (state.run) {
        const priorEvents=state.run.rpg.paranoiaEvents.length;
        state.run = chooseLevel0DialogueOption(state.run, action.payload);
        state.feedbackId = state.run.hidzuEpisode?.feedback ?? null;
        // The escape instruction is the required dock response; the Paranoia
        // events remain in the run and the top meter still reflects their cost.
        state.feedbackParanoiaEventIds = state.feedbackId === 'operation.escape' ? []
          : state.run.rpg.paranoiaEvents.slice(priorEvents).map(event=>event.eventId);
      }
    },
    setHidzuEpisodeState: (state, action: PayloadAction<HidzuEpisodeState>) => {
      if (!state.run) return;
      const episode = action.payload;
      const priorEvents=state.run.rpg.paranoiaEvents.length;
      const priorExposure=state.run.hidzuEpisode?.operation?.network.exposureSeconds??0;
      state.run = syncOperation(state.run, episode);
      const samples=Math.floor(episode.operation.network.exposureSeconds)-Math.floor(priorExposure);
      if(samples>0){
        const pressure=applyLevel0ParanoiaEffect(state.run,{eventId:`surveillance.exposure.v2.${Math.floor(episode.operation.network.exposureSeconds)}`,amount:samples*PARANOIA_CHANGE.exposurePerSecond,sourceId:episode.operation.network.witnessedSource??'security.human',feedbackId:'paranoia.surveillance'});
        state.run=pressure.run;
      }
      const eventIds=state.run.rpg.paranoiaEvents.slice(priorEvents).map(event=>event.eventId);
      // Keep the instruction readable during the existing breakaway window.
      // No new timer: movement, observation and Paranoia continue normally.
      const showingEscape = state.feedbackId === 'operation.escape'
        && episode.operation.network.escapeGrace > 0
        && state.run.mission !== 'L0_FAILED';
      if (!showingEscape) {
        if(eventIds.length)state.feedbackParanoiaEventIds=eventIds;
        state.feedbackId = state.run.hidzuEpisode?.feedback ?? null;
      }
    },
    initializeLevel0Run: (
      _state,
      action: PayloadAction<{ sessionId: string; coverId: Level0CoverId }>
    ): Level0RuntimeState => ({
      status: 'active',
      run: createInitialLevel0RunState(action.payload.sessionId, action.payload.coverId),
      feedbackId: null,
      feedbackParanoiaEventIds: [],
      clockEventIds: [],
      sceneRevision: 1,
    }),
    hydrateLevel0Run: (
      _state,
      action: PayloadAction<Level0RunState>
    ): Level0RuntimeState => ({
      status: 'active',
      run: normalizeLevel0RunForHydration(action.payload),
      feedbackId: null,
      feedbackParanoiaEventIds: [],
      clockEventIds: [],
      sceneRevision: 1,
    }),
    clearLevel0Run: () => initialLevel0RuntimeState,
    acquireLevel0Pause: (state, action: PayloadAction<PauseOwner>) => {
      if (!state.run) return;
      state.run.worldClock = acquirePauseOwner(state.run.worldClock, action.payload);
    },
    releaseLevel0Pause: (state, action: PayloadAction<PauseOwner>) => {
      if (!state.run) return;
      state.run.worldClock = releasePauseOwner(state.run.worldClock, action.payload);
    },
    advanceLevel0Clock: (
      state,
      action: PayloadAction<{ realDeltaMilliseconds: number }>
    ) => {
      if (!state.run || state.run.hidzuEpisode?.phase === 'complete' || state.run.hidzuEpisode?.phase === 'captured' || state.run.mission === 'L0_FAILED' || state.run.mission === 'L0_COMPLETE') {
        return;
      }
      const previousMinute=state.run.worldClock.currentMinute;
      const priorEvents=state.run.rpg.paranoiaEvents.length;
      const result = advanceWorldClock(state.run.worldClock, {
        realMilliseconds: action.payload.realDeltaMilliseconds,
        activeExploration: true,
        completion: state.run.completion,
      });
      state.run.worldClock = result.state;
      state.run=applyEveningClockRules(state.run,previousMinute);
      const eventIds=state.run.rpg.paranoiaEvents.slice(priorEvents).map(event=>event.eventId);
      if(eventIds.length)state.feedbackParanoiaEventIds=eventIds;
      state.clockEventIds = result.events.map((event) => event.id);
      state.run = applyClockFailure(state.run, result.events);
    },
    level0StageMomentOpened: (state, action: PayloadAction<Level0StageMomentId>) => {
      if (!state.run || !action.payload) return;
      state.run.worldClock = acquirePauseOwner(state.run.worldClock, 'stage');
    },
    level0StageMomentClosed: (state) => {
      if (!state.run) return;
      state.run.worldClock = releasePauseOwner(state.run.worldClock, 'stage');
    },
    // Development only: the dev clock (`game/level0/dev/level0DevClock.ts`) is the sole caller.
    level0DevClockJumped: (state, action: PayloadAction<{ minutes: number }>) => {
      if (!state.run) return;
      const previousMinute=state.run.worldClock.currentMinute;
      const priorEvents=state.run.rpg.paranoiaEvents.length;
      const result = jumpWorldClockMinutes(
        state.run.worldClock,
        action.payload.minutes,
        state.run.completion
      );
      state.run.worldClock = result.state;
      state.run=applyEveningClockRules(state.run,previousMinute);
      const eventIds=state.run.rpg.paranoiaEvents.slice(priorEvents).map(event=>event.eventId);
      if(eventIds.length)state.feedbackParanoiaEventIds=eventIds;
      state.clockEventIds = result.events.map((event) => event.id);
      state.run = applyClockFailure(state.run, result.events);
    },
    syncLevel0PlayerCheckpoint: (
      state,
      action: PayloadAction<{ position: WorldPoint; facing: WorldPoint }>
    ) => {
      if (!state.run) return;
      state.run.player = {
        position: { ...action.payload.position },
        facing: { ...action.payload.facing },
      };
      state.run.safehouse.insideBoundary = isInsideSafehouseBoundary(action.payload.position);
    },
    setLevel0Feedback: (state, action: PayloadAction<string | null>) => {
      state.feedbackId = action.payload;
      state.feedbackParanoiaEventIds = [];
    },
    applyLevel0SafehouseAction: (state, action: PayloadAction<SafehouseActionId>) => {
      if (!state.run) return;
      const eventCount = state.run.rpg.paranoiaEvents.length;
      const result = action.payload === 'wait'
        ? applySafehouseWait(state.run)
        : action.payload === 'rest'
          ? applySafehouseRest(state.run)
          : null;
      if (!result) {
        state.feedbackId = `safehouse.action.${action.payload}.not_implemented`;
        state.feedbackParanoiaEventIds = [];
        return;
      }
      state.run = result.run;
      state.clockEventIds = result.clockEventIds;
      state.feedbackParanoiaEventIds = result.applied
        ? result.run.rpg.paranoiaEvents.slice(eventCount).map((event) => event.eventId)
        : [];
      state.feedbackId = state.feedbackParanoiaEventIds.length > 0
        ? null
        : result.applied
          ? `safehouse.action.${action.payload}.applied`
          : result.blockedReasonId ?? 'safehouse.blocked';
    },
    researchLevel0Ability: (state, action: PayloadAction<Level0ResearchOptionId>) => {
      if (!state.run) return;
      const result = applySafehouseResearch(state.run, action.payload);
      state.run = result.run;
      state.clockEventIds = result.clockEventIds;
      state.feedbackParanoiaEventIds = [];
      state.feedbackId = result.applied
        ? 'research.applied'
        : result.blockedReasonId ?? 'research.blocked';
    },
    commitLevel0Departure: (state, action: PayloadAction<Level0RunState>) => {
      const contact = state.run?.hidzuEpisode?.operation.node;
      // The stored checkpoint is on the street. Let the player finish reading
      // the current contact’s reply after automatic departure.
      state.run = contact === 'brant' || contact === 'naila'
        ? setOperationNode(action.payload, contact)
        : action.payload;
      state.feedbackId = 'safehouse.departure.complete';
      state.feedbackParanoiaEventIds = [];
      state.clockEventIds = [];
      state.sceneRevision += 1;
    },
    restartAttempt: (state, action: PayloadAction<OperationAttemptBaseline>) => {
      state.status = 'active';
      state.run = restartLevel0Attempt(action.payload);
      state.feedbackId = 'restart_attempt.restored';
      state.feedbackParanoiaEventIds = [];
      state.clockEventIds = [];
      state.sceneRevision += 1;
    },
  },
});

export const {
  openHidzuOperation, initializeHidzuOperation, interactHidzuOperation, chooseHidzuOperation,
  setHidzuEpisodeState,
  acquireLevel0Pause,
  advanceLevel0Clock,
  applyLevel0SafehouseAction,
  clearLevel0Run,
  commitLevel0Departure,
  hydrateLevel0Run,
  initializeLevel0Run,
  level0DevClockJumped,
  level0StageMomentClosed,
  level0StageMomentOpened,
  releaseLevel0Pause,
  researchLevel0Ability,
  restartAttempt,
  setLevel0Feedback,
  syncLevel0PlayerCheckpoint,
} = level0RuntimeSlice.actions;

export default level0RuntimeSlice.reducer;
