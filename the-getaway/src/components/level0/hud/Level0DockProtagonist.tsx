import type { CSSProperties, Ref } from 'react';
import { LEVEL0_ABILITY_CATALOG, resolveLevel0AbilityState } from '../../../game/level0/rpg/gates';
import type { Level0ParanoiaTier } from '../../../game/level0/rpg/types';
import type { Level0RunState } from '../../../game/level0/runtime/types';
import {
  LEVEL0_ABILITY_COPY,
  LEVEL0_PARANOIA_TIER_COPY,
  describeLevel0Cover,
  localizeLevel0Copy,
} from '../level0RpgCopy';
import './Level0DockProtagonist.css';

// Next-threshold hint by tier; the Paranoia value itself is never printed (GDR-UI-005).
const NEXT_THRESHOLD_HINT: Partial<Record<Level0ParanoiaTier, { en: string; uk: string }>> = {
  calm: { en: 'Uneasy at 40', uk: 'Тривога з 40' },
  uneasy: { en: 'Shaken at 70', uk: 'Похитнутий стан з 70' },
  shaken: { en: 'Breaking at 90', uk: 'На межі з 90' },
  breaking: { en: 'Breakdown at 100', uk: 'Зрив на 100' },
};

export interface Level0DockProtagonistProps {
  run: Level0RunState;
  tier: Level0ParanoiaTier;
  ukrainian: boolean;
  disabled: boolean;
  characterRef: Ref<HTMLButtonElement>;
  onCharacter: () => void;
}

// The May 2026 Operative card: name, cover line, the Paranoia bar, abilities, Character.
const Level0DockProtagonist = ({ run, tier, ukrainian, disabled, characterRef, onCharacter }: Level0DockProtagonistProps) => {
  const tierLabel = localizeLevel0Copy(LEVEL0_PARANOIA_TIER_COPY[tier], ukrainian);
  const hint = NEXT_THRESHOLD_HINT[tier];
  return (
    <section className="level0-dock-lane level0-dock-protagonist" data-testid="level0-dock-protagonist">
      <div className="level0-dock-protagonist__identity">
        <span className="level0-dock-protagonist__name">{describeLevel0Cover(run.identity.coverId, ukrainian)}</span>
        <span className="level0-dock-protagonist__cover">{ukrainian ? 'Легенда · Токіо' : 'Cover · Tokyo'}</span>
      </div>
      <div className="level0-dock-protagonist__paranoia" data-paranoia-tier={tier}>
        <div className="level0-dock-protagonist__paranoia-head">
          <span>{ukrainian ? 'Параноя' : 'Paranoia'}</span>
          <b title={hint ? (ukrainian ? hint.uk : hint.en) : undefined}>{tierLabel}</b>
        </div>
        <div
          className="level0-dock-protagonist__bar"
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
          <s aria-hidden="true" style={{ left: '40%' }} />
          <s aria-hidden="true" style={{ left: '70%' }} />
          <s aria-hidden="true" style={{ left: '90%' }} />
        </div>
      </div>
      <div className="level0-dock-lane__row" aria-label={ukrainian ? 'Здібності' : 'Abilities'}>
        {run.abilities.heldAbilityIds.slice(0, 3).map((abilityId) => {
          const state = resolveLevel0AbilityState(abilityId, run.paranoia);
          const definition = LEVEL0_ABILITY_CATALOG[abilityId];
          const reason = state.status === 'locked' && definition.tag !== 'hardened'
            ? `${ukrainian ? 'Заблокована' : 'Locked'} · ${localizeLevel0Copy(LEVEL0_PARANOIA_TIER_COPY[definition.tag.fragile], ukrainian)}`
            : undefined;
          return (
            <span
              key={abilityId}
              className="level0-dock-pill level0-dock-protagonist__ability"
              data-state={state.status}
              title={reason}
            >
              {localizeLevel0Copy(LEVEL0_ABILITY_COPY[abilityId].label, ukrainian)}
            </span>
          );
        })}
      </div>
      <button
        type="button"
        className="level0-dock-btn level0-dock-protagonist__character"
        data-testid="level0-character-open"
        ref={characterRef}
        disabled={disabled}
        onClick={onCharacter}
      >
        {ukrainian ? 'Персонаж' : 'Character'} <span className="level0-dock-key">C</span>
      </button>
    </section>
  );
};

export default Level0DockProtagonist;
