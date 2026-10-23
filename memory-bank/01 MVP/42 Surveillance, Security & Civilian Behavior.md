---
status: MVP
type: system-specification
tags: [surveillance, security, civilians, drone]
canonical: true
---

# Surveillance, Security & Civilian Behavior

## 1. Player fantasy and purpose

The player survives a visible but fallible institutional network by understanding who and what can see an actual rule break, controlling what the network last knew, and behaving credibly in public space. Ordinary public visibility is harmless while `Clear`. Cameras, human security, civilians, and the named verifier drone Needle create recoverable pressure rather than omniscient pursuit or a combat encounter. This implements `GDR-SUR-001` through `GDR-SUR-013`, `GDR-CIV-001`, `GDR-CIV-002` (`GDR-CIV-003` counts superseded by `GDR-SET-009`), `GDR-STL-001` through `GDR-STL-003`, and `GDR-ESC-001` through `GDR-ESC-002`, with the Block 1 street of `GDR-SET-009`, the systems timetable of `GDR-TIME-007`, the contact keys of `GDR-MIS-011`, and the surveillance Paranoia sources of `GDR-PAR-010`.

## 2. Player-visible verbs

- Observe camera facing, sweep, coverage, and current network state after discovery.
- Read authored human-security positions, verification behavior, and public activity.
- Time the patrol's circuit of the yard: 90 s before 22:00, 60 s after (`GDR-TIME-007`).
- Pass the public gate check during the Delivery window with the courier's protocol, or from 22:00 use the service gap and camera terminal revealed by Naila's camera map (`GDR-MIS-011`).
- Avoid observation or use a connected terminal to attempt a temporary camera loop.
- Break line of sight, change direction, and enter an eligible authored hiding or blending context.
- Behave credibly within delivery activity, the café until 22:00, or the stop queue until 23:30 (`GDR-TIME-007`).
- Read the pedestrian verification lane's queue direction, posted commitment rule, and current procedure/verdict state before entering it.
- Respond to Needle's authored hum, approach warning, and verification warning from 22:00.
- Resolve an authored interception through one of its two answers (`GDR-DLG-005`), each a supported social, composure, evasion, or physical escape option.

## 3. Starting state and prerequisites

- The Level 0 surveillance network begins `Clear`.
- Hidzu Corporation has no recognition or concern about the protagonist at the start; ordinary public camera visibility alone cannot change that.
- No camera is known unless it is physically visible from the starting context or revealed by an approved fact.
- The protagonist begins in the safehouse boundary, outside active operation pursuit, with Paranoia `0`.
- The district contains exactly one unarmed patrol drone, on patrol only from 22:00 (`GDR-TIME-007`). History, superseded by `GDR-SET-009`: during the GET-205 v6 visual rebuild, the presentation contained exactly one static public restricted-area guard, no static service-entrance guard, exactly three capacity-bound transit passengers, and exactly two seated café patrons, on T5 anchors/slots from [[32 GET-205 Reference-Native Layout Contract]]. Its no-random-allocation staging rule still holds (`GDR-SET-009`). Later delivery population, broader human-security/civilian behavior, schedules, camera geometry, and placements remain unresolved by `OPEN-SEC-001`, `OPEN-CIV-001`, and `OPEN-LAYOUT-003` for GET-208.
- Block 1 stages a quiet evening with six to eight people in view, each with a place and a job (`GDR-SET-009`): Lira by the crossing lamp, Naila at the stop board, the courier at the service entrance with a trolley, a guard facing the street, a patrol circling the yard, two or three residents at the café and on the stop bench, and an occasional passer-by on sidewalks only. A café with an awning, tables, and planters sits on the left plaza. Guards, patrol, café, stop, and passers-by are Japanese residents; security wears keibiin uniforms (`GDR-SET-008`). The courier is Ban Kenta, shown as Ban (`GDR-SET-010`). Exact schedules and counts per stage remain `OPEN-CIV-001`; human security beyond one gate guard and one patrol remains `OPEN-SEC-001`.
- Camera looping requires the connected terminal and the designated technical ability; the terminal is available only from 22:00 and only with Naila's camera map, and with the map always known the loop is clean (`GDR-TIME-007`, `GDR-MIS-011`, `GDR-SUR-014`). Hiding and blending require authored contexts and their declared eligibility rules.
- Safehouse entry and action behavior under direct observation, `Suspicious`, or `Pursuit` remains an acceptance decision under `OPEN-SAFE-001`; its recorded recommendation may be implemented provisionally, but the network cannot gain an undocumented boundary reset.

## 4. Complete happy-path behavior

1. The player discovers a camera, public group, security presence, entrance, or context through sight, contact information, or authored observation.
2. The world and knowledge surfaces show only the information legitimately discovered, using the same camera geometry that detection uses.
3. On the public timing, the player reads delivery activity and the transit-shelter queue, including whether its visible seated/standing capacity still permits blending, and passes the public check during the Delivery window with the courier's protocol. On the curfew/service timing, the player times camera coverage, the 60 s patrol circuit, Needle, and discrete hiding positions, and uses the service gap revealed by Naila's camera map (`GDR-TIME-007`, `GDR-MIS-011`).
4. A technical player may operate the connected terminal once per attempt. The designated technical ability enables a temporary loop; the supporting operational fact determines whether the persistent camera-group history becomes `clean` or `traced` after the active effect expires.
5. If a camera or Needle sees a declared rule break and concern reaches `Suspicious`, the game identifies both the observation and rule-break source, the last-known position, and the Paranoia cause. The player breaks observation and reaches a credible hiding or blending context.
6. If identity becomes confirmed, the network enters `Pursuit`. The player breaks sight, changes direction, and recovers through an authored context while cameras, security, and the drone search last-known evidence rather than true coordinates.
7. Successful Pursuit recovery returns through `Suspicious` before `Clear`. An interception, if reached, resolves through visible deterministic choices rather than combat.

## 5. State model and transitions

| From | Authored trigger | To | Required retained state |
|---|---|---|---|
| `Clear` | Valid camera/Needle visibility plus observed restricted-area breach, protected interaction, medkit removal, failed verification, or detected camera-feed change | `Suspicious` | `ObservationEvidence`, `SurveillanceRuleBreakEvidence`, last-known position, time |
| `Suspicious` | Credible unobserved recovery completes | `Clear` | Cleared source plus retained attempt history; recognition reset |
| `Suspicious` | Continued valid visibility paired with active rule-break evidence, failed verification, or Needle verification | `Pursuit` | Confirmed typed source, last-known position, time/confidence |
| `Pursuit` | Sight breaks but search is unresolved | `Pursuit` | Last-known evidence; update only when observed |
| `Pursuit` | Authored hiding or blending recovery succeeds | `Suspicious` | True position cleared; last-known history retained |
| Any | A valid observer sees a detected camera-feed change after the one-use loop | At least `Suspicious` | Raw observation, terminal source, typed rule break, and camera-group `traced` history |

The network never jumps directly from `Clear` to capture. Capture can occur only through the final failed capture-escape after valid evidence-driven escalation. The network never transitions from hidden true coordinates or through solid geometry.

## 6. Rules and tuning values

- All Hidzu Corporation cameras and the single verifier drone share the three player-facing states `Clear`, `Suspicious`, and `Pursuit`.
- Raw `ObservationEvidence` is geometry truth. Concern and surveillance Paranoia require both valid visibility and typed `SurveillanceRuleBreakEvidence`; public visibility without a rule break has no state/resource effect.
- Cameras and drone share truthful last-known evidence, not live protagonist coordinates.
- Rendered camera coverage and detection use identical geometry and respect solid occlusion. Normal geometry creates blind spots; no special off-grid zone exists.
- Every camera has readable facing, sweep, coverage, and current network state once discovered.
- Normal play uses a small readable status LED, IR glint, and restrained sheen/reflection on authored wet pavement; these cues describe the same current camera state as detection. Observation alone shows exact discovered coverage.
- The unarmed drone is player-facing `Needle`, is on patrol only from 22:00 (`GDR-TIME-007`), follows one authored patrol crossing the district's decision points (public verification approach, camera-terminal area, service-alley crossing, one escape junction), and verifies `Suspicious` events at last-known positions and hiding areas. It cannot be fought, looted, or disabled by a fantasy gadget. Its pass creates a periodic, learnable pressure wave; waiting it out is always safe and always costs the moving mission window. Its lamp is warm-white or restrained amber during neutral patrol, crimson only during active verification or `Pursuit`, and visibly returns to neutral afterward. Its verification of the protagonist adds `+5` Paranoia (`GDR-PAR-010`).
- Block 1 human security is one guard at the gate post facing the street and one patrol circling the HIDZU yard; the patrol's circuit takes 90 s before 22:00 and 60 s from 22:00 (`GDR-SET-009`, `GDR-TIME-007`). Counts beyond that remain `OPEN-SEC-001`.
- The public gate check is open only 21:00–22:00 and only with the courier's delivery protocol; it takes 10 world minutes in view of the post. The service gap and camera terminal are not visible before 22:00 and open from 22:00 only with Naila's camera map (`GDR-TIME-007`, `GDR-MIS-011`). Without a contact, the guard does not let the player through and the service gap does not appear on the map.
- Procedural commitment (`GDR-SUR-011`): Level 0 authors exactly one pedestrian verification-lane set-piece. Queue rails and ground flow arrows make direction unambiguous. An eye-height illuminated instruction panel states, in operational language, that exit after session initiation is recorded as incomplete processing; entry is free, the pass verdict is exact for a valid cover, and premature exit produces the previewed observed incomplete-verification event (`Suspicious` class, never capture). It must not read as a vehicle checkpoint.
- Level 0 has one camera set, temporarily looped only from its connected terminal and usable once per attempt. History transitions `unused → active → clean|traced`; active duration remains unresolved in `OPEN-SUR-004`, but the final history persists until Restart Attempt.
- The designated technical ability enables the loop action. Looping without the supporting operational fact leaves an explicit trace as its declared cost; when a valid observer detects that feed change, the paired typed rule break may set the network to at least `Suspicious` even though the loop succeeds.
- Hiding and blending use discrete authored contexts. Darkness alone is not hiding; hiding cannot begin under direct observation; blending requires behavior credible for that social context.
- Exact concern rate, Pursuit confirmation tuning, search/recovery timings, and loop duration remain acceptance decisions under `OPEN-SUR-001` through `OPEN-SUR-004`; their recorded recommendations may be trialed as replaceable authored state-machine data.
- Paranoia gains come only from communicated authored events with the amounts of `GDR-PAR-010`. This system emits: seen in a restricted zone `+2` per second; Pursuit start `+10`; interception `+10`; forced breakaway `+20` and `10` world minutes; Needle verification of the protagonist `+5`. Overlap, sampling, and caps remain `OPEN-PAR-001`.
- Interception offers two answers (`GDR-DLG-005`): breaking away costs 10 world minutes and `+20`; talking it down needs Steady Voice, costs 5 world minutes, and works once per evening (`GDR-ESC-003`). A second unsupported breakaway is capture (`GDR-TIME-008`).
- Capture is an approved failure outcome, but its exact fiction may use only the reversible `OPEN-NAR-012` recommendation until accepted; no alternative is invented in interception content.
- Reaching or crossing the safehouse boundary does not authorize an implicit network transition. Exact availability and continued-search behavior use the approved or explicitly provisional `OPEN-SAFE-001` rule.
- Returning fully to `Clear` resets recognition, so ordinary public visibility becomes harmless again until another observed rule break.
- Civilians react only to visible camera attention, Needle, or visible player behavior with small glances or movement. They never know hidden network state and never report the player. From Shaken, people within 6 units turn toward the protagonist for 1.5 s as the protagonist walks past (`GDR-PAR-011`); it is a real reaction, never false information.
- Block laws (`GDR-SET-009`, slice bible §1): every person has a place and a job — waiting, sitting, working, guarding, or walking a route — and nobody is random. Pose matches place: at the stop people sit or wait facing the road, at the café they sit at tables, and security stands at its post facing the street. People walk only on sidewalks and crossings; nobody stands in the roadway. Contacts stand where one would look for them and are visible at first glance.
- `blend.public_queue` uses the transit/bus shelter's actual geometry: the bench exposes an exact authored two- or three-seat capacity, standing queue capacity is separate, and occupancy never exceeds either visible envelope. Full or unavailable contexts state the real reason. The population is active at `18:45` and winds down after `21:30`; stop-queue blending stays available until 23:30 (`GDR-TIME-007`).
- Café blending is available until 22:00, when the café closes (`GDR-TIME-007`).
- During the GET-205 v6 visual gate, `blend.public_queue` is populated only by its two seated plus one standing runtime-owned actors and is eligible only while that exact group and its authored schedule are active. Two seated café patrons remain presentation-only at declared furniture. `blend.delivery_activity` is explicitly unavailable because its population is not yet authored. T5 may not fake eligibility, add schedule-unowned figures, exceed visible capacity, or treat the café as generic cover.
- The GET-205 gate is a real dynamic navigation boundary: closed until the existing verification/mission contract authorizes passage and restored closed by Restart Attempt. Barrier, warning lights, signage, one public static guard, and Needle make that boundary visible. GET-208 still owns observed-breach detection, trespass, concern/Pursuit, schedules, interception, and broader verification behavior.

## 7. Inputs from other systems

- [[41 Movement, Interaction & Observation]] supplies protagonist position, facing, line-of-sight breaks, direction changes, explicit interactions, and full-pause Observation.
- `Level0LayoutContract` supplies camera and security anchors, solid occlusion, network relationships, drone launch/search regions, entrances, and authored hiding or blending contexts.
- [[46 Facts, Dossier, Minimap & Terminals]] supplies camera discovery, network facts, terminal ownership, and the knowledge boundary.
- [[92 Character, Covers, Abilities & Research]] supplies the held abilities that gates consult.
- [[60 Paranoia]] supplies the current Paranoia tier and records communicated surveillance stress.
- [[80 Day-Night Cycle]] supplies dusk, curfew, clock, shared pause state, and the systems timetable of `GDR-TIME-007`.
- Naila's and the courier's facts supply only their designated topology, terminal, timing, and behavior effects. The courier's delivery protocol is the only key to the public check and Naila's camera map the only key that reveals the service gap (`GDR-MIS-011`).

## 8. Effects on other systems

- Network transitions may add authored Paranoia with an explicit cause and amount.
- Terminal use records `cameraGroupHistory` as `unused`, `active`, `clean`, or `traced` in attempt/outcome state.
- Surveillance records `networkPeak`, `needleVerified`, typed rule-break sources, used hiding or blending context IDs, and any authored `interceptionOutcome`.
- Known camera, hiding, and blending facts update Observation, minimap, dossier, George, objectives, and debrief only through their designated effects.
- Unresolved `Pursuit` blocks the Lira medkit handoff. Capture enters `L0_FAILED`.
- Public activity and security schedules determine the credibility of dusk blending and curfew service movement without arbitrary bonuses. During GET-205 v6, the fixed transit group can support only `blend.public_queue` while visibly present; café patrons provide place and human scale but no blend eligibility, and the absent delivery group keeps `blend.delivery_activity` unavailable. Civilians remain presentation-only mirrors of visible events. In Block 1, the systems timetable of `GDR-TIME-007` decides which blending contexts, ways in, patrol circuit, and Needle presence are active at each stage.

## 9. UI, world, audio, and George feedback

- World rendering shows each discovered camera's small status LED, IR glint, and restrained wet-pavement sheen/reflection in normal play and exact discovered facing/sweep/coverage in Observation; both describe the same device state and use detection geometry.
- `Suspicious` uses an amber network change, names the source direction and last-known event, and communicates the Paranoia cause.
- Active recognition renders as real network behavior, never an arcade alarm: a camera pauses its sweep at the last-known position, its service lamp shifts to institutional amber, a checkpoint enters manual-review mode, Needle diverts from patrol to verification route, and a connected security worker checks a display. Civilians still cannot know hidden state; security personnel and connected devices react because they actually receive network information.
- `Pursuit` uses a crimson state change plus clear camera, security, and drone warnings focused on the last-known position.
- Needle has one recognizable hum and distinct approach and verification warnings before confirmation. Its neutral warm-white/amber lamp changes to crimson only for active verification or `Pursuit`, then visibly returns to neutral.
- The pedestrian verification lane communicates direction and commitment through queue rails, ground arrows, an eye-height illuminated instruction panel, and its dedicated procedure/verdict/manual-review display before any prompt is required.
- Hiding or blending prompts name eligibility and explain direct observation, behavior, fact, gate, or state blockers.
- George may summarize verified source, last-known evidence, known context eligibility, and authored recovery choices. He cannot reveal the protagonist's hidden safety, an unknown camera, or the best route.
- Surveillance, drone, transition, consequence, and curfew cues come from [[49 Audio]] and cannot be the only carrier of critical state.

## 10. Failure, recovery, and Restart Attempt behavior

- `Suspicious` is recoverable by breaking observation and entering or maintaining a credible authored hiding or blending context.
- `Pursuit` recovery requires line-of-sight break, direction change, and authored hiding or blending. It returns to `Suspicious`, then `Clear`; no invisible anywhere-cooldown clears it.
- A failed final authored interception option causes `failure.capture`, naming the confirming actor or system and the player's decision.
- Interception options show their deterministic requirement and likely Paranoia, time, or named consequence before selection.
- Restart Attempt restores time, Paranoia, facts, map knowledge, and mission state from `OperationAttemptBaseline`, then reconstructs the baseline `Clear` network/device/context runtime from versioned layout and generation data. No Pursuit, trace, camera use, or other post-departure outcome survives Restart Attempt; within a live attempt, clean/traced camera history never disappears.
- Safehouse arrival during active surveillance follows the approved or explicitly provisional `OPEN-SAFE-001` rule; it cannot silently clear evidence, stop a search, autosave over danger, or grant recovery.

## 11. Content-authoring requirements

- For the GET-205 visual rebuild, retain only the static public restricted-area guard and Needle, remove the static service-entrance guard, and add no security behavior. Later human-security count, roles, schedules, and verification coverage may use only the replaceable recommendation from `OPEN-SEC-001` until GET-208 acceptance.
- For Block 1, author each person of `GDR-SET-009` in a fixed place with a job and a pose that matches it: Lira by the crossing lamp, Naila at the stop board, the courier Ban at the service entrance with a trolley, the gate guard facing the street, the patrol on its yard circuit at 90 s and 60 s, two or three residents at the café and on the stop bench, and an occasional passer-by on sidewalks only. Author the stage data of `GDR-TIME-007`: the courier leaves at 21:30 and Naila at 22:00, walking away in the world; the café closes at 22:00; the stop queue leaves at 23:30; Needle starts at 22:00.
- History, superseded by `GDR-SET-009`: the GET-205 visual rebuild authored only the bounded mission-stage population in `GDR-CIV-003`—two seated plus one standing transit passenger and two seated café patrons. Its staging rules still hold: remove every random ambient allocation and place every figure in an exact nonblocking slot (`GDR-SET-009`). `blend.public_queue` follows its actual group/schedule; `blend.delivery_activity` remains unavailable. Later delivery counts, broader schedules, reactions, group behavior, and blending cadence may use only the replaceable recommendation from `OPEN-CIV-001` until GET-208 acceptance.
- Author at minimum `hide.service_recess`, `hide.maintenance_bay`, `hide.transit_structure`, `blend.delivery_activity`, and `blend.public_queue` using the complete context schema in [[13 Level 0 Content and State Matrix]].
- `blend.public_queue` must register the transit shelter, exact bench seat count (`2` or `3` according to final geometry), separate standing envelope/capacity, schedule state, occupied/full feedback, and honest entry/exit behavior.
- Every camera needs a stable ID, shared group ID, anchor, facing, sweep, exact shared coverage/detection geometry, discovery rule, current-state LED/IR/wet-reflection treatment, and connected-terminal relation.
- Needle needs one authored patrol plus launch/search regions, last-known search behavior, hiding-area verification behavior, hum, approach/verification warnings, neutral/verification/Pursuit lamp states, and noncombat exit behavior.
- The verification lane needs pedestrian queue geometry, flow arrows, a readable eye-height instruction panel, dedicated procedure/verdict/manual-review display, commitment boundary, and the exact incomplete-processing consequence.
- Every interception node must declare its two answers, exact deterministic requirements, previewed costs, success outcome, fail-forward or capture result, and factual debrief effect.
- Capture prose and presentation may use the explicit reversible `OPEN-NAR-012` recommendation; while open, only the mechanical rule that a final failed authored option causes capture and run failure is final.

## 12. Edge cases and prohibited shortcuts

- No device, guard, or drone sees through solid geometry or reads the hidden live player position.
- No concern or Paranoia from ordinary public visibility without a typed observed rule break, and no special off-grid privacy zone.
- No unknown camera appears because Observation, George, or the minimap was opened.
- No direct `Clear`-to-capture transition; only the final failed capture-escape after valid escalation may end the attempt through capture.
- No universal darkness hiding, hiding while directly observed, or blending without context-credible behavior.
- No curfew Paranoia beyond the single onset event of `GDR-PAR-010`, no passive outdoor recovery, universal footstep-noise simulation, or noise-lure ability.
- No Needle before 22:00; no public check outside 21:00–22:00 or without the courier's protocol; no service gap or camera terminal before 22:00 or without Naila's camera map; no ability that opens either way in without a contact (`GDR-TIME-007`, `GDR-MIS-011`).
- No person without a place and a job, nobody standing in the roadway, and no passer-by off the sidewalks and crossings (`GDR-SET-009`).
- Camera looping cannot be repeated in one attempt, return to `unused` after expiry, open doors, erase identity, disable the district, affect unrelated devices, or bypass the declared trace cost.
- No vehicle barrier or automotive checkpoint language may substitute for the approved pedestrian verification lane. No red idle Needle lamp may imply verification before a qualifying event exists.
- Public space is not immunity from observed rule breaks. Civilians are authored social contexts and presentation-only visible-event mirrors, not reporters, hidden-state sensors, a simulated crowd, or generic cover bonus.
- No blend context may report eligible while its required authored population is absent. GET-205 cannot replace removed civilians with random, wandering, decorative, baked, capacity-exceeding, or schedule-unowned figures; café patrons never grant generic blending.
- The GET-205 barrier may block/open the direct route only through the existing verification/mission state. It must not imply that observed-breach detection, trespass escalation, human interception, or broader security behavior has been implemented. The unguarded service entrance and permanent bypass remain valid until GET-208 explicitly changes security behavior. Block 1 changes it: the service gap opens only from 22:00 and only with Naila's camera map (`GDR-TIME-007`, `GDR-MIS-011`).
- No public-queue actor may occupy nonexistent seating, overlap another capacity slot, or remain active after the context's schedule closes.
- Security verifies and intercepts; it does not enter a tactical or automatic combat loop.
- No safehouse boundary immunity or undocumented `Suspicious`/`Pursuit` reset.

## 13. Removed behavior

- The prior `Unseen`, `Searching`, `Alarmed`, and `Combat` escalation model; the approved network is only `Clear`, `Suspicious`, and `Pursuit`.
- `GDR-REM-004`: AP combat, AutoBattle, combat cover, overwatch, suppression, targeted shots, weapons, and enemy-HP loops.
- `GDR-REM-005`: EMPs, noise-lure abilities, breaching charges, magic hacking, and unrelated remote-device control.
- `GDR-REM-009`: witness/gossip simulation and procedural storylets.
- Armed or lootable drones, omniscient pursuit, universal stealth toggles, and any-dark-tile hiding.
- Superseded by `GDR-MIS-011` and `GDR-TIME-007`: reaching the logistics site with neither contact (`GDR-MIS-003`), an always-open service bypass, and a public gate passable without the courier's protocol.
- Superseded by `GDR-TIME-007`: `blend.public_queue` becoming inactive at curfew (`GDR-CIV-002` schedule); stop-queue blending now lasts until 23:30.
- Superseded by `GDR-TIME-007`: Needle on patrol for the whole evening; it now starts at 22:00.
- Superseded by `GDR-SET-009`: the GET-205 crowd counts of `GDR-CIV-003` (three transit passengers, two seated café patrons, one public guard); the block now shows six to eight people in view, each with a place and a job.

## 14. Post-MVP extensions

- `GDR-POST-005` postpones advanced drone and security behavior until the one-verifier Level 0 loop is accepted.
- Expanded manual confrontation is postponed by `GDR-POST-002`; Level 0 contains only short authored deterministic outcomes.
- Broader faction or reputation systems are not dependencies of surveillance behavior and remain outside Level 0.

## 15. Human-play acceptance examples

- `AC-L0-002`: consult the courier Ban and pass the public check during the Delivery window with his protocol; visible civilian behavior must make blending readable without making public space safe by default.
- `AC-L0-003`: consult Naila, use the connected terminal after curfew, and prove both a clean loop and the explicit traced-loop consequence.
- `AC-L0-008`: trigger `Suspicious`, see source and last-known feedback, recover through a credible context, and return to `Clear`.
- `AC-L0-009`: trigger `Pursuit`, break sight, change direction, hide, and confirm the network searches the old position before returning through `Suspicious`.
- `AC-L0-010`: allow drone verification and confirm a strong warning precedes understandable escalation.
- `AC-L0-011` and `AC-L0-012`: resolve one supported interception and fail one unsupported/final choice with visible deterministic logic and no combat mode.
- `AC-L0-019`: exercise the safehouse boundary while observed, Suspicious, and in Pursuit; prove the accepted action gates and continued network behavior without a free reset.
- `AC-L0-020` through `AC-L0-023`: prove harmless public observation, all five rule-break triggers, geometry blind spots, one-use/persistent camera history, recognition reset, Needle warnings, and civilian reactions limited to visible events.
- `AC-L0-018`: inspect `Clear`, `Suspicious`, `Pursuit`, camera coverage, civilians, security, and drone states at every target viewport without visual corruption or HUD dependence.
- Enter the pedestrian verification lane through normal controls: before commitment, read its flow and exit rule at gameplay zoom; verify a valid cover passes exactly, early exit produces the previewed incomplete-processing `Suspicious` event, and no vehicle-checkpoint language is needed.
- At `18:45`, enter `blend.public_queue` only while a visible bench/standing slot exists; after `21:30`, observe the same context wind down; after 23:30, confirm it is unavailable for the stated schedule reason (`GDR-TIME-007`).
- Café blending works until 22:00 and is closed after it.
- With neither contact consulted, the guard does not let the player through and the service gap never appears; with the courier's protocol the public check works only 21:00–22:00, and with Naila's camera map the service gap and terminal appear only from 22:00.
- Needle is absent before 22:00 and on patrol from 22:00; its verification of the protagonist adds `+5` Paranoia. The patrol completes its yard circuit in 90 s before 22:00 and 60 s after.
- Interception offers exactly two answers; a second unsupported breakaway is capture.
- Six to eight people are in view, each with a place, a job, and a matching pose; nobody stands in the roadway; at Shaken, people within 6 units turn toward the protagonist for 1.5 s.
- During the GET-205 v6 visual gate, confirm the closed direct gate, authorized opening, Restart Attempt closure, and permanent service bypass; confirm the transit shelter contains exactly two seated plus one standing passenger, the café contains exactly two seated patrons, `blend.public_queue` follows actual occupancy/schedule, `blend.delivery_activity` is unavailable, exactly one public static guard plus Needle remains, and no random or stacked actors appear. GET-208 later adds the delivery group and broader behavior proof.
- Observe Needle on neutral patrol, active verification, `Pursuit`, and recovery; its lamp must be warm-white/amber, crimson, crimson, then neutral in those states, with no false idle alarm.

## 16. Owning Linear ticket

`T5` (`GET-205`) owns only the temporary presentation boundary in `GDR-SUR-013` and `GDR-CIV-003`, whose GET-205 crowd counts are history superseded by `GDR-SET-009`: one public static guard, Needle, no service guard, the fixed three-person transit group, the fixed two-person café group, truthful `blend.public_queue` occupancy, and honest unavailability for the absent delivery group. `T8` (`GET-208`) owns the base surveillance, broader human-security/civilian behavior, delivery group, hiding, verifier-drone, trespass/detection, schedules, and noncombat-interception framework. `T8A` (`GET-212`) owns rule-break evidence, harmless public observation, blind spots, camera presentation/history, Needle, recognition reset, civilian reactions, and surveillance Paranoia gating. `T3` (`GET-203`) supplies layout/runtime primitives; `T7` (`GET-207`) supplies gates, Paranoia, and Restart Attempt data; `T9` (`GET-209`) supplies knowledge and feedback surfaces; `T10` (`GET-210`) supplies authored mission content and end-to-end acceptance.

Block 1 ownership (delivery checkpoint: `docs/specs/block-1/README.md`, 2026-10-23): `B1-Y1` (GET-224) implements the surveillance Paranoia sources, the contact keys, and the timetable gating of the public check, service gap, and terminal; `B1-Y2` (approved spec only, no registered key) the street by stage — people in their places, contacts leaving, café closing, the stop queue, Needle from 22:00, the 90/60 s patrol, and the Shaken glances; `B1-W3` (GET-228) the staging of the café, stop bench, and people's places; `B1-C0` (approved cast spec under GET-217) the Tokyo cast and the courier's name; `B1-C2` (draft, no registered key) walking and poses; `B1-V4` (GET-225) the two-answer interception (`GDR-ESC-003`).
