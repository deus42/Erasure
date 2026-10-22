import reducer, { chooseHidzuOperation, initialLevel0RuntimeState, setHidzuEpisodeState } from '../../../../store/level0RuntimeSlice';
import { applyClockResult, applySafehouseResearch, applySafehouseRest, createInitialLevel0RunState, departLevel0Operation } from '../../runtime/safehouse';
import { jumpWorldClockMinutes } from '../../runtime/worldClock';
import { chooseOperation, createHidzuOperation, OPERATION_ANCHORS, setOperationNode, syncOperation, type OperationNode } from '../hidzuOperation';
import { episodeProgress, type HidzuEpisodeState } from '../hidzuEpisode';
import { observeHidzuNetwork } from '../hidzuNetwork';

// Fixed Y1 §4.11 timelines. These are balance simulations of named scene events,
// not live traversal evidence. No test writes Paranoia or changes tuning values.
function evening(name: string) {
  let run = chooseOperation(syncOperation(createInitialLevel0RunState(name, 'cover.neighbor'), createHidzuOperation()), 'begin');
  const trace: string[] = [];
  const note = (label: string) => {
    const minute = run.worldClock.currentMinute;
    trace.push(`${Math.floor(minute / 60).toString().padStart(2, '0')}:${Math.floor(minute % 60).toString().padStart(2, '0')} P=${run.paranoia} ${label}`);
    expect(run.mission).not.toBe('L0_FAILED');
  };
  const at = (minute: number) => {
    expect(minute).toBeGreaterThanOrEqual(run.worldClock.currentMinute);
    run = applyClockResult(run, jumpWorldClockMinutes(run.worldClock, minute - run.worldClock.currentMinute, run.completion));
  };
  const scene = (edit: (ep: HidzuEpisodeState) => void) => {
    const ep = JSON.parse(JSON.stringify(run.hidzuEpisode!)) as HidzuEpisodeState;
    edit(ep);
    run = reducer({ ...initialLevel0RuntimeState, run }, setHidzuEpisodeState(ep)).run!;
  };
  const move = (anchor: keyof typeof OPERATION_ANCHORS) => scene(ep => {
    ep.position = { ...OPERATION_ANCHORS[anchor] };
    ep.progress = { ...episodeProgress(ep), directlyObserved: false };
  });
  const choice = (node: OperationNode, id: string) => {
    run = reducer({ ...initialLevel0RuntimeState, run: setOperationNode(run, node) }, chooseHidzuOperation(id)).run!;
  };
  const contact = (id: 'brant' | 'naila', start: number) => {
    at(start); move(id);
    run = { ...run, surveillance: { ...run.surveillance, directlyObserved: true } }; // Approved simulated observer; street observers belong to Y2.
    choice(id, 'consult'); run = setOperationNode(run, null); note(id);
  };
  const research = (id: 'brant_delivery_protocol' | 'naila_camera_topology', start: number) => {
    at(start); move('safehouse');
    const result = applySafehouseResearch(run, `research.${id}`);
    expect(result.applied).toBe(true); run = result.run; note(id);
  };
  const depart = (minute: number) => {
    at(minute); move('safehouse'); run = setOperationNode(run, null);
    const result = departLevel0Operation(run, run.player.position);
    expect(result.created).toBe(true); run = result.run;
    run.hidzuEpisode!.operation!.departed = true;
    move('gate'); note('depart');
  };
  const gate = (minute: number) => {
    at(minute); choice('gate', 'public_entry');
    expect(run.hidzuEpisode!.operation!.publicAuthorized).toBe(true); note('delivery check');
  };
  const locker = (minute: number, exposureSeconds: number, pursuit: boolean) => {
    at(minute); move('cache'); choice('cache', 'extract');
    expect(run.hidzuEpisode!.progress!.extractionSeconds).toBe(0);
    scene(ep => {
      ep.phase = 'return'; ep.operation!.medkits = true;
      ep.progress = { ...episodeProgress(ep), extractionSeconds: null, directlyObserved: false };
      ep.operation!.network.exposureSeconds += exposureSeconds;
      ep.operation!.network.witnessedSource = 'camera.logistics.cache';
      ep.suspicion = pursuit ? 80 : 35;
    }); note('locker');
  };
  const hide = (minute: number) => {
    at(minute);
    scene(ep => {
      ep.position = { x: 4.7, y: 12.5 }; ep.suspicion = 0; ep.phase = 'return';
      ep.progress = { ...episodeProgress(ep), directlyObserved: false, recoveries: episodeProgress(ep).recoveries + 1 };
    }); note('hide');
  };
  const needle = (minute: number) => {
    at(minute);
    // The drone verifies a Suspicious player on the public pavement: no extra
    // restricted-zone exposure. Exercise the real two-second verification rule.
    scene(ep => {
      ep.position = { x: -1, y: 17 }; ep.suspicion = 35;
      ep.operation!.network.needlePosition = { ...ep.position };
      ep.operation!.network.needleMode = 'search'; ep.operation!.network.needleTimer = 0;
      ep.operation!.network.needleVerified = false;
    });
    for (let i = 0; i < 43; i++) scene(ep => {
      const observed = observeHidzuNetwork({
        network: ep.operation!.network, player: ep.position, dt: .05, elapsed: ep.elapsed + .05,
        suspicion: ep.suspicion, publicAuthorized: false, handling: false, medkits: true,
        cameraLoopActive: true, humanSees: false, lastSeen: ep.position, sees: () => true,
      }, { needleActive: true, serviceGapOpen: false });
      ep.elapsed += .05; ep.operation!.network = observed.network; ep.suspicion = observed.suspicion;
    });
    expect(run.hidzuEpisode!.operation!.network.needleVerified).toBe(true); note('Needle');
  };
  const intercept = (minute: number) => {
    at(minute); scene(ep => { ep.phase = 'captured'; ep.suspicion = 80; });
    expect(run.hidzuEpisode!.operation!.node).toBe('interception'); note('interception');
  };
  const finish = (handoffMinute: number, endMinute: number) => {
    at(handoffMinute); move('lira'); choice('lira', 'handoff');
    expect(run.completion.medkitsReturned).toBe(true); note('handoff');
    at(endMinute); move('safehouse'); choice('safehouse', 'validate');
    expect(run.completion.transitValidated).toBe(true); expect(run.mission).toBe('L0_DEBRIEF'); note('validate');
  };
  const report = () => {
    const peak = Math.max(0, ...run.rpg.paranoiaEvents.map(event => event.after));
    console.info(`${name}\n${trace.join('\n')}\nfinal=${run.worldClock.currentMinute} P=${run.paranoia} peak=${peak}`);
    return { minute: run.worldClock.currentMinute, paranoia: run.paranoia, peak };
  };
  choice('lira', 'accept'); note('Lira');
  return { at, scene, move, choice, contact, research, depart, gate, locker, hide, needle, intercept, finish, report,
    get run() { return run; },
    rest() { const result = applySafehouseRest(run); expect(result.applied).toBe(true); run = result.run; note('rest'); },
    note,
  };
}

function sloppyPreparation(name: string) {
  const e = evening(name);
  e.contact('brant', 1130); e.contact('naila', 1150);
  e.research('brant_delivery_protocol', 1175); e.research('naila_camera_topology', 1205);
  e.depart(1290); e.gate(1310); e.locker(1325, 6, false);
  e.intercept(1330); e.at(1335); e.choice('interception', 'escape'); e.note('escape');
  return e;
}

describe('Y1 fixed evening balance targets', () => {
  it('finishes the careful public route between 23:00 and 23:15, below Uneasy', () => {
    const e = evening('careful public');
    e.contact('brant', 1132); e.research('brant_delivery_protocol', 1155);
    e.depart(1230); e.gate(1270); e.locker(1280, 3, false);
    e.move('gate'); e.at(1320); e.note('curfew');
    e.needle(1340); e.hide(1355); e.finish(1365, 1385);
    const result = e.report();
    expect(result.minute).toBeGreaterThanOrEqual(1380); expect(result.minute).toBeLessThanOrEqual(1395);
    expect(result.paranoia).toBeGreaterThanOrEqual(15); expect(result.paranoia).toBeLessThanOrEqual(30); expect(result.peak).toBeLessThan(40);
  });
  it('finishes the careful service route between 23:25 and 23:45', () => {
    const e = evening('careful service');
    e.contact('naila', 1132); e.research('naila_camera_topology', 1160);
    e.depart(1305); e.at(1320); e.note('curfew');
    e.at(1330); e.move('camera'); e.choice('camera', 'loop');
    expect(e.run.hidzuEpisode!.operation!.cameraStartClean).toBe(true);
    e.scene(ep => { ep.operation!.cameraStartingSeconds = null; ep.operation!.cameraHistory = 'clean'; }); e.note('camera loop');
    e.locker(1350, 4, true); e.hide(1380); e.needle(1385); e.hide(1390); e.finish(1395, 1415);
    const result = e.report();
    expect(result.minute).toBeGreaterThanOrEqual(1405); expect(result.minute).toBeLessThanOrEqual(1425);
    expect(result.paranoia).toBeGreaterThanOrEqual(25); expect(result.paranoia).toBeLessThanOrEqual(40);
  });
  it('finishes the sloppy route before midnight with a 60–80 peak', () => {
    const e = sloppyPreparation('sloppy');
    e.hide(1365); e.needle(1370); e.hide(1374); e.at(1375); e.move('safehouse'); e.rest();
    e.finish(1420, 1438);
    const result = e.report();
    expect(result.minute).toBeGreaterThanOrEqual(1425); expect(result.minute).toBeLessThanOrEqual(1439);
    expect(result.peak).toBeGreaterThanOrEqual(60); expect(result.peak).toBeLessThanOrEqual(80);
  });
  it('ends reckless play in capture on the second unsupported breakaway, not breakdown', () => {
    const e = sloppyPreparation('reckless');
    e.hide(1365); e.intercept(1370); e.choice('interception', 'escape');
    expect(e.run.mission).toBe('L0_FAILED'); expect(e.run.failureCause).toBe('failure.capture');
    expect(e.run.failureSourceId).toBe('interception.failed_breakaway'); expect(e.run.paranoia).toBeLessThan(100);
    e.report();
  });
});
