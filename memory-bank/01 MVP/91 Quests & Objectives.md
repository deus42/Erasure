---
status: MVP
type: system-specification
tags: [objectives, facts, dossier, minimap, outcomes]
canonical: true
---

# Objectives, Facts, and Operation Dossier

## 1. Player fantasy and purpose

The operation layer lets the protagonist build a truthful picture of the mission instead of following omniscient markers. Objectives express what must be done; facts express what the protagonist actually knows; the dossier shows how those pieces connect and what consequences have already been established. Choosing a contact is choosing a route (`GDR-MIS-011`), one current step answers "what now" across HUD and world (`GDR-UI-010`), and the evening ends in scenes with people rather than reports (`GDR-MIS-012`).

## 2. Player-visible verbs

The player can:

- read the current step and its five-step progress in the dock, and see its amber target in the world (`GDR-UI-010`);
- open the operation dossier;
- review completed steps, preparation contacts, evidence, people, locations, timeline, and consequences;
- inspect discovered locations and cameras on the knowledge minimap;
- acquire facts through dialogue, observation, explicit interaction, and deterministic recognition;
- explicitly recover medkits, inspect/recognize/copy the manifest, return to Lira, and validate transit;
- stay in the quarter or end the demo after completion (`GDR-MIS-012`).

## 3. Starting state and prerequisites

- A new run begins at mission state `L0_COVER_SELECT`, then enters `L0_SAFEHOUSE_INTRO`.
- The first world objective is to leave the safehouse boundary and speak with Lira; the current step reads "Meet Lira at the crossing" (step 1 of 5, `GDR-UI-010`).
- The Fact Ledger contains only facts justified by the opening premise; it does not pre-populate optional route or surveillance knowledge.
- The minimap initially knows the protagonist, safehouse, the immediate Lira contact area, and only the level of objective precision justified by the briefing.
- Every objective, fact, location, person, evidence item, and consequence uses a stable authored key.

## 4. Complete happy-path behavior

1. Cover-select transitions to the safehouse opening objective.
2. Speaking with Lira establishes the primary mission: recover confiscated medkits, return them to her, and validate outbound transit before midnight.
3. At least one of the two preparation contacts is required (`GDR-MIS-011`). The courier Ban (`GDR-SET-010`) gives the delivery protocol, the only key to the public check (21:00–22:00, 10 world minutes, in view of the post); Naila gives the camera map, the only key that reveals the service gap (from 22:00). A first conversation with a contact costs 15 world minutes. The courier is available until 21:30 and Naila until 22:00; a contact who leaves walks away in the world, and facts learned earlier remain (`GDR-TIME-007`).
4. Facts from contacts refine route descriptions, terminal knowledge, and objective/minimap precision. Abilities strengthen a route (Steady Voice, Terminal Craft) but never replace a contact (`GDR-MIS-011`).
5. The player explicitly interacts with the medkit cache; proximity alone cannot complete it.
6. The optional manifest follows `ColdIronEvidenceState`: Naila provides the warning, the warning or the designated perception ability can recognize it, and a separate explicit five-world-minute action copies it. Missing or leaving it never blocks medkits or completion.
7. If the network is Suspicious or in Pursuit, the player must resolve that state before the return/escape beat can complete.
8. The player explicitly returns the medkits to Lira in her debrief scene, whose line varies by outcome — clean, chase, or Cold Iron copy — and receives the transit credential (`GDR-MIS-012`).
9. The player returns to the safehouse and validates outbound passage before midnight. If midnight arrives first, the bittersweet ending plays; it is not a failure (`GDR-MIS-012`).
10. Validation opens the demo end card: the board confirms the route, one George line, a one-line summary, and `End demo` / `Stay in the quarter` (`GDR-MIS-012`).

## 5. State model and transitions

The authoritative mission states are defined in [[13 Level 0 Content and State Matrix]]:

`L0_COVER_SELECT → L0_SAFEHOUSE_INTRO → L0_LIRA_BRIEFING → L0_PREPARATION → L0_OPERATION_DEPARTED → L0_INFILTRATION → L0_MEDKITS_SECURED → L0_ESCAPE → L0_LIRA_RETURN → L0_TRANSIT_VALIDATION → L0_DEBRIEF → L0_COMPLETE`

Any authored run failure transitions to `L0_FAILED` with a stable `failure.*` cause. Midnight after the medkit return but before validation is the bittersweet ending and does not enter `L0_FAILED` (`GDR-MIS-012`). Save incompatibility uses `failure.save_incompatible` before mission hydration and offers New Game rather than partial migration.

Objective states are:

- `hidden`: not yet justified by protagonist knowledge;
- `available`: known but not the current required beat;
- `active`: the objective behind the current step or an explicitly tracked optional beat;
- `completed`: satisfied once through an authoritative explicit action or state transition;
- `failed`: impossible because of a declared mission failure;
- `superseded`: replaced by a later, more precise authored objective without being presented as failure.

Facts are append-only and binary within a run. Acquisition stores fact key, provenance, timestamp, source actor/object, and any designated effect. `ColdIronEvidenceState` is a separate monotonic chain, not universal fact grading. Restart Attempt restores `OperationAttemptBaseline` rather than attempting to reverse facts individually.

## 6. Rules and tuning values

- The current step is one deterministic function, `currentStep(run, uk)`, with five steps and the exact rows of `docs/specs/block-1/V2-hud.md` (V2b). It returns the step number (1–5), title, hint, and target ids. The dock's current-step lane and the amber world target both read it (`GDR-UI-010`). The rows below read top to bottom; the first match wins. If both contacts are done, the "courier done" row applies before 22:00 and the "Naila done" row from 22:00. `{courier}` is Ban (`GDR-SET-010`). Hints and exact copy are in V2b.

| Step | Condition | Title (EN) | Title (UK) | Target |
|---|---|---|---|---|
| 1 | Mission not accepted | Meet Lira at the crossing | Зустріньте Ліру біля переходу | `lira` |
| 2 | Accepted; neither the courier nor Naila done; before 21:30 | Find a way in: {courier} or Naila | Знайдіть шлях: {courier} або Найла | `brant`, `naila` |
| 2 | Same, 21:30–22:00 | Talk to Naila before she leaves at 22:00 | Поговоріть із Найлою до 22:00 | `naila` |
| 2 | Same, from 22:00 | No way in tonight | Сьогодні шляху всередину немає | — |
| 3 | A contact done; not departed | Depart from the safehouse | Вирушайте зі сховку | `safehouse` |
| 3 | Departed; no case; courier done; before 22:00 | Pass the gate check before 22:00 | Пройдіть перевірку на посту до 22:00 | `gate` |
| 3 | Same; Naila done; from 22:00 | Get in through the service side | Пройдіть зі службового боку | `hidzu` |
| 3 | Same; only Naila done; before 22:00 | Wait for curfew, then use the service side | Дочекайтеся комендантської, потім — службовий бік | — |
| 3 | Same; only the courier done; from 22:00 | The gate is closed. No way in tonight | Пост зачинено. Сьогодні шляху немає | — |
| 4 | Case held; medicine not handed over | Bring the case to Lira | Віднесіть кейс Лірі | `lira` |
| 5 | Medicine handed over; route not validated | Validate the route before midnight | Підтвердьте маршрут до півночі | `safehouse` |

- Preparation and optional evidence may be tracked elsewhere, but nothing visually outranks the current step.
- Facts are binary authored knowledge, not a generic score. A fact’s allowed effects are declared per fact.
- Only Cold Iron uses `unknown → naila_warning → manifest_recognized → manifest_copied`; copying costs five world minutes and no extra gate.
- Entry keys are contact facts, not gate alternatives: without the courier's delivery protocol the gate takes nothing, and without Naila's camera map the service gap is not shown (`GDR-MIS-011`). The public check runs only 21:00–22:00; the service gap and camera terminal open only from 22:00 (`GDR-TIME-007`).
- A first conversation with a contact costs 15 world minutes (`GDR-MIS-011`), +5 Paranoia if the protagonist is directly observed (`GDR-PAR-010`).
- At `00:00` the route closes: a run without the medkit return fails (`failure.deadline`); a run with the medkits returned but transit not validated ends with the bittersweet ending (`GDR-MIS-012`).
- Objective precision is knowledge-based: unknown district-level target, known area, known entrance, or exact anchor.
- The minimap never reveals undiscovered cameras, terminals, hiding positions, or exact objectives.
- The minimap never issues movement commands or draws an automatic route.
- Medkits and manifest require explicit interaction within authoritative range and visibility.
- Mission objects are objective state, not a player-managed inventory stack.
- Completed objectives cannot increment twice through proximity, repeated dialogue, save hydration, or overlapping event handlers.
- Progression comes from safehouse research, not from each objective event or dialogue branch.

## 7. Inputs from other systems

- [[90 Dialogue]] adds contact facts and changes objectives through declared effects.
- [[41 Movement, Interaction & Observation]] validates explicit world interaction.
- [[42 Surveillance, Security & Civilian Behavior]] supplies network resolution requirements and discovered device state.
- [[44 Safehouse, Save & Restart Attempt]] owns transit validation, autosave, and snapshot restoration.
- [[92 Character, Covers, Abilities & Research]] supplies the designated perception ability consulted by the manifest recognition gate and owns safehouse research.
- [[45 HUD & Information Architecture]] renders the current step, minimap, and dossier access.
- [[80 Day-Night Cycle]] supplies the world minute that selects time-dependent step rows and the contact timetable (`GDR-TIME-007`).
- [[13 Level 0 Content and State Matrix]] defines objective IDs, fact keys, mission transitions, and outcome fields.

## 8. Effects on other systems

- New facts refine dialogue choices, George prompts, minimap knowledge, objectives, gate resolution, and debrief.
- Objective transitions select onboarding prompts, contact availability, mission audio, autosave moments, and acceptance checkpoints.
- Optional evidence changes Lira’s response (her Cold Iron copy debrief line), George’s interpretation, the dossier, outcome ledger, and future Miami handoff state.
- Contact consultation decides which route can be entered (`GDR-MIS-011`) without mutating unrelated character stats.
- The current step selects the amber world target (`GDR-UI-010`).
- Final validation opens the demo end card and its `End demo` / `Stay in the quarter` choices (`GDR-MIS-012`).

## 9. UI, world, audio, and George feedback

- The current-step lane states one current action in concrete language, with five progress dots and "{n} / 5" (`GDR-UI-010`).
- The current step's world target is labelled in amber with a chevron; places are marked by labels and objects, never by rings on the asphalt (`GDR-UI-009`).
- World markers scale in precision with knowledge and disappear or change when completed.
- Required interactions use readable, forgiving targets and states: usable, too far, blocked, unavailable, or completed.
- The dossier separates confirmed facts from objectives and consequences; it never presents speculation as verified evidence.
- Minimap symbols distinguish protagonist, safehouse, known contact, known camera, objective area, and known exit without permanent labels over actors.
- Objective updates use restrained audio and concise HUD feedback.
- George may summarize the current step, confirmed facts, or known route differences; he must say when location or risk remains unknown. At 21:50 with neither contact done he says there is no way in tonight (F0 §6).
- Endings are scenes: Lira's debrief scene at the medkit return, the bittersweet scene at midnight without validation, and the demo end card after validation (`GDR-MIS-012`).

## 10. Failure, recovery, and Restart Attempt behavior

- Each run failure uses an exact cause: `failure.breakdown`, `failure.capture`, or `failure.deadline`. Each plays a short scene, George names the cause, and the button reads **Restart from departure · HH:MM** (`GDR-MIS-012`, `GDR-SAFE-002`). The bittersweet ending is not a failure.
- A failed optional recognition marks the evidence as unrecognized or missed and leaves the medkit path intact.
- If an objective interaction is blocked, the prompt explains the current range, visibility, occlusion, ownership, network, or prerequisite issue.
- Restart Attempt restores objective state, facts, `ColdIronEvidenceState`, contacts visited, time, Paranoia, and preparation exactly as recorded in `OperationAttemptBaseline`.
- New Game clears all mission, fact, outcome, and minimap knowledge state.
- Completion cannot occur through a debug bridge, proximity trigger, teleport, automatic pickup, or hidden state mutation.

## 11. Content-authoring requirements

- Maintain stable IDs for all mission states, objectives, facts, contacts, locations, evidence, consequences, and failure causes.
- Author objective copy at district, area, entrance, and exact-anchor precision where applicable.
- Author facts for the courier’s delivery window and protocol, Naila’s camera map/topology, connected terminal location and Cold Iron warning, manifest recognition/copy, medkit requirement, and outbound validation. Internal IDs keep `brant`; only visible names change in B1-C0.
- Author the current-step rows in English and Ukrainian exactly as V2b gives them; no step text beyond that table.
- Author dossier entries for people, locations, evidence, timeline, and established consequences.
- Author Lira's three debrief variants (clean, chase, Cold Iron copy), the bittersweet scene, and the demo end card (`GDR-MIS-012`); slice bible §9 lines are approved tone, not final text. Author outcome-ledger mappings for every field in [[13 Level 0 Content and State Matrix]] that Lira's line, the end-card summary, or the dossier reads.
- Author English and Ukrainian equivalents with identical keys and state effects.

## 12. Edge cases and prohibited shortcuts

- No mandatory chain of both contacts: one contact is enough (`GDR-MIS-011`).
- No way in without a contact: no ability, cover, wait, or costed path replaces the courier's protocol or Naila's camera map (`GDR-MIS-011`).
- No procedural contracts, storylet feed, faction reputation, trust meters, crafting tasks, or unrelated backlog content in the dossier.
- No fact may silently become currency, reputation, or a universal modifier.
- No universal rumor/confirmed/leverage layer and no automatic manifest copy on inspection or recognition.
- No unknown camera, entrance, evidence, or objective anchor may leak through minimap initialization, debug defaults, George, or save migration.
- No automatic pickup or proximity completion.
- No objective state may be inferred from decorative asset visibility.
- No required interaction may be hidden behind a building without the approved foreground readability treatment.

## 13. Removed behavior

Removed: broad quest-journal lists of every available side quest, Lira→Naila→Ban mandatory chain, procedural contracts, quest trust/currency rewards, automatic cache collection, faction/reputation objectives, generic discovered-object XP, hidden exact markers, route lines, and debug-only progression.

- Optional preparation where consulting neither contact keeps both routes viable (`GDR-MIS-003`); superseded by `GDR-MIS-011`: at least one contact is required and each contact is the only key to its route.
- A quest lane showing "one current main beat" chosen as the highest-priority incomplete objective; replaced by the five-step `currentStep` function of `GDR-UI-010`.
- A factual debrief after transit validation and the completion label `Continue Exploring`; `GDR-MIS-012` places Lira's debrief scene at the medkit return and ends with the demo end card and `End demo` / `Stay in the quarter`.
- Midnight after medkit return but before validation as a failure; superseded by the bittersweet ending of `GDR-MIS-012`.

## 14. Post-MVP extensions

Post-MVP may add campaign-level dossiers, more evidence relationships, additional contacts, and multi-level consequence callbacks. Procedural quests, faction contracts, or reputation are not promised by this extension and require separate approval.

## 15. Human-play acceptance examples

1. At boot, the player sees step 1/5 "Meet Lira at the crossing", Lira's amber target, and no leaked route knowledge.
2. Naila’s camera map reveals the service gap and camera terminal from 22:00 and advances only the Cold Iron warning among evidence states; the courier’s protocol lets the public check pass between 21:00 and 22:00.
3. Skipping both contacts leaves no way in: George says so at 21:50, and from 22:00 the step reads "No way in tonight" (`GDR-MIS-011`, `GDR-UI-010`).
4. With neither contact done, the step changes at 21:30 to "Talk to Naila before she leaves at 22:00" and George notes the courier leaving; every V2b row is reachable in English and Ukrainian.
5. Walking over the medkits does nothing; explicit interaction completes the cache beat once.
6. Missing the optional manifest still permits Lira return, transit validation, and completion.
7. Returning medkits while Pursuit remains active does not complete escape until the network is resolved.
8. Lira's debrief line matches the run (clean, chase, Cold Iron copy); after validation the end card shows the board, one George line, a one-line summary, and `End demo` / `Stay in the quarter`; the dossier reflects route, contacts, binary facts, camera history, pursuit, Paranoia peak tier, `ColdIronEvidenceState`, and transit.
9. Returning the medkits and letting midnight pass before validation plays the bittersweet ending, not a failure.

## 16. Owning Linear ticket

- System infrastructure: `T9` (`GET-209`) plus `T9A` (`GET-213`) — dialogue, George, binary facts, Cold Iron chain, dossier, copy action, failure/departure legibility, and four-lane HUD.
- Authored mission and acceptance: `T10` (`GET-210`) — Tokyo escape content, audio, onboarding, and end-to-end acceptance.
- Block 1 ownership (delivery checkpoint: `docs/specs/block-1/README.md`, 2026-10-23): `B1-Y1` (GET-224) — required contact, route keys, 15-minute first conversation, and timetable (`GDR-MIS-011`, `GDR-TIME-007`); `B1-Y2` (approved spec only, no registered key) — contacts leaving in the world; `B1-V2b` (GET-220) — `currentStep` and the current-step lane (`GDR-UI-010`); `B1-V3` (GET-222) — the amber world target; `B1-E1` (GET-230) — ending logic and Lira's debrief variants; `B1-V5` (GET-229) — ending screens (`GDR-MIS-012`); `B1-C0` (approved cast spec under GET-217) — the courier's Japanese name (`GDR-SET-008`).
- Canonical decisions: `GDR-MIS-001`, `GDR-MIS-002`, and `GDR-MIS-004` to `GDR-MIS-009`, `GDR-MIS-011`, `GDR-MIS-012` (`GDR-MIS-010` superseded; `GDR-MIS-003` is superseded by `GDR-MIS-011`), `GDR-FACT-001`, `GDR-FACT-002`, `GDR-UI-003`, `GDR-UI-010`, `GDR-TIME-001`, `GDR-TIME-007`, and `GDR-INT-001` in [[12 Game Design Decision Register]].
