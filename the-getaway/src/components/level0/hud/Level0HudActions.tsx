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
  /** Absent outside the HIDZU operation, where there is no George talk. */
  onGeorge?: () => void;
  /** Opens the Case screen (J / C). */
  onCase?: () => void;
}

interface HudAction {
  id: string;
  label: string;
  keycap: string;
  onClick?: () => void;
  pressed?: boolean;
  /** Stays usable while the rest of the bar is locked behind a panel. */
  alwaysEnabled?: boolean;
  testId?: string;
}

/** Sound preference, shared with the audio engine through this key and event only. */
export const LEVEL0_AUDIO_MUTED_KEY = 'untagged-audio-muted';
export const LEVEL0_AUDIO_MUTE_EVENT = 'level0:audio-mute';

/** Bottom-centre strip: Observe (O), George (G), Case (J), Menu (Esc) and Sound (M), as words with their keys. */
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
      label: ukrainian ? 'Огляд' : 'Observe',
      keycap: 'O',
      onClick: onObserve,
      pressed: observationActive,
      testId: 'level0-observation',
    },
    {
      id: 'george',
      label: ukrainian ? 'Джордж' : 'George',
      keycap: 'G',
      onClick: onGeorge,
    },
    {
      id: 'case',
      label: ukrainian ? 'Справа' : 'Case',
      keycap: 'J',
      onClick: onCase,
      testId: 'level0-case-open',
    },
    {
      id: 'menu',
      label: ukrainian ? 'Меню' : 'Menu',
      keycap: 'Esc',
      onClick: onMenu,
      testId: 'level0-menu-open',
    },
    {
      id: 'sound',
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
        <button
          key={action.id}
          type="button"
          className={`level0-hud-actions__button level0-hud-actions__button--${action.id}`}
          aria-pressed={action.pressed}
          aria-keyshortcuts={action.keycap === 'Esc' ? 'Escape' : action.keycap}
          data-testid={action.testId}
          disabled={(disabled && !action.alwaysEnabled) || !action.onClick}
          onClick={action.onClick}
        >
          <span className="level0-hud-actions__label">{action.label}</span>
          <kbd className="level0-hud-actions__key" aria-hidden="true">{action.keycap}</kbd>
        </button>
      ))}
    </nav>
  );
};

export default Level0HudActions;
