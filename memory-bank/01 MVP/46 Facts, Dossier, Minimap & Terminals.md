---
status: MVP
type: system-specification
tags: [facts, dossier, minimap, terminals]
canonical: true
---

# Facts, Dossier, Minimap & Terminals

## 1. Player fantasy and purpose

Knowledge is practical leverage with an exact source. The general fact ledger remains binary, while only Cold Iron has a separate four-state evidence chain. The dossier preserves that evidence, the known-places map in the dock visualizes only known places, world labels and objects mark places in the street, and each terminal performs one grounded function. Choosing a contact is choosing a route: each preparation contact holds the only key to one way in (`GDR-MIS-011`). This implements `GDR-FACT-001`, `GDR-FACT-002`, `GDR-UI-003`, `GDR-UI-008` (known-places map lane), `GDR-UI-009`, `GDR-MIS-004` through `GDR-MIS-008`, `GDR-MIS-011`, `GDR-MIS-012`, `GDR-TIME-007`, `GDR-DLG-005` (object panel), and `GDR-SUR-005` through `GDR-SUR-009`.

## 2. Player-visible verbs

- Acquire a fact through authored dialogue, physical discovery, observation, or explicit inspection.
- Open the dossier and review facts with their provenance and designated effects.
- Read the known-places map in the dock and inspect known places and objective precision; inspect known devices and contexts through Observation.
- Read world labels that mark known places and bilingual civic displays in the street.
- Explicitly inspect the optional manifest, attempt or bypass recognition, and optionally spend five world minutes to copy recognized evidence.
- Operate `terminal.camera_loop`, `terminal.cache_locker`, and `terminal.outbound_transit` when their declared prerequisites are met.
- Read a terminal's single function, requirement, gate status, result, or exact unavailable reason before returning to the world.

## 3. Starting state and prerequisites

- At `L0_SAFEHOUSE_INTRO`, the safehouse and Lira meeting point are known.
- No device is known unless it is physically visible from the starting context. Opening the known-places map, dossier, Observation, or George cannot reveal unknown content.
- The known-places map starts with the safehouse, Lira, and the protagonist.
- The fact ledger is empty except for initialization knowledge explicitly represented by the safehouse/Lira starting state.
- `terminal.outbound_transit` is visible at the safehouse but unavailable until `fact.transit.credential_issued` exists and remains deadline-bound until successful validation.
- The camera-loop and cache-locker terminals require physical discovery, range, and their authored capability/access prerequisites.

## 4. Complete happy-path behavior

1. Lira's authored briefing records mission facts for the seized medkits, two route timings, midnight deadline, and passage bargain, each with source provenance.
2. The player consults at least one of the two preparation contacts, Naila and the courier (`GDR-MIS-011`). Each conversation adds only its designated camera, terminal, shipping-pattern, delivery-window, and public-behavior facts. The courier's delivery protocol is the only key to the public check; Naila's camera map is the only key that reveals the service gap.
3. Physical discovery adds stable location, camera, hiding, or blending facts. The known-places map and Observation update only from those known facts.
4. The player reaches a terminal, explicitly opens it, reads its single function and prerequisites in the object panel, and confirms an available action while simulation is paused.
5. The camera terminal applies the designated technical ability and the supporting operational fact to the single Level 0 camera set once per attempt; the cache terminal explicitly releases the medkits as a mission object.
6. The player optionally inspects the manifest. `naila_warning` guarantees recognition; otherwise the visible authored recognition gate, passed by the designated perception ability or its declared costed path, resolves success or fail-forward.
7. Recognition advances `ColdIronEvidenceState` but does not copy the manifest. A separate explicit copy action costs five world minutes, adds no gate, and advances to `manifest_copied`. Missing or leaving evidence never blocks medkit recovery.
8. After explicit medkit return, Lira's debrief scene plays and Lira issues the transit credential. The player explicitly validates it at the safehouse terminal before midnight, disabling deadline failure, updating continuation state, and opening the demo end card (`GDR-MIS-012`).

## 5. State model and transitions

- A fact key transitions from unknown to known only through its declared authored source. Acquisition stores stable key, source/provenance, and acquisition context.
- Duplicate acquisition may add or refine provenance but cannot reapply effects, rewards, gate outcomes, or objective transitions.
- A designated fact may reveal, clarify, unlock, or guarantee only its named outcome. It never increments a generic knowledge score.
- Known locations/devices/contexts derive the known-places map and Observation state; New Game and Restart Attempt restore the appropriate ledger rather than leaving presentation-owned knowledge behind.
- `ColdIronEvidenceState` transitions monotonically `unknown → naila_warning → manifest_recognized → manifest_copied`. Naila can advance only the warning step; inspection plus the warning or the designated perception ability advances recognition; explicit copying advances the final step after five world minutes.
- A terminal is unavailable until its range and authored prerequisite are satisfied, available for its single function when satisfied, and complete/idempotent after its declared success. It cannot transition another terminal's state.
- `fact.transit.credential_issued` enables the outbound terminal only after medkit return; `fact.transit.validated` completes the second deadline requirement and opens the demo end card (`GDR-MIS-012`).
- A contact's route key is usable only inside its window (`GDR-TIME-007`): the public gate check only 21:00–22:00 and only with the courier's protocol; the service gap and camera terminal only from 22:00 and only with Naila's camera map. Facts learned from a contact remain after that contact leaves.

## 6. Rules and tuning values

- Facts use stable keys and acquisition provenance and have only designated authored effects.
- There is no generic intel, trust, reputation, evidence score, or fact currency.
- There is no universal rumor/confirmed/leverage grading. `ColdIronEvidenceState` is a dedicated mission chain and does not change `FactLedger` semantics.
- At least one of the two preparation contacts is required. The courier's delivery protocol is the only key to the public check (21:00–22:00, 10 world minutes, in view of the post); Naila's camera map is the only key that reveals the service gap (from 22:00). Abilities strengthen a route (Steady Voice, Terminal Craft) but never replace a contact. Both routes exist (`GDR-MIS-011`).
- Contact availability is data (`GDR-TIME-007`): Lira all evening; the courier until 21:30; Naila until 22:00. A contact who leaves walks away in the world; facts learned earlier remain.
- The courier is Ban Kenta, shown as Ban (`GDR-SET-010`). Internal IDs such as `fact.brant.*` stay; only visible names and text change.
- The district minimap is the first dock card (`GDR-UI-008`). Like the May 2026 minimap it draws the district's buildings and pavements, and over them only discovered places and cameras (`GDR-UI-003`)—no hiding contexts, routes, or arrows—in a fixed frame around the playable streets. It never issues movement, reveals the safest route, or exposes unknown surveillance.

| Map element | Treatment |
|---|---|
| District | Building footprints and pavements of the block, always shown |
| Places | Only the known safehouse, Lira, Naila, the courier, HIDZU, and the camera terminal |
| Known cameras | Muted triangle, point up, 6 CSS px per side (`GDR-UI-003`); hiding contexts are not shown |
| Precise place | Solid dot in the text colour |
| Current step target | Solid amber dot |
| Imprecise place | Dashed muted circle |
| Label | Top right of the dot, DM Mono, muted |
| Protagonist | Ring in the text colour |

- Places in the street are marked by labels and objects—the safehouse door, the locker, the gate, the board—never by rings on the asphalt (`GDR-UI-009`). The safehouse label stays visible from mission acceptance until the route is validated.
- Civic displays are bilingual: game-language lines plus a Japanese status line (`GDR-UI-009`). Their first line is cyan, the colour of city screens (`GDR-UI-007`).
- Terminal UI pauses time and autonomous simulation while open. Terminals and the locker use a separate object panel without George (`GDR-DLG-005`). Every terminal states its function before confirmation and names range, capability, network, credential, expiry, or already-complete blockers.
- `terminal.camera_loop` answers only from 22:00, to a protagonist holding Naila's camera map and lit Terminal Craft, and affects the one Level 0 camera set once per attempt; with the map always known the loop is clean (`GDR-SUR-014`). Its history is `unused | active | clean | traced`; exact active duration follows `OPEN-SUR-004`, while clean/traced persists until Restart Attempt.
- `terminal.cache_locker` only opens/releases the medkit mission object. `terminal.outbound_transit` only validates an issued, unexpired credential.
- Manifest recognition is guaranteed only by `naila_warning`; otherwise the visible deterministic recognition gate (`gate.manifest_recognition`) applies and fails forward. Copying requires explicit confirmation, costs exactly five world minutes, and has no second gate.
- Exact gate keys — the designated ability, designated fact, or declared costed path per gate — follow `GDR-RPG-009`; a fact affects a gate only by unlocking its designated path.
- The exact dossier layout remains non-final under `OPEN-UI-003`; its recorded wireframe recommendation may drive a reversible implementation pass. The dialogue window is fixed by `GDR-DLG-005`.

## 7. Inputs from other systems

- Authored dialogue supplies Lira, Naila, Ban, interception, George, and debrief fact sources.
- [[41 Movement, Interaction & Observation]] supplies physical discovery, range, explicit interaction, and the known-state inspection boundary.
- [[92 Character, Covers, Abilities & Research]] supplies the held abilities and Paranoia tier that gates consult.
- [[42 Surveillance, Security & Civilian Behavior]] supplies camera/network relationships, connected-loop effects, trace outcome, and context discovery.
- [[91 Quests & Objectives]] supplies the current objective, the current step's target, medkit-return state, credential issuance, deadline, debrief, and completion transitions.
- [[80 Day-Night Cycle]] supplies contact availability and the public-check and service-gap windows (`GDR-TIME-007`).
- [[44 Safehouse, Save & Restart Attempt]] supplies persistence, restoration, safehouse terminal location, and compatibility rules.
- `Level0LayoutContract` supplies stable world anchors and ownership for known locations, contexts, objectives, and all three terminals.

## 8. Effects on other systems

- Facts may change exact objective precision, known map markers, supported dialogue/gate options, terminal understanding, blending clarity, manifest recognition, George answers, Lira response, debrief, and Miami continuation only as declared.
- Naila's facts reveal camera relationships, the connected terminal, and the Cold Iron pattern; her camera map is the only key that reveals the service gap. The courier's facts reveal delivery timing, protocol, and public-route behavior; the courier's delivery protocol is the only key to the public check (`GDR-MIS-011`).
- Camera discovery updates Observation without changing camera behavior. Terminal operation may change the connected camera state or mission object state through its one function.
- Manifest outcome sets `coldIronEvidenceState`, recognition provenance, and optional copy timestamp in `Level0OutcomeLedger` and changes factual debrief/continuation content without blocking completion.
- Transit validation records `transitValidated` and opens the demo end card after the already-required medkit return and Lira's debrief scene (`GDR-MIS-012`).
- Facts grant no generic reward; progression remains safehouse research.

## 9. UI, world, audio, and George feedback

- Fact acquisition names the fact, its source, and its direct designated effect without presenting a generic score increase.
- The dossier groups current run facts and outcomes factually and preserves acquisition provenance.
- The known-places map distinguishes precise from imprecise known places and marks the current step's target in amber; discovered coverage is not drawn on the map and shows in Observation.
- World labels mark known people and places in the HUD style of `GDR-UI-009`; the current step's target is amber with a chevron.
- A civic display shows three lines: a cyan status label, the game-language status, and a smaller muted Japanese line.
- Every terminal has a readable world anchor and a focused object panel that states one function, current prerequisites, visible met/not-met gate status where applicable, result, and unavailable reason. George does not speak inside it (`GDR-DLG-005`).
- Manifest presentation explains the current chain state, whether Naila's warning or the designated perception ability caused recognition, and that copying costs five world minutes before confirmation.
- George may summarize verified ledger facts and compare only known risk. He must answer unknown state as unknown and cannot acquire, invent, or apply a fact.
- Fact, dossier, minimap, terminal, objective, and completion cues use [[49 Audio]] families with equivalent visual/text feedback.

## 10. Failure, recovery, and Restart Attempt behavior

- At least one preparation contact is required (`GDR-MIS-011`). Without the courier's protocol or Naila's camera map there is no way in: from 22:00 with neither contact consulted, the current step reads `No way in tonight`. Missing one contact closes only that contact's route.
- Missing manifest recognition or a fact other than a route key never blocks medkit recovery or primary mission completion; it produces less clarity, fewer open gate paths, or a factual missed-evidence outcome.
- A terminal unavailable state names the blocker and leaves its state unchanged. It never performs a fallback action on another system.
- A traced camera loop succeeds at its declared function but persists the trace and moves the network to at least `Suspicious`; the one camera use remains spent until Restart Attempt.
- Midnight with the medicine not returned to Lira is the midnight failure. Medicine returned but validation missed before midnight is a separate bittersweet ending, not a failure (`GDR-MIS-012`).
- Restart Attempt restores only pre-departure facts, `ColdIronEvidenceState`, and known world state recorded in `OperationAttemptBaseline`; all post-departure facts, terminal states, camera history, medkits, manifest outcomes, and transit state are removed.

## 11. Content-authoring requirements

The Level 0 fact ledger must implement these current fact families and only their declared effects:

| Fact key | Required source | Designated direct effect |
|---|---|---|
| `fact.lira.medkits_seized` | Lira briefing | Activates mission |
| `fact.lira.public_entrance` | Lira | District-level public-route marker |
| `fact.lira.curfew_service_side` | Lira | District-level service-route marker |
| `fact.lira.midnight_deadline` | Lira | Deadline in the current-step lane |
| `fact.lira.passage_bargain` | Lira | Future credential objective |
| `fact.naila.camera_topology` | Naila | Known camera relationships; designated gate effect; the only key to the service gap from 22:00 (`GDR-MIS-011`) |
| `fact.naila.connected_terminal` | Naila | Exact camera-loop terminal marker |
| `fact.naila.cold_iron_pattern` | Naila | Advances `ColdIronEvidenceState` to `naila_warning`; guarantees later recognition |
| `fact.brant.delivery_window` | Ban | Exact public blending window/objective precision |
| `fact.brant.delivery_protocol` | Ban | Expected blending behavior; the only key to the public gate check, 21:00–22:00 (`GDR-MIS-011`) |
| `fact.world.camera.<id>` | Physical discovery or Naila | Known device in Observation |
| `fact.world.hiding.<id>` | Discovery, contact, or authored observation | Known context in Observation |
| `fact.cache.manifest_present` | Explicit cache inspection | Opens recognition result |
| `fact.cache.cold_iron_recognized` | Naila warning or designated perception ability | Advances to `manifest_recognized`; exposes explicit copy action |
| `fact.cache.cold_iron_copied` | Explicit five-world-minute copy action | Advances to `manifest_copied`; dossier, George, Lira, and continuation evidence |
| `fact.transit.credential_issued` | Lira return | Enables outbound terminal |
| `fact.transit.validated` | Outbound terminal after medkit return | Completes the second deadline requirement and opens the demo end card (`GDR-MIS-012`) |

Each authored fact needs a stable key, source node/world anchor, provenance payload, acquisition rule, duplicate rule, designated effect, dossier/minimap/George/debrief text, Restart Attempt behavior, and equivalent English/Ukrainian semantics. Each terminal needs a stable ID, one function, world anchor, range/prerequisites, visible gate status where applicable, success state, idempotent repeat state, unavailable reasons, and world/UI/audio feedback.

Civic displays are bilingual: game-language lines plus a Japanese line under the status line (`GDR-UI-009`). Status lines and their Japanese lines:

| EN | UK | JA |
|---|---|---|
| Evening services | Вечірні рейси | 夜間運行中 |
| Final service | Останній рейс | 最終便 |
| Closed at 22:00 | Зачинено о 22:00 | 22時に受付終了 |
| Access accepted | Доступ прийнято | 認証済み |
| Manual review | Ручна перевірка | 手動確認中 |
| Remain in lane | Залишайтеся у смузі | レーン内でお待ちください |
| Deliveries until 22:00 | Доставки до 22:00 | 配送受付は22時まで |
| Sector review active | Діє перевірка сектора | 区域確認中 |
| Follow verification | Дотримуйтеся процедури | 確認手順に従ってください |

Narrative prose must not resolve pending fiction by implication. Lira is a Filipina nurse of the unregistered clinic (`GDR-SET-008`); her history with the protagonist and her seat on the cargo route are `GDR-SET-011`, the beneficiaries `GDR-SET-012` and the seizure `GDR-SET-013`; the deadline explanation remains in `OPEN-NAR-007`. Exact manifest contents remain in `OPEN-NAR-008`. Naila is an Indonesian former technical intern who cabled HIDZU cameras and lost her status when the programme ended (`GDR-SET-008`). The courier is Ban Kenta, a Japanese insider (`GDR-SET-010`); his name, biography, and knowledge provenance remain in `OPEN-NAR-011`. Civic displays and PA announcements carry a Japanese line under the game-language line; wider signage copy and cultural review remain in `OPEN-NAR-014`.

## 12. Edge cases and prohibited shortcuts

- No opening a knowledge surface to reveal an unknown camera, route, entrance, context, manifest significance, or objective location.
- No fact as a generic score, currency, buff, relationship meter, or permission to skip an unrelated gate.
- No universal rumor/confirmed/leverage status and no automatic copy on recognition.
- No duplicate acquisition reapplying an effect or reward.
- No minimap click issuing movement, route preview selecting a safe path, or full-map omniscience.
- No ring on the asphalt as a place marker (`GDR-UI-009`).
- No ability or other fact replacing a contact's route key; no public check outside 21:00–22:00 and no service gap before 22:00 (`GDR-MIS-011`, `GDR-TIME-007`).
- No George line inside the terminal or locker object panel (`GDR-DLG-005`).
- No terminal operating an unrelated camera, door, cache, identity record, district network, or transit state.
- No automatic medkit pickup, manifest recognition, credential issuance, or transit validation through proximity.
- No procedural, LLM-invented, or presentation-derived fact key or effect.

## 13. Removed behavior

- `GDR-REM-009`: procedural dialogue/quests, storylets, runtime LLM facts, and witness/gossip simulation.
- `GDR-REM-010`: generic trust, karma, and faction-reputation meters.
- Deep inventory/evidence stacks, generic intel currency, automatic pickup, and proximity mission completion.
- Remote magic hacking, district-wide disable, EMP, automatic door control, and unrelated terminal functions.
- Full minimap route planning and unknown-device reveal.
- `GDR-MIS-003`, superseded by `GDR-MIS-011`: Naila and Ban as optional contacts, and completing the mission after consulting neither.
- A failure for missed transit validation after the medicine was returned, replaced by the bittersweet ending of `GDR-MIS-012`.
- Hiding contexts drawn on the dock map, and rings on the asphalt as place markers, replaced by the known-places map (discovered places and cameras, `GDR-UI-003`) and labels/objects (`GDR-UI-008`, `GDR-UI-009`).

## 14. Post-MVP extensions

- Future campaign facts may extend the same stable-key, provenance, designated-effect, persistence, and factual-debrief model, but no additional Level 0 fact category is implied.
- `GDR-POST-007` allows compatible continuation data toward Miami only after Level 1 exists.
- Deep inventory, broader reputation, procedural narrative, and unrestricted AI-generated knowledge are not approved extensions of this system.

## 15. Human-play acceptance examples

- `AC-L0-002`: acquire the courier's facts and verify that his delivery protocol passes the public gate check between 21:00 and 22:00 and that the public route's precision/blending changes.
- `AC-L0-003`: acquire Naila's facts, verify that the service gap appears only from 22:00, find the connected terminal, and verify camera loop/trace behavior affects only the connected network group.
- `AC-L0-004`: skip both contacts; at 21:50 George says there is no way in without one of them, and from 22:00 the current step reads `No way in tonight` (`GDR-MIS-011`).
- `AC-L0-005` through `AC-L0-007` and `AC-L0-025`: prove all four `ColdIronEvidenceState` values, Naila/ability recognition provenance, explicit five-minute no-gate copying, and missed/uninspected outcomes while medkit completion remains possible.
- `AC-L0-016`: return medkits, play Lira's debrief scene, receive the credential, validate transit explicitly, and see actual facts and outcomes in the dossier and on the demo end card.
- Return the medicine and let midnight pass before validation: the bittersweet ending plays, not a failure.
- On the district minimap, see the buildings and pavements and only discovered places and cameras (`GDR-UI-003`); the current step's target is amber and no hiding context or route is drawn. In the street, see the safehouse label after accepting the mission and no ring on the asphalt; the TRANSIT display shows three lines with Japanese.
- Talk to the courier, then wait past 21:30: he walks away with his trolley, and his facts stay in the dossier.
- Restart Attempt after acquiring post-departure facts and operating terminals; confirm only pre-departure knowledge and terminal state return.

## 16. Owning Linear ticket

`T9` (`GET-209`) owns facts, dossier, minimap, terminal UI/infrastructure, George integration, and localization infrastructure. `T9A` (`GET-213`) owns the Cold Iron chain, copy action, and legible gate/evidence presentation. `T7` (`GET-207`) owns deterministic gates and persisted ledger/schema data; `T8A` (`GET-212`) owns camera-group history; `T10` (`GET-210`) owns authored fact/dialogue/terminal content and end-to-end acceptance.

Block 1 ownership (delivery checkpoint: `docs/specs/block-1/README.md`, 2026-10-23): `B1-V2b` (GET-220) the known-places map lane (`GDR-UI-008`); `B1-V3` (GET-222) world labels, place markers, and bilingual civic displays (`GDR-UI-009`); `B1-V4` (GET-225) the terminal and locker object panel (`GDR-DLG-005`); `B1-Y1` (GET-224) contact route keys, contact costs, and the stage timetable as data (`GDR-MIS-011`, `GDR-TIME-007`); `B1-Y2` (approved spec only, no registered key) contacts walking away when they leave; `B1-E1` (GET-230) the validation, bittersweet, and end-card sequence (`GDR-MIS-012`); `B1-C0` (approved cast spec under GET-217) the courier's Japanese name (`GDR-SET-008`).
