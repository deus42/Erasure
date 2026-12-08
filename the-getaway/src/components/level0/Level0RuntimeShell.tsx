import Level0EndingScene from './endings/Level0EndingScene';
import { level0EndingOf } from '../../game/level0/episode/endings';
import { OPERATION_CHOICE, setOperationNode } from '../../game/level0/episode/hidzuOperation';
import { openHidzuOperation, initializeHidzuOperation, interactHidzuOperation, chooseHidzuOperation } from '../../store/level0RuntimeSlice';
import { HidzuEpisodeInteraction } from './HidzuEpisodeInteraction';
import { currentStep, describeLevel0ActionCost } from '../../game/level0/episode/currentStep';
import { EVENING, EVENING_COST } from '../../game/level0/episode/eveningTimetable';
import { EPISODE_COPY } from '../../game/level0/episode/hidzuEpisode';
import { TACTICAL_AIM_EVENT, TACTICAL_COMMAND_EVENT, type TacticalCommand } from '../../game/level0/episode/steering';
import { watchedReason } from '../../game/level0/episode/dialogueGraph';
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
import { PARANOIA_CHANGE } from '../../game/level0/rpg/paranoia';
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
import type { Level0RunState } from '../../game/level0/runtime/types';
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
import Level0HudActions, { LEVEL0_AUDIO_MUTED_KEY, LEVEL0_AUDIO_MUTE_EVENT } from './hud/Level0HudActions';
import Level0HudGeorge from './hud/Level0HudGeorge';
import Level0HudGoal from './hud/Level0HudGoal';
import Level0HudHero from './hud/Level0HudHero';
import Level0HudIdentity from './hud/Level0HudIdentity';
import Level0HudStatus, { Level0HudCameraLoop, Level0HudCarriedCase, Level0HudZone } from './hud/Level0HudStatus';
import Level0HudTactical from './hud/Level0HudTactical';
import Level0MainMenu, { type Level0MainMenuSave } from './hud/Level0MainMenu';
import {
  getLevel0AudioMix,
  setLevel0AudioBusVolume,
  type Level0AudioBus,
  type Level0AudioMix,
} from '../../game/feedback/audioCues';
import Level0SafehouseScreen, { type Level0SafehouseHotspot, type Level0SafehouseResearchOption } from './hud/Level0SafehouseScreen';
import Level0ReconciliationPanel from './hud/Level0ReconciliationPanel';
import { getSafehouseChoices } from '../../game/level0/episode/hidzuOperationDialogue';
import Level0ParanoiaVignette from './hud/Level0ParanoiaVignette';
import Level0StageMoment from './hud/Level0StageMoment';
import Level0TimeBar from './hud/Level0TimeBar';
import { useEveningCrossings } from './hud/useEveningCrossings';
import {
  LEVEL0_ABILITY_COPY,
  LEVEL0_PARANOIA_TIER_COPY,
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

const getStorage = (): Storage | null =>
  typeof window === 'undefined' ? null : window.localStorage;

// Sound preference: one toggle for the menu and the street, stored as '1' / '0'.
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

const isTypingTarget = (target: EventTarget | null): boolean => {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') return true;
  if (target instanceof HTMLInputElement) {
    return !['range', 'checkbox', 'radio', 'button'].includes(target.type);
  }
  return false;
};

// Street tactics go to the scene through one window event; the scene owns the rules and answers with the aim state.
const sendTacticalCommand = (command: TacticalCommand): void => {
  window.dispatchEvent(new CustomEvent<TacticalCommand>(TACTICAL_COMMAND_EVENT, { detail: command }));
};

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
    en: "Heading there.",
    uk: "Ідеш туди.",
  },
  'movement.blocked': {
    en: "That way's blocked.",
    uk: "Туди не пройти.",
  },
  'movement.invalid.outside-district': {
    en: "That's outside the district.",
    uk: "Це вже за межами району.",
  },
  'movement.invalid.occupied': {
    en: "That spot's taken. Pick another.",
    uk: "Це місце зайняте. Обери інше.",
  },
  'movement.invalid.blocked-surface': {
    en: "You can't walk on that.",
    uk: "По такому не походиш.",
  },
  'interaction.none': {
    en: "Nothing within reach.",
    uk: "Під рукою нічого немає.",
  },
  'interaction.too_far': {
    en: "Get a little closer.",
    uk: "Підійди трохи ближче.",
  },
  'interaction.occluded': {
    en: "Something's in the way. Try from another side.",
    uk: "Щось заважає. Спробуй з іншого боку.",
  },
  'interaction.unavailable': {
    en: "You can't use that right now.",
    uk: "Зараз цим не скористаєшся.",
  },
  'interaction.undiscovered': {
    en: "You haven't found that yet.",
    uk: "Ти цього ще не знайшов.",
  },
  'interaction.preview.terminal.outbound_transit': {
    en: "The safehouse terminal is on. The warehouse ledger closes at midnight.",
    uk: "Термінал у сховку ввімкнений. Складська відомість закривається опівночі.",
  },
  'interaction.wrong_owner': {
    en: "That has its own controls.",
    uk: "Тут своє керування.",
  },
  'safehouse.action.wait.applied': {
    en: "Half an hour goes by. Nobody knocks.",
    uk: "Минає пів години. Ніхто не стукає.",
  },
  'safehouse.blocked.already_calm': {
    en: "Your hands are already steady.",
    uk: "Руки в тебе й так спокійні.",
  },
  'safehouse.action.rest.applied': {
    en: "The rest helped. Your shoulders have come down from around your ears.",
    uk: "Відпочинок допоміг. Плечі вже не підпирають вуха.",
  },
  'safehouse.departure.complete': {
    en: "Departure saved. You can start again from here.",
    uk: "Вихід збережено. Звідси зможеш почати наново.",
  },
  'restart_attempt.restored': {
    en: "You're back at the moment you left the safehouse.",
    uk: "Ти знову в тій миті, коли виходив зі сховку.",
  },
  'restart_attempt.unavailable': {
    en: "There's no saved departure to return to.",
    uk: "Повертатися нема куди: вихід не збережено.",
  },
  'research.applied': {
    en: "Research complete. You've learned a new ability.",
    uk: "Дослідження завершено. Тепер у тебе нова здібність.",
  },
  'research.blocked.fact_missing': {
    en: "First, confirm a fact with one of your contacts.",
    uk: "Спершу підтвердь факт у когось зі своїх контактів.",
  },
  'research.blocked.consumed': {
    en: "You've already finished that research.",
    uk: "Це дослідження вже позаду.",
  },
  'observation.opened': {
    en: "Observation open. Time is paused.",
    uk: "Спостереження відкрито. Час стоїть.",
  },
  'observation.closed': {
    en: "Observation closed. Time is moving again.",
    uk: "Спостереження закрито. Час знову йде.",
  },
  'grounding.applied': {
    en: "Ten quiet minutes pass. Your hands come out of your pockets a little steadier.",
    uk: "Минає десять тихих хвилин. Руки повертаються з кишень трохи спокійнішими.",
  },
  'grounding.blocked.used': {
    en: "You've already stopped here tonight.",
    uk: "Цього вечора ти тут уже спинявся.",
  },
  'grounding.blocked.deadline': {
    en: "Too close to midnight for a ten-minute stop.",
    uk: "Північ надто близько, щоб спинятися на десять хвилин.",
  },
};

// Operation feedback lines whose wording predates Untagged; the shell shows these instead.
const UNTAGGED_FEEDBACK_COPY: Record<string, Level0LocalizedCopy> = {
  'operation.intro': {
    en: "[LOG] Lira: by the crossing. Hear her out before going near HIDZU.",
    uk: "[ЛОГ] Ліра: біля переходу. Вислухай її, перш ніж потикатися до HIDZU.",
  },
  'operation.transit': {
    en: "[LOG] Receipt: Lot 041. Match it to the warehouse ledger at the safehouse before 24:00.",
    uk: "[ЛОГ] Квитанція: партія 041. До 24:00 звір її у сховку зі складською відомістю.",
  },
  'operation.complete': {
    en: "[LOG] Lot 041: delivered to Lira's clinic. Warehouse status: destroyed. Both facts now on record.",
    uk: "[ЛОГ] Партія 041: доставлена в клініку Ліри. Статус на складі: знищено. Обидва факти тепер записано.",
  },
  'operation.public': {
    en: "Security: Signed in as Ban. Please leave seized goods on the premises. Thank you for being verifiable.",
    uk: "Охорона: Вас записано як Бана. Вилучене просимо залишати на території. Дякуємо, що піддаєтеся верифікації.",
  },
  'operation.prepare': {
    en: "[LOG] Naila: bus shelter. Ban: working the frontage. Talk to either, or go straight to the checkpoint.",
    uk: "[ЛОГ] Найла: на зупинці. Бан: працює перед входом. Поговори з кимось із них або йди одразу на пост.",
  },
  'operation.cache_approach': {
    en: "[CAM] Camera sweeps this aisle. When it turns away, step up to the cooler and press E.",
    uk: "[КАМ] Камера прочісує цей прохід. Коли вона відвернеться, підійди до холодильника й натисни E.",
  },
  'operation.return': {
    en: "Once you're out of sight, take the box to Lira at the crossing.",
    uk: "Щойно зникнеш з очей, неси коробку Лірі до переходу.",
  },
  'episode.cache': {
    en: "[LOG] Lot 041: in your hands. Keep out of sight on the way back to Lira at the crossing.",
    uk: "[ЛОГ] Партія 041: у тебе. Вертайся до Ліри на перехід і не потрапляй нікому на очі.",
  },
  'episode.extracting': {
    en: "Opening the cooler. Move or press E to stop and leave the box where it is.",
    uk: "Відчиняєш холодильник. Зійди з місця або натисни E, щоб спинитися й лишити коробку, де лежить.",
  },
  'episode.interrupted': {
    en: "You let go. Lot 041 is still in the cooler. Try again when the aisle is quiet.",
    uk: "Ти розтискаєш пальці. Партія 041 досі в холодильнику. Спробуй ще раз, коли в проході стихне.",
  },
};

// Inside the warehouse the street lines about the service screen and the yard point the wrong way.
const WAREHOUSE_FEEDBACK_COPY: Record<string, Level0LocalizedCopy> = {
  'episode.seen': {
    en: "The guard saw you. Get behind a rack or out through the nearest door.",
    uk: "Охоронець тебе помітив. Сховайся за стелаж або виходь у найближчі двері.",
  },
  'episode.searching': {
    en: "He's checking the last place he saw you. Crouch behind a rack.",
    uk: "Він перевіряє місце, де бачив тебе востаннє. Присядь за стелажем.",
  },
  'episode.recovering': {
    en: "The rack hides you. Stay still while he loses interest.",
    uk: "Стелаж тебе ховає. Не ворушися, доки йому не набридне.",
  },
  'episode.cover_needed': {
    en: "He's stopped looking there. He hasn't forgotten you. Crouch behind a rack (Shift).",
    uk: "Там він шукати перестав, але про тебе не забув. Присядь за стелажем (Shift).",
  },
  'episode.movement_blocked': {
    en: "The way is blocked. Click a clear patch of floor or use WASD to go around.",
    uk: "Дорогу перекрито. Клацни на вільний клаптик підлоги або обійди клавішами WASD.",
  },
};

// The job-accepted line goes stale as the evening moves: contacts leave and the curfew closes the gate.
const PREPARE_AFTER_BAN_COPY: Level0LocalizedCopy = {
  en: "Ban's left the frontage. You can still catch Naila at the bus shelter until 22:00.",
  uk: "Бана перед входом уже нема. Найлу ще застанеш на зупинці до 22:00.",
};

const PREPARE_AFTER_CURFEW_COPY: Level0LocalizedCopy = {
  en: "The gate's shut for curfew. Ban and Naila have gone. The service gap behind the booth is the only way in.",
  uk: "Браму зачинили на комендантську. Бан і Найла пішли. Усередину тепер тільки службовим проходом за будкою.",
};

const timedFeedbackCopy = (feedbackId: string, run: Level0RunState): Level0LocalizedCopy | null => {
  if (feedbackId !== 'operation.prepare') return null;
  if (run.worldClock.curfewActive) return PREPARE_AFTER_CURFEW_COPY;
  if (run.worldClock.currentMinute >= EVENING.banLeaves) return PREPARE_AFTER_BAN_COPY;
  return null;
};

const IDLE_FEEDBACK_COPY: Level0LocalizedCopy = {
  en: "Click where you want to go or use WASD. Press E to interact or O to pause and observe.",
  uk: "Клацни, куди хочеш піти, або ходи на WASD. Натисни E для взаємодії або O, щоб спинити час і поспостерігати.",
};

const GENERIC_FEEDBACK_COPY: Level0LocalizedCopy = {
  en: "Things have changed. Check your objective and see what you can do now.",
  uk: "Дещо змінилося. Перевір ціль і глянь, що тепер можеш зробити.",
};

const REST_MINUTES = EVENING_COST.preparation;

const Level0RuntimeShell = () => {
  const dispatch = useDispatch<AppDispatch>();
  const runtime = useSelector(
    (state: RootState) => state.level0Runtime
  );
  const locale = useSelector((state: RootState) => state.settings.locale);
  const [entryState, setEntryState] = useState(readEntryState);
  const [menuOpen, setMenuOpen] = useState(true);
  const [menuMode, setMenuMode] = useState<'title' | 'pause'>('title');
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
  const [muted, setMuted] = useState(readMuted);
  const [audioMix, setAudioMix] = useState<Level0AudioMix>(getLevel0AudioMix);
  // Token aim lives in the scene; the shell mirrors it for the HUD and for Esc.
  const [aimingDistraction, setAimingDistraction] = useState(false);
  const newGameTriggerRef = useRef<HTMLButtonElement>(null);
  const characterTriggerRef = useRef<HTMLButtonElement>(null);
  const characterWasOpenRef = useRef(false);
  // Focus goes back to the hero card on close only when a keyboard user opened Case from it.
  const restoreCharacterFocusRef = useRef(false);
  const run = runtime.run;
  const runSessionId = run?.sessionId ?? null;
  const hasRun = run !== null;
  const observationActive = run?.worldClock.pauseOwners.includes('observation') ?? false;
  const terminalMission = run?.mission === 'L0_FAILED' || run?.mission === 'L0_COMPLETE';
  const movementPaused = (run?.worldClock.pauseOwners.length ?? 0) > 0 || terminalMission;
  // The menu lies over the same live street the run plays in: one canvas, never remounted.
  const menuPreview = !run || menuOpen;
  const ukrainian = locale === 'uk';
  const conversationOpen = Boolean(run?.hidzuEpisode?.progress?.conversation);
  // Same lock as the street HUD's background controls, plus the menu: a token aim never survives behind a panel.
  const tacticalLocked = menuPreview || characterOpen || terminalMission || conversationOpen;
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
    const isEnding = run ? level0EndingOf(run) !== null : false;
    setMenuMode(run && !isEnding ? 'pause' : 'title');
    setMenuOpen(true);
  }, [dispatch, persistCurrentRun, run]);

  // Returning from an ending screen restores the clean opening title view (zero pause sliders), keeping Continue available.
  const openTitleMenu = useCallback(() => {
    if (run) dispatch(acquireLevel0Pause('menu'));
    persistCurrentRun();
    setMenuMode('title');
    setMenuOpen(true);
  }, [dispatch, persistCurrentRun, run]);

  const toggleObservation = useCallback(() => {
    const current = store.getState().level0Runtime.run;
    if (!current || menuOpen || characterOpen) return;
    if (current.mission === 'L0_FAILED' || current.mission === 'L0_COMPLETE') return;
    if (current.hidzuEpisode?.progress?.conversation || current.hidzuEpisode?.operation?.node === 'safehouse') return;
    const active = current.worldClock.pauseOwners.includes('observation');
    dispatch(active
      ? releaseLevel0Pause('observation')
      : acquireLevel0Pause('observation'));
    dispatch(setLevel0Feedback(active ? 'observation.closed' : 'observation.opened'));
  }, [characterOpen, dispatch, menuOpen]);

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
      if (choice === 'confirm_departure') {
        beginOperation();
        return;
      }
      if (choice === 'dossier') {
        // George's "show me the case" closes the talk and opens the Case screen in the same tick.
        dispatch(chooseHidzuOperation('leave'));
        persistCurrentRun();
        dispatch(acquireLevel0Pause('character'));
        setCharacterOpen(true);
        return;
      }
      dispatch(chooseHidzuOperation(choice));
      persistCurrentRun();
      if (choice === 'end') openTitleMenu();
    };
    window.addEventListener(OPERATION_CHOICE, handleChoice);
    return () => window.removeEventListener(OPERATION_CHOICE, handleChoice);
  }, [beginOperation, dispatch, openTitleMenu, persistCurrentRun]);

  // Safehouse actions run on one click or key: the hotspot already shows the cost and arrival time.
  const restInSafehouse = useCallback(() => {
    const currentRun = store.getState().level0Runtime.run;
    if (!currentRun || terminalMission) return;
    const availability = evaluateSafehouseAction(currentRun, 'rest');
    if (!availability.available) {
      dispatch(setLevel0Feedback(availability.blockedReasonId ?? 'safehouse.blocked'));
      return;
    }
    dispatch(applyLevel0SafehouseActionState('rest'));
    persistCurrentRun();
  }, [dispatch, persistCurrentRun, terminalMission]);

  const researchInSafehouse = useCallback((optionId: Level0ResearchOptionId) => {
    const currentRun = store.getState().level0Runtime.run;
    if (!currentRun || terminalMission) return;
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
    dispatch(researchLevel0Ability(optionId));
    persistCurrentRun();
  }, [dispatch, persistCurrentRun, terminalMission]);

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

  // The Case screen opens from the street, also while Observation holds the clock; never over a talk, the safehouse or an ending.
  const canOpenCharacter = useCallback((): boolean => {
    const current = store.getState().level0Runtime.run;
    if (menuOpen || !current) return false;
    if (current.mission === 'L0_FAILED' || current.mission === 'L0_COMPLETE') return false;
    if (current.hidzuEpisode?.progress?.conversation) return false;
    if (current.hidzuEpisode?.operation?.node === 'safehouse') return false;
    return current.worldClock.pauseOwners.every((owner) => owner === 'observation');
  }, [menuOpen]);

  const openCharacter = useCallback(() => {
    if (!canOpenCharacter()) return;
    const trigger = characterTriggerRef.current;
    restoreCharacterFocusRef.current = trigger !== null &&
      document.activeElement === trigger &&
      trigger.matches(':focus-visible');
    dispatch(acquireLevel0Pause('character'));
    setCharacterOpen(true);
  }, [canOpenCharacter, dispatch]);

  const closeCharacter = useCallback(() => {
    dispatch(releaseLevel0Pause('character'));
    setCharacterOpen(false);
    persistCurrentRun();
  }, [dispatch, persistCurrentRun]);

  const openGeorge = useCallback(() => dispatch(openHidzuOperation('george')), [dispatch]);

  // O toggles Observation from the street on any keyboard layout, without Phaser's same-frame key-queue replay.
  useEffect(() => {
    const handleObservationKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'o' && event.code !== 'KeyO') return;
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      if (isTypingTarget(event.target)) return;
      const current = store.getState().level0Runtime.run;
      if (menuOpen || characterOpen || !current?.hidzuEpisode?.operation) return;
      if (current.mission === 'L0_FAILED' || current.mission === 'L0_COMPLETE') return;
      if (current.hidzuEpisode.progress?.conversation || current.hidzuEpisode.operation.node === 'safehouse') return;
      event.preventDefault();
      toggleObservation();
    };
    window.addEventListener('keydown', handleObservationKey);
    return () => window.removeEventListener('keydown', handleObservationKey);
  }, [characterOpen, menuOpen, toggleObservation]);

  // G asks George, as the action strip shows. Observation may stay on.
  useEffect(() => {
    const handleGeorgeKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'g' && event.code !== 'KeyG') return;
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      if (isTypingTarget(event.target)) return;
      const current = store.getState().level0Runtime.run;
      if (menuOpen || !current?.hidzuEpisode?.operation) return;
      if (current.worldClock.pauseOwners.some((owner) => owner !== 'observation')) return;
      event.preventDefault();
      openGeorge();
    };
    window.addEventListener('keydown', handleGeorgeKey);
    return () => window.removeEventListener('keydown', handleGeorgeKey);
  }, [menuOpen, openGeorge]);

  // J and C both toggle the one Case screen, by letter or physical key (Ukrainian layout).
  useEffect(() => {
    const handleCaseKey = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      const isCase = key === 'j' || key === 'c' || event.code === 'KeyJ' || event.code === 'KeyC';
      if (!isCase) return;
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      if (isTypingTarget(event.target)) return;
      if (characterOpen) {
        event.preventDefault();
        closeCharacter();
        return;
      }
      if (!canOpenCharacter()) return;
      event.preventDefault();
      openCharacter();
    };
    window.addEventListener('keydown', handleCaseKey);
    return () => window.removeEventListener('keydown', handleCaseKey);
  }, [canOpenCharacter, characterOpen, closeCharacter, openCharacter]);

  useEffect(() => {
    const handleAim = (event: Event) => setAimingDistraction(Boolean((event as CustomEvent<boolean>).detail));
    window.addEventListener(TACTICAL_AIM_EVENT, handleAim);
    return () => window.removeEventListener(TACTICAL_AIM_EVENT, handleAim);
  }, []);

  useEffect(() => {
    if (!tacticalLocked) return;
    sendTacticalCommand('cancel-distract-aim');
    setAimingDistraction(false);
  }, [tacticalLocked]);

  // Shift sneaks, 1 opens the umbrella, 2 aims a token: street exploration only, by physical key on any layout.
  useEffect(() => {
    const handleTacticalKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      const shift = event.key === 'Shift' || event.code === 'ShiftLeft' || event.code === 'ShiftRight';
      const digit = event.code === 'Digit1' || event.code === 'Digit2';
      if (!shift && !(digit && !event.shiftKey)) return;
      if (isTypingTarget(event.target)) return;
      const current = store.getState().level0Runtime.run;
      const episode = current?.hidzuEpisode;
      if (menuOpen || characterOpen || !current || !episode?.operation) return;
      if (current.mission === 'L0_FAILED' || current.mission === 'L0_COMPLETE') return;
      if (current.worldClock.pauseOwners.includes('observation')) return;
      if (episode.progress?.conversation || episode.operation.node === 'safehouse') return;
      if (shift) {
        sendTacticalCommand('toggle-sneak');
        return;
      }
      event.preventDefault();
      sendTacticalCommand(event.code === 'Digit1' ? 'toggle-umbrella' : 'toggle-distract-aim');
    };
    window.addEventListener('keydown', handleTacticalKey);
    return () => window.removeEventListener('keydown', handleTacticalKey);
  }, [characterOpen, menuOpen]);

  // M mutes and unmutes everywhere, the menu included. The audio engine hears the stored choice once, then every change.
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

  const changeAudioVolume = useCallback((bus: Level0AudioBus, value: number) => {
    setAudioMix(setLevel0AudioBusVolume(bus, value));
    if (value > 0) {
      setMuted((current) => {
        if (!current) return current;
        try {
          window.localStorage.setItem(LEVEL0_AUDIO_MUTED_KEY, '0');
        } catch {
          // Storage can be blocked; the unmute still applies for this session.
        }
        return false;
      });
    }
  }, []);

  useEffect(() => {
    const handleMuteKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'm' && event.code !== 'KeyM') return;
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      if (isTypingTarget(event.target)) return;
      event.preventDefault();
      toggleMuted();
    };
    window.addEventListener('keydown', handleMuteKey);
    return () => window.removeEventListener('keydown', handleMuteKey);
  }, [toggleMuted]);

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
    // A mouse click or a J / C / Esc toggle leaves focus alone, so no ring sticks to the hero card.
    if (restoreCharacterFocusRef.current) characterTriggerRef.current?.focus();
    restoreCharacterFocusRef.current = false;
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
      // The evening holds at 20:30 until Lira's job is taken: the street can be read and the HUD tried first.
      const operation = store.getState().level0Runtime.run?.hidzuEpisode?.operation;
      if (operation && !operation.accepted) return;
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

  useEffect(() => {
    if (!hasRun) return undefined;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      // Esc first drops a token aim; the menu waits for the next press.
      if (aimingDistraction && !menuOpen && !characterOpen) {
        event.preventDefault();
        sendTacticalCommand('cancel-distract-aim');
        return;
      }
      if (store.getState().level0Runtime.run?.hidzuEpisode?.progress?.conversation) {
        event.preventDefault(); window.dispatchEvent(new CustomEvent(OPERATION_CHOICE, {detail: 'leave'})); return;
      }
      event.preventDefault();
      if (characterOpen) closeCharacter();
      else if (menuOpen) continueGame();
      else openMenu();
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [
    aimingDistraction,
    characterOpen,
    closeCharacter,
    continueGame,
    hasRun,
    menuOpen,
    openMenu,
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
        return georgeLine ? `${base} · ${georgeLine}` : base;
      })
      .join(' · ')
    : runtime.feedbackId
      ? localizeLevel0Copy(
        (run ? timedFeedbackCopy(runtime.feedbackId, run) : null) ??
          (run?.hidzuEpisode?.zone === 'warehouse' ? WAREHOUSE_FEEDBACK_COPY[runtime.feedbackId] : undefined) ??
          UNTAGGED_FEEDBACK_COPY[runtime.feedbackId] ??
          EPISODE_COPY[runtime.feedbackId] ??
          FEEDBACK_COPY[runtime.feedbackId] ??
          GENERIC_FEEDBACK_COPY,
        ukrainian
      )
      : localizeLevel0Copy(IDLE_FEEDBACK_COPY, ukrainian);

  const cleanVisualProof = typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('cleanVisual') === '1';
  const runClass = `level0-runtime${cleanVisualProof ? ' level0-runtime--clean-visual' : ''}${compactHud ? ' is-compact' : ''}`;
  const storageMarker = (
    <span className="level0-runtime__storage" aria-hidden="true">
      {LEVEL0_AUTOSAVE_KEY} / {LEVEL0_ATTEMPT_BASELINE_KEY}
    </span>
  );

  const canvas = (locked: boolean) => (
    <Level0GameCanvas
      run={run}
      sceneRevision={runtime.sceneRevision}
      menuPreview={menuPreview}
      titleMenu={menuPreview && (!run || menuMode === 'title')}
      locale={locale}
      movementPaused={menuPreview || movementPaused}
      observationActive={!menuPreview && observationActive}
      georgePresentationVisible={!menuPreview && !locked}
      onOperationInteraction={(anchor) => dispatch(interactHidzuOperation(anchor))}
      onEpisodeCheckpoint={(episode) => dispatch(setHidzuEpisodeState(episode))}
      onSceneReady={setSceneReady}
      onObservationToggle={toggleObservation}
    />
  );

  // Menu: the live raining street behind the title, and nothing of the HUD. The menu owns the only sound toggle.
  if (menuPreview) {
    const menuSave: Level0MainMenuSave | null = run
      ? { time: formatWorldTime(run.worldClock.currentMinute) }
      : menuSaves?.autosave
        ? { time: formatWorldTime(menuSaves.autosave.minute) }
        : null;
    const departureMinute = entryState.hasAttemptBaseline ? menuSaves?.departureMinute ?? null : null;
    return (
      <main className={runClass} data-testid="level0-runtime-hud">
        <div data-testid="level0-runtime-background" inert>
          {canvas(true)}
        </div>
        <Level0MainMenu
          ukrainian={ukrainian}
          save={menuSave}
          departureTime={departureMinute === null ? null : formatWorldTime(departureMinute)}
          retiredSave={entryState.incompatibleSave}
          muted={muted}
          audioMix={run && menuMode === 'pause' ? audioMix : undefined}
          onAudioVolumeChange={run && menuMode === 'pause' ? changeAudioVolume : undefined}
          newGameRef={newGameTriggerRef}
          onNewGame={startNewGame}
          onContinue={continueGame}
          onRestart={restartOperationAttempt}
          onToggleLanguage={() => dispatch(setLocale(ukrainian ? 'en' : 'uk'))}
          onToggleMute={toggleMuted}
        />
        {storageMarker}
      </main>
    );
  }

  return renderRun(run);

  function renderRun(activeRun: Level0RunState) {
    // Block 1, V5/E1: the evening's end is a scene; success replaces Lira's debrief sheet.
    const ending = level0EndingOf(activeRun);
    const endingDeparture = ending && ending.id !== 'success' && entryState.hasAttemptBaseline
      ? readMenuSaves(entryState).departureMinute
      : null;
    const sendOperationChoice = (id: string) => window.dispatchEvent(new CustomEvent(OPERATION_CHOICE, { detail: id }));
    const endingProps = {
      run: activeRun,
      ukrainian,
      departureTime: endingDeparture === null ? null : formatWorldTime(endingDeparture),
      onRestart: restartOperationAttempt,
      onNewGame: startNewGame,
      onMenu: openTitleMenu,
      // End demo goes to the clean title menu; Continue there reopens the quarter after validation (GDR-MIS-014).
      onEndDemo: () => {
        if (ending?.id === 'success') sendOperationChoice('explore');
        openTitleMenu();
      },
      onStay: () => sendOperationChoice('explore'),
    };
    const backgroundControlsLocked =
      characterOpen || terminalMission || Boolean(activeRun.hidzuEpisode?.progress?.conversation);
    const paranoiaTier = deriveLevel0ParanoiaTier(activeRun.paranoia);
    const tierLabel = localizeLevel0Copy(LEVEL0_PARANOIA_TIER_COPY[paranoiaTier], ukrainian);
    const clock = formatWorldTime(activeRun.worldClock.currentMinute);
    const pursuit = activeRun.surveillance.level === 'pursuit';
    const step = currentStep(activeRun, ukrainian);
    const episode = activeRun.hidzuEpisode;
    const cameraLoopSeconds = episode ? Math.max(0, Math.ceil(episode.operation.cameraUntil - episode.elapsed)) : 0;
    const inWarehouse = episode?.zone === 'warehouse';
    const carryingCase = Boolean(episode?.operation.medkits) && !activeRun.completion.medkitsReturned;
    // A failed or bittersweet ending covers the evening: a safehouse sheet or a talk open at midnight closes under it (V5).
    const endingOpen = ending !== null && ending.id !== 'success';
    // Under an ending scene the HUD drops George's evening line: it belongs to the evening that just ended.
    const endingSceneShown = endingOpen || (ending?.id === 'success' && Boolean(activeRun.hidzuEpisode?.progress?.conversation));
    const safehouseOpen = !endingOpen && activeRun.hidzuEpisode?.operation?.node === 'safehouse';
    // Slice step 7: with Lira's receipt in hand, the safehouse opens on the lot 041 reconciliation over the room.
    const receiptInHand = activeRun.completion.medkitsReturned && !activeRun.completion.transitValidated;
    const reconciling = safehouseOpen && receiptInHand && !reconcileSetAside;
    const validateChoice = safehouseOpen ? getSafehouseChoices(activeRun, ukrainian).find((choice) => choice.id === 'validate') : undefined;
    const reconcileBlockedReason = validateChoice?.disabled
      ? watchedReason(activeRun, ukrainian) ?? (ukrainian ? 'Зараз недоступно' : 'Not available right now')
      : null;

    return (
      <main className={runClass} data-testid="level0-runtime-hud">
        <div data-testid="level0-runtime-background" inert={backgroundControlsLocked ? true : undefined}>
          {canvas(backgroundControlsLocked)}

          <Level0ParanoiaVignette tier={paranoiaTier} pursuit={pursuit} />

          <header className="level0-runtime__topbar">
            <Level0TimeBar
              minute={activeRun.worldClock.currentMinute}
              accepted={activeRun.hidzuEpisode?.operation?.accepted ?? false}
              ukrainian={ukrainian}
            />
            <Level0HudGoal step={step} ukrainian={ukrainian} observationActive={observationActive} />
            <div className="level0-runtime__topright">
              <Level0HudStatus surveillance={activeRun.surveillance} ukrainian={ukrainian} />
              <Level0HudIdentity state={activeRun.hidzuEpisode?.operation.borrowedNameState ?? 'unused'} ukrainian={ukrainian} />
              <Level0HudCameraLoop seconds={cameraLoopSeconds} ukrainian={ukrainian} />
              {inWarehouse ? <Level0HudZone ukrainian={ukrainian} /> : null}
              {carryingCase ? <Level0HudCarriedCase ukrainian={ukrainian} /> : null}
            </div>
          </header>

          <section className="level0-runtime__hud" data-testid="level0-hud">
            {/* The evening's lines stay behind an ending scene: George speaks inside the scene itself. */}
            {endingSceneShown ? null : (
              <Level0HudGeorge
                ukrainian={ukrainian}
                minute={activeRun.worldClock.currentMinute}
                tier={paranoiaTier}
                surveillance={activeRun.surveillance}
                stageLine={georgeLineArrival.line}
                stageLineArrivedAt={georgeLineArrival.at}
                fallbackLine={feedbackCopy}
                onOpen={activeRun.hidzuEpisode?.operation && !backgroundControlsLocked ? openGeorge : undefined}
              />
            )}
            <Level0HudHero
              run={activeRun}
              tier={paranoiaTier}
              ukrainian={ukrainian}
              disabled={backgroundControlsLocked}
              characterRef={characterTriggerRef}
              onCharacter={openCharacter}
            />
            {episode?.tactical ? (
              <Level0HudTactical
                ukrainian={ukrainian}
                disabled={backgroundControlsLocked || observationActive || safehouseOpen}
                tactical={episode.tactical}
                aimingDistraction={aimingDistraction}
                handsBusy={episode.progress.extractionSeconds !== null || episode.operation.terminalAccess !== null}
                inWarehouse={inWarehouse}
                onCommand={sendTacticalCommand}
              />
            ) : null}
            <Level0HudActions
              ukrainian={ukrainian}
              disabled={backgroundControlsLocked}
              observationActive={observationActive}
              muted={muted}
              onToggleMute={toggleMuted}
              onObserve={toggleObservation}
              onMenu={openMenu}
              onGeorge={activeRun.hidzuEpisode?.operation ? openGeorge : undefined}
              onCase={openCharacter}
            />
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

        {safehouseOpen ? (
          <Level0SafehouseScreen
            ukrainian={ukrainian}
            clock={clock}
            tierLabel={tierLabel}
            reconciling={reconciling}
            {...safehouseHotspots(activeRun)}
            onLeave={() => sendOperationChoice('leave')}
          >
            {reconciling ? (
              <Level0ReconciliationPanel
                ukrainian={ukrainian}
                clock={clock}
                tierLabel={tierLabel}
                coldIronEvidence={activeRun.hidzuEpisode?.operation?.evidence ?? 'unknown'}
                blockedReason={reconcileBlockedReason}
                onExpose={() => sendOperationChoice('validate')}
                onOtherActions={() => setReconcileSetAside(true)}
                onLeave={() => sendOperationChoice('leave')}
              />
            ) : null}
          </Level0SafehouseScreen>
        ) : activeRun.hidzuEpisode?.progress?.conversation && !endingOpen ? (
          ending?.id === 'success'
            ? <Level0EndingScene ending={ending} {...endingProps} />
            : <HidzuEpisodeInteraction ukrainian={ukrainian} run={activeRun} />
        ) : null}

        {characterOpen ? (
          <Level0CharacterPanel run={activeRun} ukrainian={ukrainian} onClose={closeCharacter} />
        ) : null}

        {ending && ending.id !== 'success' ? <Level0EndingScene ending={ending} {...endingProps} /> : null}

        {storageMarker}
      </main>
    );
  }

  // The three places in the safehouse room, with their costs or the reason they are closed.
  function safehouseHotspots(activeRun: Level0RunState): {
    rest: Level0SafehouseHotspot;
    research: Omit<Level0SafehouseHotspot, 'onSelect'> & { options: Level0SafehouseResearchOption[] };
    terminal: Level0SafehouseHotspot;
  } {
    const minute = activeRun.worldClock.currentMinute;
    const notNow = ukrainian ? 'Зараз недоступно' : 'Not available right now';
    // With the job unfinished, a click that crosses 24:00 would end the evening; the room says so instead of acting.
    const jobOpen = !activeRun.completion.medkitsReturned || !activeRun.completion.transitValidated;
    const crossesDeadline = (cost: number) => jobOpen && minute + cost >= EVENING.ledgerCloses;
    const tooLate = ukrainian ? 'Перетне дедлайн 24:00' : 'Would cross the 24:00 deadline';

    const restAvailability = evaluateSafehouseAction(activeRun, 'rest');
    const restLate = crossesDeadline(REST_MINUTES);
    const paranoiaRelief = Math.abs(PARANOIA_CHANGE.rest);
    const rest: Level0SafehouseHotspot = {
      testId: 'safehouse-rest',
      label: ukrainian ? 'Крісло й чайник · Перевести подих' : 'Armchair & kettle · Catch your breath',
      status: restAvailability.blockedReasonId === 'safehouse.blocked.already_calm'
        ? (ukrainian ? 'Спокій' : 'Calm')
        : !restAvailability.available
          ? notNow
          : restLate
            ? tooLate
            : `${ukrainian ? `−${paranoiaRelief} параної` : `−${paranoiaRelief} Paranoia`} · ${describeLevel0ActionCost(minute, REST_MINUTES, ukrainian)}`,
      tone: restAvailability.available && !restLate ? 'amber' : 'muted',
      disabled: !restAvailability.available || restLate,
      onSelect: restInSafehouse,
    };

    const researchAvailability = evaluateSafehouseAction(activeRun, 'research');
    const catalog = Object.values(LEVEL0_RESEARCH_CATALOG);
    const open = catalog.filter((option) => activeRun.abilities.researchState[option.id] === 'available');
    const allStudied = catalog.every((option) => activeRun.abilities.researchState[option.id] === 'consumed');
    const researchLate = open.length > 0 && crossesDeadline(open[0].worldMinuteCost);
    const options: Level0SafehouseResearchOption[] = researchAvailability.available && !researchLate
      ? open.map((option) => ({
          id: option.id,
          testId: `safehouse-${option.id}`,
          label: localizeLevel0Copy(LEVEL0_ABILITY_COPY[option.grantedAbilityId].label, ukrainian),
          cost: ukrainian ? `${option.worldMinuteCost} хв` : `${option.worldMinuteCost} min`,
          onSelect: () => researchInSafehouse(option.id),
        }))
      : [];
    const research = {
      testId: 'safehouse-research',
      label: ukrainian ? 'Нотатки на столі · Розібрати факти' : 'Desk notes · Work through facts',
      status: open.length === 0
        ? allStudied
          ? (ukrainian ? 'Усе вивчено' : 'All studied')
          : (ukrainian ? 'Потрібні нотатки Бана або Найли' : 'Needs Ban’s or Naila’s notes')
        : !researchAvailability.available
          ? notNow
          : researchLate
            ? tooLate
            : options.length === 1
              ? `${options[0].label} · ${describeLevel0ActionCost(minute, open[0].worldMinuteCost, ukrainian)}`
              : options.map((option) => option.label).join(' / ') + ` · ${options[0].cost}`,
      tone: options.length > 0 ? 'amber' as const : 'muted' as const,
      disabled: options.length === 0,
      options,
    };

    const terminal: Level0SafehouseHotspot = {
      testId: 'safehouse-terminal',
      label: ukrainian ? 'Термінал на столі · Звірити партію 041' : 'Desk terminal · Reconcile Lot 041',
      status: activeRun.completion.transitValidated
        ? (ukrainian ? 'Партію 041 викрито' : 'Lot 041 exposed')
        : activeRun.completion.medkitsReturned
          ? (ukrainian ? 'Квитанція Ліри ≠ витяг HIDZU' : 'Lira’s receipt ≠ HIDZU extract')
          : (ukrainian ? 'Очікує квитанцію партії 041' : 'Waiting for Lot 041 receipt'),
      tone: activeRun.completion.medkitsReturned && !activeRun.completion.transitValidated ? 'cyan' : 'muted',
      disabled: !activeRun.completion.medkitsReturned || activeRun.completion.transitValidated,
      onSelect: () => setReconcileSetAside(false),
    };

    return { rest, research, terminal };
  }
};

export default Level0RuntimeShell;
