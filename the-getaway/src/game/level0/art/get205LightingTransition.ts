import type { Level0LightingState } from './types';

export const GET205_LIGHTING_DIAGNOSTIC_EVENT =
  'level0:get205-lighting-diagnostic';

export interface Get205LightingTransitionContract {
  readonly crossfadeMilliseconds: number;
  readonly phaseBoundaryMinutes: {
    readonly 'blue-hour': number;
    readonly curfew: number;
  };
  readonly prefetchMinutes: {
    readonly 'blue-hour': number;
    readonly curfew: number;
  };
}

export interface Get205LightingDiagnostic {
  readonly kind: 'load-failed' | 'transition-failed';
  readonly state: Level0LightingState;
  readonly generation: number;
  readonly error: unknown;
}

export interface Get205LightingAdapter<Set> {
  loadState(state: Level0LightingState, generation: number): Promise<Set>;
  crossfade(
    from: Set,
    to: Set,
    milliseconds: number,
    generation: number
  ): Promise<void>;
  cancelCrossfade(from: Set, to: Set, generation: number): void;
  discardState(state: Level0LightingState, set: Set, generation: number): void;
  disposeState(state: Level0LightingState, set: Set): void;
  onDiagnostic(diagnostic: Get205LightingDiagnostic): void;
}

interface LoadEntry<Set> {
  readonly state: Level0LightingState;
  readonly generation: number;
  readonly requestKey: string;
  intent: 'prefetch' | 'target';
  set?: Set;
}

interface TransitionEntry<Set> {
  readonly fromState: Level0LightingState;
  readonly from: Set;
  readonly toState: Level0LightingState;
  readonly to: Set;
  readonly generation: number;
  readonly requestKey: string;
}

export interface Get205LightingTransitionSnapshot {
  readonly activeState: Level0LightingState;
  readonly desiredState: Level0LightingState;
  readonly preparedState: Level0LightingState | null;
  readonly transitionState: Level0LightingState | null;
  readonly generation: number;
}

const prefetchStateAt = (
  minute: number,
  phase: Level0LightingState,
  contract: Get205LightingTransitionContract
): Level0LightingState | null => {
  if (
    phase === 'dusk' &&
    minute >= contract.prefetchMinutes['blue-hour'] &&
    minute < contract.phaseBoundaryMinutes['blue-hour']
  ) {
    return 'blue-hour';
  }
  if (
    phase === 'blue-hour' &&
    minute >= contract.prefetchMinutes.curfew &&
    minute < contract.phaseBoundaryMinutes.curfew
  ) {
    return 'curfew';
  }
  return null;
};

export class Get205LightingTransitionController<Set> {
  private activeState: Level0LightingState;

  private activeSet: Set;

  private desiredState: Level0LightingState;

  private prepared: LoadEntry<Set> | null = null;

  private transitionEntry: TransitionEntry<Set> | null = null;

  private generation = 0;

  private failedRequestKey: string | null = null;

  private lastSynchronization: { minute: number; phase: Level0LightingState };

  private disposed = false;

  private readonly transitionContract: Get205LightingTransitionContract;

  private readonly adapter: Get205LightingAdapter<Set>;

  constructor(options: {
    initialState: Level0LightingState;
    initialSet: Set;
    transition: Get205LightingTransitionContract;
    adapter: Get205LightingAdapter<Set>;
  }) {
    this.activeState = options.initialState;
    this.activeSet = options.initialSet;
    this.desiredState = options.initialState;
    this.transitionContract = options.transition;
    this.adapter = options.adapter;
    this.lastSynchronization = { minute: 0, phase: options.initialState };
  }

  synchronize(input: { minute: number; phase: Level0LightingState }): void {
    if (this.disposed) return;
    this.lastSynchronization = input;
    this.desiredState = input.phase;
    const requestKey = this.requestKey(input);

    if (
      this.transitionEntry &&
      this.transitionEntry.toState !== this.desiredState
    ) {
      const transition = this.transitionEntry;
      this.transitionEntry = null;
      this.adapter.cancelCrossfade(
        transition.from,
        transition.to,
        transition.generation
      );
      if (this.prepared?.generation === transition.generation) {
        this.prepared = null;
      }
    }

    const prefetch = this.desiredState === this.activeState
      ? prefetchStateAt(input.minute, input.phase, this.transitionContract)
      : null;
    const neededState = this.desiredState !== this.activeState
      ? this.desiredState
      : prefetch;
    const intent: LoadEntry<Set>['intent'] = this.desiredState !== this.activeState
      ? 'target'
      : 'prefetch';

    if (this.transitionEntry) return;

    if (this.prepared && this.prepared.state !== neededState) {
      this.invalidatePrepared();
    }
    if (!neededState) return;

    if (this.prepared?.state === neededState) {
      this.prepared.intent = intent;
      if (intent === 'target' && this.prepared.set !== undefined) {
        this.beginTransition(this.prepared);
      }
      return;
    }
    if (this.failedRequestKey === requestKey) return;
    this.startLoad(neededState, intent, requestKey);
  }

  snapshot(): Get205LightingTransitionSnapshot {
    return {
      activeState: this.activeState,
      desiredState: this.desiredState,
      preparedState: this.prepared?.state ?? null,
      transitionState: this.transitionEntry?.toState ?? null,
      generation: this.generation,
    };
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    if (this.transitionEntry) {
      const transition = this.transitionEntry;
      this.transitionEntry = null;
      this.adapter.cancelCrossfade(
        transition.from,
        transition.to,
        transition.generation
      );
      if (this.prepared?.generation === transition.generation) {
        this.prepared = null;
      }
    }
    this.invalidatePrepared();
    this.adapter.disposeState(this.activeState, this.activeSet);
  }

  private requestKey(input: {
    minute: number;
    phase: Level0LightingState;
  }): string {
    return `${input.minute}:${input.phase}`;
  }

  private invalidatePrepared(): void {
    const prepared = this.prepared;
    this.prepared = null;
    if (prepared?.set !== undefined) {
      this.adapter.discardState(
        prepared.state,
        prepared.set,
        prepared.generation
      );
    }
  }

  private startLoad(
    state: Level0LightingState,
    intent: LoadEntry<Set>['intent'],
    requestKey: string
  ): void {
    const entry: LoadEntry<Set> = {
      state,
      generation: ++this.generation,
      requestKey,
      intent,
    };
    this.prepared = entry;
    void this.adapter.loadState(state, entry.generation).then((set) => {
      if (this.disposed || this.prepared !== entry) {
        this.adapter.discardState(state, set, entry.generation);
        return;
      }
      entry.set = set;
      if (entry.intent === 'target' && this.desiredState === state) {
        this.beginTransition(entry);
      }
    }).catch((error: unknown) => {
      if (this.disposed || this.prepared !== entry) return;
      this.prepared = null;
      this.failedRequestKey = this.requestKey(this.lastSynchronization);
      this.adapter.onDiagnostic({
        kind: 'load-failed',
        state,
        generation: entry.generation,
        error,
      });
    });
  }

  private beginTransition(entry: LoadEntry<Set>): void {
    if (
      entry.set === undefined ||
      this.prepared !== entry ||
      this.transitionEntry ||
      this.desiredState !== entry.state
    ) {
      return;
    }
    const transition: TransitionEntry<Set> = {
      fromState: this.activeState,
      from: this.activeSet,
      toState: entry.state,
      to: entry.set,
      generation: entry.generation,
      requestKey: this.requestKey(this.lastSynchronization),
    };
    this.transitionEntry = transition;
    void this.adapter.crossfade(
      transition.from,
      transition.to,
      this.transitionContract.crossfadeMilliseconds,
      transition.generation
    ).then(() => {
      if (this.disposed || this.transitionEntry !== transition) return;
      this.adapter.disposeState(transition.fromState, transition.from);
      this.activeState = transition.toState;
      this.activeSet = transition.to;
      this.transitionEntry = null;
      this.prepared = null;
      this.failedRequestKey = null;
      this.synchronize(this.lastSynchronization);
    }).catch((error: unknown) => {
      if (this.disposed || this.transitionEntry !== transition) return;
      this.transitionEntry = null;
      this.prepared = null;
      this.adapter.cancelCrossfade(
        transition.from,
        transition.to,
        transition.generation
      );
      this.failedRequestKey = this.requestKey(this.lastSynchronization);
      this.adapter.onDiagnostic({
        kind: 'transition-failed',
        state: transition.toState,
        generation: transition.generation,
        error,
      });
    });
  }
}
