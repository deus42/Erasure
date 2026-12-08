# Slice C — Living District Spec (`C1 → C2 → C3` → `demo-0.4`)

Date: 2026-12-08
Status: Approved by Deus (4-round visual interview locked 2026-12-08; ready for Wave C1 execution)
Baseline: `demo-0.3` (`ebaf62bd` + review-host switch `29d1af7a`, local `main`, no push; live at `https://redacted.exmachina/`)
Active Milestone: [docs/milestones/slice-c-living-district.md](../../milestones/slice-c-living-district.md)

## 1. Objective & Locked Decisions

Elevate Night 1 (`20:30–24:00`) of **REDACTED** into a living, acoustically reactive, and systemically responsive vertical showcase across **3 playable waves (`C1 → C2 → C3`)**, each gated with live builds, matched before/after proofs, and video on `https://redacted.exmachina/`:

| Wave | Focus | Locked Decisions (Deus 2026-12-07 → 2026-12-08) |
| --- | --- | --- |
| **C1** | **Living District & Two-State Café** | Two-state café terrace (warm lit window, gentle coffee steam, dedicated seated guest sprite until `22:00` → guest departs ~`21:50`, physical closed-shutter / darkened-window overlay at `22:00`); café terrace `Shift` cover + one-time in-world short grounding pause (`+5 min`, `−5` Paranoia, once before `22:00`, no modal dialogue, dry `[BIO]`/`[БІО]` phone bot log); 2–3 umbrella pedestrians walking defined sidewalk & crosswalk routes (`20:30–21:45`), dispersing cleanly off-frame by `22:00`, silent behavioral witnesses (zero dialogue buttons, zero non-observation street labels, muted registry tags in Observation `O` only); physical walking departures for Ban (`21:30`), Naila & stop commuter (`22:00`) instead of 1-frame pop-out (deferred during active dialogue); subtle in-place idle gestures for Lira, Ban, and Naila. |
| **C2** | **Full Procedural Soundscape, Cinematic Paranoia & Pause Mixer** | 100% original procedural audio via Python + FFmpeg (`art/sprites/untagged-devices/build_audio.py`, zero third-party licenses); replace raw WebAudio placeholder oscillators in `thresholdAmbience.ts` with crafted spatial loops: warm stereo café ambience fading toward `22:00` + metallic shutter-drop cue at `22:00` → curfew silence, industrial warehouse chiller & fluorescent hum cutting sharply via relay click to dead silence during the 8 s breaker blackout and spinning back up on restore; weather & umbrella acoustics (close rain-on-vinyl patter while umbrella is open outdoors, intermediate awning/shelter muffling, distant `23:30` last-train stereo pass); **noticeable cinematic Paranoia acoustics** (`Tense` `35–69` slight focus + faint pulse; `On the edge` `70–99` muffled world bus + unmistakable low pulse intensifying on trembling latch, cleanly releasing after grounding/rest while keeping alert/interception cues legible); **3 volume sliders (`Master`, `Music`, `World & FX`) shown ONLY inside the in-game pause menu (`Esc`)** — opening title screen `REDACTED` remains untouched and clean; street `Sound · M` toggle preserved. |
| **C3** | **Systemic Quarter Reactions & `demo-0.4` Release Gate** | Visible, audible, and behavioral world ripples **without changing stealth patrol/camera timings**: camera loop/wipe triggers brief civic-display lighting glitch + one-shot dry non-blocking PA resync line + Case feed entry; warehouse breaker blackout dims exterior HIDZU receiving bay signage (with brief power-return flicker if player exits during blackout); alert / emergency-exit spill makes street pedestrians hurry under cover or exit frame and speeds up the red gate beacon pulse; traced Ban state shifts gate beacon rhythm to manual-audit cadence + feed/PA notice; `On the edge` (`70+`) makes nearby walking pedestrians visibly glance back at the hero (presentation-only, `prefers-reduced-motion` compliant); full 6-route + 5-ending verification, `deus-ui-taste-review`, `grill-me-review`, fresh UK video, and `demo-0.4` gate. |

## 2. Non-Negotiable Architecture & Quality Guardrails

- **Core → Renderer → HUD separation (`game-core-architecture`):** deterministic pure TypeScript simulation for pedestrian routes, departure timelines, café terrace grounding, and systemic reaction triggers; clamped `dt <= 0.05`; zero `Phaser`/DOM/React imports in core modules.
- **Stealth fairness untouched:** 26 s patrol cycle, 9 s blind window, camera ranges, latch timings, and all 6 `playcheck.mjs` routes + 5 endings remain intact and fairly playable.
- **Zero visual or text clutter:** silent pedestrians carry zero non-observation street labels and zero talk hitboxes; café terrace pause fires directly in-world with no modal dialogue wrapper; opening `REDACTED` title screen never shows volume sliders.
- **Phaser 2D craft (`phaser3-iso-2d`):** zero per-frame `getImageData` or object allocations; seated café guest uses a dedicated seated sprite (never a standing sprite placed over a chair); closed-shutter café overlay aligns cleanly with `august/{1x,2x}/world.png` and `AUGUST_OCCLUDERS`; full `prefers-reduced-motion` compliance.
- **Audio & lifecycle discipline:** all WebAudio buses (`master`, `music`, `worldFx`) pause/resume cleanly on `visibilitychange`, persist cleanly in `localStorage` alongside mute, and dispose without node leaks across `Restart` / `Menu` / zone transitions.
- **Save compatibility:** preserve version 3 autosave compatibility (`usedGroundingActionIds` extends cleanly via `Level0GroundingActionId` union without invalidating existing v3 saves).
- **HUD CSS & locale rules:** zero hard-coded hex colors in HUD CSS, zero Japanese kanji, zero native `title` tooltips, zero slide-over side panels/accordions, strict EN/UK parity (`event.code` hotkeys).
- **Testing & governance (`AGENTS.md` §§1, 14):** zero unit tests; verify every wave via `yarn lint`, `yarn build`, all 6 `playcheck.mjs` routes, `deus-ui-taste-review` (`>= 9/10`), `grill-me-review`, fresh silent H.264 UK video, and live publish to `https://redacted.exmachina/review/<slug>/`. Never commit or push without Deus's explicit approval.

## 3. Wave C1 Technical Specification (Active First)

### 3.1 New 2D Art Assets (Antigravity `image-generator` + `build_cast.mjs`)
1. **Seated café guest sprite (`art/sprites/untagged-cast/cafe-guest-raw.jpg` → `public/characters/untagged-cast/cafe-guest.png`):**
   - 40° orthographic isometric painterly style matching `untagged-cast` (`lira`, `ban`, `commuter`), neutral nocturnal coat/mug posture **genuinely seated** at the terrace table (`SW`/`SE` seated idle + subtle sip/glance frame) plus standing-up/walking reuse or dedicated walk rows so departure around `21:50` reads smoothly.
   - Strict `#FF00FF` chroma extraction (`0` high-chroma magenta pixels, `0` magenta rim).
2. **Closed-shutter café overlay (`art/environment/cafe-closed-raw.jpg` → `public/environment/august/props/cafe-shutters-{1x,2x}.png` or clipped overlay sprite):**
   - Exact perspective alignment with the painted café storefront on `public/environment/august/2x/world.png` (`3172×1984`): lowered dark slatted security shutters over the warm ground-floor storefront window and darkened interior glass, transparent elsewhere so it composites cleanly over the existing street plate without shifting a single pixel of geometry or `cafe-awning` / `cafe-tree` occluders.
3. **1–2 umbrella pedestrian sprite sheets (`public/characters/untagged-cast/passerby-*.png` or variant sheet reusing `commuter` scale):**
   - Cohesive dark rainy-night commuter silhouettes carrying muted umbrellas (4 directions × `idle`, `strideA`, `strideB`), matching `256×256` cell / `212 px` human scale / foot `(128, 242)` and zero magenta rim.

### 3.2 Pure Core Street-Life & Terrace Grounding (`src/game/level0/`)
- **New pure module `src/game/level0/city/streetLife.ts`:**
  - Deterministic pedestrian route definitions along `cafe-pavement`, `main-road` zebra crosswalk, `stop-pavement`, and `east-pavement` — strictly avoiding `loading-apron`, `publicMouth`, `serviceMouth`, and contact interaction footprints.
  - Time-driven population state (`20:30–21:45` active loop of 2–3 walkers; `21:45–22:00` graceful exit-to-edge wind-down; `>= 22:00` zero pedestrians on street).
  - Contact departure choreography state machine: tracks `present` → `departing` (walking polyline to street exit edge) → `departed` for Ban (`21:30`), Naila (`22:00`), stop commuter (`22:00`), and café guest (`21:50`), deferring departure start while the player is actively in dialogue with that contact.
- **Café terrace grounding (`src/game/level0/city/grounding.ts`, `runtime/types.ts`, `episode/hidzuOperation.ts`, `episode/augustGeometry.ts`):**
  - Add `'grounding.cafe-terrace-pause'` to `Level0GroundingActionId` (`worldMinuteCost: 5`, `paranoiaDelta: -5`, `usesPerAttempt: 1`, available only before `22:00` while Clear and unobserved and `currentMinute + 5 < 22 * 60`).
  - Add `terrace` anchor beside the free café terrace table (`AUGUST_ANCHORS.terrace`) and ensure `cafe-tables` works reliably for `Shift` cover (`steering.ts` / `zoneRegistry.ts`).
  - Executing `terrace` runs directly in-world (no modal dialogue): triggers brief calm pause pose, advances clock by 5 minutes, relieves 5 Paranoia, marks `grounding.cafe-terrace-pause` used, and emits a short dry automated phone-bot log (`[BIO]` / `[БІО]`).
- **Scene integration (`HidzuEpisodeScene.ts`, `augustAtmosphere.ts`, `spriteManifest.ts`):**
  - Render café steam wisps (pooled graphics, disabled under curfew & `prefers-reduced-motion`), seated café guest, and smooth `22:00` shutter drop + warm café window/spill fade to cold rain.
  - Render 2–3 walking pedestrians with subtle wet-puddle foot ripples, directional shadows, local lamp tinting, and Observation-only muted registry tags (`PASSERBY · VERIFIED` / `ПЕРЕХОЖИЙ · ВЕРИФІКОВАНО` — zero dialogue interaction, zero non-observation labels).
  - Animate physical departure walks for Ban, Naila, commuter, and café guest; add subtle non-distracting idle action cycles on Lira, Ban, and Naila.

## 4. Wave C2 & C3 Preview (Deferred Until Prior Wave Gate Accepted)

- **Wave C2 (after C1 gate):** Python/FFmpeg procedural sound expansion (`cafe-ambience`, `cafe-shutter`, `warehouse-chiller`, `warehouse-power-up`, `rain-umbrella`, `train-distant`, `paranoia-pulse`), 3-bus audio mixer (`master`, `music`, `worldFx`) persisted in `localStorage`, cinematic Paranoia acoustic filter + pulse, awning/shelter rain muffling, and pause-only 3-slider controls in `Level0MainMenu.{tsx,css}`.
- **Wave C3 (after C2 gate):** systemic world reactions (camera loop/wipe display glitch + one-shot dry PA resync line, breaker blackout exterior bay light dim/flicker, alert/spill pedestrian scatter + accelerated gate beacon, traced-Ban manual-audit beacon rhythm, high-Paranoia pedestrian glances), full 6-route + 5-ending verification, `deus-ui-taste-review`, `grill-me-review`, fresh UK video, docs/Vault writeback, and `demo-0.4` local tag upon Deus sign-off.
