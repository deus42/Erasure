import { useId, type CSSProperties, type Ref } from 'react';
import { GAME_TITLE } from '../../../content/brand';
import { dialogueLine } from '../../../content/levels/level0/dialogueCopy';
import './Level0MainMenu.css';

export interface Level0MainMenuSave {
  /** World clock of the save, HH:MM. */
  time: string;
}

export type Level0AudioBus = 'master' | 'music' | 'worldFx';

export interface Level0AudioMix {
  /** 0..1 */
  master: number;
  /** 0..1 */
  music: number;
  /** 0..1 */
  worldFx: number;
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
  /** Present ONLY when opened as the in-game pause menu (Esc); undefined on the opening REDACTED title screen. */
  audioMix?: Level0AudioMix;
  onAudioVolumeChange?: (bus: Level0AudioBus, value: number) => void;
}

const AUDIO_LEVELS: ReadonlyArray<{ bus: Level0AudioBus; en: string; uk: string }> = [
  { bus: 'master', en: 'Master', uk: 'Загальний' },
  { bus: 'music', en: 'Music', uk: 'Музика' },
  { bus: 'worldFx', en: 'World & FX', uk: 'Світ і звуки' },
];

type SliderStyle = CSSProperties & { '--level0-slider-pct': string };

interface AudioLevelProps {
  bus: Level0AudioBus;
  label: string;
  value: number;
  onChange: (bus: Level0AudioBus, value: number) => void;
}

const AudioLevel = ({ bus, label, value, onChange }: AudioLevelProps) => {
  const labelId = useId();
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100);
  const sliderStyle: SliderStyle = { '--level0-slider-pct': `${pct}%` };

  return (
    <div className="level0-menu__level">
      <span id={labelId} className="level0-menu__level-name">{label}</span>
      <input
        type="range"
        className="level0-menu__slider"
        data-testid={`level0-volume-${bus}`}
        min={0}
        max={100}
        step={1}
        value={pct}
        aria-labelledby={labelId}
        aria-valuetext={`${pct}%`}
        style={sliderStyle}
        onChange={(event) => onChange(bus, Number(event.currentTarget.value) / 100)}
      />
      <span className="level0-menu__level-value" aria-hidden="true">{pct}%</span>
    </div>
  );
};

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
  audioMix,
  onAudioVolumeChange,
}: Level0MainMenuProps) => (
  <section
    className="level0-entry level0-menu"
    data-testid="level0-start-menu"
    aria-labelledby="level0-menu-title"
  >
    <header className="level0-menu__top">
      <span>{ukrainian ? "Токіо, 2036 · Квартал HIDZU" : "Tokyo, 2036 · HIDZU Block"}</span>
    </header>

    <div className="level0-menu__body">
      <i className="level0-menu__rule" aria-hidden="true" />
      <h1 id="level0-menu-title" className="level0-menu__title">{GAME_TITLE}</h1>
      <p className="level0-menu__premise">{dialogueLine('menu.premise', ukrainian)}</p>
      {retiredSave ? (
        <p className="level0-menu__notice" data-testid="retired-save-notice">
          {ukrainian
            ? "Це збереження лишилося від попереднього прототипу. Почни нову гру, щоб зіграти в поточну версію."
            : "This save is from an earlier prototype. Start a new game to play the current build."}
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

      {audioMix && onAudioVolumeChange ? (
        <div
          className={muted ? 'level0-menu__audio is-muted' : 'level0-menu__audio'}
          data-testid="level0-pause-audio"
          role="group"
          aria-label={ukrainian ? 'Гучність' : 'Audio levels'}
        >
          <span className="level0-menu__audio-kicker" aria-hidden="true">{ukrainian ? 'Звук' : 'Audio'}</span>
          {AUDIO_LEVELS.map(({ bus, en, uk }) => (
            <AudioLevel
              key={bus}
              bus={bus}
              label={ukrainian ? uk : en}
              value={audioMix[bus]}
              onChange={onAudioVolumeChange}
            />
          ))}
        </div>
      ) : null}
    </div>

    <footer className="level0-menu__foot">
      <p className="level0-menu__civic">
        <span>{ukrainian ? "Громадське оголошення HIDZU" : "HIDZU civic notice"}</span>{' '}
        {ukrainian
          ? "Комендантська година починається о 22:00. Задля вашої безпеки незареєстрована присутність підлягає перевірці."
          : "Curfew begins at 22:00. For your safety, unregistered presence is subject to review."}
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
