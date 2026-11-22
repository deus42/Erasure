# Untagged slice — the first case on the HIDZU block

Status: approved by Deus 2026-11-22 («Так, слайс Untagged»). Starts after the [Clean slate](clean-slate.md).

Team (AGENTS.md §2):
- **Claude (Opus)** leads and coordinates, and owns EN/UK story voice, fine UI and commits.
- **Antigravity (Gemini 4 Neon)** is creative and technical director: read-only checkpoints against the references and the fun bar.
- **Codex (`gpt-6.2-astra`, xhigh)** executes the briefs.

Antigravity checkpoints are called with `/Users/deus/.local/bin/agy -p "Read output/handoff/<file>.md and execute your part."` from the repo root, or left as a handoff for Deus to open.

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

1. [ ] **Visual base, decided by Deus from one live frame before any gameplay work.** Antigravity first reviews the live Path A or Path B frame against the August references; then Deus decides.
   - **Path A (recommended).** Move the slice onto the clean August plate `production-district-close-nopeople-matte-v2.png`. Cut 4–6 alpha occlusion layers (café roof, front-right corner, stop, HIDZU fence and booth), and mark about 10 walkable polygons and anchors in plain JSON.
     - Provenance: the brief says source cleanliness can be settled after the game is confirmed. The lead records the plate's origin before Deus chooses.
   - **Path B (fallback).** Keep the current geometry with:
     - the 2x plates (done);
     - base zoom of about 1.2–1.3×;
     - one 2D paint-over and relight pass on `world.png`: warm shopfronts, signs, puddles.
2. [ ] **Light HUD** after the mockup. Antigravity checkpoint: HUD/world balance and thin callouts against `output/hud-redesign-2026-10-31/street-1920.jpg` and `H3B-observation.png`.
   - No dock wall.
   - Layout: time and stage top-left; goal top-centre; observation status top-right; portrait and Paranoia bottom-left; compact buttons bottom-centre; minimap bottom-right.
   - Place labels show only on hover, up close, or in Observation, as thin callouts.
3. [ ] **Pacing from 20:30.** Lira (15 min) plus one contact (15 min) lead straight into the 21:00 window. The timetable matches the code: the patrol, and the stop queue.
4. [ ] **Automation against living eyes** (what 未登録 / UNTAGGED means).
   - In Observation and under cameras, people show a registry tag («Бан · на зміні», «Ліра · статус анульовано»), and the hero shows 未登録 / UNTAGGED.
   - Cameras see a silhouette without a tag. They raise suspicion more slowly in the open, but react at once to tampering with a tagged object such as the locker or the box.
   - Guards react hard to an empty tag up close. The public post can be passed openly only under a borrowed name.
5. [ ] **Borrowed name and the trace in the log.**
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
8. [ ] **Fair stealth and Paranoia.**
   - The service route gives 3–5 s per patrol cycle.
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

## Progress log

### 2026-11-22

Started after Clean slate closed.

Finding for step 1: the August plate `production-district-close-nopeople-matte-v2.png` is not a loose concept.
- Commit `897f2889` (2026-08-05) added it with the GET-204 full-district Blender rebuild script.
- It was the GET-204 game's runtime plate, `public/environment/level0/get204-city-v2/close-nopeople-matte-v2.png`, and is now in `art/archive/public-environment-2026-11-22/level0/get204-city-v2/`.
- The walk geometry and anchors that served it live in git history before `e6f283b2`.
- So Path A has a known source (KitBash3D rebuild plus matte treatment) and earlier runtime geometry to start from. Whether the matte step used 2D or AI treatment is still to record before release.
