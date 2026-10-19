---
status: MVP
type: content-state-specification
level: 0
---

# Level 0 Content and State Matrix

**Block 1 authority — 2026-10-19 (`GDR-GOV-012`):** the "Block 1 decisions" section of [[12 Game Design Decision Register]] and the exact values in `docs/specs/block-1/` replace earlier rules where this matrix cites them inline.

**Earlier delivery authority — 2026-10-15; its single-owner clause is replaced by `GDR-GOV-012` (`GDR-GOV-010`, `GDR-ART-023`, `GDR-UI-006`):** the requester authorized one coordinated full-slice delivery with one implementation owner. After the separately validated specification commit, wire and play the complete mission before final city art. Internal integration/visual gates replace per-child implementation-commit and requester-acceptance prerequisites for this Goal. Preserve good historical/current UI and the rendering pipeline; rebuild rejected city/actor presentation. Final acceptance, implementation commits, and Linear Done remain with the requester. OPEN recommendations remain explicit reversible trials, not approvals.

This document turns [[11 Level 0 Vertical Slice Contract]] into stable authored identifiers, state transitions, facts, gates, outcomes, and human-play scenarios. Values marked with an `OPEN-*` reference block final acceptance of their affected surface. Their recorded queue recommendation may be implemented only as an explicit reversible provisional trial; no untracked value may be guessed.

## 1. Mission state machine

| State ID | Entry condition | Required player-visible state | Valid next states | Invalid shortcuts |
|---|---|---|---|---|
| `L0_COVER_SELECT` | New Game | Cover fiction, three starting abilities, playable-cover confirmation | `L0_SAFEHOUSE_INTRO` | Direct fixed-character entry |
| `L0_SAFEHOUSE_INTRO` | Valid new character initialized | 18:30, safehouse actions, George opening, Lira objective | `L0_LIRA_BRIEFING` | Operation departure, transit validation |
| `L0_LIRA_BRIEFING` | Explicit interaction with Lira | Mission stakes, two timings, curfew/deadline, passage bargain | `L0_PREPARATION` | Automatic acceptance, package choice |
| `L0_PREPARATION` | Mission accepted | At least one contact required (`GDR-MIS-011`): the courier until 21:30, Naila until 22:00 (`GDR-TIME-007`); waiting/rest/research available; entrances discoverable | `L0_OPERATION_DEPARTED` | Mandatory two-contact sequence; a way in without a contact's key |
| `L0_OPERATION_DEPARTED` | Confirm George's departure readback and explicitly cross the departure boundary/action | `OperationAttemptBaseline`, running clock, current approach objective | `L0_INFILTRATION`, `L0_FAILED` | Baseline after later choices |
| `L0_INFILTRATION` | Enter operation space | Public/service routes, surveillance, terminals, hiding/blending | `L0_MEDKITS_SECURED`, `L0_FAILED` | Proximity pickup, debug objective mutation |
| `L0_MEDKITS_SECURED` | Explicit cache interaction succeeds | Medkits mission object, optional manifest, escape objective | `L0_ESCAPE`, `L0_FAILED` | Immediate mission completion |
| `L0_ESCAPE` | Leave cache interaction context | Resolve Suspicious/Pursuit to Clear, then return-to-Lira objective | `L0_LIRA_RETURN`, `L0_FAILED` | Invisible exit trigger while surveillance remains unresolved |
| `L0_LIRA_RETURN` | Explicit Lira interaction with medkits while the network is Clear | Lira's debrief scene with an outcome line (clean, chase, Cold Iron copy), medkit handoff, transit credential (`GDR-MIS-012`) | `L0_TRANSIT_VALIDATION`, `L0_FAILED` | Proximity handoff or return during active surveillance |
| `L0_TRANSIT_VALIDATION` | Credential issued | Safehouse outbound terminal enabled, deadline active | `L0_DEBRIEF`, `L0_FAILED`; at 00:00 the bittersweet ending (`GDR-MIS-012`) | Automatic validation; failure framing at 00:00 |
| `L0_DEBRIEF` | Explicit valid terminal use before deadline | Transit valid, failure clock disabled; the demo end card: the board confirms the route, one George line, a one-line summary (`GDR-MIS-012`) | `L0_COMPLETE` | Miami load |
| `L0_COMPLETE` | End card acknowledged | `Stay in the quarter`, `End demo` (`GDR-MIS-012`) | terminal/free-roam states only | Placeholder Level 1 |
| `L0_FAILED` | Breakdown at Paranoia 100, capture, or midnight before the medkits are returned | Cause-specific authored scene, George's exact-cause line, **Restart from departure · HH:MM**, New Game (`GDR-MIS-012`, `GDR-SAFE-002`) | restored `L0_OPERATION_DEPARTED` or `L0_COVER_SELECT` | Silent reset, stale partial state, invented capture evidence |

The bittersweet ending has no state ID yet in this matrix. It ends the run at 00:00 when the medkits were returned but transit was not validated, plays Lira's scene, and offers **Restart from departure · HH:MM** and `End demo` (`GDR-MIS-012`; slice bible §9).

## 1A. Cross-system transition ledger

This ledger reconciles the complete player journey. “Feedback” always includes equivalent readable meaning; audio and color may reinforce but never exclusively carry a required state.

| Transition | State owner | Triggering player action | Prerequisites / blockers | Facts or gates | Required feedback | Persistence / Restart Attempt | Outcome-ledger write | Specification / ticket |
|---|---|---|---|---|---|---|---|---|
| New Game → Cover-select | Application + identity domain | Select New Game | No incompatible hydration in progress | None | Four authored covers, one playable and three visibly disabled; no numeric allocation | Selection is not persisted; New Game clears prior Level 0 state | None | [[92 Character, Covers, Abilities & Research]] / T7A |
| Cover-select → Safehouse | Identity + lifecycle | Confirm the playable cover | Cover valid and enabled | No gate | Cover purpose, starting abilities, world load, George opening, current step 1/5 (`GDR-UI-010`) | Create version-3 autosave; Restart Attempt absent | None | [[92 Character, Covers, Abilities & Research]], [[44 Safehouse, Save & Restart Attempt]] / T3, T7A |
| Safehouse → Lira briefing | Mission + dialogue | Move and explicitly interact with Lira | Lira available/in range; overlay focus valid | Optional authored Lira gate only where catalogued | Exact dialogue, pause, objective context, George quiet | Autosave may record current safehouse run; Restart Attempt absent | Contact interaction only after authored effect | [[90 Dialogue]], [[91 Quests & Objectives]] / T9, T10 |
| Briefing → Preparation | Mission | Explicitly accept Lira's bargain | Stakes, two timings, deadline, passage stated | Lira facts acquired with provenance | Current beat, dossier facts, route-level markers, mission cue | Pre-departure state persists; Restart Attempt absent | `acceptedAt`, `contactsConsulted += lira`, facts | [[90 Dialogue]], [[46 Facts, Dossier, Minimap & Terminals]] / T9, T10 |
| Preparation → Departure | Safehouse + persistence | Consult one or both contacts (first conversation 15 world minutes, `GDR-MIS-011`), review George's exact readback, then confirm departure | Mission accepted; requester-approved v6 departure seed; unsafe actions under `OPEN-SAFE-001`; without a contact there is no way in (`GDR-MIS-011`) | At least one contact's key: the courier's delivery protocol or Naila's camera map; contact gates completed or skipped | Real departure time, contacts, the Paranoia tier, held abilities, and Restart Attempt meaning | Immutable `OperationAttemptBaseline` created before later world mutation | `departedAt`, contacts/facts, primary timing begins | [[32 GET-205 Reference-Native Layout Contract]], [[44 Safehouse, Save & Restart Attempt]], [[80 Day-Night Cycle]] / T3, T7, T10, GET-211 |
| Departure → Infiltration | Mission + movement | Cross into operation space through public or service approach | Route active for time/context: public check 21:00–22:00, service gap from 22:00 (`GDR-TIME-007`); movement/collision/interaction valid | The public check needs the courier's protocol; the service gap needs Naila's camera map (`GDR-MIS-011`); known route facts refine clarity | World route identity, camera/context discovery, objective precision, ambience | Running state checkpointed; Restart Attempt remains immutable | `primaryTiming`, facts discovered | [[41 Movement, Interaction & Observation]], [[80 Day-Night Cycle]] / T3, T8, T10 |
| Infiltration → Medkits secured | Mission + terminal | Reach and explicitly operate cache locker, then explicitly take medkits | Range/access; not captured/broken-down/deadline-failed | Visible authored access gate if defined | One-function terminal result, mission-object acquisition, escape beat | Post-departure state saved normally but excluded from Restart Attempt | `medkitsRecovered = true` | [[46 Facts, Dossier, Minimap & Terminals]], [[93 Inventory (MVP)]] / T9, T10 |
| Cache → Manifest outcome | Facts + gates | Explicitly inspect or intentionally leave the manifest; after recognition, explicitly copy or leave it | Manifest present; inspection in range | Naila's warning, `ability.spot_patterns`, or the visible five-minute study path resolves `gate.manifest_recognition`; copying adds no gate | Exact recognition/miss reason; explicit copy confirmation and five-world-minute cost; George only after known result | Post-departure evidence/gate outcome discarded on Restart Attempt | `coldIronEvidenceState`, `manifestCopyCompletedAt` | [[46 Facts, Dossier, Minimap & Terminals]], [[92 Character, Covers, Abilities & Research]] / T7A, T9, T10, GET-213 |
| Medkits secured → Escape resolved | Surveillance network | Leave cache, break sight, change direction, use valid hiding/blending or resolve interception | `ObservationEvidence` plus a valid `SurveillanceRuleBreakEvidence`; context eligibility; Paranoia below breakdown | Context/gate requirements visible; contact facts only designated effects | Source, last-known position, network transition, Paranoia cause, Needle/security/audio/George | All post-departure network/resource state discarded on Restart Attempt | network peak, camera-group history, Needle, contexts, interception, Paranoia | [[42 Surveillance, Security & Civilian Behavior]], [[70 Stealth]] / T8, GET-212 |
| Escape → Lira return | Mission + dialogue | Reach Lira while eligible and explicitly hand over medkits | Medkits held; network Clear; before deadline | Debrief predicates read current facts/outcomes | Lira's debrief scene with the clean, chase, or Cold Iron copy line (`GDR-MIS-012`), handoff, credential issuance, objective update | Handoff persists in autosave but Restart Attempt stays departure | `medkitsReturned = true`; credential fact | [[90 Dialogue]], [[91 Quests & Objectives]] / T9, T10 |
| Lira return → Transit validation | Safehouse + terminal | Return to safehouse and explicitly operate outbound terminal | Credential issued, unexpired, eligible safehouse action, before midnight | No unrelated check; terminal validates one credential function | Expiry/result, objective completion, deadline disabled, validation cue | Transit result persists; Restart Attempt remains departure until run ends | `transitValidated = true`, `completedAt` candidate | [[44 Safehouse, Save & Restart Attempt]], [[46 Facts, Dossier, Minimap & Terminals]] / T3, T9, T10 |
| Lira return → Bittersweet ending | Clock + mission | None: 00:00 arrives | Medkits returned; transit not validated | None | Lira's scene; not a failure; **Restart from departure · HH:MM** and `End demo` (`GDR-MIS-012`; slice bible §9) | Restart from departure restores the full immutable baseline | `medkitsReturned = true`, `transitValidated = false`; no `failureCause` | [[43 Failure, Surrender & Recovery]], [[91 Quests & Objectives]] / B1-E1, B1-V5 |
| Validation → Debrief | Mission + identity | See and acknowledge the demo end card | Medkits returned and transit valid | Ledger predicates only | The board confirms the route, one George line, and a one-line summary of time margin, route, contact, peak Paranoia tier, interceptions, and Cold Iron (`GDR-MIS-012`; slice bible §9) | Completed autosave stores final cover/ability/outcome state | `completedAt`; no invented outcome | [[91 Quests & Objectives]], [[92 Character, Covers, Abilities & Research]] / T7A, T9, T10, B1-E1, B1-V5 |
| Debrief → Stay / End | Lifecycle | Select `Stay in the quarter` or `End demo` | End card acknowledged | None | Exact terminal choice and consequence | Completed run persists; no new Restart Attempt attempt or Miami scene | No new mission outcome | [[11 Level 0 Vertical Slice Contract]] / T10 |
| Any active run → Failure → Restart Attempt | Paranoia, surveillance, clock, persistence | Failure trigger, then explicit **Restart from departure · HH:MM** or New Game | Exact failure cause; compatible `OperationAttemptBaseline` required for Restart Attempt | No reroll or hidden override | Short authored scene, George names the exact cause, restoration meaning (`GDR-MIS-012`, `GDR-SAFE-002`) | Restart Attempt restores the full immutable baseline; New Game clears all | `failureCause` belongs to failed-attempt evidence only | [[43 Failure, Surrender & Recovery]], [[44 Safehouse, Save & Restart Attempt]] / T3, T7A, T8, T10, B1-E1, B1-V5 |

## 2. Objective contract

| Objective ID | Player-facing intent | Activates | Completes | Failure behavior |
|---|---|---|---|---|
| `l0.meet_lira` | Meet Lira outside the safehouse | Level initialization | Lira briefing opened | Cannot fail independently |
| `l0.accept_bargain` | Hear Lira's offer and decide | Lira briefing | Explicit acceptance | Declining keeps conversation available; no run failure |
| `l0.prepare_or_depart` | Consult at least one contact, then begin the operation | Mission accepted | Operation departure | Without a contact there is no way in (`GDR-MIS-011`); from 22:00 with neither contact the step reads "No way in tonight" |
| `l0.recover_medkits` | Enter the logistics site and recover the supplies | Operation departure | Explicit cache recovery | Run-level failures only |
| `l0.inspect_manifest` | Optional: inspect Hidzu Corporation shipping data | Cache area discovered | Recognized or intentionally left/missed | Never blocks primary objective |
| `l0.escape_network` | Leave the site and resolve surveillance | Medkits secured | Network Clear permits Lira return | Capture, breakdown, or deadline failure |
| `l0.return_medkits` | Return the supplies to Lira | Escape begins | Explicit handoff dialogue | Deadline remains active |
| `l0.validate_transit` | Validate outbound passage at the safehouse | Credential issued | Explicit terminal validation | Midnight before completion plays the bittersweet ending, not a failure (`GDR-MIS-012`) |
| `l0.debrief` | See the demo end card | Transit valid | End card acknowledged | Cannot fail after valid transit |

The dock's current-step lane shows the step returned by `currentStep` (`GDR-UI-010`): five steps with the exact rows of `docs/specs/block-1/V2-hud.md` (V2b), listed in [[91 Quests & Objectives]]; the amber world target reads the same function. Preparation and optional evidence appear as compact indicators and in the dossier.

## 3. Beat and pacing matrix

These beat ranges are observation aids for tuning; they are not Approved values and their maxima are not intended to stack into one run. The approved pacing targets are the balance runs of `GDR-TIME-008`, and the requester's eight-beat storyboard is in [[11 Level 0 Vertical Slice Contract]].

| Beat ID | Target duration | Clock | Required content | Decision or ability expression | Exit proof |
|---|---:|---|---|---|---|
| `beat.cover_select` | Under 1 min | Paused | Four authored covers; The Neighbor playable; three future covers visibly disabled | Cover identity and starting ability preview, with no numbers | Cover persisted |
| `beat.safehouse` | 1 min | 18:30, paused in overlays | George opening, safehouse affordances | Inspect or leave | Lira objective understood |
| `beat.lira` | 1–2 min | Paused | Bargain, medkits, timings, deadline, passage | Dialogue gate only where authored | Mission accepted |
| `beat.prepare` | 0–4 min | Mixed | Naila, the courier (Brant until B1-C0), wait/rest/research | Consult one or both contacts (15 world minutes per first conversation, `GDR-MIS-011`); choose timing or complete an eligible research option (30 world minutes, `GDR-RPG-011`) | `OperationAttemptBaseline` readback ready |
| `beat.approach` | 2–3 min | Running | Three-loop city reading, entrances, public/service contexts | Observation and route choice | Site boundary entered |
| `beat.infiltrate` | 3–4 min | Mixed | Camera, terminal, drone risk, hiding/blending | Declared ability, fact, costed path, or avoidance | Cache reached |
| `beat.cache` | 1–2 min | Paused in terminal | Medkits, optional manifest | Naila fact, `ability.spot_patterns`, or five-minute study | Mission object secured |
| `beat.escape` | 2–3 min | Running | Clear/Suspicious/Pursuit response | Declared ability/fact/cost path, hiding, or blending | Lira safely reachable |
| `beat.return` | 1–2 min | Paused | Handoff, Lira's debrief scene (`GDR-MIS-012`), credential | Consequence acknowledgment | Credential issued |
| `beat.validate` | 1 min | Mixed | Safehouse return and terminal | Time management | Transit valid, or the bittersweet ending at 00:00 |
| `beat.debrief` | 1–2 min | Paused | Demo end card: the board, one George line, a one-line summary, Miami as a promise only (`GDR-MIS-012`) | Outcome reading | Complete state |

The demo lasts about 20 minutes: about eleven real minutes of running evening at 30× plus paused reading and observation (slice bible §6, `GDR-TIME-008`). Route-specific targets are the four balance runs of `GDR-TIME-008` — careful public, careful service, sloppy, and a second unsupported breakaway as capture — automated as reducer tests from `docs/specs/block-1/tools/balance_model.py`.

## 4. Fact ledger

| Fact key | Source | Provenance stored | Direct effects | Debrief/continuation effect |
|---|---|---|---|---|
| `fact.lira.medkits_seized` | Lira briefing | dialogue node and timestamp | Activates mission | Establishes humanitarian outcome |
| `fact.lira.public_entrance` | Lira briefing | Lira | District-level public-route marker | Records route knowledge |
| `fact.lira.curfew_service_side` | Lira briefing | Lira | District-level service-route marker | Records route knowledge |
| `fact.lira.midnight_deadline` | Lira briefing | Lira | Shows deadline in the current-step lane | Failure/debrief context |
| `fact.lira.passage_bargain` | Lira briefing | Lira | Enables future credential objective | Miami handoff provenance |
| `fact.naila.camera_topology` | Naila | contact and node | Reveals known camera relationships; the only key to the service gap from 22:00 (`GDR-MIS-011`) | Notes technical preparation |
| `fact.naila.connected_terminal` | Naila | contact and node | Exact camera-loop terminal marker | Notes technical preparation |
| `fact.naila.cold_iron_pattern` | Naila | contact and node | Advances `ColdIronEvidenceState` from `unknown` to `naila_warning`; guarantees manifest recognition when inspected | Strong evidence interpretation |
| `fact.brant.delivery_window` | Brant | contact and node | Exact public blending window/objective precision | Notes social preparation |
| `fact.brant.delivery_protocol` | The courier (Brant until B1-C0) | contact and node | The only key to the public check, 21:00–22:00 (`GDR-MIS-011`); reveals expected blending behavior | Notes social preparation |
| `fact.world.camera.<id>` | Physical discovery or Naila | source, position, time | Device on minimap/observation | Camera awareness summary |
| `fact.world.hiding.<id>` | Physical discovery, contact, or authored observation | source, position, time | Hiding context on minimap/observation | No generic reward |
| `fact.cache.manifest_present` | Cache context | explicit inspection | Opens recognition result without grading the general fact | Evidence attempted |
| `fact.cache.cold_iron_recognized` | Naila warning, `ability.spot_patterns`, or the five-minute study path | exact gate-resolution cause | Advances `ColdIronEvidenceState` to `manifest_recognized` | Explains recognized but undocumented evidence |
| `fact.cache.cold_iron_copied` | Explicit five-world-minute copy action | terminal/interaction ID and timestamp | Advances `ColdIronEvidenceState` to `manifest_copied` | Changes Lira/Miami handoff |
| `fact.transit.credential_issued` | Lira return | Lira return node | Enables outbound terminal | Confirms bargain honored |
| `fact.transit.validated` | Outbound terminal after medkit return | terminal ID and time | Completes second deadline requirement | Complete outcome |

Naila's camera map is the only key that reveals the service gap and camera terminal from 22:00 (`GDR-MIS-011`, `GDR-TIME-007`); the Naila fact key that carries it is `fact.naila.camera_topology`. Fact keys keep `brant` after B1-C0 renames the courier; only visible names change.

Facts never increment a generic score and remain binary acquired/not-acquired entries. Duplicate acquisition may update provenance but cannot duplicate effects or rewards. `ColdIronEvidenceState` is a separate monotonic four-state chain—`unknown → naila_warning → manifest_recognized → manifest_copied`—not a universal rumor/confirmed/leverage layer.

## 5. Deterministic gate catalog

The lock tier is approved: every `fragile` ability locks at Uneasy (`GDR-PAR-011`). The exact ability catalog, `fragile`/`hardened` tags, and per-gate key mapping are governed by `OPEN-ABL-001`; the ability IDs below are its recorded reversible recommendation, not approved tuning. Route entry is not a gate alternative: the courier's protocol is the only key to the public check and Naila's camera map the only key to the service gap; abilities strengthen a route but never replace a contact (`GDR-MIS-011`). Implementers may use only these recorded recommendations as reversible provisional data; they may not choose among alternatives or infer a key from prose. Every authored gate keeps at least two real solutions among its ability, fact, and costed paths (`GDR-RPG-009`); for interception nodes the second solution may be a sibling gate family offered by the same node.

Provisional ability set (social-forward cover starts with the first three; all `fragile` abilities lock at Uneasy (40), `GDR-PAR-011`): `ability.read_people` (`fragile`), `ability.negotiate` (`fragile`), `ability.blend_in` (`fragile`), `ability.steady_voice` (`fragile`), `ability.spot_patterns` (`fragile`), `ability.terminal_craft` (`hardened`), `ability.trace_discipline` (`hardened`), `ability.slip_away` (`hardened`), `ability.quiet_feet` (`hardened`).

| Gate ID | Context | Ability path | Fact path | Costed path | Success | Fail-forward |
|---|---|---|---|---|---|---|
| `gate.lira_read_stakes` | Lira briefing | `ability.read_people` | None | Listen longer: +5 world minutes | Reveals Lira's immediate personal risk | Mission remains available without private inference |
| `gate.naila_opsec` | Naila preparation | `ability.trace_discipline` | None | Press her: small declared Paranoia cost | Naila shares trace-risk detail | Core topology fact still available; trace detail withheld |
| `gate.brant_credibility` | Brant preparation | `ability.negotiate` | None | Buy time with him: +10 world minutes | Exact behavior phrase and window | Broader timing fact only |
| `gate.public_blend` | Public check, 21:00–22:00 | `ability.blend_in` | `fact.brant.delivery_protocol` is a prerequisite, not a key (`GDR-MIS-011`) | Wait for a busier window: +10 world minutes | Enter blending context cleanly | Suspicion increases; route remains recoverable |
| `gate.camera_loop` | Connected terminal, from 22:00, shown only with Naila's camera map (`GDR-TIME-007`) | `ability.terminal_craft` | None | On-foot avoidance remains the declared alternative route | Camera loop begins | Terminal explains the missing ability; avoidance remains |
| `gate.camera_trace` | Successful loop | `ability.trace_discipline` | `fact.naila.camera_topology` | Accept declared trace risk | No trace | Loop succeeds but traced; network becomes Suspicious |
| `gate.manifest_recognition` | Optional manifest | `ability.spot_patterns` | `naila_warning` guarantees | Study it: +5 world minutes | `manifest_recognized`; explicit copy becomes available | Manifest presence recorded; significance missed; medkits and escape remain available |
| `gate.intercept_composure` | Authored interception: talk your way out, once per evening (`GDR-ESC-003`) | `ability.steady_voice` | None | Break away: +10 world minutes and +20 Paranoia; a second breakaway is capture (`GDR-ESC-003`) | Talk it down for 5 world minutes and keep the cover | Without Steady Voice, or after its one use this evening, only the breakaway remains |
| `gate.pursuit_hide` | Pursuit recovery | `ability.quiet_feet` | Authored hiding context is prerequisite, not a key | None | Network falls to Suspicious | Needle verifies the context; Pursuit continues |

Interception has exactly two answers, talk or break away (`GDR-ESC-003`); whether Slip Away still exempts the protagonist, or keeps a third answer, is reviewed under `OPEN-ABL-001`.

Before selection, every displayed gate shows met or not met with its exact reason — the missing ability, the locking tier, the missing fact, or the declared cost. Result presentation reuses the identical verdict and inputs. A locked `fragile` ability names its tier; `hardened` abilities never lock. Every nonfatal catalog failure must commit its declared worse-but-real effect; only the final failed capture-escape option may terminate the attempt.

## 6. Surveillance transition matrix

Exact exposure rates and durations remain acceptance decisions under `OPEN-SUR-001` through `OPEN-SUR-004`; only their recorded recommendations may be used as reversible provisional data.

| From | Trigger | To | Stored evidence | Player feedback | Recovery |
|---|---|---|---|---|---|
| Clear | A camera or Needle has valid visibility **and** observes restricted-area breach, protected interaction, medkit removal, failed verification, or detected camera-feed change | Suspicious | raw observation plus typed rule-break source, last-known position, time | Surveillance state under the clock reads Suspicious (`GDR-UI-008`; amber is reserved for step, time, and cost by `GDR-UI-007`), attributable source direction, Paranoia cause | Break observation and use credible context |
| Suspicious | Concern decays after unobserved credible recovery | Clear | cleared source plus retained attempt history | Calm confirmation; first qualifying difficult escape may grant −5 Paranoia once | Recognition resets; ordinary public visibility is harmless again |
| Suspicious | Continued valid visibility paired with active rule-break evidence, failed verification, or Needle verification | Pursuit | confirmed typed source, last-known position, time/confidence | Crimson Pursuit, red edge pulse (`GDR-PAR-011`), Needle/security warning; pursuit start +10 Paranoia (`GDR-PAR-010`) | Break sight, change direction, hide/blend |
| Pursuit | Sight broken but search unresolved | Pursuit | updated last-known evidence only when observed | Search focuses old position | Keep moving/prepare context |
| Pursuit | Successful authored hiding/blending recovery | Suspicious | cleared true position; retained last-known history | Search continues at prior location | Remain credible until concern clears |
| Any | A valid observer sees a detected camera-feed change after the one-use loop | Suspicious minimum | raw observation, camera-group `traced` history, and typed rule break | Successful loop plus explicit trace warning | Normal Suspicious recovery; trace history persists until Restart Attempt |

Ordinary public camera visibility with no rule break leaves `Clear` unchanged and causes no Paranoia. Normal solid geometry and occlusion create blind spots; no special off-grid zones exist. No transition may originate from hidden coordinates, pass through solid geometry, or enter capture except through the final failed capture-escape after valid evidence-driven escalation.

## 7. Hiding and blending context schema

Every context has:

- stable ID and world anchor;
- type: `hiding` or `blending`;
- discovery source;
- occupancy bounds;
- line-of-sight entry rule;
- valid network states;
- required behavior/fact/gate;
- drone verification behavior;
- exit behavior;
- world, HUD, audio, and George feedback;
- failure result.

Minimum authored content:

| Context ID | Type | Route | Required fiction |
|---|---|---|---|
| `hide.service_recess` | hiding | Curfew/service | Recess blocks camera sight and has a readable entrance |
| `hide.maintenance_bay` | hiding | Curfew/service | Bay supports verifier search behavior |
| `hide.transit_structure` | hiding | Shared return | Structure supports direction-change recovery |
| `blend.delivery_activity` | blending | Dusk/public | Civilians/service workers create credible movement pattern |
| `blend.public_queue` | blending | Dusk/public | Transit/bus shelter has a visible queue start and exit, a bench with an exact authored two- or three-seat capacity, and a separate standing envelope; occupancy never exceeds visible capacity, the context is populated at 18:45 and blends until 23:30 (`GDR-TIME-007`) |

Café blending is available until 22:00 (`GDR-TIME-007`); its context ID is not yet authored in this table.

Final count and placement remain acceptance decisions under `OPEN-LAYOUT-003` and `OPEN-CIV-001`; their recorded recommendations may be tested in reversible layout/content data.

Block 1 staging (`GDR-SET-009`): a quiet evening with six to eight people in view, each with a place and a job — Lira by the crossing lamp, Naila at the stop board, the courier (Brant until B1-C0) at the service entrance with a trolley, a guard facing the street, a patrol circling the yard (circuit 90 s before 22:00, 60 s after, `GDR-TIME-007`), two or three residents at the café and on the stop bench, and an occasional passer-by on sidewalks only. A café with an awning, tables, and planters sits on the left plaza. Exact schedules and counts per stage remain `OPEN-CIV-001`; security counts beyond the guard and patrol remain `OPEN-SEC-001`.

GET-205 v6 replaces random ambient allocation with an authored mission-stage minimum at the reference-native plan slots. `blend.public_queue` owns exactly two seated slots plus one standing slot at the transit shelter; it may resolve as eligible only while those three runtime actors and the authored schedule are active. Two additional seated café patrons occupy declared Transit Road restaurant furniture; they do not create a generic blend zone beyond the café blending of `GDR-TIME-007`. `blend.delivery_activity` remains unavailable with the explicit absent-population reason until GET-208 authors its group. All figures are runtime-owned and absent from environment plates. Under `GDR-SUR-013`, T5 also retains the public restricted-area guard and Needle, removes the static service-entrance guard, and adds no detection/trespass behavior; the closed/open direct gate itself follows [[32 GET-205 Reference-Native Layout Contract]].

## 8. Terminal contract

| Terminal ID | Location | Single function | Prerequisite | Success | Failure/unavailable feedback |
|---|---|---|---|---|---|
| `terminal.camera_loop` | Logistics network access point | Temporarily loop the single Level 0 camera set once per attempt | From 22:00 and only with Naila's camera map (`GDR-TIME-007`); range, Systems action, connected topology, camera-group history `unused` | History becomes `active`, then persists as `clean` or `traced` after expiry | Names missing range/capability/network state or already-spent attempt use |
| `terminal.cache_locker` | Medkit cache | Open/release mission object | Range and authored access condition | Explicit medkit recovery | Names blocker; never controls cameras or transit |
| `terminal.outbound_transit` | Safehouse | Validate issued credential | Credential, before midnight, range | Transit valid; deadline disabled | Names missing credential, expiry, or already-valid state |

Terminal UI pauses simulation while open. Each terminal states its function before confirmation and cannot operate unrelated systems.

## 9. Dialogue node map

Exact prose is authored under T10; infrastructure and state effects are owned by T9.

| Node family | Required content | State effects | Required variants |
|---|---|---|---|
| `lira.intro` | Recognition, immediate exposure, meeting purpose | none | First meeting / repeat |
| `lira.briefing` | Medkits, Hidzu Corporation site, dusk/curfew, deadline, passage | mission accepted; core facts | Cover- and fact-sensitive optional lines |
| `lira.return` | Explicit handoff in Lira's debrief scene (`GDR-MIS-012`) | medkits returned; credential issued | Clean, chase, Cold Iron copy (`GDR-MIS-012`) |
| `naila.preparation` | Camera topology and camera map, terminal, shipping pattern | Naila facts; first conversation 15 world minutes (`GDR-MIS-011`) | Gate outcomes where authored; repeat summary |
| `brant.preparation` | The courier (Brant until B1-C0): delivery window, protocol, public behavior | Brant facts; first conversation 15 world minutes (`GDR-MIS-011`) | Gate outcomes where authored; repeat summary |
| `interception.<context>` | Short grounded confrontation | cost, escape, or capture | Only supported gate options |
| `george.context.<state>` | Authored question and bounded answer | no world mutation | Unknown/insufficient-evidence response |
| `debrief.level0` | Demo end card: the board confirms the route, one George line, a one-line summary; Miami as a promise only (`GDR-MIS-012`) | Completion | Evidence found/missed and major outcome combinations |

English and Ukrainian use identical node IDs, gate requirements, fact effects, and state transitions.

## 10. Outcome ledger

`Level0OutcomeLedger` records only authored facts needed by Lira, George, dossier, debrief, Restart Attempt diagnostics, and Miami continuation:

| Field | Values |
|---|---|
| `acceptedAt` | world timestamp |
| `departedAt` | world timestamp |
| `completedAt` | world timestamp or null |
| `primaryTiming` | `dusk_public`, `curfew_service`, `mixed` |
| `contactsConsulted` | set of `lira`, `naila`, `brant` |
| `factsAcquired` | stable fact-key set whose entries reference acquisition IDs in `FactLedger`; provenance remains canonical in the ledger rather than being copied into strings |
| `cameraGroupHistory` | `unused`, `active`, `clean`, `traced` |
| `networkPeak` | `clear`, `suspicious`, `pursuit` |
| `needleVerified` | boolean |
| `hidingContextsUsed` | stable ID set |
| `blendingContextsUsed` | stable ID set |
| `interceptionOutcome` | stable outcome ID or null |
| `paranoiaTierPeak` | tier name |
| `researchCompleted` | ability ID list |
| `paranoiaPeak` | integer 0–100 |
| `medkitsRecovered` | boolean |
| `medkitsReturned` | boolean |
| `coldIronEvidenceState` | `unknown`, `naila_warning`, `manifest_recognized`, `manifest_copied` |
| `manifestRecognizedBy` | `naila_warning`, `spot_patterns`, `studied`, `missed`, `not_inspected` |
| `manifestCopyCompletedAt` | world timestamp or null |
| `transitValidated` | boolean |
| `failureCause` | stable failure ID or null |

The ledger does not contain reputation, karma, trust, violence, kills, loot value, package, combat, or procedural storylet fields.

## 11. Failure and recovery matrix

| Failure ID | Trigger | Message must name | Restart Attempt restoration | Prohibited behavior |
|---|---|---|---|---|
| `failure.breakdown` | Paranoia reaches 100 | Short scene of the staged surrender/freeze/bolt per context, then George names a truthful contributing source | `OperationAttemptBaseline` | Hallucination framing or surveillance dossier |
| `failure.capture` | Final authored capture-escape option fails; a second unsupported breakaway is capture (`GDR-TIME-008`) | Short scene, then George names the exact cause; the Hidzu Corporation incident report/map uses only real sightings, detected tampering, Needle verification, and capture evidence, and its place is `OPEN-FAIL-002` | `OperationAttemptBaseline` | Complete reconstructed path, joined unseen gaps, unknown content, tactical battle fallback |
| `failure.deadline` | 00:00 before the medkits are returned to Lira | Short scene, then George names the unfinished requirement | `OperationAttemptBaseline` | Pretended capture, failure after transit is valid, or failure framing when the medkits were returned |
| `failure.save_incompatible` | Retired schema detected | Incompatibility and New Game requirement | No partial Restart Attempt | Silent migration or corrupted defaults |

Every failure plays its short authored scene first, and George names the exact cause (`GDR-MIS-012`); the scenes are in [[43 Failure, Surrender & Recovery]]. The restart action is labelled **Restart from departure · HH:MM** (`GDR-SAFE-002`). Medkits returned but transit not validated at 00:00 is the bittersweet ending, not a failure (`GDR-MIS-012`).

## 12. Safehouse and Operation Attempt Baseline matrix

### Autosave

Stores the current new-schema run at authored safe points. It is not the same object as Restart Attempt.

### `OperationAttemptBaseline`

Created exactly once per attempt after George reads back the real departure time, contacts, the Paranoia tier, held abilities, and restoration meaning and the player confirms departure. It stores:

- schema version;
- cover identity and its authored appearance;
- held abilities and research state;
- Paranoia and tier-announcement history;
- world time;
- mission and objective states;
- contacts visited and facts acquired before departure;
- known locations/devices/contexts;
- safehouse actions already taken;
- departure anchor and deterministic runtime generation;
- content version identifiers required to reject incompatible restoration.

It excludes all post-departure movement, facts, device state, medkit/evidence state, pursuit state, Paranoia changes, time, and outcomes.

The player-facing label is **Restart from departure · HH:MM** / **Заново з виходу · HH:MM**, where HH:MM is the saved departure time (`GDR-SAFE-002`); the code action is `restartAttempt`, and the confirmation pause owner is `restart_attempt_confirmation`. The Level 0 schema is bumped for this contract; stale development saves using retired `retry*` fields are rejected explicitly rather than guessed into the new baseline.

## 13. World semantic contract

The approved mission skeleton first defines required places, route purposes, and stable semantic IDs. `GDR-ART-022` and [[32 GET-205 Reference-Native Layout Contract]] preserve the mission sequence, dynamic-gate outcomes, exactly seven authored roles, source provenance, look, and delivery machinery while regenerating exact streets, anchors, collision, probes, and camera from one requester-accepted live v8 greybox. Every later selected source assembly uses one uniform transform and parcel-complete collection/object/material/transform/bounds/hash provenance; low filler, camera-visible proxy envelopes, repeated donors in one view, generated facades, or source-to-parcel axis fitting fail. After live requester acceptance, that reconciled geometry becomes the accepted `Level0LayoutContract` for:

- district boundary and three traversal loops with stable localized names: `loop.public-contact` / **Transit Road**, `loop.logistics-service` / **Market Ring**, and `loop.outer-escape` / **Outer Space**;
- walkable and blocked surfaces;
- roads, sidewalks, alleys, crossings, plazas, and service zones;
- building footprints and entrances;
- safehouse boundary and actions;
- Lira, Naila, and Brant anchors: Lira by the crossing lamp, Naila at the stop board, the courier (Brant until B1-C0) at the service entrance (`GDR-SET-009`);
- public and service infiltration entrances;
- three terminal anchors and ownership;
- camera anchors, orientation, network relationships, and discovery rules;
- drone launch/search regions;
- hiding and blending contexts;
- objective, medkit, and manifest anchors;
- one-use grounding anchors: vending-machine coffee on Transit Road and shrine near the Market Ring/Outer Space junction;
- threshold ambience anchors: Transit Road restaurant, Market Ring workshop, and safehouse-side apartment;
- `ActorLightRegion` metadata sampled at actor foot anchors for presentation-only semantic amber/cyan tint;
- runtime/Blender semantic masks and projection metadata.

The sparse/fenced compound, old GET-204/v5 grid, prior v6 coordinates, dense-r2 fitted parcel field, composed-r3 plan, and composed-r4 perimeter-ring city are historical and are not preservation constraints. Their source/pipeline evidence remains recoverable. The reference-native mission grammar, real controlled gate, eastern bypass purpose, semantic IDs, exact seven authored roles, and dynamic outcomes survive; v8 re-authors their coordinates and freezes the replacement fixture only after the live layout gate.

## 14. Human-play acceptance matrix

| Case ID | Start/build | Required actions | Expected proof |
|---|---|---|---|
| `AC-L0-001` | New Game | Select the playable cover; enter safehouse; meet Lira | First decision <3 min; cover and mission state correct |
| `AC-L0-002` | Social-forward cover | Consult the courier; pass the public check between 21:00 and 22:00 | The protocol is the key to the check; fact changes objective precision/blending; completion succeeds |
| `AC-L0-003` | Research-expanded cover | Consult Naila; research the technical ability; wait for curfew; loop camera | The service gap and connected terminal appear only from 22:00 and only with her camera map; clean trace outcome possible |
| `AC-L0-004` | The playable cover | Skip both contacts | No way in: the gate takes nothing and the service gap stays hidden; George says so at 21:50; from 22:00 the step reads "No way in tonight" (`GDR-MIS-011`, `GDR-UI-010`) |
| `AC-L0-005` | Naila fact | Inspect manifest | Recognition guaranteed and attributed to fact |
| `AC-L0-006` | Perception ability held | Skip Naila; inspect manifest | The visible recognition gate passes through the ability path |
| `AC-L0-007` | No perception ability or fact | Inspect or skip manifest | Evidence may be missed; medkit mission still completes |
| `AC-L0-008` | Any | Trigger Suspicious; recover through context | Last-known position and Paranoia cause visible; returns Clear |
| `AC-L0-009` | Any | Trigger Pursuit; break sight/change direction/hide | Network searches old position and returns through Suspicious |
| `AC-L0-010` | Any | Allow drone verification | Strong warning; Pursuit transition is understandable |
| `AC-L0-011` | Supported option | Resolve authored interception successfully | Visible requirement/cost; no combat mode |
| `AC-L0-012` | Unsupported/failed options | Fail interception, or attempt a second unsupported breakaway | Capture scene and George's cause line; deterministic restart from departure |
| `AC-L0-014` | High-stress attempt | Reach Paranoia 100 | Staged surrender scene into `failure.breakdown`; George names a truthful contributing source; no dishonest perception; restart from departure restores the departure state |
| `AC-L0-015` | Late attempt | Reach midnight (a) before returning the medkits; (b) after returning them but before validation | (a) Deadline failure scene and George's cause line; **Restart from departure · HH:MM** restores departure time. (b) The bittersweet ending, not a failure (`GDR-MIS-012`) |
| `AC-L0-016` | Completed attempt | Return medkits; validate transit; see the end card | Lira's debrief line matches the outcome (clean, chase, Cold Iron copy); deadline disabled; the end card shows the board, one George line, a one-line summary, and `End demo` / `Stay in the quarter` |
| `AC-L0-017` | English then Ukrainian | Repeat equivalent path | Identical state changes and gates |
| `AC-L0-018` | All target viewports | Exercise opening, dialogue, HUD, observation, Pursuit, Character, dossier, failure, end card | No overflow/corruption; dock 186 of 1080 pixels with compact mode below 0.8 scale (`GDR-UI-008`); no printed Paranoia value; world and actors readable |
| `AC-L0-019` | Active surveillance near safehouse | Reach/cross the safehouse boundary while observed, Suspicious, and in Pursuit; attempt every safehouse action | Entry never clears the network; availability, search behavior, and recovery match the approved or explicitly provisional `OPEN-SAFE-001` rule with explicit reasons and no magical escape. Provisional evidence informs review but cannot close final acceptance. |
| `AC-L0-020` | Clear/public | Remain visibly in ordinary public camera coverage without a rule break; leave and re-enter after recovery to Clear | No concern or Paranoia from visibility alone; recognition reset makes later ordinary visibility harmless |
| `AC-L0-021` | Clear | Trigger each declared rule break while visibly observed, one at a time | Each transition is attributable to restricted breach, protected interaction, medkit removal, failed verification, or detected feed change; occluded attempts do not count |
| `AC-L0-022` | Camera set unused | Loop once; allow expiry; repeat with clean and traced outcomes; Restart Attempt | State is `unused → active → clean|traced`, cannot be reused in-attempt, and resets only with Restart Attempt |
| `AC-L0-023` | Needle patrol | Hear approach; receive verification warning; observe civilian reaction | Named hum/warnings are distinct; civilians only mirror visible events and never report hidden state |
| `AC-L0-024` | Fresh and research-expanded runs | Preview and resolve every catalog gate through each of its paths, including each nonfatal failure | Preview/result verdicts are identical; every nonterminal failure commits its declared worse path; only final capture escape can end the attempt |
| `AC-L0-025` | Cold Iron paths | Skip/consult Naila; miss/recognize manifest; copy recognized manifest | All four states are reachable as authored, copying costs five world minutes and no second check, general facts remain binary |
| `AC-L0-026` | Rising Paranoia | Use both grounding actions, qualifying escape, and enter Uneasy, Shaken, and Breaking | Each grounding is once/attempt for +10 min/−10; escape relief is once for −5; George speaks once per tier entry; each tier's declared locks apply and lift exactly |
| `AC-L0-027` | Running clock with pause/save restoration | Cross 21:00, 21:30, 22:00, and 23:30, including inside a timed action; reload around boundaries | Every street event fires exactly once and reflects the correct crowd/light/audio state; 21:00, 22:00, and 23:30 play stage moments; the courier leaves at 21:30, Naila and café blending end at 22:00, the stop queue ends at 23:30 (`GDR-TIME-006`, `GDR-TIME-007`) |
| `AC-L0-028` | Capture/deadline/breakdown failures | Produce all three cause families | Each plays its scene and George's cause line first; the capture report contains only ledger evidence with disconnected gaps (placement per `OPEN-FAIL-002`); other failures remain cause-specific and never imply capture |
| `AC-L0-029` | All target viewports/languages | Traverse all three named routes, three sound thresholds, and authored actor-light regions | English/Ukrainian route names are stable; ambience is spatial; restrained tint eases without changing movement or detection |
| `AC-L0-030` | Breaking-tier attempt | Hold Breaking (90–99); attempt gates through fragile and hardened ability paths; recover below the boundary | Every declared fragile ability shows locked with its exact tier reason; hardened abilities pass; recovery relights exactly the declared set |
| `AC-L0-031` | Representative tension run | At ~21:26, watch the delivery group prepare to leave; enter the verification lane past its posted exit rule; hold as Needle's hum crosses the queue; pass deterministically with the courier's protocol (`GDR-MIS-011`); confirm a committed cache extraction and watch the mechanism cycle while a camera observes the protected interaction; escape; return via Transit Road | The window visibly degrades into an alternative rather than vanishing; lane exit rules are previewed and exact; the extraction contract snapshots at commitment; `Suspicious` names both sources; one camera holds last-known; a sector advisory appears after its authored latency; the returning street reads differently because of what the network now knows |

All cases use visible controls. Debug bridges may prepare diagnostics but cannot satisfy a player-flow step. `AC-L0-013` is retired together with the Health system; its ID is never reused.
