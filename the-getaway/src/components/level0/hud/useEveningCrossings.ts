import { useCallback, useEffect, useRef, useState } from 'react';
import {
  SYSTEMIC_PA_COPY,
  type SystemicPaEventId,
} from '../../../content/levels/level0/systemicPaCopy';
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
import { level0EndingOf } from '../../../game/level0/episode/endings';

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
  blocked: boolean,
  sceneRevision = 0
): Level0EveningCrossings => {
  const lastSeenRef = useRef<{ sessionId: string; minute: number } | null>(null);
  const lastSystemicRef = useRef<{
    sessionId: string;
    sceneRevision: number;
    departed: boolean;
    cameraHistory: string;
    borrowedNameState: string;
  } | null>(null);
  const firedSystemicRef = useRef<Set<SystemicPaEventId>>(new Set());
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
      lastSystemicRef.current = null;
      firedSystemicRef.current.clear();
      paBacklog = [];
      setQueue([]);
      setGeorgeLine(null);
      return;
    }
    const minute = run.worldClock.currentMinute;
    const last = lastSeenRef.current;
    lastSeenRef.current = { sessionId: run.sessionId, minute };
    const op = run.hidzuEpisode?.operation;
    const departed = Boolean(op?.departed);
    const cameraHistory = op?.cameraHistory ?? 'unused';
    const borrowedNameState = op?.borrowedNameState ?? 'unused';
    const prevSystemic = lastSystemicRef.current;
    lastSystemicRef.current = {
      sessionId: run.sessionId,
      sceneRevision,
      departed,
      cameraHistory,
      borrowedNameState,
    };

    const sameMinuteRestart = Boolean(
      prevSystemic && prevSystemic.sceneRevision !== sceneRevision && prevSystemic.departed
    );
    const attemptReset = !last || last.sessionId !== run.sessionId || minute < last.minute || sameMinuteRestart;
    if (attemptReset) {
      silentTargetRef.current = null;
      paBacklog = [];
      firedSystemicRef.current.clear();
      setQueue([]);
      setGeorgeLine(null);
      return;
    }
    if (level0EndingOf(run) !== null) {
      paBacklog = [];
      setQueue([]);
      return;
    }

    const systemicEntries: PendingCrossing[] = [];
    if (!prevSystemic || prevSystemic.sessionId !== run.sessionId) {
      firedSystemicRef.current.clear();
    } else if (op && prevSystemic.sceneRevision === sceneRevision) {
      const enqueueSystemic = (eventId: SystemicPaEventId) => {
        if (firedSystemicRef.current.has(eventId)) return;
        firedSystemicRef.current.add(eventId);
        const line = SYSTEMIC_PA_COPY[eventId];
        systemicEntries.push({
          moments: [],
          pa: { minute: Math.floor(minute), en: line.en, uk: line.uk, eventId },
          george: null,
        });
      };
      if (prevSystemic.cameraHistory === 'unused' && cameraHistory !== 'unused') {
        enqueueSystemic('camera_loop');
      }
      if (prevSystemic.borrowedNameState !== 'wiped_clean' && borrowedNameState === 'wiped_clean') {
        enqueueSystemic('camera_wipe');
      }
      if (prevSystemic.borrowedNameState !== 'traced_to_ban' && borrowedNameState === 'traced_to_ban') {
        enqueueSystemic('traced_audit');
      }
    }

    const nextEntries: PendingCrossing[] = [];
    if (minute !== last.minute) {
      const silentTarget = silentTargetRef.current;
      if (silentTarget !== null && minute >= silentTarget - 1e-6) {
        silentTargetRef.current = null;
      } else {
        const crossing = crossedSince(last.minute, minute, eveningContextOf(run));
        const accepted = op?.accepted;
        const canAnnounce = (at: number) => accepted || (at !== EVENING.gatesOpen && at !== EVENING.banLeaves);
        const moments = crossing.moments.filter(moment => canAnnounce(moment.minute));
        const george = crossing.george && canAnnounce(crossing.george.minute) ? crossing.george : null;
        if (moments.length > 0 || crossing.pa || george) {
          nextEntries.push({ moments, pa: crossing.pa, george });
        }
      }
    }
    if (nextEntries.length > 0 || systemicEntries.length > 0) {
      setQueue((current) => [...current, ...nextEntries, ...systemicEntries]);
    }
  }, [run, sceneRevision]);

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
