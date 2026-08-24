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
  revision: 19,
  ticket: 'GET-205',
  packetId: 'get-205.reference-native-city.closeout.v1',
  mode: 'closeout',
  visibleGoal:
    'From New Game as The Neighbor, enter the district and remain in that same attempt. Never press O or open Observation: pausing during a walk freezes the protagonist short of the destination and the next click cancels that route segment. After every get_app_state result, take a separate reasoning step to interpret the visible state before issuing the next action; never send a capture and the following action in the same tool-call batch. After every movement click, use get_app_state for as many read-only captures as needed and take no new action until the small amber four-spoke movement target disappears and the main human protagonist has stopped. At the 1.40 overview, the pale circle with a cyan center is the player overview marker and stays attached to the protagonist after arrival; it is not the movement target. The large gray oval with a cyan center is George, the companion, not the movement target; ignore both persistent cyan-centered markers when deciding arrival. Never click Wait, Rest, Begin Operation, Character, Menu, or Restart Attempt, and never use WASD. Computer Use shows this fixed 1440×900 page as a 1080×768 capture including the browser toolbar. The coordinates below are exact capture-space points already scaled for that view: do not rescale them and do not recompute them from the character sprite. At the recovered-R2 close view, click in this order to reach the junction: (1035,592), (815,592), (842,471). Reach the transit-and-café life street at (160,467). At the visible cyan outbound terminal, press E once and wait for the status change. Leave the pointer over empty world and use fifteen separate downward scroll gestures, with get_app_state around each gesture, until the world visibly stops changing at its normal 1.40 overview floor; never scroll the page or a HUD panel. The HUD text "close 2.60" names the selected desktop profile and stays static; it is not a live zoom readout. At that overview, return to the junction at (766,593). Reach the HIDZU gate at (739,421), then click (605,488) beyond the barrier and confirm the protagonist stops before the closed barrier arm. Return down the public road through (447,571), (467,558). Enter the dark eastern bypass through (736,524), (652,566). Continue up the center of the service alley through (625,462), then click (645,475) to reach the service entrance. After its amber movement target disappears, stop and inspect the service-side architecture; do not click deeper into the façade. If a point is rejected, retry that exact point once only after the previous movement has fully completed; do not estimate a replacement and do not explore elsewhere. Judge the city before and after the overview change: destination, obstacle, the authored transit/café blend context, hack point, and sneak route must remain visually legible; source-built architecture must fill the lower and left frame as well as the upper city; no plate edge, empty floor diamond, extra roaming population, or runtime error may appear. The staged transit three, café two, public guard, Needle, and mission contacts are authored presence, not random civilians. Do not use a diagnostic route, developer tool, hidden store mutation, teleport, reload, or explanatory overlay.',
  startState: { kind: 'new-game' },
  playerPersonas: [
    {
      id: 'systematic-mission-route-tester',
      brief: 'Follow the reviewed screen-relative route literally and verify each visible spatial affordance before continuing.',
    },
    {
      id: 'impatient-visual-player',
      brief: 'Use the reviewed short clicks efficiently while checking the dense city, landmark, gate, and shadow bypass.',
    },
  ],
  workerCount: 2,
  requiredProbeIds: ['level0.creation'],
  requiredInvariants: get204CollisionInvariants,
  computerUsePolicy: {
    actionTools: ['click', 'scroll', 'press_key'],
    keys: ['e', 'escape'],
  },
  allowedVisibleInputs: [
    'Left click on visible New Game and cover controls',
    'Left click on visible walkable ground to move',
    'Mouse wheel down over visible world to reach the normal overview floor',
    'E or the visible Interact control',
    'Escape only to close an accidentally opened visible surface',
  ],
  reviewedAt: '2026-08-25T04:35:41.000Z',
  workerBudgetMs: 15 * 60_000,
};

const get205AffectedPacket: ReviewedPlaytestPacketV1 = {
  ...get205CloseoutPacket,
  packetId: 'get-205.reference-native-city.affected.v1',
  mode: 'affected',
  playerPersonas: [{
    id: 'systematic-mission-route-tester',
    brief: 'Follow the reviewed screen-relative route literally and verify each visible spatial affordance before continuing.',
  }],
  workerCount: 1,
  workerBudgetMs: 15 * 60_000,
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
