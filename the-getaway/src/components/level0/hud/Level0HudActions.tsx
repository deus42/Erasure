import type { ReactNode } from 'react';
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
  testId?: string;
}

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

/** Bottom-centre pill: Observe (O), George (G), Dossier (J) and Menu (Esc). */
const Level0HudActions = ({
  ukrainian,
  disabled,
  observationActive,
  onObserve,
  onMenu,
  onGeorge,
  onDossier,
}: Level0HudActionsProps) => {
  const actions: HudAction[] = [
    {
      id: 'observe',
      label: observationActive
        ? ukrainian ? 'Продовжити рух' : 'Resume'
        : ukrainian ? 'Спостерігати' : 'Observe',
      keycap: 'O',
      icon: <EyeIcon />,
      onClick: onObserve,
      pressed: observationActive,
      testId: 'level0-observation',
    },
    {
      id: 'george',
      label: ukrainian ? 'Запитати Джорджа' : 'Ask George',
      keycap: 'G',
      icon: <GeorgeOrb className="level0-hud-actions__orb" />,
      onClick: onGeorge,
    },
    {
      id: 'dossier',
      label: ukrainian ? 'Що я знаю' : 'What I know',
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
  ];
  return (
    <nav className="level0-hud-actions" aria-label={ukrainian ? 'Дії' : 'Actions'}>
      {actions.map((action) => (
        <button
          key={action.id}
          type="button"
          className="level0-hud-actions__button"
          title={`${action.label} (${action.keycap})`}
          aria-label={action.label}
          aria-pressed={action.pressed}
          data-testid={action.testId}
          disabled={disabled || !action.onClick}
          onClick={action.onClick}
        >
          {action.icon}
          <span className="level0-hud-actions__key" aria-hidden="true">{action.keycap}</span>
        </button>
      ))}
    </nav>
  );
};

export default Level0HudActions;
