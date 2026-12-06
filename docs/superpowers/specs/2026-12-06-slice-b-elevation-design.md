# Slice B — Standout Demo Elevation Spec (`B1 → B2 → B3`)

Date: 2026-12-06
Status: Approved by Deus (all 6 elevation pillars selected; 3-wave roadmap `B1 → B2 → B3`; phone = unnamed automated local bot/agent)
Baseline: `Slice A3` (`4559c17e`, local `main`, no push)
Active Milestone: [docs/milestones/slice-b-elevation.md](../../milestones/slice-b-elevation.md)

## 1. Objective & Locked Decisions

Elevate the verified playable vertical slice (`4559c17e`, all 5 routes working end-to-end) from a solid prototype into a standout, atmospheric indie stealth-detective demo across all six areas identified on 2026-12-06 («мені здається можна краще»):

| Wave | Focus | Locked Choices |
| --- | --- | --- |
| **B1** | **Look, Camera, Warehouse Density, Minimal HUD & Stealth Feel** | Closer cinematic camera (`~1.28–1.35×` street, `~1.18–1.24×` warehouse with clamped follow so black cutout void disappears), consolidated whisper-light HUD (fewer perimeter islands), enriched 2D painted warehouse plate (wet tire tracks, crates/pallets, hanging plastic strip/cables, volumetric frost & amber bay spill, shadowed perimeter), true 2-step crouch-walk hero sneak cycle, softer gradient stealth vision cones with alert pulse, puddle footstep ripples, richer rain/light bounce, crisp guard turn/investigate telegraphs. |
| **B2** | **True Burner-Phone Interface & Real Deductive Reconciliation** | **Locked persona (Deus 2026-12-06):** unnamed **automated local bot/agent inside the hero’s pocket phone** — dry, short, clinical system lines and logs (zero floating hologram, zero human buddy voice like «я бачив / я чув»). Compact lock-screen notification slip + crisp phone log/chat modal on `G`. Interactive safehouse reconciliation upgraded with **shuffled extract row order + 2 plausible true decoy rows** (non-contradicting!), diagonal/crossed SVG ink links, and distinct clinical log feedback for consistent vs unrelated pairs. |
| **B3** | **Final Title Lock & Release Polish** | Dedicated naming pass stronger than `ERAS` (live title-screen mockups over the rainy Tokyo plate), final 5-route verification, fresh Ukrainian walkthrough video, and final polish pass. |

## 2. Hard Layer & Quality Rules

- Keep strict **Core → Renderer → HUD** separation (`game-core-architecture`): pure deterministic TS under `src/game/level0/episode/`, clamped `dt <= 0.05`, no `Phaser`/DOM/React in core.
- Keep `phaser3-iso-2d` discipline: read alpha masks once on `create()`, zero per-frame `getImageData`, `ADD` lighting at low alpha (`0.15–0.35`), full `prefers-reduced-motion` support, zero WebGL canvas remount on zone transitions.
- HUD rules: zero hard-coded hex colors in `src/components/level0/hud/*.css`, zero Japanese script, zero native `title` tooltips, zero slide-over side drawers or accordions, zero scroll on reconciliation/safehouse/endings at `1920×1080`, `1280×720 DPR 2 UK`, and `1180×760`.
- Keep all existing v3 saves compatible (`persistence.ts` exact-key backfill if any field is added; prefer zero schema changes in B1!).
- Zero unit tests (`AGENTS.md` §14). Every wave verified with `yarn lint`, `yarn build`, all 5 real-input `playcheck.mjs` routes, `deus-ui-taste-review` (`>= 9/10`), `grill-me-review`, fresh silent H.264 `playthrough-uk.mp4`, and live publish to `https://untagged.exmachina/review/<slug>/`.

## 3. Wave B1 Detailed Target (Active Next)

1. **Closer Cinematic Camera & Smooth Follow (`HidzuEpisodeScene.ts`):**
   - Street: lift `DEFAULT_ZOOM_OVER_FIT` from `1.12` to `~1.30` (and `MAX_ZOOM_OVER_FIT` to `~1.44`, check that top HIDZU sign & crossing sightlines stay clear, hero reads ~16–20% larger on screen with smooth damped follow instead of rigid snap).
   - Warehouse: lift indoor zoom from `1.0` to `~1.18–1.24` with smooth hero-follow clamped strictly inside the painted plate (so characters read crisp and the stark black void outside the angled walls recedes during play; Observation `O` can gently ease out to `1.0×` fit for full tactical overview!).
   - Verify `worldLabels.ts` `dpr / camera.zoom` scaling keeps labels crisp at the new zoom and `playcheck.mjs` `canvasPoint()` projects cleanly without clicking behind HUD elements.

2. **Enriched 2D Painted Warehouse Interior (`public/environment/august/warehouse/{1x,2x}/world.png`):**
   - Paint-over / img2img upgrade anchored strictly on the existing `2x/world.png` (`3172×1984`, 40° orthographic isometric) so **existing walkable polygons, occluder bounding boxes, and fixture anchor pixels remain aligned** (`entry.public`, `entry.service`, `locker.lot041`, `desk.manifest`, `panel.breaker`, `exit.emergency`, two central shelving rows).
   - Add lived-in visual richness: wet dark forklift tire tracks leading from the loading bay across concrete expansion joints, subtle damp oil/water sheen catching cooler cyan & bay amber reflections, extra low-profile wall piping/conduit/pallet staging outside walkable paths, weathered floor hazard stencils, subtle hanging translucent PVC strip curtain at the receiving arch, and a deeper shadowed architectural skirt softening the outer black cutoff.
   - Re-verify `WAREHOUSE_OCCLUDERS` alpha masks and every waypoint in `warehouseGeometry.ts` after replacing the plate.

3. **True 2-Step Crouch-Walk Sneak Cycle (`art/sprites/untagged-cast/` → `public/characters/untagged-cast/hero.png`):**
   - Generate 2 matching 40° isometric crouch-stride poses (4 directions `SW / SE / NW / NE` on `#FF00FF`, exact match to `hero-sheet-raw.jpg` & `hero-actions-sheet-raw.jpg`, `182 px` temple-matched height, `0` magenta rim/chroma pixels).
   - Pack into `hero.png` as a **7-row atlas** (`1024×1792`, `28` frames: `idle`, `strideA`, `strideB`, `crouchIdle`, `interact`, `crouchStrideA`, `crouchStrideB` — preserving existing frame indices `0..19` so nothing shifts!) and update `HERO_SPRITE_ROWS` + `HidzuEpisodeScene.ts` to cycle `[crouchStrideA, crouchIdle, crouchStrideB, crouchIdle]` while sneaking in motion (`~5.4 Hz`, grounded stride instead of single-frame bob!).

4. **Juicier Stealth Vision Cones, Wet-Street Life & Guard Telegraphs (`visionCones.ts`, `augustAtmosphere.ts`, `warehouseScenery.ts`, `HidzuEpisodeScene.ts`):**
   - **Vision cones (`visionCones.ts`):** replace sparse thin lines with soft multi-band volumetric radial/triangular gradient fill (warm subtle straw/slate in ambient patrol, sharp cool-cyan sweep on live cameras, pulsing crimson-amber wash on `suspicion > 0` / alert) + crisp softened outer arc so sightlines feel atmospheric and immediately readable in peripheral vision without garish neon.
   - **Wet-street atmosphere (`augustAtmosphere.ts`, `HidzuEpisodeScene.ts`):** subtle expanding translucent puddle ripple rings at hero & patrol boots on wet outdoor asphalt (disabled indoors & under `prefers-reduced-motion`); richer two-depth slanted rain streaks (near/far parallax alpha); subtle warm breathing amber bounce off café/kiosk puddles; gentle floating cold-air mist wisps in front of the glowing Lot 041 medical cooler indoors.
   - **Guard telegraphs:** subtle brief amber exclamation/turn glint when patrol switches to `investigate` or starts detecting (`suspicion` rising), plus cleaner subtle footstep dust/scuff pulse indoors? Keep strictly tasteful — never arcadey cartoons.

5. **Consolidated Whisper-Light HUD (`Level0RuntimeShell.tsx`, `src/components/level0/hud/*.css/.tsx`):**
   - Reduce the visual weight of **6 separate framed black rectangles** ringing the viewport down to **a calmer, sleeker editorial perimeter** (~90%+ uninterrupted rainy world canvas!):
     - **Bottom bar consolidation:** unify or visually tether the bottom-center play actions (`Observe O`, `Phone G`, `Case J` | `Menu Esc`, `Sound M`) and bottom-right tactical slots (`Shift`, `1`, `2`) into a **slimmer, lower-chrome whisper dock** (softer gradient veil / top hairline instead of heavy boxed slabs with thick competing outlines; hero paranoia stays tucked quietly bottom-left without a clunky extra card border, or one cohesive smoked bottom horizon!).
     - **Top perimeter restraint:** lighten the top-left clock (`21:12 · Дедлайн 24:00`), top-center goal line, and top-right contextual pill into borderless or single-hairline smoked overlays (drop boxy full 4-sided borders where subtle top gradient scrim + typography carries crisp WCAG AA contrast!).
   - Keep **all** existing `data-testid` hooks, `aria-pressed` states, hotkeys (`Shift`, `1`, `2`, `O`, `G`, `J`, `Esc`, `M`), zero hex colors, zero native `title`, zero Japanese script, and comfortable spacing at `1920×1080`, `1280×720 DPR 2 UK`, and `1180×760`.

## 4. Wave B2 Preview (Deferred Until B1 Gate Accepted)

- **Phone as unnamed local automated bot/agent** (Deus 2026-12-06): rewrite first-person companion lines (`«я бачив»`, `«я перевірив двічі»`, `«я все говорив»`) into crisp, dry, slightly deadpan local-device agent entries (`[КАМ-02] збіг обличчя · ім’я: порожньо`, `[ЛОГ] коробка досі в холодильнику · перевірено двічі`, etc.) preserving the 65/35 Cold Noir / Brautigan–Vonnegut irony. Re-skin `Level0HudGeorge` as a sleek compact lock-screen notification slip and `G` screen as a clean pocket-terminal log/feed view (keeping `phone.png` icon).
- **Deductive Reconciliation Board:** shuffle the HIDZU warehouse extract rows relative to Lira’s clinic receipt, add **2 plausible true/consistent decoy fields** per document (e.g. cold-chain temperature `-4 °C` / `2–8 °C`, vehicle bay code, timestamp/seal format), allow diagonal/crossed SVG Bezier links (`≠` amber for contradictions, `+` cyan for Cold Iron), and give dry automated-log feedback distinguishing *two lines that actually agree* from *two unrelated columns*.

## 5. Wave B3 Preview (Deferred Until B2 Gate Accepted)

- Dedicated final-title naming round (stronger than `ERAS`, no *Eras Tour* / strategy ambiguity) rendered across live rainy-street title-screen comparisons.
- Final end-to-end 5-route verification, walkthrough video, and `demo-0.3` / Slice B tag.
