# Slice E0 Beauty Jump (`7.3/10 → ≥9.0/10`) — Visual & Craft Specification

- **Date:** 2026-12-14
- **Owner:** Deus («головний критерій: КРАСИВА гра», approved 2026-12-14)
- **Director / Coordinator:** Antigravity (`Gemini 4 Neon`)
- **Team Split (Locked 2026-12-14):**
  - **`GPT-6.3 Astra xhigh`** (separate fresh child chats) — ALL 3D work (`E0-6`, `E0-7`, `E0-9` Metal captures & 60 s re-record).
  - **`Claude Opus 5.5 high`** (separate fresh child chats) — ALL non-3D work (Slice E0 git checkpoint commit, `E0-8` portrait/UI/host polish, `E0-9` blind `xhigh` visual judge & final before/after showcase publish).
- **Art Target:** [Reference 2](../../art/references/get205/kitbash-reference2-blend-concept-v1.png) — *Gamedec* Wet-Rain 3D night corner in HIDZU, Tokyo. Warm golden Kissa 08 café as undisputed focal point; cool midnight-blue KitBash Neo Tokyo urban density rising behind it; localized red glow strictly at the HIDZU barrier gate; dark, grounded, wet August street with zero blockout toys or stock dry plastic.
- **Anti-Rabbit-Hole Cap:** Maximum `≤ 2` visual polish rounds after `E0-6` + `E0-7` land; stop at `≥ 9.0/10` blind Opus `xhigh` score or after round 2 with explicit owner handoff.

---

## Baseline Gap Diagnosis (Pass 4b Blind Opus `7.3/10` + `E0-5` Critics)

What already works (NEVER break):
- Restrained motivated lighting hierarchy (warm Kissa 08 vs cool HIDZU vs local red gate glow).
- Wet asphalt, crosswalk paint, worn tactile blocks, puddles & SSR reflections (`61.1–62.3 FPS` at `2560×1440` Metal).
- Kissa 08 interior counter, cups, espresso machine, lanterns, menu board, smoked-glass bus shelter & route map.
- Pure detective-RPG loop (`6` interactables, `1,695/1,695` headless checks, `0/0/0/0` collision grid, `9.3/10` D1 UI).

Exact defects dragging the 3D corner down from `9+/10` to `7.3/10`:
1. **Blockout background architecture (`A`):** pale untextured octagonal tower and plain grey boxes behind Kissa 08 instead of dense, detailed, midnight-blue KitBash3D Neo Tokyo 2 façades (windows, AC units, balconies, recessed signs).
2. **Low-poly foliage & plain awning (`B`):** faceted low-poly planter/tree blobs and untextured flat café awning.
3. **Toy-like bus & delivery van (`C`):** pitch-black opaque windshield with zero cab interior, boxy matte body without rain specular breakup, and crushed-dark road under the bus killing reflections.
4. **Glossy curb slabs & HIDZU booth shadows (`D` + `city-layout`):** corner curb returns read like glossy black slabs; `3×` close-up shows directional shadow staircase aliasing on the HIDZU booth.
5. **Dry/plastic cast & umbrella white glare blob (`E` + `cast-motion`):** clear-vinyl umbrella canopy is near-zero roughness so lights reflect as a solid white blob over Hero's face; open-finger umbrella grip & hidden lowered umbrella; dry/plastic MPFB2 skin & fabric shading.
6. **Portrait ↔ 3D mismatch (`cast-motion` top P2):** Lira's Sumi-Ink Noir portrait shows a fair-skinned woman in a grey shirt while 3D Lira has warm brown skin, a neat dark bun, and a deep green suit; Ban's portrait shows an older weathered man in a tan jacket while 3D Ban is younger in a charcoal blazer. Both appear on screen simultaneously in every dialogue.
7. **Remaining tiny UI / Video / Host polish (`gameplay` P2s):** Phone log scrolls off `[CHECK] Bay 04 mismatch`, `Tab` lacks edge pips for off-screen East targets, Pause menu option rows sit 11 px indented vs sliders, `contact_brant.png` filename, review host lacks HTTP `206` byte-range for Safari inline MP4, and the 60 s video was recorded before the `case_ready` P1 fix.

---

## Ordered Tickets (1 Fresh Child Chat Per Task)

### Ticket 0 — Local Slice E0 Checkpoint Commit (`Opus 5.5 high`)
- Stage and commit ONLY clean Slice E0 files (`godot-app/` excluding `.godot/` and KitBash binaries/extracted textures, allowing `assets/portraits/*.png`, `scripts/play-godot.sh`, `scripts/check-kissa-capture.py`, `art/godot/`, `AGENTS.md`, `docs/milestones/slice-e0-3d-corner-proof.md`, `docs/superpowers/specs/2026-12-11-*.md`).
- Zero AI/tool attribution; NO `git push`; leave legacy `the-getaway/` edits untouched.

### `E0-6` — 3D KitBash Skyline, Alpha-Card Foliage, Wet Awning & Booth Shadows (`Astra xhigh`)
- **Owned paths:** `art/godot/export_kitbash_corner.py`, `art/godot/corner_materials.py`, `godot-app/scripts/{august.gd,kissa.gd,fixtures.gd,intersection.gd}`, `godot-app/shaders/{august_wet.gdshader,night_windows.gdshader}`, plus new foliage/awning shader or texture helper under `godot-app/shaders/` & `godot-app/scripts/`.
- **Requirements:**
  1. Replace the untextured octagonal tower and plain grey background blocks behind Kissa 08 with rich **KitBash3D Neo Tokyo 2** textured façades (`KB3D_NTT_*` PBR maps, lit/unlit window grids, AC condenser units, balcony rails, subtle signage silhouettes) falling into cool midnight-blue atmospheric depth matching Reference 2 — never competing with Kissa 08's warm focal dominance.
  2. Replace faceted low-poly tree and planter leaves with **layered alpha-card / leaf-cluster foliage** (dark wet August green, organic silhouette, zero polygonal blobs).
  3. Add subtle woven-canvas ribbing, wet water-line darkening, and drip-edge specular breakup to the Kissa 08 awning; convert glossy black corner curb returns to weathered wet stone/granite kerb matching the adjacent sidewalk kerbs.
  4. Eliminate directional shadow staircase aliasing on the HIDZU booth (`3×` close-up clean via cascade splits, shadow bias/normal bias, and soft PCF) while preserving `≥ 60 FPS` at `2560×1440` Metal and `0/0/0/0` collision grid.
- **Done when:** `ground.gd` (`QA OK`), `qa_collision_grid.gd` (`0/0/0/0`), `references.gd` (`3/3`), and fresh Metal 1440p captures (`overview`, `cafe_3x`, `gate_3x`) pass with `≥ 60 FPS`, `0` windows, `0` errors, `0` leaks.

### `E0-7` — 3D Hero Vehicles (Glass & Cab Interior) + Cast Wetness, Umbrella Roughness & Grip (`Astra xhigh`)
- **Owned paths:** `art/godot/export_cast_glb.py`, `godot-app/scripts/{player_controller.gd,npc_controller.gd,fixtures.gd}`, `godot-app/shaders/wet_body.gdshader`, `godot-app/scenes/hero.tscn` (visual props/materials only — preserve collision radius & nav behavior).
- **Requirements:**
  1. **Bus & HIDZU/04 Delivery Van:** Replace pitch-black opaque windshields with dark wet semi-transparent tinted glass over a modeled/assembled dark cab interior (steering wheel, dash glow/silhouette, driver seat headrests) + subtle rain micro-beading / wet specular breakup on painted panels + clean subtle under-chassis bounce/reflection on the wet asphalt beneath the bus so it sits grounded in the street rather than floating in a black hole.
  2. **Clear-Vinyl Umbrella (`1`):** Raise clear-vinyl canopy roughness to `0.15–0.22` (with fine wet raindrop normal/roughness breakup and subtle edge rim fresnel) to completely eliminate the solid white specular blob over Hero's face at both `1×` and `3×` zoom; tighten hand-grip orientation & arm carry angle so the canopy centers naturally over Hero's head while walking; when lowered (`1`), either carry closed at Hero's side or cleanly stow without popping artifacts.
  3. **3D Cast Material & Rim Polish (Hero, Lira, Ban):** Soften plasticky skin specularity (higher matte-organic skin roughness + subtle warm/cool motivated rim), add rain-darkened shoulder/collar wetness gradient on coats/jackets (`wet_body.gdshader`), and eliminate trouser moiré at `3×` zoom.
- **Done when:** All 4 `3×` Metal close-ups (`lira_cafe`, `bus_shelter`, `van_manifest`, `ban_gate`) + `overview` pass with grounded feet, zero umbrella glare blob, readable vehicle cabs, `≥ 60 FPS` at 1440p, `0/0/0/0` collision grid, `0` windows/errors/leaks.

### `E0-8` — Lira & Ban Portrait↔3D Alignment + UI/Host Polish (`Opus 5.5 high` + Neon art portraits)
- **Owned paths:** `godot-app/assets/portraits/`, `godot-app/scripts/dialogue_store.gd`, `godot-app/ui/corner_hud.gd`, `output/e0-4/check_ui_store_audio.gd`, and review-host Range-request fix (only if isolated & safe).
- **Requirements:**
  1. Generate & integrate matched **Sumi-Ink Noir 256×256 portraits** for Lira (warm brown skin, neat dark bun, deep green tailored jacket/suit, warm Kissa amber rim) and Ban (younger lean face, dark hair, charcoal blazer, cool HIDZU blue/red rim) matching their exact 3D MPFB2 models; rename `contact_brant.png` → `contact_ban.png` cleanly.
  2. **Phone pinned deduction row:** Keep `[CHECK] Bay 04 mismatch` visible once discovered while showing the latest 3 activity rows (`4` rows total, zero scroll).
  3. **Pause menu alignment:** Align `M Вимкнути звук` and `Мова` rows cleanly with the slider left edge (`0 px` indent offset).
  4. **`Tab` subtle edge direction chevrons:** While `Tab` is active, show restrained 1-line edge-clamped directional pips (amber for off-screen NPCs, cyan for off-screen clues) so players at spawn immediately sense East-side targets without cluttering default exploration (`98.5%` clear viewport unchanged when `Tab` is off).
  5. **Review host HTTP `206`:** If owned local server script is simple Python `SimpleHTTPRequestHandler`, add clean `Range` header (`206 Partial Content`) support (tested without breaking static routes) so Safari/iOS plays MP4 inline cleanly.
- **Done when:** `check_ui_store_audio.gd` passes (`1,700+` assertions, `0` failures/errors/warnings/leaks) and updated dialogue/phone/tab/pause Metal frames pass Neon's `deus-ui-taste-review ≥ 9.0/10`.

### `E0-9` — Blind `≥9.0/10` Beauty Gate, Fresh 60 s Video & Before/After Showcase (`Astra xhigh` + Blind `Opus 5.5 xhigh` + `Opus 5.5 high`)
- **Requirements:**
  1. **Astra (`xhigh`)** updates `playcheck_e0.gd:422` comment, runs the full Metal QA suite (`playcheck_e0.gd`), captures fresh matched 1440p frames (`overview`, `hero`, `explore`, `tab`, `dialogue_lira`, `dialogue_ban_en`, `phone`, `pause`), 4× `3×` close-ups, and a **brand-new 60 s playthrough video** reflecting both the 9/10 visual jump and the fixed `case_ready` Phone log order (`≥ 60 FPS` 1440p, `0/0/0/0`, `0` windows/errors/leaks).
  2. **Blind `Opus 5.5 xhigh` Visual Judge** (zero-history fresh chat) scores the new 5 matched 1440p views against Reference 2 (`A`–`E` rubric, same apples-to-apples rubric as Pass 2 `6.8` and Pass 4b `7.3`) targeting **`≥ 9.0 / 10`**. (If `< 9.0`, at most 1 targeted Astra polish round under the anti-rabbit-hole cap.)
  3. **Neon** verifies `deus-ui-taste-review ≥ 9.0/10` on refreshed UI/portrait shots and runs final `grill-me-review`.
  4. **`Opus 5.5 high`** publishes matched Before/After (`Pass 4b 7.3/10` → `Beauty 9/10`) gallery + fresh 60 s video to `https://redacted.exmachina/review/2026-12-14-slice-e0-beauty-9/`.
