import { level0Available, level0ContactPassed, type Level0EveningAvailabilityId } from '../eveningTimetable';
import { applyClockResult, applySafehouseResearch, createInitialLevel0RunState } from '../../runtime/safehouse';
import { createWorldClockState, jumpWorldClockMinutes } from '../../runtime/worldClock';
import reducer, { advanceLevel0Clock, chooseHidzuOperation, initialLevel0RuntimeState, level0DevClockJumped, setHidzuEpisodeState } from '../../../../store/level0RuntimeSlice';
import { chooseOperation, createHidzuOperation, setOperationNode, syncOperation } from '../hidzuOperation';
import { currentStep } from '../currentStep';
import { eveningContextOf } from '../../../../components/level0/hud/useEveningCrossings';
import { decodeLevel0Autosave, LEVEL0_AUTOSAVE_KEY, writeLevel0Autosave } from '../../runtime/persistence';
import { episodeWalkable, EPISODE_CACHE } from '../hidzuEpisode';
import { createHidzuNetwork, observeHidzuNetwork } from '../hidzuNetwork';
import { getOperationDialogue } from '../hidzuOperationDialogue';
import { operationDossier } from '../hidzuKnowledge';

describe('Y1 evening timetable', () => {
  it('keeps the admitted case objective through curfew and closes it on zone exit', () => {
    let run = chooseOperation(syncOperation(createInitialLevel0RunState('admitted-step', 'cover.neighbor'), createHidzuOperation()), 'begin');
    run = chooseOperation(setOperationNode(run, 'lira'), 'accept');
    run = chooseOperation(setOperationNode(run, 'brant'), 'consult');
    run.hidzuEpisode!.operation!.departed = true;
    run.worldClock = createWorldClockState(1315);
    run = chooseOperation(setOperationNode(run, 'gate'), 'public_entry');
    expect(run.worldClock.currentMinute).toBe(1325);
    expect(currentStep(run, false)).toEqual({number: 3, title: 'Recover the medkit case', hint: 'Delivery access is valid until you leave the restricted zone', targets: ['hidzu']});
    expect(currentStep(run, true).title).toBe('Заберіть кейс з аптечками');
    run = syncOperation(run, {...run.hidzuEpisode!, position: {x: 1, y: 12}});
    run = syncOperation(run, {...run.hidzuEpisode!, position: {x: -1, y: 12}});
    expect(currentStep(run, false).title).toBe('The gate is closed. No way in tonight');
  });

  it.each([false, true])('charges curfew once, outside only (inside=%s), through every clock writer', inside => {
    const run = createInitialLevel0RunState('curfew-proof', 'cover.neighbor');
    run.worldClock = createWorldClockState(1319);
    run.safehouse.insideBoundary = inside;
    const jumped = applyClockResult(run, jumpWorldClockMinutes(run.worldClock, 2, run.completion));
    expect(jumped.paranoia).toBe(inside ? 0 : 5);
    expect(applyClockResult(jumped, jumpWorldClockMinutes(jumped.worldClock, 2, jumped.completion)).paranoia).toBe(jumped.paranoia);
    for (const action of [advanceLevel0Clock({realDeltaMilliseconds: 4000}), level0DevClockJumped({minutes: 2})]) {
      const state = reducer({...initialLevel0RuntimeState, run}, action);
      expect(state.run!.paranoia).toBe(inside ? 0 : 5);
      expect(state.feedbackParanoiaEventIds).toEqual(inside ? [] : ['curfew.onset']);
    }
  });

  it('publishes contact and curfew pressure together without charging a repeat conversation', () => {
    let run = chooseOperation(syncOperation(createInitialLevel0RunState('observed-contact', 'cover.neighbor'), createHidzuOperation()), 'begin');
    run = chooseOperation(setOperationNode(run, 'lira'), 'accept');
    run.worldClock = createWorldClockState(1310);
    run.safehouse.insideBoundary = false;
    run.surveillance.directlyObserved = true;
    run.hidzuEpisode!.operation!.network.witnessedSource = 'camera.logistics.entry';
    run = setOperationNode(run, 'naila');
    const state = reducer({...initialLevel0RuntimeState, run}, chooseHidzuOperation('consult'));
    expect(state.run!.worldClock.currentMinute).toBe(1325);
    expect(state.run!.paranoia).toBe(10);
    expect(state.feedbackParanoiaEventIds).toEqual(['contact.naila.observed', 'curfew.onset']);
    expect(state.run!.rpg.paranoiaEvents[0].sourceId).toBe('camera.logistics.entry');
    expect(chooseOperation(state.run!, 'consult').paranoia).toBe(10);
  });

  it('reports Needle, pursuit, interception and exposure together and never duplicates a scene checkpoint', () => {
    let run = syncOperation(createInitialLevel0RunState('network-events', 'cover.neighbor'), createHidzuOperation());
    run = setOperationNode(run, null);
    const episode = JSON.parse(JSON.stringify(run.hidzuEpisode!)) as NonNullable<typeof run.hidzuEpisode>;
    episode.phase = 'captured'; episode.suspicion = 80;
    episode.operation!.network.needleVerified = true;
    episode.operation!.network.witnessedSource = 'needle';
    episode.operation!.network.exposureSeconds = 2;
    const state = reducer({...initialLevel0RuntimeState, run}, setHidzuEpisodeState(episode));
    expect(state.run!.paranoia).toBe(29);
    expect(state.feedbackParanoiaEventIds).toEqual(['needle.verified.1', 'pursuit.start.1', 'interception.start.1', 'surveillance.exposure.v2.2']);
    expect(reducer(state, setHidzuEpisodeState(state.run!.hidzuEpisode!)).run!.paranoia).toBe(29);
  });

  it.each(['brant', 'naila'] as const)('keeps the %s route, dossier and save after once-only research', contact => {
    let run = chooseOperation(syncOperation(createInitialLevel0RunState('research-proof', 'cover.neighbor'), createHidzuOperation()), 'begin');
    run = chooseOperation(setOperationNode(run, 'lira'), 'accept');
    run = chooseOperation(setOperationNode(run, contact), 'consult');
    run = setOperationNode(run, null);
    const option = contact === 'brant' ? 'research.brant_delivery_protocol' : 'research.naila_camera_topology';
    const factId = contact === 'brant' ? 'fact.brant.delivery_protocol' : 'fact.naila.camera_topology';
    const result = applySafehouseResearch(run, option);
    expect(result.applied).toBe(true);
    expect(result.run.facts.known[factId]).toEqual(run.facts.known[factId]);
    expect(currentStep(result.run, false).number).toBe(3);
    expect(eveningContextOf(result.run)[contact === 'brant' ? 'courierPassed' : 'nailaPassed']).toBe(true);
    expect(operationDossier(result.run, false).join(' ')).toContain('Used in research:');
    expect(applySafehouseResearch(result.run, option).applied).toBe(false);
    localStorage.clear();
    writeLevel0Autosave(localStorage, result.run);
    const saved = decodeLevel0Autosave(localStorage.getItem(LEVEL0_AUTOSAVE_KEY));
    expect(saved.status).toBe('compatible');
    if (saved.status === 'compatible') expect(saved.envelope.payload.facts).toEqual(result.run.facts);
  });

  it.each<[Level0EveningAvailabilityId, number, number]>([
    ['contact.lira', 1110, 1440], ['contact.brant', 1110, 1290], ['contact.naila', 1110, 1320],
    ['route.public_check', 1260, 1320], ['route.service_gap', 1320, 1440], ['terminal.camera_loop', 1320, 1440],
    ['blend.queue', 1110, 1410], ['blend.cafe', 1110, 1320], ['needle.active', 1320, 1440],
    ['safehouse.rest_research', 1110, 1440], ['patrol.cycle_90s', 1110, 1320], ['patrol.cycle_60s', 1320, 1440],
  ])('%s has the approved boundaries', (id, opening, closing) => {
    expect(level0Available(id, opening - 1)).toBe(false);
    expect(level0Available(id, opening)).toBe(true);
    expect(level0Available(id, closing - 0.01)).toBe(true);
    expect(level0Available(id, closing)).toBe(false);
    expect(level0Available(id, NaN)).toBe(false);
  });

  it.each([
    [1289, true, true, true, false, true],
    [1290, false, true, true, false, true],
    [1319, false, true, true, false, true],
    [1320, false, false, false, true, true],
    [1409, false, false, false, true, true],
    [1410, false, false, false, true, false],
  ] as const)('availability at minute %i', (minute, brant, naila, gate, service, queue) => {
    expect(level0Available('contact.brant', minute)).toBe(brant);
    expect(level0Available('contact.naila', minute)).toBe(naila);
    expect(level0Available('route.public_check', minute)).toBe(gate);
    expect(level0Available('route.service_gap', minute)).toBe(service);
    expect(level0Available('terminal.camera_loop', minute)).toBe(service);
    expect(level0Available('needle.active', minute)).toBe(service);
    expect(level0Available('blend.queue', minute)).toBe(queue);
  });

  it.each(['brant', 'naila'] as const)('recognizes %s from known fact or research history only', contact => {
    const run = createInitialLevel0RunState('contact-proof', 'cover.neighbor');
    const factId = contact === 'brant' ? 'fact.brant.delivery_protocol' : 'fact.naila.camera_topology';
    expect(level0ContactPassed(run, contact)).toBe(false);
    run.contacts[contact].consulted = true;
    expect(level0ContactPassed(run, contact)).toBe(false);
    run.facts.known[factId] = { factId, acquisitionIds: [`dialogue.${contact}`] };
    expect(level0ContactPassed(run, contact)).toBe(true);
    delete run.facts.known[factId];
    run.rpg.researchEvents.push({
      eventId: 'research.1', consumedFactId: factId,
      optionId: contact === 'brant' ? 'research.brant_delivery_protocol' : 'research.naila_camera_topology',
      grantedAbilityId: contact === 'brant' ? 'ability.steady_voice' : 'ability.terminal_craft',
      worldMinuteCost: 30, completedAtWorldMinute: 1200,
    });
    expect(level0ContactPassed(run, contact)).toBe(true);
    expect(level0ContactPassed(run, contact === 'brant' ? 'naila' : 'brant')).toBe(false);
  });
});


describe('Y1 admission and schedule enforcement', () => {
  const accepted = () => chooseOperation(setOperationNode(syncOperation(createInitialLevel0RunState('admission', 'cover.neighbor'), createHidzuOperation()), 'lira'), 'accept');
  it.each([['brant', 1290], ['naila', 1320]] as const)('%s refuses new consultation at its closing time', (contact, minute) => {
    let run = accepted();
    run = applyClockResult(run, jumpWorldClockMinutes(run.worldClock, minute - run.worldClock.currentMinute, run.completion));
    run = setOperationNode(run, contact);
    expect(getOperationDialogue(run, false)!.choices.map(c => c.id)).toEqual(['leave']);
    expect(chooseOperation(run, 'consult')).toEqual(run);
  });
  it('requires the camera map, Terminal Craft and 22:00 together', () => {
    for (const [minute, contact, ability, allowed] of [[1319, true, true, false], [1320, false, true, false], [1320, true, false, false], [1320, true, true, true]] as const) {
      let run = accepted();
      if (contact) run = chooseOperation(setOperationNode(run, 'naila'), 'consult');
      if (ability) run.abilities.heldAbilityIds.push('ability.terminal_craft');
      run.hidzuEpisode!.operation!.departed = true;
      run = applyClockResult(run, jumpWorldClockMinutes(run.worldClock, minute - run.worldClock.currentMinute, run.completion));
      run = setOperationNode(run, 'camera');
      expect(getOperationDialogue(run, false)!.choices.find(c => c.id === 'loop')!.disabled).toBe(!allowed);
      expect(chooseOperation(run, 'loop').hidzuEpisode!.operation!.cameraStartingSeconds).toBe(allowed ? 0 : null);
    }
  });
  it('cannot bypass both closed entrances around the north end, but either authorized entrance reaches the latch', () => {
    // Sample clearance using the actual authored footprints and scene walkability.
    const reachesLatch = (publicAuthorized: boolean, serviceGapOpen: boolean): boolean => {
      const queue = [[0, 0]], seen = new Set(['0,0']);
      for (let i = 0; i < queue.length; i++) {
        const [x, y] = queue[i], point = { x: x / 5, y: y / 5 };
        if (Math.hypot(point.x - EPISODE_CACHE.x, point.y - EPISODE_CACHE.y) < .35) return true;
        for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
          const nx=x+dx, ny=y+dy, key=`${nx},${ny}`;
          if (!seen.has(key) && episodeWalkable({ x: nx / 5, y: ny / 5 }, .22, publicAuthorized, serviceGapOpen)) {
            seen.add(key); queue.push([nx, ny]);
          }
        }
      }
      return false;
    };
    expect(reachesLatch(false, false)).toBe(false);
    expect(reachesLatch(true, false)).toBe(true);
    expect(reachesLatch(false, true)).toBe(true);
  });
  it('keeps Needle stationary and unable to verify until explicitly active', () => {
    const network = { ...createHidzuNetwork(), needleMode: 'verify' as const, needleTimer: 3 };
    const result = observeHidzuNetwork({ network, player: { x: -1, y: 19 }, dt: .05, elapsed: 30,
      suspicion: 35, publicAuthorized: false, handling: false, medkits: false, cameraLoopActive: true,
      humanSees: false, lastSeen: { x: -1, y: 19 }, sees: () => true }, { needleActive: false, serviceGapOpen: false });
    expect(result.network.needlePosition).toEqual(network.needlePosition);
    expect(result.network.needleMode).toBe('patrol'); expect(result.network.needleTimer).toBe(0);
    expect(result.network.needleVerified).toBe(false); expect(result.visible).toBe(false); expect(result.suspicion).toBe(35);
  });
});
