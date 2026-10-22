import { dialogueLine, type Level0DialogueLineId } from '../../../content/levels/level0/dialogueCopy';
import { level0EveningSummary } from '../../../game/level0/episode/endings';
import type { Level0RunState } from '../../../game/level0/runtime/types';
import { LEVEL0_PARANOIA_TIER_COPY, localizeLevel0Copy } from '../level0RpgCopy';

export const hhmm = (minute: number): string =>
  `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(Math.floor(minute) % 60).padStart(2, '0')}`;

const interceptionWord = (count: number, ukrainian: boolean): Level0DialogueLineId => {
  if (!ukrainian) return count === 1 ? 'summary.interception.one' : 'summary.interception.many';
  const last = count % 10;
  const tens = count % 100;
  if (last === 1 && tens !== 11) return 'summary.interception.one';
  if (last >= 2 && last <= 4 && (tens < 12 || tens > 14)) return 'summary.interception.many';
  return 'summary.interception.genitive';
};

/** One line: time · spare · route · contacts · peak · interceptions · Cold Iron; empty parts are skipped. */
export const formatLevel0EveningSummary = (run: Level0RunState, ukrainian: boolean): string => {
  const say = (id: Level0DialogueLineId) => dialogueLine(id, ukrainian);
  const summary = level0EveningSummary(run);
  const names = summary.contacts.map((id) => say(id === 'naila' ? 'name.naila' : 'name.brant'));
  return [
    hhmm(summary.minute),
    summary.spareMinutes !== null ? `${summary.spareMinutes} ${say('summary.spare')}` : null,
    summary.route ? say(summary.route === 'public' ? 'summary.public' : 'summary.service') : null,
    names.length ? names.join(', ') : null,
    `${say('summary.peak')}: ${localizeLevel0Copy(LEVEL0_PARANOIA_TIER_COPY[summary.peakTier], ukrainian)}`,
    summary.interceptions > 0 ? `${summary.interceptions} ${say(interceptionWord(summary.interceptions, ukrainian))}` : null,
    summary.coldIron ? say(summary.coldIron === 'copy' ? 'summary.coldiron.copy' : 'summary.coldiron.seen') : null,
  ].filter((part): part is string => Boolean(part)).join(' · ');
};
