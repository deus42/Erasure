import { PARANOIA_FLOORS } from '../../../game/level0/rpg/gates';
import type { CSSProperties, Ref } from 'react';
import { HIDZU_EPISODE_ACTOR_MANIFEST } from '../../../content/characters/spriteManifest';
import type { Level0ParanoiaTier } from '../../../game/level0/rpg/types';
import type { Level0RunState } from '../../../game/level0/runtime/types';
import {
  LEVEL0_PARANOIA_TIER_COPY,
  localizeLevel0Copy,
} from '../level0RpgCopy';
import './Level0HudHero.css';

// Next threshold by tier, read out to assistive tech only; the Case screen shows every threshold.
// The Paranoia value itself is never printed (GDR-UI-005).
const NEXT_THRESHOLD_HINT = {
  calm: { en: 'Tense at 35', uk: 'Напруга з 35' },
  tense: { en: 'On the edge at 70', uk: 'На межі з 70' },
  on_edge: { en: 'Breakdown at 100', uk: 'Зрив на 100' },
  breakdown: undefined,
};

const PARANOIA_TICKS = [PARANOIA_FLOORS.tense, PARANOIA_FLOORS.on_edge];

interface ParanoiaMeterProps {
  value: number;
  tier: Level0ParanoiaTier;
  ukrainian: boolean;
  surface: 'hud' | 'character';
}

export const Level0ParanoiaMeter = ({ value, tier, ukrainian, surface }: ParanoiaMeterProps) => (
  <span
    className="level0-hud-hero__bar"
    data-testid={`level0-paranoia-slider-${surface}`}
    role="meter"
    aria-label={ukrainian ? 'Параноя' : 'Paranoia'}
    aria-valuemin={0}
    aria-valuemax={PARANOIA_FLOORS.breakdown}
    aria-valuenow={value}
    aria-valuetext={localizeLevel0Copy(LEVEL0_PARANOIA_TIER_COPY[tier], ukrainian)}
    style={{
      '--paranoia-position': `${value}%`,
      '--paranoia-color': surface === 'character' ? 'inherit' : undefined,
    } as CSSProperties}
  >
    <i aria-hidden="true" />
    {PARANOIA_TICKS.map((tick) => (
      <s key={tick} aria-hidden="true" style={{ left: `${tick}%` }} />
    ))}
    {surface === 'character' && <span className="level0-character__paranoia-thumb" aria-hidden="true" />}
  </span>
);

export interface Level0HudHeroProps {
  run: Level0RunState;
  tier: Level0ParanoiaTier;
  ukrainian: boolean;
  disabled: boolean;
  characterRef: Ref<HTMLButtonElement>;
  onCharacter: () => void;
}

/** Bottom left: a smoked-glass control with the hero's face, the Paranoia gauge and its named state, and a J keycap. Opens the Case screen (J / C). */
const Level0HudHero = ({ run, tier, ukrainian, disabled, characterRef, onCharacter }: Level0HudHeroProps) => {
  const tierLabel = localizeLevel0Copy(LEVEL0_PARANOIA_TIER_COPY[tier], ukrainian);
  const hint = NEXT_THRESHOLD_HINT[tier];
  const hintText = hint ? `. ${ukrainian ? hint.uk : hint.en}` : '';
  return (
    <button
      type="button"
      className="level0-hud-hero"
      data-testid="level0-character-open"
      ref={characterRef}
      disabled={disabled}
      onClick={onCharacter}
      aria-label={ukrainian
        ? `Справа (J). Параноя: ${tierLabel}${hintText}`
        : `Case (J). Paranoia: ${tierLabel}${hintText}`}
    >
      <img className="level0-hud-hero__portrait" src={HIDZU_EPISODE_ACTOR_MANIFEST.portrait} alt="" />
      <span className="level0-hud-hero__paranoia" data-paranoia-tier={tier}>
        <span className="level0-hud-hero__paranoia-head">
          <span>{ukrainian ? 'Параноя' : 'Paranoia'}</span>
          <b>{tierLabel}</b>
        </span>
        <Level0ParanoiaMeter value={run.paranoia} tier={tier} ukrainian={ukrainian} surface="hud" />
      </span>
      <kbd className="level0-hud-hero__key" aria-hidden="true">J</kbd>
    </button>
  );
};

export default Level0HudHero;
