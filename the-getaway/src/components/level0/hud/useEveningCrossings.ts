import { useCallback, useEffect, useRef, useState } from 'react';
import {
  crossedSince,
  LEVEL0_SILENT_CLOCK_JUMP_EVENT,
  type Level0EveningContext,
  type Level0EveningCrossing,
  type Level0PaAnnouncement,
  type Level0StageCopy,
} from '../../../game/level0/city/streetMoments';
import type { Level0RunState } from '../../../game/level0/runtime/types';
import { EVENING, level0ContactPassed } from '../../../game/level0/episode/eveningTimetable';

export type Level0QueuedStageMoment = Level0EveningCrossing['moments'][number];

export interface Level0GeorgeStageLineState {
  minute: number;
  text: Level0StageCopy;
}

interface PendingCrossing {
  moments: Level0QueuedStageMoment[];
  pa: Level0PaAnnouncement | null;
  george: Level0GeorgeStageLineState | null;
}

// PA channel. The PA banner is mounted inside the game canvas, so the shell
// publishes announcements here instead of passing them down as props.
type PaListener = (announcement: Level0PaAnnouncement) => void;
const paListeners = new Set<PaListener>();
let paBacklog: Level0PaAnnouncement[] = [];

export const subscribeLevel0PaAnnouncements = (listener: PaListener): (() => void) => {
  paListeners.add(listener);
  const backlog = paBacklog;
  paBacklog = [];
  backlog.forEach(listener);
  return () => {
    paListeners.delete(listener);
  };
};

const publishPaAnnouncement = (announcement: Level0PaAnnouncement): void => {
  if (paListeners.size === 0) {
    paBacklog.push(announcement);
    return;
  }
  paListeners.forEach((listener) => listener(announcement));
};

export const eveningContextOf = (run: Level0RunState): Level0EveningContext => ({
  courierPassed: level0ContactPassed(run, 'brant'),
  nailaPassed: level0ContactPassed(run, 'naila'),
  insideSafehouse: run.safehouse.insideBoundary,
});

export interface Level0EveningCrossings {
  /** The stage moment to show now, or null while nothing is due or an overlay blocks it. */
  activeMoment: Level0QueuedStageMoment | null;
  /** Call once the moment has finished leaving. */
  completeMoment: () => void;
  /** The latest George stage line (F0 §6); shown by the dock in V2b. */
  georgeLine: Level0GeorgeStageLineState | null;
}

/**
 * Notices evening boundaries by minute (F0 §5): remembers the last minute it saw
 * and compares it with the current one. New Game, Continue and restart start from
 * the current minute, so nothing replays on load. A development clock jump is
 * silent. Moments wait while `blocked`; each crossing's PA and George line follow
 * its last moment, in order.
 */
export const useEveningCrossings = (
  run: Level0RunState | null,
  blocked: boolean
): Level0EveningCrossings => {
  const lastSeenRef = useRef<{ sessionId: string; minute: number } | null>(null);
  const silentTargetRef = useRef<number | null>(null);
  const [queue, setQueue] = useState<PendingCrossing[]>([]);
  const [georgeLine, setGeorgeLine] = useState<Level0GeorgeStageLineState | null>(null);

  useEffect(() => {
    const listener = (event: Event) => {
      const minute = (event as CustomEvent<{ minute?: number }>).detail?.minute;
      if (typeof minute === 'number') silentTargetRef.current = minute;
    };
    window.addEventListener(LEVEL0_SILENT_CLOCK_JUMP_EVENT, listener);
    return () => window.removeEventListener(LEVEL0_SILENT_CLOCK_JUMP_EVENT, listener);
  }, []);

  useEffect(() => {
    if (!run) {
      lastSeenRef.current = null;
      return;
    }
    const minute = run.worldClock.currentMinute;
    const last = lastSeenRef.current;
    lastSeenRef.current = { sessionId: run.sessionId, minute };
    if (!last || last.sessionId !== run.sessionId || minute < last.minute) {
      silentTargetRef.current = null;
      paBacklog = [];
      setQueue([]);
      setGeorgeLine(null);
      return;
    }
    if (minute === last.minute) return;
    const silentTarget = silentTargetRef.current;
    if (silentTarget !== null && minute >= silentTarget - 1e-6) {
      silentTargetRef.current = null;
      return;
    }
    const crossing = crossedSince(last.minute, minute, eveningContextOf(run));
    const accepted = run.hidzuEpisode?.operation.accepted;
    const canAnnounce = (at: number) => accepted || (at !== EVENING.gatesOpen && at !== EVENING.banLeaves);
    const moments = crossing.moments.filter(moment => canAnnounce(moment.minute));
    const george = crossing.george && canAnnounce(crossing.george.minute) ? crossing.george : null;
    if (moments.length === 0 && !crossing.pa && !george) return;
    setQueue((current) => [...current, {
      moments,
      pa: crossing.pa,
      george,
    }]);
  }, [run]);

  useEffect(() => {
    if (blocked) return;
    const head = queue[0];
    if (!head || head.moments.length > 0) return;
    if (head.pa) publishPaAnnouncement(head.pa);
    if (head.george) setGeorgeLine(head.george);
    setQueue((current) => current.slice(1));
  }, [blocked, queue]);

  const completeMoment = useCallback(() => {
    setQueue((current) => {
      const [head, ...rest] = current;
      if (!head || head.moments.length === 0) return current;
      return [{ ...head, moments: head.moments.slice(1) }, ...rest];
    });
  }, []);

  const head = queue[0];
  return {
    activeMoment: !blocked && head && head.moments.length > 0 ? head.moments[0] : null,
    completeMoment,
    georgeLine,
  };
};
