import { useEffect, useRef } from 'react';
import { CHARACTER_SPRITE_MANIFEST_BY_ID, HIDZU_EPISODE_ACTOR_MANIFEST } from '../../content/characters/spriteManifest';
import { currentStep } from '../../game/level0/episode/currentStep';
import {
  LEVEL0_ABILITY_CATALOG,
  deriveLevel0ParanoiaTier,
  resolveLevel0AbilityState,
} from '../../game/level0/rpg/gates';
import { LEVEL0_RESEARCH_CATALOG } from '../../game/level0/rpg/research';
import type { Level0AbilityId, Level0ParanoiaTier } from '../../game/level0/rpg/types';
import type { Level0RunState } from '../../game/level0/runtime/types';
import { deriveCityBureaucraticNotices } from '../../game/level0/scene/civicDisplayCopy';
import { DossierTimetable } from './HidzuEpisodeInteraction';
import Level0DistrictMapSvg from './hud/Level0DistrictMapSvg';
import { Level0ParanoiaMeter } from './hud/Level0HudHero';
import {
  LEVEL0_ABILITY_COPY,
  LEVEL0_PARANOIA_TIER_COPY,
  describeLevel0Fact,
  describeLevel0ParanoiaEvent,
  describeLevel0Source,
  localizeLevel0Copy,
} from './level0RpgCopy';
import './Level0CharacterPanel.css';

interface Level0CharacterPanelProps {
  run: Level0RunState;
  ukrainian: boolean;
  onClose: () => void;
}

/** What each Paranoia tier changes, in one line per tier (breakdown ends the evening and is not listed). */
const TIER_CONSEQUENCES: ReadonlyArray<{ tier: Level0ParanoiaTier; en: string; uk: string }> = [
  { tier: 'calm', en: 'Calm · 3.5s latch', uk: 'Спокій · засувка 3,5 с' },
  { tier: 'tense', en: 'Tense · calm lie locked', uk: 'Напруга · спокійна брехня закрита' },
  { tier: 'on_edge', en: 'On the edge · 5.5s latch', uk: 'На межі · засувка 5,5 с' },
];

type AbilityState = 'lit' | 'locked' | 'available' | 'missing';

const formatClock = (minute: number): string => {
  const clamped = Math.max(0, Math.min(24 * 60, Math.floor(minute)));
  return `${String(Math.floor(clamped / 60)).padStart(2, '0')}:${String(clamped % 60).padStart(2, '0')}`;
};

// The unified Case screen (J / C): who the hero is and how much pressure he carries on the
// left, the case and the city on the right. One sheet, no tabs, no scrolling at 1920×1080.
const Level0CharacterPanel = ({ run, ukrainian, onClose }: Level0CharacterPanelProps) => {
  const dialogRef = useRef<HTMLElement>(null);
  const t = (en: string, uk: string) => (ukrainian ? uk : en);
  const portrait = run.hidzuEpisode
    ? HIDZU_EPISODE_ACTOR_MANIFEST.portrait
    : CHARACTER_SPRITE_MANIFEST_BY_ID[run.identity.appearancePresetId]?.portrait.path;
  const tier = deriveLevel0ParanoiaTier(run.paranoia);
  const tierLabel = localizeLevel0Copy(LEVEL0_PARANOIA_TIER_COPY[tier], ukrainian);
  const knownFacts = Object.values(run.facts.known);
  const latestParanoiaEvent = run.rpg.paranoiaEvents[run.rpg.paranoiaEvents.length - 1];
  const notices = deriveCityBureaucraticNotices(run, ukrainian);
  const targets = currentStep(run, ukrainian).targets;
  const held = run.abilities.heldAbilityIds;

  // Held abilities first, then the ones safehouse research can still teach.
  const researchByAbility = new Map(
    Object.values(LEVEL0_RESEARCH_CATALOG).map((option) => [option.grantedAbilityId, option] as const)
  );
  const abilityIds: Level0AbilityId[] = [
    ...held,
    ...[...researchByAbility.keys()].filter((abilityId) => !held.includes(abilityId)),
  ];

  const abilityStatus = (abilityId: Level0AbilityId): { state: AbilityState; label: string } => {
    if (!held.includes(abilityId)) {
      const option = researchByAbility.get(abilityId);
      const researchState = option ? run.abilities.researchState[option.id] : 'unavailable';
      return researchState === 'available'
        ? { state: 'available', label: t('Available at safehouse', 'Доступно в сховку') }
        : { state: 'missing', label: t('Needs contact fact', 'Потрібен факт від контакту') };
    }
    const definition = LEVEL0_ABILITY_CATALOG[abilityId];
    if (definition.tag !== 'hardened' && resolveLevel0AbilityState(abilityId, run.paranoia).status === 'locked') {
      return {
        state: 'locked',
        label: `${t('Locked', 'Згасла')} · ${localizeLevel0Copy(LEVEL0_PARANOIA_TIER_COPY[definition.tag.fragile], ukrainian)}`,
      };
    }
    return {
      state: 'lit',
      label: definition.tag === 'hardened' ? t('Lit · hardened', 'Активна · стійка') : t('Lit · fragile', 'Активна · крихка'),
    };
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    const trapFocus = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
      ));
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !dialog.contains(active))) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && (active === last || !dialog.contains(active))) {
        event.preventDefault();
        first?.focus();
      }
    };
    dialog.addEventListener('keydown', trapFocus);
    return () => dialog.removeEventListener('keydown', trapFocus);
  }, []);

  return (
    <section
      ref={dialogRef}
      className="level0-character"
      data-testid="level0-character-panel"
      role="dialog"
      aria-modal="true"
      aria-labelledby="level0-character-title"
    >
      <div className="level0-character__sheet">
        <header className="level0-character__head">
          <h2 id="level0-character-title" className="level0-character__title">
            {t('Case · Lot 041', 'Справа · Партія 041')}
          </h2>
          <div className="level0-character__head-right">
            <time className="level0-character__clock">{formatClock(run.worldClock.currentMinute)}</time>
            <button
              type="button"
              className="level0-character__close"
              data-testid="level0-character-close"
              autoFocus
              onClick={onClose}
            >
              {t('Close', 'Закрити')} <kbd className="level0-character__key">Esc</kbd>
            </button>
          </div>
        </header>

        <div className="level0-character__body">
          <div className="level0-character__col level0-character__col--identity">
            <section className="level0-character__ident">
              {portrait ? <img className="level0-character__portrait" src={portrait} alt="" /> : null}
              <div className="level0-character__ident-text">
                <strong className="level0-character__registry" data-testid="level0-character-registry">
                  UNTAGGED · {t('Unregistered', 'Без запису')}
                </strong>
                <p className="level0-character__erased">
                  {t('Record erased 14 months ago · reason sealed', 'Запис видалено 14 місяців тому · підстава прихована')}
                </p>
              </div>
            </section>

            <section className="level0-character__section level0-character__paranoia" data-tier={tier}>
              <div className="level0-character__row-head">
                <h3 className="level0-character__label">{t('Paranoia', 'Параноя')}</h3>
                <b className="level0-character__tier">{tierLabel}</b>
              </div>
              <Level0ParanoiaMeter value={run.paranoia} tier={tier} ukrainian={ukrainian} surface="character" />
              <ul className="level0-character__tiers">
                {TIER_CONSEQUENCES.map((entry) => (
                  <li key={entry.tier} data-active={entry.tier === tier ? 'true' : undefined}>
                    {ukrainian ? entry.uk : entry.en}
                  </li>
                ))}
              </ul>
              {latestParanoiaEvent ? (
                <p className="level0-character__stress">{describeLevel0ParanoiaEvent(latestParanoiaEvent, ukrainian)}</p>
              ) : null}
            </section>

            <section className="level0-character__section level0-character__abilities-section">
              <h3 className="level0-character__label">{t('Abilities', 'Здібності')}</h3>
              <ul className="level0-character__abilities">
                {abilityIds.map((abilityId) => {
                  const status = abilityStatus(abilityId);
                  return (
                    <li key={abilityId} className="level0-character__ability" data-state={status.state}>
                      <span className="level0-character__ability-name">
                        {localizeLevel0Copy(LEVEL0_ABILITY_COPY[abilityId].label, ukrainian)}
                      </span>
                      <span className="level0-character__ability-state">{status.label}</span>
                      <span className="level0-character__ability-desc">
                        {localizeLevel0Copy(LEVEL0_ABILITY_COPY[abilityId].description, ukrainian)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>

          <div className="level0-character__col level0-character__col--case">
            <div className="level0-character__city">
              <div className="level0-character__map">
                <Level0DistrictMapSvg run={run} ukrainian={ukrainian} targets={targets} labelSize={12} />
              </div>
              <DossierTimetable
                minute={run.worldClock.currentMinute}
                uk={ukrainian}
                className="level0-character__timetable"
              />
            </div>

            <section className="level0-character__section level0-character__facts-section">
              <h3 className="level0-character__label">
                {t('Confirmed facts', 'Підтверджені факти')} <em>{knownFacts.length}</em>
              </h3>
              {knownFacts.length > 0 ? (
                <ul className="level0-character__facts">
                  {knownFacts.map((fact) => (
                    <li key={fact.factId}>
                      {describeLevel0Fact(fact.factId, ukrainian)}{' '}
                      <em>· {fact.acquisitionIds.map((source) => describeLevel0Source(source, ukrainian)).join(', ')}</em>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="level0-character__empty">{t('No verified facts yet.', 'Підтверджених фактів ще немає.')}</p>
              )}
            </section>

            <section className="level0-character__section level0-character__feed-section">
              <h3 className="level0-character__label level0-character__label--feed">
                {t('HIDZU · Civic Feed', 'HIDZU · Міська стрічка')}
              </h3>
              <ul className="level0-character__feed" data-testid="level0-civic-feed">
                {notices.map((notice) => (
                  <li key={notice.id} data-notice={notice.id}>{notice.feedLine}</li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Level0CharacterPanel;
