---
status: MVP
type: system-specification
tags: [failure, surrender, recovery, paranoia]
canonical: true
---

# Failure, Surrender & Recovery

## 1. Player fantasy and purpose

Failure is factual and cause-specific: the game names only what its ledgers know, preserves player trust, and restores a deterministic attempt through Restart Attempt. Each failure is a short authored scene, and George names the exact cause (`GDR-MIS-012`). There is no Health meter — physical consequence lands as world-minute costs, Paranoia, or capture (`GDR-HLT-004`), so the player reads exactly two pressures all evening: the clock and their own composure. Breakdown at 100 Paranoia is a person surrendering, not a bar emptying (`GDR-PAR-009`). Recovery is an explicit trade of safehouse time rather than passive regeneration or consumable management. The capture incident report reads as the watcher's own file — the desk side of Papers Please and Orwell, inverted onto the watched (design lineage per `GDR-GOV-009`); it opens after the capture scene as a secondary “What they saw” card (`GDR-FAIL-002`). Medicine returned but validation missed is a bittersweet ending, not a failure (`GDR-MIS-012`). This implements `GDR-HLT-004`, `GDR-PAR-008`, `GDR-PAR-009`, `GDR-PAR-010`, `GDR-TIME-009`, `GDR-FAIL-001`, `GDR-MIS-012`, `GDR-SAFE-002`, and the failure contract in [[11 Level 0 Vertical Slice Contract]].

## 2. Player-visible verbs

- Preview a Paranoia, time, or named consequence before choosing an authored confrontation or escape option.
- Accept or avoid an authored physical consequence.
- Return to the safehouse and Rest.
- Watch the short failure scene and hear George name the exact cause (`GDR-MIS-012`).
- Choose **Restart from departure · HH:MM**, which restores `OperationAttemptBaseline` (`GDR-SAFE-002`), or choose Menu.

## 3. Starting state and prerequisites

- A new Level 0 run begins at the Calm tier (internal Paranoia `0`).
- The Paranoia slider and tier are always visible in the top-right Paranoia panel; the value is never printed (`GDR-UI-008`, `GDR-PAR-011`).
- Physical consequences exist only as authored events that cost world minutes, raise Paranoia, or end in capture. No ambient, movement, curfew, or tactical damage source exists. Curfew onset while outside the safehouse is a one-time Paranoia source, not a physical consequence (`GDR-PAR-010`).
- Rest is available only through the safehouse action and uses the time/recovery contract in [[44 Safehouse, Save & Restart Attempt]].
- Restart Attempt becomes available after a normal run failure only when a compatible `OperationAttemptBaseline` exists.

## 4. Complete happy-path behavior

1. Before an authored interception, escape, or other physical consequence, the game shows the supported option, its gate verdict with reason, and the likely Paranoia, time, or named cost.
2. Resolution applies only the authored consequence and immediately communicates its source and amount.
3. The Paranoia tier remains visible throughout the attempt and has no hidden derived effect beyond its declared ability locks.
4. After a costly consequence, the player may reach the safehouse and choose Rest. Rest advances time by 30 world minutes and removes `15` Paranoia (`GDR-TIME-009`).
5. If a run-level failure occurs, a short authored scene plays, George names the exact cause, and the surface offers **Restart from departure · HH:MM** and **Menu** (`GDR-MIS-012`, `GDR-SAFE-002`).
6. Restart Attempt restores `OperationAttemptBaseline` without post-departure stress, time, facts, device state, objectives, or outcomes.
7. If midnight arrives after the medkits were returned to Lira but before transit validation, the run ends with the bittersweet ending instead of a failure (`GDR-MIS-012`).

## 5. State model and transitions

- Paranoia reaching `100` stages the surrender/freeze/bolt of `GDR-PAR-009` and enters `L0_FAILED` with `failure.breakdown`; the tier model and recovery rules remain owned by [[60 Paranoia]].
- Final authored interception failure enters `L0_FAILED` with `failure.capture`; a second unsupported breakaway is capture (`GDR-TIME-008`).
- Reaching `00:00` before the medkits are returned to Lira enters `L0_FAILED` with `failure.deadline`.
- Reaching `00:00` after the medkits are returned but before outbound transit validation ends the run with the bittersweet ending; it does not enter `L0_FAILED` (`GDR-MIS-012`).
- Detecting a retired save schema enters the incompatible-save flow with `failure.save_incompatible`; it does not create a partial run.
- Successful Restart Attempt restores the compatible `L0_OPERATION_DEPARTED` baseline. New Game clears all Level 0 state and returns to cover-select.

## 6. Rules and tuning values

- The three normal run failures are breakdown, capture, and deadline (`GDR-HLT-004`); `failure.save_incompatible` is the one technical screen.
- Authored physical consequences declare a world-minute cost, a Paranoia amount, a capture path, or a named combination; every selectable consequence is previewed. Interception adds `+10` Paranoia; a forced breakaway costs `+20` Paranoia and `10` world minutes (`GDR-PAR-010`). A second unsupported breakaway is capture (`GDR-TIME-008`).
- Safehouse Rest advances `30` world minutes and removes `15` Paranoia (`GDR-TIME-009`).
- Paranoia recovery follows `GDR-PAR-010`: safehouse Rest at −15 for 30 world minutes (`GDR-TIME-009`); the two one-use grounding actions of `GDR-PAR-006` at +10 world minutes/−10 Paranoia each; and hiding until a pursuit ends, which gives the one-time −5 of `GDR-PAR-007`; any further hiding relief is `OPEN-PAR-002`. There is no other passive gain or decay. Dialogue grants no relief.
- Paranoia event amounts follow `GDR-PAR-010`. Overlap, sampling, and caps remain unresolved in `OPEN-PAR-001`; its recorded recommendation must remain isolated provisional tuning until accepted.
- The exact fiction for capture failure and the narrative reason for the midnight deadline remain unresolved in `OPEN-NAR-012` and `OPEN-NAR-007`; the approved mechanical failure conditions remain in force without invented explanation. Breakdown staging (surrender, freeze, or bolt) is chosen per context by authored content under `GDR-PAR-009`.
- Midnight is a failure only while the medkits have not been returned to Lira. Medkits returned but transit not validated by midnight is the bittersweet ending, not a failure (`GDR-MIS-012`). Once both are complete, the operation deadline cannot fail or end the completed run.
- Every failure plays a short authored scene; George then names the exact cause; the restart button reads **Restart from departure · HH:MM** / **Заново з виходу · HH:MM**, where HH:MM is the saved departure time (`GDR-MIS-012`, `GDR-SAFE-002`).
- The evidence-limited capture incident report keeps the content rules of `GDR-FAIL-001`. It opens after the capture scene and George's line as a secondary “What they saw” card on one button; Esc returns to the scene (`GDR-FAIL-002`).
- Failure, completion, debrief, and recovery decision surfaces pause time and autonomous simulation.

## 7. Inputs from other systems

- [[42 Surveillance, Security & Civilian Behavior]] and authored interception nodes supply previewed stress, time, capture, or named consequences.
- [[60 Paranoia]] supplies the current tier, visible cause, and the breakdown transition.
- [[80 Day-Night Cycle]] supplies the current time, deadline transition, and pause ownership.
- [[44 Safehouse, Save & Restart Attempt]] supplies Rest eligibility, autosave state, baseline compatibility, and restoration data.
- [[92 Character, Covers, Abilities & Research]] supplies gate outcomes; failure adds no undeclared gate modifier.
- [[91 Quests & Objectives]] and transit state determine whether midnight can still fail the operation.

## 8. Effects on other systems

- Consequences contribute their world-minute costs and Paranoia deltas to `Level0OutcomeLedger` and may change Lira, George, dossier, and debrief wording.
- Breakdown, capture, or midnight before medkit return moves the mission to `L0_FAILED` with a stable failure ID. Midnight after medkit return but before validation plays the bittersweet ending instead (`GDR-MIS-012`).
- Rest changes Paranoia and world time together and may therefore alter which infiltration timing remains available.
- Restart Attempt restores the authored departure mission, clock, knowledge, objectives, and resources from `OperationAttemptBaseline`; versioned runtime data reconstructs baseline devices, while post-departure outcomes are discarded rather than restored from an outcome-ledger snapshot.
- Physical consequences grant no reward of any kind.

## 9. UI, world, audio, and George feedback

- The top-right Paranoia panel shows the continuous slider and tier at every target viewport, and the protagonist lane shows the cover and ability states (`GDR-UI-008`). The Paranoia value is never printed.
- Every Paranoia change names its source at the moment it occurs; its delta appears only on cost chips and in George's lines (`GDR-PAR-011`). Every time cost is visible on the evening timeline (`GDR-TIME-006`).
- Restart Attempt treatment follows when the event occurred: pre-departure events become part of the immutable departure baseline, while post-departure events are discarded by Restart Attempt.
- A choice with a possible cost previews the likely Paranoia, time, or named consequence before confirmation.
- Failure plays its cause-specific scene, then George names the staged surrender, confirming actor/system, or missed deadline; an incompatible schema names the schema conflict. No surface shows only a generic mission-failed label (`GDR-MIS-012`).
- Authored consequence, safehouse, failure, Restart Attempt, and completion cues come from [[49 Audio]] and must be paired with readable visual/text feedback.
- George may explain the verified current tier, the last authored cause, and known recovery options, and he names the exact cause after a failure scene (`GDR-MIS-012`); he cannot calm the protagonist, remove stress, or choose Restart Attempt.

## 10. Failure, recovery, and Restart Attempt behavior

| Failure ID | Trigger | Required message | Recovery action |
|---|---|---|---|
| `failure.breakdown` | Paranoia reaches `100` | Short scene of the staged surrender/freeze/bolt per context (slice scene: the protagonist sits on the stop bench and waits to be found); George then names the factual, evidence-limited contributing source; no hallucination framing | **Restart from departure · HH:MM** (`OperationAttemptBaseline`) or New Game |
| `failure.capture` | Final authored capture-escape gate fails; a second unsupported breakaway is capture (`GDR-TIME-008`) | Short scene (slice scene: the guard politely reads the name from the screen — "Thank you for being verifiable."); George then names the exact cause. The Hidzu Corporation report/map contains only real sightings, detected tampering, Needle verification, and capture evidence; unseen route gaps stay disconnected; it opens as a secondary card after the scene (`GDR-FAIL-002`) | **Restart from departure · HH:MM** (`OperationAttemptBaseline`) or New Game |
| `failure.deadline` | `00:00` before the medkits are returned to Lira | Short scene (slice scene: the stop board changes to RECONCILIATION COMPLETE); George then names the unfinished requirement; no capture claim | **Restart from departure · HH:MM** (`OperationAttemptBaseline`) or New Game |
| `failure.save_incompatible` | Retired schema detected | Incompatibility and New Game requirement | New Game only; no partial Restart Attempt |

Scenes and lines above are approved tone from `docs/slice-bible.md` §9, not final text.

The bittersweet ending is not a failure: at `00:00` with the medkits returned but transit not validated, Lira's scene plays ("The medicine made it. You didn't. Around here that counts as a good night." — approved tone, not final text), with **Restart from departure · HH:MM** and End demo (`GDR-MIS-012`; slice bible §9).

Safehouse Rest (−15 for 30 world minutes, `GDR-TIME-009`), the two grounding actions (−10 for 10 world minutes each, `GDR-PAR-006`), and hiding until a pursuit ends, which gives the one-time −5 of `GDR-PAR-007`, are the complete recovery set (`GDR-PAR-010`); any further hiding relief is `OPEN-PAR-002`. Restart Attempt is restoration, not healing of the failed live state.

## 11. Content-authoring requirements

- Every physical consequence needs a stable source, an approved cost expressed in time/Paranoia/capture, a pre-choice preview where selectable, immediate source feedback, an outcome-ledger effect, and debrief wording.
- Every failure path needs one stable failure ID, its cause-specific read model, a short authored scene, George's exact-cause line, compatible Restart Attempt behavior, and New Game behavior (`GDR-MIS-012`). Only capture uses the typed surveillance incident report (a secondary card after the scene, `GDR-FAIL-002`); deadline and breakdown never borrow that presentation, though breakdown's cause line stays equally evidence-limited.
- Author the bittersweet ending (Lira's scene at midnight after medkit return without validation) in English and Ukrainian (`GDR-MIS-012`).
- Author breakdown staging variants (surrender, freeze, bolt) per context class with bilingual parity.
- Author capture and deadline prose using approved rules or the explicit reversible recommendations from `OPEN-NAR-012` and `OPEN-NAR-007`; unresolved prose remains provisional and blocks final narrative acceptance.
- Author the Transit Road vending-machine and Market Ring/Outer Space shrine grounding actions plus the qualifying difficult escape exactly once per attempt; dialogue supplies no recovery.
- English and Ukrainian failure, recovery, and consequence nodes must produce identical state changes.

## 12. Edge cases and prohibited shortcuts

- No damage meter, ambient chip damage, tactical damage ticks, enemy-HP exchange, random damage, or unpreviewed selectable consequence.
- No passive recovery, consumable relief, or walking-based recovery in Level 0.
- No injury state, limp, movement penalty, civilian injury reaction, or condition-derived detection/gate modifier beyond the declared tier locks.
- No hallucination, false clue, fake objective, or dishonest UI at any tier.
- No generic failure message, invented surveillance evidence, connected unseen route segment, capture framing on non-capture failures, silent reset, post-departure baseline overwrite, or failure after transit is valid.
- No failure framing for the bittersweet ending, and no printed Paranoia value on any failure or ending surface (`GDR-MIS-012`, `GDR-PAR-011`).
- No partial migration of a retired schema and no corrupted/default-filled Restart Attempt.

## 13. Removed behavior

- `GDR-REM-004`: tactical damage and combat failure loops.
- `GDR-REM-007`: deep inventory, consumables, equipment, durability, crafting, ammo, and hotbar dependencies.
- The Health meter, `failure.health`, Health-restoring Rest, and authored Health costs per the superseded `GDR-HLT-001` through `GDR-HLT-003`; physical consequence now expresses as time, Paranoia, or capture under `GDR-HLT-004`.
- Recoverable breakdown, `Pressure`, passive curfew gain, and passive outdoor decay are replaced by the approved Paranoia and recovery contract; the terminal breakdown ending is `GDR-PAR-009`.
- Generic fatal-collapse recap without staged surrender is not current behavior.
- Rest removing `40` Paranoia (`GDR-TIME-003`); superseded by `GDR-TIME-009` (−15 for 30 minutes).
- Curfew alone causing no Paranoia gain (`GDR-PAR-004`); superseded by `GDR-PAR-010` (+5 once at curfew onset while outside the safehouse).
- Paranoia tier shown in the protagonist lane (`GDR-UI-005`); superseded by the top-right Paranoia panel of `GDR-UI-008`.
- `failure.deadline` at midnight after medkit return but before transit validation; superseded by the bittersweet ending of `GDR-MIS-012`.
- A failure surface that opens on the cause summary or report; superseded by the authored scene and George's cause line of `GDR-MIS-012` (the capture report follows as a secondary card, `GDR-FAIL-002`).
- The player-facing label **Restart Attempt** (`GDR-SAFE-001` wording); superseded by **Restart from departure · HH:MM** (`GDR-SAFE-002`).

## 14. Post-MVP extensions

- `GDR-POST-001` postpones a small managed inventory and consumables. It does not approve consumable relief or alter Level 0 recovery.
- `GDR-POST-002` postpones an expanded confrontation interface. It does not add combat damage to Level 0.
- No Health system, injury simulation, or additional condition resource is an approved Level 0 or Post-MVP promise without a new decision.

## 15. Human-play acceptance examples

- `AC-L0-011`: choose a supported interception option after reading its gate verdict and likely time/Paranoia cost; confirm only the authored cost occurs.
- `AC-L0-014`: reach Paranoia `100` through normal play, watch the staged surrender scene, hear George name a truthful contributing source with no hallucination framing, choose **Restart from departure · HH:MM**, and confirm the departure state returns exactly.
- `AC-L0-015`: reach midnight before returning the medkits, see the deadline failure scene and George's cause line, restart from departure, and confirm departure time returns; then return the medkits, let midnight arrive before validation, and confirm the bittersweet ending plays instead of a failure.
- `AC-L0-016`: validate transit and confirm later time cannot produce deadline failure.
- `AC-L0-028`: compare capture, deadline, and breakdown endings; each plays its scene and George's cause line first; only capture uses the surveillance report/map (a secondary card after the scene, `GDR-FAIL-002`), route gaps remain disconnected, and each other cause stays simple and factual.
- `AC-L0-030`: at the Breaking tier, confirm every declared fragile ability shows locked with its tier reason while hardened abilities pass, then recover below the boundary and confirm unlock.
- Take a costly consequence, Rest at the safehouse, and confirm `+30` minutes and Paranoia `−15` occur together; the panel shows the slider move and no number.
- Confirm the restart button shows the saved departure time, in English and Ukrainian.

## 16. Owning Linear ticket

`T7A` (`GET-216`) owns condition/failure data, the breakdown ending, and the renamed baseline/Restart Attempt contract (absorbing `T3A`/`GET-211`). `T8A` (`GET-212`) owns surveillance evidence for capture; `T9A` (`GET-213`) owns cause-specific failure presentation; `T10A` (`GET-214`) owns grounding/city content. `T3` (`GET-203`), `T8` (`GET-208`), `T9` (`GET-209`), and `T10` (`GET-210`) retain their existing parent-system ownership. Historic Health-era scope remains with `T7` (`GET-207`) as delivered evidence.

Block 1 ownership (delivery checkpoint: `docs/specs/block-1/README.md`, 2026-10-23): `B1-E1` (GET-230) owns ending logic — the bittersweet ending, Lira's debrief variants, and the restart label (`GDR-MIS-012`, `GDR-SAFE-002`); `B1-V5` (GET-229) owns the failure, bittersweet, debrief, and end-card screens (`GDR-MIS-012`, `GDR-FAIL-002`, `GDR-MIS-014`); `B1-Y1` (GET-224) owns the Paranoia sources, Rest −15, and the capture rule of a second unsupported breakaway (`GDR-PAR-010`, `GDR-TIME-008`, `GDR-TIME-009`).
