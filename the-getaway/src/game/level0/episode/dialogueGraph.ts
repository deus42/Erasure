import { currentStep } from './currentStep';
import { isHidzuRestrictedPoint } from './hidzuNetwork';
import { LATCH_SECONDS, terminalAccessSeconds, UNAIDED_WIPE_MINUTES } from './hidzuEpisode';
import { PARANOIA_CHANGE } from '../rpg/paranoia';
/** V4c: authored state-selected dialogue nodes. Rendering stays in Level0DialogueView.
 * Effects are the existing atomic operation commands; the graph does not duplicate
 * time, Paranoia, fact or mission mutation logic.
 */
import { dialogueLine, type Level0DialogueLineId } from '../../../content/levels/level0/dialogueCopy';
import {
  describeLevel0Ability,
  describeLevel0Fact,
  LEVEL0_PARANOIA_TIER_COPY,
  localizeLevel0Copy,
} from '../../../components/level0/level0RpgCopy';
import { LEVEL0_ABILITY_CATALOG, playableParanoiaState, resolveLevel0AbilityState } from '../rpg/gates';
import type { Level0AbilityId } from '../rpg/types';
import type { Level0RunState } from '../runtime/types';
import { LEVEL0_GROUNDING_ACTIONS } from '../city/grounding';
import { EVENING_COST, LEVEL0_EVENING_TIMETABLE, level0Available, level0ContactPassed } from './eveningTimetable';
import { operationDossier, operationFeed, operationNextAction } from './hidzuKnowledge';
import { canPhysicallyEscape, guardWatchesTerminal, knowsCameraTerminal, hasLitAbility, operationTier } from './hidzuOperation';

import type { HidzuOperation, OperationNode } from './hidzuOperation';
import type { Level0DialogueAnswer, Level0DialogueCheck, Level0DialogueCost, Level0DialogueView } from './dialogueView';

export interface Level0DialogueContext {
  run: Level0RunState;
  op: HidzuOperation;
  uk: boolean;
  lastAnswer?: string;
  say: (id: Level0DialogueLineId) => string;
  /** V5 owns Lira's ending variants, supplied by the adapter. */
  liraAfterLines: readonly string[];
}
type Context = Level0DialogueContext;
type ViewBody = Omit<Level0DialogueView, 'answers'>;
export interface Level0DialogueOption {
  id: string;
  answer: (context: Context) => Level0DialogueAnswer;
  effect: { kind: 'operation-choice'; choice: string };
  visible?: (context: Context) => boolean;
  once?: { used: (context: Context) => boolean };
}
export interface Level0DialogueNode {
  id: string;
  when?: (context: Context) => boolean;
  body: (context: Context) => ViewBody;
  options: readonly Level0DialogueOption[];
}
export interface Level0Dialogue {
  id: OperationNode;
  /** First matching variant wins; the final node is the declared fallback. */
  nodes: readonly Level0DialogueNode[];
}
export interface ResolvedLevel0Dialogue {
  dialogueId: OperationNode;
  nodeId: string;
  view: Level0DialogueView;
  options: readonly Level0DialogueOption[];
}

/** Portraits of the GET-206 cast used in conversations. */
export const LEVEL0_DIALOGUE_PORTRAITS: Readonly<Record<string, string>> = {
  lira: '/portraits/level0/contact_lira.png',
  naila: '/portraits/level0/contact_naila.png',
  brant: '/portraits/level0/contact_brant.png',
  gate: '/portraits/level0/security_hidzu_identity.png',
  interception: '/portraits/level0/security_hidzu_service.png',
  george: '/portraits/level0/george.png',
};

/** Painted device props shown on the left of an object conversation. */
export const LEVEL0_DIALOGUE_OBJECT_ART: Readonly<Record<string, string>> = {
  terminal: '/environment/august/props/terminal.png',
  locker: '/environment/august/props/locker.png',
  manifest: '/environment/august/props/locker.png',
};

const hhmm = (minute: number): string =>
  `${String(Math.floor(minute / 60) % 24).padStart(2, '0')}:${String(Math.floor(minute) % 60).padStart(2, '0')}`;

/** The reason a protected action is closed right now, or null when clear and unseen. */
export const watchedReason = (run: Level0RunState, uk: boolean): string | null =>
  run.surveillance.level === 'pursuit' ? dialogueLine('locked.pursuit', uk)
    : run.surveillance.level === 'suspicious' ? dialogueLine('locked.suspicion', uk)
      : run.surveillance.directlyObserved ? dialogueLine('locked.watched', uk)
        : null;

const abilityCheck = (run: Level0RunState, id: Level0AbilityId, uk: boolean): Level0DialogueCheck => {
  const label = describeLevel0Ability(id, uk);
  const lit = hasLitAbility(run, id);
  if (lit) return { label, lit, hint: `${label}: ${dialogueLine('hint.lit', uk)}` };
  if (!run.abilities.heldAbilityIds.includes(id)) return { label, lit, hint: `${label}: ${dialogueLine('hint.missing', uk)}` };
  const definition = LEVEL0_ABILITY_CATALOG[id];
  const tier = definition.tag === 'hardened' ? operationTier(run) : definition.tag.fragile;
  const state = resolveLevel0AbilityState(id, run.paranoia).status;
  return {
    label,
    lit,
    hint: `${label}: ${dialogueLine(state === 'locked' ? 'hint.locked' : 'hint.missing', uk)} · ${localizeLevel0Copy(LEVEL0_PARANOIA_TIER_COPY[tier], uk)}`,
  };
};

const factCheck = (run: Level0RunState, label: Level0DialogueLineId, factId: string, uk: boolean): Level0DialogueCheck => {
  const lit = Boolean(run.facts.known[factId]);
  return {
    label: dialogueLine(label, uk),
    lit,
    hint: `${describeLevel0Fact(factId, uk)}: ${dialogueLine(lit ? 'hint.fact.known' : 'hint.fact.missing', uk)}`,
  };
};

/** Fifteen minutes with a contact, extra Paranoia when someone watches (GDR-TIME-008). */
const contactCost = (run: Level0RunState): Level0DialogueCost =>
  run.surveillance.directlyObserved ? { minutes: EVENING_COST.contact, paranoia: PARANOIA_CHANGE.watchedContact } : { minutes: EVENING_COST.contact };

const firstLocked = (...reasons: Array<string | null | false | undefined>): string | undefined =>
  reasons.find((reason): reason is string => typeof reason === 'string' && reason.length > 0);

const person = (c: Context, id: string, name: Level0DialogueLineId): ViewBody => ({
  kind: 'person', speakerId: id, name: c.say(name), portrait: LEVEL0_DIALOGUE_PORTRAITS[id], lines: [],
});
const object = (c: Context, id: string, name: Level0DialogueLineId): ViewBody => ({
  kind: 'object', speakerId: id, name: c.say(name), portrait: LEVEL0_DIALOGUE_OBJECT_ART[id], lines: [],
});
const option = (
  id: string,
  answer: (c: Context) => Omit<Level0DialogueAnswer, 'id'>,
  rules: Pick<Level0DialogueOption, 'visible' | 'once'> = {},
): Level0DialogueOption => ({ id, answer: (c) => ({ id, ...answer(c) }), effect: { kind: 'operation-choice', choice: id }, ...rules });
const leave = (text: Level0DialogueLineId): Level0DialogueOption => option('leave', (c) => ({ text: c.say(text) }));
const watched = (c: Context): string | undefined => watchedReason(c.run, c.uk) ?? undefined;
/** Lira takes the box only once attention is gone; while it lingers she names the way out: cover. */
const handoffLocked = (c: Context): string | undefined =>
  c.run.surveillance.level !== 'clear' ? c.say('locked.handoff_cover') : watched(c);
const stakesKnown = (c: Context): boolean => Boolean(c.run.facts.known['fact.lira.stakes']);
const stakes = option('read_stakes', (c) => {
  const lit = hasLitAbility(c.run, 'ability.read_people');
  return {
    text: c.say(lit ? 'lira.answer.stakes.read' : 'lira.answer.stakes.ask'),
    check: abilityCheck(c.run, 'ability.read_people', c.uk),
    ...(lit ? {} : { cost: { minutes: 5 } }),
  };
}, { once: { used: stakesKnown } });
const accept = option('accept', (c) => ({
  text: c.say('lira.answer.accept'), cost: contactCost(c.run),
  locked: level0Available('contact.lira', c.run.worldClock.currentMinute) ? undefined : c.say('locked.late'),
  reply: {
    lines: [c.say('lira.accept.say.1'), c.say('lira.accept.say.2')],
    outcome: c.say('lira.accept.outcome'), continueText: c.say('lira.answer.onway'),
  },
}));
const liraLeave = option('leave', (c) => ({
  text: c.say('lira.answer.leave'), reply: { lines: [c.say('lira.leave.say')], continueText: c.say('locker.answer.leave') },
}));
const liraBase = (c: Context): ViewBody => person(c, 'lira', 'name.lira');

const contactDialogue = (id: 'naila' | 'brant'): Level0Dialogue => {
  const name = id === 'naila' ? 'name.naila' : 'name.brant';
  const thanks = leave(id === 'naila' ? 'naila.answer.thanks' : 'brant.answer.gotit');
  const consult = option('consult', (c) => ({
    text: c.say(`${id}.answer.consult`),
    check: abilityCheck(c.run, id === 'naila' ? 'ability.trace_discipline' : 'ability.negotiate', c.uk),
    cost: contactCost(c.run), locked: c.op.accepted ? undefined : c.say('locked.lirafirst'),
  }), { once: { used: (c) => c.run.contacts[id].consulted } });
  return { id, nodes: [
    { id: `${id}.closed`, when: (c) => !level0Available(`contact.${id}`, c.run.worldClock.currentMinute),
      body: (c) => ({ ...person(c, id, name), lines: [c.say(`${id}.closed.say`)] }),
      options: [leave(id === 'naila' ? 'naila.answer.leave' : 'brant.answer.leave')] },
    { id: `${id}.consulted`, when: (c) => c.run.contacts[id].consulted && c.lastAnswer === 'consult',
      body: (c) => ({ ...person(c, id, name), outcome: c.say(`${id}.consult.outcome`),
        lines: id === 'naila'
          ? [c.say('naila.consult.say.1'), c.say('naila.consult.say.2'), c.say('naila.consult.say.3')]
          : [c.say('brant.consult.say.1'), c.say('brant.consult.say.2'), c.say('brant.consult.say.3')] }),
      options: [consult, thanks] },
    { id: `${id}.return`, when: (c) => c.run.contacts[id].consulted,
      body: (c) => ({ ...person(c, id, name), lines: [c.say(`${id}.return.say`)] }), options: [consult, thanks] },
    { id: `${id}.first`, body: (c) => ({ ...person(c, id, name), gesture: c.say(`${id}.first.gesture`), lines: [c.say(`${id}.first.say`)] }),
      options: [consult, leave(id === 'naila' ? 'naila.answer.leave' : 'brant.answer.leave')] },
  ] };
};
const groundingDialogue = (id: 'coffee' | 'shrine'): Level0Dialogue => {
  const action = LEVEL0_GROUNDING_ACTIONS[id === 'coffee' ? 'grounding.transit-road-vending-coffee' : 'grounding.market-ring-shrine'];
  const used = (c: Context): boolean => c.run.recovery.usedGroundingActionIds.includes(action.actionId);
  return { id, nodes: [{ id: `${id}.visit`, body: (c) => ({ ...object(c, id, id === 'coffee' ? 'plate.coffee' : 'plate.shrine'),
    lines: [c.say(id === 'coffee' ? (used(c) ? 'coffee.used.say' : 'coffee.say') : 'shrine.say')] }),
    options: [option('ground', (c) => ({ text: c.say(id === 'coffee' ? 'coffee.answer.ground' : 'shrine.answer.ground'),
      cost: { minutes: 10 }, locked: firstLocked(c.run.worldClock.currentMinute + 10 >= 1440 && c.say('locked.late'), watched(c)),
    }), { visible: (c) => !used(c) }), leave('locker.answer.leave')],
  }] };
};

function georgeNextAction(c: Context): string {
  const episode = c.run.hidzuEpisode;
  if (!episode || episode.zone === 'warehouse' || c.run.surveillance.level !== 'clear' || c.op.medkits) {
    return operationNextAction(c.run, c.uk);
  }
  if (isHidzuRestrictedPoint(episode.position)) {
    return c.uk ? 'Дочекайтеся, поки патруль відвернеться. Біля засувки натисніть E і стійте на місці.'
      : 'Wait for the patrol to turn away. At the latch, press E and hold still.';
  }
  return currentStep(c.run, c.uk).hint;
}

export const LEVEL0_DIALOGUES: readonly Level0Dialogue[] = [
  { id: 'intro', nodes: [{ id: 'george.intro', body: (c) => ({ kind: 'george', speakerId: 'george', name: c.say('name.george'),
    portrait: LEVEL0_DIALOGUE_PORTRAITS.george,
    lines: [c.say('george.intro.title'), c.say('george.intro.say.1'), c.say('george.intro.say.2')], hint: c.say('george.intro.controls') }),
    options: [option('begin', (c) => ({ text: c.say('george.intro.answer.begin') }))],
  }] },
  { id: 'lira', nodes: [
    { id: 'lira.returned', when: (c) => c.run.completion.medkitsReturned,
      body: (c) => ({ ...liraBase(c), lines: [...c.liraAfterLines] }), options: [leave('lira.answer.onway')] },
    { id: 'lira.handoff', when: (c) => c.op.medkits,
      body: (c) => ({ ...liraBase(c), gesture: c.say('lira.handoff.gesture'), lines: [c.say('lira.handoff.say')] }),
      options: [option('handoff', (c) => ({ text: c.say('lira.answer.handoff'), locked: handoffLocked(c),
        reply: { lines: [...c.liraAfterLines], continueText: c.say('naila.answer.thanks') } })), leave('lira.answer.nothere')] },
    // A topic asked on a return visit gets its answer too; the old switch lost it.
    { id: 'lira.stakes', when: (c) => c.lastAnswer === 'read_stakes' && stakesKnown(c),
      body: (c) => ({ ...liraBase(c), outcome: c.say('lira.stakes.outcome'), lines: [c.say('lira.stakes.say')] }),
      options: [stakes, { ...accept, visible: (c) => !c.op.accepted },
        option('leave', (c) => c.op.accepted ? { text: c.say('lira.answer.onway') } : liraLeave.answer(c))] },
    { id: 'lira.return', when: (c) => c.op.accepted,
      body: (c) => ({ ...liraBase(c), gesture: c.say('lira.return.gesture'), lines: [c.say('lira.return.say')] }),
      options: [stakes, leave('lira.answer.onway')] },
    { id: 'lira.first', body: (c) => ({ ...liraBase(c), gesture: c.say('lira.first.gesture'), lines: [c.say('lira.first.say'), c.say('lira.request.say')] }),
      options: [stakes, accept, liraLeave] },
  ] },
  contactDialogue('naila'), contactDialogue('brant'),
  { id: 'gate', nodes: [
    { id: 'gate.early', when: (c) => c.run.worldClock.currentMinute < LEVEL0_EVENING_TIMETABLE['route.public_check'].from,
      body: (c) => ({ ...person(c, 'gate', 'name.gate'), gesture: c.say('gate.gesture'), lines: [c.say('gate.early.say')] }),
      options: [leave('gate.answer.moveon')] },
    { id: 'gate.closed', when: (c) => c.run.worldClock.currentMinute >= LEVEL0_EVENING_TIMETABLE['route.public_check'].until,
      body: (c) => ({ ...person(c, 'gate', 'name.gate'), gesture: c.say('gate.gesture'), lines: [c.say('gate.closed.say')] }),
      options: [leave('gate.answer.understood')] },
    { id: 'gate.open', body: (c) => ({ ...person(c, 'gate', 'name.gate'), gesture: c.say('gate.gesture'), lines: [c.say('gate.open.say')] }),
      options: [option('public_entry', (c) => {
        const slip = level0ContactPassed(c.run, 'brant');
        return { text: c.say('gate.answer.enter'), check: { ...factCheck(c.run, 'check.slip', 'fact.brant.delivery_protocol', c.uk), lit: slip },
          cost: { minutes: EVENING_COST.publicCheck }, locked: firstLocked(!slip && c.say('locked.noslip'), !c.op.departed && c.say('locked.departfirst'),
            c.run.surveillance.level === 'pursuit' && c.say('locked.pursuit'), c.run.surveillance.level === 'suspicious' && c.say('locked.suspicion')),
          reply: { lines: [], outcome: c.say('gate.enter.outcome'), continueText: c.say('gate.answer.moveon') } };
      }, { visible: (c) => !c.op.publicAuthorized }), leave('gate.answer.wrong')] },
  ] },
  { id: 'interception', nodes: [{ id: 'interception.challenge', body: (c) => ({ ...person(c, 'interception', 'name.interception'),
    gesture: c.say('interception.gesture'), lines: [c.say(c.op.medkits ? 'interception.say.case' : 'interception.say.plain')] }),
    options: [
      option('talk', (c) => ({ text: c.say('interception.answer.talk'), check: abilityCheck(c.run, 'ability.steady_voice', c.uk), cost: { minutes: 5 },
        locked: firstLocked(playableParanoiaState(c.run.paranoia) !== 'calm' && (c.uk ? 'Для цієї відповіді потрібен спокій' : 'You must be calm to bluff'),
          c.op.events.some((e) => e.id === 'interception.social') && c.say('locked.once'), !hasLitAbility(c.run, 'ability.steady_voice') && c.say('locked.ability')),
        reply: { lines: [c.say('interception.talk.say')], continueText: c.say('gate.answer.moveon') } })),
      option('evade', (c) => ({ text: c.say('interception.answer.evade'), check: abilityCheck(c.run, 'ability.slip_away', c.uk), cost: { minutes: 5 } }),
        { visible: (c) => hasLitAbility(c.run, 'ability.slip_away') }),
      option('escape', (c) => ({ text: c.say('interception.answer.escape'), cost: canPhysicallyEscape(c.run) ? { minutes: 10, paranoia: PARANOIA_CHANGE.interception } : { capture: true } }),
        { visible: (c) => !hasLitAbility(c.run, 'ability.slip_away') }),
    ],
  }] },
  { id: 'cache', nodes: [
    { id: 'locker.empty', when: (c) => c.op.medkits,
      body: (c) => ({ ...object(c, 'locker', 'plate.locker'), lines: [c.say('locker.empty.say')] }), options: [leave('locker.answer.leave')] },
    { id: 'locker.closed', body: (c) => ({ ...object(c, 'locker', 'plate.locker'), lines: [c.say('locker.say')] }),
      options: [option('extract', (c) => ({ text: c.say('locker.answer.extract'), cost: { seconds: LATCH_SECONDS[playableParanoiaState(c.run.paranoia)] }, locked: firstLocked(!c.op.departed && c.say('locked.departfirst'), watched(c)) })),
        option('manifest', (c) => ({ text: c.say('locker.answer.manifest'), locked: c.op.departed ? undefined : c.say('locked.departfirst') })), leave('locker.answer.leave')] },
  ] },
  { id: 'manifest', nodes: [{ id: 'manifest.inspect', body: (c) => ({ ...object(c, 'manifest', 'plate.manifest'),
    lines: [c.say(c.op.evidence === 'manifest_recognized' || c.op.evidence === 'manifest_copied' ? 'manifest.read.say' : 'manifest.unread.say')] }),
    options: [option('recognize', (c) => {
      const warned = Boolean(c.run.facts.known['fact.naila.cold_iron_pattern']);
      const spotting = hasLitAbility(c.run, 'ability.spot_patterns');
      return { text: c.say('manifest.answer.recognize'), check: spotting && !warned ? abilityCheck(c.run, 'ability.spot_patterns', c.uk) : factCheck(c.run, 'check.warning', 'fact.naila.cold_iron_pattern', c.uk),
        locked: firstLocked(!warned && !spotting && c.say('locked.warning'), watched(c)) };
    }, { visible: (c) => c.op.evidence !== 'manifest_recognized' && c.op.evidence !== 'manifest_copied' }),
    option('study', (c) => ({ text: c.say('manifest.answer.study'), cost: { minutes: 5 }, locked: watched(c) }), { visible: (c) => c.op.evidence === 'unknown' }),
    option('copy', (c) => ({ text: c.say('manifest.answer.copy'), cost: { minutes: 5 }, locked: firstLocked(c.op.evidence !== 'manifest_recognized' && c.say('locked.readfirst'), watched(c)) }),
      { visible: (c) => c.op.evidence !== 'manifest_copied' }), leave('manifest.answer.leave')],
  }] },
  { id: 'camera', nodes: [{ id: 'camera.terminal', body: (c) => ({ ...object(c, 'terminal', 'plate.camera'),
    lines: [level0Available('terminal.camera_loop', c.run.worldClock.currentMinute) ? c.say('camera.say')
      : (c.uk ? 'Термінал доступний з 21:00.' : 'Terminal opens at 21:00.')] }),
    options: [option('loop', (c) => {
      const withClue = knowsCameraTerminal(c.run);
      return {
        text: c.say('camera.answer.loop'),
        cost: { seconds: terminalAccessSeconds('loop', withClue), ...(withClue ? {} : { paranoia: PARANOIA_CHANGE.unaidedLoop }) },
        locked: firstLocked(!level0Available('terminal.camera_loop', c.run.worldClock.currentMinute) &&
          (c.uk ? 'Доступ з 21:00' : 'Available from 21:00'), c.op.cameraHistory !== 'unused' && c.say('locked.once'),
          !c.op.departed && c.say('locked.departfirst'), watched(c)),
      };
    }), option('wipe', (c) => {
      const withClue = knowsCameraTerminal(c.run);
      return {
        text: c.say('camera.answer.wipe'),
        cost: { seconds: terminalAccessSeconds('wipe', withClue), ...(withClue ? {} : { paranoia: PARANOIA_CHANGE.unaidedWipe, minutes: UNAIDED_WIPE_MINUTES }) },
        locked: firstLocked(!level0Available('terminal.camera_loop', c.run.worldClock.currentMinute) && (c.uk ? 'Доступ з 21:00' : 'Available from 21:00'),
          c.run.surveillance.level === 'pursuit' && c.say('locked.pursuit'), c.run.surveillance.level === 'suspicious' && c.say('locked.suspicion'),
          guardWatchesTerminal(c.run.hidzuEpisode!) && c.say('locked.watched')),
      };
    }, { visible: (c) => c.op.borrowedNameState === 'traced_to_ban' }), leave('camera.answer.leave')],
  }] },
  groundingDialogue('coffee'), groundingDialogue('shrine'),
  { id: 'blend', nodes: [{ id: 'blend.queue', body: (c) => ({ ...object(c, 'blend', 'plate.blend'), lines: [c.say('blend.say')] }),
    options: [option('blend', (c) => ({ text: c.say('blend.answer.blend'), check: abilityCheck(c.run, 'ability.blend_in', c.uk),
      locked: firstLocked(c.run.worldClock.curfewActive && c.say('locked.queueclosed'), c.run.surveillance.directlyObserved && c.say('locked.watched'), !hasLitAbility(c.run, 'ability.blend_in') && c.say('locked.ability')) })), leave('locker.answer.leave')],
  }] },
  { id: 'departure', nodes: [{ id: 'departure.summary', body: (c) => {
    const contact = (id: 'naila' | 'brant', name: Level0DialogueLineId): string => `${c.say(name)}: ${c.say(c.run.contacts[id].consulted ? 'departure.consulted' : 'departure.skipped')}`;
    return { ...object(c, 'departure', 'plate.departure'), lines: [c.say('departure.say'),
      `${hhmm(c.run.worldClock.currentMinute)} · ${localizeLevel0Copy(LEVEL0_PARANOIA_TIER_COPY[operationTier(c.run)], c.uk)}`,
      `${c.say('departure.contacts')}: ${contact('naila', 'name.naila')}; ${contact('brant', 'name.brant')}`,
      `${c.say('departure.abilities')}: ${c.run.abilities.heldAbilityIds.map((id) => describeLevel0Ability(id, c.uk)).join(', ')}`] };
  }, options: [option('confirm_departure', (c) => ({ text: c.say('departure.answer.go') })), leave('departure.answer.notyet')] }] },
  { id: 'dossier', nodes: [{ id: 'dossier.facts', body: (c) => ({ ...object(c, 'dossier', 'plate.dossier'), lines: operationDossier(c.run, c.uk) }),
    options: [option('social', (c) => ({ text: c.say('dossier.answer.feed') })), leave('dossier.answer.close')],
  }] },
  { id: 'social', nodes: [{ id: 'social.feed', body: (c) => ({ ...object(c, 'feed', 'plate.feed'), lines: operationFeed(c.run, c.uk) }),
    options: [option('dossier', (c) => ({ text: c.say('feed.answer.back') }))],
  }] },
  { id: 'george', nodes: [{ id: 'george.ask', body: (c) => ({ kind: 'george', speakerId: 'george', name: c.say('name.george'),
    portrait: LEVEL0_DIALOGUE_PORTRAITS.george,
    lines: [c.say('george.ask.open'), currentStep(c.run, c.uk).title, georgeNextAction(c), c.say('george.ask.close')].filter(Boolean) }),
    options: [option('dossier', (c) => ({ text: c.say('george.ask.answer.dossier') })), leave('george.ask.answer.thanks')],
  }] },
];

/** Selection and rendering are pure. Facts/history remain the source of once state. */
export function resolveLevel0Dialogue(context: Context): ResolvedLevel0Dialogue | null {
  const { run, op } = context;
  if (!op.node || run.mission === 'L0_FAILED') return null;
  const dialogue = LEVEL0_DIALOGUES.find((item) => item.id === op.node);
  if (!dialogue) return null;
  const node = dialogue.nodes.find((item) => !item.when || item.when(context));
  if (!node) return null;
  const options = node.options.filter((item) => !item.visible || item.visible(context));
  const answers = options.map((item) => {
    const answer = item.answer(context);
    if (!item.once?.used(context)) return answer;
    // A completed topic remains visible with its asked status. No
    // price or deferred reply can accidentally imply that it can be purchased again.
    const completed = { ...answer, locked: context.say('locked.asked') };
    delete completed.cost;
    delete completed.reply;
    return completed;
  });
  return { dialogueId: dialogue.id, nodeId: node.id, options, view: { ...node.body(context), answers } };
}

export function level0DialogueContext(run: Level0RunState, uk: boolean, liraAfterLines: readonly string[], lastAnswer?: string): Context | null {
  const op = run.hidzuEpisode?.operation;
  return op?.node ? { run, op, uk, lastAnswer, liraAfterLines, say: (id) => dialogueLine(id, uk) } : null;
}
