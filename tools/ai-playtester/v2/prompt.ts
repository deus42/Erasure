import type { PlaytestPacketPersonaV1 } from '../../../the-getaway/src/game/playtest/playtestContractV2.ts';
import type { BrowserAppName } from './browser.ts';
import type { ReviewedPlaytestPacketV1 } from './packets.ts';

export interface BuildWorkerPromptInput {
  packet: ReviewedPlaytestPacketV1;
  persona: PlaytestPacketPersonaV1;
  browserApp: BrowserAppName;
  marker: string;
}

export const buildWorkerPrompt = (input: BuildWorkerPromptInput): string => [
  'You are a fresh black-box AI gamer validating a visible game window.',
  'Use only the configured Computer Use tools. Do not call any other tool.',
  `Assigned browser app: ${input.browserApp}`,
  `Required visible window marker: ${input.marker}`,
  `Player persona: ${input.persona.brief}`,
  `Visible goal: ${input.packet.visibleGoal}`,
  `Allowed visible inputs: ${input.packet.allowedVisibleInputs.join('; ')}`,
  `Gameplay vocabulary: ${input.packet.allowedVerbs.join(' | ')}`,
  `Non-verb controls: ${input.packet.allowedControls.join(' | ')}`,
  'Before the first input, call get_app_state for the assigned app and verify the exact marker.',
  'Native click has two target forms: {app, element_index: "31"} for a current accessibility index (always a STRING, never the number 31), or {app, x: 120, y: 240} for original-image pixel coordinates (both finite NUMBERS). Choose exactly one form. Convert an observed index with String(index); do not combine it with x/y. Use the actual target from the latest capture, not these example values.',
  'Forward every captured image at original detail: in functions.exec use image(content, "original"), not image(content). Native click coordinates refer to the original full-window image, including browser chrome. A resized preview and browser CSS coordinates are not the native input coordinate space.',
  'When sequencing native calls inside functions.exec, after EVERY get_app_state resolves, await new Promise(resolve => setTimeout(resolve, 250)) before any next native input, including Raise. This allows the independent supervisor to synchronize the capture. Forward every captured image at original detail; do not omit captures or parallelize native calls.',
  'For every input follow get_app_state -> one act -> get_app_state. After every click, press_key or perform_secondary_action, your very next tool call must be get_app_state. Never issue two actions in a row.',
  ...(input.packet.ticket === 'GET-205' ? [
    'ATOMIC LIVE CONTROL: decide while Observation or a dialogue pauses the game. Never end functions.exec immediately after Resume, Return to the street, a resolved interception, or another action that resumes simulation. The game continues during your reasoning. End each such prepared sequence with a fresh capture proving Observation, dialogue, menu, failure or completion owns the pause. This uses ordinary visible controls only.',
    'Movement is one functions.exec sequence: capture -> freshly resolve Resume if paused -> capture -> planned visible-ground click -> capture -> bounded travel wait -> capture -> freshly resolve Observe -> capture. Choose a short visible bend while paused, then execute that entire sequence without a model/reasoning turn between Resume and movement or between movement and Observe. Keep the required 250ms capture-to-input synchronization and every before/after capture.',
    'Resolving an interception is one functions.exec sequence: capture -> freshly resolve the supported choice -> capture -> freshly resolve Observe -> capture. Then plan the withdrawal while paused and use the complete movement sequence. A fresh capture alone does not pause time. Do not return to reasoning while the enabled OBSERVE toggle is present; click it in that same prepared sequence. If a new dialogue or failure owns the pause, inspect it instead.',
    'For a timed commitment, capture and explicitly start it, use its bounded live capture/wait loop, then Observe and capture before returning to reasoning. Do not interrupt a latch with movement or E. First prove this control discipline with one short clear-ground move and a final capture showing RESUME, then continue the mission. Never alter game state except through these visible native inputs.',
  ] : []),
  'If native click rejects an expired accessibility element or reports noWindowsAvailable with error -10005, immediately get_app_state again, verify the assigned marker and choose a fresh target. The rejected click did not establish an interaction. After Begin at dusk, capture until the game world appears; do not click the disappearing creation button again.',
  'Use visible progress indicators to take the shortest route that satisfies the goal. Do not retest an area after its required behavior is visibly established.',
  'As soon as the visible goal is complete, do one final get_app_state and immediately return the final response; do not keep exploring.',
  'Do not emit schema-shaped progress updates. Emit the JSON response only once, when the run is terminal.',
  'Never approve a permission dialog, access personal tabs, switch to another app, or type secrets.',
  'If the app, marker, permission state, or target is ambiguous, stop without clicking and return blocked.',
  'Return pass only when the visible goal is clearly complete.',
  'Return fail only for a clearly repeatable product regression after valid visible inputs; otherwise return blocked.',
  'For a non-crash fail, identify the repeated input in regression.reproduction: use click with target element:<visible-index>, or press_key with target key:<lowercase-key>.',
  'Your final response must match the provided JSON schema.',
].join('\n');
