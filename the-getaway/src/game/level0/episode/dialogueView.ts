/*
 * Block 1, V4a (GDR-DLG-005): what the dialogue window shows. The window draws
 * this view and nothing else; the operation (and later the V4c graph) builds it.
 * V4b (GDR-DLG-004): every line comes from dialogueCopy.ts; rule numbers live
 * on chips and costs, never in speech.
 */
import { dialogueLine, type Level0DialogueLineId } from '../../../content/levels/level0/dialogueCopy';
import {
  describeLevel0Ability,
  describeLevel0Fact,
  LEVEL0_PARANOIA_TIER_COPY,
  localizeLevel0Copy,
} from '../../../components/level0/level0RpgCopy';
import { LEVEL0_ABILITY_CATALOG, resolveLevel0AbilityState } from '../rpg/gates';
import type { Level0AbilityId } from '../rpg/types';
import type { Level0RunState } from '../runtime/types';
import { LEVEL0_GROUNDING_ACTIONS } from '../city/grounding';
import { LEVEL0_EVENING_TIMETABLE, level0Available, level0ContactPassed } from './eveningTimetable';
import { operationDossier, operationFeed, operationNextAction } from './hidzuKnowledge';
import { canPhysicallyEscape, hasLitAbility, operationBeat, operationTier } from './hidzuOperation';
import { getOperationDialogue } from './hidzuOperationDialogue';
import { level0DebriefVariant } from './endings';

export type Level0DialogueKind = 'person' | 'object' | 'george';

export interface Level0DialogueCheck {
  /** Ability or fact name, shown on the chip. */
  label: string;
  lit: boolean;
  /** Why it is lit or not; shown on hover only. */
  hint?: string;
}

export interface Level0DialogueCost {
  minutes?: number;
  /** Live seconds, for the latch and the camera loop. */
  seconds?: number;
  paranoia?: number;
  /** The answer ends the night in capture. */
  capture?: boolean;
}

/**
 * The other person's answer, shown before the choice is sent when the choice
 * closes the conversation (the briefing, the handoff, the gate): the player
 * reads it, then the continue answer sends the original choice.
 */
export interface Level0DialogueReply {
  lines: string[];
  outcome?: string;
  continueText: string;
}

export interface Level0DialogueAnswer {
  /** The id sent as the operation choice. */
  id: string;
  /** The player's words or action, with no checks or costs in it. */
  text: string;
  check?: Level0DialogueCheck;
  cost?: Level0DialogueCost;
  /** The answer stays visible but cannot be taken; the reason in one line. */
  locked?: string;
  reply?: Level0DialogueReply;
}

export interface Level0DialogueView {
  kind: Level0DialogueKind;
  speakerId: string;
  /** Person or George's name; an object's plate. */
  name: string;
  portrait?: string;
  gesture?: string;
  /** The spoken line first, then at most a few shorter paragraphs. */
  lines: string[];
  /** One narrator line about the previous choice. */
  outcome?: string;
  /** A muted line under the text, such as the controls in George's intro. */
  hint?: string;
  answers: Level0DialogueAnswer[];
}

/** Portraits of the GET-206 cast used in conversations. */
export const LEVEL0_DIALOGUE_PORTRAITS: Readonly<Record<string, string>> = {
  lira: '/portraits/level0/contact_lira.png',
  naila: '/portraits/level0/contact_naila.png',
  brant: '/portraits/level0/contact_brant.png',
  gate: '/portraits/level0/security_hidzu_identity.png',
  interception: '/portraits/level0/security_hidzu_service.png',
};

const hhmm = (minute: number): string =>
  `${String(Math.floor(minute / 60) % 24).padStart(2, '0')}:${String(Math.floor(minute) % 60).padStart(2, '0')}`;

/** The reason a protected action is closed right now, or null when clear and unseen. */
const watchedReason = (run: Level0RunState, uk: boolean): string | null =>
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
    hint: `${label}: ${dialogueLine(state === 'locked' ? 'hint.locked' : 'hint.missing', uk)} · ${localizeLevel0Copy(LEVEL0_PARANOIA_TIER_COPY[tier as keyof typeof LEVEL0_PARANOIA_TIER_COPY], uk)}`,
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

/** Fifteen minutes with a contact, five more Paranoia when someone watches (GDR-TIME-008). */
const contactCost = (run: Level0RunState): Level0DialogueCost =>
  run.surveillance.directlyObserved ? { minutes: 15, paranoia: 5 } : { minutes: 15 };

const firstLocked = (...reasons: Array<string | null | false | undefined>): string | undefined =>
  reasons.find((reason): reason is string => typeof reason === 'string' && reason.length > 0);

/**
 * Build the window for the open operation node. `lastAnswer` is the answer the
 * player just chose in this conversation; it selects the reply and its outcome.
 */
export function buildLevel0DialogueView(run: Level0RunState, uk: boolean, lastAnswer?: string): Level0DialogueView | null {
  const ep = run.hidzuEpisode;
  const op = ep?.operation;
  if (!ep || !op?.node || run.mission === 'L0_FAILED') return null;
  const say = (id: Level0DialogueLineId): string => dialogueLine(id, uk);
  const minute = run.worldClock.currentMinute;
  const watched = watchedReason(run, uk);
  const person = (speakerId: string, nameId: Level0DialogueLineId): Pick<Level0DialogueView, 'kind' | 'speakerId' | 'name' | 'portrait'> => ({
    kind: 'person', speakerId, name: say(nameId), portrait: LEVEL0_DIALOGUE_PORTRAITS[speakerId],
  });
  const object = (speakerId: string, plateId: Level0DialogueLineId): Pick<Level0DialogueView, 'kind' | 'speakerId' | 'name'> => ({
    kind: 'object', speakerId, name: say(plateId),
  });
  const leave = (textId: Level0DialogueLineId): Level0DialogueAnswer => ({ id: 'leave', text: say(textId) });

  switch (op.node) {
    case 'intro':
      return {
        kind: 'george', speakerId: 'george', name: say('name.george'),
        lines: [say('george.intro.title'), say('george.intro.say.1'), say('george.intro.say.2')],
        hint: say('george.intro.controls'),
        answers: [{ id: 'begin', text: say('george.intro.answer.begin') }],
      };

    case 'lira': {
      const base = person('lira', 'name.lira');
      const stakesKnown = Boolean(run.facts.known['fact.lira.stakes']);
      const readLit = hasLitAbility(run, 'ability.read_people');
      const stakes: Level0DialogueAnswer[] = stakesKnown ? [] : [{
        id: 'read_stakes',
        text: say(readLit ? 'lira.answer.stakes.read' : 'lira.answer.stakes.ask'),
        check: abilityCheck(run, 'ability.read_people', uk),
        ...(readLit ? {} : { cost: { minutes: 5 } }),
      }];
      const afterLines = [say('lira.after.say'), say(`lira.debrief.${level0DebriefVariant(run)}`)];
      if (run.completion.medkitsReturned) {
        return { ...base, lines: afterLines, answers: [leave('lira.answer.onway')] };
      }
      if (op.medkits) {
        return {
          ...base,
          gesture: say('lira.handoff.gesture'),
          lines: [say('lira.handoff.say')],
          answers: [
            {
              id: 'handoff',
              text: say('lira.answer.handoff'),
              locked: watched ?? undefined,
              reply: { lines: afterLines, continueText: say('naila.answer.thanks') },
            },
            leave('lira.answer.nothere'),
          ],
        };
      }
      if (op.accepted) {
        return { ...base, gesture: say('lira.return.gesture'), lines: [say('lira.return.say')], answers: [...stakes, leave('lira.answer.onway')] };
      }
      const justAsked = lastAnswer === 'read_stakes' && stakesKnown;
      return {
        ...base,
        ...(justAsked ? { outcome: say('lira.stakes.outcome') } : { gesture: say('lira.first.gesture') }),
        lines: [say(justAsked ? 'lira.stakes.say' : 'lira.first.say')],
        answers: [
          ...stakes,
          {
            id: 'accept',
            text: say('lira.answer.accept'),
            cost: contactCost(run),
            locked: level0Available('contact.lira', minute) ? undefined : say('locked.late'),
            reply: {
              lines: [say('lira.accept.say.1'), say('lira.accept.say.2'), say('lira.accept.say.3')],
              outcome: say('lira.accept.outcome'),
              continueText: say('lira.answer.onway'),
            },
          },
          { ...leave('lira.answer.leave'), reply: { lines: [say('lira.leave.say')], continueText: say('locker.answer.leave') } },
        ],
      };
    }

    case 'naila':
    case 'brant': {
      const naila = op.node === 'naila';
      const base = person(op.node, naila ? 'name.naila' : 'name.brant');
      const key = naila ? 'naila' : 'brant';
      if (!level0Available(naila ? 'contact.naila' : 'contact.brant', minute)) {
        return { ...base, lines: [say(`${key}.closed.say`)], answers: [leave(naila ? 'naila.answer.leave' : 'brant.answer.leave')] };
      }
      const thanks = leave(naila ? 'naila.answer.thanks' : 'brant.answer.gotit');
      if (run.contacts[key].consulted) {
        return lastAnswer === 'consult'
          ? { ...base, outcome: say(`${key}.consult.outcome`), lines: [say(`${key}.consult.say.1`), say(`${key}.consult.say.2`), say(`${key}.consult.say.3`)], answers: [thanks] }
          : { ...base, lines: [say(`${key}.return.say`)], answers: [thanks] };
      }
      return {
        ...base,
        gesture: say(`${key}.first.gesture`),
        lines: [say(`${key}.first.say`)],
        answers: [
          {
            id: 'consult',
            text: say(`${key}.answer.consult`),
            check: abilityCheck(run, naila ? 'ability.trace_discipline' : 'ability.negotiate', uk),
            cost: contactCost(run),
            locked: op.accepted ? undefined : say('locked.lirafirst'),
          },
          leave(naila ? 'naila.answer.leave' : 'brant.answer.leave'),
        ],
      };
    }

    case 'gate': {
      const base = { ...person('gate', 'name.gate'), gesture: say('gate.gesture') };
      const hours = LEVEL0_EVENING_TIMETABLE['route.public_check'];
      if (minute < hours.from) return { ...base, lines: [say('gate.early.say')], answers: [leave('gate.answer.moveon')] };
      if (minute >= hours.until) return { ...base, lines: [say('gate.closed.say')], answers: [leave('gate.answer.understood')] };
      const slip = level0ContactPassed(run, 'brant');
      const enter: Level0DialogueAnswer[] = op.publicAuthorized ? [] : [{
        id: 'public_entry',
        text: say('gate.answer.enter'),
        check: { ...factCheck(run, 'check.slip', 'fact.brant.delivery_protocol', uk), lit: slip },
        cost: { minutes: 10 },
        locked: firstLocked(
          !slip && say('locked.noslip'),
          !op.departed && say('locked.departfirst'),
          run.surveillance.level === 'pursuit' && say('locked.pursuit'),
          run.surveillance.level === 'suspicious' && say('locked.suspicion'),
        ),
        reply: { lines: [], outcome: say('gate.enter.outcome'), continueText: say('gate.answer.moveon') },
      }];
      return { ...base, lines: [say('gate.open.say')], answers: [...enter, leave('gate.answer.wrong')] };
    }

    case 'interception': {
      const steady = hasLitAbility(run, 'ability.steady_voice');
      const slip = hasLitAbility(run, 'ability.slip_away');
      const talked = op.events.some((event) => event.id === 'interception.social');
      return {
        ...person('interception', 'name.interception'),
        gesture: say('interception.gesture'),
        lines: [say(op.medkits ? 'interception.say.case' : 'interception.say.plain')],
        answers: [
          {
            id: 'talk',
            text: say('interception.answer.talk'),
            check: abilityCheck(run, 'ability.steady_voice', uk),
            cost: { minutes: 5 },
            locked: firstLocked(talked && say('locked.once'), !steady && say('locked.ability')),
            reply: { lines: [say('interception.talk.say')], continueText: say('gate.answer.moveon') },
          },
          slip
            ? { id: 'evade', text: say('interception.answer.evade'), check: abilityCheck(run, 'ability.slip_away', uk), cost: { minutes: 5 } }
            : canPhysicallyEscape(run)
              ? { id: 'escape', text: say('interception.answer.escape'), cost: { minutes: 10, paranoia: 20 } }
              : { id: 'escape', text: say('interception.answer.escape'), cost: { capture: true } },
        ],
      };
    }

    case 'cache': {
      const base = object('locker', 'plate.locker');
      if (op.medkits) return { ...base, lines: [say('locker.empty.say')], answers: [leave('locker.answer.leave')] };
      return {
        ...base,
        lines: [say('locker.say')],
        answers: [
          { id: 'extract', text: say('locker.answer.extract'), cost: { seconds: 6 }, locked: firstLocked(!op.departed && say('locked.departfirst'), watched) },
          { id: 'manifest', text: say('locker.answer.manifest'), locked: op.departed ? undefined : say('locked.departfirst') },
          leave('locker.answer.leave'),
        ],
      };
    }

    case 'manifest': {
      const recognized = op.evidence === 'manifest_recognized' || op.evidence === 'manifest_copied';
      const warned = Boolean(run.facts.known['fact.naila.cold_iron_pattern']);
      const spotting = hasLitAbility(run, 'ability.spot_patterns');
      const answers: Level0DialogueAnswer[] = [];
      if (!recognized) {
        answers.push({
          id: 'recognize',
          text: say('manifest.answer.recognize'),
          check: spotting && !warned ? abilityCheck(run, 'ability.spot_patterns', uk) : factCheck(run, 'check.warning', 'fact.naila.cold_iron_pattern', uk),
          locked: firstLocked(!warned && !spotting && say('locked.warning'), watched),
        });
        if (op.evidence === 'unknown') answers.push({ id: 'study', text: say('manifest.answer.study'), cost: { minutes: 5 }, locked: watched ?? undefined });
      }
      if (op.evidence !== 'manifest_copied') {
        answers.push({
          id: 'copy',
          text: say('manifest.answer.copy'),
          cost: { minutes: 5 },
          locked: firstLocked(!recognized && say('locked.readfirst'), watched),
        });
      }
      answers.push(leave('manifest.answer.leave'));
      return { ...object('manifest', 'plate.manifest'), lines: [say(recognized ? 'manifest.read.say' : 'manifest.unread.say')], answers };
    }

    case 'camera': {
      const open = level0Available('terminal.camera_loop', minute);
      return {
        ...object('terminal', 'plate.camera'),
        lines: [say(open ? 'camera.say' : 'camera.early.say')],
        answers: [
          {
            id: 'loop',
            text: say('camera.answer.loop'),
            check: abilityCheck(run, 'ability.terminal_craft', uk),
            cost: { seconds: 3 },
            locked: firstLocked(
              !open && say('locked.after22'),
              !level0ContactPassed(run, 'naila') && say('locked.nomap'),
              op.cameraHistory !== 'unused' && say('locked.once'),
              !hasLitAbility(run, 'ability.terminal_craft') && (run.abilities.heldAbilityIds.includes('ability.terminal_craft') ? say('locked.ability') : say('locked.studymap')),
              !op.departed && say('locked.departfirst'),
              watched,
            ),
          },
          leave('camera.answer.leave'),
        ],
      };
    }

    case 'coffee':
    case 'shrine': {
      const coffee = op.node === 'coffee';
      const action = LEVEL0_GROUNDING_ACTIONS[coffee ? 'grounding.transit-road-vending-coffee' : 'grounding.market-ring-shrine'];
      const used = run.recovery.usedGroundingActionIds.includes(action.actionId);
      const late = minute + 10 >= 1440;
      return {
        ...object(op.node, coffee ? 'plate.coffee' : 'plate.shrine'),
        lines: [say(coffee ? (used ? 'coffee.used.say' : 'coffee.say') : 'shrine.say')],
        answers: [
          ...(used ? [] : [{
            id: 'ground',
            text: say(coffee ? 'coffee.answer.ground' : 'shrine.answer.ground'),
            cost: { minutes: 10 },
            locked: firstLocked(late && say('locked.late'), watched),
          }]),
          leave('locker.answer.leave'),
        ],
      };
    }

    case 'blend':
      return {
        ...object('blend', 'plate.blend'),
        lines: [say('blend.say')],
        answers: [
          {
            id: 'blend',
            text: say('blend.answer.blend'),
            check: abilityCheck(run, 'ability.blend_in', uk),
            locked: firstLocked(
              run.worldClock.curfewActive && say('locked.queueclosed'),
              run.surveillance.directlyObserved && say('locked.watched'),
              !hasLitAbility(run, 'ability.blend_in') && say('locked.ability'),
            ),
          },
          leave('locker.answer.leave'),
        ],
      };

    case 'departure': {
      const contact = (id: 'naila' | 'brant', name: Level0DialogueLineId): string =>
        `${say(name)}: ${say(run.contacts[id].consulted ? 'departure.consulted' : 'departure.skipped')}`;
      return {
        ...object('departure', 'plate.departure'),
        lines: [
          say('departure.say'),
          `${hhmm(minute)} · ${localizeLevel0Copy(LEVEL0_PARANOIA_TIER_COPY[operationTier(run) as keyof typeof LEVEL0_PARANOIA_TIER_COPY], uk)}`,
          `${say('departure.contacts')}: ${contact('naila', 'name.naila')}; ${contact('brant', 'name.brant')}`,
          `${say('departure.abilities')}: ${run.abilities.heldAbilityIds.map((id) => describeLevel0Ability(id, uk)).join(', ')}`,
        ],
        answers: [{ id: 'confirm_departure', text: say('departure.answer.go') }, leave('departure.answer.notyet')],
      };
    }

    case 'dossier':
      return {
        ...object('dossier', 'plate.dossier'),
        lines: operationDossier(run, uk),
        answers: [{ id: 'social', text: say('dossier.answer.feed') }, leave('dossier.answer.close')],
      };

    case 'social':
      return {
        ...object('feed', 'plate.feed'),
        lines: operationFeed(run, uk),
        answers: [{ id: 'dossier', text: say('feed.answer.back') }],
      };

    case 'george':
      return {
        kind: 'george', speakerId: 'george', name: say('name.george'),
        lines: [say('george.ask.open'), operationBeat(run, uk), operationNextAction(run, uk), say('george.ask.close')].filter(Boolean),
        answers: [{ id: 'dossier', text: say('george.ask.answer.dossier') }, leave('george.ask.answer.thanks')],
      };

    default: {
      // Debrief and the safehouse belong to V5 and V2b; show their data as a plain panel.
      const legacy = getOperationDialogue(run, uk);
      if (!legacy) return null;
      return {
        kind: 'object',
        speakerId: op.node,
        name: legacy.title,
        lines: legacy.lines,
        answers: legacy.choices.map((choice) => ({ id: choice.id, text: choice.label, ...(choice.disabled ? { locked: watched ?? say('locked.late') } : {}) })),
      };
    }
  }
}
