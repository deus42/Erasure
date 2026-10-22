---
status: MVP
type: readiness-ledger
canonical: true
---

# MVP Readiness Checklist

**Earlier delivery authority — 2026-10-15; its single-owner clause is replaced by `GDR-GOV-012` (`GDR-GOV-010`, `GDR-ART-023`, `GDR-UI-006`):** the requester authorized one coordinated full-slice delivery with one implementation owner. After the separately validated specification commit, wire and play the complete mission before final city art. Internal integration/visual gates replace per-child implementation-commit and requester-acceptance prerequisites for this Goal. Preserve good historical/current UI and the rendering pipeline; rebuild rejected city/actor presentation. Final acceptance, implementation commits, and Linear Done remain with the requester. OPEN recommendations remain explicit reversible trials, not approvals.

Current Goal baseline: the audit identifies preview-only essential interactions and incomplete active HUD integration; city composition and actor presentation are rejected by the requester. No fresh full-slice live proof exists yet. Historical evidence below remains attributable to its build and does not establish current readiness.

This ledger reports evidence against the current Tokyo escape specification. It does not treat the rejected rewrite, green legacy tests, generated assets, or earlier completion claims as proof of the new slice.

Detailed acceptance scenarios live in [[13 Level 0 Content and State Matrix]] and this ledger. Current product rules live in [[Game Design]], [[10 MVP Spine]], [[11 Level 0 Vertical Slice Contract]], and the per-system specifications.

## Block 1 decisions — 2026-10-19

The rules changed on 2026-10-18/19 (Block 1 section of [[12 Game Design Decision Register]]); the code has not changed yet. Until the Block 1 packages land, the live game still follows the older rules in these places, and they count as not ready:

- contacts are optional and the gate also opens through Blend In or manual review (`GDR-MIS-011`);
- a contact talk costs 0–10 minutes and research 15–20 (`GDR-MIS-011`, `GDR-RPG-011`);
- no Paranoia for pursuit start, interception, curfew onset or Needle; rest removes 40 (`GDR-PAR-010`, `GDR-TIME-009`);
- Steady Voice and Spot Patterns lock at Shaken instead of Uneasy (`GDR-PAR-011`);
- no stage moments, timeline, PA schedule, timetable or bittersweet ending (`GDR-TIME-006`, `GDR-TIME-007`, `GDR-MIS-012`);
- the cast follows the old presentation (`GDR-ART-025`, `GDR-SET-008`). The HUD, menu, Character screen, world labels, fonts and world light have landed (`GDR-UI-007` to `GDR-UI-010`, `GDR-ART-024`; V3 world labels live-checked 2026-10-20, requester review pending). The dialogue window and voice (B1-V4a/V4b, `GDR-DLG-004`, `GDR-DLG-005`) and the courier's name Ban (`GDR-SET-010`) were live-checked on 2026-10-22; requester review pending. The five evening endings (B1-V5 with the E1 ending logic, `GDR-MIS-012`, `GDR-MIS-014`, `GDR-FAIL-002`) play as scenes, live-checked from saves on 2026-10-22; the camera move, the end-of-evening board and hiding world labels remain for the scene side of E1.

## Full operation integration — 2026-10-17

Ordinary New Game enters the complete medicine-for-passage operation in the accepted HIDZU scene: Lira's offer, optional Naila/Ban preparation and research, confirmed departure, public delivery or service infiltration, explicit medkit extraction, physical return, Lira handoff, separate outbound validation and factual debrief. Handoff alone never completes the operation. Continue Exploring, saved Continue and immutable departure Restart Attempt are implemented.

Normal-input root playtests completed the public no-contact route, the curfew service route with both contacts/research/manifest copy, and both cover return approaches after interception. Additional evidence covers deadline failure, repeated unsupported breakaway/capture, camera interruption/retry, traced loop history, Needle pursuit and recovery to Clear. These informed runs use read-only diagnostics and remain distinct from independent AI Gamer acceptance. Logs and inspected frames are indexed in [[../../progress/GET-205|GET-205 progress]] and `output/full-slice-2026-10-17/`.

The final visible affordances show local locker readiness, preserve committed extraction before interception, and expose only physically discovered hiding contexts. A screen marker targets usable ground on the player's current side without predicting a safe side from observers or granting recovery. Nearby known contact names use the same physical approach/explicit conversation as actor bodies. Transit text no longer covers Naila, and E/name labels do not overlap. `contact-label-live.log`, `contact-label-1280-live.log` and `contact-label-1920-live.log` prove ordinary New Game, contact body/name interactions, safehouse and departure at all three fixed viewports with measured non-overlap and no browser errors. Interact now correctly appears disabled during Observation and is restored by Resume.

Exact scoped source checks pass: sprite validation, lint/build; 172 Jest suites / 1,202 tests / two snapshots; 80.53% statements/lines, 73.15% branches, 87.59% functions. Harness: 123 tests and typecheck. Commands/logs and all 40 source/tooling hashes are in `output/sol-closeout-2026-10-18/checks.json` and its matching pre-run/verified hash manifests. All 695 tracked code/configuration files checked against the prepared index match the tested candidate. The 29 protected composition/source/cast/HUD CSS/pipeline surfaces remain unchanged. EN/UK and fixed viewports were inspected; the inherited 720px Character control is partly clipped but accessible and working. Its layout remains preserved.

Independent r41 closeout `2026-10-18T06-29-46-922Z-get-205-closeout-d17fd92d` is **PASS: 2/2 valid workers**, each attested as exact `gpt-6.1-sol` / High without fallback and with valid Computer Use transcript integrity. Both ordinary New Games completed all eight probes through actual medkit handoff, outbound validation and visible debrief; all five derived invariants are met and there are no blocking findings or runtime errors. Worker 1 used public delivery without optional contacts, one hiding recovery and zero interceptions, finishing with 249 world minutes remaining. Worker 2 consulted Naila and Ban, physically traversed service-side ground after public authorization, resolved two interceptions, recovered to Clear and finished with 228 minutes remaining. Both retained `workers/worker-*/screenshots/milestone-level0-debrief.png` frames were inspected. The report lives under `output/hidzu-security/candidate/reports/ai-playtests/`; earlier interrupted/locked runs remain historical failures, not acceptance.

Technical mission acceptance is green for this intermediate delivery. Three report warnings were reviewed: one transient reduced-scale native capture restored on the next capture (cause unproven; nonblocking and deferred); the debrief names the recorded public authorization even when the player later walks the service side (copy ambiguity retained, no mission-state loss); optional manifest evidence was skipped and is truthfully absent from the debrief (allowed optional branch, not a regression). The authorized commit contains 40 verified source/tooling files and five scoped documents. Requester verification, first-human pacing and broader canonical presentation/provisional-rule acceptance remain separate human gates; do not mark GET-205 Done. OPEN-PAR-001 remains a reversible two-Paranoia-per-whole-observed-second trial, not an approved value. Historical bounded-encounter claims below do not replace this full-operation evidence.

## Bounded encounter evidence — 2026-10-16

The requester accepted both the composition frame and its live New Game integration, and authorized intermediate local commits on 2026-10-16. Ordinary New Game now uses that frame's source geometry and proportions. The short HIDZU encounter has live normal-input evidence for the worker, guarded barrier, bypass, medkit pickup/return, capture/retry, Observation pause and Continue. Evidence: `output/playwright/hidzu-accepted-2026-10-16/`. This advances the local encounter preview only; it does not mark full MVP gates complete. GET-205 stays non-terminal. The accepted episode checkpoint is `2eb92679`. A subsequent direct-movement feedback pass has normal-control evidence for blocked destinations, keyboard override, and the complete encounter in `output/playwright/hidzu-checkpoint-exact-2026-10-16/`. The AI Gamer gate is blocked before worker launch by the local Codex model-catalog parse error; full closeout and final requester verification remain open.

### Accepted-scene interaction pass — 2026-10-16

The bounded HIDZU episode now has authored optional worker/security choices, active-world six-second extraction with interruption, explicit return and a factual debrief. Internal normal-input journeys and scoped validation are recorded in `progress/GET-205.md`. This improves the playable episode only. Full MVP, unresolved tuning acceptance, the blocked AI Gamer gate and requester verification remain open; no terminal ticket or readiness promotion follows from this pass.

### Accepted-scene guard response trial — 2026-10-16

The bounded HIDZU episode now includes observed last-known investigation, source-cover recovery, physical patrol return and retained search on Continue. The rear patrol pause is tuned around the existing six-second latch. Internal normal-input proof and open checks are recorded in `progress/GET-205.md`; this remains provisional episode pacing, not full GET-208 surveillance or final MVP acceptance.

Bible traceability and isolated model-catalog preflight now pass. Scoped lint/build, all 1,134 Jest tests, full 80.19% statement/line coverage, harness typecheck and 107 harness tests are green. The requester-authorized Computer Use restart restored native clicks; subsequent AI Gamer runs remain blocked by a provider WebSocket disconnect and macOS ScreenCaptureKit -3811 capture failure. The intermediate commit preserves verified repairs without claiming an AI Gamer pass or final acceptance. Exact reports and retained live mission proof are in `progress/GET-205.md`.

### Native gate follow-up — 2026-10-17

The isolated catalog/Bible repairs remain valid. Original-detail capture guidance and exact nonfatal CLI transport-recovery handling now pass typecheck and 112 harness tests. Live worker actions continued after the HTTPS recovery notice, but the latest affected run stopped on a native click argument error before extraction/delivery. Separate native play confirmed worker dialogue, sheltered movement, interception/retry and Observation, without mission completion. Affected and two-worker closeout remain incomplete; no readiness promotion follows. The previous unchanged-game checks (1,134 Jest tests; 80.19% statement/line coverage) were not rerun for this tooling-only pass. Exact reports, limitations and protected-surface verification are in `progress/GET-205.md`.

### Click contract and complete episode replay — 2026-10-17

The native click contract is verified and repaired: accessibility indices are strings; coordinates are finite numeric x/y. Two fresh exact-model smoke tests reach the live episode. Native browser targeting now uses a byte-verified private copy of the pinned browser to avoid other projects’ test instances without relaxing ownership checks. Typecheck and 115 harness tests pass. Fresh scoped lint/build, 1,134 Jest tests and 80.15% statement/line coverage pass.

The complete HIDZU episode passes an instrumented normal-input replay from New Game through both worker facts, the screened bypass, extraction, return and explicit case delivery. Detection/search/cover recovery, saved search on Continue, capture/retry and the mobile debrief are also exercised. Evidence: `output/playwright/hidzu-click-contract-2026-10-17/`. This uses read-only state/camera diagnostics for timing and targeting, not injected completion, and does not substitute for a fresh black-box worker. Accepted composition, HUD and pipeline remain unchanged.

The isolated native affected run still lacks delivery and a terminal verdict; its actions continued after transport recovery notices until roughly the 15-minute budget. The next native inspection is externally blocked by the locked Mac. Affected/two-worker closeout and requester verification remain incomplete; no full-MVP or terminal ticket promotion. Exact limitations and follow-up are in `progress/GET-205.md`.

Shared-workspace replay on the existing port-5174 server also passes with no browser errors: `output/playwright/hidzu-shared-final-2026-10-17/`. Both clean and recovered deliveries and the completion screenshot are verified; the user's open tab/save were not changed.

## Evidence states

- **Not started:** no current implementation evidence exists.
- **Partially evidenced:** some relevant behavior or asset exists, but the complete current contract has not been demonstrated.
- **Ready for requester review:** automated and human-control internal evidence is complete; requester acceptance is pending.
- **Accepted:** requester has verified the committed build against the current contract.
- **Blocked:** a named unresolved decision or external dependency prevents final acceptance or complete proof. It does not prevent a reversible provisional trial unless the row says so explicitly.

Percent-complete estimates are not used. Every row names the evidence required to change state.

## Documentation and governance

| Gate | State | Required evidence / current note |
|---|---|---|
| Canonical Game Design Bible hub and MVP Spine | Ready for requester review | The canonical authoring package provides the whole-game reading experience, concise product contract, chronological journey, and 21 detailed system chapters. The forensic audit covers all 214 original structured rounds, 45 later structured clarifications, and later prose corrections. The requester-approved correction defines a separate finalized-only in-game projection rather than exposing raw canonical Markdown. |
| Player-facing in-game Game Design Bible | Partially evidenced | Approved contract: sixteen exhaustive finalized-only chapters; equivalent English/Ukrainian catalogs; start-menu, paused-menu, and eligible `F1` access; responsive reference-manual layout; localized search/navigation; accessible focus/input ownership; composable transient `bible` pause; no run/save/Restart Attempt mutation; independent Approved-decision/topic traceability; live proof at all specified breakpoints. The reader already exists as recoverable implementation; verify its preserved presentation and integration in the final candidate. GDR-GOV-010 replaces the single-active-ticket delivery gate. |
| Level 0 vertical-slice contract | Ready for requester review | Complete 15–20 minute contract is traceable; unresolved choices are blocked explicitly in the review queue rather than guessed. |
| Decision Register | Ready for requester review | 191 unique current/removed/postponed/superseded decisions map to canonical documents and exact owning tickets, including GET-211–GET-215; unresolved choices retain explicit acceptance gates and never render in the player reference. |
| Per-system specifications | Ready for requester review | All 21 canonical system specifications pass the exact 16-section template and ticket-ownership checks. |
| Content/state matrices | Ready for requester review | 13 mission states, 9 objectives, 17 facts, 11 gates (catalog per `OPEN-ABL-001`), 3 terminals, 4 failure IDs, 30 acceptance cases (`AC-L0-013` retired; `AC-L0-030` and `AC-L0-031` added), the end-to-end transition ledger, and 43 explicit unresolved `OPEN-*` blockers validate; the two removed queue items resolve atomically through approved decisions. |
| Plot Bible alignment | Ready for requester review | Tokyo/Hidzu Corporation and preserved Cold Iron continuity align; undecided narrative facts remain visible under stable `OPEN-NAR-*` IDs. |
| Architecture and Roadmap alignment | Ready for requester review | Typed ownership, provenance/idempotency, sequence, and gates align with the canonical design and no removed runtime path is current authority. |
| Linear program alignment | Ready for requester review | GET-139 and GET-201–GET-210 were rewritten from the complete canonical program; GET-179 was expanded; GET-211–GET-215 were created as `Improvement`/`Todo` children under the requested parents. All 17 descriptions pass normalized semantic parity, requested dependency relations pass live readback, and existing parent states remain unchanged. |
| AGENTS governance | Ready for requester review | Specification precedence, OPEN lifecycle, Linear copy/readback, implementation stop conditions, recovery protection, and acceptance gates are explicit. |
| Documentation commit | Blocked on requester authorization | The original GET-201 package is committed separately at `b50a4cd5290490cc8ab8c3521a2c22acaa1afdce`. This validated Fable-alignment specification/Linear package is intentionally uncommitted. No GET-211–GET-215 or GET-179 modernization gameplay work may begin until the requester explicitly authorizes the separate documentation commit. |

The original program entry gate opened with its reviewed documentation commit, but this Fable-alignment package creates a new documentation gate for GET-211–GET-215 and GET-179 modernization. Existing delivered evidence remains historical foundation; no newly specified gameplay starts until this package is separately authorized and committed. Open decisions follow [[14 Specification Review Queue]]: they block final acceptance of affected surfaces, while documented reversible provisional trials may be built for live evaluation only after the documentation gate opens.

## Level 0 player-flow readiness

| Gate | State | Acceptance evidence required |
|---|---|---|
| Cover-select in under one minute | GET-216 implementation complete; live requester acceptance pending | New Game presents The Neighbor as the only playable cover and The Technician, The Commuter, and The Archivist as visibly disabled future covers. The selection contains no free-text name, allocation, or number. Focused component/domain proof covers disabled and confirm behavior plus exact version-3 identity state; fixed-viewport timing and visual acceptance remain required. |
| First story decision within three minutes | Not started | Fresh first-run capture and timing from New Game through meaningful Lira choice. |
| Optional preparation | Not started | Runs with both contacts and with one contact (at least one is required, `GDR-MIS-011`); all remain completable and knowledge differs correctly. |
| Dusk infiltration | Not started | Human-control run proves observation, service/public behavior, blending, cache recovery, and escape. |
| Curfew infiltration | Not started | Human-control run proves schedule shift, cameras, terminal, drone, hiding, cache recovery, and escape. |
| Medkit recovery and Lira return | Not started | Explicit interactions only; no proximity or debug completion. |
| Optional Cold Iron evidence | Not started | The dedicated chain reaches `unknown → Naila warning → manifest recognized → manifest copied`; the explicit copy action costs five world minutes, has no extra check, and remains optional/nonblocking. |
| Transit validation before midnight | Not started | Credential is issued/validated through one-function terminal; exact deadline failure proven. |
| Debrief and ending | Not started | Lira's outcome-ledger-driven debrief scene, then validation, then the end card with Stay in the quarter / End demo (`GDR-MIS-012`); no placeholder Miami load. |
| 15–20 minute first-run target | Not started | Representative human runs recorded without debug shortcuts or long-read clock leakage. |

## RPG readiness

| Gate | State | Acceptance evidence required |
|---|---|---|
| Four covers (historic: appearances and callsign) | GET-216 implementation complete; live acceptance pending | Cover ID owns the authored appearance throughout the safehouse actor, HUD, Character panel, autosave, and `OperationAttemptBaseline`. There is no free-text callsign or independent appearance picker. Three covers remain honestly disabled content; `OPEN-RPG-005` and requester review still block final acceptance. |
| Binary abilities (historic: four attributes and eight skills) | GET-216 foundation implemented; provisional catalog acceptance pending | The nine-ID authored catalog, held-ability state, fragile/hardened tags, named-tier lock derivation, bilingual labels, strict version-3 persistence, and no-number player surfaces have focused proof. Practical mission consequences remain T8A/T9A/T10 integration; `OPEN-ABL-001` remains provisional. |
| Deterministic gates (historic: checks) | GET-216 resolver and shared verdict implemented; content integration pending | The pure catalog/resolver and reusable met/not-met verdict show the exact ability, fact, costed path, or missing reason with no arithmetic or roll. Every catalogued nonterminal gate has another real path. T9A/T10 must mount the same preview/result verdict on final dialogue and mission choices. |
| Character screen | B1-V2c `Profile` sheet implemented and checked live at 1920×1080 and 1280×720 in EN/UK; requester review pending | The paused panel shows cover, named Paranoia tier, lit/locked abilities, known facts, research state, and factual consequences. It contains no callsign field, level, XP, attribute, skill, Health, point allocation, package, perk, equipment, combat, or faction surface. |
| Safehouse research (historic: milestone XP) | GET-216 domain/UI implemented; live fact-acquisition proof pending | Current code: Naila's topology fact plus 20 world minutes grants `ability.terminal_craft`; Ban's protocol fact plus 15 grants `ability.steady_voice`. Each consumes its declared fact, grants once, persists one event, and rejects missing-fact/repeat use. Rule now: each option costs 30 world minutes (`GDR-RPG-011`), changed by B1-Y1; whether research consumes its fact remains `OPEN-ABL-002`. T9A/T10 own normal-flow fact acquisition. |
| Safehouse/debrief level-up | Removed | No level, XP, point, allocation, or level-up state remains in the current version-3 Level 0 contract or player UI. Safehouse research is the only progression verb. |
| Health removal | GET-216 current Level 0 contract and UI converted; live scan pending | Physical consequence is now time, Paranoia, or capture. The active runtime, persistence, Character/HUD, Bible, and failure flow contain no Health state or failure. A temporary constant `health: 100` exists only inside the explicitly named legacy agent-bridge compatibility shim until GET-179. |
| Paranoia tiers and ability locks | GET-216 tier/lock foundation plus GET-214 recovery integration implemented; surveillance integration pending | Internal 0–100 derives Calm/Uneasy/Shaken/Breaking and terminal Breakdown; the number is absent from normal UI. One George entry is recorded per newly crossed tier, fragile abilities lock at declared tiers in current code (rule now: every fragile ability locks at Uneasy (40), `GDR-PAR-011`, changed by B1-Y1), hardened abilities stay lit, and 100 stages surrender as `failure.breakdown`. GET-214 adds two persisted one-use grounding actions at +10 world minutes/−10 Paranoia, the one-use −5 difficult-escape reducer, and authored 40/70/90 George lines. Normal-flow difficult-escape and threshold-source proof still depends on T8A; both grounding actions and the reducers have focused proof, while the Transit Road coffee has human-control confirmation, time-cost, repeat-block, and reload evidence. `OPEN-PAR-001` still owns observation tuning. |

## Movement, observation, and interaction readiness

| Gate | State | Acceptance evidence required |
|---|---|---|
| Direct click-to-move | Implemented; live review pending | The active scene uses direct world intent, immediate replacement, truthful invalid-target reasons, and no route request. Pure movement and entry tests pass; live human feel remains unaccepted. |
| WASD alternative | Implemented; live review pending | Isometric screen-direction input replaces click intent immediately and shares the same collision integrator. Keyboard feel/focus still needs target-viewport play. |
| Collision sliding | Implemented; live review pending | Disc samples and local axis sliding pass deterministic corner/block tests. Narrow-alley and entrance feel still requires human play. |
| Explicit interactions | Partially implemented | One typed resolver proves knowledge, independently derived world ownership, range, solid-geometry occlusion, and authoritative unavailable reasons; automatic discovery cannot leak unknown/wrong-domain targets and safehouse actions require confirmation. A resolved actor interaction cancels the current movement intent and gives the protagonist plus matching named contact one bounded `interact` presentation window, with live Lira proof. Mission objects, hiding, and terminals remain with T8–T10. |
| Focus ownership | Partially evidenced | Menu, Observation, safehouse confirmation, deadline failure, and Escape use additive pause/focus ownership. Confirmation and terminal overlays make the background inert, disable its controls, and reject hidden safehouse mutations. Autosaves strip transient UI owners and hydration derives only terminal pauses. Later overlays still require integration proof. |
| Full-pause observation | Partially implemented | Observation freezes the clock and movement while allowing camera pan/zoom. Acceptance adds exact discovered camera coverage while normal play shows only subtle authored light/reflection warnings; no vignette or observation reward is included. |
| Camera/zoom contract | Rebuild required | GDR-SUP-006 preserves reference/desktop/mobile/overview roles. GDR-ART-023 replaces exact compact zoom/follow/pixel freezes; verify reference proportions and edge safety in the new candidate. |

## Surveillance and escape readiness

| Gate | State | Acceptance evidence required |
|---|---|---|
| Clear/Suspicious/Pursuit | Not started | Ordinary public visibility remains harmless; concern requires one of five observed rule breaks; full `Clear` resets recognition so public visibility is harmless again. |
| Shared render/detection geometry | Not started | Camera status LED, IR glint, restrained wet-pavement cue, exact discovered Observation coverage, and actual detection share raw `ObservationEvidence`, respect solid geometry/occlusion blind spots, and define no special off-grid zone. |
| Last-known-position pursuit | Not started | Drone/security search last known area, not hidden true coordinates. |
| Discrete hiding | Not started | Valid/invalid entry, direct-observation lockout, and recovery proven. |
| Discrete blending | Not started | The transit-shelter context declares two or three visible seats plus a separate standing capacity, never overfills or claims an unavailable seat, is populated at 18:45, winds down after 21:30, and stays usable for blending until 23:30 (`GDR-TIME-007`). All occupants are runtime-owned. |
| Connected camera terminal | Not started | Exactly one camera group is usable once per attempt; active looping may expire but `clean`/`traced` history persists until Restart Attempt. |
| Needle verifier drone | Not started | One authored patrol, hum, approach warning, verification warning, valid last-known behavior, search, and recovery proven without combat; its lamp is amber/warm-white while neutral and crimson only during verification/Pursuit. |
| Pedestrian verification lane | Not started | Queue rails, floor arrows, and an eye-height lit panel explain direction/commitment before entry; valid-cover passage and premature-exit `Suspicious` incomplete processing are proven without vehicle-checkpoint framing or instant capture. |
| Civilian surveillance reactions | Not started | Small glances/movement respond only to visible camera, Needle, or player behavior; civilians never know hidden network state, report the player, or react to the protagonist's hidden internal condition value. |
| Deterministic interception | Not started | Two answers: talk your way out (Steady Voice, five world minutes, once per evening) or break away (ten world minutes, +20 Paranoia); a second breakaway is capture (`GDR-ESC-003`). Slip Away is reviewed under `OPEN-ABL-001`. |
| Safehouse under active surveillance | Blocked | `OPEN-SAFE-001` must freeze boundary/action behavior; acceptance must prove no automatic network clear or magical recovery. |
| No tactical combat path | Technically evidenced; human proof pending | Ordinary New Game and agent entry now mount only the canonical Level 0 runtime island. `GameController`, `BootScene`, `MainScene`, AutoBattle, and combat UI remain dormant source and cannot initialize through the active App entry. |

## Dialogue, George, facts, and information readiness

| Gate | State | Acceptance evidence required |
|---|---|---|
| Lira scenes | Blocked | Character/medkit/deadline fiction must be frozen before final content. |
| Naila and Ban scenes | Blocked | Biographies and relationships must be frozen before final content. |
| Exact spoken choices and locked reasons | Not started | Every gated choice shows its met/not-met verdict with exact reason, result parity, and a declared fail-forward consequence before the player commits. |
| Bilingual parity | Not started | English and Ukrainian scripted runs commit equivalent state. |
| Fact Ledger and Cold Iron chain | Not started | General facts remain binary; only Cold Iron has four explicit states. Provenance, five-minute copy action, Restart Attempt behavior, and debrief integration are exact. |
| George HUD + canonical private orb | Identity recovered; replacement implementation pending | `GDR-GEO-005` restores the pre-rewrite dark circular orb with cyan concentric core, four axial ticks, central point, and angular framing as George's only valid world/HUD identity. The committed GET-206 human-bust presentation is rejected historical evidence and cannot be a fallback. `OPEN-NAR-009` remains open only for origin/hardware/channel exposure. GET-206 must publish the recovered orb after the GET-205 rebake is accepted; GET-209/GET-213 then own synchronized HUD state, prompts, limits, departure, and failure presentation. |
| Authored George prompts | Not started | No free text, invention, automation, undiscovered-content leaks, hidden-information silence, or personal deletion arc; every useful-information limit gets a truthful authored reason. |
| Capture/deadline failure reports | Not started | Capture shows only real ledger sightings, detected tampering, Needle verification, and capture evidence with disconnected unseen gaps. Every failure plays a short authored scene and George names the exact cause, which replaces the deadline list of unfinished requirements (`GDR-MIS-012`); Health/Paranoia stay factual. |
| Operation dossier | Not started | Objectives, facts, people, locations, evidence, timeline, consequences; no rejected systems. |
| Knowledge minimap | Foundation implemented | The shared authored-ID knowledge resolver hides undiscovered cameras, drone, objectives, terminals, hiding, and blending contexts from the scene and diagnostics. District/area/entrance objective knowledge never exposes an exact world anchor; only exact precision does. Final approximate-marker rendering and discovery flows remain T8/T9. |
| Read-only social feed and civic displays | Not started | Atmospheric Hidzu Corporation content only; no posting, messaging, followers, or search risk. Transit departures/civic time, verification procedure/verdict/manual review, and a two-line sector advisory remain three stable knowledge-filtered roles with truthful empty/error states. |

## World, actors, HUD, and audio readiness

| Gate | State | Acceptance evidence required |
|---|---|---|
| Shared outdoor layout contract | Partially evidenced | Stable mission semantics and useful runtime contracts survive. Rebuild rejected geometry/camera/placement, regenerate affected probes, and prove the complete default-game mission; old compact acceptance is not current acceptance. |
| Three traversal loops | Technically evidenced; live review pending | Validator proves exactly three interlocking loops and required-anchor reachability without runtime pathfinding. Stable internal IDs must display bilingually as Transit Road, Market Ring, and Outer Space. The provisional direct speed yields an approximately 145-second outer loop; route feel remains unaccepted pending human play. |
| Tokyo city foundation | Rebuild required | Requester rejects current composition. Preserve source/pipeline/road-ownership/cutout repairs; rebuild and prove the complete default-game candidate under GDR-ART-023. |
| Hidzu Corporation identity pass | Partially evidenced | Preserve mounted dimensional HIDZU and source-native institutional identity. Verify it in the rebuilt city and all required time states. |
| Street-first camera and composed overview | Rebuild required | Derive normal/overview/mobile framing from approved reference proportions and the actual encounter; prior compact camera constants do not freeze this Goal. |
| Twelve grounded actor sets | Rebuild presentation required | Commit 450f662 provides recoverable raster sources, 12-set/288-sheet/1,152-frame extraction, portraits, provenance, and anchors. Preserve machinery and identities; reassess appearance/motion/world integration, restore George orb, and prove the shared treatment in the actual encounter under GDR-ART-023. |
| Actor light-region tint | Not started | Authored regions sample at actor foot anchors and apply presentation-only semantic amber/cyan tint. Inspect 250 ms strongest-region-only baseline at all target viewports; `OPEN-ART-005` keeps final intensity/feather provisional. |
| Four-card HUD dock | Implemented; accepted live 2026-10-19 | The May 2026 dock structure with Paranoia in the protagonist card, the district minimap, George's message card, and the current-step card; 186 of 1080 px at 1920×1080, scaled by the HUD unit (`GDR-UI-008`, `GDR-UI-010`); the safehouse is the corner building's door with its actions inside (`GDR-SAFE-003`). The dossier layout remains open (`OPEN-UI-003`); the capture report is a secondary card after the scene (`GDR-FAIL-002`). |
| Major overlays | GET-216 cover/Character/failure surfaces implemented; live viewport review pending | Cover-select, Character, safehouse research confirmation, incompatible-save notice, and breakdown/Restart Attempt surfaces use the numberless cover/ability/tier model with bilingual copy. Dialogue, dossier, social feed, evidence-limited failure report, debrief, completion, and final shared treatment remain T9A/T10. |
| Street clock and audio | Three-state machinery retained; v8 state regeneration parked | Production v5 proves `19:50`/`21:50` prefetch, `20:00`/`22:00` selection, direct skips, hydration rewinds, stale loads, failed load/retry, `750 ms` complete-set crossfade, and texture/GameObject disposal. V8 reuses that machinery only after layout and live blue-hour locks. T5 retains the exact three-person transit group and two-person café group; GET-208 still owns delivery population and broader behavior. |
| Graphic surveillance noir | Look contract retained; v8 layout gate pending | The wet-blue-black source recipe, readable cool fill, continuous wet response, localized amber, device-bound cyan, sparse threat red, and dimensional HIDZU identity remain authoritative. All existing states are rollback evidence; v8 produces no source art until the live greybox is accepted. |

## Save, Restart Attempt, and compatibility readiness

| Gate | State | Acceptance evidence required |
|---|---|---|
| New save schema | Version 3 implemented; full live hydration acceptance pending | The schema persists cover, abilities, research, gate verdicts, Paranoia/tier history, and independent autosave/`OperationAttemptBaseline` envelopes. Version 2, malformed, and future records are rejected without migration or partial hydration. |
| Autosave | Version-3 cover/ability/recovery payload implemented; final checkpoint cadence deferred | New Game and Continue round-trip exact cover, ability, research, Paranoia, fact, four-ID street-boundary history, grounding/difficult-escape recovery ledger, clock, and runtime state through the independent validated key. Transient UI pause owners are stripped; retired numeric/package/combat/inventory ownership is excluded. Live reload preserves the used Transit Road grounding action and does not replay a street announcement. |
| OperationAttemptBaseline and Restart Attempt | GET-216 implementation complete; live departure/restart proof pending | Departure creates the immutable complete baseline before later mutation; George reads actual departure time, consulted contacts, named Paranoia tier, held abilities, and restoration meaning. `restartAttempt` restores it under `restart_attempt_confirmation`; no current public/persisted `retry*` alias remains. |
| Incompatible rewrite saves | Version-3 rejection implemented; live review pending | The active menu never partially hydrates version 2 or malformed state, explains incompatibility bilingually, and offers New Game. Cover/appearance ownership and all ability/research IDs are strictly validated; no field is guessed or migrated. |
| Failure causes | Breakdown implemented; final capture/deadline report integration deferred | Paranoia 100 stages factual surrender and enters `failure.breakdown`. Capture and midnight remain distinct exact causes; Restart Attempt appears only with a valid `OperationAttemptBaseline`. T9A owns the evidence-limited report/map and final deadline requirements. |

## Required end-to-end evidence

Before the program can become **Ready for requester review**, capture and inspect at `1280×720`, `1440×900`, and `1920×1080`:

1. safehouse opening and cover-select result;
2. dusk street and Lira briefing;
3. Naila and Ban conversations;
4. public delivery/blending route;
5. curfew service/hiding route;
6. subtle normal-play camera warnings, exact Observation coverage, solid-geometry blind spots, and the single-use terminal loop with persistent history;
7. Suspicious recovery;
8. Pursuit, Needle warnings/verification, Clear recognition reset, and presentation-only civilian reactions;
8a. pedestrian verification-lane instruction, valid pass, premature-exit `Suspicious` consequence, and Needle neutral/crimson lamp truth;
8b. same-camera transit-shelter population at 18:45, after 21:30, and curfew with exact seated/standing capacity and three stable civic-display roles;
9. medkits and all four Cold Iron evidence states including the five-minute copy;
10. minimum zoom;
11. Character screen, dossier, and research;
12. breakdown surrender, evidence-limited capture report, and unfinished-requirements deadline failure;
13. George's departure readback plus `OperationAttemptBaseline` restoration through Restart Attempt;
14. Lira debrief, completion, and both ending actions;
15. equivalent English and Ukrainian state changes.
16. safehouse boundary and action availability while observed, Suspicious, and in Pursuit;
17. both one-use grounding actions, one difficult-escape relief, and one George line at 40/70/90;
18. 21:00/21:30/22:00/23:30 street changes plus all three spatial sound sources;
19. actor amber/cyan tint transitions at the foot anchor with identical gameplay outcomes;
20. exact preview/result math and every declared nonterminal fail-forward path.

Human control must prove the required routes and failure paths. The guided AI playtest is regression evidence only and must use `move`, `observe`, `interact`, `choose`, `useContext`, and `consultGeorge`, with typed start/wait/Restart Attempt controls and no legacy shortcut vocabulary.

## Automated closeout gate

After live behavior and visual acceptance for each implementation ticket, run the relevant asset/layout validators and, from `the-getaway/`:

- `yarn sprites:validate` when actors change;
- `yarn lint`;
- `yarn build`;
- `yarn test --runInBand`;
- `yarn test --coverage --runInBand` with statement and line coverage above 80%;
- `yarn playtest:agent -- --ticket GET-XXX --mode closeout` for Features and Improvements; `--mode affected` is the normal development gate.

Passing automation does not move a visual or player-experience row to Accepted.

Historical GET-205 technical evidence proves useful source recovery, publication/profiles, dimensional HIDZU, state transitions, natural-scale catalog handling, repaired road ownership, and cutouts. It does not establish current city acceptance. GDR-ART-023 requires a rebuilt composition and actor treatment proved in the full mission, with internal gates under GDR-GOV-010.

Current GET-207 evidence (2026-08-04): lint and production build pass; Jest passes 138 suites / 987 tests / 2 snapshots; statement and line coverage are 81.44%. The guided runner completed 20 screenshots with zero console, page, or network errors, but correctly failed to reach `lira-started` because initial Lira objective guidance and `focusObjective` remain T9/T10-owned content. This is regression evidence for the RPG foundation, not route acceptance.

## Historical readiness record

Readiness claims made before the 2026-08-02 Tokyo escape specification are superseded. Their detailed implementation and validation history remains preserved in `progress/`, Git history, and Linear. Those records may guide recovery or regression analysis, but they do not satisfy this checklist unless replayed against the current contract.

### Native AI Gamer execution checkpoint — 2026-10-17

Mac access and native control sequencing are verified. The exact `gpt-5.6-sol` / `high` worker passed a 91-call native stress test through New Game, window Raise, visible coordinate movement and 20 Observe/Resume cycles, with full capture and browser ownership evidence. The harness now enables its explicitly documented experimental `code_mode`, synchronizes captures before transcript auditing and excludes image payloads from repeated online metadata audits while retaining the raw final audit, and can recover exact native rejected-input and transport-retry cases while retaining fail-closed acceptance. Composition, HUD, actor assets and rendering pipeline are unchanged (41 protected hashes verified).

Lint/build, 166 suites / 1134 tests, 80.01% statement/line coverage, harness typecheck and 122 harness tests pass. **Fresh AI Gamer mission delivery remains unverified; final closeout is blocked (0/2).** Both workers completed native control/audit sequences (86 + 214 calls, no rejected input or synchronization failure) but did not extract/deliver; both have unresolved WebSocket disconnects. The report is `output/hidzu-security/candidate/reports/ai-playtests/2026-10-17T17-47-27-790Z-get-205-closeout-c03d93f3/report.md`. Earlier ordinary-input replay is supporting evidence only. GET-205 remains In Progress; this checkpoint does not unlock downstream visual work or requester acceptance. See [[../../progress/GET-205|GET-205 progress]] and `output/hidzu-native-delivery-2026-10-17/`.


### Native delivery proof and remaining closeout — 2026-10-17

A root-controlled native Mac run now completes ordinary New Game → both worker facts → screened bypass → six-second extraction → delivery and truthful debrief. The successful fourth attempt records no detection, no interruption and 0:33 live street time (`output/hidzu-finalization-2026-10-17/native-debrief.png`). Earlier attempts exercised capture/retry and physical-cover recovery. This is informed diagnostic proof, not fresh independent acceptance. Composition, HUD, actors and pipeline remain unchanged (41 hashes).

A persistence regression verifies that Continue does not grant an interrupted case, retains the earned case/completion and preserves the real dialogue and interruption facts. Lint/build pass; 166 suites / 1,135 tests / two snapshots pass; statement/line coverage is 80.05%; harness typecheck and 123 tests pass. The exact gpt-5.6-sol/high native worker passes a short HTTPS/control smoke with effective endpoint/authentication/configuration readback.

**Independent mission acceptance remains blocked.** Fresh affected report `output/hidzu-security/candidate/reports/ai-playtests/2026-10-17T19-10-54-106Z-get-205-affected-ac028590/report.md` proves creation/contact/Observation, but no extraction or delivery; it ends at the budget boundary with an incomplete click/capture pair and an unresolved HTTPS reconnect. No new two-worker closeout was launched afterward. GET-205 stays In Progress, provisional tuning and requester verification remain open, and this intermediate checkpoint does not accept the full Level 0 contract or unlock downstream work. See [[../../progress/GET-205|GET-205 progress]].
