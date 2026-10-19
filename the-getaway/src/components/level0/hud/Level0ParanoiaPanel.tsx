import type { CSSProperties } from 'react';
import type { Level0ParanoiaTier } from '../../../game/level0/rpg/types';
import { LEVEL0_PARANOIA_TIER_COPY, localizeLevel0Copy } from '../level0RpgCopy';
import './Level0ParanoiaPanel.css';

// Next-threshold hint by tier (V2 §4). The value itself is never printed (GDR-UI-005).
const NEXT_THRESHOLD_HINT: Partial<Record<Level0ParanoiaTier, { en: string; uk: string }>> = {
  calm: { en: 'Uneasy at 40', uk: 'Тривога з 40' },
  uneasy: { en: 'Shaken at 70', uk: 'Похитнутий стан з 70' },
  shaken: { en: 'Breaking at 90', uk: 'На межі з 90' },
  breaking: { en: 'Breakdown at 100', uk: 'Зрив на 100' },
};

export interface Level0ParanoiaPanelProps {
  paranoia: number;
  tier: Level0ParanoiaTier;
  pursuit: boolean;
  ukrainian: boolean;
}

const Level0ParanoiaPanel = ({ paranoia, tier, pursuit, ukrainian }: Level0ParanoiaPanelProps) => {
  const tierLabel = localizeLevel0Copy(LEVEL0_PARANOIA_TIER_COPY[tier], ukrainian);
  const hint = NEXT_THRESHOLD_HINT[tier];
  return (
    <section
      className={`level0-paranoia-panel${pursuit ? ' is-pursuit' : ''}`}
      data-testid="level0-paranoia-panel"
      data-paranoia-tier={tier}
    >
      <div className="level0-paranoia-panel__head">
        <span>{ukrainian ? 'Параноя' : 'Paranoia'}</span>
        <em>{tierLabel}</em>
      </div>
      <div
        className="level0-paranoia-panel__bar"
        data-testid="level0-paranoia-slider-hud"
        role="meter"
        aria-label={ukrainian ? 'Параноя' : 'Paranoia'}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={paranoia}
        aria-valuetext={tierLabel}
        style={{ '--paranoia-position': `${paranoia}%` } as CSSProperties}
      >
        <i aria-hidden="true" />
        <s aria-hidden="true" style={{ left: '40%' }} />
        <s aria-hidden="true" style={{ left: '70%' }} />
        <s aria-hidden="true" style={{ left: '90%' }} />
      </div>
      {hint ? <small>{ukrainian ? hint.uk : hint.en}</small> : null}
    </section>
  );
};

export default Level0ParanoiaPanel;
