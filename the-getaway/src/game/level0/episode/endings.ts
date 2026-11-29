/*
 * Block 1, E1 (GDR-MIS-012, GDR-MIS-014, GDR-FAIL-002): which of the five
 * evening endings the run has reached, its variant, and the one-line summary.
 * Pure reads of the run; the rules that cause each ending stay where they are.
 */
import { deriveLevel0ParanoiaTier } from '../rpg/gates';
import type { Level0ParanoiaTier } from '../rpg/types';
import type { Level0RunState } from '../runtime/types';

export type Level0EndingId = 'midnight' | 'capture' | 'breakdown' | 'bittersweet' | 'success';
export type Level0MidnightVariant = 'not_recovered' | 'not_returned';
export type Level0CaptureVariant = 'second_breakaway' | 'other';
export type Level0DebriefVariant = 'coldiron' | 'chase' | 'clean';

export type Level0Ending =
  | { id: 'midnight'; variant: Level0MidnightVariant; minute: number }
  | { id: 'capture'; variant: Level0CaptureVariant; minute: number }
  | { id: 'breakdown'; minute: number }
  | { id: 'bittersweet'; minute: number }
  | { id: 'success'; minute: number };

const MIDNIGHT = 24 * 60;

export function level0GeorgeEndingVariant(run: Level0RunState): 'traced_to_ban' | 'chase' | 'clean' {
  const op = run.hidzuEpisode?.operation;
  if (op?.borrowedNameState === 'traced_to_ban') return 'traced_to_ban';
  if (op?.peakNetwork === 'pursuit' || (op?.interceptions ?? 0) > 0 ||
      Math.max(op?.peakParanoia ?? 0, run.paranoia) >= 70) return 'chase';
  return 'clean';
}

export function level0WitnessBridgeKey(run: Level0RunState): 'witnessed' | 'unseen' {
  return run.hidzuEpisode?.operation.livingEyesWitnessed ? 'witnessed' : 'unseen';
}

/** The ending the run has reached, or null while the evening goes on. */
export const level0EndingOf = (run: Level0RunState): Level0Ending | null => {
  const op = run.hidzuEpisode?.operation;
  if (run.completion.transitValidated && op?.node === 'debrief') {
    return { id: 'success', minute: op.completedMinute ?? run.worldClock.currentMinute };
  }
  if (run.mission !== 'L0_FAILED') return null;
  const minute = Math.min(run.worldClock.currentMinute, MIDNIGHT);
  if (run.failureCause === 'failure.capture') {
    return { id: 'capture', variant: run.failureSourceId === 'interception.failed_breakaway' ? 'second_breakaway' : 'other', minute };
  }
  if (run.failureCause === 'failure.breakdown') return { id: 'breakdown', minute };
  if (run.failureCause === 'failure.deadline') {
    // Medicine returned but validation missed is its own ending, not a failure (GDR-MIS-012).
    if (run.completion.medkitsReturned) return { id: 'bittersweet', minute: MIDNIGHT };
    return { id: 'midnight', variant: op?.medkits ? 'not_returned' : 'not_recovered', minute: MIDNIGHT };
  }
  return null;
};

/** Lira's second debrief line: a Cold Iron copy outranks a chase, which outranks a clean run (GDR-MIS-014). */
export const level0DebriefVariant = (run: Level0RunState): Level0DebriefVariant => {
  const op = run.hidzuEpisode?.operation;
  if (op?.evidence === 'manifest_copied') return 'coldiron';
  if (op && (op.interceptions > 0 || op.peakNetwork === 'pursuit')) return 'chase';
  return 'clean';
};

export interface Level0EveningSummary {
  /** Validation time, or midnight. */
  minute: number;
  /** Minutes left before midnight at validation; null when the route closed. */
  spareMinutes: number | null;
  route: 'public' | 'service' | null;
  contacts: Array<'naila' | 'brant'>;
  peakTier: Level0ParanoiaTier;
  interceptions: number;
  banLine: 'ending.ban.traced' | 'ending.ban.logged' | 'ending.ban.unused';
  coldIron: 'copy' | 'seen' | null;
}

export const level0EveningSummary = (run: Level0RunState): Level0EveningSummary => {
  const op = run.hidzuEpisode?.operation;
  const validated = run.completion.transitValidated;
  const minute = validated ? op?.completedMinute ?? run.worldClock.currentMinute : Math.min(run.worldClock.currentMinute, MIDNIGHT);
  return {
    minute,
    spareMinutes: validated ? Math.max(0, MIDNIGHT - Math.floor(minute)) : null,
    route: op?.route === 'public' || op?.route === 'service' ? op.route : null,
    contacts: (['naila', 'brant'] as const).filter((id) => run.contacts[id].consulted),
    peakTier: deriveLevel0ParanoiaTier(Math.max(op?.peakParanoia ?? 0, run.paranoia)),
    interceptions: op?.interceptions ?? 0,
    banLine: op?.borrowedNameState === 'traced_to_ban' ? 'ending.ban.traced'
      : !op || op.borrowedNameState === 'unused' ? 'ending.ban.unused' : 'ending.ban.logged',
    coldIron: op?.evidence === 'manifest_copied' ? 'copy' : op?.evidence === 'manifest_recognized' ? 'seen' : null,
  };
};
