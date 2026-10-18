import {
  PLAYTEST_CONTROLS,
  PLAYTEST_VERBS,
  type PlaytestPacketV1,
} from '../../../the-getaway/src/game/playtest/playtestContractV2.ts';
import type { GateMode } from './cli.ts';

export interface ReviewedPlaytestPacketV1 extends PlaytestPacketV1 {
  workerBudgetMs: number;
}

const common = {
  schema: 'playtest_packet_v1' as const,
  revision: 6,
  ticket: 'GET-179',
  viewport: { width: 1440, height: 900, deviceScaleFactor: 1 },
  locale: 'en' as const,
  allowedVisibleInputs: [
    'Left click on visible controls and choices',
    'W/A/S/D or arrow keys to move',
    'E or the visible Interact control',
    'O or the visible Observation control',
    'Escape for the visible MENU control or to close an open visible surface',
  ],
  computerUsePolicy: {
    actionTools: ['click', 'press_key'],
    keys: [
      'w',
      'a',
      's',
      'd',
      'e',
      'o',
      'up',
      'down',
      'left',
      'right',
      'escape',
    ],
  },
  allowedVerbs: [...PLAYTEST_VERBS],
  allowedControls: [...PLAYTEST_CONTROLS],
  requiredProbeIds: [
    'level0.creation',
    'level0.lira-acceptance',
    'level0.preparation',
    'level0.manifest-unknown',
  ],
  requiredInvariants: [
    { id: 'window-marker', description: 'The assigned visible run marker stays present.' },
    { id: 'capture-before-action', description: 'Every input is enclosed by app-state captures.' },
    { id: 'visible-inputs-only', description: 'Gameplay changes only through visible player input.' },
    { id: 'no-runtime-errors', description: 'No page crash or uncaught runtime error occurs.' },
    { id: 'observation-exercised', description: 'Observation is visibly opened and resumed.' },
  ],
  evidenceRequirements: {
    milestoneScreenshots: true,
    trace: true,
    console: true,
    pageErrors: true,
    network: true,
    workerTranscript: true,
    replayEvidence: false,
  },
  reviewedAt: '2026-08-10T15:15:32.000Z',
} satisfies Omit<
  PlaytestPacketV1,
  'packetId' | 'mode' | 'visibleGoal' | 'startState' | 'playerPersonas' | 'workerCount'
>;

const affectedPacket: ReviewedPlaytestPacketV1 = {
  ...common,
  packetId: 'get-179.level0-preparation.affected.v1',
  mode: 'affected',
  visibleGoal:
    'Start a new game as The Neighbor, enter the district, open and resume Observation, then meet Lira and visibly accept her operation so preparation begins.',
  startState: { kind: 'new-game' },
  playerPersonas: [{
    id: 'deliberate-new-player',
    brief: 'Act like a first-time player who reads visible feedback and checks that each input worked.',
  }],
  workerCount: 1,
  workerBudgetMs: 5 * 60_000,
};

const closeoutPacket: ReviewedPlaytestPacketV1 = {
  ...common,
  packetId: 'get-179.level0-preparation.closeout.v1',
  mode: 'closeout',
  visibleGoal:
    'From New Game, select The Neighbor, enter the district, open and resume Observation, then meet Lira and visibly accept her operation so preparation begins.',
  startState: { kind: 'new-game' },
  playerPersonas: [
    {
      id: 'deliberate-new-player',
      brief: 'Act like a first-time player who reads visible feedback and confirms each transition.',
    },
    {
      id: 'impatient-returning-player',
      brief: 'Act like a returning player moving efficiently while still verifying visible results.',
    },
  ],
  workerCount: 2,
  workerBudgetMs: 25 * 60_000,
};

const get204CollisionInvariants = [
  { id: 'window-marker', description: 'The assigned visible run marker stays present.' },
  { id: 'capture-before-action', description: 'Every input is enclosed by app-state captures.' },
  { id: 'visible-inputs-only', description: 'Gameplay changes only through visible player input.' },
  { id: 'no-runtime-errors', description: 'No page crash or uncaught runtime error occurs.' },
];

const get204CloseoutInvariants = [
  ...get204CollisionInvariants,
  {
    id: 'four-block-coverage',
    description:
      'The live visible marker proves all four blocks and the source-measured collision route completed.',
  },
];

const get204VisibleInputs = [
  ...common.allowedVisibleInputs,
  'The visible GET-204 MOVE TO collision-checkpoint button',
];

const get204AffectedPacket: ReviewedPlaytestPacketV1 = {
  ...common,
  revision: 7,
  ticket: 'GET-204',
  packetId: 'get-204.city-collision.affected.v1',
  mode: 'affected',
  visibleGoal:
    'Start a new game as The Neighbor, enter the district, then use ordinary visible controls to test at least five visibly open city destinations around the safehouse streets, sidewalks, and lot padding. Confirm each direct destination is accepted and the protagonist can continue moving without entering a visible building.',
  startState: { kind: 'new-game' },
  playerPersonas: [{
    id: 'deliberate-route-tester',
    brief: 'Move deliberately, read visible movement feedback, and test open space beside several different buildings.',
  }],
  workerCount: 1,
  requiredProbeIds: ['level0.creation'],
  requiredInvariants: get204CollisionInvariants,
  allowedVisibleInputs: get204VisibleInputs,
  reviewedAt: '2026-08-10T15:52:00.000Z',
  workerBudgetMs: 8 * 60_000,
};

const get204CloseoutPacket: ReviewedPlaytestPacketV1 = {
  ...common,
  revision: 7,
  ticket: 'GET-204',
  packetId: 'get-204.city-collision.closeout.v1',
  mode: 'closeout',
  visibleGoal:
    'From New Game as The Neighbor, enter the district and remain in that same attempt. Use only the visible MOVE TO collision-checkpoint button to follow the reviewed direct-movement route; each click submits one ordinary destination through production collision rather than teleporting. After each click, call get_app_state repeatedly while the button says MOVING, then click the next MOVE TO button when it appears. Do not open Menu, start another New Game, restart, or free-roam. Return pass immediately only when the marker simultaneously shows BLOCK COVERAGE 4/4, ALL FOUR BLOCKS VISITED, and CITY COLLISION ROUTE COMPLETE; otherwise return blocked unless a repeatable visible collision regression is proven.',
  startState: { kind: 'new-game' },
  playerPersonas: [
    {
      id: 'systematic-route-tester',
      brief: 'Cover each block methodically and verify visible feedback after every movement target.',
    },
    {
      id: 'impatient-returning-player',
      brief: 'Cross the district efficiently while probing shortcuts and tight visible passages.',
    },
  ],
  workerCount: 2,
  requiredProbeIds: ['level0.creation'],
  requiredInvariants: get204CloseoutInvariants,
  allowedVisibleInputs: get204VisibleInputs,
  reviewedAt: '2026-08-10T15:52:00.000Z',
  workerBudgetMs: 8 * 60_000,
};

const get205CloseoutPacket: ReviewedPlaytestPacketV1 = {
  ...common,
  revision: 41,
  allowedVisibleInputs: [...common.allowedVisibleInputs, 'Raise the assigned game window through its exposed secondary Raise action'],
  computerUsePolicy: { ...common.computerUsePolicy, actionTools: ['click', 'press_key', 'perform_secondary_action'] },
  ticket: 'GET-205',
  packetId: 'get-205.full-tokyo-operation.closeout.v2',
  mode: 'closeout',
  visibleGoal: [
    'Complete the full Tokyo operation through ordinary New Game → Begin at dusk → Step outside. Use the accepted default view, normal visible clicks and keys only. Derive click coordinates from each original native capture, never the resized preview; forward images at original detail. Prefer fresh accessibility indices for visible buttons. Raise only your assigned game window through its exposed index 0 / Raise secondary action, then capture and verify the marker. Calibrate one short clear-ground movement before the route. Do not change zoom, URL or use developer interfaces.',
    'Every input requires fresh captures before and after. For DOM buttons, resolve the numeric accessibility index by the intended visible button label from the get_app_state result inside that same functions.exec call; never reuse a numeric index from an earlier result or hard-code it before the fresh capture. Parse only the returned visible UI text, excluding disabled buttons; if the intended label is absent or ambiguous, capture and inspect without clicking. Browser chrome, tab search and window controls are not game buttons. Ground coordinates still come from the original image. Within a preplanned functions.exec sequence, wait 250ms after each get_app_state resolves before the next input to synchronize the supervisor, and forward every capture. Never batch inputs without captures. Observation pauses simulation: plan while paused, resume to move, pause before reasoning near danger. Dialogue also pauses time. Focus the game before gameplay keys. Native key names are case-sensitive: use exactly Escape (never escape), and lowercase e, o, w, a, s, d for game controls. Prefer the visible Menu button when available. Movement is direct: click successive visible bends and verify arrival, not through buildings or the service screen.',
    'Lira is beside the initial crossing. Click her visible body or nearby name label to approach; when close, click her again or Interact, hear and accept her clinic medicine offer. The same click-to-approach and nearby click-to-talk controls work for Naila and Brant. Optional contacts: Naila is by the transit shelter; Brant stands on the frontage above-left of the crossing. Hear their actual responses if consulted. Return to the labeled Safehouse ground ring at the starting crossing; its label points to the ground, not a person. Click the label to approach, then click it again or Interact, choose Review departure, read the actual baseline, then Confirm departure. Begin operation in the current-beat lane is an equivalent visible entry while within the boundary. Do not bypass that confirmation. Wait, Rest, research, Character and Dossier are normal allowed controls when their visible conditions permit.',
    'Choose a visible route. Before 22:00, approach the visible public checkpoint guard; click him when nearby or use Interact, then present the delivery cover. Remain in the pedestrian lane for its three live seconds; leaving early causes Suspicious. Authorization permits entry, not taking medicine. After 22:00, public processing is closed: use the screened service bypass. Brant explains it. From the crossing go below the near tip of the low screen, turn onto its sheltered side, then follow the pavement beside the east building. The lamp is an exposed transition, not a place to wait for the entire patrol cycle. Wait behind solid cover; watch both guards and discovered camera coverage in Observation. Proceed toward the locker when the patrol passes it toward the rear and turns away.',
    'At the nearby locker, clicking its visible Service locker label or pressing Interact approaches the physical latch. Wait for arrival, then Interact again to open its choices. At the actual latch, the existing Current beat text distinguishes Locker watched from Locker clear. Start only when it says Locker clear: press E and explicitly choose the six-second opening. Observation and dialogue pause the patrol and cameras; resume normal time to wait for a change. Use only this visible feedback and the rendered watchers, never hidden timing or state. Treat a visible Locker clear capture as time-sensitive: within a preplanned bounded functions.exec sequence, press e after that fresh capture, then freshly resolve and click the enabled opening button. Do not return to reasoning with the world running between seeing Locker clear and opening its dialogue. Moving or E interrupts without awarding the case. Optional manifest recognition and five-world-minute copying are separate actions and never replace extraction. Use a bounded capture sequence through the latch: capture until the current beat names returning medkits to Lira, then immediately click Observe with its fresh index and capture before reasoning. Enforce the nine-second bound with Date.now(), including capture latency. Always attempt the fresh visible Observe button at the end of this bounded sequence, including when the case text was not found; if an interception or failure dialogue owns the pause, inspect that instead. A confirmed opening finishes before interception, and its dialogue explicitly says when the medkits are with you. Do not leave the protagonist exposed while composing a response.',
    'Return along physical cover. Under Pursuit, continue along the service screen toward the crossing and deep solid cover; do not wait in the shallow locker-yard recess where Needle can follow the last sighting. Break sight and recover to Clear in an actual recess or the sheltered screen context; public ground alone is not recovery. Human guards and Needle act on observed evidence. If intercepted, read deterministic requirements and exact costs; use a supported resolution or the previewed physical breakaway, then reach cover. Plan the withdrawal while the interception dialogue is still paused. After choosing a resolution, capture and immediately Observe before reasoning; then move through the real escape window. Final capture, breakdown and deadline are failures; Restart Attempt restores the recorded departure, not a free case. Normal retry is allowed. No teleport, hidden state, injected saves or synthetic outcomes.',
    'Hand the recovered medkits explicitly to Lira. This issues a credential but does not finish the operation. Return to the safehouse terminal, Interact, and explicitly validate outbound passage before midnight. Read the factual debrief. Pass only after both medkit handoff and transit validation, with the completion debrief visible and no unresolved blocker. A locker pickup, return to crossing, issued credential or prior checkpoint is not completion. Report confusing feedback, unreadable scale, blocked movement, false gate previews, persistence issues or runtime errors honestly.',
  ].join(' '),
  startState: { kind: 'new-game' },
  playerPersonas: [
    { id: 'systematic-mission-player', brief: 'Complete the public dusk route from a new cover, reading Lira and the checkpoint, and verify explicit handoff plus transit.' },
    { id: 'returning-mission-player', brief: 'Consult Naila and Brant, then complete the screened service route and final transit. Optional evidence is worthwhile if safe; report the actual result.' },
  ],
  workerCount: 2,
  requiredProbeIds: ['level0.creation', 'level0.lira-acceptance', 'level0.departure-baseline', 'level0.infiltration', 'level0.medkits', 'level0.return', 'level0.transit-validation', 'level0.debrief'],
  requiredInvariants: common.requiredInvariants,
  reviewedAt: '2026-10-18T02:44:28.000Z',
  workerBudgetMs: 45 * 60_000,
};

const get205AffectedPacket: ReviewedPlaytestPacketV1 = {
  ...get205CloseoutPacket,
  packetId: 'get-205.hidzu-episode.affected.v1',
  mode: 'affected',
  playerPersonas: [get205CloseoutPacket.playerPersonas[0]],
  workerCount: 1,
};

const packetCatalog = new Map<string, ReviewedPlaytestPacketV1>([
  [`GET-179:affected`, affectedPacket],
  [`GET-179:closeout`, closeoutPacket],
  [`GET-204:affected`, get204AffectedPacket],
  [`GET-204:closeout`, get204CloseoutPacket],
  [`GET-205:affected`, get205AffectedPacket],
  [`GET-205:closeout`, get205CloseoutPacket],
]);

export const resolvePlaytestPacket = (
  ticket: string,
  mode: GateMode
): ReviewedPlaytestPacketV1 => {
  const packet = packetCatalog.get(`${ticket}:${mode}`);
  if (!packet) {
    throw new Error(`No reviewed PlaytestPacketV1 exists for ${ticket} in ${mode} mode.`);
  }
  return packet;
};
