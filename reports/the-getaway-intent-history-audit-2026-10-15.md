# The Getaway — intent, preservation, and failure audit

Date: 2026-10-15. Baseline: shared `main`, HEAD `61f54bf22`; existing uncommitted city/art/runtime work retained. This is a source audit and delivery proposal, not a new implementation, visual acceptance, or second design specification.

The problem is not a lack of specifications. The project repeatedly lost the distinction between the intended game, a technical implementation, a promising intermediate image, and an accepted player experience. The next run needs a complete mission early, a concrete preservation baseline, and visual decisions judged in that mission. More tokens alone would amplify the existing loop.

## 1. Coverage and its limits

| Source | Collected scope | Analysis performed | Limit |
| --- | --- | --- | --- |
| Current Markdown | 325 project-owned files, 6,111,016 bytes | Full-text inventory, checksums, headings, cross-source searches; detailed reading of canonical intent, decision changes, task histories, and failure evidence | Repeated generated reports and duplicated ticket specifications were not all reread line by line |
| Historical Markdown | 110 distinct reachable Git paths; 41 absent from the current tree recovered | Last recoverable contents for those 41 paths; compared earlier design with current authority | Not every version of every historical document |
| Linear | All 209 issues returned by the project inventory, with full descriptions/relations and 506 comments | Current program, retired scope, dependencies, acceptance wording, GET-205/206 history, and UI preservation lineage examined | Snapshot of currently accessible tracker records; deleted issues cannot be reconstructed from this alone |
| Git | All 614 locally reachable commits across refs, with dates, subjects, and changed paths | Timeline plus targeted pivotal diffs and historical source extraction | Not a line-by-line review of every diff; unreachable objects, un-fetched remotes, and unsaved work are outside this coverage |
| Codex | 185 project-related thread records: 37 root/imported chats with retained visible messages, 148 worker/review metadata records | 12,433 visible user/assistant messages collected; 511 deduplicated user-message records indexed; decisive requests read with surrounding development evidence | The 148 worker records have no retained visible message bodies in the local history store |
| Chat attachments | 14 referenced text attachments recovered | Relevant pasted reviews cross-checked as review evidence, not automatically treated as requester decisions | Historical pasted images are not all recoverable |
| Visual/code evidence | Current runtime entry/interaction/HUD seams; saved reference, actor board, and city frames | Code inspection and visual comparison of available saved artifacts | No fresh playthrough or current visual acceptance in this audit |

The Markdown inventory comprises 35 canonical design/lore files, 7 engineering references, 13 post-MVP references, 68 progress notes, 167 generated playtest reports, 16 supporting reports/plans, 15 tooling templates, and 4 workspace guidance files. Dependencies, caches, build output, and third-party Markdown were excluded.

There is an important recovery limit: 36 of the 37 root/imported chats point to raw rollout files no longer present at their recorded paths. Their visible chat messages remain available. Three parent thread IDs referenced by worker metadata are absent from the current thread database. The previous GET-201 audit records 214 original structured question rounds, but those raw answer records were not independently recovered in this pass. This prevents an honest claim that **every original conversation artifact has been deeply reread**.

The archive distinguishes user requests from imported summaries, task notifications, pasted reviewer prose, and assistant claims. A line saying “approved” inside a pasted review is not automatically a new approval from Deus.

Evidence is saved locally, outside the repository, under [the audit corpus](</Users/deus/.codex/recovery/the-getaway/intent-audit-2026-10-15>). Start with:

- [Coverage manifest](</Users/deus/.codex/recovery/the-getaway/intent-audit-2026-10-15/coverage.json>).
- [Markdown inventory](</Users/deus/.codex/recovery/the-getaway/intent-audit-2026-10-15/markdown-index.md>).
- [Linear inventory](</Users/deus/.codex/recovery/the-getaway/intent-audit-2026-10-15/linear-index.md>).
- [Chat inventory](</Users/deus/.codex/recovery/the-getaway/intent-audit-2026-10-15/chat-index.md>) and [selected direct requester decisions](</Users/deus/.codex/recovery/the-getaway/intent-audit-2026-10-15/key-chat-decisions.md>).
- [Git timeline](</Users/deus/.codex/recovery/the-getaway/intent-audit-2026-10-15/git-index.tsv>) and [recovered historical Markdown](</Users/deus/.codex/recovery/the-getaway/intent-audit-2026-10-15/historical-markdown.json>).
- [Ten historical UI source snapshots and checksums](</Users/deus/.codex/recovery/the-getaway/intent-audit-2026-10-15/preservation-source.json>).

These files are a reproducibility archive, not new canonical product rules. Raw chat/tracker exports should not be committed or published.

## 2. The game the sources actually describe

The Getaway is an outdoor surveillance-escape RPG prologue in a grounded, near-future Tokyo. An American expatriate seeks a route to Miami to investigate their missing father and Operation Cold Iron. The neighborhood still functions as a city: people commute, work, queue, and use services. Hidzu Corporation's control is institutional and observable. The protagonist starts ordinary and unflagged.

The playable promise is a 15–20 minute journey:

1. Choose the one playable cover, understand the personal stakes, and leave the safehouse at 18:30.
2. Meet Lira and agree to recover confiscated medical supplies. George supplies concise, authored guidance. Naila and Brant are optional sources of useful help, not mandatory quest-chain padding.
3. Learn the logistics site and choose a plausible route. The public delivery approach works before curfew; the service approach becomes relevant afterward. Information and binary abilities open concrete choices.
4. Commit to the cache action while the street continues to matter. Surveillance reacts to a real, legible rule break with valid observation. The player can escape, lose observation, recover, and continue. Optionally recognize/copy the Cold Iron evidence at a declared time cost.
5. Explicitly return the medkits to Lira, receive the outbound credential, and validate transit before midnight.
6. Receive the appropriate debrief and a real ending choice: Continue Exploring or End Demo. Miami is not a second playable level in this slice.

The canonical clock runs at 30× from 18:30; curfew is 22:00 and midnight is the deadline while required return/transit work remains unfinished. That is 11 minutes of unpaused simulation across the initial window, with paused reading/planning supporting the longer wall-clock target. Waiting, rest, research, and actions consume their declared world time. Menus and reading pause; committed street actions do not become free safety.

The current progression contract is **binary abilities, discovered facts, research, time, and Paranoia**. No Health, XP, levels, arithmetic skill checks, or active combat. At Paranoia 100 the protagonist breaks down and surrenders. The continuous Paranoia slider stays; replacing it with only discrete lamps would repeat an explicit rejected change. Ability availability and truthful explanations matter more than numerical complexity.

Surveillance is the core play loop: Clear → Suspicious → Pursuit, visible cause, bounded observer knowledge, non-omniscient verification, and recoverable escape. Ordinary lawful public visibility must not punish the player. Hiding and blending need usable spatial/social conditions, not arbitrary immunity toggles.

George remains the original nonhuman cyan-core orb, in both world and HUD. He offers authored prompts grounded in what is actually known. A generated human portrait, unrestricted chat, autonomous solutions, or invented knowledge changes the character and the game.

The persistent dock remains four lanes: knowledge minimap, protagonist, George, current mission beat. Preserve its good proportions, information hierarchy, theme, control behavior, and sizing fixes. Adapt the contents to the current binary system. The Bible, menus, dialogue, Character, dossier, and feed must use coherent existing UI foundations, not trigger another general redesign.

Authority: [MVP Spine](</Users/deus/Projects/The Getaway/memory-bank/01 MVP/10 MVP Spine.md>), [Level 0 Contract](</Users/deus/Projects/The Getaway/memory-bank/01 MVP/11 Level 0 Vertical Slice Contract.md>), [Decision Register](</Users/deus/Projects/The Getaway/memory-bank/01 MVP/12 Game Design Decision Register.md>), [Plot Bible](</Users/deus/Projects/The Getaway/memory-bank/03 Lore/Plot Bible.md>), and their linked system specifications. Current explicit requester corrections supersede contradictory freezes or preservation language in older documents.

## 3. Decision history that must survive the next run

| Period / source | Decision or result | What follows now |
| --- | --- | --- |
| 2025 UI work: `ee7b56c7`, `cf560dd2`, `0f023df1`; GET-93, GET-114, GET-117 | Four-lane ribbon, George before quests, and CSS extraction that explicitly preserved the look | Recover presentation and usability, not merely the abstract fact that four columns exist |
| April 2026: `dadae395`; **Fix lower panel trim**, U075–076 | Slimmer dock fix accepted, then commit requested | Preserve the fit/content-sizing work instead of repeating clipped buttons and crowded panels |
| May 2026: `e96f35e3`, `e5ed2451`, `40b94f13` | Guided Lira slice, current-beat cues, George guidance, and startup camera repairs; “slice is fine, for now” | Useful behavioral/UI reference, not a mandate to restore old combat or progression |
| July–August: **Give me your thought on this game**, U098, U105–108 | “Not ideal but commit” was followed by rejection of the broad GhostWire-direction rewrite; surveillance, escape, dialogue, and the existing bottom panel were reaffirmed | A commit is recoverability evidence, not permission to replace product identity |
| GET-201/139 design reset: U116, U120 | Detailed design package approved; subsequent live implementation still rejected for city/HUD/menu/art mismatch | Specification completeness and polished concepts did not prove fidelity in the running game |
| August 7: `8f9a63b2`; **Game Designer**, U344–345; GET-216 | Explicit pivot to binary abilities, research, one playable cover, no Health; breakdown means surrender | This later choice supersedes earlier requests to retain numeric character progression |
| August 7: `450f662c`; GET-206 | Generated raster actor sheets replaced the earlier procedural treatment; frame extraction was repaired | Current actor art is not accurately described as still being only procedural placeholders |
| August: U157, U161, U166 | Restore the slider; recover George's orb; blended reference controls proportions | Persistent identity and scale authority must be checked before generating replacements |
| August–September: GET-205 sequence | Multiple live/offline/different-query variants and successive composition freezes | Preserve working machinery; do not inherit exact coordinates or a diagnostic camera as permanent creative authority |
| September 7: `61f54bf2`, latest GET-205 comments | Documentation committed; compact blue-hour candidate accepted for continuation; runtime/art closeout incomplete | This was not final whole-slice or whole-city acceptance |
| October 15: current request | Preserve good HUD/UI and renderer; reject city arrangement, random clutter, and poor actors; deliver complete slice | Selective recovery and replacement, with no engine migration or broad HUD redesign |

The selected chat ledger retains exact text, title, chat ID, and item ID. Particularly decisive statements include “great looking, much better; but I dont see it in live game” (U137), the original-orb recovery request (U161), the rejection of unrequested amber UI (U361), and “wtf I NEVER FREEZED THE LAYOUT” (U446).

Live tracker snapshots used: [GET-139 parent](https://linear.app/the-getaway/issue/GET-139/mvp-readiness-playable-level-0-tokyo-escape-vertical-slice), [GET-205 world art](https://linear.app/the-getaway/issue/GET-205/hidzu-identity-and-graphic-surveillance-noir-world-art), [GET-206 actors](https://linear.app/the-getaway/issue/GET-206/grounded-actors-portraits-and-entry-flow-presentation), [GET-216 binary progression](https://linear.app/the-getaway/issue/GET-216/pivot-the-protagonist-to-paranoia-tiers-binary-abilities-cover-select), and [GET-117 HUD preservation](https://linear.app/the-getaway/issue/GET-117/standardize-bottom-dock-styling-with-shared-8-pt-tokens). Complete retrieved descriptions/comments remain in the local corpus.

## 4. What to preserve, repair, and retire

| Surface | Preserve / recover | Repair or replace | Evidence and caution |
| --- | --- | --- | --- |
| Renderer and asset publication | Blender → Phaser path, named source provenance, corrected textures, state/layer export, grounding/occlusion seams | Feed them a better authored scene; verify all required states in the default game | User explicitly says the pipeline is fine. Do not confuse a rejected composition with an engine failure |
| City geometry | Semantic destinations, mission route choices, actual Neo Tokyo 2 source identity, dimensional HIDZU, wet blue-noir reference | Street hierarchy, block relationships, human scale, framing, boundaries, usable public/service routes | Latest directive supersedes exact compact/v6/composed freezes. No wholesale rollback |
| Street detail | Props/population with a navigation, interaction, scale, social, surveillance, or place-making role | Random scatter, repeated noise, route obstruction, artificial density quotas | Empty space and clutter are both composition problems; arbitrary additions are not a remedy |
| Bottom dock | Four-lane hierarchy; `hud-bottom-dock.css`, `hud-george.css`, `hud-theme.css`, `bottomDockSizing.ts`; `40b94f13` comparison snapshots | Current runtime integration; truthful minimap/current beat; small necessary state/content changes | Reuse presentation selectively. Do not restore Health/XP or a retired quest flood |
| George | Cyan concentric orb and angular frame from `49a4da7b` / historical `GeorgeAssistant.tsx`; quiet current-objective guidance | Matching world presence and authored prompt wiring | Recover the visual identity, not the obsolete free-text Ask George behavior |
| Menu, settings, dialogue, Character | `GameMenu.tsx`, existing dialogue overlay patterns, established controls/focus/pause behavior; compare May baseline | Connect current state, binary abilities and facts; fix concrete regressions | These are preservation candidates, not an automatic claim that every old screen is approved unchanged |
| In-game Bible | Existing entry points, reader/search/navigation/locale behavior | Keep content aligned with current design and plain system prose | **Game Docs** U493–494 explicitly accepted the feature while requesting better content |
| Paranoia and binary model | Current sole-condition model, continuous slider, named tiers, ability availability, research/pause/persistence seams | Integrate actual street pressure, consequences, recovery, and mission context | GET-216 is current authority; GET-207's numeric model is explicitly historical |
| Human actors | Typed sheet loader, manifest, correct extraction/normalization, known cast identities | Appearance, animation, silhouette/role readability, portrait/world consistency, integration with city light and scale | Existing generated production assets still require visual reassessment under the user's current rejection |
| Runtime foundations | Movement, interaction reachability, observation, clock, pause ownership, save/restart infrastructure where verified | Complete mission/action/knowledge transitions and end-to-end behavior | Existence of types/tests does not establish that the normal player can use them |
| Legacy systems | Recover useful UI and proven utilities through narrow adapters | Leave retired AutoBattle/combat, Health/XP, free-form George, and old scene routing inactive | Do not restore an entire historical checkout to recover a few good surfaces |

Ten UI source files were extracted to the external recovery archive and checksum-verified. None was restored over the working tree. Other candidates, including dialogue and Character treatment, still require a concrete before/after screen comparison during implementation.

## 5. Why the rebuilds failed

### A. The live mission was deferred behind production art

The active [App entry](</Users/deus/Projects/The Getaway/the-getaway/src/App.tsx:1>) mounts `Level0RuntimeShell`. Its [interaction handler](</Users/deus/Projects/The Getaway/the-getaway/src/components/level0/Level0RuntimeShell.tsx:800>) resolves nearby anchors and handles safehouse/grounding actions, but other available anchors fall through to `interaction.preview.<anchor>` at line 852. The inspected active path does not execute the complete Lira → cache → return → transit sequence.

The [HUD map lane](</Users/deus/Projects/The Getaway/the-getaway/src/components/level0/Level0RuntimeShell.tsx:1179>) is static district text; the George lane is feedback plus controls; the current-beat lane exposes a formatted mission enum. These are implementation scaffolding rather than the recovered information surfaces. The [current CSS](</Users/deus/Projects/The Getaway/the-getaway/src/components/level0/Level0RuntimeShell.css:1>) establishes a separate amber/bone treatment.

This is current code evidence, not a fresh whole-game playtest. It nevertheless explains why route traversal, an actor animation, a valid manifest, and a good city image could all pass while the requested game remained absent.

**Consequence:** connect the full mission before the next expensive environment polish cycle. Functional scaffolding is an internal milestone; the final deliverable still includes all promised art, gameplay, narrative, audio, and UI.

### B. Preservation was stated abstractly and violated concretely

“Keep a bottom HUD” allowed a different layout, theme, content, and interaction model. “George exists” allowed a generated human substitute. “Use Kitbash” allowed metadata and approximate masses while losing recognizable source architecture.

The requester had already corrected all three. GET-117 explicitly says to extract inline styles without changing the look. The orb recovery request is unambiguous. The current runtime bypasses old UI components rather than merely updating their data.

**Consequence:** preservation needs actual source files, reference frames, and state/interaction behavior. Check those before and after a change. Approve neither a new theme nor a new character identity by inference.

### C. Measurements were used as substitutes for city design

The GET-205 history contains valuable geometry work, but roof coverage, density counts, source-asset counts, and reachable anchors did not ensure a plausible street network. Independent axis squeezing, oversized perimeter buildings, a small cramped center, disconnected blocks, and empty framing survived while numerical targets improved.

Later lighting, fog, bloom, tint, props, and cutout adjustments could not repair the underlying arrangement. The user explicitly asked to reach a sound 7–8-quality composition before polishing tiny improvements (U295); the important instruction was to change approach when the whole image was weak, not to manufacture a numerical rating.

**Consequence:** judge one normal gameplay frame and an overview together. A route must read as a place, support the encounter, and retain natural building/human proportions. Fix geometry before surface treatment.

### D. The accepted reference and the proof surface kept changing

The history includes offline source renders, production plates, live greyboxes, normal play cameras, overview cameras, and many query-selected diagnostics. Good results in one were sometimes described as general progress while the default game still showed another. Some source/detail counts were established at a different camera angle than live play.

The September compact-city comments distinguish source proof, live diagnostic, continuation acceptance, and incomplete promotion. The last September 8 agent run was blocked because the machine was locked at that time. That is historical operational evidence, not a claim about the machine now.

**Consequence:** make the ordinary New Game path the delivery surface. Save the exact build, layout/asset identifiers, viewport, camera, time state, and URL with each proof. Required clean-world/current-HUD/overview frames must describe the same candidate.

### E. Actor pipeline correctness was mistaken for presentation quality

Correction to the earlier planning diagnosis: the current actor recipe is `get206-grounded-actor-v3`, using project-generated raster sources and deterministic normalization, not merely the initial procedural placeholders. Commit `450f662c` and [GET-206 progress](</Users/deus/Projects/The Getaway/progress/GET-206.md:258>) record a real repair: 721 of 1,152 frames had secondary visible fragments in the initial extraction. Whole-silhouette extraction addressed that defect; filtering after a bad crop was insufficient.

Those repairs are worth retaining. They do not establish attractive movement, good casting, natural scale, or agreement with the current art direction. The separate George human-bust error demonstrates that a technically valid generated asset can still be the wrong character.

**Consequence:** prove protagonist + one civilian + one security actor + George in the actual encounter, at normal play scale, moving in several directions and crossing light/occlusion boundaries. Expand the roster only after that treatment works.

### F. Acceptance and self-rating were unreliable

The record repeatedly differentiates “better,” “commit this iteration,” “use this as a basis,” and final acceptance. These distinctions were lost in later summaries and freezes. Earlier self-ratings were subsequently withdrawn or contradicted by frame inspection and requester review.

The stored report corpus includes 89 reports with structured outcomes: 72 `blocked`, 17 `pass`; another 79 reports have no such outcome field. These are operational report counts, not a product quality score or success probability. A blocked browser/model/evidence gate cannot establish gameplay quality either way.

**Consequence:** make acceptance claims narrow and attributable. Self-review should identify defects and unmet criteria. It must not promote a candidate through a numerical score alone.

### G. More documents and parallel activity did not maintain a reliable working model

Large specs, copied ticket descriptions, stale progress sections, old accepted candidates, and repeated agent narration created conflicting context. Some numeric-RPG work is correctly retained as historical, but a reader can still recover the wrong era if it ignores supersession. Shared-index accidents also mixed scopes: GET-216 runtime changes entered the `e280e9a6` documentation commit; the Bible packaging later required a clean-source repair.

**Consequence:** use one implementation owner, a compact current decision/preservation map, exact file ownership, and a reviewed diff before each commit. Keep historical evidence recoverable without injecting all of it into every reasoning turn. No native subagents are authorized by the current request.

## 6. Visual evidence used here

The inspected [blended target reference](</Users/deus/Projects/The Getaway/art/references/get205/kitbash-reference2-blend-concept-v1.png>) shows a connected, inhabited street composition with human-scale relationships, a readable junction, institutional destination, and cool wet light with warm practical sources.

The inspected [September 7 saved city overview](</Users/deus/Projects/The Getaway/output/playwright/get205-finish-2026-09-07/local-reveal/overview-1440x900.png>) shows recognizable building assets but a more isolated board-like arrangement, large perimeter masses, constrained central space, and substantial blank surroundings. It also shows the replacement HUD. This is a qualitative comparison across different views, not a valid pixel-matched camera measurement or a fresh runtime capture.

The inspected [actor roster board](</Users/deus/Projects/The Getaway/art/actors/get206/proof/actor-roster-board.png>) establishes that raster production assets exist. It cannot demonstrate animation quality. Normal-speed live motion remains required.

The already repaired black-road/coplanar-surface defect is not listed as a current open bug. Preserve the repair. Likewise, preserve useful local cutout work while judging the overall composition separately.

## 7. Decisions still genuinely open

The current [Specification Review Queue](</Users/deus/Projects/The Getaway/memory-bank/01 MVP/14 Specification Review Queue.md>) contains 40 OPEN items: 17 Critical and 23 High. They must not silently become approved because a Goal needs to keep moving.

The important groups are:

- Narrative specifics: protagonist history, Lira's role, clinic beneficiary, deadline fiction, logistics-site function, and exact Cold Iron manifest contents.
- Ability catalog, research options/costs, and the precise facts/ability alternatives at each gate.
- Paranoia exposure rates, surveillance thresholds/recovery timing, and safehouse behavior while observed or pursued.
- Final civilian/security schedules, cone geometry, encounter action durations, audio treatment, accessibility, localization completeness, and performance targets.

Existing documented recommendations can support reversible trials where the repository policy permits them. They are provisional until judged through the affected surface. In particular, there is no accepted numeric Paranoia exposure formula to invent from memory. Fixed story rules and durable identity should not be casually rewritten under “implementation discretion.”

The next Goal also needs an explicit scope decision: the current ticket order serializes full city acceptance before several core systems. A coordinated full-slice run should authorize the narrow dependency-order change needed to wire the playable loop early while retaining each ticket's requirements. This report proposes that change; it has not rewritten canonical specifications or Linear.

## 8. Recommended Goal structure

Treat “one shot” as one authorized delivery with internal iteration, not one generation with no feedback.

| Stage | Concrete output | Gate before the next expensive step |
| --- | --- | --- |
| 1. Lock recovery and scope | Verify the protected archive; record retained source/assets and rejected compositions; reconcile current directive with affected specifications/tickets | Exact preserve/replace map, authorized documentation prerequisite, no unresolved authority contradiction |
| 2. Connect the whole run | New Game → Lira → cache → escape/recovery → explicit return → credential → transit → debrief/end, with restart/save/clock behavior | Complete it through ordinary controls; verify an alternative route and a recoverable mistake. Temporary rough art is internal only |
| 3. Prove one representative encounter | Logistics junction with final-quality source architecture, one coherent actor treatment, George orb, preserved HUD, surveillance, interaction, sound, and time pressure | Same candidate works in motion and reads well in normal/overview views. If the whole composition fails twice, diagnose and change the layout approach before polishing |
| 4. Complete the authored slice | Extend the proven treatment across required routes, cast, content, city states, terminals, optional help/evidence, dialogue, and audio | Full mission is coherent; every object and actor has a reason to exist; no preview-only essential interactions |
| 5. Deliver and verify | Ordinary default game, complete evidence, short playtest route, self-review fixes, relevant checks and honest residual issues | Player-visible proof first; required automated/AI-gamer checks before any authorized finalization; no false Done/acceptance claims |

Use one writer. If later authorized, bounded read-only review is the useful place for additional agents. Parallel city/HUD/actor writers sharing the same main/index would recreate ownership and context problems.

The representative encounter must test an actual decision: approach, understand risk, use an ability/fact or route alternative, commit to an action, see the consequence, recover, and keep the mission viable. A beautiful empty street or a teleport-assisted route does not satisfy this gate.

Final evidence should cover normal New Game onboarding; both dusk/public and curfew/service approaches; one earned Suspicious/Pursuit/recovery sequence; optional-help and no-help viability; explicit medkit return and transit validation; capture/breakdown/deadline restart behavior; save/continue; the required city time states and fixed viewports; English/Ukrainian state equivalence. Use a small number of deliberate runs, not repetitive synthetic passes that miss these branches.

Retain the project closeout requirements: relevant content/asset validators, lint, build, Jest, statement/line coverage above 80%, and the applicable AI Gamer pass with verified worker provenance. These follow live evidence and authorized finalization; a blocked gate remains incomplete. Human acceptance and Linear Done remain separate from the agent's self-review.

## 9. Proposed launch brief — reviewable, not executed

The recommended draft below deliberately authorizes the prerequisite documentation commit and changes the integration order. It authorizes no action merely by appearing in this report: it would become an instruction only if the requester submits it as the launch request. The current session has no commit authorization.

> Build the complete canonical 15–20 minute Level 0 playable slice in The Getaway, using the 2026-10-15 intent/history audit as the recovery map and the canonical specifications as product authority. My current preservation and rejection decisions override older conflicting layout freezes. Deliver through ordinary New Game with the complete Lira cache → escape/recovery → medkit return → credential → transit → debrief/end flow, including required optional branches, failure/restart, save/continue, time states, narrative, audio, and localized player feedback.
>
> Preserve the good existing/pre-rewrite HUD, menu, dialogue and Character presentation and behavior; recover George's original cyan orb. Keep the four lanes and continuous Paranoia slider. Adapt those surfaces to binary abilities/facts/research; do not restore Health, XP, combat, or free-form George. Preserve Phaser and the existing rendering/publication pipeline. Replace rejected city composition and actor treatment selectively; no random filler, identity invention, or general UI redesign.
>
> Reconcile affected specifications and existing ticket descriptions first. I authorize that scoped planning update and its separate documentation commit before runtime work. For this delivery I authorize coordinated integration across the existing owning tickets, so the complete functional mission is wired before final city-art completion. For this Goal only, internal integration/visual gates replace per-child implementation-commit and requester-acceptance prerequisites; final requester acceptance and finalization remain pending. Implement with one writer. Do not hand me every unfinished art stage. Preserve unrelated dirty work and verify the protected recovery archive before replacing anything. Do not push, close tickets, buy assets, silently approve OPEN product decisions, or commit implementation changes before I accept the resulting playable candidate.
>
> Prove one representative mission encounter with source-native architecture, natural scale, the final actor direction, recovered HUD/George, surveillance, audio, and consequences before expanding the art pass. Then finish the full slice. After live proof, I authorize the full automated closeout checks to prepare this candidate for my review. Deliver clean-world, HUD, and overview evidence from the same default build, plus actual playthrough evidence and a concise acceptance route. This Goal's deliverable is the complete verified playable candidate ready for my acceptance; do not claim my acceptance or Linear Done. Do not declare completion based on screenshots, manifests, tests, a diagnostic route, or a self-rating alone. Keep provisional decisions explicit and ask only for a choice that materially changes the game or lacks a safe reversible baseline.

This draft retains the separately committed specification prerequisite, delegates intermediate visual review to the implementation loop, and leaves final implementation commits and acceptance with the requester. Those are explicit execution-authority choices. They avoid repeatedly asking the requester to redescribe the game or approve incomplete fragments while preserving the final acceptance boundary.

The local [Goal skill](</Users/deus/.agents/skills/goal/SKILL.md>) describes a persistent objective and a completion audit; persistence does not establish visual taste or guarantee fidelity. Astra, Ultra reasoning, and speed settings cannot be assigned a credible success percentage from this project history. The earlier cumulative-token estimate is a planning hypothesis, not measured Astra throughput. Re-estimate from the first complete representative implementation/playtest cycle, including accumulated input, generated/reasoning usage, media calls, and rework; do not present speculative precision as a spending commitment.

## 10. Audit validation and handoff state

- Collected all available project Markdown and Linear corpus entries named above; checked chat scope against project path, game/ticket titles, and matching Git origin. An unrelated project's mention of The Getaway was excluded.
- Reconciled direct requester decisions against current specifications, selected commits, active runtime code, and saved visual evidence. Corrected the stale procedural-actor diagnosis and distinguished continuation approval from final acceptance.
- Verified the ten recovered UI source snapshots against their recorded SHA-256 values. The snapshots are reference copies only.
- Reviewed this report for source attribution, current-versus-historical claims, missing evidence, and accidental expansion into implementation authority.
- No game/runtime/art files changed. No fresh live playtest, build, lint, Jest, coverage run, or AI Gamer run was performed for this documentation audit. Historical test/pass numbers are not new validation.
- No Goal started; no subagents spawned; no Git reset, branch/worktree, commit, push, or Linear mutation. Current game readiness is unchanged. The audit improves the next run's evidence and scope, not the delivered game.

Review / rating: the initial selected-source assessment was insufficient for an “all history” claim. This pass is a substantially broader, traceable reconstruction, with explicit recovery gaps; it is not exhaustive historical recovery and is not a game-quality score. Iterations: corpus inventory → chronology/preservation reconstruction → code/visual/source cross-check → report correction. Suggested next step: launch the bounded full-slice Goal after resolving its explicit coordination/commit authority, then calibrate effort on the first representative encounter.

Used policies and instruction sources: [repo AGENTS.md](</Users/deus/Projects/The Getaway/AGENTS.md>), [Agent Operating System](</Users/deus/Projects/Vault-Tec/35 Context/Agent Operating System.md>), [Source Project overlay](</Users/deus/Projects/Vault-Tec/90 Admin/Workstream Registry/Source Projects/local-the-getaway.md>), [Project Workspace](</Users/deus/Projects/Vault-Tec/90 Admin/Workstream Registry/Project Workspaces/the-getaway.md>), and the current requester directive recorded in [GET-139 progress](</Users/deus/Projects/The Getaway/progress/GET-139.md>). Instruction files modified: none. Working context was compacted during the audit; current instructions and active task sources were reopened, and key findings are backed by the saved corpus rather than relying only on the compacted summary.
