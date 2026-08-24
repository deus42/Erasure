import {
  Get205LightingTransitionController,
  type Get205LightingAdapter,
} from '../get205LightingTransition';
import type { Level0LightingState } from '../types';

interface LightingSet {
  state: Level0LightingState;
  id: number;
}

interface Deferred<T> {
  promise: Promise<T>;
  resolve(value: T): void;
  reject(error: Error): void;
}

const deferred = <T>(): Deferred<T> => {
  let resolve!: (value: T) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
};

const flush = async (): Promise<void> => {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
};

const createHarness = () => {
  const loads: Array<{ state: Level0LightingState; generation: number; result: Deferred<LightingSet> }> = [];
  const crossfades: Array<{
    from: LightingSet;
    to: LightingSet;
    milliseconds: number;
    generation: number;
    result: Deferred<void>;
  }> = [];
  const cancelled: Array<{ from: LightingSet; to: LightingSet; generation: number }> = [];
  const discarded: LightingSet[] = [];
  const disposed: LightingSet[] = [];
  const diagnostics: string[] = [];
  const adapter: Get205LightingAdapter<LightingSet> = {
    loadState: (state, generation) => {
      const result = deferred<LightingSet>();
      loads.push({ state, generation, result });
      return result.promise;
    },
    crossfade: (from, to, milliseconds, generation) => {
      const result = deferred<void>();
      crossfades.push({ from, to, milliseconds, generation, result });
      return result.promise;
    },
    cancelCrossfade: (from, to, generation) => {
      cancelled.push({ from, to, generation });
    },
    discardState: (_state, set) => discarded.push(set),
    disposeState: (_state, set) => disposed.push(set),
    onDiagnostic: (diagnostic) => diagnostics.push(diagnostic.kind),
  };
  const initial = { state: 'dusk' as const, id: 0 };
  const controller = new Get205LightingTransitionController({
    initialState: 'dusk',
    initialSet: initial,
    transition: {
      crossfadeMilliseconds: 750,
      phaseBoundaryMinutes: { 'blue-hour': 1200, curfew: 1320 },
      prefetchMinutes: { 'blue-hour': 1190, curfew: 1310 },
    },
    adapter,
  });
  return {
    adapter,
    controller,
    initial,
    loads,
    crossfades,
    cancelled,
    discarded,
    disposed,
    diagnostics,
  };
};

describe('GET-205 lighting transition controller', () => {
  it('prefetches ten authored minutes early and crossfades for 750 ms at the boundary', async () => {
    const harness = createHarness();
    harness.controller.synchronize({ minute: 1189, phase: 'dusk' });
    expect(harness.loads).toHaveLength(0);
    harness.controller.synchronize({ minute: 1190, phase: 'dusk' });
    expect(harness.loads.map(({ state }) => state)).toEqual(['blue-hour']);
    const blue = { state: 'blue-hour' as const, id: 1 };
    harness.loads[0].result.resolve(blue);
    await flush();
    expect(harness.controller.snapshot()).toMatchObject({
      activeState: 'dusk',
      preparedState: 'blue-hour',
      transitionState: null,
    });

    harness.controller.synchronize({ minute: 1200, phase: 'blue-hour' });
    expect(harness.crossfades[0]).toMatchObject({
      from: harness.initial,
      to: blue,
      milliseconds: 750,
    });
    harness.crossfades[0].result.resolve();
    await flush();
    expect(harness.controller.snapshot().activeState).toBe('blue-hour');
    expect(harness.disposed).toEqual([harness.initial]);
  });

  it('skips directly to the actual target and discards stale load completions', async () => {
    const harness = createHarness();
    harness.controller.synchronize({ minute: 1190, phase: 'dusk' });
    harness.controller.synchronize({ minute: 1320, phase: 'curfew' });
    expect(harness.loads.map(({ state }) => state)).toEqual(['blue-hour', 'curfew']);
    expect(harness.loads[1].generation).toBeGreaterThan(harness.loads[0].generation);

    const staleBlue = { state: 'blue-hour' as const, id: 1 };
    harness.loads[0].result.resolve(staleBlue);
    await flush();
    expect(harness.discarded).toEqual([staleBlue]);
    expect(harness.crossfades).toHaveLength(0);

    const curfew = { state: 'curfew' as const, id: 2 };
    harness.loads[1].result.resolve(curfew);
    await flush();
    expect(harness.crossfades).toHaveLength(1);
    harness.crossfades[0].result.resolve();
    await flush();
    expect(harness.controller.snapshot().activeState).toBe('curfew');
  });

  it('cancels an in-flight transition on a hydration rewind', async () => {
    const harness = createHarness();
    harness.controller.synchronize({ minute: 1200, phase: 'blue-hour' });
    const blue = { state: 'blue-hour' as const, id: 1 };
    harness.loads[0].result.resolve(blue);
    await flush();
    expect(harness.crossfades).toHaveLength(1);

    harness.controller.synchronize({ minute: 1180, phase: 'dusk' });
    expect(harness.cancelled).toEqual([
      { from: harness.initial, to: blue, generation: harness.crossfades[0].generation },
    ]);
    expect(harness.controller.snapshot().activeState).toBe('dusk');
    harness.crossfades[0].result.resolve();
    await flush();
    expect(harness.controller.snapshot().activeState).toBe('dusk');
  });

  it('retains the complete active state after load failure and retries on the next synchronization key', async () => {
    const harness = createHarness();
    harness.controller.synchronize({ minute: 1200, phase: 'blue-hour' });
    harness.loads[0].result.reject(new Error('network'));
    await flush();
    expect(harness.controller.snapshot().activeState).toBe('dusk');
    expect(harness.diagnostics).toEqual(['load-failed']);

    harness.controller.synchronize({ minute: 1200, phase: 'blue-hour' });
    expect(harness.loads).toHaveLength(1);
    harness.controller.synchronize({ minute: 1201, phase: 'blue-hour' });
    expect(harness.loads).toHaveLength(2);
  });

  it('retains the old state and discards the replacement after transition failure', async () => {
    const harness = createHarness();
    harness.controller.synchronize({ minute: 1200, phase: 'blue-hour' });
    const blue = { state: 'blue-hour' as const, id: 1 };
    harness.loads[0].result.resolve(blue);
    await flush();
    harness.crossfades[0].result.reject(new Error('tween failed'));
    await flush();

    expect(harness.controller.snapshot().activeState).toBe('dusk');
    expect(harness.cancelled).toHaveLength(1);
    expect(harness.diagnostics).toEqual(['transition-failed']);
    expect(harness.disposed).toHaveLength(0);
  });

  it('prefetches curfew at 21:50 without swapping blue hour early', () => {
    const harness = createHarness();
    const blue = { state: 'blue-hour' as const, id: 1 };
    const controller = new Get205LightingTransitionController({
      initialState: 'blue-hour',
      initialSet: blue,
      transition: {
        crossfadeMilliseconds: 750,
        phaseBoundaryMinutes: { 'blue-hour': 1200, curfew: 1320 },
        prefetchMinutes: { 'blue-hour': 1190, curfew: 1310 },
      },
      adapter: harness.adapter,
    });
    controller.synchronize({ minute: 1310, phase: 'blue-hour' });
    expect(harness.loads[harness.loads.length - 1]?.state).toBe('curfew');
    expect(controller.snapshot().activeState).toBe('blue-hour');
  });

  it('cancels an in-flight crossfade and disposes the active set on teardown', async () => {
    const harness = createHarness();
    harness.controller.synchronize({ minute: 1200, phase: 'blue-hour' });
    const blue = { state: 'blue-hour' as const, id: 1 };
    harness.loads[0].result.resolve(blue);
    await flush();

    harness.controller.dispose();

    expect(harness.cancelled).toEqual([
      { from: harness.initial, to: blue, generation: harness.crossfades[0].generation },
    ]);
    expect(harness.disposed).toEqual([harness.initial]);
    harness.crossfades[0].result.resolve();
    await flush();
    expect(harness.controller.snapshot().activeState).toBe('dusk');
  });

  it('discards a prepared prefetch exactly once on teardown', async () => {
    const harness = createHarness();
    harness.controller.synchronize({ minute: 1190, phase: 'dusk' });
    const blue = { state: 'blue-hour' as const, id: 1 };
    harness.loads[0].result.resolve(blue);
    await flush();

    harness.controller.dispose();
    harness.controller.dispose();

    expect(harness.discarded).toEqual([blue]);
    expect(harness.disposed).toEqual([harness.initial]);
  });
});
