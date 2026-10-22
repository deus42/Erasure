import { applyLevel0ParanoiaEffect } from '../../rpg/paranoia';
import { applyClockResult, createInitialLevel0RunState, departLevel0Operation } from '../../runtime/safehouse';
import { jumpWorldClockMinutes } from '../../runtime/worldClock';
import type { Level0RunState } from '../../runtime/types';
import { chooseOperation, createHidzuOperation, setOperationNode, syncOperation } from '../hidzuOperation';
import { level0DebriefVariant, level0EndingOf, level0EveningSummary } from '../endings';

const at = (run: Level0RunState, minute: number): Level0RunState =>
  applyClockResult(run, jumpWorldClockMinutes(run.worldClock, minute - run.worldClock.currentMinute, run.completion));
const start = (): Level0RunState =>
  chooseOperation(syncOperation(createInitialLevel0RunState('endings', 'cover.neighbor'), createHidzuOperation()), 'begin');
const departed = (): Level0RunState => {
  let run = chooseOperation(setOperationNode(start(), 'lira'), 'accept');
  run = setOperationNode(chooseOperation(setOperationNode(run, 'naila'), 'consult'), null);
  const result = departLevel0Operation(at(run, 20 * 60 + 40), run.player.position);
  result.run.hidzuEpisode!.operation!.departed = true;
  return result.run;
};
const carrying = (): Level0RunState => {
  const run = departed();
  run.hidzuEpisode!.operation!.medkits = true;
  run.hidzuEpisode!.phase = 'return';
  run.mission = 'L0_MEDKITS_SECURED';
  return run;
};
const handedOver = (): Level0RunState => setOperationNode(chooseOperation(setOperationNode(carrying(), 'lira'), 'handoff'), null);

describe('Level 0 evening endings (E1)', () => {
  it('has no ending while the evening goes on', () => {
    expect(level0EndingOf(start())).toBeNull();
    expect(level0EndingOf(departed())).toBeNull();
  });

  it('tells the two midnights apart by where the medkits are', () => {
    expect(level0EndingOf(at(departed(), 1440))).toEqual({ id: 'midnight', variant: 'not_recovered', minute: 1440 });
    expect(level0EndingOf(at(carrying(), 1440))).toEqual({ id: 'midnight', variant: 'not_returned', minute: 1440 });
  });

  it('makes medicine returned but validation missed the bittersweet ending, not a midnight failure', () => {
    const run = at(handedOver(), 1440);
    expect(run.mission).toBe('L0_FAILED');
    expect(level0EndingOf(run)).toEqual({ id: 'bittersweet', minute: 1440 });
  });

  it('names the second unsupported breakaway as its own capture', () => {
    const run = setOperationNode(at(departed(), 22 * 60 + 10), 'interception');
    run.hidzuEpisode!.operation!.events.push({ id: 'interception.escape', minute: 1325, detail: '' });
    const captured = chooseOperation(run, 'escape');
    expect(level0EndingOf(captured)).toEqual({ id: 'capture', variant: 'second_breakaway', minute: 1330 });
    const other = { ...captured, failureSourceId: 'security.human' };
    expect(level0EndingOf(other)).toMatchObject({ id: 'capture', variant: 'other' });
  });

  it('reads breakdown from the Paranoia limit', () => {
    let run = at(departed(), 22 * 60 + 10);
    for (let i = 1; run.mission !== 'L0_FAILED' && i < 20; i++) {
      run = applyLevel0ParanoiaEffect(run, { eventId: `pursuit.start.${i}`, amount: 10, sourceId: 'security.human', feedbackId: 'pursuit.start' }).run;
    }
    expect(level0EndingOf(run)).toEqual({ id: 'breakdown', minute: 1330 });
  });

  it('reaches success at validation and ranks Lira’s debrief: copy over chase over clean', () => {
    const run = at(handedOver(), 23 * 60 + 12);
    run.hidzuEpisode!.position = { ...run.player.position };
    const validated = chooseOperation(setOperationNode(run, 'safehouse'), 'validate');
    expect(level0EndingOf(validated)).toEqual({ id: 'success', minute: 23 * 60 + 12 });

    const variant = (patch: (op: NonNullable<NonNullable<Level0RunState['hidzuEpisode']>['operation']>) => void) => {
      const copy = JSON.parse(JSON.stringify(validated)) as Level0RunState;
      patch(copy.hidzuEpisode!.operation!);
      return level0DebriefVariant(copy);
    };
    expect(variant(() => undefined)).toBe('clean');
    expect(variant((op) => { op.interceptions = 1; })).toBe('chase');
    expect(variant((op) => { op.peakNetwork = 'pursuit'; })).toBe('chase');
    expect(variant((op) => { op.peakNetwork = 'pursuit'; op.evidence = 'manifest_copied'; })).toBe('coldiron');
  });

  it('summarises the evening without empty parts', () => {
    const run = at(handedOver(), 23 * 60 + 12);
    run.hidzuEpisode!.position = { ...run.player.position };
    run.hidzuEpisode!.operation!.route = 'service';
    run.hidzuEpisode!.operation!.interceptions = 1;
    run.hidzuEpisode!.operation!.peakParanoia = 45;
    run.hidzuEpisode!.operation!.evidence = 'manifest_copied';
    const validated = chooseOperation(setOperationNode(run, 'safehouse'), 'validate');
    expect(level0EveningSummary(validated)).toEqual({
      minute: 23 * 60 + 12, spareMinutes: 48, route: 'service', contacts: ['naila'],
      peakTier: 'uneasy', interceptions: 1, coldIron: 'copy',
    });
    expect(level0EveningSummary(at(handedOver(), 1440))).toMatchObject({ minute: 1440, spareMinutes: null, route: null, coldIron: null });
  });
});
