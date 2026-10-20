import type { Ref } from 'react';
import GeorgeOrb from './GeorgeOrb';
import './Level0MainMenu.css';

export interface Level0MainMenuSave {
  /** World clock of the save, HH:MM. */
  time: string;
  cover: string;
}

export interface Level0MainMenuProps {
  ukrainian: boolean;
  /** The Bible is open over the menu. */
  covered: boolean;
  /** Continue is hidden when there is nothing to continue. */
  save: Level0MainMenuSave | null;
  /** Departure time of the saved attempt (GDR-SAFE-002); null hides Restart. */
  departureTime: string | null;
  retiredSave: boolean;
  newGameRef?: Ref<HTMLButtonElement>;
  onNewGame: () => void;
  onContinue: () => void;
  onRestart: () => void;
  onBible: () => void;
  onToggleLanguage: () => void;
}

// Block 1, V2c: the May menu card in the v9 look. No world behind it: the game is not mounted yet.
const Level0MainMenu = ({
  ukrainian,
  covered,
  save,
  departureTime,
  retiredSave,
  newGameRef,
  onNewGame,
  onContinue,
  onRestart,
  onBible,
  onToggleLanguage,
}: Level0MainMenuProps) => (
  <main
    className="level0-entry level0-menu"
    data-testid="level0-start-menu"
    inert={covered ? true : undefined}
    aria-hidden={covered ? true : undefined}
  >
    <section className="level0-menu__card" aria-labelledby="level0-menu-title">
      <GeorgeOrb className="level0-menu__orb" />
      <p className="level0-menu__overline">The Getaway · {ukrainian ? 'Рівень 0' : 'Level 0'}</p>
      <h1 id="level0-menu-title" className="level0-menu__title">Tokyo Escape</h1>
      <p className="level0-menu__sub">
        {ukrainian
          ? 'Один вечір. Один квартал. Ліки для Ліри, вихід для тебе.'
          : 'One evening. One district. Medicine for Lira, a way out for you.'}
      </p>
      {retiredSave ? (
        <p className="level0-menu__notice" data-testid="retired-save-notice">
          {ukrainian
            ? 'Старе збереження прототипу несумісне. Почніть Нову гру, щоб створити спробу за чинними правилами.'
            : 'A retired prototype save is incompatible. Start New Game to create an attempt under the current rules.'}
        </p>
      ) : null}
      <div className="level0-menu__buttons">
        <button
          type="button"
          className="level0-menu__btn level0-menu__btn--primary"
          data-testid="level0-new-game"
          ref={newGameRef}
          onClick={onNewGame}
        >
          {ukrainian ? 'Нова гра' : 'New game'}
        </button>
        {save ? (
          <button type="button" className="level0-menu__btn" data-testid="level0-continue" onClick={onContinue}>
            <span>{ukrainian ? 'Продовжити' : 'Continue'}</span>{' '}
            <span className="level0-menu__key">{save.time} · {save.cover}</span>
          </button>
        ) : null}
        {departureTime !== null ? (
          <button
            type="button"
            className="level0-menu__btn"
            data-testid="level0-restart-attempt-menu"
            onClick={onRestart}
          >
            <span>{ukrainian ? 'Заново з виходу' : 'Restart from departure'}</span>{' '}
            <span className="level0-menu__key">{departureTime}</span>
          </button>
        ) : null}
        <button type="button" className="level0-menu__btn" data-testid="level0-bible-open" onClick={onBible}>
          <span>{ukrainian ? 'Біблія ігрового дизайну' : 'Game Design Bible'}</span>{' '}
          <span className="level0-menu__key">F1</span>
        </button>
        <button
          type="button"
          className="level0-menu__btn"
          data-testid="level0-locale-toggle"
          aria-label={ukrainian ? 'Switch language to English' : 'Перемкнути мову на українську'}
          onClick={onToggleLanguage}
        >
          <span>{ukrainian ? 'Мова' : 'Language'}</span>{' '}
          <span className="level0-menu__key">{ukrainian ? 'УК' : 'EN'}</span>
        </button>
      </div>
      <footer className="level0-menu__foot">
        <span>
          <b className={ukrainian ? undefined : 'is-current'}>EN</b> · <b className={ukrainian ? 'is-current' : undefined}>УК</b>
        </span>
        <span>{ukrainian ? 'Альфа · Рівень 0' : 'Alpha · Level 0'}</span>
      </footer>
    </section>
    <aside className="level0-menu__civic">
      <span>{ukrainian ? 'Громадське повідомлення HIDZU' : 'HIDZU civic notice'}</span>
      <p>
        {ukrainian
          ? 'Комендантська година починається о 22:00. Незареєстровану присутність після неї перевіряють заради вашої безпеки.'
          : 'Curfew begins at 22:00. Unregistered presence after curfew is reviewed for your safety.'}
      </p>
    </aside>
  </main>
);

export default Level0MainMenu;
