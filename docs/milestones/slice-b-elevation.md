# Slice B — Standout Demo Elevation (`B1 → B2 → B3`)

Status: Active (approved by Deus 2026-12-06)
Baseline: `4559c17e` (`Slice A3` + Vonnegut rewrite + burner phone/declutter)
Spec: [docs/superpowers/specs/2026-12-06-slice-b-elevation-design.md](../superpowers/specs/2026-12-06-slice-b-elevation-design.md)

## Decisions

| Date | Decision | Source |
| --- | --- | --- |
| 2026-12-06 | Elevated all 6 quality pillars («мені здається можна краще») into a 3-wave milestone **Slice B (`B1 → B2 → B3`)** after committing verified `A3` locally as `4559c17e` (no push). | Deus (multi-select all 6 + recommended start) |
| 2026-12-06 | Locked **Phone** world identity for `B2`: an **unnamed automated local bot/agent inside the pocket phone** — dry, short, clinical system lines and logs (zero floating hologram, zero named human companion). | Deus («Автоматичний бот/агент у телефоні без імені (сухі короткі системні репліки й логи)») |

## Checklist

- [x] **B1 — Look, Camera, Warehouse Density, Minimal HUD & Stealth Feel** *(accepted by Deus 2026-12-07, committed locally on `main`, no push; brief: `output/handoff/2026-12-06-slice-b1-session-brief.md`)*
  - [x] Closer cinematic camera (`1.22×` menu, `1.30×` street, `1.20×` warehouse, `1.44×` max, smooth clamped hero-follow with `0.000 px` plate overrun across `39,960` frames; smooth ease-out to `1.06×` street / `1.00×` warehouse in Observation `O`, yielding immediately to manual wheel zoom).
  - [x] Enriched 2D painted warehouse interior plate (`1x` `1586×992` / `2x` `3172×1984`, raw master `art/environment/warehouse-b1-raw.jpg`, `corr = 0.924` / `< 1 px` alignment on all 6 `WAREHOUSE_OCCLUDERS` & 6 `WAREHOUSE_FIXTURES`: wet tire tracks, damp cyan/emerald/amber reflections, parted PVC receiving-bay curtain, `BAY 04` / `SEC-B` stencils, floor drains, wall conduits & fire extinguisher, soft nocturnal outer vignette).
  - [x] True 2-step crouch-walk sneak cycle packed into `hero.png` (`1024×1792`, `28` frames, `rows 5–6` at `182 px` opposite strides `crouchStrideA`/`crouchStrideB`, frames `0..19` bit-exact with `HEAD`, `0` high-chroma magenta, `0` rim, stance `(128, 242)`, contact sheet `output/review/2026-12-06-slice-b1/hero-cast-check.png`; runtime cycles `[5, 3, 6, 3]` at `5.4 Hz`, verified IDs `23`, `27`, stationary `15`).
  - [x] Soft 7-band volumetric gradient vision cones + alert sweep pulse, 14-ring pooled outdoor wet-puddle footstep ripples (hero & patrol), richer two-depth slanted rain + breathing warm amber café/lamp puddles, 3 drifting cooler frost-mist wisps + warm bay spill haze (dimming under blackout), pooled guard `investigate` (`?` pop + amber ring) & `suspicion` (`!` glint + crimson-amber ring) telegraphs (all `prefers-reduced-motion` compliant).
  - [x] Consolidated whisper-light HUD perimeter (`9` CSS files, pure CSS: dropped 4-sided black slabs across top & bottom edges, unified `42 px` bottom horizon baseline across hero/actions/tactical, `0` hard-coded hex colors in `hud/*.css`, `0` `title`, `0` kanji; min gaps `84.45 px` / `46.32 px` at `1180×760 UK`, `134.45 px` / `42.32 px` at `1280×720 DPR 2 UK`, `408.59 px` / `276.03 px` at `1920×1080 EN`).
  - [x] Verification & Gate: `yarn lint`, `yarn build`, all 5 `playcheck.mjs` routes (`public`, `service`, `public-wipe`, `public-trace` `1920×1080 EN` + `public` `1280×720 DPR 2 UK`) + `1180×760 UK` pass with `0` console/page errors; `deus-ui-taste-review` **`9.2 / 10` PASS**; adversarial `grill-me-review` PASS (`0` leak vectors, `0` per-frame allocs); silent H.264 `playthrough-uk.mp4` (`1280×720`, `25 fps`, `yuv420p`, `97.32 s`, `17.5 MB`, `0` audio streams, full decode clean); published live at `https://untagged.exmachina/review/2026-12-06-slice-b1/`.
- [x] **B2 — True Burner-Phone Agent UI & Real Deductive Reconciliation** *(accepted by Deus 2026-12-07, committed locally on `main`, no push; base commit `49d5ce59`)*
  - [x] Compact lock-screen phone notification slip (`Level0HudGeorge.{tsx,css}`: `phone.png`, live `HH:MM` clock, localized status tag `Local`/`Schedule`/`Alert` · `Локально`/`Розклад`/`Тривога`, click-to-open `G` terminal, zero hex colors) + narrow dark-OLED pocket-terminal log modal on `G` (`Level0DialogueWindow.{tsx,css}`, timestamped entries, numbered reply rows, human NPC dialogues unchanged).
  - [x] Rewrite companion voice from first-person buddy («я бачив») to unnamed local phone bot/agent across toast, `G` terminal, thresholds, schedule crossings, reconciliation, and all endings (EN-first → idiomatic UK parity, dry short tagged logs `[LOG]`/`[ЛОГ]`, `[CAM]`/`[КАМ]`, `[BIO]`/`[БІО]`, `[CHECK]`/`[ЗВІРКА]`, 0 first-person companion lines, 0 speech quotes, 0 `George`/`Джордж`, human NPC lines from `553d762f` untouched).
  - [x] Upgrade `Level0ReconciliationPanel.{tsx,css}` with shuffled extract row order (`custody, temp, [coldiron], bay, lot` vs receipt `temp, lot, bay, custody, [coldiron]`), 2 plausible true/consistent decoy rows per document (`2–8 °C` cold chain + `Bay 04` dispatch window), diagonal/crossed cubic Bezier SVG links (`0.000 px` pin error), staggered non-overlapping badges (`≠` amber, `+` cyan, min spacing `45.90 px` at `1180`, `47.28 px` at `1280`, `63.24 px` at `1920`, `83.52 px` w/ Cold Iron), distinct `consistent` (dashed `=` flash, unblocked) vs `unrelated` (`data-feedback-kind`) feedback, and `0 px` scroll across 4 & 5 rows at `1920`, `1280 DPR 2 UK`, `1180 UK`.
  - [x] Swept both B1 cosmetic P2 findings: widened `.level0-hud-goal` `max-width` (`434/434 px` unclipped UK `leaveWarehouse` hint at `1280×720` & `1180×760`, left gap `+17.54 px` at `1180`) + zero-allocation screen-space safe-zone in `HidzuEpisodeScene.ts` (`0` top-HUD label overlaps across `12,794` warehouse frames).
  - [x] Live B2 gate + fresh video: `yarn lint`, `yarn build`, `6/6` `playcheck.mjs` runs (`4× 1920×1080 EN` + `1280×720 DPR 2 UK` + `1180×760 UK`, `49,987` frames w/ `0.000 px` camera overrun, `0` errors), `deus-ui-taste-review` **`9.6 / 10` SHIP**, `grill-me-review` PASS, silent H.264 `playthrough-uk.mp4` (`96.72 s`, `16.94 MB`, `1280×720`, `25 fps`, `yuv420p`, `0` audio streams), published live to `https://untagged.exmachina/review/2026-12-07-slice-b2/`.
- [ ] **B3 — Final Title Lock & Release Polish**
  - [ ] Naming pass stronger than `ERAS` with rendered title-screen comparisons over the live rainy street.
  - [ ] Lock chosen title in `src/content/brand.ts` & `index.html`, final 5-route check, video, live gate, local commit & tag.

## Known Issues (B1 Gate)

- **Long UK `leaveWarehouse` hint ellipsis at `1280×720` (`P2` cosmetic, pre-existing from A3):** `"Двері EXIT ліворуч ведуть у провулок. Двері приймання ведуть назад до б..."` clips 4 trailing letters because `Level0HudGoal.css` caps `max-width` with `calc(var(--hud-u) * 760)` (`~507 px` at `1280`). Queue 1-line CSS widening (`max(560px, ...)`) in B2.
- **Receiving-bay entry cooler world-label overlap (`P2` cosmetic):** Standing deep inside the lower-right receiving vestibule at `1.20×` warehouse zoom places the distant `Холодильник партії 041` marker briefly behind the top-center goal ribbon (`"ртії 041"` visible) until stepping through the archway into the hall.
- **Earlier transient `service` run menu return:** Observed once during intermediate `playcheck.mjs` edits (root cause not established); final full 4-route EN + UK DPR 2 + `1180×760` rerun passed cleanly (`service` in `57.97 s`, `0` errors).
- **Intentionally deferred to `B2`/`B3`:** Automated pocket-phone bot UI/voice rewrite + shuffled reconciliation board with 2 decoy rows (`B2`); final game title stronger than working preview `ERAS` (`B3`).

## Progress Log

### 2026-12-07

- Accepted **Wave B1** and committed locally on `main` as **`49d5ce59`** (`feat(GET-217): add Slice B1 camera, warehouse, HUD and stealth`, 24 files, human-only identity, no push; parallel Pass-2 voice-polish files were already committed cleanly at `553d762f`).
- Completed **Wave B2** locally above `49d5ce59` (uncommitted, awaiting Deus acceptance):
  - **Track B2-1 (Claude Opus 5.5 `xhigh`, receipt `output/handoff/2026-12-07-antigravity-to-opus-b2-phone-reconciliation.md`):** automated pocket-phone bot voice rewrite (EN/UK, zero first-person companion lines or speech quotes, human NPC lines untouched), lock-screen notification slip (`Level0HudGeorge`, live `HH:MM`, `Local`/`Локально` · `Schedule`/`Розклад` · `Alert`/`Тривога`, click-to-open `G`), narrow dark-OLED `G` pocket-terminal card (`Level0DialogueWindow`), shuffled deductive reconciliation board (`temp` + `bay` consistent decoys, diagonal crossed Bezier links, staggered non-overlapping badges, `consistent` vs `unrelated` `data-feedback-kind`, `0 px` scroll), and `.level0-hud-goal` width fix.
  - **Track B2-2 (Codex `gpt-6.2-astra xhigh`, receipt `output/handoff/2026-12-07-antigravity-to-codex-b2-label-safezone.md`):** zero-allocation top-HUD safe-zone guard for non-observation `knownLabels` in `HidzuEpisodeScene.ts` (`0` overlaps across `12,794` warehouse frames).
  - **Track B2-3 (Codex `gpt-6.2-astra xhigh`, receipt `output/handoff/2026-12-07-antigravity-to-codex-b2-playcheck-video-gate.md`):** `6/6` real-input routes (`4× 1920 EN`, `1280 DPR 2 UK`, `1180 UK`, `49,987` frames, `0` errors), `14` matched B1→B2 pairs + `6` new B2 stills, silent H.264 `playthrough-uk.mp4` (`96.72 s`, `16,944,307 B`), Ukrainian review page (`71` valid local refs, `0` bare ticket keys, `0` overflow at `1440`/`390`).
  - **Gates & publish (Antigravity):** `deus-ui-taste-review` **`9.6 / 10` SHIP**, adversarial `grill-me-review` PASS, live publish to `https://untagged.exmachina/review/2026-12-07-slice-b2/`.
- **Minor notes queued for B3 polish:** tight but positive `+17.54 px` left gap between top-left clock and long UK `leaveWarehouse` hint at `1180×760`; midnight/capture/breakdown endings verified at copy level (not live-played in this pass); on `1280×720` success ending backdrop, world-space `ТРАНЗИТ · 21:22` display grazes the left edge of the centered ending card (pre-existing).

### 2026-12-06

- Committed verified `Slice A3` checkpoint locally on `main` as `4559c17e` (`feat(GET-217): add A3 reconciliation, hero sprites, phone UI`, 37 files, human identity, no push).
- Created canonical `Slice B` spec, milestone checklist, and Wave B1 handoff brief (`output/handoff/2026-12-06-slice-b1-session-brief.md`); launched Wave B1 in a fresh T3 thread.
- Completed **Wave B1** locally (uncommitted, awaiting Deus gate acceptance; coexists cleanly with disjoint Pass-2 voice-polish edits from parallel thread):
  - **Art (Antigravity):** generated & registered enriched 2D warehouse plate (`art/environment/warehouse-b1-raw.jpg` → `1x`/`2x/world.png`, `corr = 0.924`) and raw crouch-walk sheet (`art/sprites/untagged-cast/hero-crouch-walk-raw.jpg`).
  - **Track B (Claude Opus 5.5, receipt `output/handoff/2026-12-06-antigravity-to-opus-b1-whisper-hud.md`):** consolidated whisper-light HUD perimeter across 9 CSS files (`42 px` unified bottom horizon, borderless top scrim ribbon, `0` hex colors).
  - **Track A (Codex `gpt-6.2-astra` `xhigh`, receipt `output/handoff/2026-12-06-antigravity-to-codex-b1-camera-sprites-juice.md`):** 7-row `hero.png` atlas (`28` frames, `0..19` bit-exact), closer camera (`1.22×`/`1.30×`/`1.20×`, smooth clamped follow, Observation ease-out `1.06×`/`1.00×`), crouch-walk `[5, 3, 6, 3]` at `5.4 Hz`, 7-band volumetric vision cones, 14-ring outdoor footstep ripple pool, two-depth slanted rain + breathing warm puddles, indoor cooler frost mist + warm bay spill haze, pooled guard `investigate`/`suspicion` telegraphs.
  - **Track C (Codex `gpt-6.2-astra` `xhigh`, receipt `output/handoff/2026-12-06-antigravity-to-codex-b1-playcheck-video-gate.md`):** `5/5` routes + `1180×760 UK` pass (`39,960` camera frames, `0.000 px` overrun), `14` matched A3→B1 pairs + `5` showcase shots, silent H.264 `playthrough-uk.mp4` (`97.32 s`, `17,494,889 B`), Ukrainian review page (`71` local links verified, `0` broken, `0` bare ticket keys).
  - **Gates & publish (Antigravity):** `deus-ui-taste-review` `9.2 / 10` PASS, adversarial `grill-me-review` PASS, live publish to `https://untagged.exmachina/review/2026-12-06-slice-b1/`.
