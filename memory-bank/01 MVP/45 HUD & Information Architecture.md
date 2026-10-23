---
status: MVP
type: system-specification
tags: [hud, information-architecture, ui, george]
canonical: true
---

# HUD & Information Architecture

`GDR-UI-006` requires selective preservation/recovery of the established four-lane dock, good theme/typography/proportions/sizing, menu/settings hierarchy, dialogue and Character presentation, controls/focus/pause behavior, continuous Paranoia slider, Bible reader, and George’s original cyan orb. Block 1 refines that scope: `GDR-UI-007` fixes the visual language, `GDR-UI-008` the HUD layout, `GDR-UI-009` the world labels, and `GDR-UI-010` the current step. Their frame contracts and remaining pixel values live in `docs/specs/block-1/V2-hud.md` and `docs/specs/block-1/V3-world-labels.md` (`GDR-GOV-012`). Compare the audit’s historical source snapshots with current surfaces before changing treatment. Adapt state wiring to binary abilities/facts/research; neither the summer replacement shell nor a whole old checkout is automatically authoritative. No UI redesign beyond these decisions and no return of Health, XP, combat, or free-form George.

## 1. Player fantasy and purpose

The HUD gives the player one stable operational read without shrinking the district into a dashboard. Time sits at the top as the evening timeline; Paranoia sits with the protagonist in the dock, where the May 2026 HUD had it; the bottom dock is the knowledge shelf that answers where, who, what George thinks, and what next (`GDR-UI-008`). It keeps only current, truthful, actionable state persistent—the district and known places, protagonist cover, Paranoia and abilities, George, and the current step—while deeper reading surfaces pause the simulation. The interface reads as one cold, calm system with a few warm signals (`GDR-UI-007`). The George and current-task lanes stay separate. George uses the same recovered cyan-core orb identity in the world and HUD; a human face, bust, body, or alternate logo is prohibited. The complete in-game Game Design Bible is an optional long-form reference; changed rules are corrected there, and the one approved editorial addition is the short per-chapter design-lineage note of `GDR-GOV-009` — no decorative quotations, epigraphs, or alternate worldbuilding layer. This implements `GDR-UI-001`, `GDR-UI-003`, `GDR-UI-004`, `GDR-UI-006` through `GDR-UI-010`, `GDR-TIME-006`, `GDR-PAR-011`, `GDR-GEO-001` through `GDR-GEO-005`, `GDR-RPG-007`, `GDR-FAIL-001`, `GDR-MIS-012`, `GDR-SAFE-002`, `GDR-SAFE-003`, `GDR-GOV-009`, and `GDR-GOV-001`.

## 2. Player-visible verbs

- Read the evening timeline at the top centre: clock, surveillance state, current stage, and the countdown to the next boundary.
- Read Paranoia in the dock's protagonist card at all times: the continuous bar and the tier name, with no number; the next-threshold hint shows on the tier name.
- Read the four persistent bottom-dock cards: district minimap, protagonist cover with Paranoia and abilities, George, and the current step with its five-step progress.
- Watch a stage moment at 21:00, 22:00, and 23:30 and close it with any key or a click once input is accepted.
- Read street PA announcements and world labels, including the amber label of the current step's target.
- Open the known-places map, Character, dossier, social feed, dialogue history, George prompts, debrief, failure, and completion surfaces.
- Open the full Game Design Bible from the start menu or paused menu, or press `F1` during eligible play; search, change chapter/section, switch locale with the game, and resume the exact prior state.
- Select an authored George prompt rather than entering unrestricted text.
- Close any reading or decision surface and return to world control without an input leak or sacrificial click.

## 3. Starting state and prerequisites

- On valid Level 0 initialization, the bottom dock is present with four lanes in this order: known-places map, protagonist, George, current step (`GDR-UI-008`).
- The top centre shows 18:30, the Evening segment in amber, and the countdown `Deliveries in 150 min`. The protagonist card in the dock shows an empty Paranoia bar and the Calm tier, with no number; hovering the tier shows `Uneasy at 40`.
- The run begins at the Calm tier with the cover's abilities lit in the protagonist lane.
- The current-step lane begins with `l0.meet_lira`, shown as step 1 / 5 `Meet Lira at the crossing`; it shows one current step (`GDR-UI-010`).
- The known-places map initially shows the safehouse, Lira, and the protagonist.
- George initially exposes only authored opening context, controls, and current verified state through the recovered orb presentation.
- Before New Game, the start menu exposes `Game Design Bible` with an `F1` hint. Opening it creates no run and no pause state.
- During an active run, the paused menu exposes the same action. Direct `F1` entry is eligible only when no higher-priority creation, Character, safehouse confirmation, dialogue, terminal, debrief, failure, completion, or other modal owner is active.

## 4. Complete happy-path behavior

1. The player enters the safehouse with the world occupying the viewport above the dock. The dock occupies its approved height and no world is visible beneath it.
2. The evening timeline advances with the clock. In the last ten world minutes before a boundary the countdown pulses. At 21:00, 22:00, and 23:30 a stage moment pauses the simulation; when it closes, the boundary's PA announcement and George's stage line follow. Other PA announcements appear on the schedule of `GDR-TIME-006`.
3. The known-places map updates as facts and physical discovery add legitimate knowledge; it never expands into a movement planner.
4. The protagonist card keeps the continuous Paranoia bar and tier name visible through exploration, surveillance, overlays, failure risk, and recovery, together with the cover and ability lock states; the edge vignette deepens with each tier.
5. George presents verified current context and authored questions in his lane while the same private cyan-core orb remains a world presence near the protagonist.
6. The current-step lane advances through five steps: meet Lira, find a way in, depart and get in, bring the case to Lira, and validate before midnight. Its title and hint change with the clock and route (`GDR-UI-010`). The amber world label marks the same step's target.
7. Opening the Game Design Bible from the start menu shows the finalized sixteen-chapter bilingual reference without constructing a run. Opening it from the paused menu retains the menu pause owner and adds the Bible owner. Eligible `F1` during play adds the Bible owner exactly once.
8. The player navigates a responsive reference manual: chapter rail, readable article, on-page outline, localized search results, and previous/next navigation. At `840px` and below, the rail becomes a focus-contained drawer and tables scroll only inside bounded regions.
9. Opening dialogue, Character, dossier, social feed, George consultation, terminal, debrief, failure, or completion gives that surface focus and pauses simulation where required.
10. Closing any surface restores the previous HUD/world state and input ownership without advancing time or issuing world movement. Closing the Bible releases only its own pause owner and restores focus to the invoking button or gameplay shell.

## 5. State model and transitions

- The persistent dock remains visible during normal world play and reflects canonical state rather than maintaining a second mission or resource model.
- The known-places map transitions only when a stable known-location, known-device, known-context, or objective-precision fact is acquired or removed by a valid new run/Restart Attempt restoration.
- The protagonist card reflects the current cover, ability states, and named Paranoia tier; its bar position follows the exact internal value (`GDR-UI-008`).
- The George lane selects only authored prompts whose prerequisites are satisfied; unavailable knowledge produces a bounded unknown/insufficient-evidence response.
- The George lane always gives a reason when useful information is unavailable. Silence carries no hidden gameplay meaning.
- The current step is one deterministic function of run state and world minute with five steps. Its rows are read top to bottom and the first match wins. The dock lane and the amber world target both read it (`GDR-UI-010`).
- George and current step are never merged into one lane or one state owner.
- Stage boundaries are detected by minute crossing: the HUD remembers the last minute it saw and treats a boundary as crossed when last seen < boundary ≤ current. A jump inside an action therefore never loses a boundary. New Game, Continue, and Restart Attempt set the last seen minute to the current minute, so loading replays nothing. Clock events, the save format, and processed clock boundaries do not change (`GDR-TIME-006`).
- An open stage moment holds the transient `stage` pause owner. The dim layer and banner enter over 300 ms; input is ignored and intercepted until 2.5 s; from 2.5 s any key, including Esc, or a click closes it, and Esc does not open the menu; with no input it closes itself at 6 s. On exit the `stage` owner is released, then the boundary's PA announcement and George line appear. Save decoding strips `stage` from the pause owners.
- If dialogue, a safehouse confirmation, Character, the menu, or the Bible is open at a crossing, the stage moment waits and opens right after the last of them closes. Several boundaries crossed in one jump play in order, earliest first.
- Reading and decision overlays own focus and shared pause. Closing one returns to the prior running or otherwise-paused ownership state.
- The Bible's UI state—open/closed, locale, chapter, section, query, visible results, and narrow drawer—is local to the React overlay. It never enters mission state, autosave, or Restart Attempt. Only the transient `bible` pause owner composes with runtime pause ownership and is stripped from persistence.
- Opening is idempotent. Repeated `F1` does not toggle or double-acquire. Close, unmount, run replacement, New Game, and shell teardown release only the Bible owner acquired by that overlay instance and never release `menu` or another owner.
- Failure, debrief, and completion replace normal action focus but do not mutate their source state merely by rendering.

## 6. Rules and tuning values

**Visual language (`GDR-UI-007`).**

- Blue is the base, Paranoia, system, and buttons. Amber marks only the current step, time, and action cost. Red means danger. Cyan is George and city screens only. No viewfinder corners, no turquoise, no amber theme.
- Every colour is a semantic token; HUD component styles hold no colour literals. Each HUD component owns its own style file.

| Role | Value |
|---|---|
| Steel blue: base accent, Paranoia, system | `#5c97d6` |
| Buttons | `#2f63a2` |
| Glass | `rgba(15,21,31,.84)` |
| Lines | `rgba(81,118,151,.45)` |
| Muted text | `#8d97a6` |
| Text | `#e6e9ef` |
| Amber: current step, time, action cost | `#eaa243` |
| Danger | `#ee3c2f` |
| Cyan: George and city screens | `#6bd1ea` |

- Type: DM Sans and DM Mono for Latin, Onest and IBM Plex Mono for Cyrillic, all bundled locally. Weights: DM Sans and Onest 400, 500, 600; DM Mono and IBM Plex Mono 400, 500.

**Layout (`GDR-UI-008`).**

- All HUD sizes are given for 1920×1080 and scale with one HUD unit, `min(viewport width / 1920, viewport height / 1080)`. Text never falls below 11 px; 1 px borders do not scale.
- Top left: the Menu button with its `Esc` key.
- Top centre: the evening timeline with clock, surveillance state, the stage track, and the countdown. It replaces the corner clock (`GDR-TIME-006`). The four segments are proportional to their minutes: 150, 60, 90, 30 of 330. Past segments are dim, the current segment amber, future segments grey, and the 24:00 mark red; the "now" mark is a white bar. Marks sit at 18:30, 21:00, 22:00, 23:30, and 24:00.
- The countdown sits right of the track: a "{Next} in" caption and "{N} min", where N is world minutes to the next boundary, rounded up. More than 10 minutes left: amber, static. 10 minutes or less: amber, pulsing once per second. Stage 4: red, `Route closes in {N} min`.
- The surveillance state sits under the clock as an eye icon and a short word; Pursuit turns both red.
- Nothing sits top right. Paranoia lives in the dock's protagonist card, where the May 2026 HUD had it: the header `Paranoia`, the tier name, one continuous bar at the exact value with ticks at 40, 70, and 90, and no number; the next-threshold hint shows on the tier name. The bar turns red from Breaking. Paranoia is always visible and never renamed `Pressure`. The UI prints no Paranoia value and shows no Health; Paranoia changes appear only on cost chips and in George's lines (`GDR-PAR-011`).
- The Paranoia vignette is a layer above the world and below the HUD that takes no pointer input. Uneasy adds a blue edge vignette, Shaken a denser one, Breaking a tunnel; pursuit adds a red edge pulse over any tier (`GDR-PAR-011`). Under reduced motion the pulse becomes a static shadow.

| State | Vignette |
|---|---|
| Calm | None |
| Uneasy | `radial-gradient(ellipse 78% 72% at 50% 44%, transparent 52%, rgba(22,48,118,.30) 100%)` |
| Shaken | `radial-gradient(ellipse 72% 66% at 50% 44%, transparent 44%, rgba(30,64,160,.48) 100%)` |
| Breaking | `radial-gradient(ellipse 64% 58% at 50% 44%, transparent 36%, rgba(10,14,30,.78) 100%)` |
| Pursuit, over any tier | `box-shadow: inset 0 0 150px rgba(238,60,47,.30)` → `inset 0 0 190px rgba(238,60,47,.42)`, period 2.4 s |

- A stage moment plays at 21:00, 22:00, and 23:30; at 24:00 the ending plays instead. The simulation pauses, a chime sounds, a dim layer `rgba(0,0,0,.66)` covers the world, and a full-width banner shows the time, the stage name, a Japanese line, and "what changed" chips. From 2.5 s the hint `Any key — continue` appears. Chips are plain (line border), blue, or red. Copy is in section 11.
- The PA strip sits at the bottom left above the dock, with a blue border and a blue `PA` label. The game-language line comes first; the Japanese line comes second and smaller, as on real boards. Each announcement stays 6 s. PA is blue because it is the system's voice, not a city screen. At most one announcement shows per time jump: the latest one crossed, if it is not earlier than the latest boundary crossed. Example: rest 21:45 → 22:15 crosses 21:50 and 22:00; only 22:00 shows.
- The persistent bottom dock follows the May 2026 structure (commit `40b94f13`) in the current palette: a rounded top edge, four glass cards with rounded corners, pills, and labelled bars. It has exactly four cards: district minimap, protagonist, George, and current step.
- The dock is 186 of 1080 pixels tall at 1920×1080 and scales with the HUD unit at other sizes (`GDR-UI-008`). The dock is a full-width dark glass with a rounded top edge and a 1 px line; its cards use columns 1.2/1/1.05/1.05.
- The world is not visible under the dock. The world camera ends above it.
- Map card: header `Map` and `Known places`; the district minimap of [[46 Facts, Dossier, Minimap & Terminals]]: buildings and pavements, known places and cameras, the hero, and no routes.
- Protagonist card: the cover name in spaced capitals and the line `Cover · Tokyo`; the Paranoia bar with its tier name; up to three held abilities as pills, each lit or locked (struck through, muted, exact reason on hover); the full-width `Character` button with key `C`, which also opens the Character screen.
- George card: the cyan orb, `George` in cyan, and the surveillance state as a pill; one line of [[40 George (AI Companion)]] in a message card; the buttons `What do I know?` (opens the dossier) and `Observe` (key `O`).
- Current-step card: header `Current step` with five progress dots and `{n} / 5`; the title in amber and a hint, in a framed card. Passed and current dots are amber; future dots are off. Safehouse actions are not in the dock; they live inside the safehouse ([[44 Safehouse, Save & Restart Attempt]], `GDR-SAFE-003`).
- The dock has no Interact button: E and clicking interact.
- Below 0.8 HUD scale (for example 1280×720) the HUD uses compact mode: the timeline labels only the current segment and hides the 21:00, 22:00, and 23:30 marks; the dock hides the step hint, `Known places`, the cover line, and George's buttons, and the `Character` button moves beside the name. The frame `HUD-street-2150-uk-1280.html` is the compact-mode contract.
- An action cost sits right of its answer or button. Time cost is amber and shows the arrival time; a Paranoia cost is blue (`GDR-DLG-005`). Actions inside the safehouse and the safehouse confirmation use the same format, for example `Rest` with `30 min → 21:40` / `Відпочити` з `30 хв → 21:40`.

| Case | EN | UK |
|---|---|---|
| More than 15 min before the next boundary | `{cost} min → {HH:MM}` | `{cost} хв → {HH:MM}` |
| 15 min or less | `{cost} min → {HH:MM} · {N} min before {next}` | `{cost} хв → {HH:MM} · {N} хв до {nextGen}` |
| Crosses the boundary | `{cost} min → {HH:MM} · after {next} starts` | `{cost} хв → {HH:MM} · після початку {nextGen}` |

| Boundary | `{next}` | `{nextGen}` |
|---|---|---|
| 21:00 | deliveries | доставок |
| 22:00 | curfew | комендантської |
| 23:30 | the last train | останнього потяга |
| 24:00 | reconciliation | звірки |

Example: `15 min → 21:57 · 3 min before curfew` / `15 хв → 21:57 · 3 хв до комендантської`.

**World labels (`GDR-UI-009`).**

- World labels share the HUD style: DM Mono 14 CSS pixels on dark glass `rgba(9,15,28,.94)` with a 1 px line border, constant on-screen size at any zoom, rendered at device pixel ratio (capped at 2). Labels stay in the world scene, not in the HUD layer. Fonts load before the game canvas starts.
- A person or place label uses the text colour. The current step's target is amber with an amber chevron above it; the target comes from the current-step function. An action prompt shows a key box before its text. Contact prompts read `E · Talk` / `E · Говорити`; the name is already on the label beside it. Countdown prompts such as `Latch: 5s · E — cancel` keep their text without a key box.
- Civic displays are bilingual: game-language lines plus a Japanese status line ([[46 Facts, Dossier, Minimap & Terminals]]).
- Places are marked by labels and objects, never by rings on the asphalt. Label visibility follows the existing focus rules, with one addition: the safehouse label stays visible from mission acceptance until outbound transit is validated.
- Contact labels stay clickable and lead to the contact, as before.
- The hint cue sits on glass 150 CSS px below the top of the canvas, under the timeline; on a canvas narrower than 800 CSS px it sits at 100 px.

**Surfaces and rules.**

- The current-step lane shows one current step. Contact, research, and evidence status use compact indicators and the dossier rather than a competing objective list.
- The known-places map shows discovered places and cameras (`GDR-UI-003`), no hiding contexts, no routes, and never issues movement or displays a hidden safest route.
- George uses authored contextual prompts and verified information; there is no generic chat box. His orb may vary pulse, motion, and cyan intensity by authored state but never changes silhouette or becomes a human presentation.
- Every gated choice shows its met/not-met verdict with the exact reason before selection and the identical verdict after resolution (`GDR-RPG-007`, `GDR-RPG-009`).
- Dialogue, Character, dossier, social feed, terminal, debrief, failure, and completion surfaces share one visual language (`GDR-UI-007`) and pause simulation according to their owning contract. The dialogue window follows `GDR-DLG-005` ([[90 Dialogue]]). The Character screen shows the same continuous Paranoia slider with tier labels at 0, 40, 70, and 90 and no number. It is the `Profile` sheet (`B1-V2c`): the cover, Paranoia, and the latest three known facts with their sources on the left; `Abilities`, `Research`, and `Facts` tabs on the right. `Dossier` opens the operation dossier; `Close` or `Esc` returns to play.
- The complete Game Design Bible has exactly sixteen finalized-content chapters with equivalent English/Ukrainian chapter and section IDs, order, semantic block shapes, gameplay meaning, and shared approved numeric/state data.
- The Bible is available from the start menu and paused menu with an `F1` hint. Eligible `F1` opens it during gameplay, prevents browser help, and stops propagation before world input. Ineligible modal/editable contexts retain authority.
- Wide layout (`>=1200px`) uses a `264px` chapter rail, centered article no wider than `820px`/`76ch`, and `196px` on-page outline. Medium layout (`841–1199px`) uses a `224px` rail and inline section list. Narrow layout (`<=840px`) uses one column, a modal navigation drawer, an expandable on-page list, bounded table scrolling, and targets at least `44px`.
- The player-visible copy contains finalized end-state design only. It exposes no `OPEN-*`, decision/ticket identifiers, tracker/dependency state, provisional/recommended/unresolved language, historical alternatives, implementation ownership, repository paths, raw wiki links, or test/build/coverage/commit state.
- Search indexes localized chapter titles, summaries, section titles, body text, and keywords. Results preserve deterministic order and show chapter, section, and localized excerpt.
- Card widths and the place of Paranoia are fixed by `GDR-UI-008`. The main menu follows the May 2026 structure in the approved visual language (`B1-V2c`): `Continue` shows the saved clock and cover and is hidden when there is no save; `Restart from departure` shows the departure time and appears only when an attempt baseline exists. Cover-select presentation remains open under `OPEN-UI-002`. The dialogue window is fixed by `GDR-DLG-005`; the dossier layout remains open under `OPEN-UI-003`; the capture incident report is a secondary “What they saw” card after the capture scene (`GDR-FAIL-002`).
- Accessibility behavior remains an acceptance decision under `OPEN-ACC-001`; semantic localization ownership and equivalence remain acceptance decisions under `OPEN-LOC-001`. Civic displays and PA announcements carry a Japanese line under the game-language line (`GDR-UI-009`, `GDR-TIME-006`); wider signage copy and cultural review remain under `OPEN-NAR-014`. Recorded recommendations may be implemented provisionally through replaceable tokens and localized content.

## 7. Inputs from other systems

- [[91 Quests & Objectives]] supplies the mission state the current-step function reads, optional indicators, deadline, and completion/failure state.
- [[46 Facts, Dossier, Minimap & Terminals]] supplies known places, cameras, contexts, objective precision, dossier entries, civic display copy, and terminal surfaces.
- [[43 Failure, Surrender & Recovery]] and [[60 Paranoia]] supply the exact Paranoia value for the slider position, the visible tier, ability locks, causes, and failure state.
- [[40 George (AI Companion)]] supplies verified summaries, authored prompts, bounded answers, and canonical orb state.
- [[42 Surveillance, Security & Civilian Behavior]] supplies the current network state, source, last-known feedback, and known coverage.
- [[80 Day-Night Cycle]] supplies the current world minute, the four evening stages and their boundaries, curfew/deadline context, and shared pause ownership.
- Dialogue, Character, feed, terminal, debrief, failure, and completion systems supply their semantic overlay models.
- The curated typed Bible catalog supplies finalized English/Ukrainian chapters and semantic blocks. Non-rendered source/decision references supply auditability, and an independent coverage inventory accounts for every current Approved decision and required topic without entering the renderer or search index.

## 8. Effects on other systems

- Opening an owning reading/decision overlay pauses world time and autonomous simulation; closing it releases only that surface's pause ownership.
- HUD controls may request authored actions, but rendering or selecting a lane does not itself move the protagonist, reveal unknown facts, operate a device, or complete an objective.
- The known-places map and current-step lane make legitimately known route/objective precision visible without changing world state.
- The stage moment, PA strip, timeline, and countdown present boundary changes owned by [[80 Day-Night Cycle]]; they change no rule. An open stage moment adds only the `stage` pause owner.
- The world camera height is the viewport height minus the dock, so the dock never covers playable world.
- George prompts may explain verified state but never execute the player's choice.
- Correct focus restoration returns WASD/click control without consuming a movement input.
- Opening, navigating, searching, changing locale, and closing the Bible never mutate mission, clock, position, facts, outcome ledger, autosave, or Restart Attempt state. With an active run it affects only composable pause ownership and player input routing.
- While the Bible owns pause, the clock, schedules, cameras, surveillance accumulation, drone, autonomous actors, movement, interaction, pointer, keyboard, and controller world input remain frozen or blocked.

## 9. UI, world, audio, and George feedback

- The HUD uses the visual language of `GDR-UI-007` on dark glass: blue base, amber only for the current step, time, and action cost, red only for danger, and cyan only for George and city screens. World-first composition and no broad fantasy glow remain.
- The known-places map distinguishes knowledge from unknown space and draws only discovered places and cameras (`GDR-UI-003`), no hiding contexts, no routes.
- The Paranoia slider and named tier, ability states, current step, network risk, deadlines, blockers, and failure causes use their approved readable text and semantic state; exact color-independent companion treatment follows the recorded `OPEN-ACC-001` recommendation provisionally until accepted.
- Rising Paranoia narrows the screen through the tier vignette (`GDR-PAR-011`); the slider moves continuously and never shows a number.
- The private George orb remains near the protagonist while the lane carries the same orb identity, authored prompts, and verified summaries; neither may occlude required world interaction.
- Overlay, dialogue, terminal, objective, network, failure, and completion audio families come from [[49 Audio]] and remain secondary to readable state. The stage-moment chime and the tick through the last ten world minutes before 21:00, 22:00, 23:30, and 24:00 follow `GDR-TIME-006`; the 60/90/120 bpm heartbeat at Uneasy, Shaken, and Breaking follows `GDR-PAR-011`.
- Under reduced motion the countdown pulse, the pursuit pulse, and the orb float do not animate.
- The Bible uses the same graphic-surveillance-noir semantic tokens but favors quiet long-form readability: warm practical gold for selected reading context, restrained cyan for supporting actions, and crimson only inside genuine danger/failure examples. Its dialog name, close action, chapter/section current state, result count, tables, headings, and drawer are exposed semantically; no meaning depends on color or sound.
- The reference produces no critical audio-only meaning. A restrained open/close/navigation confirmation may use UI cues, while George and world feedback remain exactly as they were before the overlay opened.
- Exact accessibility treatments and the dossier layout remain non-final under their `OPEN-*` items. Their recorded recommendations may be implemented as reversible trials and must not be improvised or promoted to canonical values.

## 10. Failure, recovery, and Restart Attempt behavior

- Failure (midnight, capture, breakdown) replaces normal action focus with a short authored scene in which George names the exact cause, while time and autonomous simulation remain paused (`GDR-MIS-012`). Its restart button reads `Restart from departure · HH:MM` / `Заново з виходу · HH:MM`, where HH:MM is the saved departure time (`GDR-SAFE-002`). Under `GDR-FAIL-001`, breakdown stages its surrender as a simple factual explanation. Capture's evidence-limited incident report/map keeps its content—real surveillance-ledger evidence with disconnected unseen gaps—and it opens as a secondary “What they saw” card after the capture scene (`GDR-FAIL-002`).
- Medicine returned but validation missed is a separate bittersweet ending, not a failure (`GDR-MIS-012`).
- Restart Attempt restores HUD, known-places map state, current step, resources, George context, and overlays from `OperationAttemptBaseline`; no stale post-departure badge, route, alert, or dialogue remains. The timeline sets its last seen minute to the restored minute, so no stage moment replays.
- Incompatible saves show the exact New Game requirement and never render a partial HUD from default-filled state.
- A successful run plays Lira's debrief scene, then validation at the safehouse, then the demo end card: the board confirms the route, one George line, a one-line summary, and the buttons `End demo` and `Stay in the quarter` (`GDR-MIS-012`). It does not display a fake next level.
- Closing any nonterminal overlay returns focus cleanly without a movement click or simulation-time leak.
- Closing the Bible during a run resumes only when no other pause owner remains. Closing above the paused menu returns to the still-paused menu; closing from the start menu returns to the same no-run menu.
- A missing invocation target falls back to the correct start-menu, paused-menu, or gameplay-shell focus target. Close-button/Escape races and teardown are idempotent.
- Bible reading position is current-session UI memory only. Autosave, hydration, New Game, and Restart Attempt neither serialize it nor retain a stale `bible` owner; stale stored chapter/section IDs fall back to the first valid target without affecting game state.

## 11. Content-authoring requirements

- Author one semantic model for each lane and each overlay; English and Ukrainian render identical state, requirements, and transitions.
- Give every quest beat, fact, prompt, blocker, resource change, network transition, failure, and completion action stable semantic content rather than presentation-derived logic.
- Give every gate one shared verdict/reason presentation and every nonfatal failed choice one declared, visible fail-forward effect.
- Give capture a typed report/map presentation that cannot infer unseen route segments or unknown content; it opens as a secondary card after the capture scene (`GDR-FAIL-002`). Keep other failure scenes cause-specific.
- Produce target-viewport wireframes for the dossier under `OPEN-UI-003`; provisional wireframes may drive a reversible implementation pass, but approval is required before final surface acceptance.
- Implement text scaling, reduced motion/flash, volume controls, color-independent risk cues, keyboard parity, and subtitle requirements from the approved or provisionally recorded `OPEN-ACC-001` baseline; resolve it before final accessibility acceptance.
- Cover-select presentation may use the provisionally recorded `OPEN-UI-002` ownership split and must join the same accepted visual system before closeout.
- All HUD text is English and Ukrainian from the tables below and from `docs/specs/block-1/V2-hud.md`; the HUD adds no other copy. Wherever the courier appears, copy uses `{courier}`: `Ban` in English and `Бан` in Ukrainian, genitive `{courierGen}` `Бана` (`GDR-SET-010`). The name is set in one place.
- Author the Bible as typed semantic data, not raw Markdown or component-specific JSX: paragraphs, bullets, steps, callouts, tables with captions/headers, and state flows. Every section carries stable topic IDs plus non-rendered source/decision references.
- Cover all sixteen chapters defined in [[Game Design]]. Every chapter must explain purpose, player flow, rules and examples, cross-system inputs/effects, world/HUD/dialogue/audio/George feedback, failure/recovery/persistence/Restart Attempt, and related chapters.
- Maintain an independent required-topic and Approved-decision inventory. Every player-facing Approved rule maps to a rendered section; delivery/repository governance may be classified non-player-facing only with a bounded reason. Every source reference must resolve.
- Correct Bible statements made false by this decision pass, and add the short per-chapter design-lineage note of `GDR-GOV-009` phrased to clear the forbidden-text scan; add no chapter epigraphs, quotations, decorative memos, graffiti, Observation vignettes, or George/task-lane merge.
- Record bilingual semantic review for every chapter, including examples, tables, state flows, keywords, numbers, cause/effect direction, and one back-translation spot-check. Structural parity alone is insufficient.

Timeline and Paranoia copy:

| Item | EN | UK |
|---|---|---|
| Segment labels | Evening, Deliveries, Curfew, Last train | Вечір, Доставки, Комендантська, Потяг |
| Countdown before 21:00 | Deliveries in | Доставки через |
| Countdown before 22:00 | Curfew in | Комендантська через |
| Countdown before 23:30 | Last train in | Потяг через |
| Countdown before 24:00 | Route closes in | Звірка через |
| Countdown value | {N} min | {N} хв |
| Surveillance: clear, not directly observed | Unobserved | Не помічено |
| Surveillance: clear, directly observed | Watched | Під наглядом |
| Surveillance: suspicious | Suspicious | Підозра |
| Surveillance: pursuit | Pursuit | Погоня |
| Paranoia header | Paranoia | Параноя |
| Hint at Calm | Uneasy at 40 | Тривога з 40 |
| Hint at Uneasy | Shaken at 70 | Похитнутий стан з 70 |
| Hint at Shaken | Breaking at 90 | На межі з 90 |
| Hint at Breaking | Breakdown at 100 | Зрив на 100 |

Stage-moment banners (`GDR-TIME-006`):

| Boundary | Name EN / UK | Japanese line |
|---|---|---|
| 21:00 | Delivery window / Вікно доставок | 配送受付を開始しました |
| 22:00 | Curfew / Комендантська година | 夜間外出制限のお知らせ |
| 23:30 | Last train / Останній потяг | 終電が発車します |

The continue hint reads `Any key — continue` / `Будь-яка клавіша — далі`.

Stage-moment chips:

| Boundary | EN | UK | Colour | Condition |
|---|---|---|---|---|
| 21:00 | Gate accepts deliveries until 22:00 | Пост приймає доставки до 22:00 | Blue | Always |
| 21:00 | Needs {courier}'s protocol | Потрібен протокол {courierGen} | Plain | Courier not consulted |
| 21:00 | {courier} leaves at 21:30 | {courier} піде о 21:30 | Plain | Courier not consulted |
| 22:00 | Café closes | Кафе зачиняється | Plain | Always |
| 22:00 | Public gate closed | Публічний пост зачинено | Plain | Always |
| 22:00 | Service door opens | Службові двері відкрито | Blue | Naila consulted |
| 22:00 | Service door opens · needs Naila | Службові двері відкрито · потрібна Найла | Plain | Naila not consulted |
| 22:00 | Needle drone on patrol | Дрон Needle патрулює | Red | Always |
| 22:00 | Outside now: +5 Paranoia | Ви надворі: +5 до параної | Blue | Protagonist not in the safehouse |
| 23:30 | Stop queue gone | Черги на зупинці немає | Plain | Always |
| 23:30 | Nowhere to blend | Ніде розчинитися | Plain | Always |
| 23:30 | Route closes at 24:00 | Маршрут закриється о 24:00 | Red | Always |

Street PA announcements, in the game language plus Japanese (`GDR-TIME-006`):

| Time | EN | UK | JA |
|---|---|---|---|
| 20:30 | Public delivery processing opens at 21:00. | Публічний прийом доставок відкриється о 21:00. | 公共配送の受付は21時からです。 |
| 20:50 | Public delivery processing opens in 10 minutes. | Публічний прийом доставок відкриється за 10 хвилин. | 配送受付の開始まであと10分です。 |
| 21:00 | Public delivery processing is open until 22:00. | Публічний прийом доставок відкрито до 22:00. | 公共配送の受付を開始しました。受付は22時までです。 |
| 21:30 | Public delivery processing closes in 30 minutes. | Публічний прийом доставок закриється за 30 хвилин. | 配送受付の終了まであと30分です。 |
| 21:50 | Curfew begins in 10 minutes. Please complete your journey. Thank you for being verifiable. | Комендантська година почнеться за 10 хвилин. Будь ласка, завершіть поїздку. Дякуємо, що ви доступні для перевірки. | 夜間外出制限まであと10分です。移動を完了してください。 |
| 22:00 | Curfew is now in effect. | Комендантська година діє. | 夜間外出制限が始まりました。 |
| 23:00 | The final service departs in 30 minutes. | Останній потяг відправляється за 30 хвилин. | 終電の発車まであと30分です。 |
| 23:20 | The final service departs in 10 minutes. | Останній потяг відправляється за 10 хвилин. | 終電の発車まであと10分です。 |
| 23:30 | The final service is departing. Route reconciliation at midnight. | Останній потяг відправляється. Звірка маршрутів опівночі. | 終電が発車します。ルート照合は午前0時です。 |
| 23:50 | Route reconciliation in 10 minutes. | Звірка маршрутів за 10 хвилин. | ルート照合まであと10分です。 |

Current-step rows (`GDR-UI-010`). Rows are read top to bottom and the first match wins. If both contacts are consulted, the courier row applies before 22:00 and the Naila row from 22:00.

| Step | Condition | Title EN | Title UK | Hint EN | Hint UK | Targets |
|---|---|---|---|---|---|---|
| 1 | Mission not accepted | Meet Lira at the crossing | Зустріньте Ліру біля переходу | She waits by the lamp at the crossing. Walk close and press E. | Вона чекає біля ліхтаря на переході. Підійдіть і натисніть E. | Lira |
| 2 | Accepted, neither courier nor Naila consulted, before 21:30 | Find a way in: {courier} or Naila | Знайдіть шлях: {courier} або Найла | {courier} knows the deliveries. Naila knows the cameras. | {courier} знає доставки. Найла знає камери. | Courier, Naila |
| 2 | Same, 21:30–22:00 | Talk to Naila before she leaves at 22:00 | Поговоріть із Найлою до 22:00 | She knows their cameras. Without her there is no way in tonight. | Вона знає їхні камери. Без неї сьогодні шляху всередину немає. | Naila |
| 2 | Same, from 22:00 | No way in tonight | Сьогодні шляху всередину немає | Neither contact is left. The route closes at midnight. | Жодного контакту не лишилося. Маршрут закриється опівночі. | — |
| 3 | A contact consulted, no departure yet | Depart from the safehouse | Вирушайте зі сховку | Rest or research first, or leave now. Departure is your restart point. | Спершу відпочиньте чи дослідіть — або йдіть одразу. Вихід — ваша точка перезапуску. | Safehouse |
| 3 | Departed, no case, courier consulted, before 22:00 | Pass the gate check before 22:00 | Пройдіть перевірку на посту до 22:00 | Use {courier}'s delivery protocol at the gate. | Скористайтеся протоколом доставки {courierGen} на посту. | Gate |
| 3 | Same, Naila consulted, from 22:00 | Get in through the service side | Пройдіть зі службового боку | Naila's camera map shows the gap behind the screen. | Схема камер Найли показує щілину за екраном. | HIDZU |
| 3 | Same, only Naila consulted, before 22:00 | Wait for curfew, then use the service side | Дочекайтеся комендантської, потім — службовий бік | The service door opens at 22:00. | Службові двері відкриються о 22:00. | — |
| 3 | Same, only the courier consulted, from 22:00 | The gate is closed. No way in tonight | Пост зачинено. Сьогодні шляху немає | Public processing ended at 22:00. | Публічна перевірка скінчилася о 22:00. | — |
| 4 | Case carried, medicine not delivered | Bring the case to Lira | Віднесіть кейс Лірі | Stay out of sight on the way back. | Тримайтеся поза увагою дорогою назад. | Lira |
| 5 | Medicine delivered, route not validated | Validate the route before midnight | Підтвердьте маршрут до півночі | At the safehouse terminal. | На терміналі в сховку. | Safehouse |

## 12. Edge cases and prohibited shortcuts

- No oversized three-lane HUD, duplicate objective panels, permanent world labels, generic log wall, or dashboard that obscures the world.
- No minimap path execution, hidden full-map knowledge, undiscovered camera reveal, threat-aware route, or automatic protagonist movement.
- No unrestricted George input, invented answer, human face/bust/body, alternate-logo substitution, or UI action that mutates world state without the player's explicit authored action.
- No hidden-information silence, merged George/current-task lane, pre-choice gate without its verdict and reason, numeric condition readout, or generic failure screen shared across all causes.
- No printed Paranoia value on any HUD, Character, or world surface; Paranoia deltas appear only on cost chips and in George's lines (`GDR-UI-008`, `GDR-PAR-011`). Paranoia never shows false information.
- No amber outside the current step, time, and action cost; no cyan outside George and city screens; no viewfinder corners, turquoise, amber theme, or colour literal outside the token set (`GDR-UI-007`).
- No rings on the asphalt as place markers; no world label that changes on-screen size with zoom or renders below device pixel ratio (`GDR-UI-009`).
- No world visible beneath the dock (`GDR-UI-008`).
- No stage moment replayed on New Game, Continue, or Restart Attempt; no boundary lost inside a time jump; no more than one PA announcement and one George stage line per time jump (`GDR-TIME-006`).
- No reading/decision overlay may allow the clock, patrol, cameras, drone, movement, or deadline to leak forward while it owns pause.
- No stale focus requiring a sacrificial click and no overlay click issuing movement beneath it.
- No debug bridge, fixture-only state, or generated screenshot may substitute for target-viewport human acceptance.
- No direct rendering of canonical Markdown, runtime regex filtering, governance metadata in DOM/search/text bridge, or invented value for an unresolved constant.
- No Bible action may dispatch a gameplay/domain effect, create a run, reveal an unknown fact, complete an objective, write an outcome, trigger autosave, or change Restart Attempt.
- No `F1` theft from editable inputs or higher-priority modals; no double pause acquisition, leaked owner on teardown, premature release of `menu`, or input propagation to Phaser.
- No permanently visible three-column layout below `1200px`, page-level horizontal overflow, clipped Ukrainian heading, unbounded table, inaccessible drawer, broken focus trap, or unreachable close action.

## 13. Removed behavior

- `GDR-REM-011`: the oversized three-lane HUD, broad glow, permanent labels, and fantasy-Neo presentation.
- Generic assistant chat input, objectives-card-only George, and absent near-character presence.
- Full route planning, hidden safest-route display, and automatic movement from the minimap.
- Broad available-quest lists replacing the single current Level 0 beat.
- `GDR-REM-012`: a short F1 tutorial/help page as a substitute for contextual onboarding. The full finalized reference under `GDR-UI-004` is current and separate.
- `GDR-UI-005`, superseded by `GDR-UI-008`, which keeps its continuous Paranoia slider and named tier in the protagonist card.
- The top-right Paranoia panel tried on 2026-10-19 and rejected live by the requester the same day.
- The Interact button in the dock, replaced by E and clicking.
- The safehouse as a ring on the pavement by the crossing, replaced by the corner building's street door (`GDR-SAFE-003`).
- The corner clock, replaced by the evening timeline and countdown (`GDR-TIME-006`).
- Rings on the asphalt as place markers, replaced by labels and objects (`GDR-UI-009`).
- The amber HUD theme, turquoise, and viewfinder corners, replaced by the blue visual language of `GDR-UI-007`.
- The `Continue Exploring` / `End Demo` completion pair, replaced by `End demo` / `Stay in the quarter` on the demo end card (`GDR-MIS-012`).
- The player-facing `Restart Attempt` label on failure, replaced by `Restart from departure · HH:MM` (`GDR-SAFE-002`, which supersedes the wording of `GDR-SAFE-001`).

## 14. Post-MVP extensions

- No additional persistent HUD lane, deep inventory/equipment panel, reputation meter, combat UI, or social-simulation dashboard is approved for Level 0.
- Postponed inventory, reputation, social, confrontation, and campaign systems may add future reading surfaces only through new decisions that preserve the world-first four-lane contract for this slice.

## 15. Human-play acceptance examples

- `AC-L0-001`: enter Level 0 and understand movement, Lira, the time left, the Paranoia tier, held abilities, George, and the current step without opening a help screen.
- New Game at 1920×1080: 18:30, the Evening segment in amber, `Deliveries in 150 min`; an empty Paranoia slider, Calm, `Uneasy at 40`, and no number; step 1 / 5 `Meet Lira at the crossing` with Lira amber on the map.
- Jump to 21:49: nothing pops up; at 21:50 the blue PA strip shows the T−10 announcement with its Japanese line, and `Curfew in 10 min` pulses. At 22:00 the Curfew moment plays; a key pressed before 2.5 s does nothing; after the hint, Esc closes the moment without opening the menu; then the 22:00 PA announcement shows.
- From 21:40 in the safehouse, wait 30 minutes: after the confirmation closes, the Curfew moment plays without the `+5` chip, and only the 22:00 announcement shows.
- At 23:45 the countdown reads `Route closes in 15 min` in red and no moment plays. At 22:05, Esc → menu → Continue: the moment does not replay and the game is not left paused.
- Accept the mission, then wait to 21:30: the step changes to `Talk to Naila before she leaves at 22:00` and George's line names the courier leaving. Start a pursuit: George's status turns red and the orb pulses.
- At 1920×1080 and DPR 2, zoom from minimum to maximum: labels keep the same on-screen size within 1 CSS pixel and stay crisp. Near Naila, see the `Naila` label, the `E · Talk` prompt with its key box, and the three-line TRANSIT display; clicking the label walks to her. After accepting the mission, the step targets are amber with chevrons, the safehouse label is visible, and no ring is drawn. Repeat at DPR 1 and in Ukrainian.
- Trigger `Suspicious`, `Pursuit`, resource changes, a blocked action, and a deadline warning; each must remain attributable without overwhelming the world.
- Preview and resolve representative passed and failed gates; the verdict and its exact reason remain identical before/after, and each nonterminal failure exposes its real worse path.
- Compare capture, deadline, and breakdown failures; only capture reads surveillance evidence, and its map never joins unseen gaps.
- Open and close dialogue, Character, dossier, social feed, George, a terminal, failure, and debrief while active simulation is nearby; nothing advances and focus returns cleanly.
- `AC-L0-016`: complete return, Lira's debrief, terminal validation, and the demo end card with the actual facts/outcomes shown and only `End demo` / `Stay in the quarter` terminal choices.
- `AC-L0-017`: repeat an equivalent path in English and Ukrainian and confirm identical state, requirements, and layout viability; Cyrillic renders in Onest and IBM Plex Mono.
- `AC-L0-018`: at every target viewport, exercise opening, dialogue, HUD, observation, Pursuit, Character, dossier, failure, and the end card; confirm no overflow or corruption, the dock at 186 of 1080 pixels (scaled by the HUD unit) with compact mode below 0.8 scale (`GDR-UI-008`), no printed Paranoia value, and the world and actors readable. At 1920×1080 the world camera is 894 pixels tall. Compare side by side with `HUD-street-2150.html` and `HUD-moment-2200.html` at 1920×1080 in English and `HUD-street-2150-uk-1280.html` at 1280×720 in Ukrainian, which is the compact-mode contract.
- From the no-run start menu, open the Bible through both the visible button and `F1`; confirm no run/pause state is created and close restores the invoker.
- During active play, note time and position, open with `F1`, navigate/search in both languages, and confirm world time, movement, surveillance, actors, mission/outcomes, autosave, and Restart Attempt remain unchanged. Close and confirm exact state resumes.
- Open above the paused menu; confirm both `menu` and `bible` owners coexist, then close the Bible and prove the menu remains paused. Repeated `F1`, Escape/close races, unmount, run replacement, New Game, and shell teardown never leak or double-release ownership.
- Inspect at `1920×1080`, `1440×900`, `1280×720`, `1200`, `1199`, `841`, `840`, and `390×844`, including long Ukrainian headings, search results, a table, deep scroll, and the narrow drawer. Confirm keyboard/pointer/controller blocking, focus containment/restoration, semantic headings/tables, ≥44px narrow targets, and no horizontal page overflow.
- Search independent matches in chapter title, summary, section title, body, and keywords in English and Ukrainian. Select results and on-page targets and confirm the correct focused section/current state/excerpt with no governance or unresolved content visible.

## 16. Owning Linear ticket

`T1` (`GET-201`) owns the player-facing Game Design Bible and corrects changed rules; `T7A` (`GET-216`) delivers the pivot's Bible content pass, continuous Paranoia slider/ability lane data, and the lineage notes. `T9` (`GET-209`) owns the broader HUD, minimap/dossier, separate George/task lanes, overlays, focus, and localization infrastructure. `T9A` (`GET-213`) owns gate verdicts, George explanations, departure/failure legibility, and Restart Attempt presentation. `T6` (`GET-206`) owns protagonist/George visual assets; `T8A` (`GET-212`) owns network evidence; `T10` (`GET-210`) owns authored mission content, audio, localization completion, and end-to-end acceptance. Historic numeric HUD scope remains with `T7` (`GET-207`) as delivered evidence.

Block 1 ownership (delivery checkpoint: `docs/specs/block-1/README.md`, 2026-10-23): `B1-V1` (GET-218) tokens and fonts (`GDR-UI-007`); `B1-V2a` (GET-219) the top of the HUD—timeline, countdown, surveillance state, vignette, stage moments, and PA strip (`GDR-UI-008`, `GDR-TIME-006`, `GDR-PAR-011`); `B1-V2b` (GET-220) the dock with Paranoia in the protagonist card, the current step, and the safehouse screen (`GDR-UI-008`, `GDR-UI-010`, `GDR-SAFE-003`); `B1-V2c` (GET-221) the main menu and Character screen; `B1-V3` (GET-222) world labels, civic displays, and the HiDPI canvas (`GDR-UI-009`); `B1-V4` (GET-225) the dialogue window (`GDR-DLG-005`); `B1-V5` (GET-229) the ending screens and `B1-E1` (GET-230) the ending logic (`GDR-MIS-012`, `GDR-SAFE-002`); `B1-A1` (deferred last, no registered key) the chime, tick, and heartbeat.
