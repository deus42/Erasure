import { Fragment, type ReactNode } from 'react';
import './Level0HudActions.css';

export interface Level0HudActionsProps {
  ukrainian: boolean;
  disabled: boolean;
  observationActive: boolean;
  /** Sound preference; the shell owns it so the menu and the street share one toggle. */
  muted: boolean;
  onToggleMute: () => void;
  onObserve: () => void;
  onMenu: () => void;
  /** Absent outside the HIDZU operation, where the phone has nothing to say. */
  onGeorge?: () => void;
  /** Opens the Case screen (J / C). */
  onCase?: () => void;
}

interface HudAction {
  id: string;
  label: string;
  keycap: string;
  icon: ReactNode;
  onClick?: () => void;
  pressed?: boolean;
  /** Stays usable while the rest of the bar is locked behind a panel. */
  alwaysEnabled?: boolean;
  testId?: string;
}

/** Sound preference, shared with the audio engine through this key and event only. */
export const LEVEL0_AUDIO_MUTED_KEY = 'untagged-audio-muted';
export const LEVEL0_AUDIO_MUTE_EVENT = 'level0:audio-mute';

// 14px monochrome glyphs; colour follows the button text.
const EyeIcon = () => (
  <svg className="level0-hud-actions__icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M2 12 C5 6.5 9 4 12 4 C15 4 19 6.5 22 12 C19 17.5 15 20 12 20 C9 20 5 17.5 2 12 Z" fill="none" stroke="currentColor" strokeWidth="1.8" />
    <circle cx="12" cy="12" r="3.2" fill="currentColor" />
  </svg>
);

// A plain burner handset: body, screen line and speaker slot, same weight as the other icons.
const GeorgeIcon = () => (
  <svg className="level0-hud-actions__icon" viewBox="0 0 24 24" aria-hidden="true">
    <rect x="6.5" y="2.5" width="11" height="19" rx="2.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
    <path d="M10.5 5.5h3 M10 18.2h4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const CaseIcon = () => (
  <svg className="level0-hud-actions__icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M6 3h8l4 4v14H6z M14 3v4h4 M9 12h6 M9 16h6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
  </svg>
);

const MenuIcon = () => (
  <svg className="level0-hud-actions__icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 7h16 M4 12h16 M4 17h16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const SoundIcon = ({ muted }: { muted: boolean }) => (
  <svg className="level0-hud-actions__icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 9h4l5-4v14l-5-4H4z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    {muted ? (
      <path d="M16 9l5 6 M21 9l-5 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    ) : (
      <path d="M16 9.5a3.5 3.5 0 0 1 0 5 M18.5 7a7 7 0 0 1 0 10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    )}
  </svg>
);

/** Bottom-centre dock: Observe (O), Phone (G), Case (J) | Menu (Esc), Sound (M), each with an icon, a label and a keycap. */
const Level0HudActions = ({
  ukrainian,
  disabled,
  observationActive,
  muted,
  onToggleMute,
  onObserve,
  onMenu,
  onGeorge,
  onCase,
}: Level0HudActionsProps) => {
  const actions: HudAction[] = [
    {
      id: 'observe',
      icon: <EyeIcon />,
      label: ukrainian ? 'Огляд' : 'Observe',
      keycap: 'O',
      onClick: onObserve,
      pressed: observationActive,
      testId: 'level0-observation',
    },
    {
      id: 'george',
      icon: <GeorgeIcon />,
      label: ukrainian ? 'Телефон' : 'Phone',
      keycap: 'G',
      onClick: onGeorge,
    },
    {
      id: 'case',
      icon: <CaseIcon />,
      label: ukrainian ? 'Справа' : 'Case',
      keycap: 'J',
      onClick: onCase,
      testId: 'level0-case-open',
    },
    {
      id: 'menu',
      icon: <MenuIcon />,
      label: ukrainian ? 'Меню' : 'Menu',
      keycap: 'Esc',
      onClick: onMenu,
      testId: 'level0-menu-open',
    },
    {
      id: 'sound',
      icon: <SoundIcon muted={muted} />,
      label: muted ? (ukrainian ? 'Вимк.' : 'Muted') : (ukrainian ? 'Звук' : 'Sound'),
      keycap: 'M',
      onClick: onToggleMute,
      pressed: muted,
      alwaysEnabled: true,
      testId: 'level0-sound-toggle',
    },
  ];
  return (
    <nav className="level0-hud-actions" aria-label={ukrainian ? 'Дії' : 'Actions'}>
      {actions.map((action) => (
        <Fragment key={action.id}>
          {/* One hairline splits the play actions from the system ones. */}
          {action.id === 'menu' ? <span className="level0-hud-actions__divider" aria-hidden="true" /> : null}
          <button
            type="button"
            className={`level0-hud-actions__button level0-hud-actions__button--${action.id}`}
            aria-pressed={action.pressed}
            aria-keyshortcuts={action.keycap === 'Esc' ? 'Escape' : action.keycap}
            data-testid={action.testId}
            disabled={(disabled && !action.alwaysEnabled) || !action.onClick}
            onClick={action.onClick}
          >
            {action.icon}
            <span className="level0-hud-actions__label">{action.label}</span>
            <kbd className="level0-hud-actions__key" aria-hidden="true">{action.keycap}</kbd>
          </button>
        </Fragment>
      ))}
    </nav>
  );
};

export default Level0HudActions;
