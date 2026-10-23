---
status: MVP
type: system-specification
tags: [safehouse, save, restart-attempt, persistence]
canonical: true
---

# Safehouse, Save & Restart Attempt

## 1. Player fantasy and purpose

The safehouse is the protagonist's small pocket of control: a building with a street door — the corner building beside the crossing (`GDR-SAFE-003`) — where they can understand the operation, wait deliberately, recover at a cost, review what they know, and validate escape. Autosave preserves the current compatible run; Restart Attempt restores the exact `OperationAttemptBaseline` created after an honest departure readback. The player-facing restart label is **Restart from departure · HH:MM** / **Заново з виходу · HH:MM**, where HH:MM is the saved departure time (`GDR-SAFE-002`); this document keeps "Restart Attempt" as the name of the mechanism, and its code and persistence names are unchanged. This implements `GDR-SAFE-002`, `GDR-SAFE-003`, `GDR-TIME-009`, `GDR-HLT-004`, `GDR-RPG-010`, `GDR-RPG-011`, `GDR-MIS-009`, `GDR-MIS-012`, and the persistence contract in [[13 Level 0 Content and State Matrix]].

## 2. Player-visible verbs

- Inspect available and blocked safehouse actions.
- Wait in confirmed 30-minute steps.
- Rest for recovery.
- Research a new ability from a declared fact for 30 world minutes (`GDR-RPG-011`).
- Open Character, the dossier, and George consultation.
- Use the outbound transit terminal when a credential is available.
- Review George's real departure readback, confirm departure, and create `OperationAttemptBaseline`.
- Choose **Restart from departure · HH:MM** after failure to restore that baseline (`GDR-SAFE-002`).
- Start New Game when no compatible restoration exists or when the player wants a fresh run.

## 3. Starting state and prerequisites

- After cover-select and Level 0 initialization, the protagonist begins at the safehouse door at 18:30 with a new compatible autosave.
- Rest, safe waiting, research, Character, dossier, George consultation, and the outbound terminal are visible safehouse actions. Rest and research stay available all evening (`GDR-TIME-007`).
- Transit validation begins unavailable because `fact.transit.credential_issued` has not been acquired; the action explains that blocker.
- No `OperationAttemptBaseline` exists until the player has accepted Lira's operation, George has read back the real departure state, and the player confirms departure.
- The safehouse is the street door of the corner building (Corner entry, world −4.59, 6.3); its interaction point and the evening's start stand on the pavement in front of it (−3.75, 6.3), and the safehouse boundary is the door's reach (`GDR-SAFE-003`). Pressing E at the door takes the hero inside: the safehouse screen pauses the world and lists Wait and Rest (30 world minutes each), the two research options with their time cost or the contact they still need, departure review, credential validation, dossier, George, and Return to the street. There is no walkable interior map. Saves from before the move are incompatible.
- Safehouse entry and action availability while directly observed, Suspicious, or in Pursuit is unresolved in `OPEN-SAFE-001`. Until accepted, implementation may not assume that crossing the boundary clears surveillance or makes recovery/planning actions available.

## 4. Complete happy-path behavior

1. The player begins at the safehouse door or walks back to it, presses E, and inside sees its planning, waiting, recovery, research, dossier, George, departure, and outbound-terminal actions.
2. Before operation departure, the player may inspect known information, research an eligible ability, wait in confirmed 30-minute steps, or Rest.
3. The player accepts Lira's mission, prepares with at least one contact (without one there is no way in, `GDR-MIS-011`), and begins departure. George reads back the actual departure time, contacts consulted or skipped, the Paranoia tier, held abilities, and exactly what restoration means.
4. The player confirms or cancels. Confirmation creates `OperationAttemptBaseline` exactly once from that real state and enters `L0_OPERATION_DEPARTED`.
5. Authored autosave points continue to preserve the current compatible run, but never replace or mutate `OperationAttemptBaseline` with post-departure state.
6. On failure, **Restart from departure · HH:MM** invokes `restartAttempt` after the `restart_attempt_confirmation` surface and restores the baseline deterministically (`GDR-SAFE-002`). On successful medkit return, the safehouse outbound terminal becomes available through the issued credential.
7. After the medkits have been returned in Lira's debrief scene and she has issued the credential, explicit terminal validation before midnight completes the second requirement and opens the demo end card (`GDR-MIS-012`).
8. If midnight arrives after the medkit return but before validation, the run ends with the bittersweet ending, not a failure (`GDR-MIS-012`).

## 5. State model and transitions

- Cover confirmation plus valid Level 0 initialization creates a new-schema autosave and enters `L0_SAFEHOUSE_INTRO`.
- Safehouse actions change only their declared state: Wait changes time; Rest changes time and Paranoia; research spends 30 world minutes (`GDR-RPG-011`) and grants exactly one ability, and whether it consumes its source fact is `OPEN-ABL-002`; Character and dossier and George are informational; outbound transit validates only an issued credential.
- Explicit confirmed departure from `L0_PREPARATION` creates one `OperationAttemptBaseline` and enters `L0_OPERATION_DEPARTED`.
- Post-departure play may update the live autosave at authored safe points, but `OperationAttemptBaseline` remains immutable.
- A normal run failure enters `L0_FAILED`; `restart_attempt_confirmation` pauses the simulation, and confirmed `restartAttempt` restores the compatible baseline at `L0_OPERATION_DEPARTED`. The bittersweet ending offers the same restart (`GDR-MIS-012`; slice bible §9).
- New Game clears all Level 0 run, autosave, and operation-baseline state and returns to `L0_COVER_SELECT`.
- A retired or incompatible schema enters `failure.save_incompatible`, explains the incompatibility, and offers New Game only.

## 6. Rules and tuning values

- Safe waiting advances world time only in player-confirmed `30`-minute steps.
- Rest advances `30` world minutes and removes `15` Paranoia (`GDR-TIME-009`).
- Research options follow [[92 Character, Covers, Abilities & Research]]: one declared fact per option, `30` world minutes per option (`GDR-RPG-011`), one ability granted, once each. Options per cover and whether research consumes its source fact remain `OPEN-ABL-002`.
- Rest, wait, and research buttons sit in the current-step lane, and they and the `safehouse-confirmation` surface use the action-cost format of `docs/specs/block-1/F0-core-time-and-paranoia.md` §6, for example "Rest · 30 min → 21:40" / "Відпочити · 30 хв → 21:40" (B1-V2b). Paranoia changes appear only on cost chips and in George's lines; the value is never printed (`GDR-PAR-011`).
- The world starts at `18:30` and curfew begins at `22:00`. At `00:00`, a run whose medkits have not been returned fails; a run whose medkits were returned but whose transit is not validated ends with the bittersweet ending (`GDR-MIS-012`).
- The safehouse is the autosave point, planning hub, recovery location, research location, George consultation point, and outbound-terminal location.
- Autosave and `OperationAttemptBaseline` are different persisted objects with different purposes. Autosave stores the current compatible run at authored safe points; Restart Attempt restores the immutable baseline.
- `OperationAttemptBaseline` is created exactly once per attempt at explicit confirmed departure, never after later movement, facts, choices, device changes, Paranoia changes, or time passage.
- Dialogue, Character, dossier, George consultation, terminal UI, debrief, failure, and completion pause time and autonomous simulation while open.
- Safehouse geometry/presentation follows the exact requester-approved v6 seed; route timing targets are the balance runs of `GDR-TIME-008`. Arbitrary waiting assumptions are forbidden.
- The v6 physical preparation/return loop comes from the new plan seed. The baseline remains after optional preparation without a long mandatory backtrack.
- The network-state gate for entry, Wait, Rest, save, research, George planning, and terminals is blocked by `OPEN-SAFE-001`. Its recommended baseline is review input, not a current constant.

## 7. Inputs from other systems

- Cover-select and [[92 Character, Covers, Abilities & Research]] supply the cover identity, held abilities, and research state.
- [[43 Failure, Surrender & Recovery]] and [[60 Paranoia]] supply the condition and Rest effects.
- [[80 Day-Night Cycle]] supplies current world time, curfew, deadline, and shared pause ownership.
- [[91 Quests & Objectives]] supplies mission/objective state, operation acceptance, medkit return, credential issuance, transit validity, and completion state.
- [[46 Facts, Dossier, Minimap & Terminals]] supplies facts, known world state, dossier data, and the outbound-terminal contract.
- `Level0LayoutContract` supplies the safehouse boundary, departure anchor/action, and terminal anchor.
- Content and schema version identifiers determine whether restoration is compatible.

## 8. Effects on other systems

- Wait and Rest alter the world clock and may change whether the dusk/public or curfew/service timing is available.
- Rest reduces Paranoia and may lower the tier, visibly relighting locked `fragile` abilities.
- Explicit departure activates the running operation phase and freezes `OperationAttemptBaseline` used by all failure paths.
- `restartAttempt` restores mission/objective state, contacts, facts, known locations/devices/contexts, resources, time, runtime generation, and departure position to `OperationAttemptBaseline`.
- Transit validation records `fact.transit.validated`, sets `transitValidated`, and opens the demo end card (`GDR-MIS-012`) because the credential can only be issued after explicit medkit return.
- Safehouse actions themselves grant no facts, trust, inventory, or mission completion; research grants only its one declared ability.

## 9. UI, world, audio, and George feedback

- The safehouse door must be readable in the world at normal zoom; every action is read inside, on the safehouse screen.
- Each action states its function and current availability before confirmation. Wait and Rest preview their exact time/resource changes.
- George's departure readback states actual time, contacts, the Paranoia tier, held abilities, and that Restart Attempt returns to this exact point. Confirmation never reads a planned/default value. The current step names departure as the restart point (`GDR-UI-010`).
- Save feedback distinguishes current autosave from `OperationAttemptBaseline` without exposing implementation-only data.
- Failure shows **Restart from departure · HH:MM** with the saved departure time when a compatible baseline exists (`GDR-SAFE-002`) or, for an incompatible schema, the exact New Game requirement.
- Safehouse, Rest, waiting, save, departure, terminal, failure, and Restart Attempt use authored cues from [[49 Audio]] with equivalent visual/text feedback.
- George may summarize verified current time, known mission state, available safehouse actions, and Restart Attempt meaning; he cannot save, wait, Rest, validate transit, or Restart Attempt for the player.

## 10. Failure, recovery, and Restart Attempt behavior

- Breakdown at Paranoia `100`, capture, or midnight before the medkits are returned enters `L0_FAILED` with the exact cause defined in [[43 Failure, Surrender & Recovery]]. Midnight after medkit return but before validation is the bittersweet ending, not a failure (`GDR-MIS-012`).
- Restart Attempt restores `OperationAttemptBaseline`, including pre-departure resources, time, facts, objectives, known world state, safehouse actions, anchor, runtime generation, and content versions.
- Restart Attempt explicitly excludes post-departure movement, facts, device state, medkit/evidence state, surveillance state, Paranoia changes, research, time, and outcomes.
- An incompatible save never attempts Restart Attempt or partial migration; it explains the schema conflict and offers New Game.
- Once medkits are returned and transit is valid, deadline failure is disabled. `Stay in the quarter` may return to the district without creating a second Level 0 operation (`GDR-MIS-012`).
- Safehouse arrival during active surveillance must follow the approved or explicitly provisional `OPEN-SAFE-001` rule; it cannot silently clear last-known state, suppress a search, autosave over unsafe state, or grant recovery.

## 11. Content-authoring requirements

- Keep one safehouse door anchor (`GDR-SAFE-003`) for Rest, Wait, research, dossier, George consultation, departure, and `terminal.outbound_transit`; all of them are reached through the safehouse screen.
- Give every safehouse action a stable identity, prerequisite, preview, confirmation where consequential, success effect, unavailable reason, world/HUD/audio feedback, and localization node.
- Bump and version the Level 0 schema for `OperationAttemptBaseline`; reject stale development saves containing retired `retry*` fields with an explicit explanation.
- `OperationAttemptBaseline` must store schema version; cover identity; held abilities and research state; Paranoia and tier-announcement history; world time; mission/objective states; pre-departure contacts and facts; known locations/devices/contexts; used safehouse/grounding actions; departure anchor; deterministic runtime generation; and required content versions.
- Author exact failure and restoration copy in English and Ukrainian with identical state effects.
- The midnight-cutoff explanation may use only the explicit reversible `OPEN-NAR-007` recommendation until accepted; the approved 00:00 mechanic remains authoritative.

## 12. Edge cases and prohibited shortcuts

- No `OperationAttemptBaseline` before the readback and explicit departure confirmation, and no overwrite from any post-departure autosave or checkpoint.
- No new baseline after medkit recovery, evidence inspection, pursuit, research, time expenditure, or other later choice.
- No `retry*` public/shared symbol, silent migration, partial restoration, stale objective/device state, or default-filled incompatible field.
- No real-time idling requirement for safe waiting; each 30-minute advance requires confirmation.
- No automatic transit validation, proximity departure, proximity Rest, or invisible mission completion.
- No full interior, fake door, or placeholder Miami transition attached to the Level 0 safehouse.
- Stay in the quarter cannot reactivate the completed deadline or create additional Level 0 missions.
- No magical safehouse escape: boundary entry cannot be used as an undocumented `Suspicious`/`Pursuit` reset or as access to blocked safehouse actions.

## 13. Removed behavior

- Accelerated waiting as the only way to reach curfew; confirmed 30-minute safe waiting is current.
- Partial or silent migration of retired rewrite saves.
- Restart Attempt from a checkpoint captured after later choices or from a stale live autosave.
- Automatic operation departure, automatic medkit handoff, automatic transit validation, and placeholder `Next Level` loading.
- Survival-rest dependencies such as fatigue, hunger, thirst, consumables, or a full interior.
- Rest removing `40` Paranoia (`GDR-TIME-003`); superseded by `GDR-TIME-009` (−15 for 30 minutes).
- The player-facing label **Restart Attempt** (`GDR-SAFE-001` wording); superseded by **Restart from departure · HH:MM** (`GDR-SAFE-002`). Baseline, code action, and pause owner are unchanged.
- Midnight after medkit return but before validation as a deadline failure; superseded by the bittersweet ending of `GDR-MIS-012`.
- A separate factual debrief after transit validation and the completion label `Continue Exploring`; `GDR-MIS-012` places Lira's debrief scene at the medkit return and ends with the demo end card and `Stay in the quarter` / `End demo`.

## 14. Post-MVP extensions

- `GDR-POST-004` postpones complex interiors. Any future safehouse interior must preserve the same explicit action, pause, save, and restoration contracts and cannot be inferred into Level 0 now.
- `GDR-POST-007` postpones full Miami production; the compatible continuation data may be stored, but Level 0 cannot load a placeholder destination.
- No cloud sync, multi-slot save browser, manual quicksave, or alternate checkpoint system is currently approved.

## 15. Human-play acceptance examples

- From a fresh cover confirmation, verify the run starts at 18:30 inside the safehouse with one compatible autosave and no `OperationAttemptBaseline`.
- Wait one confirmed step and Rest once; verify `+30` minutes per action and Paranoia `-15` without real-time idling; the Rest button and confirmation read "Rest · 30 min → HH:MM".
- Research once; verify `30` world minutes pass, exactly one ability appears, and the option cannot repeat; the source-fact outcome follows the current `OPEN-ABL-002` trial.
- Depart after preparing with at least one contact, verify George reads the real time/contacts/tier/abilities/restoration meaning, change state during the operation, fail, choose **Restart from departure · HH:MM** showing the saved departure time, and confirm only `OperationAttemptBaseline` returns.
- `AC-L0-012`, `AC-L0-014`, and `AC-L0-015`: verify capture, breakdown, and deadline failures all restore the same deterministic attempt boundary; verify midnight after medkit return without validation plays the bittersweet ending, not a failure.
- `AC-L0-016`: return medkits, receive the credential, explicitly validate transit, and verify the deadline is disabled before the demo end card.
- `AC-L0-019`: approach/cross the safehouse boundary while observed, Suspicious, and in Pursuit; verify the accepted action gates, continued network state, explicit unavailable reasons, and recovery route without a free reset.
- Load a retired schema and verify an exact incompatibility explanation plus New Game, with no partial world entry.

## 16. Owning Linear ticket

`T7A` (`GET-216`) owns terminology, shared types, the v3 schema bump, validators, `restartAttempt`, `restart_attempt_confirmation`, UI copy, stale-save rejection, the research action, and the identity/ability data captured in the baseline — absorbing `T3A` (`GET-211`). `T9A` (`GET-213`) owns departure/failure presentation; `T10` (`GET-210`) owns authored safehouse content, localization, audio, and end-to-end acceptance. Historic numeric baseline scope remains with `T7` (`GET-207`) as delivered evidence.

Block 1 ownership (delivery checkpoint: `docs/specs/block-1/README.md`, 2026-10-23): `B1-E1` (GET-230) owns the restart label and the bittersweet ending (`GDR-SAFE-002`, `GDR-MIS-012`); `B1-Y1` (GET-224) owns Rest −15, the 30-minute research cost, and the all-evening safehouse availability (`GDR-TIME-009`, `GDR-RPG-011`, `GDR-TIME-007`); `B1-V2b` (GET-220) owns the corner-door safehouse entry and cost labels inside its screen; `B1-V5` (GET-229) owns the ending screens.
