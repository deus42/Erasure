import type { ReactNode } from 'react';
import type { TacticalCommand, TacticalState } from '../../../game/level0/episode/steering';
import './Level0HudTactical.css';

export interface Level0HudTacticalProps {
  ukrainian: boolean;
  /** Locked behind a panel, a talk, an ending or Observation. */
  disabled: boolean;
  tactical: TacticalState;
  /** The scene is waiting for a token throw target. */
  aimingDistraction: boolean;
  /** Locker extraction or terminal access holds both hands: the umbrella stays folded. */
  handsBusy: boolean;
  /** Indoors there is no rain: the umbrella stays folded and its slot is disabled. */
  inWarehouse?: boolean;
  onCommand: (command: TacticalCommand) => void;
}

interface TacticalSlot {
  id: 'sneak' | 'umbrella' | 'distract';
  label: string;
  /** Full keycap, and the narrow one compact screens show instead. */
  keycap: string;
  compactKeycap?: string;
  shortcut: string;
  icon: ReactNode;
  pressed: boolean;
  disabled: boolean;
  command: TacticalCommand;
  inCover?: boolean;
  indoors?: boolean;
}

// 14px monochrome glyphs; colour follows the button text, as in the actions dock.
const SneakIcon = () => (
  <svg className="level0-hud-tactical__icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M3 13 C6 9.5 9 8 12 8 C15 8 18 9.5 21 13" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <circle cx="12" cy="12.5" r="2.4" fill="currentColor" />
    <path d="M4 18h16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const UmbrellaIcon = () => (
  <svg className="level0-hud-tactical__icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M3 12 C3 7 7 3.5 12 3.5 C17 3.5 21 7 21 12 Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M12 12v6.5a2 2 0 0 1-4 0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const TokenIcon = () => (
  <svg className="level0-hud-tactical__icon" viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="9" cy="12" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
    <path d="M16 7.5a6.5 6.5 0 0 1 0 9 M19 5a10 10 0 0 1 0 14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

/** Bottom-right tactical bar: Sneak (Shift), Umbrella (1), Token (2). Mirrors the actions dock. */
const Level0HudTactical = ({
  ukrainian,
  disabled,
  tactical,
  aimingDistraction,
  handsBusy,
  inWarehouse = false,
  onCommand,
}: Level0HudTacticalProps) => {
  const sneakLabel = tactical.inCover
    ? (ukrainian ? 'Укриття' : 'In cover')
    : (ukrainian ? 'Тихо' : 'Sneak');
  const slots: TacticalSlot[] = [
    {
      id: 'sneak',
      icon: <SneakIcon />,
      label: sneakLabel,
      keycap: 'Shift',
      compactKeycap: '⇧',
      shortcut: 'Shift',
      pressed: tactical.stance === 'sneak',
      disabled,
      command: 'toggle-sneak',
      inCover: tactical.inCover,
    },
    {
      id: 'umbrella',
      icon: <UmbrellaIcon />,
      label: ukrainian ? 'Парасолька' : 'Umbrella',
      keycap: '1',
      shortcut: '1',
      pressed: tactical.umbrellaOpen,
      disabled: disabled || !tactical.umbrellaOwned || handsBusy || inWarehouse,
      command: 'toggle-umbrella',
      indoors: inWarehouse,
    },
    {
      id: 'distract',
      icon: <TokenIcon />,
      label: `${ukrainian ? 'Жетон' : 'Token'} · ${tactical.distractionsLeft}`,
      keycap: '2',
      shortcut: '2',
      pressed: aimingDistraction,
      disabled: disabled ||
        (!aimingDistraction && (tactical.distractionsLeft <= 0 || tactical.distractionCooldown > 0)),
      command: 'toggle-distract-aim',
    },
  ];

  return (
    <nav
      className="level0-hud-tactical"
      aria-label={ukrainian ? 'Тактика' : 'Tactics'}
      data-testid="level0-hud-tactical"
    >
      {slots.map((slot) => (
        <button
          key={slot.id}
          type="button"
          className={`level0-hud-tactical__button level0-hud-tactical__button--${slot.id}`}
          aria-pressed={slot.pressed}
          aria-keyshortcuts={slot.shortcut}
          data-testid={`level0-tactical-${slot.id}`}
          data-in-cover={slot.inCover ? 'true' : undefined}
          data-indoors={slot.indoors ? 'true' : undefined}
          disabled={slot.disabled}
          onClick={() => onCommand(slot.command)}
        >
          {slot.icon}
          <span className="level0-hud-tactical__label">{slot.label}</span>
          <kbd className="level0-hud-tactical__key" aria-hidden="true">
            {slot.compactKeycap ? (
              <>
                <span className="level0-hud-tactical__key-full">{slot.keycap}</span>
                <span className="level0-hud-tactical__key-compact">{slot.compactKeycap}</span>
              </>
            ) : slot.keycap}
          </kbd>
        </button>
      ))}
    </nav>
  );
};

export default Level0HudTactical;
