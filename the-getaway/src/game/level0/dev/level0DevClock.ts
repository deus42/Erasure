import { LEVEL0_SILENT_CLOCK_JUMP_EVENT } from '../city/streetMoments';
import { level0DevClockJumped } from '../../../store/level0RuntimeSlice';

/**
 * Development clock (Block 1, V2a): `window.__level0Dev.jumpTo('21:49')` moves the
 * evening forward silently, without stage moments, PA or George lines. The shell
 * loads this module only in development builds, so production never contains it.
 */

export interface Level0DevClockStore {
  dispatch: (action: ReturnType<typeof level0DevClockJumped>) => unknown;
  getState: () => {
    level0Runtime: { run: { worldClock: { currentMinute: number } } | null };
  };
}

export interface Level0DevClockApi {
  jumpTo: (hhmm: string) => void;
}

type DevWindow = Window & { __level0Dev?: Level0DevClockApi };

export const parseLevel0ClockTime = (hhmm: string): number | null => {
  const match = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (minutes > 59 || hours > 24 || (hours === 24 && minutes > 0)) return null;
  return hours * 60 + minutes;
};

export const installLevel0DevClock = (
  store: Level0DevClockStore,
  target: Window = window
): (() => void) => {
  const api: Level0DevClockApi = {
    jumpTo(hhmm: string) {
      const minute = parseLevel0ClockTime(hhmm);
      const current = store.getState().level0Runtime.run?.worldClock.currentMinute;
      if (minute === null || current === undefined || minute <= current) {
        console.warn(`__level0Dev.jumpTo('${hhmm}') ignored: the target must be a later HH:MM in a running evening.`);
        return;
      }
      target.dispatchEvent(new CustomEvent(LEVEL0_SILENT_CLOCK_JUMP_EVENT, { detail: { minute } }));
      store.dispatch(level0DevClockJumped({ minutes: minute - current }));
    },
  };
  (target as DevWindow).__level0Dev = api;
  return () => {
    if ((target as DevWindow).__level0Dev === api) delete (target as DevWindow).__level0Dev;
  };
};
