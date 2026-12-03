# Slice A — Full Vertical Slice (`A0 → A1 → A2 → A3`)

Status: Active (approved by Deus 2026-12-02: «all recommended» on Q1–Q5)  
Baseline: `demo-0.2` (`e82ac696`)  
Spec: [docs/superpowers/specs/2026-12-02-slice-a-vertical-design.md](../superpowers/specs/2026-12-02-slice-a-vertical-design.md)

## Decisions

| Date | Decision | Source |
| --- | --- | --- |
| 2026-12-02 | Approved Plan A (`A0 → A1 → A2 → A3`) with all recommended choices (`Q1–Q5`): local `demo-0.2` checkpoint + tag, direct click-to-move with smooth polygon corner-sliding + Sneak + Cover (Option A), dedicated 2D painted isometric HIDZU Warehouse interior, Clear Umbrella (`1`) + Distraction (`2`) + Interactive 2-contradiction Reconciliation board, final title pick deferred to `A3`. | Deus («all recommended») |

## Checklist

- [x] **A0 — Freeze `demo-0.2` baseline.** Committed 24 verified uncommitted files locally as `e82ac696` (`feat(GET-217): polish street HUD, gameplay feel, and live vision cones`, human identity, no push) and tagged `demo-0.2`.
- [ ] **A1 — Tactile movement, sneak, cover, clear umbrella & token distraction.** *(Built, verified & published live at `https://untagged.exmachina/review/2026-12-02-slice-a1/`; awaiting Deus's live playtest acceptance and commit permission.)*
  - [x] Core: `steering.ts` (`moveWithPolygonSlide`, `PlayerStance`, `TacticalState`, `isPointInTacticalCover`), `hidzuEpisode.ts`, `hidzuNetwork.ts`, `hidzuOperation.ts`, `persistence.ts` Schema v3 backfill.
  - [x] Art & Audio: painted 2× translucent clear vinyl umbrella prop (`public/environment/august/props/umbrella.png`, 86×71 RGBA, 0 magenta rim); synthesized `umbrella-open.mp3` & `token-clink.mp3` wired in `audioCues.ts`.
  - [x] Scene: `HidzuEpisodeScene.ts` (dynamic `actorLightTint` on umbrella, crouch silhouette drop, quiet footsteps, `IN COVER` / `?` badges), `streetPointer.ts` (aim arc + acoustic ring), `augustScenery.ts`.
  - [x] HUD: `Level0HudTactical.tsx`/`.css` bottom-right smoked-glass tactical bar (`[Shift] Тихо/Укриття`, `[1] Парасолька`, `[2] Жетон · 3`), hotkeys & `Esc` aim-cancel wiring in `Level0RuntimeShell.tsx` (`270 px` clearance at 1920 EN, `40 px` at 1280 DPR 2 UK, `44 px` at 1180 UK).
  - [x] Verification & Gate: `yarn lint` (2.86 s), `yarn build` (5.79 s), all 5 `yarn playcheck` routes (`141.01 s` 4× 1920 EN + `29.64 s` 1280 DPR 2 UK, 0 console/page errors, `0.00 s` service wait), visual audit & `grill-me-review`, published to `https://untagged.exmachina/review/2026-12-02-slice-a1/` (`HTTP 200`).
- [ ] **A2 — Dedicated 2D painted isometric HIDZU Warehouse interior.**
  - [ ] 2× painted 40° interior plate (`public/environment/august/warehouse/`) + `manifest.json` (`humanHeightPx = 74`).
  - [ ] `zoneRegistry.ts` (`'street' | 'warehouse'`) & `warehouseGeometry.ts` (2 entrances, locker, manifest desk, breaker panel, emergency exit).
  - [ ] Smooth zone transitions, indoor audio & lighting, breaker distraction, cross-zone alarm spill, `playcheck.mjs` warehouse coverage, live A2 gate.
- [ ] **A3 — Interactive Reconciliation board, hero action sprites, SFX & final title.**
  - [ ] Interactive 2-contradiction (+ Cold Iron bonus) pairing board in `Level0ReconciliationPanel.tsx`.
  - [ ] Dedicated hero crouch/sneak and interact/hack frames in `art/sprites/untagged-cast/` & `spriteManifest.ts`.
  - [ ] Remaining SFX (`footstep-dry-1..3.mp3`, `breaker-clunk.mp3`, `paper-stamp.mp3`).
  - [ ] Deus's final title selection locked in `src/content/brand.ts` & `index.html`, final `grill-me-review`, live A3 gate.

## Progress Log

### 2026-12-02

- **A0 completed:** verified 24 files committed locally (`e82ac696`) and tagged `demo-0.2` (no push).
- Locked canonical spec (`docs/superpowers/specs/2026-12-02-slice-a-vertical-design.md`) and milestone plan (`docs/milestones/slice-a-vertical.md`); updated `AGENTS.md` §1 and closed `docs/milestones/untagged-slice.md` step 13.
- **A1 built, verified & published (uncommitted above `e82ac696`, awaiting Deus's live gate acceptance and commit permission):**
  - *Art (`image-generator` + Codex):* generated 40° painterly frosted Japanese vinyl umbrella (`art/sprites/untagged-devices/umbrella-raw.jpg`) and chroma-keyed to `the-getaway/public/environment/august/props/umbrella.png` (`86×71` RGBA, 0 magenta rim pixels); synthesized `umbrella-open.mp3` (0.28 s) and `token-clink.mp3` (0.32 s).
  - *Track A — Core, Scene, Persistence & Audio (Codex `gpt-6.2-astra` `xhigh`, `output/handoff/2026-12-02-antigravity-to-codex-a1-tactile-stealth.md` `done`):* `steering.ts` (`moveWithPolygonSlide`, `PlayerStance`, `TacticalState`, `isPointInTacticalCover`, `nearestWalkableTarget`), stealth rules in `hidzuEpisode.ts`/`hidzuNetwork.ts`/`hidzuOperation.ts` (sneak `2.0 u/s`, `4.8/3.2` sight range, `0.75×` concern, alert recovery in cover; clear umbrella blocks overhead cameras outdoors while auto-folding at locker/terminal/safehouse and leaving living guards + Needle unaffected; 3 tokens with 2.5 s cooldown, 7 s patrol `?` investigation at 0 suspicion, safehouse refill), `persistence.ts` v3 backfill, `StreetPointer` throw arc & acoustic rings, `HidzuEpisodeScene` umbrella/cover/`?`/footsteps.
  - *Track B — Tactical HUD & Hotkeys (Claude Opus 5.5 `effort: high` via `migration-claude`, `output/handoff/2026-12-02-antigravity-to-opus-a1-tactical-hud.md` `done`):* bottom-right `Level0HudTactical.tsx`/`.css` (`[Shift] Тихо/Укриття`, `[1] Парасолька`, `[2] Жетон · N`, zero hex colors, zero tooltips, zero Japanese script, responsive icon hide `< 1240 px` keeping `44 px` gap at `1180×760 UK`); street hotkeys & `Esc`-cancels-aim-first wiring in `Level0RuntimeShell.tsx`.
  - *Antigravity `grill-me-review` polish & Track C verification (`output/handoff/2026-12-02-antigravity-to-codex-a1-playcheck-gate.md` `done`):* added dynamic `actorLightTint(p)` + `0.76` alpha to the umbrella and soft `.20` fold SFX in `HidzuEpisodeScene.ts`; verified `yarn lint` (2.86 s), `yarn build` (5.79 s), `1280×720 DPR 2 UK` (`29.64 s`, `39.93 px` bar clearance) and all 4 `1920×1080 EN` `yarn playcheck` routes (`141.01 s`, `270.05 px` clearance, `0.00 s` service wait, 0 console/page errors); audited all 8 A1 proof frames; updated `docs/game.md`; published live to `https://untagged.exmachina/` and `https://untagged.exmachina/review/2026-12-02-slice-a1/` (`HTTP 200`).
  - *Known limitations (by design for A1):* crouch uses temporary `scaleY * 0.90` silhouette drop until dedicated A3 crouch sprites; HIDZU locker remains on the street apron until A2's dedicated 2D Warehouse interior; final game title stays `UNTAGGED` until Deus's A3 pick.
