import type { Ref } from 'react';
import { GAME_TITLE } from '../../../content/brand';
import { dialogueLine } from '../../../content/levels/level0/dialogueCopy';
import './Level0MainMenu.css';

export interface Level0MainMenuSave {
  /** World clock of the save, HH:MM. */
  time: string;
}

export interface Level0MainMenuProps {
  ukrainian: boolean;
  /** Continue is hidden when there is nothing to continue. */
  save: Level0MainMenuSave | null;
  /** Departure time of the saved attempt (GDR-SAFE-002); null hides Restart. */
  departureTime: string | null;
  retiredSave: boolean;
  /** Sound preference, owned by the shell and shared with the street HUD. */
  muted: boolean;
  newGameRef?: Ref<HTMLButtonElement>;
  onNewGame: () => void;
  onContinue: () => void;
  onRestart: () => void;
  onToggleLanguage: () => void;
  onToggleMute: () => void;
}

// The title screen sits over the live, raining street: an ink veil on the left, the city breathing on the right.
const Level0MainMenu = ({
  ukrainian,
  save,
  departureTime,
  retiredSave,
  muted,
  newGameRef,
  onNewGame,
  onContinue,
  onRestart,
  onToggleLanguage,
  onToggleMute,
}: Level0MainMenuProps) => (
  <section
    className="level0-entry level0-menu"
    data-testid="level0-start-menu"
    aria-labelledby="level0-menu-title"
  >
    <header className="level0-menu__top">
      <span>{ukrainian ? 'Токіо · 2036 · Квартал HIDZU' : 'Tokyo · 2036 · HIDZU Block'}</span>
    </header>

    <div className="level0-menu__body">
      <i className="level0-menu__rule" aria-hidden="true" />
      <h1 id="level0-menu-title" className="level0-menu__title">{GAME_TITLE}</h1>
      <p className="level0-menu__premise">{dialogueLine('menu.premise', ukrainian)}</p>
      {retiredSave ? (
        <p className="level0-menu__notice" data-testid="retired-save-notice">
          {ukrainian
            ? 'Старе збереження прототипу несумісне. Почніть нову гру, щоб створити спробу за чинними правилами.'
            : 'A retired prototype save is incompatible. Start a new game to create an attempt under the current rules.'}
        </p>
      ) : null}

      <nav className="level0-menu__links" aria-label={ukrainian ? 'Головне меню' : 'Main menu'}>
        <button
          type="button"
          className="level0-menu__link is-primary"
          data-testid="level0-new-game"
          ref={newGameRef}
          onClick={onNewGame}
        >
          {ukrainian ? 'Нова гра' : 'New game'}
        </button>
        {save ? (
          <button type="button" className="level0-menu__link" data-testid="level0-continue" onClick={onContinue}>
            <span>{ukrainian ? 'Продовжити' : 'Continue'}</span>{' '}
            <span className="level0-menu__meta">{save.time}</span>
          </button>
        ) : null}
        {departureTime !== null ? (
          <button
            type="button"
            className="level0-menu__link"
            data-testid="level0-restart-attempt-menu"
            onClick={onRestart}
          >
            <span>{ukrainian ? 'Заново з виходу' : 'Restart from departure'}</span>{' '}
            <span className="level0-menu__meta">{departureTime}</span>
          </button>
        ) : null}
        <button
          type="button"
          className="level0-menu__link"
          data-testid="level0-locale-toggle"
          aria-label={ukrainian ? 'Switch language to English' : 'Перемкнути мову на українську'}
          onClick={onToggleLanguage}
        >
          <span>{ukrainian ? 'Мова' : 'Language'}</span>{' '}
          <span className="level0-menu__meta">
            <b className={ukrainian ? 'is-current' : undefined}>{ukrainian ? 'УК' : 'UK'}</b>
            {' / '}
            <b className={ukrainian ? undefined : 'is-current'}>EN</b>
          </span>
        </button>
      </nav>
    </div>

    <footer className="level0-menu__foot">
      <p className="level0-menu__civic">
        <span>{ukrainian ? 'HIDZU · Громадське повідомлення' : 'HIDZU · Civic notice'}</span>{' '}
        {ukrainian
          ? 'Комендантська година о 22:00. Незареєстровану присутність перевіряють заради вашої безпеки.'
          : 'Curfew begins at 22:00. Unregistered presence is reviewed for your safety.'}
      </p>
      <button
        type="button"
        className="level0-menu__sound"
        data-testid="level0-sound-toggle"
        aria-pressed={muted}
        aria-keyshortcuts="M"
        onClick={onToggleMute}
      >
        <span>{muted ? (ukrainian ? 'Вимк.' : 'Muted') : (ukrainian ? 'Звук' : 'Sound')}</span>
        {' · '}
        <kbd>M</kbd>
      </button>
    </footer>
  </section>
);

export default Level0MainMenu;
