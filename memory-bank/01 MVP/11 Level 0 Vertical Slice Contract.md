---
status: MVP
type: vertical-slice-contract
level: 0
---

# Level 0 Vertical Slice Contract

**Block 1 authority — 2026-10-19 (`GDR-GOV-012`):** the requester's slice interview (`docs/slice-bible.md`) and the block-1 plan define the next iteration of the HIDZU block. Its rules are the "Block 1 decisions" section of [[12 Game Design Decision Register]]; exact values live in `docs/specs/block-1/` (F0 core loop, V2 HUD, V3 world labels, W1 world light). This contract cites those decisions inline where they replace earlier rules.

**Earlier delivery authority — 2026-10-15; its single-owner clause is replaced by `GDR-GOV-012` (`GDR-GOV-010`, `GDR-ART-023`, `GDR-UI-006`):** the requester authorized one coordinated full-slice delivery with one implementation owner. After the separately validated specification commit, wire and play the complete mission before final city art. Internal integration/visual gates replace per-child implementation-commit and requester-acceptance prerequisites for this Goal. Preserve good historical/current UI and the rendering pipeline; rebuild rejected city/actor presentation. Final acceptance, implementation commits, and Linear Done remain with the requester. OPEN recommendations remain explicit reversible trials, not approvals.

`GDR-UI-006` requires selective preservation/recovery of the established four-lane dock, good theme/typography/proportions/sizing, menu/settings hierarchy, dialogue and Character presentation, controls/focus/pause behavior, continuous Paranoia slider, Bible reader, and George’s original cyan orb. Compare the audit’s historical source snapshots with current surfaces before changing treatment. Adapt state wiring to binary abilities/facts/research; neither the summer replacement shell nor a whole old checkout is automatically authoritative. No broad UI redesign or return of Health, XP, combat, or free-form George.

This is the authoritative player-experience contract for Level 0. [[13 Level 0 Content and State Matrix]] defines the stable beat IDs, facts, gates, states, and acceptance cases. A technically reachable route is insufficient; the mission must be understandable, intentional, and engaging through normal player controls.

## Player promise

In about 20 minutes (`GDR-TIME-008`), an American expatriate playing one chosen cover of themselves, with a private AI companion, helps Lira recover confiscated medical supplies, chooses a way in by choosing a contact, learns how Hidzu Corporation's city watches people, optionally documents a Cold Iron logistics connection, and validates passage toward Miami before midnight.

Every meaningful decision costs time or Paranoia: safety is bought with time, and time is bought with risk (`GDR-TIME-005`). The protagonist seeks Miami to investigate their missing father and Operation Cold Iron; Hidzu Corporation does not consider them a problem when Level 0 begins.

The player must feel vulnerable but capable. Their strength comes from preparation, perception, social understanding, systems knowledge, composure, and movement—not military power or fantasy technology.

## Journey at a glance

| Chapter | Player intention | Authoritative transition | Proof of completion |
|---|---|---|---|
| New Game | Choose who they were before tonight. | Confirming the playable cover creates the run; the three disabled covers cannot confirm. | The cover, its three abilities, and the persisted identity agree with the Character screen. |
| Safehouse | Understand the Miami lead and available planning actions. | Explicit world control begins at 18:30 inside the safehouse boundary. | Player can move, inspect, consult George, and see unavailable actions with reasons. |
| Lira | Accept a humane operation with a credible deadline and reward. | Exact dialogue acceptance enters preparation. | Medkits, two timing contexts, midnight, and passage are understood. |
| Preparation | Choose a contact, and with it a route. | At least one contact's key is recorded: the courier's delivery protocol or Naila's camera map (`GDR-MIS-011`). | Either or both contacts lead to a route; with neither there is no way in. |
| Departure | Commit one deterministic attempt. | George reads back the real departure time, contacts, the Paranoia tier, held abilities, and restoration meaning; confirmation creates `OperationAttemptBaseline`. | Baseline contains the complete departure state and no later outcome. |
| Infiltration | Read and cross the reference-native mission neighborhood. | Explicit route actions move the run into the logistics-site sequence. | The public check (21:00–22:00, courier's protocol) and the service gap (from 22:00, Naila's camera map) use normal controls and truthful surveillance. |
| Recovery | Operate the cache and choose whether to investigate. | Explicit terminal use releases medkits; optional manifest inspection can recognize and then copy the evidence. | Mission object and evidence state cannot change through proximity; copying costs exactly five world minutes. |
| Escape | Break the network's evidence chain. | Clear/Suspicious/Pursuit resolves through line of sight, direction, context, or authored interception. | The network searches only observed evidence and never hidden true position; a full return to `Clear` resets recognition. |
| Return | Honor the bargain and make outcomes legible. | Explicit medkit handoff in Lira's debrief scene issues the credential; her line varies by outcome — clean, chase, Cold Iron copy (`GDR-MIS-012`). | Lira responds only to actual facts and ledger outcomes. |
| Validation | Secure the route before midnight. | Explicit outbound-terminal validation completes the deadline condition. | Deadline failure is disabled only after handoff and validation are both true. Midnight after the handoff but before validation is the bittersweet ending, not a failure (`GDR-MIS-012`). |
| End card | See the evening confirmed. | Validation opens the demo end card: the board confirms the route, one George line, and a one-line summary (`GDR-MIS-012`). | Route, contact, timing, the Paranoia record, interceptions, and evidence are correct. |
| Close | Decide whether to remain or end. | `Stay in the quarter` or `End demo` (`GDR-MIS-012`). | No placeholder Miami load and no second Level 0 mission. |

### Evening storyboard

The requester's eight-beat storyboard (slice bible §6, round 4) is the shape of a careful run; times are approximate.

1. Step outside, meet Lira. 18:30–18:45.
2. Preparation: at least one contact. 18:45–20:30.
3. Departure at the safehouse — the restart point. About 20:30.
4. The way in: public or service. 20:30–22:30.
5. The locker: six live seconds, optionally the manifest (duration trial `OPEN-INT-001`). About 21:30–22:30.
6. If seen: pursuit, interception, hiding. As it happens.
7. Back to Lira, the credential. About 22:30–23:15.
8. Validation before midnight, debrief, Continue or End. About 23:15–24:00.

Round 7 (`GDR-MIS-012`) refines beats 7–8: Lira's debrief scene happens at the handoff in beat 7, and beat 8 ends with the demo end card and `End demo` / `Stay in the quarter`.

## Starting state

- Map: outdoor Level 0 Tokyo district.
- Location: inside the authored safehouse boundary.
- Time: 18:30.
- Network: `Clear`.
- Hidzu Corporation concern/recognition: none.
- Paranoia: 0 — the Calm tier, full ability set lit.
- Mission: not yet accepted.
- Known locations: safehouse and Lira meeting point.
- Known devices: none unless physically visible from the starting context.
- Save: a new autosave is created after cover-select and Level 0 initialization.
- George: available as the recovered private AR orb and limited to opening context and controls.

## 1. Cover-select

New Game opens cover-select before the world begins.

- Four authored covers of the one protagonist are presented with names and one-paragraph fictions.
- The Level 0 playable cover is social-forward; the other three render honestly as disabled future selections.
- Each cover lists its three starting abilities with plain-language meanings and `fragile`/`hardened` tags.
- No number appears anywhere in the flow; there is nothing to allocate and nothing to type.
- Confirmation shows the cover summary and creates the Level 0 run in seconds.

There is no numeric allocation, free-text naming, class, package, perk tree, loadout selection, faction alignment, or weapon selection.

## 2. Safehouse opening

The player begins inside a clearly readable safehouse boundary at 18:30.

- George identifies the immediate objective: leave the safehouse and meet Lira.
- George states that the current goal is passage to Miami to investigate the protagonist's father and Cold Iron; he does not claim that Hidzu Corporation has already flagged the protagonist.
- Contextual onboarding teaches click-to-move, WASD, interaction, pause ownership, and George access without a separate tutorial screen.
- The safehouse exposes rest, safe waiting, Character, dossier, George consultation, and the outbound terminal. Transit validation is visible but unavailable until Lira supplies the credential.
- The player may inspect these actions before departure; unavailable actions explain why.
- The safehouse is a building: the street door of the corner building beside the crossing (`GDR-SAFE-003`). The evening starts at that door; pressing E there takes the hero inside, to the safehouse screen with every safehouse action. There is no walkable interior map. The door's reach, world collision, surveillance behavior, and action availability must agree.

## 3. Lira briefing

Lira is a Filipina nurse of the unregistered clinic (`GDR-SET-008`); she waits by the crossing lamp, on the sidewalk (`GDR-SET-009`). A year ago she stitched the protagonist’s hand at the clinic, and she controls one seat on the clinic supplier’s cargo route toward Miami (`GDR-SET-011`). She is available all evening (`GDR-TIME-007`).

Lira explains:

- Hidzu Corporation seized medical supplies intended for vulnerable people;
- the supplies are held at a nearby Hidzu Corporation logistics site;
- the public delivery check runs only between 21:00 and 22:00;
- the service side opens only after curfew;
- curfew begins at 22:00;
- outbound transit must be validated before midnight;
- successful return earns passage toward Miami.

The player explicitly accepts the operation. The conversation records exact choices but does not choose a class, grant arbitrary rewards, or start combat.

## 4. Preparation

At least one of the two preparation contacts is required (`GDR-MIS-011`). The courier's delivery protocol is the only key to the public check; Naila's camera map is the only key that reveals the service gap. Choosing a contact is choosing a route. Abilities strengthen a route (Steady Voice, Terminal Craft) but never replace a contact. A first conversation with a contact costs 15 world minutes, plus 5 Paranoia if the protagonist is directly observed (`GDR-PAR-010`).

Both contacts remain reachable before and after mission acceptance until they leave: the courier at 21:30, Naila at 22:00 (`GDR-TIME-007`). A contact who leaves walks away in the world — the courier takes the trolley round the corner, Naila walks to the stop and disappears behind it (F0 §7) — and facts learned earlier remain.

The contacts are people the system does not see (`GDR-SET-008`).

### Naila

- An Indonesian former technical intern who cabled HIDZU cameras and lost her status when the programme ended (`GDR-SET-008`); she stands at the stop board (`GDR-SET-009`).
- Explains the local camera network topology.
- Her camera map is the only key that reveals the service gap and the camera terminal, from 22:00 (`GDR-MIS-011`, `GDR-TIME-007`).
- Identifies the camera-loop terminal relationship.
- Provides the `Naila warning` state in the Cold Iron evidence chain; that warning guarantees recognition if the player later inspects the manifest.
- Does not remotely hack devices or grant a generic bonus.

### The courier: Ban

- Ban Kenta, shown as Ban: a Japanese insider and independent service courier who carried the clinic’s shipment on the day it was seized (`GDR-SET-010`); works at the service entrance with a trolley (`GDR-SET-009`). Internal IDs keep `brant`; only visible names change.
- The courier's delivery protocol is the only key to the public check: 21:00–22:00, 10 world minutes, in view of the post (`GDR-MIS-011`).
- Explains delivery behavior and service timing.
- Identifies the most credible public delivery window and expected civilian behavior.
- Improves objective precision and blending clarity.
- Does not grant a disguise item, reputation, or arbitrary buff.

The mission is completable after consulting one or both contacts. With neither there is no way in: the guard does not let the protagonist through, and the service gap is not shown (`GDR-MIS-011`).

The mechanical order is fixed—briefing and preparation precede the immutable `OperationAttemptBaseline`. The requester-approved [[32 GET-205 Reference-Native Layout Contract]] fixes the v6 physical seed for the safehouse, Lira, Naila, Ban, and departure anchors; the player may visit either or both contacts without forced backtracking. Implementation may not move those anchors, except the Block 1 places of `GDR-SET-009` (Lira moves to the sidewalk by the crossing lamp), or create the baseline before preparation is complete.

## 5. Two primary timings

### Dusk/public route

- The public gate check runs only 21:00–22:00 and only with the courier's protocol; it takes 10 world minutes in view of the post (`GDR-MIS-011`, `GDR-TIME-007`).
- Uses the public delivery entrance and authored civilian/service activity.
- Emphasizes observation, dialogue, credible behavior, and social blending.
- The courier's facts identify the safest window and expected conduct.
- Ordinary visibility in public camera coverage is harmless while the network is `Clear`; concern begins only when a camera or Needle observes a declared rule break.
- At 18:45, the transit shelter/public queue is credibly populated within its visible seated and standing capacity. Café blending lasts until 22:00 and stop-queue blending until 23:30 (`GDR-TIME-007`).

### Curfew/service route

- The service gap and camera terminal open only from 22:00 and only with Naila's camera map (`GDR-MIS-011`, `GDR-TIME-007`).
- Uses the service alley and discrete hiding positions.
- Emphasizes camera timing, terminal use, the verifier drone, hiding, and last-known-position escape.
- Naila's facts clarify the connected terminal and network layout.
- Being outside the safehouse at curfew onset adds 5 Paranoia once; there is no other passive gain (`GDR-PAR-010`). From 22:00 Needle patrols and the yard patrol circuit shortens from 90 s to 60 s (`GDR-TIME-007`).

Both routes exist, and each needs its contact's key: without the courier's protocol the gate takes nothing; without Naila's camera map the service gap stays hidden (`GDR-MIS-011`). Waiting, covers, and abilities never replace the key.

## 6. Movement and observation

- The protagonist only walks; there is no quiet step (`GDR-MOV-006`).
- Click-to-move is direct movement toward the selected point, not A*.
- WASD is a fully supported equivalent input.
- A new click or keyboard direction immediately replaces the prior movement intent.
- Collision sliding keeps wall and corner movement natural.
- The game never chooses the safest route or steers around threats.
- Invalid destinations provide a short reason and a reachable marker where appropriate.
- Returning focus from any HUD or overlay never consumes a sacrificial movement click.
- Observation is a full pause. The player may pan and inspect known devices, coverage, entrances, contacts, hiding/blending positions, objectives, facts, and one authored George prompt.
- In normal play, discovered camera risk is readable only through subtle status light, IR glint, and restrained authored wet-pavement reflections. Observation shows the exact discovered coverage from the same device state and geometry.
- Observation cannot move the protagonist, operate a device, or change state.

## 7. Surveillance network

All Hidzu Corporation cameras and the single patrol drone share one network with three player-facing states:

1. `Clear`
2. `Suspicious`
3. `Pursuit`

### Clear

- No confirmed concern.
- Known cameras remain on the minimap.
- Ordinary public visibility creates no concern or Paranoia.
- Concern requires visibility plus one observed rule break: restricted-area breach, protected interaction, medkit removal, failed verification, or detected camera-feed change.
- Returning fully to `Clear` resets recognition; later ordinary public visibility is harmless until another observed rule break.

### Suspicious

- Stores source and last-known position.
- Intensifies nearby camera attention.
- May dispatch the verifier drone.
- Raises Paranoia from a communicated cause.
- Remains recoverable by breaking observation and entering a credible authored hiding or blending context.

### Pursuit

- Begins after continued valid visibility paired with active rule-break evidence, failed verification, or Needle verification. Pursuit start adds 10 Paranoia (`GDR-PAR-010`).
- Searches last-known positions rather than reading true coordinates.
- Requires line-of-sight break, direction change, and an authored hiding or blending recovery.
- Returns to `Suspicious` before `Clear` after a successful escape.

Rendered camera coverage and detection use the same geometry. Ordinary solid geometry and occlusion create blind spots; no special off-grid zone or privacy layer exists. No device detects through solid geometry.

## 8. Cameras, terminal, and drone

- Every camera has readable facing, sweep, coverage, and current network state.
- Discovered coverage is subtly visible and strengthened in observation.
- Unknown cameras are not revealed by opening observation or the minimap.
- Level 0 has one connected camera set. It can be avoided or temporarily looped only through its connected terminal, and the loop action is usable once per attempt. The terminal opens only from 22:00 and only with Naila's camera map (`GDR-TIME-007`).
- Systems enables the loop action.
- Weak OpSec leaves a trace and may move the network to `Suspicious` despite a successful loop.
- The active loop may expire, but its `clean` or `traced` history persists until Restart Attempt; the group cannot return to `unused` during the same attempt.
- A loop cannot open doors, erase identity, disable the district, or affect unrelated devices.
- Exactly one unarmed verifier drone, player-facing name `Needle`, flies from 22:00 (`GDR-TIME-007`), follows one authored patrol, and verifies Suspicious events at last-known positions and hiding areas. Its verification of the protagonist adds 5 Paranoia (`GDR-PAR-010`).
- Needle has a recognizable hum plus distinct approach and verification warnings.
- Needle's visible lamp is warm-white or restrained amber during neutral patrol, crimson only during active verification or Pursuit, and returns to neutral when that state ends.
- The drone cannot be fought, looted, or disabled by a fantasy gadget.
- Civilians may glance or shift slightly in response to visible camera attention, Needle, or visible player behavior; at Shaken and above, people within 6 units glance at the passing protagonist for 1.5 s (`GDR-PAR-011`). They never know hidden network state and never report the player.

## 9. Hiding and blending

Hiding uses discrete authored physical contexts such as service recesses, stair shadows, maintenance bays, and transit structures. Blending uses authored social contexts such as delivery activity, waiting civilians, or a public queue.

- Darkness alone is not a universal hiding state.
- A hiding context cannot be entered while directly observed.
- A blending context requires behavior credible for that context.
- `blend.public_queue` is the transit shelter. Its exact authored bench capacity is two or three visible seats with a separate standing capacity; runtime population never exceeds either envelope or claims an unavailable seat. It blends until 23:30; the café blends until 22:00 (`GDR-TIME-007`).
- Each unavailable state explains why it cannot currently be used.
- Successful recovery is earned through timing and state change, not an invisible cooldown while standing anywhere.

Level 0 authors exactly one pedestrian verification-lane commitment: the public check, open 21:00–22:00, 10 world minutes in view of the post, passed only with the courier's delivery protocol (`GDR-MIS-011`, `GDR-TIME-007`). Queue rails, floor arrows, and an eye-height illuminated instruction panel explain direction and incomplete-processing consequence before entry. A protagonist holding the protocol receives the exact previewed verdict. Leaving after commitment but before completion creates the previewed `Suspicious` incomplete-verification event and never instant capture. It must not read as a vehicle checkpoint.

## 10. Medkit cache and optional manifest

- The cache-locker terminal communicates its single function before use.
- The medkits require explicit interaction and become a mission object, not a managed inventory stack.
- The nearby manifest is optional and uses the explicit `ColdIronEvidenceState` chain: `unknown → naila_warning → manifest_recognized → manifest_copied`.
- Naila's warning guarantees recognition of its Cold Iron significance; without the warning, the authored recognition gate is previewed with its verdict and exact reason.
- Recognition never copies the manifest automatically. Copying is a separate explicit interaction that advances the clock by exactly five world minutes and requires no additional check.
- Failure to recognize the connection changes only evidence and future understanding; it never blocks medkit recovery.
- Copied evidence updates the dossier, George, Lira's debrief, the outcome ledger, and the future Miami handoff. The general `FactLedger` remains binary and does not gain universal rumor/confirmed/leverage grades.

## 11. Interception and noncombat consequence

Level 0 contains no tactical combat mode.

When intercepted, the player receives a short deterministic confrontation with two answers (`GDR-DLG-005`). Options appear only when supported by held lit abilities, facts, and fiction. The authored gate families are social, insight, composure, evasion, and physical escape.

- Interception adds 10 Paranoia; a forced breakaway costs 20 Paranoia and 10 world minutes; a second unsupported breakaway is capture (`GDR-PAR-010`, `GDR-TIME-008`).
- Requirements and likely costs are visible before selection.
- Success may cost Paranoia, time, or a named consequence.
- Every nonterminal failure commits a declared worse-but-real path through time, Paranoia, position, access, or network state. Only the final failed capture-escape gate may end the attempt.
- There is no attack grid, weapon selection, enemy HP loop, AutoBattle, EMP, takedown ability, or magical gadget.

## 12. Return, transit, and debrief

1. Leave the logistics site.
2. Resolve any Suspicious or Pursuit state.
3. Explicitly return the medkits to Lira.
4. Play Lira's debrief scene; her line varies by outcome — clean, chase, or Cold Iron copy (`GDR-MIS-012`).
5. Receive the outbound transit credential.
6. Return to the safehouse.
7. Use the outbound terminal before midnight.
8. See the demo end card: the board confirms the route, one George line, and a one-line summary (`GDR-MIS-012`).
9. Choose `Stay in the quarter` or `End demo`.

If midnight arrives after step 3 and before step 7, the bittersweet ending plays: Lira's scene, not a failure, with restart from departure and `End demo` (`GDR-MIS-012`; slice bible §9).

Once the medkits are returned and transit is valid, the operation deadline can no longer fail the completed run. Stay in the quarter does not load Miami or create additional Level 0 missions.

Lira's debrief line, the end-card summary, and the dossier are deterministic readings of the outcome ledger. The summary line covers time margin, route, contact, peak Paranoia, interceptions, and Cold Iron (slice bible §9); Paranoia appears as a tier, never a number (`GDR-PAR-011`). The ledger distinguishes contacts consulted or skipped; dusk or curfew timing; camera set unused, active, clean, or traced; peak network state; Needle verification; successful hiding or blending; interception; the peak Paranoia tier; Cold Iron evidence state; medkit return; transit validation; and deadline margin. Missing ledger evidence produces omission or an explicit unknown—not invented praise, blame, or narration.

## 13. Paranoia and recovery

There is no Health meter. The single condition resource is Paranoia; authored physical consequences cost world minutes, raise Paranoia, or end in capture (`GDR-HLT-004`).

- Internal range 0–100; always named `Paranoia`; presented in the dock's protagonist card as one continuous bar at the exact value with ticks at 40/70/90 and the tier name, with the next-threshold hint on the tier name, never as a number (`GDR-UI-008`, `GDR-PAR-011`).
- Calm (0–39): full ability set lit.
- Uneasy (40–69): every `fragile` ability locks, including Steady Voice and Spot Patterns, each naming the tier as its reason; a blue edge vignette and a 60 bpm heartbeat (`GDR-PAR-011`).
- Shaken (70–89): locks persist and `hardened` abilities hold; a denser vignette, 90 bpm, people within 6 units glance at the protagonist for 1.5 s, and George's stage lines (`GDR-TIME-006`) keep only their first sentence; no other George line is shortened (`GDR-PAR-011`).
- Breaking (90–99): locks persist; a tunnel vignette and 120 bpm (`GDR-PAR-011`).
- Pursuit adds a red edge pulse at any tier (`GDR-PAR-011`).
- 100: breakdown — the protagonist stages a surrender, freeze, or bolt and the attempt ends (`failure.breakdown`).
- Sources (`GDR-PAR-010`): a contact conversation while directly observed +5; seen in a restricted zone +2 per second; pursuit start +10; interception +10; forced breakaway +20 and 10 world minutes; curfew onset while outside the safehouse +5 once; Needle verification of the protagonist +5.
- There is no other passive gain or decay; Paranoia does not decay while walking or waiting outside.
- Safehouse rest removes 15 and advances time 30 minutes (`GDR-TIME-009`).
- Vending-machine coffee on Transit Road and the shrine near the Market Ring/Outer Space junction each cost ten world minutes, remove ten Paranoia, and work once per attempt.
- Hiding until a pursuit ends gives the one-time −5 of `GDR-PAR-007` for the first difficult escape; any further hiding relief is `OPEN-PAR-002` (`GDR-PAR-010`). Dialogue does not remove Paranoia.
- George warns once per attempt at the first entry into Uneasy, Shaken, and Breaking.
- Paranoia never shows false information (`GDR-PAR-011`).

Every change communicates its source; deltas appear only on cost chips and in George's lines, and the value is never printed (`GDR-PAR-011`).

## 14. Time and safehouse

- Start: 18:30.
- Normal exploration rate: 30×.
- Curfew: 22:00.
- Two resources: time (18:30–24:00, never recovered) and Paranoia (0–100). A choice that costs neither is a design defect (`GDR-TIME-005`).
- Four stages: Evening 18:30–21:00, Delivery window 21:00–22:00, Curfew 22:00–23:30, Last train 23:30–24:00; 24:00 ends the route. 21:00, 22:00, and 23:30 each play a stage moment (simulation pauses, chime, full-width banner with time, name, a Japanese line, and "what changed" chips). An evening timeline with a countdown to the next boundary replaces the corner clock. Street PA announcements run at 20:30, 20:50, 21:00, 21:30, 21:50, 22:00, 23:00, 23:20, 23:30, and 23:50, at most one per time jump. A tick runs through the last ten world minutes before 21:00, 22:00, 23:30, and 24:00. Boundaries are detected by minute crossing, so a jump inside an action never loses one (`GDR-TIME-006`; exact values in F0 §5–6).
- Idempotent street changes occur at 21:00, 21:30, 22:00, and 23:30 through PA announcements, shutters, thinning crowds, lighting, and the last-train cadence. Each boundary fires once even across pause, save, and restoration.
- Timetable (`GDR-TIME-007`):

| Who or what | Evening 18:30–21:00 | Delivery window 21:00–22:00 | Curfew 22:00–23:30 | Last train 23:30–24:00 |
|---|---|---|---|---|
| Lira, crossing corner | Yes | Yes | Yes | Yes |
| Courier Ban, service entrance | Yes | Until 21:30 | No | No |
| Naila, stop board | Yes | Yes | No | No |
| Café blending | Yes | Yes | Closed | Closed |
| Stop-queue blending | Yes | Yes | Yes | No |
| HIDZU post, public check | Closed | Open, needs the courier's protocol | Closed | Closed |
| Service gap and camera terminal | Not shown | Not shown | Open, needs Naila's camera map | Open, needs Naila's camera map |
| Patrol circuit around the yard | 90 s | 90 s | 60 s | 60 s |
| Needle drone | No | No | Yes | Yes |
| Safehouse rest and research | Yes | Yes | Yes | Yes |

- The same transit-shelter camera proves the schedule contrast at 18:45, during curfew, and after 23:30, when the queue is gone (`GDR-TIME-007`). Environment plates remain people-free; all occupants are runtime-owned.
- Recurring world screens keep one job each: transit departures/civic time, verification procedure/verdict/manual review, and a two-line normal-zoom Hidzu Corporation sector advisory derived only from eligible known state.
- 00:00 closes the route: a failure if the medkits have not been returned; the bittersweet ending if they have been returned but transit is not validated (`GDR-MIS-012`).
- Dialogue, menus, Character, dossier, observation, terminals, debrief, completion, and failure pause time and autonomous simulation.
- Safe waiting advances in confirmed 30-minute steps.
- Recovery rest advances 30 minutes and removes 15 Paranoia (`GDR-TIME-009`).
- The safehouse is the autosave point, planning hub, recovery location, research location, George consultation point, and outbound terminal location.
- Research converts a declared fact into one new ability for 30 world minutes, once per option (`GDR-RPG-010`, `GDR-RPG-011`); whether it consumes the source fact is `OPEN-ABL-002`.
- Balance targets (`GDR-TIME-008`): the demo lasts about 20 minutes. A careful public run ends 23:00–23:15 with Paranoia 15–30 and a peak under 40; a careful service run ends 23:25–23:45 with Paranoia 25–40; a sloppy run (both contacts, both research options, chase, interception, breakaway, rest) ends 23:45–23:59 with a peak of 60–80; a second unsupported breakaway is capture. These four runs are automated reducer tests built from the frozen model `docs/specs/block-1/tools/balance_model.py`.
- Before operation departure, George reads back the actual departure time, contacts consulted or skipped, the Paranoia tier, held abilities, and exactly what Restart Attempt will restore. The player then confirms or cancels.
- Exact safehouse entry and action availability while directly observed, `Suspicious`, or `Pursuit` is blocked by `OPEN-SAFE-001`. Crossing the boundary may never be implemented as an undocumented surveillance reset.

## 15. Deterministic gates

Every gate declares its context, ability path, fact path, costed path, lock interaction, success, and fail-forward result.

A gate passes when the player holds the designated lit ability or the designated fact, or accepts its declared costed path (`GDR-RPG-009`).

- No random roll and no arithmetic anywhere.
- Before every choice, the verdict is visible as met or not met with its exact reason — the missing ability, the locking tier, the missing fact, or the cost.
- Locked options remain visible with the exact reason.
- Resolution explains which ability, fact, tier, or cost caused the result; preview and result use the identical verdict.
- Every authored gate keeps at least two real solutions; every nonfatal catalog entry declares and applies a real fail-forward effect.
- A fact may reveal, clarify, unlock, or guarantee only a designated authored outcome; facts are not generic currency.
- Route entry is keyed by a contact, not by a gate choice: the public check needs the courier's protocol and the service gap needs Naila's camera map; abilities strengthen a route but never replace the key (`GDR-MIS-011`).
- Every `fragile` ability locks at Uneasy (`GDR-PAR-011`). The exact gate catalog and ability mapping remain acceptance decisions under `OPEN-ABL-001`. Only its recorded recommendation may be used as reversible provisional authored data until accepted.

## 16. Failure and Restart Attempt

The run fails when:

- Paranoia reaches 100 and the protagonist breaks down — staging a surrender, freeze, or bolt (`failure.breakdown`);
- the player is captured after an authored confrontation failure; a second unsupported breakaway is capture (`GDR-TIME-008`);
- midnight arrives before the medkits are returned to Lira.

Medicine returned but validation missed by midnight is the bittersweet ending, not a failure (`GDR-MIS-012`).

Every failure plays a short authored scene, and George names the exact cause (`GDR-MIS-012`). Midnight failure names the unfinished medkit return and never claims capture. Breakdown stages its surrender and remains simple, factual, and evidence-limited. Capture keeps the evidence-limited Hidzu Corporation incident report and map of `GDR-FAIL-001`, built only from real sightings, detected tampering, Needle verification, and capture evidence, with unseen route gaps disconnected; it opens after the capture scene as a secondary “What they saw” card on one button (`GDR-FAIL-002`).

Each failure offers **Restart from departure · HH:MM** / **Заново з виходу · HH:MM**, where HH:MM is the saved departure time (`GDR-SAFE-002`), only when a compatible `OperationAttemptBaseline` exists. `restartAttempt` restores the deterministic departure state recorded after George's readback and explicit confirmation; `restart_attempt_confirmation` owns that pause surface. New Game clears all Level 0 state. The Level 0 persistence schema is bumped, and stale development saves using the retired contract are rejected explicitly rather than partially migrated.

## 17. HUD and information

Top centre holds the evening timeline with the clock, surveillance state, and countdown; nothing sits top right. The persistent bottom dock follows the May 2026 structure in the current palette: a rounded dark-glass dock 186 of 1080 pixels tall with four cards 1.2/1/1.05/1.05; the world is not visible under it (`GDR-UI-008`):

1. district minimap (buildings, known places and cameras, no routes);
2. protagonist (cover, the Paranoia bar with its tier name, abilities, Character);
3. George (cyan orb and message card);
4. current step (five-step progress); safehouse actions live inside the safehouse (`GDR-SAFE-003`).

Below 0.8 scale the HUD uses compact mode. Stage moments, the PA strip, and the Paranoia vignette follow `GDR-TIME-006` and `GDR-PAR-011`. Blue is the base, Paranoia, system and buttons; amber marks only the current step, time, and action cost; red means danger; cyan is George and city screens only (`GDR-UI-007`).

The slider is read-only and never becomes a player control. Ability states are always visible in the protagonist lane. The map reveals only known information. The current-step and George lanes remain separate. The current step is one deterministic function with five steps, read by both the dock lane and the amber world target (`GDR-UI-010`; rows in [[91 Quests & Objectives]]). World labels share the HUD style, and places are marked by labels and objects, never by rings on the asphalt (`GDR-UI-009`). George uses the canonical orb in both HUD and near-character forms and has one live authored sentence or prompt, not a generic chat box or human portrait bust. George always explains why he lacks useful information; silence is never hidden gameplay information, and Level 0 gives him no personal desire or deletion arc. Dialogue, Character, dossier, feed, debrief, failure, and completion overlays share one visual language and pause simulation.

## 18. World and presentation

- One dense reference-native outdoor Tokyo mission neighborhood: life street up-left, controlled HIDZU street up-right, a real gate and tower, safehouse approach, logistics depth beyond the gate, and one service/sneak bypass. [[32 GET-205 Reference-Native Layout Contract]] preserves that mission grammar while v8 regenerates exact streets, anchors, collision, probes, and camera from an accepted live greybox.
- Full outer loop target: two to three minutes.
- Normal play uses a close street-first frame with approved reference proportions and preserved HUD/world balance; maximum manual zoom-out reaches a coherent complete-neighborhood overview without exposing a world edge. `GDR-ART-023` permits new camera registration; `GDR-SUP-006` preserves distinct camera roles rather than compact constants.
- Runtime projection: 64×32, 2:1 isometric.
- After live layout lock, the requester-owned Neo Tokyo 2 pack is recomposed from named source assets in one Blender 5.0.1 derivative. Every v8 production parcel visibly uses real modeled source geometry with parcel-complete provenance; camera-visible procedural envelopes, generated facades, painted-window shells, and provenance-only claims cannot substitute for architecture. Project-authored gap fills are limited to declared public-realm, building-identity, navigation, surveillance, human-scale, and civic-atmosphere needs. The approved AI-assisted concept guides composition, camera, and value but never substitutes for production geometry.
- The locked blend's value/massing/proportion/source relationship is authoritative, but its AI-generated rooftop garnish and baked figures are not. Production roofs may be quieter; every retained prop has named Neo Tokyo 2 or project-authored gameplay/public-realm provenance.
- Roads, sidewalks, curbs, alleys, crossings, entrances, public activity, hiding, and surveillance form the district.
- The city is Japanese: guards, patrol, café, stop, and passers-by are Japanese residents, and signage is Japanese with English. The contacts are people the system does not see. Wardrobe follows the near-future Tokyo rules of the block-1 plan §8: layered coats, clear umbrellas, some masks, a HIDZU badge with a cyan strip for recognised residents and none for Lira and Naila, keibiin uniforms for security (`GDR-SET-008`).
- The block is a quiet evening with six to eight people in view, each with a place and a job: Lira by the crossing lamp, Naila at the stop board, the courier at the service entrance with a trolley, a guard facing the street, a patrol circling the yard, two or three residents at the café and on the stop bench, and an occasional passer-by on sidewalks only. A café with an awning, tables, and planters sits on the left plaza; greenery is planters and a few trees. The eight block laws of slice bible §1 apply (`GDR-SET-009`).
- Stable traversal IDs keep localized player-facing names: `loop.public-contact` = **Transit Road**, `loop.logistics-service` = **Market Ring**, and `loop.outer-escape` = **Outer Space**.
- Authored threshold ambience comes from a Transit Road restaurant, Market Ring workshop, and safehouse-side apartment.
- Actors sample authored light regions at the foot anchor and ease a subtle semantic amber/cyan tint. This is presentation-only and never changes detection or movement.
- No decorative clutter.
- Graphic surveillance noir: readable midtones, strong ink silhouettes, cold institutional surfaces, sodium practical light, restrained cyan technology, crimson danger, and no fantasy-Neo styling.
- The accepted Blender master owns detailed visible geometry after its source/render gate. Collision, occlusion, entrances, device/context anchors, and runtime interaction must be back-propagated to agree with that geometry before live acceptance.

## 19. Completion acceptance

Acceptance requires normal-control proof at 1280×720, 1440×900, and 1920×1080 for:

- both routes: the public check with the courier's protocol and the service gap with Naila's camera map;
- each contact alone, both contacts, and neither contact (no way in, `GDR-MIS-011`);
- every row of the current step in English and Ukrainian (`GDR-UI-010`);
- the four balance runs of `GDR-TIME-008`;
- fact-guaranteed, check-recognized, and missed manifest;
- all four Cold Iron evidence states and the explicit five-world-minute copy action;
- Clear, Suspicious recovery, Pursuit escape, and drone verification;
- harmless ordinary public observation, every declared rule-break source, solid-geometry blind spots, one camera-set use, persistent clean/traced history, Clear recognition reset, Needle warnings, and presentation-only civilian reactions;
- the pedestrian verification lane's readable instruction, valid pass, manual-review state, and premature-exit `Suspicious` result without vehicle framing or instant capture;
- Needle's neutral amber/warm-white state, crimson verification/Pursuit state, and return to neutral;
- same-camera transit-shelter population at 18:45, during curfew, and after 23:30 with exact visible seated/standing capacity and runtime-owned people;
- the stage moments at 21:00, 22:00, and 23:30, the PA schedule, the tick, and every timetable change, including boundaries crossed inside an action (`GDR-TIME-006`, `GDR-TIME-007`);
- transit, verification, and sector-advisory display roles at normal zoom in both languages, including truthful empty/error state and no hidden-fact leak;
- both one-use grounding actions, the one difficult-escape relief, one George announcement at each first tier entry, and all four idempotent street-clock boundaries;
- breakdown, capture, and midnight failure scenes with George's cause line, plus **Restart from departure · HH:MM**;
- the bittersweet ending, Lira's three debrief variants, and the demo end card (`GDR-MIS-012`);
- capture reports with disconnected unseen gaps (a secondary card after the scene, `GDR-FAIL-002`) and cause-specific deadline/breakdown endings;
- cover-select with three disabled covers, Character screen, deterministic gates, tier locks, research, dossier, dialogue, debrief, and both languages;
- preview/result verdict parity, at least two proven solutions per authored gate, and a real fail-forward result for every nonterminal failed gate;
- the three named routes, three ambient sound locations, and actor tint transitions;
- no debug-only completion, automatic pickup, teleport, direct state mutation, console/page/save/objective error, visual corruption, fantasy presentation, or oversized HUD.

The exact action/expected-state cases live in [[13 Level 0 Content and State Matrix]].
