---
name: phaser3-iso-2d
description: >-
  Phaser 3.90 + 2D painted-plate isometric scene conventions for Untagged
  (depth sorting, alpha occlusion cutouts, camera DPR/zoom math, night lighting
  and rain blend modes, walkable polygon registration). Use when editing Phaser
  scenes, cameras, sprites, occlusion layers, lighting, rain, or 2D street
  plates under the-getaway/src/game/.
---

# Phaser 3.90 + 2D Painted-Plate Isometric Conventions (Untagged)

Pinned stack (`the-getaway/package.json`): `phaser ^3.90.0`, `vite ^6.2.0`, `typescript ~5.7.2`.
Active scene: `the-getaway/src/game/level0/scene/HidzuEpisodeScene.ts`.

## 1. 2D Plate & Alpha Occlusion Pipeline (Disco Elysium / Path A Style)

- Draw the background street plate at `depth = -10000`, `setOrigin(0)`.
- Support Retina cleanly: load `2x` plates when `window.devicePixelRatio >= 1.5`, and compute `textureScale = sourceImage.width / manifest.width` so world coordinates stay resolution-independent.
- Keep foreground occlusion to **4–6 alpha cutout layers** (café awning/tree, bus shelter canopy, guard booth, HIDZU fence, foreground corner).
- **Read alpha masks once in `create()`** into a `Uint8Array` (always from the `1x` alpha mask for consistent thresholds across DPR). Never run per-frame canvas `getImageData` or `getPixelAlpha` readbacks inside `update()`.
- Keep walkable polygons (~8–10 plain polygons) and interaction anchors in one declarative typed data module — never scatter magic world coordinates in inline `if` chains.

## 2. Grounded Actor Depth & Scale

- Anchor every standing character sprite at its feet: `setOrigin(0.5, footY)` (`237 / 256` on the grounded cast sheet).
- Sort dynamic actors strictly by projected foot Y so actors pass cleanly behind/in front of occlusion layers and each other.
- Pair every grounded actor with a soft contact ellipse shadow (`depth = actorDepth - 1`) and subtle contrast/rim readability against wet dark paving.
- Verify actor scale visually against nearby street furniture (café chairs, bollards, vending machine, bus shelter, guard booth) at both `1920x1080` and `1280x720` DPR 2.

## 3. Night Atmosphere (Lighting & Rain)

- **Warm vs cold contrast:** use lightweight radial glow sprites with `Phaser.BlendModes.ADD` at low alpha (`0.15–0.35`) for warm café spill, door lamps, and the red HIDZU gate beacon; keep overall color grading subtle (`MULTIPLY` vignette/tint zones) rather than heavy WebGL post-FX pipelines.
- **Slanted rain:** use pooled lightweight Phaser particles or tiled streaks above world/actors and below HUD labels. Always respect `window.matchMedia('(prefers-reduced-motion: reduce)').matches` by disabling or softening motion.

## 4. Camera Framing & Crisp World Labels

- Clamp camera bounds to the full plate rectangle so panning never reveals black void and never clips key landmarks (such as the HIDZU gate/sign in the upper right).
- Keep world-space prompts, callouts, and tags at constant CSS pixel size across zoom and DPR by scaling with `dpr / camera.zoom` (see `worldLabels.ts`).
- When switching to the light HUD, reserve ~90% of the viewport for the street canvas; show place callouts only on hover, proximity, or in Observation mode.

## 5. Scene Lifecycle & Verification

- Clean up keyboard listeners, pointer hooks, tweens, timers, and `AudioContext` nodes on `SHUTDOWN` / `DESTROY` so Restart from any ending never leaks listeners or doubles movement/audio.
- Before finishing any scene change:
  1. Run `yarn lint` and `yarn build` from `the-getaway/`.
  2. Run `yarn playcheck` (and `--size 1280x720 --dpr 2 --uk` for visual/HUD passes) against `http://localhost:5174`.
  3. Inspect before/after screenshots of the same spot and state.
