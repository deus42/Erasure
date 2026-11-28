# Untagged slice — the first case on the HIDZU block

Status: approved by Deus 2026-11-22 («Так, слайс Untagged»). Starts after the [Clean slate](clean-slate.md).

Team (AGENTS.md §2):
- **Claude (Opus)** leads and coordinates, and owns EN/UK story voice, fine UI and commits.
- **Antigravity (Gemini 4 Neon)** is creative and technical director: read-only checkpoints against the references and the fun bar.
- **Codex (`gpt-6.2-astra`, xhigh)** executes the briefs.

Antigravity checkpoints are called with `/Users/deus/.local/bin/agy --mode accept-edits --settings .agents/agy-headless-readonly.json -p "Read output/handoff/<file>.md and execute your part."` from the repo root, or left as a handoff for Deus to open. Headless runs cannot ask for permission (Deus allowed a rule file, 2026-11-22: «Так, дозволь»).
- Checkpoints use `.agents/agy-headless-readonly.json`.
- The headless agent must run one simple command per call: pipes, `&&`, `;`, redirects and `cd` are always auto-denied.
- Antigravity stays read-only. It writes code only when Deus assigns it a prototype (AGENTS §1/§2).

Inputs:
- the concept `docs/concept/untagged.md`;
- the name check `output/research/2026-11-22-untagged-name.md`;
- Neon's code review and Neon's slice brief, both pasted by Deus on 2026-11-22. The brief's content is folded in below.

## Goal

The player feels the new game in 15 minutes:
- a person with an erased record breaks one pillar of the regime;
- there is no dead waiting;
- both routes are fair to a human;
- the borrowed name and the warehouse's exposure land emotionally;
- the picture has the atmosphere of the August references.

## Look and feel

The current scene is a distant, cold, smooth blue-grey KitBash3D diorama, squeezed by a 186 px black dock (`output/look/reference-vs-now.jpg`). Untagged needs the August look: an intimate, lived-in, worn, wet night street in Tokyo, where warm everyday life (café, door lamp, wet paving, trees, stop) cuts against HIDZU's cold concrete.

| Reference | Used for |
| --- | --- |
| `art/references/get204/production-district-close-nopeople-matte-v2.png`, `production-district-close-v1.png` | The world and its materials: wet paving, the warm corner café, vending, greenery, glass stop, the HIDZU LOGISTICS yard with gate and truck |
| `art/references/get204/street-play-target.png`, `production-street-clean-v1.png` | Closeness, human scale, mood |
| `art/references/get205/kitbash-reference2-blend-concept-v1.png` | People against the system: the warm corner against the HIDZU wall, red gate light, drone |
| `art/references/get204/canvas-quality-target.png` | Water and light at night |
| `art/painterly/level0/master-style-board.png` | Readable stealth cones, texture |
| `art/actors/get206/references/grounded-cast-board-v1.png`, `grounded-portrait-board-v1.png` | People: ordinary, tired adults |
| `output/hud-redesign-2026-10-31/street-1920.jpg`, `mockup.html` | Light HUD: the city fills about 90% of the screen, compact capsules in the corners |
| `art/references/b1-v10/h3-developed-v5/H3B-observation.png` | Observation lens only: thin callouts instead of grey boxes |

The cold glossy H3 (`H3-balanced.png`) is no longer the mood reference.

**Unfrozen for this slice:**
- 2D plates, paint-over and hybrid art;
- the HUD;
- camera zoom;
- scene geometry, if the plate changes;
- the timetable, stealth rules and story text.

**Still not allowed:**
- new 3D city renders in Blender;
- new 3D characters or animation;
- street-life simulation;
- new locations;
- tests.

## Checklist

1. [x] **Visual base, decided by Deus from one live frame before any gameplay work.** Path A accepted by Deus 2026-11-23 («Прийняти») from `https://untagged.exmachina/review/2026-11-22-path-a/`. Antigravity first reviews the live Path A or Path B frame against the August references; then Deus decides.
   - **Decided 2026-11-22: Path A** («Шлях А»). Build it with Antigravity's conditions (progress log): the camera follows the hero across the whole plate; the yard props go on the apron; actors about 1.15× with a shadow and outline; a 2× plate; zoom no higher than 1.25×. The step is ticked when Path A plays from New Game.
   - **Path A (recommended).** Move the slice onto the clean August plate `production-district-close-nopeople-matte-v2.png`. Cut 4–6 alpha occlusion layers (café roof, front-right corner, stop, HIDZU fence and booth), and mark about 10 walkable polygons and anchors in plain JSON.
     - Provenance: the brief says source cleanliness can be settled after the game is confirmed. The lead records the plate's origin before Deus chooses.
   - **Path B (fallback).** Keep the current geometry with:
     - the 2x plates (done);
     - base zoom of about 1.2–1.3×;
     - one 2D paint-over and relight pass on `world.png`: warm shopfronts, signs, puddles.
2. [x] **Light HUD** after the mockup. Accepted by Deus 2026-11-23 («Прийняти») from `https://untagged.exmachina/review/2026-11-23-hud/`. Thin callouts and links move to step 6; the evening timetable moves to the dossier in step 3. Antigravity checkpoint: HUD/world balance and thin callouts against `output/hud-redesign-2026-10-31/street-1920.jpg` and `H3B-observation.png`.
   - No dock wall.
   - Layout: time and stage top-left; goal top-centre; observation status top-right; portrait and Paranoia bottom-left; compact buttons bottom-centre; minimap bottom-right.
   - Place labels show only on hover, up close, or in Observation, as thin callouts.
3. [x] **Pacing from 20:30.** Accepted by Deus 2026-11-23 («Прийняти») from `https://untagged.exmachina/review/2026-11-23-evening/`; the service gap opens at 21:00 with the terminal. Lira (15 min) plus one contact (15 min) lead straight into the 21:00 window. The timetable matches the code: the patrol, and the stop queue.
4. [ ] **Automation against living eyes** — mechanics accepted by Deus 2026-11-28 («Прийняти», with step 5); the registry tags land with step 6 (brief 3). (what 未登録 / UNTAGGED means).
   - In Observation and under cameras, people show a registry tag («Бан · на зміні», «Ліра · статус анульовано»), and the hero shows 未登録 / UNTAGGED.
   - Cameras see a silhouette without a tag. They raise suspicion more slowly in the open, but react at once to tampering with a tagged object such as the locker or the box.
   - Guards react hard to an empty tag up close. The public post can be passed openly only under a borrowed name.
5. [x] **Borrowed name and the trace in the log.** Accepted by Deus 2026-11-28 («Прийняти») from `https://untagged.exmachina/review/2026-11-28-ban/`.
   - Passing as Ban shows `У ЖУРНАЛІ: БАН` in the HUD.
   - If a camera records the box leaving under his entry, the player sees `Слід прив'язано до Бана` and chooses in the yard:
     - run and let Ban take the blame, or
     - risk the camera terminal to wipe the log and save him.
   - The ending shows the result.
6. [ ] **The observation lens shows how the regime is wired:** thin links camera ↔ terminal ↔ gate ↔ warehouse.
7. [ ] **Reconciliation screen in the safehouse.**
   - Lira's paper receipt (`Партія 041 · Інсулін`) next to the warehouse's digital extract (`Партія 041 · Знищено`).
   - A «Зафіксувати розбіжність і викрити» button.
   - One hint at the hero's erased record: `Запис видалено 14 місяців тому · підстава прихована`.
8. [x] **Fair stealth and Paranoia.** Accepted by Deus 2026-11-23 («Прийняти») with step 3; open tuning (68 after a chase plus interception) goes to the gate playtest.
   - The service route gives one shared blind window of 9 s per patrol cycle, so the whole crossing fits at every Paranoia state. The Calm latch takes 3.5 s (Antigravity's design, accepted 2026-11-22; window set by the lead 2026-11-23 from Codex's measurements).
   - The camera terminal is a real key for both routes.
   - Paranoia has three states that bite in ordinary play: Спокій / Напруга / На межі.
     - On Напруга the calm lie to a guard is blocked.
     - On На межі the latch is harder, and the next breakdown ends the attempt.
9. [ ] **Start straight into the evening.** No cover screen with locked cards.
10. [ ] **Juice.**
    - 2D sprites for the cameras, terminal and drone.
    - A light outline on the hero.
    - Slanted rain.
    - Lamp flicker, and the red gate light.
    - One free-licence sound pack: rain and street, wet steps, drone hum, locker latch, alarm, stage chime.
    - Lira moves off the roadway onto the pavement.
11. [ ] **New story text** in EN and UK, per the concept: George's intro, Lira's request, the return line, the reconciliation, the five endings, Ban's fate.
12. [ ] **Review gate.** Before the gate, Antigravity audits the playable slice for pacing, fairness and August-look consistency. Then Deus plays for 15 minutes on `untagged.exmachina`. Acceptance:
    - both routes are fair with no debugger;
    - no dead waiting;
    - the borrowed name and the exposure land;
    - the picture has the August atmosphere.
13. [ ] **Close.** Lint, build and play-check green; commits; tag `demo-0.2`; Vault note.

## Later levels (north star, not this slice)

- A debt economy for borrowed names.
- The regime's answer to each broken pillar.
- The hero's erased dossier, opened step by step.
- Everyday camouflage, such as a clear umbrella in the rain against cameras.

## Still parked

These do not return until Deus reorders them:
- W3 café staging;
- Y2 street life;
- C1/C2 people;
- the full A1 sound;
- further H3 tuning.

A legal check of the title and of the art sources comes before any public release.

## Decisions

| Date | Decision | Deus's words |
| --- | --- | --- |
| 2026-11-22 | Working title Untagged (未登録); the hero has no record and breaks the regime instead of fleeing | «так, бери Untagged і переписуй задум» |
| 2026-11-22 | After the cleanup, the next milestone is the Untagged slice on this scene | «Так, слайс Untagged» |
| 2026-11-22 | The hero was in the registry once and someone erased the record. Who did it and why runs through the whole game | «Круче якщо стерли» |
| 2026-11-22 | The slice follows Neon's brief: the August look, the light HUD, a choice between Path A and Path B from one live frame, the six mechanics, and the corners to cut | Brief pasted by Deus |
| 2026-11-22 | Visual base is Path A: the August plate `close-nopeople-matte-v2.png`, with a camera that follows the hero across the whole plate | «Шлях А» |
| 2026-11-22 | Antigravity is not a fallback executor. When Codex is capped, execution waits unless Deus assigns Antigravity a prototype himself. The self-added quota-fallback rule was removed from `AGENTS.md` | «Антігравіті прописан як гейм-дизайнер а не виконавець»; «Так, прибери» |
| 2026-11-23 | The August base (Path A) is accepted from the live build | «Прийняти» |
| 2026-11-23 | Codex is out of subscription usage. Claude executes for now | «кодекс ліміти підписки закінчились пробуй сам поки» |
| 2026-11-23 | The light HUD is accepted from the live build | «Прийняти» |
| 2026-11-23 | Codex executes again; Claude coordinates and writes briefs | «продовжуй і віддавай кодексу в роботу» |
| 2026-11-23 | The evening from 20:30 and fair stealth with three-state Paranoia are accepted from the live build | «Прийняти» |
| 2026-11-28 | The borrowed name, the trace in the log, the wipe, machines versus living eyes and Ban's fate are accepted from the live build | «Прийняти» |
| 2026-11-23 | Lead call: the service gap opens at 21:00 with the terminal (not 21:30), and the stealth blind window is 9 s so it covers the whole crossing at every Paranoia state | Lead decision after Codex's blocked receipt |

## Progress log

### 2026-11-22

Started after Clean slate closed.

Finding for step 1: the August plate `production-district-close-nopeople-matte-v2.png` is not a loose concept.
- Commit `897f2889` (2026-08-05) added it with the GET-204 full-district Blender rebuild script.
- It was the GET-204 game's runtime plate, `public/environment/level0/get204-city-v2/close-nopeople-matte-v2.png`, and is now in `art/archive/public-environment-2026-11-22/level0/get204-city-v2/`.
- The walk geometry and anchors that served it live in git history before `e6f283b2`.
- So Path A has a known source (KitBash3D rebuild plus matte treatment) and earlier runtime geometry to start from. Whether the matte step used 2D or AI treatment is still to record before release.

Step 1 frames (Codex T12):
- `output/review/2026-11-22-look/` holds before, A and B at 1920×1080 and 1280×720 DPR 2, published at `https://untagged.exmachina/review/2026-11-22-look/`.
- They sit behind the dev flags `?look=a` and `?look=b`. The default game is unchanged: lint, build and play-check pass.
- Antigravity's checkpoint is done (receipt in `output/handoff/2026-11-22-claude-to-antigravity-visual-base.md`). It recommends Path A on `close-nopeople-matte-v2.png` with the camera following the hero across the whole plate, not the wider overview plate. Conditions:
  - the HIDZU yard is shallow, so the locker, cargo and camera terminal sit on the apron by the booth and fence;
  - actors about 1.15× larger, with a contact shadow and a light outline;
  - a 2× upscale of the plate, and camera zoom no higher than 1.25×.
- The `?look=a` frame hides the HIDZU sign and yard under the top bar. The lead added the uncropped plate to the look page and republished it.
- Provenance: the PNG's embedded metadata names `gpt-image 2.0` for the matte pass.
- Deus chose Path A. Codex builds it (`output/handoff/2026-11-22-claude-to-codex-path-a.md`, started 20:25). Until its receipt, Codex owns:
  - the scene and episode geometry;
  - the minimap data;
  - `public/environment/august/`;
  - `playcheck.mjs`.

  The lead then checks the live game and publishes before/after frames.
- Routing mistake, 20:19–20:24. The lead first gave Path A to Antigravity, citing a §2 "quota fallback" line that Antigravity added to `AGENTS.md` today without Deus's approval. Deus caught it. The run was stopped before it changed any file, and that brief is closed.
- Codex answered a test prompt at 20:24, so its limit had already reset. The reset time it reported earlier (2026-11-26 08:23) was wrong.
- Codex hit its usage limit during T12 (it reported a reset of 2026-11-26 08:23; in fact it was back by 20:24 the same day).
- **Path A built by Codex, 20:41.** The lead re-ran lint, build and `yarn playcheck --route service`: all green.
  - Registration: origin (600, 600) px, unit vectors (+32, +18) and (+32, −17), hero 85 px tall.
  - The anchors are in the receipt (`output/handoff/2026-11-22-claude-to-codex-path-a.md`).
  - Service window about 4.0 s with the 6 s extraction.
  - The 2× plate is a `sips` resample.
  - Codex is now capturing matched before/after frames for the review page (`output/handoff/2026-11-22-claude-to-codex-path-a-review.md`).
- **Antigravity's design for steps 3–8 is accepted as the basis:** `output/handoff/2026-11-22-antigravity-to-claude-slice-mechanics-design.md`. It covers:
  - the schedule from 20:30, with the terminal live from 21:00 and the service gap at 21:30;
  - Paranoia in 3 states, and the borrowed-name states;
  - the Observation links and the two-card reconciliation screen.

  Lead calls: a 20× clock, an optional safehouse departure, and a blind window of at least 5 s. The order after Path A acceptance is in that receipt.
- **Path A review, 21:04.**
  - Codex captured four matched states (start, Lira, post, yard) in H3 and August at 1920 and 1280 DPR 2.
  - The captures found a public-post bug: a mouse click after the delivery talk restored the gate dialogue from a stale scene revision. Codex fixed it, and the play-check now walks that waypoint by mouse only. The lead re-verified it at 1280 DPR 2 in UK.
  - Published: the build at `https://untagged.exmachina/`, the page at `/review/2026-11-22-path-a/`.
  - Waiting for Deus: accept, fix or drop the August base.
  - Nothing is committed yet.

### 2026-11-23

- Deus accepted the August base («Прийняти»). Step 1 is ticked.
- The H3 plates (`public/environment/hidzu-wet/`, 29 MB, 19 files) have no references left. They leave the tree, and git history keeps them.
- Codex's subscription is used up. Claude executes until Deus says otherwise. Next is step 2, the light HUD, with Antigravity's read-only checkpoint first.
- Committed with Deus's permission («Так, коміть»): Path A in `825c9a04`; the agent skills, handoff hooks, review slugs and these notes in the next commit.
- **Step 2, light HUD, built by Claude**, after Antigravity's checkpoint (`output/handoff/2026-11-23-claude-to-antigravity-light-hud.md`).
  - The 186 px dock is gone. Corners: clock and next boundary top left, goal top centre (a hairline in Observation), observation pill top right, hero card with Paranoia bottom left, George toast above it (fades after 7 s), action pill bottom centre (O, G, J, Esc), minimap bottom right.
  - The camera fills the screen and holds the hero about 59% down. The street PA sits under the goal. The dialogue is a bottom sheet, and the bottom capsules hide while it is open. G and J are new keys.
  - Labels: places and people are named within 2.6 units and civic displays within 2.2 units, or in Observation. A distant step target shows as a chevron alone.
  - Checks: lint and build are green. `yarn playcheck` passes both routes at 1920 EN and public at 1280 DPR 2 UK, and its framing check now asserts that no top capsule covers the HIDZU sign.
  - Review page: `output/review/2026-11-23-hud/`.
- Deus accepted the light HUD («Прийняти»). Step 2 is ticked. Next is step 3, pacing from 20:30.
- Committed as `af6254bd` after Deus's «продовжуй». Codex executes again («продовжуй і віддавай кодексу в роботу»).
- **Codex brief 1 started** (steps 3 and 8): the evening from 20:30, the 20× clock, optional departure, three-state Paranoia, the latch and the terminal. Brief and receipt: `output/handoff/2026-11-23-claude-to-codex-evening-pacing.md`. Until its receipt, Codex owns the paths listed there.
  - Codex stopped on the design-flaw rule. On the Naila route it reached the service entrance at 21:04:45 and waited 75.4–75.7 real seconds for the 21:30 opening, and the one-time loop expired. The public route reached the gate at 13.1 s with no wait. A 26 s patrol trial gave a 14 s shared blind window; the crossing round trip is 5.07 s at the Calm latch.
  - Lead call: the service gap opens at 21:00, and the blind window target is 9.0 s ±0.5. Codex resumed the full brief.
  - **Brief 1 done** (Receipts 2 and 3). The service gap is open on arrival (0 s wait); the shared blind window is 9.00 s; the crossing takes 5.10 s at Calm and 7.11 s On the edge (1.89 s margin); the latch is 3.5/4.0/5.5 s; New Game to the public entry takes 18.2 s and to the service entry 48.9 s with play-check input. Episode version `hidzu-evening-2026-11-23-v2`.
  - Lead review fixes:
    - the Paranoia vignette was blank at Tense and On the edge, so its selectors now use the new state names; the legacy style map is gone;
    - the dossier timetable sits beside the map, so it shows without scrolling at 1920;
    - the profile's zone line no longer breaks inside «100 Зрив»;
    - Codex had made every guard sighting count as exposure (+6/s), including walking openly and the public check. Exposure again counts only breaches the network reports (restricted yard without authorization, with the medkits, or at the latch), at the new +6/s.
  - Known: one sloppy chase plus one interception gives 68 (Tense), 2 short of On the edge; the unaided camera loop costs +5 but no longer sends a guard to the terminal (brief 2 restores a tamper reaction).
- Deus accepted the evening pacing and fair stealth («Прийняти»). Steps 3 and 8 are ticked. Next is Codex brief 2: the borrowed name, camera-versus-guard asymmetry, the log wipe and Ban's fate (steps 4 and 5).

### 2026-11-28

- Committed the evening step as `8060a979` («Commit the working tree changes»). Lint now skips the local `output/` folder, where a stale symlink into a removed Codex skill broke `eslint .`.
- **Codex brief 2 started** (steps 4 and 5 mechanics): `output/handoff/2026-11-23-claude-to-codex-borrowed-name.md`. Until its receipt, Codex owns the paths listed there.
- **Brief 2 done** (receipt in the brief). The public post asks for a registered name and passes only «Записатися під іменем Бана»; a live camera that sees the latch or the case for 0.8 s binds the trace to Ban; the wipe takes 2.5 s with Naila's clue or Terminal Craft, or 4.5 s, +12 Paranoia and 5 min without, then loops the cameras for 10 s; cameras flag an untagged silhouette in 4.45 s and tampering in 0.8 s; a guard intercepts an empty tag up close in 1.4 s; the ending names Ban's fate. Service crossing margin 3.90 s at Calm and 1.89 s On the edge. Episode version `hidzu-evening-2026-11-28`.
  - Lead re-ran lint, build and all five play-checks (four routes at 1920 EN, public at 1280 DPR 2 UK): green.
  - Open for the gate: after a wipe, later theft footage alerts security but does not rebind the trace to Ban (as the design's state machine reads).
  - Lead fix: the trace line showed twice (street cue and George's toast); the street cue no longer repeats it.
  - Published `https://untagged.exmachina/review/2026-11-28-ban/` with before (`8060a979`, run from a scratch worktree) and after frames; waiting for Deus.
- Deus accepted the borrowed name and the trace («Прийняти»). Step 5 is ticked; step 4's mechanics are in, its registry tags go to brief 3 with the Observation lens (step 6).

