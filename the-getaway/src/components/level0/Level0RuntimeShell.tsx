import Level0EndingScene from './endings/Level0EndingScene';
import { level0EndingOf } from '../../game/level0/episode/endings';
import { OPERATION_CHOICE, setOperationNode } from '../../game/level0/episode/hidzuOperation';
import { openHidzuOperation, initializeHidzuOperation, interactHidzuOperation, chooseHidzuOperation } from '../../store/level0RuntimeSlice';
import { HidzuEpisodeInteraction } from './HidzuEpisodeInteraction';
import { currentStep, describeLevel0ActionCost } from '../../game/level0/episode/currentStep';
import { EVENING_COST } from '../../game/level0/episode/eveningTimetable';
import { EPISODE_COPY } from '../../game/level0/episode/hidzuEpisode';
import { watchedReason } from '../../game/level0/episode/dialogueGraph';
import { dialogueLine } from '../../content/levels/level0/dialogueCopy';
import { setHidzuEpisodeState } from '../../store/level0RuntimeSlice';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { LEVEL0_ACTIVE_LAYOUT_CONTRACT } from '../../content/levels/level0/layoutContract';
import { resolveGet204CityStartPosition } from '../../game/level0/art/get204City';
import { deriveLevel0ParanoiaTier } from '../../game/level0/rpg/gates';
import { LEVEL0_RESEARCH_CATALOG } from '../../game/level0/rpg/research';
import type { Level0ResearchOptionId } from '../../game/level0/rpg/types';
import { shouldAdvanceLevel0Clock } from '../../game/level0/runtime/clockEligibility';
import {
  LEVEL0_ATTEMPT_BASELINE_KEY,
  LEVEL0_AUTOSAVE_KEY,
  clearLevel0Persistence,
  readLevel0Autosave,
  readLevel0OperationAttemptBaseline,
  writeLevel0Autosave,
  writeLevel0DepartureTransaction,
} from '../../game/level0/runtime/persistence';
import {
  departLevel0Operation,
  evaluateSafehouseAction,
} from '../../game/level0/runtime/safehouse';
import { getGeorgeThresholdLine } from '../../game/level0/city/georgeThresholdLines';
import type { PauseOwner } from '../../game/level0/runtime/types';
import type { AppDispatch, RootState } from '../../store';
import { store } from '../../store';
import {
  acquireLevel0Pause,
  advanceLevel0Clock,
  applyLevel0SafehouseAction as applyLevel0SafehouseActionState,
  commitLevel0Departure,
  hydrateLevel0Run,
  initializeLevel0Run,
  level0StageMomentClosed,
  releaseLevel0Pause,
  researchLevel0Ability,
  restartAttempt,
  setLevel0Feedback,
  syncLevel0PlayerCheckpoint,
} from '../../store/level0RuntimeSlice';
import { setLocale } from '../../store/settingsSlice';
import Level0CharacterPanel from './Level0CharacterPanel';
import Level0GameCanvas from './Level0GameCanvas';
import Level0HudActions from './hud/Level0HudActions';
import Level0HudGeorge from './hud/Level0HudGeorge';
import Level0HudGoal from './hud/Level0HudGoal';
import Level0HudHero from './hud/Level0HudHero';
import Level0HudMap from './hud/Level0HudMap';
import Level0HudIdentity from './hud/Level0HudIdentity';
import Level0HudStatus from './hud/Level0HudStatus';
import Level0MainMenu, { type Level0MainMenuSave } from './hud/Level0MainMenu';
import Level0SafehouseScreen, { type Level0SafehouseAction } from './hud/Level0SafehouseScreen';
import Level0ReconciliationPanel from './hud/Level0ReconciliationPanel';
import { getSafehouseChoices } from '../../game/level0/episode/hidzuOperationDialogue';
import Level0ParanoiaVignette from './hud/Level0ParanoiaVignette';
import Level0StageMoment from './hud/Level0StageMoment';
import Level0TimeBar from './hud/Level0TimeBar';
import { useEveningCrossings } from './hud/useEveningCrossings';
import {
  LEVEL0_PARANOIA_TIER_COPY,
  LEVEL0_RESEARCH_COPY,
  describeLevel0ParanoiaEvent,
  localizeLevel0Copy,
  type Level0LocalizedCopy,
} from './level0RpgCopy';
import './Level0RuntimeShell.css';

interface Level0EntryState {
  compatibleAutosave: boolean;
  incompatibleSave: boolean;
  hasAttemptBaseline: boolean;
}

type PendingSafehouseAction =
  | { kind: 'wait' | 'rest' }
  | { kind: 'research'; optionId: Level0ResearchOptionId };

const getStorage = (): Storage | null =>
  typeof window === 'undefined' ? null : window.localStorage;

const readEntryState = (): Level0EntryState => {
  const storage = getStorage();
  if (!storage) {
    return {
      compatibleAutosave: false,
      incompatibleSave: false,
      hasAttemptBaseline: false,
    };
  }
  const autosave = readLevel0Autosave(storage);
  return {
    compatibleAutosave: autosave.status === 'compatible',
    incompatibleSave: autosave.status === 'incompatible',
    hasAttemptBaseline: readLevel0OperationAttemptBaseline(storage).status === 'compatible',
  };
};

// What the menu shows on Continue and Restart (V2c): the save's clock and the departure time.
const readMenuSaves = (
  entry: Level0EntryState
): { autosave: { minute: number } | null; departureMinute: number | null } => {
  const storage = getStorage();
  if (!storage) return { autosave: null, departureMinute: null };
  const autosave = entry.compatibleAutosave ? readLevel0Autosave(storage) : null;
  const baseline = entry.hasAttemptBaseline ? readLevel0OperationAttemptBaseline(storage) : null;
  return {
    autosave: autosave?.status === 'compatible'
      ? { minute: autosave.envelope.payload.worldClock.currentMinute }
      : null,
    departureMinute: baseline?.status === 'compatible' ? baseline.envelope.payload.worldClock.currentMinute : null,
  };
};

const makeSessionId = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `level0-${Date.now()}-${Math.random().toString(16).slice(2)}`;
};

const formatWorldTime = (minute: number): string => {
  const clamped = Math.max(0, Math.min(24 * 60, Math.floor(minute)));
  const hours = Math.floor(clamped / 60);
  const minutes = clamped % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
};

// Compact HUD below 0.8 of the 1920×1080 design scale (V2 «Компактный режим»).
const isCompactHud = (): boolean =>
  typeof window !== 'undefined' &&
  Math.min(window.innerWidth / 1920, window.innerHeight / 1080) < 0.8;

const FEEDBACK_COPY: Record<string, Level0LocalizedCopy> = {
  'movement.target.accepted': {
    en: 'Direct movement target accepted.',
    uk: 'Ціль прямого руху прийнята.',
  },
  'movement.blocked': {
    en: 'Movement blocked by authored geometry.',
    uk: 'Рух блокує геометрія світу.',
  },
  'movement.invalid.outside-district': {
    en: 'Destination is outside the district.',
    uk: 'Ціль розташована поза межами району.',
  },
  'movement.invalid.occupied': {
    en: 'Destination is occupied. No route was substituted.',
    uk: 'Ціль зайнята. Інший маршрут не обирався.',
  },
  'movement.invalid.blocked-surface': {
    en: 'Destination is not walkable.',
    uk: 'До цієї цілі не можна пройти.',
  },
  'interaction.none': {
    en: 'No usable interaction is in range.',
    uk: 'У межах досяжності немає доступної взаємодії.',
  },
  'interaction.too_far': {
    en: 'Move closer to use that target.',
    uk: 'Підійдіть ближче, щоб скористатися ціллю.',
  },
  'interaction.occluded': {
    en: 'The target is blocked from this position.',
    uk: 'З цієї позиції ціль перекрита.',
  },
  'interaction.unavailable': {
    en: 'That interaction is currently unavailable.',
    uk: 'Ця взаємодія зараз недоступна.',
  },
  'interaction.undiscovered': {
    en: 'That target has not been discovered.',
    uk: 'Цю ціль ще не виявлено.',
  },
  'interaction.preview.terminal.outbound_transit': {
    en: 'The safehouse terminal responds. The warehouse ledger stays open until midnight.',
    uk: 'Термінал у сховку відповідає. Складська відомість відкрита до півночі.',
  },
  'interaction.wrong_owner': {
    en: 'That target is not controlled by the world interaction layer.',
    uk: 'Ця ціль не належить шару взаємодій світу.',
  },
  'safehouse.action.wait.applied': {
    en: 'Waited safely for thirty minutes.',
    uk: 'Безпечно минуло тридцять хвилин.',
  },
  'safehouse.action.rest.applied': {
    en: 'Rest completed. Paranoia eased.',
    uk: 'Відпочинок завершено. Параноя послабилася.',
  },
  'safehouse.departure.complete': {
    en: 'Operation attempt baseline created.',
    uk: 'Створено базовий стан спроби операції.',
  },
  'restart_attempt.restored': {
    en: 'The operation attempt was restored to departure.',
    uk: 'Спробу операції відновлено до моменту виходу.',
  },
  'restart_attempt.unavailable': {
    en: 'No compatible operation attempt baseline is available.',
    uk: 'Немає сумісного базового стану спроби операції.',
  },
  'research.applied': {
    en: 'Research completed. A new ability is now held.',
    uk: 'Дослідження завершено. Отримано нову здатність.',
  },
  'research.blocked.fact_missing': {
    en: 'Research requires a verified contact fact.',
    uk: 'Для дослідження потрібен підтверджений факт від контакту.',
  },
  'research.blocked.consumed': {
    en: 'That research has already been completed.',
    uk: 'Це дослідження вже завершено.',
  },
  'observation.opened': {
    en: 'Observation opened. Simulation paused.',
    uk: 'Режим спостереження відкрито. Симуляцію призупинено.',
  },
  'observation.closed': {
    en: 'Observation closed. Exploration resumed.',
    uk: 'Режим спостереження закрито. Дослідження продовжено.',
  },
  'grounding.applied': {
    en: 'Ten quiet minutes pass. The street feels a little further away.',
    uk: 'Минає десять тихих хвилин. Вулиця відступає трохи далі.',
  },
  'grounding.blocked.used': {
    en: 'That moment has already been spent tonight.',
    uk: 'Цю мить сьогодні вже витрачено.',
  },
  'grounding.blocked.deadline': {
    en: 'There is no time left to stop. Midnight is too close.',
    uk: 'Зупинятися вже немає часу. Північ надто близько.',
  },
};

// Operation feedback lines whose wording predates Untagged; the shell shows these instead.
const UNTAGGED_FEEDBACK_COPY: Record<string, Level0LocalizedCopy> = {
  'operation.intro': {
    en: 'George: Lira is beside the crossing. Hear her out before you go near HIDZU.',
    uk: 'George: Ліра біля переходу. Вислухайте її, перш ніж іти до HIDZU.',
  },
  'operation.transit': {
    en: 'George: Lira gave you her receipt for lot 041. Match it against the warehouse extract at the safehouse before midnight.',
    uk: 'George: Ліра віддала квитанцію на партію 041. Звір її з витягом складу в сховку до півночі.',
  },
  'operation.complete': {
    en: 'George: Lot 041 is in Lira’s clinic and destroyed in the warehouse ledger. The discrepancy is logged.',
    uk: 'George: Партія 041 у клініці Ліри й знищена у складській відомості. Розбіжність зафіксовано.',
  },
  'operation.public': {
    en: 'Security: Signed in as Ban. Entry does not authorize removal of seized goods.',
    uk: 'Охорона: Записано як Бан. Вхід не дозволяє забирати конфісковане.',
  },
};

const IDLE_FEEDBACK_COPY: Level0LocalizedCopy = {
  en: 'Click a destination or use WASD. E interacts. O pauses for observation.',
  uk: 'Клацніть ціль або використовуйте WASD. E — взаємодія. O — пауза для спостереження.',
};

const GENERIC_FEEDBACK_COPY: Level0LocalizedCopy = {
  en: 'The situation changed. Review the current objective and available actions.',
  uk: 'Ситуація змінилася. Перевірте поточну ціль і доступні дії.',
};

const SAFEHOUSE_ACTION_MINUTES = { wait: EVENING_COST.wait, rest: EVENING_COST.preparation };

const pendingPauseOwner = (pending: PendingSafehouseAction): PauseOwner =>
  pending.kind === 'research' ? 'research' : 'safehouse_action';

const Level0RuntimeShell = () => {
  const dispatch = useDispatch<AppDispatch>();
  const runtime = useSelector(
    (state: RootState) => state.level0Runtime
  );
  const locale = useSelector((state: RootState) => state.settings.locale);
  const [entryState, setEntryState] = useState(readEntryState);
  const [menuOpen, setMenuOpen] = useState(true);
  // Read once per menu opening; openMenu persists the run before it opens.
  const menuSaves = useMemo(
    () => (menuOpen ? readMenuSaves(entryState) : null),
    [entryState, menuOpen]
  );
  const [sceneReady, setSceneReady] = useState(false);
  // The safehouse opens on the reconciliation once Lira's receipt is in hand; this hides it for the other actions.
  const [reconcileSetAside, setReconcileSetAside] = useState(false);
  const [characterOpen, setCharacterOpen] = useState(false);
  const [compactHud, setCompactHud] = useState(isCompactHud);
  const [pendingSafehouseAction, setPendingSafehouseAction] = useState<PendingSafehouseAction | null>(null);
  const newGameTriggerRef = useRef<HTMLButtonElement>(null);
  const characterTriggerRef = useRef<HTMLButtonElement>(null);
  const characterWasOpenRef = useRef(false);
  const run = runtime.run;
  const runSessionId = run?.sessionId ?? null;
  const hasRun = run !== null;
  const observationActive = run?.worldClock.pauseOwners.includes('observation') ?? false;
  const terminalMission = run?.mission === 'L0_FAILED' || run?.mission === 'L0_COMPLETE';
  const movementPaused = (run?.worldClock.pauseOwners.length ?? 0) > 0 || terminalMission;
  const ukrainian = locale === 'uk';
  const persistCurrentRun = useCallback(() => {
    const storage = getStorage();
    const currentRun = store.getState().level0Runtime.run;
    if (!storage || !currentRun) return;
    writeLevel0Autosave(storage, currentRun);
    setEntryState((current) => current.compatibleAutosave
      ? current
      : { ...current, compatibleAutosave: true });
  }, []);

  // Untagged starts straight in the 20:30 street. The hero keeps the one internal cover id for save compatibility.
  const startNewGame = useCallback(() => {
    const coverId = 'cover.neighbor';
    const storage = getStorage();
    if (storage) {
      clearLevel0Persistence(storage);
    }
    dispatch(initializeLevel0Run({ sessionId: makeSessionId(), coverId }));
    const initializedRun = store.getState().level0Runtime.run;
    if (initializedRun) {
      const startPosition = resolveGet204CityStartPosition(
        initializedRun.player.position
      );
      if (
        startPosition.x !== initializedRun.player.position.x ||
        startPosition.y !== initializedRun.player.position.y
      ) {
        dispatch(syncLevel0PlayerCheckpoint({
          position: startPosition,
          facing: { x: 0, y: -1 },
        }));
      }
    }
    dispatch(initializeHidzuOperation());
    setCharacterOpen(false);
    setMenuOpen(false);
    setEntryState({
      compatibleAutosave: true,
      incompatibleSave: false,
      hasAttemptBaseline: false,
    });
    const nextRun = store.getState().level0Runtime.run;
    if (storage && nextRun) writeLevel0Autosave(storage, nextRun);
  }, [dispatch]);

  const continueGame = useCallback(() => {
    if (run) {
      if(run.completion.transitValidated && run.hidzuEpisode?.phase==='complete')dispatch(openHidzuOperation('debrief'));
      dispatch(releaseLevel0Pause('menu'));
      setMenuOpen(false);
      return;
    }
    const storage = getStorage();
    if (!storage) return;
    const result = readLevel0Autosave(storage);
    if (result.status !== 'compatible') {
      setEntryState((current) => ({
        ...current,
        compatibleAutosave: false,
        incompatibleSave: true,
      }));
      return;
    }
    dispatch(hydrateLevel0Run(result.envelope.payload));
    if(result.envelope.payload.completion.transitValidated && result.envelope.payload.hidzuEpisode?.phase==='complete')dispatch(openHidzuOperation('debrief'));
    setMenuOpen(false);
  }, [dispatch, run]);

  const openMenu = useCallback(() => {
    if (run) dispatch(acquireLevel0Pause('menu'));
    persistCurrentRun();
    setMenuOpen(true);
  }, [dispatch, persistCurrentRun, run]);

  const toggleObservation = useCallback(() => {
    if (
      !run ||
      menuOpen ||
      characterOpen ||
      pendingSafehouseAction ||
      terminalMission
    ) return;
    dispatch(observationActive
      ? releaseLevel0Pause('observation')
      : acquireLevel0Pause('observation'));
    dispatch(setLevel0Feedback(observationActive ? 'observation.closed' : 'observation.opened'));
  }, [
    characterOpen,
    dispatch,
    menuOpen,
    observationActive,
    pendingSafehouseAction,
    run,
    terminalMission,
  ]);

  const beginOperation = useCallback(() => {
    const storage = getStorage();
    const currentRun = store.getState().level0Runtime.run;
    const departureAnchor = LEVEL0_ACTIVE_LAYOUT_CONTRACT.anchors.find(
      (anchor) => anchor.id === 'safehouse.departure'
    );
    if (!storage || !currentRun || !departureAnchor) {
      dispatch(setLevel0Feedback('safehouse.departure.persistence_unavailable'));
      return;
    }
    if (!currentRun.hidzuEpisode?.operation) return;
    const prepared = setOperationNode(currentRun, null);
    const departure = departLevel0Operation(prepared, currentRun.player.position);
    if (!departure.created || !departure.baseline) {
      dispatch(setLevel0Feedback('safehouse.departure.blocked'));
      return;
    }
    if (departure.run.hidzuEpisode?.operation) {
      departure.run.hidzuEpisode.operation.departed = true;
      departure.run.hidzuEpisode.operation.events = [...departure.run.hidzuEpisode.operation.events, {
        id: 'mission.departed', minute: departure.run.worldClock.currentMinute,
        detail: departure.run.worldClock.curfewActive ? 'curfew' : 'dusk',
      }];
      departure.run.hidzuEpisode.operation.revision++;
      departure.baseline.hidzuEpisode = JSON.parse(JSON.stringify(departure.run.hidzuEpisode));
    }
    const transaction = writeLevel0DepartureTransaction(
      storage,
      departure.run,
      departure.baseline
    );
    if (transaction.status === 'conflict') {
      dispatch(setLevel0Feedback(`safehouse.departure.${transaction.reason}`));
      return;
    }
    dispatch(commitLevel0Departure(departure.run));
    setEntryState((current) => ({
      ...current,
      compatibleAutosave: true,
      hasAttemptBaseline: true,
    }));
  }, [dispatch]);

  useEffect(() => {
    const handleChoice = (event: Event) => {
      const choice = (event as CustomEvent<string>).detail;
      if (choice === 'confirm_departure') beginOperation();
      else { dispatch(chooseHidzuOperation(choice)); persistCurrentRun(); if(choice === 'end') openMenu(); }
    };
    window.addEventListener(OPERATION_CHOICE, handleChoice);
    return () => window.removeEventListener(OPERATION_CHOICE, handleChoice);
  }, [beginOperation, dispatch, openMenu, persistCurrentRun]);

  const requestSafehouseAction = useCallback((kind: 'wait' | 'rest') => {
    const currentRun = store.getState().level0Runtime.run;
    if (!currentRun || pendingSafehouseAction || terminalMission) return;
    const availability = evaluateSafehouseAction(currentRun, kind);
    if (!availability.available) {
      dispatch(setLevel0Feedback(availability.blockedReasonId ?? 'safehouse.blocked'));
      return;
    }
    const pending: PendingSafehouseAction = { kind };
    dispatch(acquireLevel0Pause(pendingPauseOwner(pending)));
    setPendingSafehouseAction(pending);
  }, [dispatch, pendingSafehouseAction, terminalMission]);

  const requestResearch = useCallback((optionId: Level0ResearchOptionId) => {
    const currentRun = store.getState().level0Runtime.run;
    if (!currentRun || pendingSafehouseAction || terminalMission) return;
    const availability = evaluateSafehouseAction(currentRun, 'research');
    const researchState = currentRun.abilities.researchState[optionId];
    if (!availability.available) {
      dispatch(setLevel0Feedback(availability.blockedReasonId ?? 'research.blocked'));
      return;
    }
    if (researchState !== 'available') {
      dispatch(setLevel0Feedback(
        researchState === 'consumed'
          ? 'research.blocked.consumed'
          : 'research.blocked.fact_missing'
      ));
      return;
    }
    const pending: PendingSafehouseAction = { kind: 'research', optionId };
    dispatch(acquireLevel0Pause(pendingPauseOwner(pending)));
    setPendingSafehouseAction(pending);
  }, [dispatch, pendingSafehouseAction, terminalMission]);

  const closeSafehouseConfirmation = useCallback(() => {
    if (pendingSafehouseAction) {
      dispatch(releaseLevel0Pause(pendingPauseOwner(pendingSafehouseAction)));
    }
    setPendingSafehouseAction(null);
  }, [dispatch, pendingSafehouseAction]);

  const confirmSafehouseAction = useCallback(() => {
    if (!pendingSafehouseAction) return;
    if (pendingSafehouseAction.kind === 'research') {
      dispatch(researchLevel0Ability(pendingSafehouseAction.optionId));
      persistCurrentRun();
    } else {
      dispatch(applyLevel0SafehouseActionState(pendingSafehouseAction.kind));
      persistCurrentRun();
    }
    closeSafehouseConfirmation();
  }, [
    closeSafehouseConfirmation,
    dispatch,
    pendingSafehouseAction,
    persistCurrentRun,
  ]);

  const restartOperationAttempt = useCallback(() => {
    const storage = getStorage();
    if (!storage) return;
    const result = readLevel0OperationAttemptBaseline(storage);
    if (result.status !== 'compatible') {
      dispatch(setLevel0Feedback('restart_attempt.unavailable'));
      return;
    }
    dispatch(restartAttempt(result.envelope.payload));
    setCharacterOpen(false);
    setMenuOpen(false);
    setEntryState((current) => ({
      ...current,
      compatibleAutosave: true,
      hasAttemptBaseline: true,
    }));
    const nextRun = store.getState().level0Runtime.run;
    if (nextRun) writeLevel0Autosave(storage, nextRun);
  }, [dispatch]);

  const openCharacter = useCallback(() => {
    if (!run || menuOpen || pendingSafehouseAction || terminalMission) return;
    dispatch(acquireLevel0Pause('character'));
    setCharacterOpen(true);
  }, [dispatch, menuOpen, pendingSafehouseAction, run, terminalMission]);

  const closeCharacter = useCallback(() => {
    dispatch(releaseLevel0Pause('character'));
    setCharacterOpen(false);
    persistCurrentRun();
  }, [dispatch, persistCurrentRun]);

  const openGeorge = useCallback(() => dispatch(openHidzuOperation('george')), [dispatch]);
  const openDossier = useCallback(() => dispatch(openHidzuOperation('dossier')), [dispatch]);

  // G asks George and J opens the dossier, as the action pill shows. Observation may stay on.
  useEffect(() => {
    const handleTalkKeys = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      const isGeorge = key === 'g' || event.code === 'KeyG';
      const isDossier = key === 'j' || event.code === 'KeyJ';
      if (!isGeorge && !isDossier) return;
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (target && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))) return;
      const current = store.getState().level0Runtime.run;
      if (!current?.hidzuEpisode?.operation) return;
      if (current.worldClock.pauseOwners.some((owner) => owner !== 'observation')) return;
      event.preventDefault();
      if (isGeorge) openGeorge();
      else openDossier();
    };
    window.addEventListener('keydown', handleTalkKeys);
    return () => window.removeEventListener('keydown', handleTalkKeys);
  }, [openDossier, openGeorge]);

  useLayoutEffect(() => {
    document.documentElement.dataset.visualStyle = 'graphic-surveillance-noir-greybox';
    return () => {
      delete document.documentElement.dataset.visualStyle;
    };
  }, []);

  useEffect(() => {
    if (characterOpen) {
      characterWasOpenRef.current = true;
      return;
    }
    if (!characterWasOpenRef.current) return;
    characterWasOpenRef.current = false;
    characterTriggerRef.current?.focus();
  }, [characterOpen]);

  useEffect(() => {
    if (!hasRun || menuOpen || !sceneReady) return undefined;
    let previous = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const elapsed = Math.min(1_000, now - previous);
      previous = now;
      if (!shouldAdvanceLevel0Clock({
        hasRun,
        menuOpen,
        sceneReady,
        documentHidden: document.hidden,
      })) return;
      dispatch(advanceLevel0Clock({ realDeltaMilliseconds: elapsed }));
    }, 250);
    return () => window.clearInterval(timer);
  }, [dispatch, hasRun, menuOpen, runSessionId, sceneReady]);

  useEffect(() => {
    if (!hasRun) return undefined;
    const timer = window.setInterval(persistCurrentRun, 10_000);
    const persistOnExit = () => persistCurrentRun();
    window.addEventListener('pagehide', persistOnExit);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('pagehide', persistOnExit);
    };
  }, [hasRun, persistCurrentRun, runSessionId]);

  // C opens the Character screen, as the dock button shows (V2b).
  useEffect(() => {
    const handleCharacterKey = (event: KeyboardEvent) => {
      if (event.key !== 'c' && event.key !== 'C' && event.code !== 'KeyC') return;
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (target && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))) return;
      const current = store.getState().level0Runtime.run;
      if (!current || characterOpen || current.worldClock.pauseOwners.length > 0) return;
      event.preventDefault();
      openCharacter();
    };
    window.addEventListener('keydown', handleCharacterKey);
    return () => window.removeEventListener('keydown', handleCharacterKey);
  }, [characterOpen, openCharacter]);

  useEffect(() => {
    if (!hasRun) return undefined;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (store.getState().level0Runtime.run?.hidzuEpisode?.progress?.conversation) {
        event.preventDefault(); window.dispatchEvent(new CustomEvent(OPERATION_CHOICE, {detail: 'leave'})); return;
      }
      event.preventDefault();
      if (characterOpen) closeCharacter();
      else if (pendingSafehouseAction) closeSafehouseConfirmation();
      else if (menuOpen) continueGame();
      else openMenu();
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [
    characterOpen,
    closeCharacter,
    closeSafehouseConfirmation,
    continueGame,
    hasRun,
    menuOpen,
    openMenu,
    pendingSafehouseAction,
    runSessionId,
  ]);

  useEffect(() => {
    const handleResize = () => setCompactHud(isCompactHud());
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Development clock: `window.__level0Dev.jumpTo('HH:MM')`. The literal
  // condition lets the production build drop the module entirely.
  useEffect(() => {
    let uninstall: (() => void) | undefined;
    let cancelled = false;
    if (import.meta.env.DEV) {
      void import('../../game/level0/dev/level0DevClock').then(({ installLevel0DevClock }) => {
        if (!cancelled) uninstall = installLevel0DevClock(store);
      });
    }
    return () => {
      cancelled = true;
      uninstall?.();
    };
  }, []);

  // Stage banners wait for every other overlay and for the scene (F0 §5).
  const eveningBlocked = !sceneReady || menuOpen || characterOpen ||
    pendingSafehouseAction !== null ||
    (run?.worldClock.pauseOwners.some((owner) => owner !== 'stage') ?? true);
  const { activeMoment, completeMoment, georgeLine } = useEveningCrossings(run, eveningBlocked);
  // A George stage line holds from the minute it reaches the dock; the shell keeps
  // that minute so reopening the HUD after the menu does not restart it.
  const [georgeLineArrival, setGeorgeLineArrival] = useState<{ line: typeof georgeLine; at: number }>({ line: null, at: 0 });
  useEffect(() => {
    setGeorgeLineArrival({ line: georgeLine, at: store.getState().level0Runtime.run?.worldClock.currentMinute ?? 0 });
  }, [georgeLine]);
  // A stage banner never pauses the evening. Saves made while the old full-screen
  // moment held the 'stage' pause owner release it here.
  const stagePauseHeld = run?.worldClock.pauseOwners.includes('stage') ?? false;
  useEffect(() => {
    if (stagePauseHeld) dispatch(level0StageMomentClosed());
  }, [dispatch, stagePauseHeld]);

  // Each visit to the safehouse opens on the reconciliation again.
  const safehouseNodeOpen = run?.hidzuEpisode?.operation?.node === 'safehouse';
  useEffect(() => {
    if (!safehouseNodeOpen) setReconcileSetAside(false);
  }, [safehouseNodeOpen]);

  const clockEventSignature = runtime.clockEventIds.join('|');
  useEffect(() => {
    if (!hasRun || !clockEventSignature) return;
    persistCurrentRun();
  }, [clockEventSignature, hasRun, persistCurrentRun, runSessionId]);

  const safehouseActions = useMemo(() => {
    if (!run) return [];
    return (['wait', 'rest'] as const).map((actionId) => ({
      actionId,
      availability: evaluateSafehouseAction(run, actionId),
    }));
  }, [run]);

  const feedbackParanoiaEvents = run
    ? runtime.feedbackParanoiaEventIds.flatMap((eventId) => {
        const event = run.rpg.paranoiaEvents.find((candidate) => candidate.eventId === eventId);
        return event ? [event] : [];
      })
    : [];
  const feedbackCopy = feedbackParanoiaEvents.length > 0
    ? feedbackParanoiaEvents
      .map((event) => {
        const base = describeLevel0ParanoiaEvent(event, ukrainian);
        const georgeLine = run ? getGeorgeThresholdLine(run, event, ukrainian) : null;
        return georgeLine ? `${base} · George: ${georgeLine}` : base;
      })
      .join(' · ')
    : runtime.feedbackId
      ? localizeLevel0Copy(UNTAGGED_FEEDBACK_COPY[runtime.feedbackId] ?? EPISODE_COPY[runtime.feedbackId] ?? FEEDBACK_COPY[runtime.feedbackId] ?? GENERIC_FEEDBACK_COPY, ukrainian)
      : localizeLevel0Copy(IDLE_FEEDBACK_COPY, ukrainian);

  if (!run || menuOpen) {
    const menuSave: Level0MainMenuSave | null = run
      ? { time: formatWorldTime(run.worldClock.currentMinute) }
      : menuSaves?.autosave
        ? { time: formatWorldTime(menuSaves.autosave.minute) }
        : null;
    const departureMinute = entryState.hasAttemptBaseline ? menuSaves?.departureMinute ?? null : null;
    return (
      <>
        <Level0MainMenu
          ukrainian={ukrainian}
          save={menuSave}
          departureTime={departureMinute === null ? null : formatWorldTime(departureMinute)}
          retiredSave={entryState.incompatibleSave}
          newGameRef={newGameTriggerRef}
          onNewGame={startNewGame}
          onContinue={continueGame}
          onRestart={restartOperationAttempt}
          onToggleLanguage={() => dispatch(setLocale(ukrainian ? 'en' : 'uk'))}
        />
      </>
    );
  }

  // Block 1, V5/E1: the evening's end is a scene; success replaces Lira's debrief sheet.
  const ending = level0EndingOf(run);
  const endingDeparture = ending && ending.id !== 'success' && entryState.hasAttemptBaseline
    ? readMenuSaves(entryState).departureMinute
    : null;
  const sendOperationChoice = (id: string) => window.dispatchEvent(new CustomEvent(OPERATION_CHOICE, { detail: id }));
  const endingProps = {
    run,
    ukrainian,
    departureTime: endingDeparture === null ? null : formatWorldTime(endingDeparture),
    onRestart: restartOperationAttempt,
    onNewGame: startNewGame,
    onMenu: openMenu,
    // End demo goes to the main menu; Continue there reopens the quarter after validation (GDR-MIS-014).
    onEndDemo: () => {
      if (ending?.id === 'success') sendOperationChoice('explore');
      openMenu();
    },
    onStay: () => sendOperationChoice('explore'),
  };
  const backgroundControlsLocked =
    characterOpen || pendingSafehouseAction !== null || terminalMission ||
    Boolean(run.hidzuEpisode?.progress?.conversation);
  const cleanVisualProof = typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('cleanVisual') === '1';
  const paranoiaTier = deriveLevel0ParanoiaTier(run.paranoia);
  const pursuit = run.surveillance.level === 'pursuit';
  const pendingResearch = pendingSafehouseAction?.kind === 'research'
    ? LEVEL0_RESEARCH_CATALOG[pendingSafehouseAction.optionId]
    : null;
  const pendingResearchOptionId = pendingSafehouseAction?.kind === 'research'
    ? pendingSafehouseAction.optionId
    : null;
  const pendingTimeCost = pendingSafehouseAction?.kind === 'wait' || pendingSafehouseAction?.kind === 'rest'
    ? SAFEHOUSE_ACTION_MINUTES[pendingSafehouseAction.kind]
    : pendingResearch?.worldMinuteCost ?? 0;
  const step = currentStep(run, ukrainian);
  // A failed or bittersweet ending covers the evening: a safehouse sheet or a talk open at midnight closes under it (V5).
  const endingOpen = ending !== null && ending.id !== 'success';
  // Under an ending scene the dock drops George's evening line: it belongs to the evening that just ended.
  const endingSceneShown = endingOpen || (ending?.id === 'success' && Boolean(run.hidzuEpisode?.progress?.conversation));
  const safehouseOpen = !endingOpen && run.hidzuEpisode?.operation?.node === 'safehouse';
  // Slice step 7: with Lira's receipt in hand, the safehouse opens on the lot 041 reconciliation.
  const reconciling = safehouseOpen && run.completion.medkitsReturned && !run.completion.transitValidated && !reconcileSetAside;
  const operationChoices = safehouseOpen ? getSafehouseChoices(run, ukrainian) : [];
  const validateChoice = operationChoices.find((choice) => choice.id === 'validate');
  const reconcileBlockedReason = pendingSafehouseAction !== null || validateChoice?.disabled
    ? watchedReason(run, ukrainian) ?? (ukrainian ? 'Зараз недоступно' : 'Not available right now')
    : null;
  const safehouseTimeActions: Level0SafehouseAction[] = safehouseOpen
    ? [
        ...safehouseActions
          .map(({ actionId, availability }) => ({
            key: actionId,
            testId: `safehouse-${actionId}`,
            label: actionId === 'wait' ? (ukrainian ? 'Чекати' : 'Wait') : (ukrainian ? 'Відпочити' : 'Rest'),
            detail: describeLevel0ActionCost(run.worldClock.currentMinute, SAFEHOUSE_ACTION_MINUTES[actionId], ukrainian),
            disabled: !availability.available || pendingSafehouseAction !== null,
            onClick: () => requestSafehouseAction(actionId),
          })),
        ...Object.values(LEVEL0_RESEARCH_CATALOG).map((option) => {
          const state = run.abilities.researchState[option.id];
          return {
            key: option.id,
            testId: `safehouse-${option.id}`,
            label: localizeLevel0Copy(LEVEL0_RESEARCH_COPY[option.id].label, ukrainian),
            detail: state === 'available'
              ? describeLevel0ActionCost(run.worldClock.currentMinute, option.worldMinuteCost, ukrainian)
              : state === 'consumed'
                ? (ukrainian ? 'Вже вивчено' : 'Already studied')
                : option.id === 'research.naila_camera_topology'
                  ? (ukrainian ? 'Спершу поговоріть із Найлою' : 'Talk to Naila first')
                  : (ukrainian ? 'Спершу поговоріть із Баном' : 'Talk to Ban first'),
            disabled: state !== 'available' || pendingSafehouseAction !== null,
            onClick: () => requestResearch(option.id),
          };
        }),
      ]
    : [];
  const safehouseChoices: Level0SafehouseAction[] = operationChoices.map((choice) => choice.id === 'validate'
    // The reconciliation itself happens on its own screen; this row brings it back.
    ? {
        key: 'reconcile',
        testId: 'safehouse-choice-reconcile',
        label: dialogueLine('reconcile.title', ukrainian),
        detail: run.completion.medkitsReturned ? undefined : ukrainian ? 'Потрібна квитанція Ліри' : 'Needs Lira’s receipt',
        disabled: !run.completion.medkitsReturned || pendingSafehouseAction !== null,
        onClick: () => setReconcileSetAside(false),
      }
    : {
        key: choice.id,
        testId: `safehouse-choice-${choice.id}`,
        label: choice.label,
        disabled: Boolean(choice.disabled) || pendingSafehouseAction !== null,
        onClick: () => window.dispatchEvent(new CustomEvent(OPERATION_CHOICE, { detail: choice.id })),
      });

  return (
    <main
      className={`level0-runtime${cleanVisualProof ? ' level0-runtime--clean-visual' : ''}${compactHud ? ' is-compact' : ''}`}
      data-testid="level0-runtime-hud"
    >
      <div data-testid="level0-runtime-background" inert={backgroundControlsLocked ? true : undefined}>
        <Level0GameCanvas
          key={`${run.sessionId}:${runtime.sceneRevision}`}
          run={run}
          locale={locale}
          movementPaused={movementPaused}
          observationActive={observationActive}
          georgePresentationVisible={!backgroundControlsLocked}
          onOperationInteraction={(anchor) => dispatch(interactHidzuOperation(anchor))}
          onEpisodeCheckpoint={(episode) => dispatch(setHidzuEpisodeState(episode))}
          onSceneReady={setSceneReady}
          onObservationToggle={toggleObservation}
        />

        <Level0ParanoiaVignette tier={paranoiaTier} pursuit={pursuit} />

        <header className="level0-runtime__topbar">
          <Level0TimeBar
            minute={run.worldClock.currentMinute}
            accepted={run.hidzuEpisode?.operation?.accepted ?? false}
            ukrainian={ukrainian}
          />
          <Level0HudGoal step={step} ukrainian={ukrainian} observationActive={observationActive} />
          <div className="level0-runtime__topright">
            <Level0HudStatus surveillance={run.surveillance} ukrainian={ukrainian} />
            <Level0HudIdentity state={run.hidzuEpisode?.operation.borrowedNameState ?? 'unused'} ukrainian={ukrainian} />
          </div>
        </header>

        <section className="level0-runtime__hud" data-testid="level0-hud">
          {/* The evening's lines stay behind an ending scene: George speaks inside the scene itself. */}
          {endingSceneShown ? null : (
            <Level0HudGeorge
              ukrainian={ukrainian}
              minute={run.worldClock.currentMinute}
              tier={paranoiaTier}
              surveillance={run.surveillance}
              stageLine={georgeLineArrival.line}
              stageLineArrivedAt={georgeLineArrival.at}
              fallbackLine={feedbackCopy}
            />
          )}
          <Level0HudHero
            run={run}
            tier={paranoiaTier}
            ukrainian={ukrainian}
            disabled={backgroundControlsLocked}
            characterRef={characterTriggerRef}
            onCharacter={openCharacter}
          />
          <Level0HudActions
            ukrainian={ukrainian}
            disabled={backgroundControlsLocked}
            observationActive={observationActive}
            onObserve={toggleObservation}
            onMenu={openMenu}
            onGeorge={run.hidzuEpisode?.operation ? openGeorge : undefined}
            onDossier={run.hidzuEpisode?.operation ? openDossier : undefined}
          />
          <Level0HudMap run={run} ukrainian={ukrainian} targets={step.targets} />
        </section>
      </div>

      {activeMoment ? (
        <Level0StageMoment
          key={activeMoment.id}
          moment={activeMoment}
          ukrainian={ukrainian}
          onClosed={completeMoment}
        />
      ) : null}

      {reconciling ? (
        <Level0ReconciliationPanel
          ukrainian={ukrainian}
          clock={formatWorldTime(run.worldClock.currentMinute)}
          tierLabel={localizeLevel0Copy(LEVEL0_PARANOIA_TIER_COPY[paranoiaTier], ukrainian)}
          manifestCopied={run.hidzuEpisode?.operation?.evidence === 'manifest_copied'}
          blockedReason={reconcileBlockedReason}
          onExpose={() => sendOperationChoice('validate')}
          onOtherActions={() => setReconcileSetAside(true)}
          onLeave={() => sendOperationChoice('leave')}
        />
      ) : safehouseOpen ? (
        <Level0SafehouseScreen
          ukrainian={ukrainian}
          clock={formatWorldTime(run.worldClock.currentMinute)}
          tierLabel={localizeLevel0Copy(LEVEL0_PARANOIA_TIER_COPY[paranoiaTier], ukrainian)}
          timeActions={safehouseTimeActions}
          choices={safehouseChoices}
        />
      ) : run.hidzuEpisode?.progress?.conversation && !endingOpen ? (
        ending?.id === 'success'
          ? <Level0EndingScene ending={ending} {...endingProps} />
          : <HidzuEpisodeInteraction ukrainian={ukrainian} run={run} />
      ) : null}

      {pendingSafehouseAction ? (
        <section
          className="level0-runtime__confirmation"
          data-testid="safehouse-confirmation"
          role="dialog"
          aria-modal="true"
          aria-labelledby="safehouse-confirmation-title"
        >
          <div>
            <p>{pendingSafehouseAction.kind === 'research'
              ? ukrainian ? 'ДОСЛІДЖЕННЯ / ЧАС ЗУПИНЕНО' : 'RESEARCH / TIME PAUSED'
                : ukrainian ? 'ДІЯ В БЕЗПЕЧНОМУ МІСЦІ / ЧАС ЗУПИНЕНО' : 'SAFEHOUSE ACTION / TIME PAUSED'}</p>
            <h2 id="safehouse-confirmation-title">
              {pendingSafehouseAction.kind === 'rest'
                  ? ukrainian
                    ? `Відпочити до ${formatWorldTime(run.worldClock.currentMinute + pendingTimeCost)}? Параноя суттєво послабиться.`
                    : `Rest until ${formatWorldTime(run.worldClock.currentMinute + pendingTimeCost)}? Paranoia will ease substantially.`
                  : pendingSafehouseAction.kind === 'wait'
                    ? ukrainian
                      ? `Чекати до ${formatWorldTime(run.worldClock.currentMinute + pendingTimeCost)}?`
                      : `Wait until ${formatWorldTime(run.worldClock.currentMinute + pendingTimeCost)}?`
                    : pendingResearchOptionId
                      ? ukrainian
                        ? `${localizeLevel0Copy(LEVEL0_RESEARCH_COPY[pendingResearchOptionId].label, true)}? Дослідження займе ${pendingTimeCost} хвилин. Факт залишиться відомим.`
                        : `${localizeLevel0Copy(LEVEL0_RESEARCH_COPY[pendingResearchOptionId].label, false)}? Research takes ${pendingTimeCost} minutes. You keep the fact.`
                      : ''}
            </h2>
            {pendingTimeCost > 0 ? (
              <p className="level0-runtime__cost" data-testid="safehouse-confirmation-cost">
                {describeLevel0ActionCost(run.worldClock.currentMinute, pendingTimeCost, ukrainian)}
              </p>
            ) : null}
            {pendingTimeCost > 0 &&
            run.worldClock.currentMinute + pendingTimeCost >= 24 * 60 &&
            (!run.completion.medkitsReturned || !run.completion.transitValidated) ? (
              <p className="level0-runtime__deadline-warning">
                {ukrainian
                  ? 'Підтвердження перетне дедлайн 24:00 і провалить операцію.'
                  : 'Confirming will cross the 24:00 deadline and fail the operation.'}
              </p>
            ) : null}
            <div className="level0-runtime__controls">
              <button type="button" data-testid="safehouse-confirm" onClick={confirmSafehouseAction}>
                {ukrainian ? 'Підтвердити' : 'Confirm'}
              </button>
              <button type="button" data-testid="safehouse-cancel" onClick={closeSafehouseConfirmation}>
                {ukrainian ? 'Скасувати' : 'Cancel'}
              </button>
            </div>
          </div>
        </section>
      ) : null}

      {characterOpen ? (
        <Level0CharacterPanel
          run={run}
          ukrainian={ukrainian}
          onClose={closeCharacter}
          onDossier={run.hidzuEpisode?.operation
            ? () => { closeCharacter(); dispatch(openHidzuOperation('dossier')); }
            : undefined}
        />
      ) : null}

      {ending && ending.id !== 'success' ? <Level0EndingScene ending={ending} {...endingProps} /> : null}

      <span className="level0-runtime__storage" aria-hidden="true">
        {LEVEL0_AUTOSAVE_KEY} / {LEVEL0_ATTEMPT_BASELINE_KEY}
      </span>
    </main>
  );
};

export default Level0RuntimeShell;
