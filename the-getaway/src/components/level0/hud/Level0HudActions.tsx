import { useCallback, useEffect, useState, type ReactNode } from 'react';
import GeorgeOrb from './GeorgeOrb';
import './Level0HudActions.css';

export interface Level0HudActionsProps {
  ukrainian: boolean;
  disabled: boolean;
  observationActive: boolean;
  onObserve: () => void;
  onMenu: () => void;
  /** Absent outside the HIDZU operation, where there is no George talk or dossier. */
  onGeorge?: () => void;
  onDossier?: () => void;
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

const readMuted = (): boolean => {
  try {
    return window.localStorage.getItem(LEVEL0_AUDIO_MUTED_KEY) === '1';
  } catch {
    return false;
  }
};

const announceMuted = (muted: boolean): void => {
  window.dispatchEvent(new CustomEvent<boolean>(LEVEL0_AUDIO_MUTE_EVENT, { detail: muted }));
};

const EyeIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M2 12 C5 6.5 9 4 12 4 C15 4 19 6.5 22 12 C19 17.5 15 20 12 20 C9 20 5 17.5 2 12 Z" fill="none" stroke="currentColor" strokeWidth="1.6" />
    <circle cx="12" cy="12" r="3.2" fill="currentColor" />
  </svg>
);

const DossierIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M6 3h8l4 4v14H6z M14 3v4h4 M9 12h6 M9 16h6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
  </svg>
);

const MenuIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 7h16 M4 12h16 M4 17h16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

const SoundIcon = ({ muted }: { muted: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 9h4l5-4v14l-5-4H4z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    {muted ? (
      <path d="M16 9l5 6 M21 9l-5 6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    ) : (
      <path d="M16 9.5a3.5 3.5 0 0 1 0 5 M18.5 7a7 7 0 0 1 0 10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    )}
  </svg>
);

/** Bottom-centre bar: labelled Observe (O), George (G), Dossier (J), Menu (Esc) and Sound (M). */
const Level0HudActions = ({
  ukrainian,
  disabled,
  observationActive,
  onObserve,
  onMenu,
  onGeorge,
  onDossier,
}: Level0HudActionsProps) => {
  const [muted, setMuted] = useState(readMuted);

  // Tell the audio engine the stored preference once, then on every change.
  useEffect(() => {
    announceMuted(muted);
  }, [muted]);

  const toggleMuted = useCallback(() => {
    setMuted((current) => {
      const next = !current;
      try {
        window.localStorage.setItem(LEVEL0_AUDIO_MUTED_KEY, next ? '1' : '0');
      } catch {
        // Storage can be blocked; the toggle still works for this session.
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const handleMuteKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'm' && event.code !== 'KeyM') return;
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (target && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))) return;
      event.preventDefault();
      toggleMuted();
    };
    window.addEventListener('keydown', handleMuteKey);
    return () => window.removeEventListener('keydown', handleMuteKey);
  }, [toggleMuted]);

  const actions: HudAction[] = [
    {
      id: 'observe',
      label: ukrainian ? 'Огляд' : 'Observe',
      keycap: 'O',
      icon: <EyeIcon />,
      onClick: onObserve,
      pressed: observationActive,
      testId: 'level0-observation',
    },
    {
      id: 'george',
      label: ukrainian ? 'Джордж' : 'George',
      keycap: 'G',
      icon: <GeorgeOrb className="level0-hud-actions__orb" />,
      onClick: onGeorge,
    },
    {
      id: 'dossier',
      label: ukrainian ? 'Досьє' : 'Dossier',
      keycap: 'J',
      icon: <DossierIcon />,
      onClick: onDossier,
    },
    {
      id: 'menu',
      label: ukrainian ? 'Меню' : 'Menu',
      keycap: 'Esc',
      icon: <MenuIcon />,
      onClick: onMenu,
      testId: 'level0-menu-open',
    },
    {
      id: 'sound',
      label: muted ? (ukrainian ? 'Вимк.' : 'Muted') : (ukrainian ? 'Звук' : 'Sound'),
      keycap: 'M',
      icon: <SoundIcon muted={muted} />,
      onClick: toggleMuted,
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
          {action.icon}
          <span className="level0-hud-actions__label">{action.label}</span>
          <kbd className="level0-hud-actions__key" aria-hidden="true">{action.keycap}</kbd>
        </button>
      ))}
    </nav>
  );
};

export default Level0HudActions;
