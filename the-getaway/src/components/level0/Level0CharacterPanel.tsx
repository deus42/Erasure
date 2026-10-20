import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { CHARACTER_SPRITE_MANIFEST_BY_ID, HIDZU_EPISODE_ACTOR_MANIFEST } from '../../content/characters/spriteManifest';
import { LEVEL0_COVER_CATALOG } from '../../game/level0/rpg/creation';
import {
  LEVEL0_ABILITY_CATALOG,
  deriveLevel0ParanoiaTier,
  resolveLevel0AbilityState,
} from '../../game/level0/rpg/gates';
import { LEVEL0_RESEARCH_CATALOG } from '../../game/level0/rpg/research';
import type { Level0AbilityId } from '../../game/level0/rpg/types';
import type { Level0RunState } from '../../game/level0/runtime/types';
import {
  LEVEL0_ABILITY_COPY,
  LEVEL0_PARANOIA_TIER_COPY,
  LEVEL0_RESEARCH_COPY,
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
  /** Opens the operation dossier; absent outside the HIDZU operation. */
  onDossier?: () => void;
}

type CharacterTab = 'abilities' | 'research' | 'facts';

const TABS: Array<{ id: CharacterTab; en: string; uk: string }> = [
  { id: 'abilities', en: 'Abilities', uk: 'Здібності' },
  { id: 'research', en: 'Research', uk: 'Дослідження' },
  { id: 'facts', en: 'Facts', uk: 'Факти' },
];

// Tier labels on the Paranoia scale; their zones start at 0 / 40 / 70 / 90 % (V2c, CSS grid).
const ZONES = ['calm', 'uneasy', 'shaken', 'breaking'] as const;

const LEFT_COLUMN_FACTS = 3;

// Block 1, V2c: the Profile sheet — cover, Paranoia and facts on the left; abilities, research and facts as tabs on the right.
const Level0CharacterPanel = ({
  run,
  ukrainian,
  onClose,
  onDossier,
}: Level0CharacterPanelProps) => {
  const dialogRef = useRef<HTMLElement>(null);
  const [tab, setTab] = useState<CharacterTab>('abilities');
  const portrait = run.hidzuEpisode ? HIDZU_EPISODE_ACTOR_MANIFEST.portrait : CHARACTER_SPRITE_MANIFEST_BY_ID[run.identity.appearancePresetId]?.portrait.path;
  const cover = LEVEL0_COVER_CATALOG[run.identity.coverId];
  const tier = deriveLevel0ParanoiaTier(run.paranoia);
  const tierLabel = localizeLevel0Copy(LEVEL0_PARANOIA_TIER_COPY[tier], ukrainian);
  const paranoiaSliderStyle = {
    '--paranoia-position': `${run.paranoia}%`,
  } as CSSProperties;
  const knownFacts = Object.values(run.facts.known);
  const recentFacts = knownFacts.slice(-LEFT_COLUMN_FACTS).reverse();
  const latestParanoiaEvent = run.rpg.paranoiaEvents[run.rpg.paranoiaEvents.length - 1];
  const held = run.abilities.heldAbilityIds;
  // Held abilities first, then the ones research can still teach.
  const abilityIds: Level0AbilityId[] = [
    ...held,
    ...Object.values(LEVEL0_RESEARCH_CATALOG)
      .map((option) => option.grantedAbilityId)
      .filter((abilityId) => !held.includes(abilityId)),
  ];
  const t = (en: string, uk: string) => (ukrainian ? uk : en);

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

  const factLine = (fact: (typeof knownFacts)[number]) => (
    <li key={fact.factId}>
      {describeLevel0Fact(fact.factId, ukrainian)}{' '}
      <em>· {fact.acquisitionIds.map((source) => describeLevel0Source(source, ukrainian)).join(', ')}</em>
    </li>
  );

  const abilityTag = (abilityId: Level0AbilityId): { state: string; label: string } => {
    if (!held.includes(abilityId)) return { state: 'missing', label: t('Not held', 'Немає') };
    const definition = LEVEL0_ABILITY_CATALOG[abilityId];
    if (resolveLevel0AbilityState(abilityId, run.paranoia).status === 'locked' && definition.tag !== 'hardened') {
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

  const researchGrid = (
    <ul className="level0-character__grid">
      {Object.values(LEVEL0_RESEARCH_CATALOG).map((option) => {
        const state = run.abilities.researchState[option.id];
        return (
          <li key={option.id} className="level0-character__card level0-character__acard" data-state={state}>
            <div className="level0-character__acard-top">
              <h3>{localizeLevel0Copy(LEVEL0_RESEARCH_COPY[option.id].label, ukrainian)}</h3>
              {state !== 'consumed' ? (
                <span className="level0-character__cost">
                  {option.worldMinuteCost} {t('min', 'хв')}
                </span>
              ) : null}
            </div>
            <p className="level0-character__small">
              {localizeLevel0Copy(LEVEL0_RESEARCH_COPY[option.id].description, ukrainian)}
            </p>
            <span className="level0-character__tag">
              {state === 'consumed'
                ? t('Completed', 'Завершено')
                : state === 'available'
                  ? t('Available at the safehouse', 'Доступно в сховку')
                  : t('Fact required', 'Потрібен факт')}
            </span>
          </li>
        );
      })}
    </ul>
  );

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
          <div className="level0-character__heading">
            <h2 id="level0-character-title">{t('Profile', 'Профіль')}</h2>
            <p>{t('Cover · Abilities · Research · Facts', 'Прикриття · Здібності · Дослідження · Факти')}</p>
          </div>
          <div className="level0-character__head-actions">
            <button type="button" className="level0-character__btn" aria-pressed="true">
              {t('Profile', 'Профіль')}
            </button>
            {onDossier ? (
              <button
                type="button"
                className="level0-character__btn"
                data-testid="level0-character-dossier"
                onClick={onDossier}
              >
                {t('Dossier', 'Досьє')}
              </button>
            ) : null}
            <button
              type="button"
              className="level0-character__btn"
              data-testid="level0-character-close"
              autoFocus
              onClick={onClose}
            >
              {t('Close', 'Закрити')} <span className="level0-character__key">Esc</span>
            </button>
          </div>
        </header>

        <div className="level0-character__body">
          <div className="level0-character__col">
            <section className="level0-character__card level0-character__ident">
              {portrait ? (
                <div className="level0-character__portrait">
                  <img src={portrait} alt="" />
                </div>
              ) : null}
              <div className="level0-character__ident-text">
                <span className="level0-character__cap">{t('Cover', 'Прикриття')}</span>
                <strong className="level0-character__cover">{localizeLevel0Copy(cover.localizedName, ukrainian)}</strong>
                <p className="level0-character__small">{localizeLevel0Copy(cover.localizedFiction, ukrainian)}</p>
              </div>
            </section>

            <section className="level0-character__card level0-character__paranoia" data-tier={tier}>
              <div className="level0-character__paranoia-top">
                <span className="level0-character__cap">{t('Paranoia', 'Параноя')}</span>
                <b>{tierLabel}</b>
              </div>
              <div
                className="level0-character__paranoia-slider"
                data-testid="level0-paranoia-slider-character"
                role="meter"
                aria-label={t('Paranoia', 'Параноя')}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={run.paranoia}
                aria-valuetext={tierLabel}
                style={paranoiaSliderStyle}
              >
                <span className="level0-character__paranoia-fill" aria-hidden="true" />
                <span className="level0-character__paranoia-thumb" aria-hidden="true" />
              </div>
              <div className="level0-character__zones" aria-hidden="true">
                {ZONES.map((zone) => (
                  <span key={zone} data-zone={zone}>
                    {localizeLevel0Copy(LEVEL0_PARANOIA_TIER_COPY[zone], ukrainian)}
                  </span>
                ))}
              </div>
              <p className="level0-character__small">
                {latestParanoiaEvent
                  ? describeLevel0ParanoiaEvent(latestParanoiaEvent, ukrainian)
                  : t('No recorded stress source.', 'Немає зафіксованої причини стресу.')}
              </p>
            </section>

            <section className="level0-character__card level0-character__known">
              <span className="level0-character__cap">{t('Known facts', 'Відомі факти')}</span>
              {recentFacts.length > 0 ? (
                <ul className="level0-character__facts">{recentFacts.map(factLine)}</ul>
              ) : (
                <p className="level0-character__small">{t('No verified facts yet.', 'Підтверджених фактів ще немає.')}</p>
              )}
              {knownFacts.length > LEFT_COLUMN_FACTS ? (
                <button type="button" className="level0-character__more" onClick={() => setTab('facts')}>
                  {t(`All ${knownFacts.length} facts`, `Усі факти: ${knownFacts.length}`)}
                </button>
              ) : null}
            </section>
          </div>

          <div className="level0-character__col">
            <div className="level0-character__tabs" role="tablist" aria-label={t('Profile sections', 'Розділи профілю')}>
              {TABS.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  role="tab"
                  id={`level0-character-tab-${entry.id}`}
                  className="level0-character__btn"
                  data-testid={`level0-character-tab-${entry.id}`}
                  aria-selected={tab === entry.id}
                  aria-controls="level0-character-tabpanel"
                  onClick={() => setTab(entry.id)}
                >
                  {ukrainian ? entry.uk : entry.en}
                </button>
              ))}
            </div>

            <div
              className="level0-character__tabpanel"
              id="level0-character-tabpanel"
              role="tabpanel"
              aria-labelledby={`level0-character-tab-${tab}`}
            >
              {tab === 'abilities' ? (
                <ul className="level0-character__grid">
                  {abilityIds.map((abilityId) => {
                    const tag = abilityTag(abilityId);
                    return (
                      <li key={abilityId} className="level0-character__card level0-character__acard" data-state={tag.state}>
                        <div className="level0-character__acard-top">
                          <h3>{localizeLevel0Copy(LEVEL0_ABILITY_COPY[abilityId].label, ukrainian)}</h3>
                          <span className="level0-character__tag">{tag.label}</span>
                        </div>
                        <p className="level0-character__small">
                          {localizeLevel0Copy(LEVEL0_ABILITY_COPY[abilityId].description, ukrainian)}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
              {tab === 'abilities' ? (
                <>
                  <span className="level0-character__cap level0-character__subhead">
                    {t('Research at the safehouse', 'Дослідження в сховку')}
                  </span>
                  {researchGrid}
                </>
              ) : null}

              {tab === 'research' ? researchGrid : null}

              {tab === 'facts' ? (
                <section className="level0-character__card level0-character__known">
                  <span className="level0-character__cap">{t('Known facts', 'Відомі факти')}</span>
                  {knownFacts.length > 0 ? (
                    <ul className="level0-character__facts">{knownFacts.map(factLine)}</ul>
                  ) : (
                    <p className="level0-character__small">{t('No verified facts yet.', 'Підтверджених фактів ще немає.')}</p>
                  )}
                </section>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Level0CharacterPanel;
