import type { Ref } from 'react';
import GeorgeOrb from './GeorgeOrb';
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
  newGameRef?: Ref<HTMLButtonElement>;
  onNewGame: () => void;
  onContinue: () => void;
  onRestart: () => void;
  onToggleLanguage: () => void;
}

// The Untagged title card. No world behind it: the game is not mounted yet.
const Level0MainMenu = ({
  ukrainian,
  save,
  departureTime,
  retiredSave,
  newGameRef,
  onNewGame,
  onContinue,
  onRestart,
  onToggleLanguage,
}: Level0MainMenuProps) => (
  <main
    className="level0-entry level0-menu"
    data-testid="level0-start-menu"
  >
    <section className="level0-menu__card" aria-labelledby="level0-menu-title">
      <GeorgeOrb className="level0-menu__orb" />
      <p className="level0-menu__overline">
        <span lang="ja">未登録</span> · {ukrainian ? 'Токіо 2036' : 'Tokyo 2036'}
      </p>
      <h1 id="level0-menu-title" className="level0-menu__title">UNTAGGED</h1>
      <p className="level0-menu__sub">
        {ukrainian
          ? 'Один вечір. Один квартал. Одинадцять пацієнтів і викритий склад.'
          : 'One evening. One district. Eleven patients and an exposed warehouse.'}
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
            <span className="level0-menu__key">{save.time} · UNTAGGED</span>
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
        <span>{ukrainian ? 'Альфа · Справа 1' : 'Alpha · Case 1'}</span>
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
