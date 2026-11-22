# Demo 0.1 — the playable HIDZU evening

Status: active since 2026-11-22, approved by Deus («Yes, approve»). Lead: Claude. Reviewer on request: Astra.

## Goal

A complete, stable evening that a person can play for 15–20 minutes:
- New Game → Lira → contacts → safehouse and departure → public or service route → case → back to Lira → validation;
- every ending: success, bittersweet, midnight, capture, breakdown;
- the current look, HUD and rules, nothing broken.

No new features. The whole block is played and verified for the first time (the readiness item "I1").

**Frozen:** see AGENTS.md §1.

**Lead owns:** this file, fixes to bugs found in the playthrough, and the Demo 0.1 review pages under `output/review/`. **Executor (Codex)** works in the paths each handoff brief in `output/handoff/` lists.

## Checklist

1. [x] **World look decision (Deus).** H3 accepted 2026-11-22 («Accept H3»).
   - Showed the H3 candidate in `public/environment/hidzu-wet/` against the committed W2 look: same spot and state, before/after.
   - Next: commit the plates with the W4 builder and journal, in the first commit Deus approves (item 2).
2. [~] **Clean working tree.** (review page moved out of `public/`, `-l` deleted; commits wait for Deus) Sort every uncommitted change into one of three:
   - commit (accepted work);
   - park (move into its parked package);
   - delete (junk such as the empty `-l` file).
3. [x] **Full playthrough audit** (done 2026-11-22: both routes, all five endings, restart, save/continue, language; see the progress log), real input, 1920×1080 and 1280×720, DPR 1 and 2:
   - public route and service route;
   - all five endings;
   - Restart from departure, save/continue, language switch.
   - Log every defect in Known issues below.
4. [~] **Fix blockers found in 3.** (K2–K4 fixed 2026-11-22; K7 open) The known lead: an unexplained return to the menu at 22:26 during the H3 check (2026-10-25).
5. [ ] **Review gate 1.** One page with the playtest, before/after frames and the open questions. In the same pass, Deus verifies the committed builds still waiting for him: tokens and fonts, timeline, dock, menu, labels, wet light, systems, dialogue, endings, street objects.
6. [ ] **Fix pass** on the gate answers.
7. [ ] **Close.**
   - `yarn lint` and `yarn build` green; commit; tag `demo-0.1`;
   - known-issues list;
   - one readiness line in this milestone note;
   - Linear: one milestone issue, with the waiting tickets closed after Deus verifies;
   - Vault current-state note.

## After Demo 0.1

Next: the **Untagged slice** on this scene (Deus 2026-11-22: «Так, слайс Untagged»), see [untagged-slice.md](untagged-slice.md). The earlier list (HUD redesign, W3 café, Y2 street life, C1/C2 people, A1 sound, further H3 tuning) stays parked until after the slice.

## Progress log

### 2026-11-22

**Item 1 (look).** The 21 live plates match the H3 candidate exactly (sha256 vs `output/get231/refinement-1025/publication.json`). The matched pair W2 vs H3 (New Game, 18:30, Observation pause) is in `output/review/2026-11-22/look-w2-vs-h3*.png` and was sent to Deus. Deus chose H3.

**Item 2 (tree inventory).** The table records the proposal at the time of the demo. The Clean slate pass archived the edited and untracked documents under `~/Archive/the-getaway/2026-11-22/uncommitted-docs/`, preserving their relative paths. The tracked canon at the time is in Git at `e6f283b2`.

| Action | Paths |
| --- | --- |
| Commit (accepted docs) | `AGENTS.md`, `CLAUDE.md`, `docs/milestones/`, `docs/specs/block-1/W3-placement.md` (parked decisions 6–12), `V4-dialogue.md`, the block README rows, register alias keys, Linear program rows |
| Commit (H3 accepted) | 20 plates and manifests in `public/environment/hidzu-wet/`, `build_hidzu_h3_w4.py`, `hidzu-h3-w4.json`, the readiness H3 line |
| Move out of `public/` | `public/environment/hidzu-wet/review.html`: a 5.9 MB review page that would ship with the build |
| Ignore | `.claude/` (local preview config) |
| Delete | the empty `-l` file |
| Deus decides (commit as references, or leave) | `art/references/b1-v10/*` concept frames and prompts, `docs/specs/block-1/frames/v10/`, `docs/research/`, the `C2-sprites.md` draft, the old September `docs/superpowers/*` plans |

**Item 3 (playthrough audit).**
- Scripted real-input runs: Playwright on 5174, fresh browser storage, click-to-move and dialogue/safehouse buttons only.
- Scripts and frames: `output/demo-0.1/audit/`.
- Browser errors in every run: none.

| Run | Result |
| --- | --- |
| A — public route, EN 1920×1080 | **Success at 21:53** (127 min spare). Lira → Ban → safehouse waits → departure 21:03 → public check → case → handoff → validation |
| A2 — same, UK 1280×720, DPR 2 | **Success at 21:53**, Ukrainian text throughout |
| B — wait out the evening | **Midnight** ending, `not_recovered`; buttons New game / Menu |
| C — case handed over, validation skipped | **Bittersweet** ending at 24:00 |
| D — two unsupported escapes | **Capture** ending, `second_breakaway`. The first escape shows George's escape line in the dock; the second escape is labelled "Capture" |
| G — departure, then midnight | "Restart from departure · 21:03" returns to 21:04, departed, in the safehouse. The menu shows Continue and Restart |
| E — breakdown attempt | **Not reached.** Paranoia peaked at 68–72 before the second interception, which ends in capture |
| F — service route | **Not completed.** The bot was intercepted in the yard; the route needs patrol and camera-loop timing |
| A3 — public route again after the fixes, UK 1280×720, DPR 2 | **Success at 22:35** (the bot waited out the gate guard longer); no browser errors |
| K — PA notice with Lira's dialogue open, UK 1280×720, DPR 2 | The notice now sits left of the dialogue window (notice 12–336 px, window 347–933 px) |

**Item 3, second round (Codex, handoff `output/handoff/2026-11-22-claude-to-codex.md`, task T1).** Fresh New Game for each run, no state injection, zero browser errors. Lead checked the logs, the owned paths and the breakdown frame.

| Run | Result |
| --- | --- |
| Service route, EN 1920×1080 | **Success at 22:44**: Naila → departure 22:05 → service gap → case unobserved → Lira → validation; zero interceptions |
| Service route, UK 1280×720, DPR 2 | **Success at 23:02**, same route |
| Breakdown, EN 1920×1080 | **Breakdown at 22:35**, reached only on purpose: 36 short entries (~1.25 s each) into the entry camera's view after 22:06; no capture |
| Save and language, EN 1920×1080 | Esc → Continue and reload → Continue keep clock, step, contacts and position. EN → UK → EN switches the HUD, dock and dialogue |
| Copy after-frames | 21:50 dock reads «Ten minutes to curfew. Then the drone goes up.»; the 22:00 chips have no café |

- The service-route bot left its staging point at the east end of the gap inside a narrow phase window: guard patrol at 14.7–15.15 s of its 26 s cycle. Exposure from opening the locker to pickup was 1.04–1.09 s against the 2 s allowance. How hard this is for a human is not measured: Deus plays it at the gate.
- Runners: `output/demo-0.1/audit/T1-service.mjs` (`--uk` for the small viewport), `T1-breakdown.mjs`, `T1-save-language.mjs`, `T1-copy.mjs`.

**Item 4 (fixes), 2026-11-22.** `yarn lint` and `yarn build` green after the fixes.
- K2 fixed: the "H · History" hint moved into the window's top padding (`Level0DialogueWindow.css`). Frames: `A2-03` before, `A3-03` after.
- K3 fixed: while a dialogue is open, the PA notice narrows to the gutter left of the window (`Level0StreetMomentBanner.css`). Frames: `K-02` before (old width re-applied), `K-01` after.
- K4 fixed: the 21:50 George line no longer mentions a café («Then the drone goes up»), and the 22:00 "Café closes" chip is removed (`streetMoments.ts`). Under an ending scene the dock no longer shows George's stale evening line (`Level0RuntimeShell.tsx`).
- K1 is not a bug: clicks steer in a straight line and collision stops the walk, by design (comment in `HidzuEpisodeScene.approachKnownPlace`). Question for the gate: route clicks around the yard closure automatically?
- Historical test failures before the suite was retired in the Clean slate pass: `eveningCrossings.test.ts:68`, `level0HudTop.test.tsx:75`.

**Item 4, Codex T5 (`output/handoff/2026-11-22-claude-to-codex-T5.md`).** Lint and build green.
- Live New Game at 1280×720 DPR 2 loads the 2x plates, and at 1920×1080 DPR 1 loads 1x. No browser errors.
- Before/after crops at DPR 2: `output/demo-0.1/audit/T5-before-dpr2-crop.png`, `T5-after-dpr2-crop.png`. The lead checked them: edges and railings are visibly sharper.
- Historical test retired in the Clean slate pass: `get205ProductionRuntime.test.ts:247` expects the retired manifest in `public/`.

**Commits, 2026-11-22** (Deus: «так, коміть»; no push): `8cb9e531` H3 plates with builder and manifest; `26f6fcfc` the K2–K4 fixes; `6902e1dc` the process and this note; `6778466f` the 2x plates on Retina and the archived renders (Deus: «Так, коміть»).

**Item 2 (cleanup), 2026-11-22.** Moved `public/environment/hidzu-wet/review.html` (5.9 MB) to `output/get231/review/hidzu-wet-review-1020.html`, so it no longer ships with the build. Deleted the empty `-l` file.

## Decisions

| Date | Decision | Deus's words |
| --- | --- | --- |
| 2026-11-22 | The demo uses the H3 world look (`warm-entries-22 / export-23`), not W2 | «Accept H3» |

## Known issues

| # | Issue | Size |
| --- | --- | --- |
| K1 | Clicking the locker from the gate side walks straight into the yard's north closure and stops ("movement blocked"). By design (straight-line click-to-move); gate question | Deus |
| K2 | UK 1280: "H · Історія" overlaps the first line of long dialogue text (V4a window CSS). **Fixed 2026-11-22** | S |
| K3 | 1280: the PA notice runs under the dialogue window, and its text is cut. **Fixed 2026-11-22** | S |
| K4 | The 21:50 street moment says the café is stacking chairs, but there is no café in the world (W3 parked). The same stale line stays in the dock under the ending. **Fixed 2026-11-22** | S |
| K5 | The breakdown ending is not reachable in reckless play: capture comes first (P68–82; Y1 simulations agree). Reachable on purpose: 36 short entries into the entry camera's view (2026-11-22). Gate question | Deus |
| K6 | The full service route is unverified end to end since Y1. **Verified 2026-11-22** at both sizes; the bot needed a narrow timing window, so Deus plays it at the gate | Deus |
| K7 | Unexplained return to the menu at 22:26 (seen once 2026-10-25, no error in logs). Not reproduced in today's runs | — |
| K8 | The game always loads the 1x plates (`HidzuEpisodeScene.preload`), so on Retina/DPR 2 the world is upscaled and the 2x plates never ship to the screen. Found by Neon's review, confirmed in code 2026-11-22. **Fixed 2026-11-22** (Codex T5): DPR ≥ 1.5 loads 2x; the occlusion masks stay on 1x | S |
| K9 | `public/environment/` still carries old renders (`level0` 68 MB, `hidzu-episode` 7.6 MB, `hidzu-accepted` 6.1 MB), and `dist/` is 124 MB. **Fixed 2026-11-22** (Codex T5): all three were unused (zero requests in a live run) and moved to `art/archive/public-environment-2026-11-22/`, 327 files, checksums kept; `dist/` went from 122 to 41 MiB | S |
| K10 | The timetable lists patrol cycles of 90 s and 60 s, but the patrol always runs a fixed 26 s cycle. Blending at the stop queue stops at curfew (22:00), but the timetable says 23:30. Mission rules are frozen, so this goes to the next milestone | Deus |
| K11 | Every scene sync deep-copies the whole run (`JSON.parse(JSON.stringify(run))` in `hidzuOperation.ts`). How often it runs is not measured | next milestone |
