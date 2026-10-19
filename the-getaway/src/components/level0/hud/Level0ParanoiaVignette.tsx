import type { Level0ParanoiaTier } from '../../../game/level0/rpg/types';
import './Level0ParanoiaVignette.css';

export interface Level0ParanoiaVignetteProps {
  tier: Level0ParanoiaTier;
  pursuit: boolean;
}

// Screen edge by Paranoia tier and the pursuit pulse (F0 §8). Presentation only.
const Level0ParanoiaVignette = ({ tier, pursuit }: Level0ParanoiaVignetteProps) => (
  <div
    className={`level0-paranoia-vignette${pursuit ? ' is-pursuit' : ''}`}
    data-testid="level0-paranoia-vignette"
    data-paranoia-tier={tier}
    aria-hidden="true"
  />
);

export default Level0ParanoiaVignette;
