import type { CSSProperties, Ref } from 'react';
import { HIDZU_EPISODE_ACTOR_MANIFEST } from '../../../content/characters/spriteManifest';
import type { Level0ParanoiaTier } from '../../../game/level0/rpg/types';
import type { Level0RunState } from '../../../game/level0/runtime/types';
import {
  LEVEL0_PARANOIA_TIER_COPY,
  describeLevel0Cover,
  localizeLevel0Copy,
} from '../level0RpgCopy';
import './Level0HudHero.css';

// Next-threshold hint by tier; the Paranoia value itself is never printed (GDR-UI-005).
const NEXT_THRESHOLD_HINT: Partial<Record<Level0ParanoiaTier, { en: string; uk: string }>> = {
  calm: { en: 'Uneasy at 40', uk: 'Тривога з 40' },
  uneasy: { en: 'Shaken at 70', uk: 'Похитнутий стан з 70' },
  shaken: { en: 'Breaking at 90', uk: 'На межі з 90' },
  breaking: { en: 'Breakdown at 100', uk: 'Зрив на 100' },
};

// Tier boundaries drawn on the bar (rpg/paranoia.ts).
const PARANOIA_TICKS = [40, 70, 90] as const;

export interface Level0HudHeroProps {
  run: Level0RunState;
  tier: Level0ParanoiaTier;
  ukrainian: boolean;
  disabled: boolean;
  characterRef: Ref<HTMLButtonElement>;
  onCharacter: () => void;
}

/** Bottom-left card: portrait, cover and Paranoia. The whole card opens the Character screen (C). */
const Level0HudHero = ({ run, tier, ukrainian, disabled, characterRef, onCharacter }: Level0HudHeroProps) => {
  const tierLabel = localizeLevel0Copy(LEVEL0_PARANOIA_TIER_COPY[tier], ukrainian);
  const hint = NEXT_THRESHOLD_HINT[tier];
  return (
    <button
      type="button"
      className="level0-hud-hero"
      data-testid="level0-character-open"
      ref={characterRef}
      disabled={disabled}
      onClick={onCharacter}
      aria-label={ukrainian ? 'Персонаж (C)' : 'Character (C)'}
    >
      <img className="level0-hud-hero__portrait" src={HIDZU_EPISODE_ACTOR_MANIFEST.portrait} alt="" />
      <span className="level0-hud-hero__body">
        <span className="level0-hud-hero__name">{describeLevel0Cover(run.identity.coverId, ukrainian)}</span>
        <span className="level0-hud-hero__cover">{ukrainian ? 'Легенда · Токіо' : 'Cover · Tokyo'}</span>
        <span className="level0-hud-hero__paranoia" data-paranoia-tier={tier}>
          <span className="level0-hud-hero__paranoia-head">
            <span>{ukrainian ? 'Параноя' : 'Paranoia'}</span>
            <b title={hint ? (ukrainian ? hint.uk : hint.en) : undefined}>{tierLabel}</b>
          </span>
          <span
            className="level0-hud-hero__bar"
            data-testid="level0-paranoia-slider-hud"
            role="meter"
            aria-label={ukrainian ? 'Параноя' : 'Paranoia'}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={run.paranoia}
            aria-valuetext={tierLabel}
            style={{ '--paranoia-position': `${run.paranoia}%` } as CSSProperties}
          >
            <i aria-hidden="true" />
            {PARANOIA_TICKS.map((tick) => (
              <s key={tick} aria-hidden="true" style={{ left: `${tick}%` }} />
            ))}
          </span>
        </span>
      </span>
      <span className="level0-hud-hero__key" aria-hidden="true">C</span>
    </button>
  );
};

export default Level0HudHero;
