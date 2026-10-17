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
  revision: 31,
  allowedVisibleInputs: [...common.allowedVisibleInputs, 'Raise the assigned game window through its exposed secondary Raise action'],
  computerUsePolicy: { ...common.computerUsePolicy, actionTools: ['click', 'press_key', 'perform_secondary_action'] },
  ticket: 'GET-205',
  packetId: 'get-205.hidzu-episode.closeout.v1',
  mode: 'closeout',
  visibleGoal: [
    'Coordinate calibration for this reviewed viewport: the native window image is 2884×2052 pixels, with its horizontal midpoint at x=1442. The 1440×900 browser page occupies approximately x=4..2884, y=174..1974 in that image. Use those original screenshot pixels for click x/y; do not use the half-size preview coordinates. Forward captures with image(content, "original"). Prefer fresh accessibility indices for visible buttons. Confirm a short clear-ground click actually moves the protagonist toward the chosen point before committing to the route. If capture dimensions differ, recalibrate from the current image before acting.',
    'Complete the accepted HIDZU episode through ordinary New Game → Begin at dusk. Keep the default page and accepted view. Use only visible clicks and keys. Open and resume Observation with the visible Observe and Resume buttons at least once. Before using gameplay keys, focus the game with a click on clear ground near the protagonist; verify the browser address bar is not receiving the keys. Observation pauses time: use it to study the street and plan; resume before moving. Before coordinate movement, use the currently exposed secondary Raise action on the assigned game window (element_index "0", action "Raise"), capture again, and confirm its marker. This brings the owned window to the front; never raise another app. Near guards, plan while paused, then use short Resume → capture → movement click → capture → Observe → capture sequences so reasoning time does not leave the protagonist standing exposed. Each input still needs its own fresh before/after capture. Use a single functions.exec for this preplanned sequence of native calls. After each get_app_state resolves inside that sequence, await new Promise(resolve => setTimeout(resolve, 250)) before the next input to let the capture supervisor synchronize; forward every capture and use the current visible button index. Never batch inputs without intervening captures. Resume only to advance movement, patrol, or extraction; pause again before thinking through the next dangerous step. Do not change camera or zoom. Dialogue also pauses time. Read the current beat and George feedback. Do not claim success from this route description or a partial milestone.',
    'First speak to the frontage worker on the sidewalk beside the central building, above-left of the starting crossing. Walk close, use the visible Interact button, and ask about the service route and patrol timing; read the answers and leave the dialogue. The two people under the shelter are not this worker. The front red-and-white barrier is controlled. The case is in the service locker beyond it. Movement is straight-line, not automatic pathfinding: click successive visible ground bends and verify the protagonist stops before continuing.',
    'Follow the worker’s visible instructions. The near end of the low wall is its lower-left tip, closest to the starting crossing; the barrier is at the opposite, upper-right end. Return from the worker toward the crossing, pass below that lower-left tip, and turn right onto the pavement behind the wall before moving up-right toward HIDZU. Keep the wall between the protagonist and the barrier. Do not click straight through the wall from the crossing or walk toward the barrier along its exposed front. At the lamp end of the screen, continue up-right along the pavement beside the large east building; do not turn up-left toward the red-and-white barrier. The foreground building cuts away as you enter its service side. Turn toward the locker only once beyond the barrier, inside that revealed yard. Stay behind the solid service screen while watching the patrol. Follow the worker’s patrol hint: let the guard walk from the barrier toward the back of the yard, pass the locker and turn away; enter behind it. Do not enter while it is walking toward you and the barrier. Use the visible Interact button near the locker, read the preview and confirm Open the locker; it takes six live seconds. Movement or E interrupts the action. Check that the beat changes to returning the case. Retrace the screened route, wait out any search in physical cover until attention is Clear, return to the original crossing, use the visible Interact button, and confirm Secure the case. Read the completion debrief and its contact/detection facts.',
    'At the lamp, the safe continuation bends outward to the right along the east building before turning toward the locker. Cutting diagonally toward the barrier crosses the fixed guard’s visible cone even when the moving patrol faces away. Use Observation to distinguish both cones. Watch from the pavement behind the lamp where the east building cuts away, then follow the patrol toward the back; do not wait until its rear pause is nearly over before starting the approach.',
    'Treat extraction as one bounded native sequence in functions.exec: click Open the locker, then repeatedly capture the visible state (with the required 250 ms synchronization gaps) until the current beat says RETURN TO THE CROSSING or George says Medkits secured. Immediately click the freshly indexed Observe button and capture before returning control to reasoning. Stop this capture loop within nine seconds; if extraction has not completed, pause and inspect the actual feedback. Do not leave the protagonist unpaused at the locker while composing a tool call or verdict. Plan the visible return ground bends while paused, then retrace them with fresh capture boundaries. This uses normal controls and visible text only, without predicting or reading hidden patrol phase.',
    'If noticed, break line of sight behind the solid screen: the guard investigates its last observed position and public ground alone does not clear suspicion. Retreat along the screen toward its crossing end if the guard can still see along your side of it; watch the actual cones. If captured, the visible Interact button retries the episode (prefer it to a brief E key press); repeat the worker conversation and route in the new attempt. Do not use Wait, Rest, Begin operation, developer tools, hidden state, teleport, reload or a different URL. Keep menu and other unrelated surfaces closed. Use fresh captures to observe movement and patrol timing; never issue two inputs without an intervening capture. Return pass only after actual case delivery and the visible completion debrief, with worker information learned in that completed attempt. Missing reachability, broken interactions, capture without recovery, missing assets or runtime errors are findings, not success.',
  ].join(' '),
  startState: { kind: 'new-game' },
  playerPersonas: [
    { id: 'systematic-mission-player', brief: 'Read the worker’s hints, plan in Observation and verify every interaction and the final debrief.' },
    { id: 'returning-mission-player', brief: 'Complete the mission efficiently using visible feedback; recover from detection or retry when needed.' },
  ],
  workerCount: 2,
  requiredProbeIds: ['level0.creation', 'hidzu.contact', 'hidzu.medkits', 'hidzu.complete'],
  requiredInvariants: common.requiredInvariants,
  reviewedAt: '2026-10-17T18:53:21.000Z',
  workerBudgetMs: 15 * 60_000,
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
