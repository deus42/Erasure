import { dialogueLine } from '../../../content/levels/level0/dialogueCopy';
import type { BorrowedNameState } from '../../../game/level0/episode/hidzuOperation';
import './Level0HudIdentity.css';

const labels = {
  signed_in: 'identity.signed',
  traced_to_ban: 'identity.traced',
  wiped_clean: 'identity.wiped',
} as const;

export default function Level0HudIdentity({ state, ukrainian }: { state: BorrowedNameState; ukrainian: boolean }) {
  if (state === 'unused') return null;
  return (
    <span className="level0-hud-identity" data-testid="level0-identity" data-identity={state} role="status">
      {dialogueLine(labels[state], ukrainian)}
    </span>
  );
}
