import { applyClockResult, createInitialLevel0RunState } from '../../runtime/safehouse';
import { jumpWorldClockMinutes } from '../../runtime/worldClock';
import type { Level0RunState } from '../../runtime/types';
import { chooseOperation, createHidzuOperation, setOperationNode, syncOperation, type OperationNode } from '../hidzuOperation';
import { buildLevel0DialogueView } from '../dialogueView';

const start = (): Level0RunState =>
  chooseOperation(syncOperation(createInitialLevel0RunState('dialogue-view', 'cover.neighbor'), createHidzuOperation()), 'begin');
const open = (run: Level0RunState, node: OperationNode): Level0RunState => setOperationNode(run, node);
const accepted = (): Level0RunState => setOperationNode(chooseOperation(open(start(), 'lira'), 'accept'), null);
const at = (run: Level0RunState, minute: number): Level0RunState =>
  applyClockResult(run, jumpWorldClockMinutes(run.worldClock, minute - run.worldClock.currentMinute, run.completion));
const view = (run: Level0RunState, uk = false, last?: string) => buildLevel0DialogueView(run, uk, last)!;
const ids = (run: Level0RunState) => view(run).answers.map((answer) => answer.id);
// Speech carries no rule numbers or check names (GDR-DLG-004).
const RULES = /paranoia|параної|minute|хвилин|second|секунд|read people|clear and unobserved|safety/i;

describe('buildLevel0DialogueView (V4a/V4b)', () => {
  it('opens on George’s intro with the controls as a muted hint', () => {
    const intro = view(syncOperation(createInitialLevel0RunState('intro', 'cover.neighbor'), createHidzuOperation()));
    expect(intro.kind).toBe('george');
    expect(intro.portrait).toBeUndefined();
    expect(intro.lines[0]).toBe('Tokyo. One evening left.');
    expect(intro.hint).toContain('WASD');
    expect(intro.answers).toEqual([{ id: 'begin', text: 'Step outside.' }]);
  });

  it('gives Lira a portrait, a gesture, a check chip and replies before the briefing closes the talk', () => {
    const run = open(start(), 'lira');
    const lira = view(run);
    expect(lira).toMatchObject({ kind: 'person', name: 'Lira', portrait: '/portraits/level0/contact_lira.png' });
    expect(lira.gesture).toContain('paper crane');
    expect(lira.lines).toEqual(['“They took the clinic’s medicine and gave us a receipt. HIDZU calls that compliance.”']);
    expect(lira.answers.map((answer) => answer.id)).toEqual(['read_stakes', 'accept', 'leave']);
    expect(lira.answers[0]).toMatchObject({ text: '“Why can’t the clinic just appeal?”', check: { label: 'Read People', lit: true } });
    expect(lira.answers[0].cost).toBeUndefined();
    expect(lira.answers[1].cost).toEqual({ minutes: 15 });
    expect(lira.answers[1].reply?.lines).toHaveLength(3);
    expect(lira.answers[1].reply?.continueText).toBe('“On my way.”');
    for (const text of [...lira.lines, ...lira.answers.map((answer) => answer.text), ...(lira.answers[1].reply?.lines ?? [])]) {
      expect(text).not.toMatch(RULES);
    }
  });

  it('prices the stakes question when Read People is dim and shows her answer once with its outcome', () => {
    const run = open(start(), 'lira');
    run.paranoia = 70;
    const dim = view(run).answers[0];
    expect(dim).toMatchObject({ text: '“Tell me what happened.”', cost: { minutes: 5 }, check: { label: 'Read People', lit: false } });
    const asked = chooseOperation(open(start(), 'lira'), 'read_stakes');
    const after = view(asked, false, 'read_stakes');
    expect(after.lines[0]).toContain('recognized clinic');
    expect(after.outcome).toBe('She isn’t asking for herself. She is asking for her patients.');
    expect(after.answers.map((answer) => answer.id)).toEqual(['accept', 'leave']);
    expect(view(asked).outcome).toBeUndefined();
  });

  it('adds Paranoia to a watched contact and locks contacts until Lira is met', () => {
    const watched = open(start(), 'naila');
    watched.surveillance.directlyObserved = true;
    const naila = view(watched).answers[0];
    expect(naila).toMatchObject({ id: 'consult', cost: { minutes: 15, paranoia: 5 }, locked: 'Talk to Lira first', check: { label: 'Trace Discipline' } });
    const ban = view(open(accepted(), 'brant'));
    expect(ban.name).toBe('Ban');
    expect(ban.answers[0]).toMatchObject({ id: 'consult', text: '“How does a delivery get in?”', check: { label: 'Negotiate', lit: true } });
    expect(ban.answers[0].locked).toBeUndefined();
    const consulted = chooseOperation(open(accepted(), 'brant'), 'consult');
    expect(view(consulted, false, 'consult').lines).toHaveLength(3);
    expect(view(consulted, false, 'consult').outcome).toContain('slip');
    expect(view(consulted).lines).toEqual(['“Slip’s good until ten. After that it’s just paper.”']);
  });

  it('closes Ban and Naila on the evening timetable', () => {
    expect(view(open(at(accepted(), 1290), 'brant')).lines).toEqual(['“Last load’s out. So am I.”']);
    expect(view(open(at(accepted(), 1320), 'naila')).lines).toEqual(['“Curfew. I’m a person they count now. Go.”']);
    expect(ids(open(at(accepted(), 1320), 'naila'))).toEqual(['leave']);
  });

  it('runs the gate by the clock: early, the slip window with a locked answer, then a wall', () => {
    expect(view(open(accepted(), 'gate')).lines).toEqual(['“Pedestrian lane. Don’t stop. Stopping looks like thinking. Deliveries from nine.”']);
    const window = view(open(at(accepted(), 1270), 'gate'));
    expect(window.lines).toEqual(['“Slip.”']);
    expect(window.answers[0]).toMatchObject({ id: 'public_entry', locked: 'No delivery slip', cost: { minutes: 10 }, check: { label: 'Ban’s slip', lit: false } });
    expect(window.answers[0].reply?.outcome).toContain('barrier lifts');
    expect(view(open(at(accepted(), 1330), 'gate')).lines[0]).toContain('I’m a wall');
  });

  it('names the reason a protected action is closed instead of speaking it', () => {
    const run = open(accepted(), 'cache');
    run.hidzuEpisode!.operation!.departed = true;
    run.surveillance.directlyObserved = true;
    const locker = view(run);
    expect(locker).toMatchObject({ kind: 'object', name: 'HIDZU · Service locker' });
    expect(locker.portrait).toBeUndefined();
    expect(locker.answers[0]).toMatchObject({ id: 'extract', cost: { seconds: 6 }, locked: 'Not while watched' });
    run.surveillance.level = 'pursuit';
    expect(view(run).answers[0].locked).toBe('Lose the pursuit first');
    expect(view(run, true).answers[0].locked).toBe('Спершу відірвіться від погоні');
    expect(locker.lines.join(' ')).not.toMatch(RULES);
  });

  it('keeps the interception to two answers and marks the second unsupported breakaway as capture', () => {
    const run = open(accepted(), 'interception');
    expect(ids(run)).toEqual(['talk', 'escape']);
    expect(view(run).answers[1].cost).toEqual({ minutes: 10, paranoia: 20 });
    run.hidzuEpisode!.operation!.events.push({ id: 'interception.escape', minute: 1200, detail: '' });
    run.hidzuEpisode!.operation!.events.push({ id: 'interception.social', minute: 1200, detail: '' });
    const second = view(run);
    expect(second.answers[1].cost).toEqual({ capture: true });
    expect(second.answers[0].locked).toBe('Only works once');
  });

  it('speaks Ukrainian with the same answers', () => {
    const run = open(start(), 'lira');
    const uk = view(run, true);
    expect(uk.name).toBe('Ліра');
    expect(uk.answers.map((answer) => answer.id)).toEqual(ids(run));
    expect(uk.answers[0].check?.label).toBe('Читати людей');
    expect(view(open(accepted(), 'brant'), true).name).toBe('Бан');
  });

  it('builds a view for every operation node without undefined text', () => {
    const run = accepted();
    for (const node of ['intro', 'lira', 'naila', 'brant', 'gate', 'cache', 'manifest', 'camera', 'interception', 'coffee', 'shrine', 'blend', 'departure', 'dossier', 'social', 'george'] as const) {
      for (const uk of [false, true]) {
        const built = view(open(run, node), uk);
        expect(built.answers.length).toBeGreaterThan(0);
        expect(JSON.stringify(built)).not.toMatch(/undefined|NaN|Brant|Брант/);
      }
    }
  });
});
