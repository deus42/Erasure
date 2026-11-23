---
name: game-core-architecture
description: >-
  Core-vs-renderer separation, deterministic fixed-step simulation, and
  anti-spaghetti guardrails for Untagged (the-getaway/src/game/level0/). Use
  when adding or changing gameplay mechanics, stealth/vision rules, timetables,
  paranoia tiers, dialogue/operation state, or Redux-to-Phaser boundaries.
---

# Game Core vs Renderer Architecture (Untagged)

Pinned stack (`the-getaway/package.json`): `react ^19.0.0`, `@reduxjs/toolkit ^2.6.1`, `phaser ^3.90.0`, `typescript ~5.7.2`.

## 1. Hard Layer Boundary (Core → Renderer → HUD)

Keep simulation, rendering, and UI strictly separated (adapted from `ai-game-template` + `game-arch-patterns`):

| Layer | Paths | Allowed | Forbidden |
| --- | --- | --- | --- |
| **Core (deterministic state)** | `src/game/level0/episode/`, `rpg/`, `runtime/`, `layout/` | Pure TypeScript transitions, world clock, timetable, stealth/vision math, paranoia, operation choices, endings | `Phaser` imports, DOM/window access, React imports, unseeded `Math.random()`, wall-clock `Date.now()` |
| **Renderer (Phaser scene)** | `src/game/level0/scene/`, `audio/` | Project core state into sprites, camera, overlays, sound; emit player intents via `HidzuSceneRuntime` callbacks | Duplicating quest/stealth rules, mutating Redux store directly, hidden timing hacks |
| **UI / HUD (React + CSS)** | `src/components/` | Read Redux selectors, dispatch typed actions, per-component CSS using semantic theme tokens | Simulation math, hard-coded hex colors, monolithic style blobs |

## 2. Fixed-Timestep & Human-Fairness Discipline

- **Clamp frame delta:** always clamp incoming frame `delta` (e.g., `Math.min(deltaMs, 50)`) or accumulate fixed simulation steps before advancing movement, patrol loops, extraction progress, or camera trace timers. Tab switching or frame spikes must never teleport guards through cover or collapse a stealth window.
- **Explicit timing constants:** keep reaction and stealth budgets as named, readable constants (`EXTRACTION_SECONDS`, patrol pause durations, camera suspicion rates). Never ship sub-second human stealth windows; if geometry or timing makes a route unfair for an ordinary player, stop and report the design flaw instead of papering over it in a bot script.
- **Single source of truth for the evening timetable:** UI clock labels, stage indicators, guard shift changes, and contact availability must all read from `src/game/level0/episode/eveningTimetable.ts`.

## 3. Code-Quality & Performance Guardrails

- **No deep-clone spikes in hot loops:** never call `JSON.parse(JSON.stringify(...))` inside `update()`, patrol stepping, or sightline checks. Use shallow immutable copies on hot paths and `createNextState` (Immer) only for discrete player actions.
- **Readable, declarative TypeScript:** no minified code-golf, no chained ternary walls, no magic coordinates buried inside conditionals. Put anchors, polygons, dialogue graphs, and schedules in typed data structures.
- **Keep `New Game → ending` playable on `main`:** make the smallest playable slice step and keep Restart clean.

## 4. Verification Contract

- Per `AGENTS.md` §14, **do not write or maintain unit tests** while building the Untagged vertical slice.
- Verify every gameplay change with:
  1. `yarn lint` and `yarn build` (from `the-getaway/`).
  2. Real-input `yarn playcheck` from New Game through an ending.
  3. Explicit check that the changed mechanic feels fair under ordinary keyboard/mouse input.
