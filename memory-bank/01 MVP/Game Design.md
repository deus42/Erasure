---
status: MVP
type: hub
canonical: true
---

# The Getaway — Game Design Bible

**Block 1 authority — 2026-10-19 (`GDR-GOV-012`):** the requester's slice interview and the block-1 plan define the next iteration of the HIDZU block. Its rules are the "Block 1 decisions" section of [[12 Game Design Decision Register]]; exact values live in the work-package specifications `docs/specs/block-1/` (F0 core loop, V2 HUD, V3 world labels, W1 world light). Work runs as small packages with frame contracts and cross-review; Claude owns specifications, visual language, HUD, labels, dialogue and text, Astra owns world light, staging, characters and systems. The in-game Bible follows the playable build: each Block 1 decision enters it in the package that implements the behaviour, and is listed as pending with that package until then (`GDR-GOV-013`). This supersedes the single-owner clause of the 2026-10-15 authority below.

**Earlier delivery authority — 2026-10-15; its single-owner clause is replaced by `GDR-GOV-012` (`GDR-GOV-010`, `GDR-ART-023`, `GDR-UI-006`):** the requester authorized one coordinated full-slice delivery with one implementation owner. After the separately validated specification commit, wire and play the complete mission before final city art. Internal integration/visual gates replace per-child implementation-commit and requester-acceptance prerequisites for this Goal. Preserve good historical/current UI and the rendering pipeline; rebuild rejected city/actor presentation. Final acceptance, implementation commits, and Linear Done remain with the requester. OPEN recommendations remain explicit reversible trials, not approvals.

This is the entry point to the canonical Game Design Bible. It explains what the game is, what the player experiences, how the systems reinforce one another, and where the exact implementation-ready rules live. A new designer or engineer should be able to begin here, follow the linked chapters, and understand the intended game without reading historical chats, code, tests, screenshots, or Linear. Players receive the same finalized game-design truth through a curated bilingual **Game Design Bible** inside the running game.

The canonical authoring Bible is a package rather than one enormous file. This hub owns the readable whole-game explanation. [[10 MVP Spine]] owns the concise product contract. [[11 Level 0 Vertical Slice Contract]] owns the chronological player journey. [[12 Game Design Decision Register]] owns the status and supersession of atomic decisions. The 21 system chapters own detailed behavior. [[14 Specification Review Queue]] owns every genuinely unresolved value. [[15 Linear Implementation Program]] mirrors the resulting implementation scope. The in-game Bible is a curated projection of finalized rules from this package; it never renders the raw Markdown or exposes governance, uncertainty, historical alternatives, repository paths, or delivery state.

## Current playable integration — 2026-10-17

Ordinary New Game now begins the full Lira operation inside the requester-accepted HIDZU composition. The player explicitly accepts the medicine-for-passage bargain, may consult Naila and Brant and research at the safehouse, confirms departure, uses public delivery verification or the service bypass, opens the locker under the live patrol, optionally recognizes/copies the manifest, returns medkits to Lira and validates the issued outbound credential. Only the last two completed requirements unlock the factual Tokyo debrief. Returning to the crossing alone never completes the mission.

The accepted block geometry, camera and proportions remain the world authority. The world look changes under `GDR-ART-024` (wet light, colder step B) and the HUD under `GDR-UI-007` and `GDR-UI-008`. Named Lira/Naila contacts replace temporary aliases of the same civilian. Dossier and civic information do not reveal private knowledge or act for the player. The single camera loop has a live interruptible start, a persistent clean/traced outcome and one use per attempt; human security and Needle remain active. Failure and Restart Attempt retain the explicit cost/baseline contract. "Stay in the quarter" and "End demo" remain distinct choices after actual transit validation (`GDR-MIS-012`).

Existing hiding-context entrances become known through nearby unobstructed physical sight. Observation and the dossier retain that knowledge; their ground labels identify usable cover ground, not a safe route. The service-screen label uses the player’s current side, never hidden observer positions. A label click uses ordinary physical movement. Recovery still requires losing the observers and remaining in the actual hiding context with time running.

The nearby locker reports whether it is currently watched before commitment; Clear alone does not mean unseen, and Observation/dialogue also pause the watchers. Confirmed live actions retain their declared result when noticed; surveillance adds pressure and subsequent interception. Movement or explicit interruption still cancels unfinished work. The observed-breach pressure trial is two Paranoia per whole second through one accumulator; OPEN-PAR-001 remains unapproved.

The six-second latch, three-second terminal start, 26-second patrol, search/recovery and social/interception tuning remain recorded reversible OPEN trials, not approved values. Internal full-route/failure proof and two independently completed native Computer Use missions on GPT-6.1 Sol / High are recorded in `progress/GET-205.md`. The first-human-run pacing target, requester verification and outstanding canonical presentation targets remain separate gates. The older bounded worker-to-crossing episode is superseded as the normal player flow.

Known nearby contact names accept the same physical approach and explicit conversation as the actor body. Observation still blocks interaction; an information display must not obscure the named person.

## Game fantasy and identity

The Getaway is a grounded dystopian surveillance RPG about becoming legible to systems that were not looking for you until your choices gave them a reason. The protagonist is an American expatriate living under Hidzu Corporation's ordinary civic systems in Tokyo in 2036. At Level 0's start, Hidzu Corporation does not consider them a problem. They are not a cyberpunk commando, chosen hero, or blank tactical unit. They are a civilian-scale person with an uneven RPG build, a missing father connected to Operation Cold Iron, a small network of people who may help, a need to reach Miami and investigate, and a private AI companion named George whose recognizable embodiment is a non-human cyan-core orb.

The central fantasy is competence under observation. The player studies a city that appears orderly and useful, learns where its institutional systems are strong or fallible, chooses what risks to take, helps somebody who has been excluded by those systems, and leaves before the city converts concern into custody. Success comes from preparation, perception, social reading, operational security, composure, movement, hiding, blending, and knowing when to disengage.

The game is not a power fantasy disguised as stealth. Cameras cannot be destroyed by magic technology. Guards do not become combat targets. George does not solve the route. The minimap does not reveal the safest path. Every advantage is grounded in something the protagonist learned, noticed, practiced, or deliberately chose.

## Intended player experience

Level 0 should make the player feel five things in sequence:

1. **Personally motivated.** Cover-select gives ownership, then the safehouse opening establishes the father's Cold Iron trail and the need to secure passage toward Miami without pretending the network already considers the protagonist suspicious.
2. **Oriented, not lectured.** Lira, the city, George, and contextual onboarding explain the immediate problem through play. The player understands the human stakes before the wider conspiracy.
3. **Prepared through knowledge.** At least one of the two contacts is required, and the choice is the route (`GDR-MIS-011`): the courier's delivery protocol (Brant until B1-C0) opens the public check, Naila's camera map reveals the service gap. Facts clarify a route or open a specific gate path; they are not generic buffs.
4. **Watched but not pre-condemned.** Ordinary public camera visibility is harmless. Concern begins only when valid visibility is paired with an observed restricted-area breach, protected interaction, medkit removal, failed verification, or detected feed change. Cameras, security, civilians, and Needle communicate only what they can actually perceive.
5. **Changed by the escape.** Returning the medkits, validating passage, reviewing the factual debrief, and receiving a real progression event turn the prologue into the first persistent campaign chapter.

The tone is tense, intimate, contemporary, and humane. Hidzu Corporation control is frightening because it resembles credible public infrastructure: identity continuity, logistics compliance, transit validation, safety messaging, queues, cameras, and automated verification. Humor is dry survival behavior. Surrealism may exist as metaphor or social absurdity, never as supernatural truth.

## Design pillars

### Time and Paranoia are the two resources

Time runs from 18:30 to midnight and never comes back; Paranoia rises with risk and falls only through recovery that costs time. Safety is bought with time, and time is bought with risk (`GDR-TIME-005`). The evening moves in four stages — Evening, Delivery window, Curfew, Last train — and each boundary is a stage moment the player sees and hears; an evening timeline counts down to the next one, street announcements warn at thirty and ten minutes, and a tick runs through the last ten (`GDR-TIME-006`). What is possible changes by stage: contacts leave, the public check opens and closes, the service gap opens, patrols tighten, the drone rises (`GDR-TIME-007`). Measured targets keep a careful run tight and push mistakes toward midnight (`GDR-TIME-008`).

### Surveillance is the antagonist

Cameras, identity systems, human verification, Needle, checkpoints, public screens, and behavioral scrutiny form a connected but fallible network. The network can become concerned only after observed rule-breaking, record a last-known position, search, verify, and lose the protagonist. Returning to `Clear` removes recognition, so later ordinary public visibility is harmless again. Rendered coverage and actual detection share the same geometry; solid buildings create ordinary blind spots, and no special off-grid zone exists.

### Dialogue changes practical options

Conversations are RPG play. Lira establishes the bargain, Naila explains technical relationships, and Brant explains delivery behavior and social routine. Exact spoken choices, visible deterministic gates, facts, time, Paranoia, objectives, and later debrief consequences make dialogue operational. There is no generic trust, reputation, persuasion currency, or reward for exhausting exposition.

### Paranoia is consequential and honest

Paranoia is an internal 0–100 resource presented as the named tiers Calm, Uneasy, Shaken, and Breaking. Its sources are those of `GDR-PAR-010`: a contact conversation while directly observed (+5), being seen in a restricted zone (+2 per second), pursuit start (+10), interception (+10), forced breakaway (+20 and ten world minutes), curfew onset while outside the safehouse (+5, once per attempt), Needle verification of the protagonist (+5), and authored story shocks; there is no other passive gain or decay. Every fragile ability locks at Uneasy (40) (`GDR-PAR-011`); hardened abilities remain available. Reaching 100 stages a contextual breakdown and surrender rather than a medical death. The player may spend ten world minutes for ten relief once at the Transit Road vending machine and once at the Market Ring/Outer Space shrine; the first qualifying difficult surveillance escape may remove five once. It never fabricates clues, changes objective truth, lies through the HUD, or creates hallucinated evidence.

### Escape matters more than combat

Movement, observation, timing, line-of-sight breaks, hiding, blending, camera looping, dialogue, composure, and evasion resolve danger. A final interception may present one short deterministic confrontation with visible requirements and costs. Level 0 never enters an AP, weapon, enemy-HP, takedown, or AutoBattle loop.

### George is operational but bounded

George is a private near-character AI presence embodied by the recovered dark orb with its cyan concentric core, not an omniscient assistant or generic holographic person. He summarizes verified state, explains blockers and why information is unavailable, compares known risks, distinguishes fact from inference, and offers authored contextual questions. Silence is never hidden information. He cannot move, interact, hack, choose, reveal unknown information, or mutate the world, and Level 0 gives him no deletion/freedom desire arc.

### RPG identity persists

The player chooses one of four authored covers of the same protagonist and plays with binary abilities — held or not, lit or locked by stress, with no number anywhere. Deterministic gates, explicit facts, safehouse research that trades world minutes for new abilities, Paranoia tiers, and long-term consequence summaries create a compact but real identity foundation. The resulting identity and build continue toward Miami.

### The city is continuous and human-scale

Level 0 is one reference-native mission neighborhood built around a tight three-arm junction. The public life street runs up-left; the HIDZU-controlled street runs up-right behind a real barrier and landmark tower; the safehouse sits behind the camera; and one shadowed service seam bypasses the checkpoint. Streets, narrow parcels, entrances, ordinary public activity, hiding/blending contexts, and surveillance relationships make the operation readable before it reads as a level. [[32 GET-205 Reference-Native Layout Contract]] fixes that v6 mission geography and embeds it in dense source-backed city mass without expanding the playable mission.

## Setting and campaign premise

In 2036, Hidzu Corporation presents itself as the infrastructure of safe, efficient civic life. It controls identity correlation, movement validation, surveillance, and logistics in the Level 0 district. Across the Pacific, Harrow and ESD prepare Operation Cold Iron. Eisenclave integrates Hidzu Corporation-supplied identity, surveillance-AI, and logistics capabilities into the American system.

The protagonist left Miami after the Battle and is now an American expatriate in Tokyo. Their father disappeared in connection with Cold Iron. The protagonist seeks passage back toward Miami to investigate, but Hidzu Corporation does not begin Level 0 with them flagged or recognized as a problem. Their broader chronology remains `OPEN-NAR-001`; that is a legitimate gap, not an invitation to invent biography.

Lira offers passage toward Miami in exchange for recovering medical supplies confiscated by Hidzu Corporation. The local mission is deliberately humane and complete in itself: help people denied access to medicine, survive the response, and honor the return. The optional shipping manifest connects that act to the larger Cold Iron supply chain. Miami is the future Level 1 handoff, not a placeholder scene loaded by this slice.

See [[20 Setting & Worldbuilding]], [[35 Narrative Alignment]], and [[03 Lore/Plot Bible]] for the full fiction contract and unresolved narrative boundaries.

## Level 0 promise

Level 0 is a 15–20 minute outdoor prologue. In one ordinary-control run it must prove:

- a customizable protagonist with four grounded appearances and a focused RPG build;
- a readable safehouse opening and contextual onboarding;
- Lira's medkit recovery mission and promised outbound passage;
- preparation through Naila and Brant, with at least one contact required (`GDR-MIS-011`);
- a dusk/public approach and a curfew/service approach through the same reference-native neighborhood;
- readable cameras, explicit interactions, discrete hiding, social blending, one patrol drone, and last-known-position pursuit;
- a meaningful optional Hidzu Corporation–Harrow shipping clue that never blocks the humanitarian objective;
- Paranoia consequences with explicit safehouse recovery;
- George's canonical orb in the HUD and as a private near-character AR presence;
- a factual operation dossier, knowledge-based minimap, deterministic debrief, and cause-specific failure reporting;
- one real progression event that carries into the future campaign;
- completion, the three run failures, the bittersweet ending, and restart from departure through normal player controls.

The complete journey is:

`Create → Orient → Accept → Prepare → Depart → Observe → Infiltrate → Recover → Investigate → Escape → Return (Lira's debrief scene) → Validate → End card → Stay in the quarter | End demo`

[[11 Level 0 Vertical Slice Contract]] explains this journey chronologically. [[13 Level 0 Content and State Matrix]] gives every stable mission state, fact, gate, failure, outcome, and acceptance case.

## The Game Design Bible inside the game

The fullest practical explanation of The Getaway is available from the start menu before a run, from the paused menu during a run, and directly with `F1` during eligible gameplay. This optional reference does not replace contextual onboarding: the world, Lira, George, HUD, dossier, and readable failures still teach immediate actions through play. The Bible exists so a player can understand the complete designed game—its fantasy, Level 0 journey, systems, cause-and-effect relationships, feedback, failure and recovery, content boundaries, and continuation—without leaving the running application.

The player-visible Bible contains sixteen chapters: product identity; setting and campaign; the complete Level 0 journey; character/covers/abilities/research; Paranoia/failure/recovery; movement/interaction/camera/observation; time/schedules/safehouse/save/Restart Attempt; surveillance/cameras/security/civilians/Needle; stealth/hiding/blending/interception/escape; narrative/dialogue/George/contacts; facts/dossier/objectives/minimap/terminals/social feed; HUD; world/district/routes/geometry; art/Blender/actors/portraits/lighting; audio/localization/accessibility/performance; and content boundaries/continuation.

English and Ukrainian use identical chapter and section identity, order, gameplay meaning, examples, state relationships, and approved numeric rules. Search covers localized titles, summaries, section headings, body text, and keywords. The reading surface uses a reference-manual layout: chapter rail, readable central article, and on-page outline on wide screens; a two-pane layout at medium widths; and a focus-contained chapter drawer plus single reading column at `840px` and below.

Opening the Bible from active play acquires its own pause owner. If the paused menu already owns pause, both owners coexist; closing the Bible releases only its own owner. Time, schedules, surveillance, Needle behavior, movement, world input, and deadlines cannot advance while the Bible is open. The surface never changes mission state, facts, outcomes, autosave, or `OperationAttemptBaseline`, and it remembers reading position only for the browser session.

The rendered copy describes only the finalized end-state design. It never displays `OPEN-*` or decision/ticket identifiers, tracker state, provisional or recommended language, rejected or superseded behavior, implementation ownership, repository paths, test/build/coverage/commit state, or raw wiki links. When a canonical behavior is approved but an exact constant is not, the in-game explanation states the approved behavior without inventing the unresolved number.

## How the systems work together

No major Level 0 system is an island. The following relationships are design contracts:

| Source system | Produces | Primary consumers | Player-visible result |
|---|---|---|---|
| Dialogue and physical discovery | Stable facts with provenance | Checks, George, objectives, dossier, minimap, debrief | Knowledge clarifies one specific action without becoming currency. |
| Time and schedules | Four stages, stage moments, timetable, deadline (`GDR-TIME-005`–`008`) | Routes, contacts, civilians, security, lighting, audio, objectives | Every choice costs time or Paranoia; the same district changes what is possible at 21:00, 21:30, 22:00 and 23:30. |
| Movement and layout | Position, facing, line of sight, interaction eligibility | Surveillance, discovery, hiding/blending, objectives | The player physically earns safety and knowledge; the game does not route for them. |
| Surveillance network | Clear/Suspicious/Pursuit, source, last-known evidence | Paranoia, George, HUD, safehouse availability, outcome ledger | Escalation is attributable and recoverable rather than omniscient. |
| Paranoia tiers and abilities | Continuous read-only slider, named tier, and ability locks | Gates, safehouse, failure, dialogue, debrief | The player sees pressure accumulate continuously while named thresholds explain its consequences. |
| Safehouse and persistence | Wait, Rest, autosave, immutable `OperationAttemptBaseline` | Time, recovery, progression, mission continuation | Recovery costs time; Restart Attempt restores one honest departure boundary. |
| Facts and objectives | Knowledge precision and current required beat | HUD, terminals, dialogue, George, dossier, debrief | The player knows what to do without omniscient markers. |
| Outcome ledger | What actually happened | Lira return, debrief, Miami continuation | The game never credits, condemns, or describes an action the player did not take. |
| Art, actors, audio, localization, accessibility | Equivalent semantic presentation | Every system above | Geometry, state, warning, and meaning remain readable across viewports, languages, and sensory needs. |

Street tension follows one law (`GDR-PROD-005`): the city never treats mere presence as guilt — time, crowds, and procedures continue without the player, and once the player commits, the system remembers exactly what it observed. Tension is anticipation → commitment → persistence, staged across three street phases: before the breach (perishable crowds, changing schedules, Needle's patrol, clocks on walls), during the breach (committed procedures and resolution intervals the network can watch), and after the breach (active recognition, reactive advisories, and familiar streets that now mean something different). Each area carries at most two dominant pressure sources, relief has geography, and the target feeling is temporarily anonymous, never permanently secure.

The critical reconciliation seams are specified explicitly: facts → gates → George → objectives → dossier → debrief; surveillance rule breaks → concern → Paranoia → safehouse → Restart Attempt; time → schedules → routes → deadline; Blender geometry → collision → entrances → interaction/device anchors; and Paranoia tiers → ability locks → cause-specific failure → Restart Attempt.

## Failure, recovery, persistence, and continuation

Level 0 has three normal run failures:

- Paranoia reaches `100` and the protagonist breaks down, staging a surrender, freeze, or bolt;
- a final authored interception option fails and the protagonist is captured;
- midnight arrives before the medkits are returned to Lira.

Medkits returned but validation missed by midnight is not a failure: it is the bittersweet ending (`GDR-MIS-012`).

Every failure plays a short authored scene and George names the exact cause; the button reads "Restart from departure · HH:MM" (`GDR-MIS-012`, `GDR-SAFE-002`). Whether the evidence-limited capture incident report of `GDR-FAIL-001` stays as a secondary card is `OPEN-FAIL-002`. The restart action restores the immutable `OperationAttemptBaseline` created after briefing and optional preparation, when the player explicitly leaves for the operation. Before confirmation, George reads the real departure time, consulted contacts, the Paranoia tier, held abilities, and what will be discarded. Restoration returns identity, abilities, research state, time, facts, known world state, objectives, Paranoia, and deterministic content versions exactly as captured and discards every post-departure movement, fact, device state, mission object, research, Paranoia event, clock advance, and outcome.

Safehouse Rest advances 30 world minutes and removes 15 Paranoia (`GDR-TIME-009`). Wait advances time in confirmed 30-minute steps. Exact action availability while observed, Suspicious, or in Pursuit remains `OPEN-SAFE-001`; crossing the boundary is never an undocumented reset.

A successful run plays Lira's debrief scene, whose line depends on how the evening went, then validation at the safehouse, then the demo end card with one George line and a one-line summary (`GDR-MIS-012`). After validation the deadline can no longer fail the run. `Stay in the quarter` returns to the completed district state; `End demo` closes the slice. Neither invents another Level 0 operation or loads an absent Miami scene.

## Visual and audio direction

The locked visual language is graphic surveillance noir: readable midtones, strong ink-like silhouettes, cold institutional materials, sodium practical light, restrained device-bound cyan, and crimson only for real restriction or danger. Block 1 brings back the wet light of 2026-08-10 a little colder (`GDR-ART-024`) and sets one interface rule: blue is the base and Paranoia, amber marks only the current step, time and cost, red is danger, cyan is George and city screens (`GDR-UI-007`). It is grounded and contemporary, not fantasy-Neo, broad-glow cyberpunk, or a dark tactical board.

The complete mission integrates early. One internally verified representative encounter proves reference-native city composition, actual Neo Tokyo 2 architecture at natural scale, grounded actors, preserved HUD/George, surveillance, sound, and consequence before the final treatment expands across the slice. The approved concept owns relative composition/proportions, not production pixels or geometry. GDR-ART-023 preserves the existing rendering/publication pipeline; GDR-GOV-010 replaces per-stage approval/commit blockers for this Goal.

Normal play is close and street-first, with the protagonist readable in the lower-center lead area. Manual overview shows the complete mission neighborhood without expanding scope. Actors are separate runtime entities: four protagonist appearances, Lira, Naila, Brant, two security roles, and three civilian archetypes. Block 1 re-renders them in Blender with the city's camera and light, dressed for near-future Tokyo; the city is Japanese and the contacts are people the system does not see (`GDR-ART-025`, `GDR-SET-008`). People are never baked into city plates. Their foot anchors may sample authored amber/cyan light regions with subtle eased presentation-only tint; lighting never changes detection or movement.

Audio is mandatory semantic feedback. City ambience, footsteps, interactions, cameras, network transitions, Needle approach/verification, the 21:00/21:30/22:00/23:30 street changes, objectives, safehouse, failure, and completion have distinct authored cue families. A Transit Road restaurant, Market Ring workshop, and safehouse-side apartment provide three spatial threshold sound leaks. There is no Level 0 voice acting, and no critical meaning may be audio-only.

English and Ukrainian render one language-neutral semantic content graph: the same node, fact, gate, objective, outcome, and state transition must occur in both languages. Japanese diegetic signage and announcements remain part of Tokyo's fiction and receive contextual translation rather than being rewritten as Ukrainian in-world text. Exact content ownership remains `OPEN-LOC-001`, and the diegetic-language policy remains `OPEN-NAR-014` until accepted.

Accessibility is equivalent gameplay meaning, not an optional polish pass. The current provisional baseline covers scalable text, reduced motion and flash, volume controls, captions/subtitles, keyboard parity, and risk cues that do not depend on color or sound alone. `OPEN-ACC-001` keeps the exact shipping baseline visible until human review. Likewise, `OPEN-PERF-001` keeps target hardware, first-load time, texture/memory ceiling, and stable frame target unresolved; production records measurements and optimizes the accepted composition without quietly shrinking or degrading it to manufacture a pass.

See [[30 Art Direction (MVP)]], [[31 GET-204 Visual Rebuild Quality Contract]], [[48 Actors & Portraits]], and [[49 Audio]].

## Content boundaries

### Current Level 0 content

- one reference-native outdoor Tokyo mission neighborhood;
- one Lira medkit operation;
- two preparation contacts, at least one required (`GDR-MIS-011`);
- two primary timings through one continuous space;
- three one-function terminals, with the single connected camera group usable once per attempt;
- one optional manifest clue;
- exactly one named verifier drone, Needle;
- three player-facing route names: Transit Road, Market Ring, and Outer Space;
- two one-use grounding actions and three localized street-threshold ambience sources;
- a small authored civilian/security cast and schedule set;
- four protagonist appearances, twelve actor sets, matching portraits, and recovered George orb AR art;
- English and Ukrainian semantic content;
- one factual debrief and one progression event.

### Explicit exclusions

Level 0 does not use a fixed Operative, mandatory Trace name, character backgrounds, Ghost/Wire/Force packages, A* movement, threat-aware route planning, tactical/AP combat, AutoBattle, combat cover, EMPs, magic hacking, noise-lure abilities, breaching packages, procedural dialogue, storylets, runtime LLM orchestration, witness gossip, reputation/trust/karma meters, deep inventory, equipment, economy, crafting, weapon modification, controllable vehicles, survival meters, or mandatory Naila/Brant errands.

There is no shallow F1 tutorial page that substitutes for onboarding. Cover-select, contextual prompts, dialogue, George, HUD, dossier, world feedback, and readable failure teach the immediate game. The full in-game Game Design Bible is a separate optional reference and is explicitly part of Level 0's player-facing information architecture.

### Post-MVP possibilities

Miami and the occupied-America campaign, additional districts and interiors, more authored relationships, broader security behavior, richer safehouses, and deeper confrontation may be considered later only where the Decision Register marks them Postponed or a new decision approves them. Removed systems do not quietly return as “future ideas.”

## Detailed chapter navigation

### Product, story, and journey

- [[10 MVP Spine]] — compact product contract, quality bar, loop, and permanent boundaries.
- [[11 Level 0 Vertical Slice Contract]] — complete chronological walkthrough.
- [[20 Setting & Worldbuilding]] — 2036, Tokyo, Hidzu Corporation, Cold Iron, and campaign relationship.
- [[35 Narrative Alignment]] — tone, character knowledge, authored consequence, and debrief truth.
- [[03 Lore/Plot Bible]] — wider campaign premise, factions, characters, and continuity.

### Character, condition, and persistence

- [[92 Character, Covers, Abilities & Research]] — covers, binary abilities, gates, and research.
- [[43 Failure, Surrender & Recovery]] — failure, surrender, and recovery.
- [[60 Paranoia]] — stress sources, thresholds, penalties, honesty, and recovery.
- [[44 Safehouse, Save & Restart Attempt]] — planning hub, Wait, Rest, autosave, `OperationAttemptBaseline`, and restoration.
- [[93 Inventory (MVP)]] — why mission objects are explicit state rather than managed inventory.

### World action and pressure

- [[41 Movement, Interaction & Observation]] — direct controls, collision, explicit actions, and full-pause inspection.
- [[70 Stealth]] — hiding, blending, line-of-sight breaks, and pursuit recovery.
- [[42 Surveillance, Security & Civilian Behavior]] — rule-break evidence, shared network, cameras, Needle, security, civilians, and interception.
- [[80 Day-Night Cycle]] — clock, curfew, schedules, safe waiting, and deadline.
- [[50 Combat]] — noncombat disposition and short authored confrontation boundary.

### Knowledge, narrative, and interface

- [[90 Dialogue]] — exact spoken choices and deterministic gates.
- [[40 George (AI Companion)]] — verified assistance and bounded prompts.
- [[46 Facts, Dossier, Minimap & Terminals]] — knowledge provenance and one-function devices.
- [[91 Quests & Objectives]] — mission state, current beat, outcome ledger, and completion.
- [[45 HUD & Information Architecture]] — four-lane world-first dock, paused overlays, and the in-game Game Design Bible.
- [[47 Social Feed]] — read-only Hidzu Corporation atmosphere.

### Production and equivalence

- [[30 Art Direction (MVP)]] — city, actors, lighting, Blender, source provenance, and viewport acceptance.
- [[48 Actors & Portraits]] — roster, identity continuity, animation, scale, and fallback rules.
- [[49 Audio]] — semantic cue inventory, priority, cleanup, and no-voice boundary.
- [[95 MVP Readiness Checklist]] — evidence state and remaining acceptance gates, not design authority.

## Decision and uncertainty governance

- [[12 Game Design Decision Register]] records every durable Approved, Removed, Postponed, and Superseded rule with provenance and ownership.
- [[14 Specification Review Queue]] is the only home for unresolved values and reversible provisional trials. A stable `OPEN-*` is not a documentation gap.
- Normative sections 1–12 and 15–16 of each system chapter describe current behavior. Section 13 is explicitly removed behavior; section 14 is explicitly Post-MVP.
- Runtime code, tests, screenshots, progress notes, and Linear are evidence. They never become design authority merely because they exist or pass.
- If implementation exposes an unowned behavior, the review queue is updated before the behavior is encoded or accepted.
- [[15 Linear Implementation Program]] is the canonical copy source for the ten self-contained implementation tickets.

## Bible acceptance standard

This Bible is complete enough for implementation when a new engineer can trace every Level 0 transition to one state owner, triggering player action, prerequisites, abilities/facts/costed gate paths, world/HUD/dialogue/audio/George feedback, persistence/Restart Attempt behavior, failure/recovery outcome, outcome-ledger write, system chapter, and Linear owner. A missing exact value is acceptable only when it has a stable `OPEN-*`, an explicit affected gate, and no silently promoted implementation constant.

The in-game projection is complete enough for players when every current Approved player-facing decision and required topic maps to a rendered section or to an explicit non-player-facing governance classification; all sixteen English and Ukrainian chapters have equivalent structure and meaning; every source/decision reference resolves in non-rendered metadata; forbidden uncertainty, history, tracker, and implementation language is absent; search and navigation reach every section; and start-menu, paused-menu, `F1`, responsive, focus, pause, Restart Attempt, and no-state-mutation behavior pass live human-control acceptance.
