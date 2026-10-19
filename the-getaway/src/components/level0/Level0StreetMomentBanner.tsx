import { useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import type { RootState } from '../../store';
import type { Level0RunState } from '../../game/level0/runtime/types';
import { playLevel0FeedbackCue } from '../../game/feedback/audioCues';
import {
  streetStageAt,
  type Level0PaAnnouncement,
} from '../../game/level0/city/streetMoments';
import { LEVEL0_STREET_LAST_TRAIN_MINUTE } from '../../game/level0/runtime/worldClock';
import { localizeLevel0CityCopy } from '../../game/level0/city/routeNames';
import {
  computeAmbienceGain,
  LEVEL0_AMBIENCE_EMITTERS,
} from '../../game/level0/audio/thresholdAmbience';
import { LEVEL0_LAYOUT_CONTRACT } from '../../content/levels/level0/layoutContract';
import { subscribeLevel0PaAnnouncements } from './hud/useEveningCrossings';
import './Level0StreetMomentBanner.css';

const ANNOUNCEMENT_VISIBLE_MS = 6_000;
const CAPTION_GAIN_THRESHOLD = 0.06;

const AMBIENCE_CAPTION_SOURCES = Object.values(LEVEL0_AMBIENCE_EMITTERS).flatMap(
  (definition) => {
    const anchor = LEVEL0_LAYOUT_CONTRACT.anchors.find(
      (candidate) => candidate.id === definition.anchorId
    );
    return anchor
      ? [{ definition, x: anchor.position.x, y: anchor.position.y, radius: anchor.radius }]
      : [];
  }
);

export interface Level0StreetMomentBannerProps {
  run: Level0RunState;
}

// Street PA is the guaranteed channel for the evening schedule (F0 §6): the
// shell publishes at most one announcement per time jump, after any stage
// moment closes, and the banner shows them one at a time.
const Level0StreetMomentBanner = ({ run }: Level0StreetMomentBannerProps) => {
  const locale = useSelector((state: RootState) => state.settings.locale);
  const ukrainian = locale === 'uk';
  const [queue, setQueue] = useState<Level0PaAnnouncement[]>([]);
  const announcedCueRef = useRef<Level0PaAnnouncement | null>(null);
  const previousRunRef = useRef({
    sessionId: run.sessionId,
    currentMinute: run.worldClock.currentMinute,
  });

  useEffect(() => {
    const previous = previousRunRef.current;
    const attemptReset =
      previous.sessionId !== run.sessionId ||
      run.worldClock.currentMinute < previous.currentMinute;
    previousRunRef.current = {
      sessionId: run.sessionId,
      currentMinute: run.worldClock.currentMinute,
    };
    if (!attemptReset) return;
    announcedCueRef.current = null;
    setQueue([]);
  }, [run.sessionId, run.worldClock.currentMinute]);

  useEffect(() => subscribeLevel0PaAnnouncements((announcement) => {
    setQueue((current) => [...current, announcement]);
  }), []);

  const active = queue[0] ?? null;

  useEffect(() => {
    if (!active) return undefined;
    if (announcedCueRef.current !== active) {
      announcedCueRef.current = active;
      playLevel0FeedbackCue(active.minute === LEVEL0_STREET_LAST_TRAIN_MINUTE ? 'last-train' : 'street-pa');
    }
    const timer = window.setTimeout(() => {
      setQueue((current) => current.slice(1));
    }, ANNOUNCEMENT_VISIBLE_MS);
    return () => window.clearTimeout(timer);
  }, [active]);


  const stage = streetStageAt(run.worldClock.currentMinute);
  const playerPosition = run.player.position;
  const nearbyCaption = AMBIENCE_CAPTION_SOURCES.reduce<
    { text: string; gain: number } | null
  >((best, source) => {
    const gain = computeAmbienceGain(source.definition, {
      distance: Math.hypot(playerPosition.x - source.x, playerPosition.y - source.y),
      radius: source.radius,
      stage,
    });
    if (gain < CAPTION_GAIN_THRESHOLD || (best && best.gain >= gain)) return best;
    return { text: localizeLevel0CityCopy(source.definition.subtitle, ukrainian), gain };
  }, null);

  return (
    <div
      className="level0-street-moments"
      data-testid="level0-street-moment-banner"
      aria-live="polite"
    >
      {active ? (
        <div
          className="level0-street-moments__announcement"
          data-testid="level0-street-announcement"
          data-pa-minute={active.minute}
        >
          <span className="level0-street-moments__announcement-kicker">PA</span>
          <span className="level0-street-moments__announcement-line">
            {ukrainian ? active.uk : active.en}
          </span>
          <span className="level0-street-moments__announcement-japanese" lang="ja">{active.ja}</span>
        </div>
      ) : null}
      {nearbyCaption ? (
        <div
          className="level0-street-moments__caption"
          data-testid="level0-ambience-caption"
        >
          {`♪ ${nearbyCaption.text}`}
        </div>
      ) : null}
    </div>
  );
};

export default Level0StreetMomentBanner;
