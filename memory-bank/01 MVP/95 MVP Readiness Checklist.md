---
status: MVP
type: readiness-ledger
canonical: true
---

# MVP Readiness Checklist

**Earlier delivery authority — 2026-10-15; its single-owner clause is replaced by `GDR-GOV-012` (`GDR-GOV-010`, `GDR-ART-023`, `GDR-UI-006`):** the requester authorized one coordinated full-slice delivery with one implementation owner. After the separately validated specification commit, wire and play the complete mission before final city art. Internal integration/visual gates replace per-child implementation-commit and requester-acceptance prerequisites for this Goal. Preserve good historical/current UI and the rendering pipeline; rebuild rejected city/actor presentation. Final acceptance, implementation commits, and Linear Done remain with the requester. OPEN recommendations remain explicit reversible trials, not approvals.

Current delivery checkpoint — 2026-10-23, main `54018af5`: the accepted HIDZU composition has a playable mission and committed Block 1 HUD, wet light, Y1 systems, V4a/V4b dialogue and V5/E1 endings. W2 r5 is accepted by Deus and published on 5174 with lint and build passing (implementation commit awaits Deus); W3, C1/C2, Y2, A1 and the complete current first-human slice acceptance remain open. This is a documentation/evidence reconciliation, not a fresh playtest or full-MVP acceptance.

W4 follow-up — 2026-10-25: GET-231 `warm-entries-22 / export-23` replaces the unaccepted first candidate locally on 5174. Light is concentrated at entrances; detached road pools are reduced. Matched 18:30 before/after, exact H3 comparison, live Lira/stop/checkpoint/service approach, occlusion, zoom, 1280×720/DPR2 and Restart were inspected. Geometry, camera, HUD, actors and pipeline remain unchanged; eight existing light emitter settings are recorded exceptions. H3 still has richer reflected light. Deus accepted the H3 look for Demo 0.1 on 2026-11-22 («Accept H3»); closeout lint/build and the implementation commit remain pending; W3 stays parked. Evidence and limits: [[../../progress/GET-231|GET-231]], `output/get231/refinement-1025/verification.json`. This is not full-slice acceptance.

This ledger reports evidence against the current Tokyo escape specification. It does not treat the rejected rewrite, green legacy tests, generated assets, or earlier completion claims as proof of the new slice.

Detailed acceptance scenarios live in [[13 Level 0 Content and State Matrix]] and this ledger. Current product rules live in [[Game Design]], [[10 MVP Spine]], [[11 Level 0 Vertical Slice Contract]], and the per-system specifications.

## Block 1 delivery — 2026-10-23

Package-by-package implementation, candidate acceptance, committed-build verification and next gates are recorded in `docs/specs/block-1/README.md`, “Фактическое состояние — 2026-10-23”; evidence audit: [[../../progress/GET-217|GET-217]]. Status never substitutes for a recorded proof.

- V1–V3 are committed (`87616788`, `37afac7f`, `3f92ba02`, `05708a80`, `e2871358`). Paranoia is in the protagonist dock card; the safehouse is the corner door. Remaining requester verification is not an unstarted implementation.
- W1 candidate accepted and committed as `6238ad1a`; W2 r5 was accepted by Deus on 2026-10-23 and published on 5174 with lint and build passing; the W2 implementation commit awaits Deus.
- Y1 candidate accepted and committed as `e52a1437`: one contact is required; public admission needs Ban's protocol during 21:00–22:00, service admission needs Naila after 22:00. Contact talks cost 15 minutes, research 30, rest 30/−15; research keeps the known fact (`GDR-RPG-012`). Pursuit/interception/curfew/Needle Paranoia sources and the Uneasy (40) fragile-ability lock are implemented. See [[../../progress/GET-224|GET-224]] for ordinary-input public completion, boundary/research proofs and four model scenarios. A full post-Y1 service completion is not claimed. The GET-224 AI Gamer report is operationally blocked before worker launch, not a pass or product failure.
- V4a/V4b window, bilingual voice and visible Ban naming are committed (`f78891f5`, `7e70475c`). V4c's two graph modules have no production caller; its escape-specific George feedback and integration/live proof remain pending in [[../../progress/GET-225|GET-225]].
- V5/E1 logic/screens are committed (`c199277a`, `d36722a3`); E1 camera/board/label integration candidate was accepted and committed as `54018af5` on 2026-10-23. [[../../progress/GET-230|GET-230]] distinguishes five-ending EN/UK save replays from the fresh ordinary New Game to midnight. No new full successful-route proof is inferred from replays. Known residual: an open safehouse sheet remains under the midnight ending; this shell defect was excluded from the accepted scene scope.
- C0 cast/lore is approved (`43457c7a`); C1 face selection and C2 sprites/poses are not accepted. C2 is a separate draft. Y1 refusal windows do not prove physical NPC departures: Y2 is approved/spec-only (`aacc0a02`), pending W2 → W3 → Y2 0–3, with 4–5 after W3/C2. A1 audio is last and still lacks a specification.
- First-human pacing and the complete current Block 1 at all required viewports remain unproven. Candidate acceptance and requester verification of the committed build are distinct; no ticket becomes Done in this reconciliation.

## Historical mission delivery — 2026-10-17/18 (before Block 1/Y1)

The following routes, old optional-contact rules, test totals and AI Gamer PASS belong to that earlier build. They do not prove current Y1 balance, service completion, C1/C2, Y2, A1 or I1 acceptance.

Ordinary New Game enters the complete medicine-for-passage operation in the accepted HIDZU scene: Lira's offer, optional Naila/Ban preparation and research, confirmed departure, public delivery or service infiltration, explicit medkit extraction, physical return, Lira handoff, separate outbound validation and factual debrief. Handoff alone never completes the operation. Continue Exploring, saved Continue and immutable departure Restart Attempt are implemented.

Normal-input root playtests completed the public no-contact route, the curfew service route with both contacts/research/manifest copy, and both cover return approaches after interception. Additional evidence covers deadline failure, repeated unsupported breakaway/capture, camera interruption/retry, traced loop history, Needle pursuit and recovery to Clear. These informed runs use read-only diagnostics and remain distinct from independent AI Gamer acceptance. Logs and inspected frames are indexed in [[../../progress/GET-205|GET-205 progress]] and `output/full-slice-2026-10-17/`.

The final visible affordances show local locker readiness, preserve committed extraction before interception, and expose only physically discovered hiding contexts. A screen marker targets usable ground on the player's current side without predicting a safe side from observers or granting recovery. Nearby known contact names use the same physical approach/explicit conversation as actor bodies. Transit text no longer covers Naila, and E/name labels do not overlap. `contact-label-live.log`, `contact-label-1280-live.log` and `contact-label-1920-live.log` prove ordinary New Game, contact body/name interactions, safehouse and departure at all three fixed viewports with measured non-overlap and no browser errors. Interact now correctly appears disabled during Observation and is restored by Resume.

Exact scoped source checks pass: sprite validation, lint/build; 172 Jest suites / 1,202 tests / two snapshots; 80.53% statements/lines, 73.15% branches, 87.59% functions. Harness: 123 tests and typecheck. Commands/logs and all 40 source/tooling hashes are in `output/sol-closeout-2026-10-18/checks.json` and its matching pre-run/verified hash manifests. All 695 tracked code/configuration files checked against the prepared index match the tested candidate. The 29 protected composition/source/cast/HUD CSS/pipeline surfaces remain unchanged. EN/UK and fixed viewports were inspected; the inherited 720px Character control is partly clipped but accessible and working. Its layout remains preserved.

Independent r41 closeout `2026-10-18T06-29-46-922Z-get-205-closeout-d17fd92d` is **PASS: 2/2 valid workers**, each attested as exact `gpt-6.1-sol` / High without fallback and with valid Computer Use transcript integrity. Both ordinary New Games completed all eight probes through actual medkit handoff, outbound validation and visible debrief; all five derived invariants are met and there are no blocking findings or runtime errors. Worker 1 used public delivery without optional contacts, one hiding recovery and zero interceptions, finishing with 249 world minutes remaining. Worker 2 consulted Naila and Ban, physically traversed service-side ground after public authorization, resolved two interceptions, recovered to Clear and finished with 228 minutes remaining. Both retained `workers/worker-*/screenshots/milestone-level0-debrief.png` frames were inspected. The report lives under `output/hidzu-security/candidate/reports/ai-playtests/`; earlier interrupted/locked runs remain historical failures, not acceptance.

Technical mission acceptance is green for this intermediate delivery. Three report warnings were reviewed: one transient reduced-scale native capture restored on the next capture (cause unproven; nonblocking and deferred); the debrief names the recorded public authorization even when the player later walks the service side (copy ambiguity retained, no mission-state loss); optional manifest evidence was skipped and is truthfully absent from the debrief (allowed optional branch, not a regression). The authorized commit contains 40 verified source/tooling files and five scoped documents. Requester verification, first-human pacing and broader canonical presentation/provisional-rule acceptance remain separate human gates; do not mark GET-205 Done. OPEN-PAR-001 remains a reversible two-Paranoia-per-whole-observed-second trial, not an approved value. Historical bounded-encounter claims below do not replace this full-operation evidence.

## Historical bounded encounter evidence — 2026-10-16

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
- **Candidate accepted:** requester accepted the shown live candidate; an authorized commit and/or committed-build verification may still be pending.
- **Accepted:** requester has verified the committed build against the current contract.
- **Blocked:** a named unresolved decision or external dependency prevents final acceptance or complete proof. It does not prevent a reversible provisional trial unless the row says so explicitly.

Percent-complete estimates are not used. Every row names the evidence required to change state.

## Earlier full-program documentation audit

The audit counts and readbacks below are historical package evidence, not a fresh validation of every system in this Block 1 reconciliation. Current Block 1 source/copy parity is recorded in GET-217.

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
| Documentation commit | Block 1 D0 delivered; reconciliation separately authorized | Original entry `b50a4cd5`; Block 1 D0 `bd4791a5`, keys `cc2308b4`, subsequent approved package specs in main. Deus authorized a separate docs-only reconciliation commit on 2026-10-23; hash/scope are recorded in GET-217. This adds no new gameplay entry gate or full-slice acceptance. |

The original program entry and Block 1 D0 are delivered documentation gates. Open decisions still follow [[14 Specification Review Queue]] and the current package specification; this synchronization neither resolves OPEN items nor changes delivery/acceptance authority.

## Level 0 player-flow readiness

| Gate | State | Acceptance evidence required |
|---|---|---|
| Cover-select in under one minute | GET-216 implementation complete; live requester acceptance pending | New Game presents The Neighbor as the only playable cover and The Technician, The Commuter, and The Archivist as visibly disabled future covers. The selection contains no free-text name, allocation, or number. Focused component/domain proof covers disabled and confirm behavior plus exact version-3 identity state; fixed-viewport timing and visual acceptance remain required. |
| First story decision within three minutes | Not measured for current Block 1 | Lira choices exist and ordinary-input journeys are recorded; fresh uninstructed first-run timing remains required. |
| Contact preparation (at least one required) | Implemented in Y1; route coverage partial | At least one contact is required, both are allowed. Research retains the source fact. Public completion and contact/research boundaries are recorded in GET-224; a complete current service route remains open. |
| Dusk infiltration | Public route live-evidenced after Y1 | GET-224 records ordinary New Game through public admission, extraction, Lira return and transit validation. First-human feel and full I1 acceptance remain open. |
| Curfew infiltration | Implemented; post-Y1 complete route proof pending | GET-224 records service availability/terminal/Needle and boundary checks; the complete service extraction→handoff proof belongs to the earlier pre-Y1 build and must not be promoted. |
| Medkit recovery and Lira return | Public route live-evidenced after Y1 | Explicit extraction, physical return and handoff are recorded in GET-224. V4a/V4b and V5 later changed presentation; a coherent current I1 replay remains open. |
| Optional Cold Iron evidence | Implemented; current integrated route evidence partial | Earlier ordinary-input service proof records warning→recognition→explicit five-minute copy. Y1 clean-terminal/contact changes and V4/V5 presentation need a complete current optional-evidence replay. |
| Transit validation before midnight | Implemented; scoped live evidence recorded | GET-224 public completion and GET-230 midnight/validation-time readback are recorded. GET-230 success replays use labelled diagnostic saves, not a fresh full success route. |
| Debrief and ending | V5/E1 committed; candidate accepted, build verification pending | d36722a3 plus 54018af5 deliver five scenes, variant/summary logic, camera, board and label suppression. Five-ending EN/UK replays and fresh New Game→midnight are scoped evidence; see GET-230. Safehouse sheet under midnight remains open. |
| 15–20 minute first-run target | Not measured for current Block 1 | Representative uninstructed human New Game without injected state or debug shortcuts; subsystem simulations and AI route completion do not establish pacing. |

## RPG readiness

| Gate | State | Acceptance evidence required |
|---|---|---|
| Four covers (historic: appearances and callsign) | GET-216 implementation complete; live acceptance pending | Cover ID owns the authored appearance throughout the safehouse actor, HUD, Character panel, autosave, and `OperationAttemptBaseline`. There is no free-text callsign or independent appearance picker. Three covers remain honestly disabled content; `OPEN-RPG-005` and requester review still block final acceptance. |
| Binary abilities (historic: four attributes and eight skills) | GET-216 foundation implemented; provisional catalog acceptance pending | The nine-ID authored catalog, held-ability state, fragile/hardened tags, named-tier lock derivation, bilingual labels, strict version-3 persistence, and no-number player surfaces have focused proof. Y1 implements contact strengthening and the fragile-tier lock; complete current route/catalog acceptance remains open. `OPEN-ABL-001` remains provisional. |
| Deterministic gates (historic: checks) | GET-216 resolver and shared verdict implemented; content integration pending | The pure catalog/resolver and reusable met/not-met verdict show the exact ability, fact, costed path, or missing reason with no arithmetic or roll. Every catalogued nonterminal gate has another real path. The current dialogue window mounts verdict/locked reasons; V4c graph and complete current route consistency still require live proof. |
| Character screen | B1-V2c `Profile` sheet implemented and checked live at 1920×1080 and 1280×720 in EN/UK; requester review pending | The paused panel shows cover, named Paranoia tier, lit/locked abilities, known facts, research state, and factual consequences. It contains no callsign field, level, XP, attribute, skill, Health, point allocation, package, perk, equipment, combat, or faction surface. |
| Safehouse research (historic: milestone XP) | Y1 committed; live research proof recorded | Each declared option costs 30 world minutes, grants once, keeps its source fact known and preserves the contact/dock step (GDR-RPG-011/012); GET-224 records ordinary-input proof and persistence checks. OPEN-ABL-002 covers the remaining per-cover catalog, not whether this known fact is consumed. |
| Safehouse/debrief level-up | Removed | No level, XP, point, allocation, or level-up state remains in the current version-3 Level 0 contract or player UI. Safehouse research is the only progression verb. |
| Health removal | GET-216 current Level 0 contract and UI converted; live scan pending | Physical consequence is now time, Paranoia, or capture. The active runtime, persistence, Character/HUD, Bible, and failure flow contain no Health state or failure. A temporary constant `health: 100` exists only inside the explicitly named legacy agent-bridge compatibility shim until GET-179. |
| Paranoia tiers and ability locks | Y1 committed; scoped source/recovery evidence | Y1 adds named sources, rest 30/−15 and every fragile ability locking at Uneasy (40). GET-224 records current live checks and model scenarios. Hardened abilities, one-use grounding and factual George feedback retain their contracts; observation tuning and complete first-human pacing remain open. Y2 glances and A1 heartbeat are not implemented. |

## Movement, observation, and interaction readiness

| Gate | State | Acceptance evidence required |
|---|---|---|
| Direct click-to-move | Implemented; live review pending | The active scene uses direct world intent, immediate replacement, truthful invalid-target reasons, and no route request. Pure movement and entry tests pass; live human feel remains unaccepted. |
| WASD alternative | Implemented; live review pending | Isometric screen-direction input replaces click intent immediately and shares the same collision integrator. Keyboard feel/focus still needs target-viewport play. |
| Collision sliding | Implemented; live review pending | Disc samples and local axis sliding pass deterministic corner/block tests. Narrow-alley and entrance feel still requires human play. |
| Explicit interactions | Mission interactions implemented; current integration partial | Recorded ordinary-input public journey includes contacts, safehouse, gate, extraction, handoff and validation; earlier service proof includes terminal/evidence/hiding. Final Block 1 must replay these with current presentation and schedules. |
| Focus ownership | Partially evidenced | Menu, Observation, safehouse confirmation, deadline failure, and Escape use additive pause/focus ownership. Confirmation and terminal overlays make the background inert, disable its controls, and reject hidden safehouse mutations. Autosaves strip transient UI owners and hydration derives only terminal pauses. Later overlays still require integration proof. |
| Full-pause observation | Partially implemented | Observation freezes the clock and movement while allowing camera pan/zoom. Acceptance adds exact discovered camera coverage while normal play shows only subtle authored light/reflection warnings; no vignette or observation reward is included. |
| Camera/zoom contract | Accepted composition in use; E1 scene candidate accepted | The accepted 2026-10-16 composition and W1 rendering remain the baseline. 54018af5 adds the bounded ending camera/restore behavior; GET-230 records 800 ms/reduced-motion and edge-safe comparisons. Full current viewport/player acceptance remains open; no new rebuild is ordered. |

## Surveillance and escape readiness

| Gate | State | Acceptance evidence required |
|---|---|---|
| Clear/Suspicious/Pursuit | Core implemented; scoped live evidence | Earlier full-mission detection/search/Clear recovery is recorded in GET-205; Y1 changes source/cost/timetable rules. Current all-route first-human acceptance remains open. |
| Shared render/detection geometry | Core integrated; full presentation acceptance open | Existing mission proof exercises real cover/observation geometry. Final device cues and complete current Block 1 render/detection acceptance remain required; no synthetic success substitutes for it. |
| Last-known-position pursuit | Implemented; earlier live recovery evidence | GET-205 records human/drone last-known search and breaking sight to recover. Replay with final Y2 patrol/population before full-slice acceptance. |
| Discrete hiding | Implemented; earlier live recovery evidence | GET-205 records context approach, sight break and recovery through normal controls. Final current route proof remains required. |
| Discrete blending | Partial; Y2/W3/C2 presentation pending | Current contexts are not proof of the authored café/stop population and seats. W3 must stage the café and Y2 must retain stop-queue blending until 23:30; C2 owns seated poses. |
| Connected camera terminal | Y1 committed; scoped live terminal evidence | Naila card, Terminal Craft and time ≥22:00 are required; the loop is clean. Once-per-attempt and persistent history remain required. Earlier traced-route evidence is historical; no current traced-loop success is claimed. |
| Needle verifier drone | Y1 activation committed; broader live proof partial | Needle is inactive/invisible/silent before 22:00; Y1 records activation and recovery checks. Full authored patrol/audio/device-cue acceptance remains open, including A1. |
| Pedestrian verification lane | Not started | Queue rails, floor arrows, and an eye-height lit panel explain direction/commitment before entry; valid-cover passage and premature-exit `Suspicious` incomplete processing are proven without vehicle-checkpoint framing or instant capture. |
| Civilian surveillance reactions | Not started | Small glances/movement respond only to visible camera, Needle, or player behavior; civilians never know hidden network state, report the player, or react to the protagonist's hidden internal condition value. |
| Deterministic interception | Y1 committed; current scoped live proof | Steady Voice costs five minutes once; physical breakaway costs ten and +20, repeated unsupported breakaway captures. GET-224 records choices/recovery; V4c escape-specific George dock feedback is still unwired. |
| Safehouse under active surveillance | Blocked | `OPEN-SAFE-001` must freeze boundary/action behavior; acceptance must prove no automatic network clear or magical recovery. |
| No tactical combat path | Technically evidenced; human proof pending | Ordinary New Game and agent entry now mount only the canonical Level 0 runtime island. `GameController`, `BootScene`, `MainScene`, AutoBattle, and combat UI remain dormant source and cannot initialize through the active App entry. |

## Dialogue, George, facts, and information readiness

| Gate | State | Acceptance evidence required |
|---|---|---|
| Lira scenes | V4a/V4b committed; graph integration pending | C0 resolves the named lore blockers; 7e70475c delivers approved EN/UK voice and window. V5 delivers return variants. GET-225 graph and coherent current human acceptance remain open. |
| Naila and Ban scenes | V4a/V4b committed; graph integration pending | C0 biographies and Ban naming are approved; Y1 governs cost/window/facts and 7e70475c delivers scene voice. Physical departures remain Y2; face selection C1; graph V4c. |
| Exact spoken choices and locked reasons | Window/voice implemented; V4c incomplete | 7e70475c preserves typed view/verdicts and visible locked reasons. Untracked graph modules have no production caller; once-only topic/revisit and escape-feedback live proof are still pending. |
| Bilingual parity | Scoped EN/UK presentation evidence; full I1 pending | V2c, V4a/V4b and V5/E1 have recorded EN/UK checks. No complete current bilingual route/ledger parity is inferred from screenshots or save replays. |
| Fact Ledger and Cold Iron chain | Implemented; current optional-route replay pending | Earlier live Cold Iron copy and factual debrief exist; Y1 keeps researched facts known. Replay the complete current optional chain and its final presentation in I1. |
| George HUD + canonical private orb | Dock/world orb implemented; final review pending | V2b restores the canonical orb in the dock; the active scene retains the world orb. The rejected human bust remains historical. V4c outcome-specific escape feedback is still pending; C2 does not replace George identity. |
| Authored George prompts | Partial integration | Stage lines and mission/ending feedback are implemented. V4c successful-escape line is prepared but unwired; complete knowledge/limit and final narrative acceptance remain open. |
| Capture/deadline failure reports | V5/E1 committed; scoped scene proof | Five cause-specific endings are implemented; capture report is a secondary card. GET-230 records save replays and ordinary New Game→midnight. Full current cause/ledger acceptance remains open; safehouse-under-ending defect retained. |
| Operation dossier | Implemented foundation; final presentation open | Known facts/research and factual outcomes are present in recorded live journeys. OPEN-UI-003 still owns final dossier layout; full current contents/knowledge audit remains open. |
| Knowledge minimap | Foundation implemented | The shared authored-ID knowledge resolver hides undiscovered cameras, drone, objectives, terminals, hiding, and blending contexts from the scene and diagnostics. District/area/entrance objective knowledge never exposes an exact world anchor; only exact precision does. Final approximate-marker rendering and discovery flows remain T8/T9. |
| Read-only social feed and civic displays | Partial integration; current ending board delivered | Earlier flow records feed pause and civic text. V3 delivers labels and 54018af5 the ending/validation-time transit board. Complete knowledge-filtered feed/display acceptance remains open; no manual-review route is restored. |

## World, actors, HUD, and audio readiness

| Gate | State | Acceptance evidence required |
|---|---|---|
| Shared outdoor layout contract | Accepted HIDZU episode implemented; broader acceptance open | The 2026-10-16 accepted scene supports recorded full mission journeys; W1 and current code retain that composition. Historical rejected layouts are not current rebuild instructions. |
| Three traversal loops | Historical topology; no current three-loop acceptance | Earlier loop/145-second numbers describe the replaced layout. Current Block 1 uses the accepted HIDZU composition and recorded public/service routes; verify route feel in I1. |
| Tokyo city foundation | Accepted composition in runtime; W2/W3 incomplete | The accepted composition is preserved. W1 is committed, W2 r5 is accepted and published (implementation commit pending), W3 is specified/not started. Current work does not require rebuilding the accepted quarter. |
| Hidzu Corporation identity pass | Present in accepted composition; final I1 pending | Dimensional HIDZU/source identity is retained through W1 and frozen by W2/W3 boundaries. New props/population and the complete evening remain under their own review gates. |
| Street-first camera and composed overview | Accepted composition in use; full I1 pending | The existing camera/proportions are preserved by W1/W2/W3. E1 ending camera is accepted as a bounded candidate; no current camera redesign is implied. |
| Grounded actor identities and presentation | C0 approved; C1/C2 pending | The recoverable 12-set machinery remains source/pipeline evidence. C0 approves the Tokyo cast, including eight concept subjects; GET-226 still needs face selection and C2 is an uncommitted draft. Existing runtime actors do not establish acceptance of the new wardrobe, walking and seated poses. George retains his canonical orb. |
| Actor light-region tint | Not started | Authored regions sample at actor foot anchors and apply presentation-only semantic amber/cyan tint. Inspect 250 ms strongest-region-only baseline at all target viewports; `OPEN-ART-005` keeps final intensity/feather provisional. |
| Four-card HUD dock | Implemented; accepted live 2026-10-19 | The May 2026 dock structure with Paranoia in the protagonist card, the district minimap, George's message card, and the current-step card; 186 of 1080 px at 1920×1080, scaled by the HUD unit (`GDR-UI-008`, `GDR-UI-010`); the safehouse is the corner building's door with its actions inside (`GDR-SAFE-003`). The dossier layout remains open (`OPEN-UI-003`); the capture report is a secondary card after the scene (`GDR-FAIL-002`). |
| Major overlays | Menu/Profile, dialogue and endings committed; remaining review open | V2c, V4a/V4b and V5/E1 are delivered. Dossier layout and whole-slice consistency remain open. Safehouse sheet under the midnight ending is a known residual shell defect. |
| Street clock and audio | Y1 schedule active; Y2 and A1 not delivered | Current world uses the accepted W1 plates. Stage UI and logical action/device windows are implemented; physical departures, 90/60-second patrol and open/closed café remain Y2/W3. A1 chime/tick/heartbeat is deferred to the end; historical three-state export machinery is not current visual-day-cycle proof. |
| Graphic surveillance noir | W1 candidate accepted and committed; final slice open | 6238ad1a delivers accepted 19r1 wet lighting on the accepted composition. Preserve its recorded palette exception; W2 r5 is accepted and published (implementation commit pending); C1/C2/W3 remain unfinished. No v8 layout gate is reopened by this ledger. |

## Save, Restart Attempt, and compatibility readiness

| Gate | State | Acceptance evidence required |
|---|---|---|
| New save schema | Version 3 implemented; full live hydration acceptance pending | The schema persists cover, abilities, research, gate verdicts, Paranoia/tier history, and independent autosave/`OperationAttemptBaseline` envelopes. Version 2, malformed, and future records are rejected without migration or partial hydration. |
| Autosave | Version-3 cover/ability/recovery payload implemented; final checkpoint cadence deferred | New Game and Continue round-trip exact cover, ability, research, Paranoia, fact, four-ID street-boundary history, grounding/difficult-escape recovery ledger, clock, and runtime state through the independent validated key. Transient UI pause owners are stripped; retired numeric/package/combat/inventory ownership is excluded. Live reload preserves the used Transit Road grounding action and does not replay a street announcement. |
| OperationAttemptBaseline and Restart Attempt | Implemented; earlier live restoration evidence | GET-205 records departure/restart, saved continuation and removal of post-departure effects. V5/E1 restyles terminal flow; complete current I1 restart/Continue acceptance remains required. |
| Incompatible rewrite saves | Version-3 rejection implemented; live review pending | The active menu never partially hydrates version 2 or malformed state, explains incompatibility bilingually, and offers New Game. Cover/appearance ownership and all ability/research IDs are strictly validated; no field is guessed or migrated. |
| Failure causes | V5/E1 committed; scoped live proof | Capture, midnight and breakdown have distinct authored scenes; bittersweet/success have explicit endings. Restart remains baseline-gated. GET-230 evidence is scene-scoped; current full-route and safehouse overlay limitations remain explicit. |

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
12. breakdown surrender, evidence-limited capture report, and the authored midnight scene/George cause (the unfinished-requirements list was superseded by GDR-MIS-012);
13. George's departure readback plus `OperationAttemptBaseline` restoration through Restart Attempt;
14. Lira debrief, completion, and both ending actions;
15. equivalent English and Ukrainian state changes.
16. safehouse boundary and action availability while observed, Suspicious, and in Pursuit;
17. both one-use grounding actions, one difficult-escape relief, and one George line at 40/70/90;
18. 21:00/21:30/22:00/23:30 street changes plus all three spatial sound sources;
19. actor amber/cyan tint transitions at the foot anchor with identical gameplay outcomes;
20. exact preview/result math and every declared nonterminal fail-forward path.

Ordinary player controls must prove the required routes and failure paths. Native AI Gamer is advisory regression evidence at completed Features/full-slice milestones; runtime/model provenance and Computer Use transcript must follow current AGENTS.md. The old guided vocabulary is not a requirement to replace native controls or a substitute for human pacing/acceptance.

## Automated closeout gate

After live behavior and visual acceptance for each implementation ticket, run the relevant asset/layout validators and, from `the-getaway/`:

- `yarn sprites:validate` when actors change;
- `yarn lint`;
- `yarn build`;
- No new/updated Jest and no suite/coverage gate for slice/UI/content (requester decision 2026-10-22); major-functionality tests need requester approval.
- `yarn playtest:agent -- --ticket GET-XXX --mode closeout` is advisory at a completed Feature/full-slice milestone; `--mode affected` is optional during development. Operational blocked does not block a commit; a proven in-scope product regression must be fixed or explicitly deferred.

Passing automation does not move a visual or player-experience row to Accepted.

Historical rejected GET-205 candidates remain recovery evidence. The accepted 2026-10-16 composition and accepted W1 are now the current city baseline; C1/C2/W3 and final I1 acceptance remain open. No historical rejection silently orders another composition rebuild.

Historical GET-207 evidence (2026-08-04): lint and production build pass; Jest passes 138 suites / 987 tests / 2 snapshots; statement and line coverage are 81.44%. The guided runner completed 20 screenshots with zero console, page, or network errors, but correctly failed to reach `lira-started` because initial Lira objective guidance and `focusObjective` remain T9/T10-owned content. This is regression evidence for the RPG foundation, not route acceptance.

## Historical readiness record

Readiness claims made before the 2026-08-02 Tokyo escape specification are superseded. Their detailed implementation and validation history remains preserved in `progress/`, Git history, and Linear. Those records may guide recovery or regression analysis, but they do not satisfy this checklist unless replayed against the current contract.

### Native AI Gamer execution checkpoint — 2026-10-17

Mac access and native control sequencing are verified. The exact `gpt-5.6-sol` / `high` worker passed a 91-call native stress test through New Game, window Raise, visible coordinate movement and 20 Observe/Resume cycles, with full capture and browser ownership evidence. The harness now enables its explicitly documented experimental `code_mode`, synchronizes captures before transcript auditing and excludes image payloads from repeated online metadata audits while retaining the raw final audit, and can recover exact native rejected-input and transport-retry cases while retaining fail-closed acceptance. Composition, HUD, actor assets and rendering pipeline are unchanged (41 protected hashes verified).

Lint/build, 166 suites / 1134 tests, 80.01% statement/line coverage, harness typecheck and 122 harness tests pass. **Fresh AI Gamer mission delivery remains unverified; final closeout is blocked (0/2).** Both workers completed native control/audit sequences (86 + 214 calls, no rejected input or synchronization failure) but did not extract/deliver; both have unresolved WebSocket disconnects. The report is `output/hidzu-security/candidate/reports/ai-playtests/2026-10-17T17-47-27-790Z-get-205-closeout-c03d93f3/report.md`. Earlier ordinary-input replay is supporting evidence only. GET-205 remains In Progress; this checkpoint does not unlock downstream visual work or requester acceptance. See [[../../progress/GET-205|GET-205 progress]] and `output/hidzu-native-delivery-2026-10-17/`.


### Native delivery proof and remaining closeout — 2026-10-17

A root-controlled native Mac run now completes ordinary New Game → both worker facts → screened bypass → six-second extraction → delivery and truthful debrief. The successful fourth attempt records no detection, no interruption and 0:33 live street time (`output/hidzu-finalization-2026-10-17/native-debrief.png`). Earlier attempts exercised capture/retry and physical-cover recovery. This is informed diagnostic proof, not fresh independent acceptance. Composition, HUD, actors and pipeline remain unchanged (41 hashes).

A persistence regression verifies that Continue does not grant an interrupted case, retains the earned case/completion and preserves the real dialogue and interruption facts. Lint/build pass; 166 suites / 1,135 tests / two snapshots pass; statement/line coverage is 80.05%; harness typecheck and 123 tests pass. The exact gpt-5.6-sol/high native worker passes a short HTTPS/control smoke with effective endpoint/authentication/configuration readback.

**Independent mission acceptance remains blocked.** Fresh affected report `output/hidzu-security/candidate/reports/ai-playtests/2026-10-17T19-10-54-106Z-get-205-affected-ac028590/report.md` proves creation/contact/Observation, but no extraction or delivery; it ends at the budget boundary with an incomplete click/capture pair and an unresolved HTTPS reconnect. No new two-worker closeout was launched afterward. GET-205 stays In Progress, provisional tuning and requester verification remain open, and this intermediate checkpoint does not accept the full Level 0 contract or unlock downstream work. See [[../../progress/GET-205|GET-205 progress]].
