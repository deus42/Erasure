import { configureStore } from '@reduxjs/toolkit';
import level0RuntimeReducer, {
  initializeLevel0Run,
  level0StageMomentClosed,
  level0StageMomentOpened,
} from '../../../../store/level0RuntimeSlice';
import { LEVEL0_SILENT_CLOCK_JUMP_EVENT } from '../../city/streetMoments';
import {
  decodeLevel0Autosave,
  LEVEL0_AUTOSAVE_KEY,
  writeLevel0Autosave,
} from '../../runtime/persistence';
import { installLevel0DevClock, parseLevel0ClockTime } from '../level0DevClock';

const createStore = () => {
  const store = configureStore({ reducer: { level0Runtime: level0RuntimeReducer } });
  store.dispatch(initializeLevel0Run({ sessionId: 'dev-clock', coverId: 'cover.neighbor' }));
  return store;
};

describe('Block 1 development clock (V2a)', () => {
  afterEach(() => {
    delete (window as Window & { __level0Dev?: unknown }).__level0Dev;
    jest.restoreAllMocks();
  });

  it('parses HH:MM within the evening clock', () => {
    expect(parseLevel0ClockTime('21:49')).toBe(21 * 60 + 49);
    expect(parseLevel0ClockTime(' 24:00 ')).toBe(24 * 60);
    expect(parseLevel0ClockTime('24:01')).toBeNull();
    expect(parseLevel0ClockTime('21:60')).toBeNull();
    expect(parseLevel0ClockTime('nine')).toBeNull();
  });

  it('jumps the clock forward and announces the jump as silent first', () => {
    const store = createStore();
    const uninstall = installLevel0DevClock(store);
    const heard: number[] = [];
    const listener = (event: Event) => {
      heard.push((event as CustomEvent<{ minute: number }>).detail.minute);
      // The silent marker must arrive before the store moves.
      expect(store.getState().level0Runtime.run?.worldClock.currentMinute).toBe(18 * 60 + 30);
    };
    window.addEventListener(LEVEL0_SILENT_CLOCK_JUMP_EVENT, listener);

    (window as Window & { __level0Dev?: { jumpTo: (hhmm: string) => void } }).__level0Dev!.jumpTo('21:49');

    window.removeEventListener(LEVEL0_SILENT_CLOCK_JUMP_EVENT, listener);
    expect(heard).toEqual([21 * 60 + 49]);
    const clock = store.getState().level0Runtime.run!.worldClock;
    expect(clock.currentMinute).toBe(21 * 60 + 49);
    expect(clock.processedBoundaryIds).toEqual(['clock.2100', 'clock.2130']);
    expect(store.getState().level0Runtime.clockEventIds).toEqual(['clock.blue_hour', 'clock.2100', 'clock.2130']);
    uninstall();
    expect((window as Window & { __level0Dev?: unknown }).__level0Dev).toBeUndefined();
  });

  it('ignores a target at or before the current minute with a warning', () => {
    const store = createStore();
    installLevel0DevClock(store);
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const api = (window as Window & { __level0Dev?: { jumpTo: (hhmm: string) => void } }).__level0Dev!;
    api.jumpTo('18:30');
    api.jumpTo('17:00');
    api.jumpTo('later');
    expect(warn).toHaveBeenCalledTimes(3);
    expect(store.getState().level0Runtime.run!.worldClock.currentMinute).toBe(18 * 60 + 30);
  });

  it('fails the run when a jump reaches the 24:00 deadline unfinished', () => {
    const store = createStore();
    installLevel0DevClock(store);
    (window as Window & { __level0Dev?: { jumpTo: (hhmm: string) => void } }).__level0Dev!.jumpTo('24:00');
    const run = store.getState().level0Runtime.run!;
    expect(run.mission).toBe('L0_FAILED');
    expect(run.failureCause).toBe('failure.deadline');
  });
});

describe('Block 1 stage pause (V2a)', () => {
  it('holds the clock while a stage moment is open', () => {
    const store = createStore();
    store.dispatch(level0StageMomentOpened('stage.2200'));
    expect(store.getState().level0Runtime.run!.worldClock.pauseOwners).toEqual(['stage']);
    store.dispatch(level0StageMomentClosed());
    expect(store.getState().level0Runtime.run!.worldClock.pauseOwners).toEqual([]);
  });

  it('saves during a stage moment and loads without the stage pause', () => {
    const store = createStore();
    store.dispatch(level0StageMomentOpened('stage.2100'));
    const storage = window.localStorage;
    expect(() => writeLevel0Autosave(storage, store.getState().level0Runtime.run!, 1234)).not.toThrow();
    const withStage = storage.getItem(LEVEL0_AUTOSAVE_KEY)!.replace('"pauseOwners":[]', '"pauseOwners":["stage"]');
    expect(withStage).toContain('"pauseOwners":["stage"]');
    const decoded = decodeLevel0Autosave(withStage);
    expect(decoded.status).toBe('compatible');
    if (decoded.status === 'compatible') {
      expect(decoded.envelope.payload.worldClock.pauseOwners).toEqual([]);
    }
    storage.removeItem(LEVEL0_AUTOSAVE_KEY);
  });
});
