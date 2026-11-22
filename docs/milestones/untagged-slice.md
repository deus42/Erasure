# Untagged slice — the first case on the HIDZU block

Status: approved by Deus 2026-11-22 («Так, слайс Untagged»). Starts when Demo 0.1 closes. Lead: Claude (coordinates). Executor: Codex (`gpt-6.2-astra`, xhigh).

Inputs:
- the concept draft `docs/concept/untagged.md`;
- the name check `output/research/2026-11-22-untagged-name.md`;
- Neon's review (pasted by Deus 2026-11-22). Its findings are confirmed in code and recorded as Demo 0.1 issues K8–K11.

## Goal

The same scene and the same evening, but the player feels the new game: a person with no record breaks one pillar of the regime. In practice:
- no dead waiting;
- the "untagged" hook is visible;
- the borrowed-name choice has a cost;
- the stealth is fair to a human;
- the sound is basic but real.

No new district, no new renders, no new people. Geometry and camera stay frozen. A stealth fix that needs geometry is an L proposal to Deus.

**Unfrozen for this slice:** mission rules, the evening timetable and story text.

## Checklist

1. [ ] **Cleanup first** (M), so every later change is cheap.
   - Delete from the bundle:
     - the unreachable 2025 combat-RPG code and its dead Redux slices;
     - the unmounted `Level0Scene` and its shell wiring;
     - the old operation dialogue next to `dialogueGraph`.
   - Replace the whole-run deep copy on every scene sync.
   - Decide on the in-game design bible: keep it or remove it.
   - Done when:
     - `yarn lint` and `yarn build` are green;
     - the T1 runners still reach success on both routes and all five endings;
     - the receipt reports bundle and `dist/` size before and after.
2. [ ] **Evening pacing** (M). The evening starts so that Lira plus one contact lead straight into the 21:00 delivery window, with no forced "wait 30 min" clicks.
   - In the same pass, make the timetable and the code agree: the patrol cycles, and blending at the stop queue.
   - Done when a New Game reaches the delivery window in under five minutes of real play.
3. [ ] **The untagged hook** (M).
   - In Observation and under camera coverage, every person shows a registry tag: name and status.
   - The hero shows 未登録 / UNTAGGED.
   - George's opening explains it in one line.
   - Done when it reads at 1920×1080 and at 1280×720, DPR 2, and Deus accepts it at a gate.
4. [ ] **Borrowed name** (M). Ban's delivery protocol becomes Ban's name: you pass the public check as him.
   - Before you choose, you know what happens to him if a camera records the theft.
   - The ending and debrief show what happened to Ban.
   - The service route stays as the path that does not borrow a name.
5. [ ] **New story text** (S/M), per concept §6:
   - George's intro;
   - Lira's request;
   - her line after the return;
   - the final check that yields the manifest extract «Партію знищено»;
   - the five ending texts.
   - EN and UK.
6. [ ] **Fair stealth and Paranoia** (M).
   - The service route gives a human a departure window of a few seconds per patrol cycle.
   - The camera terminal is a real key to a clean pass.
   - The Paranoia thresholds come into play in ordinary play, or the scale is simplified to three clear levels.
   - Done when Deus plays the service route and calls it fair.
7. [ ] **Start without locked promises** (S). New Game goes straight into the scene, or offers a choice that works today. No locked cover cards.
8. [ ] **Perception** (M).
   - 2D sprites in the H3 style for the cameras, terminal and drone, replacing the drawn rectangles.
   - A basic sound set: rain, steps, drone hum, locker latch, alarm and the stage chime.
   - Use free-licence sources with recorded provenance. Buying assets needs Deus.
9. [ ] **Review gate** (Deus plays the whole evening), then a fix pass.
10. [ ] **Close.**
    - Lint and build green.
    - Commits approved by Deus.
    - Tag `demo-0.2`.
    - Known issues.
    - Readiness line and Vault note.

## Still parked

These do not return until Deus reorders them after the slice:
- W3 café;
- Y2 street life;
- C1/C2 people;
- the HUD redesign;
- the full A1 sound;
- further H3 tuning.

A legal check of the title comes before any public release.

## Decisions

| Date | Decision | Deus's words |
| --- | --- | --- |
| 2026-11-22 | Working title Untagged (未登録); the hero has no record and breaks the regime instead of fleeing | «так, бери Untagged і переписуй задум» |
| 2026-11-22 | After Demo 0.1, the next milestone is the Untagged slice on this scene | «Так, слайс Untagged» |
| 2026-11-22 | The hero was in the registry once and someone erased the record. Who did it and why runs through the whole game | «Круче якщо стерли» |

## Progress log

Not started.
