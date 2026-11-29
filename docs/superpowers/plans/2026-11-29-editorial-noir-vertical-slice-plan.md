# Editorial Neo-Noir Vertical Slice — Implementation Plan

> **For agentic workers:** Execute wave-by-wave strictly inside each wave's declared **Owned Paths** (`AGENTS.md` §2 & §8). **Zero unit tests** (`AGENTS.md` §14) — verify every wave with `yarn lint`, `yarn build`, live `yarn playcheck` runs against the LaunchAgent dev server at `http://localhost:5174` (never start/stop `5174`), and visual inspection at `1920×1080` and `1280×720 DPR 2`. **Never commit or push** without Deus's explicit approval (`AGENTS.md` §1, §13); keep all git history strictly human-only.

**Goal:** Deliver the complete, cohesive **Editorial Neo-Noir** vertical slice (`demo-0.2`) from the approved specification [2026-11-29-editorial-noir-vertical-slice-design.md](../specs/2026-11-29-editorial-noir-vertical-slice-design.md): non-human cyan AR orb George, warm 2D Safehouse interior with low-pass rain & warm music, minimalist street HUD (`≥ 92%` open street, no permanent minimap), live raining street behind Main Menu, editorial lower noir dialogue band, unified Case screen (`J`/`C`), Living City as Antagonist (3 layers + Witness Description Bridge), Brautigan–Vonnegut EN/UK voice polish, and clean `hero`/`guard` Stride B legs.

**Architecture & Routing (`AGENTS.md` §2 + Vault OS T3):**
- **Wave 1 (Assets, Brand, Fonts & Tokens):** Antigravity (`image-generator` + art audit) + Codex (`gpt-6.2-astra`, `xhigh`) — disjoint files (`public/portraits/level0/george.png`, `public/environment/august/safehouse-room.png`, `art/sprites/untagged-cast/`, `src/content/brand.ts`, `index.html`, `src/main.tsx`, `src/styles/level0-tokens.css`, `src/game/level0/scene/worldLabels.ts`).
- **Wave 2 (Living City Core Simulation, Persistence, Audio & Phaser `menuPreview`):** Codex (`gpt-6.2-astra`, `xhigh`) — owns pure TS simulation, persistence, Web Audio, Phaser scene, and `Level0GameCanvas.tsx` (zero React UI/CSS edits).
- **Wave 3 (Editorial Neo-Noir UI Overhaul):** Claude Opus 5.5 (`effort: high`) — owns all `src/components/level0/**` TSX & CSS (except `Level0GameCanvas.tsx`, already aligned by Wave 2).
- **Wave 4 (Authorial EN/UK Voice Rewrite & `playcheck.mjs` Contract Sync):** Claude Opus 5.5 (`dialogueCopy.ts`, `georgeThresholdLines.ts`, `civicDisplayCopy.ts`) → Codex (`scripts/playcheck.mjs` + full 5-route automated verification & review screenshots).
- **Wave 5 (Cleanup, Cross-Model `grill-me-review` & Publication):** Codex (remove transitional CSS aliases & dead `Level0HudMap`, close stale handoff) → Antigravity (`grill-me-review` visual & diff audit) → Claude Lead (docs update + `scripts/publish-review.py` to `https://untagged.exmachina`).

**Tech Stack:** Vite, React 19, TypeScript 5.7, Redux Toolkit, Phaser 3.90, Web Audio API, Playwright (`yarn playcheck`), `@fontsource/ibm-plex-serif`, `@fontsource/onest`, `@fontsource/ibm-plex-mono`.

**Prerequisites before Wave 1 starts:**
1. Deus explicitly approves [2026-11-29-editorial-noir-vertical-slice-design.md](../specs/2026-11-29-editorial-noir-vertical-slice-design.md) and this plan.
2. Record the approved Size-L HUD/save-field decision (no bottom-right street minimap, 2D safehouse room interior, unified Case screen, backwards-compatible `livingEyesWitnessed` save field) in `docs/milestones/untagged-slice.md` (`AGENTS.md` §4) before Wave 1 code edits begin.
3. Confirm `http://localhost:5174` LaunchAgent is reachable before running `yarn playcheck` (never start/stop it).

---

## Wave 1: Assets, Brand Constant, Dual-Script Fonts & Editorial Neo-Noir Tokens

*Task 1.1 (Antigravity) and Tasks 1.2–1.3 (Codex) have 100% disjoint owned paths and can run in parallel once approved.*

### Task 1.1: Replace Human-Face `george.png` & Generate Warm 2D Safehouse Interior
- **Owner:** Antigravity (`image-generator` + visual approval)
- **Owned paths:**
  - `the-getaway/public/portraits/level0/george.png` (overwrite)
  - `the-getaway/public/environment/august/safehouse-room.png` (create)
- **Steps:**
  1. Generate a `256×256` painterly/rendered **non-human** luminous cyan AR orb / concentric optical aperture portrait on deep `#07080b` rainy charcoal ink (zero human face, eyes, hair, glasses, or silhouette), matching the floating cyan AR orb (`georgeOrbTexture.ts`). Resize/verify exact `256×256` dimensions and save to `the-getaway/public/portraits/level0/george.png`.
  2. Generate a `1920×1080` painted 2D wet-night upstairs room interior matching the August plate's painterly neo-noir texture (`art/references/get204/production-district-close-nopeople-matte-v2.png`) and save to `the-getaway/public/environment/august/safehouse-room.png`:
     - **Left:** tall rain-streaked window looking down at cool blue wet Tokyo street & neon glow.
     - **Left-center (~28% X, 68% Y):** worn armchair & quiet electric kettle on a low table (Rest hotspot).
     - **Right-center (~62% X, 60% Y):** wooden desk under a warm amber tungsten lamp with pinned paper notes/receipts (Research hotspot).
     - **Upper-right (~78% X, 46% Y):** compact matte-dark desk terminal emitting a restrained cyan light (Reconciliation hotspot).
     - Leave quiet negative space across the top `10%` and bottom `12%` for the header hairline and `1 · 2 · 3 · Esc` strip.
  3. Visually inspect both assets via `read_file` to verify zero human features on `george.png`, accurate 4-zone hotspot alignment on `safehouse-room.png`, and cohesive painterly warmth vs cold rain contrast.

### Task 1.2: Fix `hero` & `guard` Front Stride B Knock-Kneed Leg Warp
- **Owner:** Codex (`gpt-6.2-astra`, `xhigh`)
- **Owned paths:**
  - `art/sprites/untagged-cast/build_cast.mjs`
  - `the-getaway/public/characters/untagged-cast/*.png`
  - `output/review/2026-11-29-cast/cast-sheet.png`
- **Steps:**
  1. Inspect `art/sprites/untagged-cast/build_cast.mjs:140-190` (`oppositeStep`): replace the inward sinusoidal knee pinch (`4 * Math.sin(Math.PI * t) - 3 * release`) that causes knock-kneed X-shaped legs in row 2 columns 0–1 on `hero.png` and `guard.png` with clean, anatomically natural alternating stride leg offsets (matching Stride A knee/thigh separation and boot rigidity).
  2. Add a whole-frame high-chroma magenta verification check in `build_cast.mjs:275-296`: fail build if any opaque/semi-opaque pixel satisfies `Math.min(r, b) - g > 20 && g < 0.5 * Math.min(r, b)` (without falsely rejecting warm natural skin pixels).
  3. Run `node art/sprites/untagged-cast/build_cast.mjs` from `/Users/deus/Projects/The Getaway`.
  4. Verify command exits `0`, prints `0` magenta across all 7 atlases (64 frames), and let Antigravity visually inspect `hero.png`, `guard.png`, and `output/review/2026-11-29-cast/cast-sheet.png`.

### Task 1.3: Centralized `GAME_TITLE`, Dual-Script Fonts, Editorial Tokens & `worldLabels.ts` Sync
- **Owner:** Codex (`gpt-6.2-astra`, `xhigh`)
- **Owned paths:**
  - `the-getaway/src/content/brand.ts` (create)
  - `the-getaway/index.html`
  - `the-getaway/package.json` & `the-getaway/yarn.lock`
  - `the-getaway/src/main.tsx`
  - `the-getaway/src/styles/level0-tokens.css`
  - `the-getaway/src/game/level0/scene/worldLabels.ts`
- **Steps:**
  1. Create `the-getaway/src/content/brand.ts` exporting `export const GAME_TITLE = 'UNTAGGED';` (with comment noting owner can rename in one line, independent of in-world registry tag `UNTAGGED`). Sync `the-getaway/index.html` `<title>` and set `document.title = GAME_TITLE` in `main.tsx`.
  2. From `the-getaway/`, install `@fontsource/ibm-plex-serif` via `yarn add @fontsource/ibm-plex-serif`.
  3. Update `the-getaway/src/main.tsx` to import BOTH `latin` and `cyrillic` faces for:
     - `@fontsource/ibm-plex-serif/{latin,cyrillic}-{400,400-italic,500}.css`
     - `@fontsource/onest/{latin,cyrillic}-{400,500,600}.css`
     - `@fontsource/ibm-plex-mono/{latin,cyrillic}-{400,500}.css`
     Remove `@fontsource-variable/dm-sans` and `@fontsource/dm-mono` imports.
  4. Update `the-getaway/src/styles/level0-tokens.css` to the Editorial Neo-Noir palette (Spec §2.2): `--ink-void`/`--ui-bg: #07080b`, `--ink-veil`/`--ui-glass: rgba(8, 10, 14, 0.84)`, `--ui-line: rgba(236, 230, 216, 0.14)`, `--ui-line-strong: rgba(236, 230, 216, 0.28)`, `--ui-text: #ece6d8`, `--ui-text-soft: #c9c2b2`, `--ui-muted: #8b8579`, `--ui-amber: #d99b4e`, `--ui-amber-line: rgba(217, 155, 78, 0.34)`, `--ui-george: #67c3d6`, `--ui-george-line: rgba(103, 195, 214, 0.38)`, `--ui-danger: #d94e43`, `--ui-danger-line: rgba(217, 78, 67, 0.44)`, `--hud-radius: 2px`, `--ui-serif`, `--ui-font` (`'Onest'`), `--ui-mono` (`'IBM Plex Mono'`). Remove `--ui-jp`. Keep transitional aliases (`--ui-blue`, `--ui-blue-text`, `--ui-blue-line`, `--ui-button`, `--ui-button-line`, `--ui-glass-cool`, `--ui-capsule`, `--ui-capsule-line`, `--ui-par-track`) mapped to the new Editorial Neo-Noir values until Wave 5 cleanup.
  5. Sync `the-getaway/src/game/level0/scene/worldLabels.ts`: update `WORLD_LABEL_COLOR` literals to match the new charcoal/ivory/amber/cyan tokens, set `RADIUS = 2` and `CUE_RADIUS = 2`, switch `WORLD_FONT_MONO` / `WORLD_FONT_SANS` / `WORLD_FONT_LOADS` to `IBM Plex Mono` & `Onest` (Latin + Cyrillic `'Ж'`), and remove dead `WORLD_FONT_JP` and the unused 3rd JP display text line.
  6. **Wave 1 Gate:** Run `yarn lint` and `yarn build` from `the-getaway/`; verify exit `0` and zero Japanese characters in `src/`.

---

## Wave 2: Living City Antagonist, Persistence, Safehouse Audio & Phaser `menuPreview`

*Runs after Wave 1. Single owner (Codex `gpt-6.2-astra`, `xhigh`) owns pure TypeScript core simulation, persistence, Web Audio, Phaser scene, and `Level0GameCanvas.tsx`.*

- **Owned paths:**
  - `the-getaway/src/game/level0/episode/hidzuOperation.ts`
  - `the-getaway/src/game/level0/episode/hidzuNetwork.ts`
  - `the-getaway/src/game/level0/episode/hidzuEpisode.ts`
  - `the-getaway/src/game/level0/episode/hidzuKnowledge.ts`
  - `the-getaway/src/game/level0/episode/endings.ts`
  - `the-getaway/src/game/level0/runtime/persistence.ts`
  - `the-getaway/src/game/level0/runtime/safehouse.ts`
  - `the-getaway/src/game/level0/scene/civicDisplayCopy.ts`
  - `the-getaway/src/game/level0/scene/augustAtmosphere.ts`
  - `the-getaway/src/game/level0/audio/thresholdAmbience.ts`
  - `the-getaway/src/game/level0/scene/HidzuEpisodeScene.ts`
  - `the-getaway/src/components/level0/Level0GameCanvas.tsx`

### Task 2.1: Witness Description Bridge (`livingEyesWitnessed`), Save Schema & Ending Variants
1. In `hidzuOperation.ts`:
   - Add `livingEyesWitnessed: boolean` (default `false` in `createHidzuOperation`) to `HidzuOperation`.
   - Set `livingEyesWitnessed = true` on guard interception (`hidzuOperation.ts:341-349`).
   - In `observedContact` (`:121-125`), set `ep.operation.livingEyesWitnessed = true` **strictly** when `guardWatchesTerminal(ep)` is `true` (never from generic `run.surveillance.directlyObserved` or `witnessedSource ?? 'security.human'`).
   - In `interactOperation` (`:112`), filter out `'brant'` when `!level0Available('contact.brant', run.worldClock.currentMinute)` and `'naila'` when `!level0Available('contact.naila', run.worldClock.currentMinute)` so departed contacts cannot trigger ghost `[E]` dialogue on empty pavement.
2. In `hidzuNetwork.ts`:
   - Add `humanWitnessed: boolean` (`humanBreach || n.closeGuardSeconds > 0`) to `NetworkObservation` (`:61-68,167`), explicitly excluding `capturingCamera` and `needleTimer >= 2`.
3. In `hidzuEpisode.ts`:
   - Inside `stepHidzuEpisode` (`:228-320`), propagate `if (observation.humanWitnessed) ep.operation.livingEyesWitnessed = true`.
4. In `runtime/persistence.ts`:
   - Add `'livingEyesWitnessed'` to `isHidzuOperation` `hasExactKeys(...)` (`:557`) and backfill `episode.operation.livingEyesWitnessed ??= false` in `decodeEnvelope` (`:679-682`, matching `untaggedCueShown`).
5. In `episode/endings.ts`:
   - Export `level0GeorgeEndingVariant(run: Level0RunState): 'traced_to_ban' | 'chase' | 'clean'` with strict priority: `op.borrowedNameState === 'traced_to_ban'` → `'traced_to_ban'`; else `op.peakNetwork === 'pursuit' || op.interceptions > 0 || Math.max(op.peakParanoia, run.paranoia) >= 70` → `'chase'`; else `'clean'`.
   - Export `level0WitnessBridgeKey(run: Level0RunState): 'witnessed' | 'unseen'` reading `Boolean(run.hidzuEpisode?.operation?.livingEyesWitnessed)` for `success` and `bittersweet`.

### Task 2.2: Departed Map Markers, Reactive Bureaucratic Notices & Safehouse Rest Gate
1. In `hidzuKnowledge.ts`:
   - In `operationKnownMarkers` (`:40-52`), include `'brant'` only if `level0Available('contact.brant', run.worldClock.currentMinute) || op.node === 'brant'` and `'naila'` only if `level0Available('contact.naila', run.worldClock.currentMinute) || op.node === 'naila'` (automatically hiding departed contacts from both street world labels and `Level0DistrictMapSvg`).
2. In `scene/civicDisplayCopy.ts`:
   - Export `interface CityBureaucraticNotice { id: string; shortStatus: string; feedLine: string; }` and pure selector `deriveCityBureaucraticNotices(run: Level0RunState, uk: boolean): CityBureaucraticNotice[]` returning up to 4 active notices (newest/highest-priority first) per Spec §5.3:
     - Default baseline (`Curfew at 22:00`),
     - Lira's clinic fact (`Boolean(run.facts.known['fact.lira.stakes'] || run.facts.known['fact.lira.medkits_seized'])`),
     - Camera loop or log wipe (`op.cameraHistory !== 'unused' || op.borrowedNameState === 'wiped_clean'`),
     - `op.borrowedNameState === 'traced_to_ban'`,
     - Confirmed Lot 041 discrepancy (`op.events.some(e => e.id === 'cache.witnessed') || run.completion.transitValidated` — strictly NEVER unseen `op.medkits`).
   - Drive street display `index === 2` (`HIDZU · LOGISTICS`) from `deriveCityBureaucraticNotices(run, uk)[0].shortStatus` so `WorldLabel('display')` stays 2-line with zero horizontal overflow.
3. In `runtime/safehouse.ts`:
   - In `evaluateSafehouseAction` (`:145-182`), gate `actionId === 'rest'` on `run.paranoia > 0`, returning `blocked('safehouse.blocked.already_calm')` when `run.paranoia <= 0`.

### Task 2.3: Phaser Living City, `menuPreview` Persistent Canvas & Safehouse Low-Pass Rain Audio
1. In `scene/augustAtmosphere.ts`:
   - Retain sprite references for the 3 café warm spill glows (`:88-90`) and expose `setCurfewCafeDim(active: boolean)` dimming their base alpha by ~35% on `curfewActive`.
2. In `audio/thresholdAmbience.ts`:
   - Add `inSafehouse: boolean` to `AmbienceFrameInput` (`:193-200`).
   - Add an optional `filter: BiquadFilterNode | null` to `StreetLoop`; for `'rain-street'`, route `source → filter (lowpass) → gain → output`.
   - When `input.inSafehouse === true`: ramp `'rain-street'` filter frequency smoothly (`setTargetAtTime`, `0.25 s`) from `18000 Hz` → `520 Hz` at gain `0.18`; set `'drone-hum'` and `'music-tension'` to `0`; keep `'music-night'` warm & un-ducked at `0.22` (overriding generic `paused` 50% duck). Disconnect `filter` safely in `dispose()`.
3. In `scene/HidzuEpisodeScene.ts` and `components/level0/Level0GameCanvas.tsx`:
   - Update `Level0GameCanvasProps` to accept `run: Level0RunState | null`, optional `sceneRevision?: number` (default `0`), and optional `menuPreview?: boolean` (default `false`) so `Level0RuntimeShell.tsx` compiles cleanly at Wave 2 Gate (`tsc -b`) before Wave 3 wires persistent menu mode. Guard `data-player-x/y` and omit `Level0StreetMomentBanner` while `menuPreview || !run`.
   - Implement `syncRun(run: Level0RunState | null, menuPreview: boolean)` on `HidzuEpisodeScene`, invoked from `Level0GameCanvas` inside `useLayoutEffect` on `[run?.sessionId, sceneRevision, menuPreview]` AND once at the end of `HidzuEpisodeScene.create()`:
     - When entering active play or when `sceneRevision` advances (`Restart from departure`), unconditionally adopt `run.hidzuEpisode`, clear transient/ending state (`endingId`, `endingCameraReturn`, `endingCameraTarget`, `destination`, `departureRequested`, `firstTagCueUntil`) without firing `playOperationSounds` diff SFX, snap via `followHero()`, and signal `activeRunSynced = true`.
     - Gate `[data-scene-ready="true"]` strictly on `!menuPreview && sceneReady && activeRunSynced`.
   - While `menuPreview === true`:
     - Frame the café/crossing glow peacefully, animate rain, ripples, beacons, and idle NPCs; hide Hero ring, George orb, `[E]` prompts, chevrons, place labels, civic displays, vision cones, and `streetPointer` cursors; disable keyboard captures (`W/A/S/D/E/O/Arrows`) & pointer movement listeners; skip `this.publish()`, `reachedStreetDeparture`, and `this.runtime.getRun()!` gameplay branches.
   - Scheduled departures (`21:30` Ban via `level0Available('contact.brant', minute)`, `22:00` Naila via `level0Available('contact.naila', minute)`, and `22:00` Commuter via `level0Available('blend.queue', minute)` / `!curfewActive`, deferred while `operation.node` matches that contact): hide sprite, directional shadow (`this.shadows[3..5]`), interactive pointer hit area, `registryTags`, and `[E]` prompt together; apply `atmosphere.setCurfewCafeDim(run.worldClock.curfewActive)`.
   - `on_edge` (`≥ 70`) head-turning: gate tracking boolean strictly on `paranoiaTier === 'on_edge' && !this.reducedMotion` for `'commuter'`, `'ban'`, `'naila'`, and `'gate'` within `3.2` world units (`'lira'` excluded; `'gate'` clamped to `'SW'`/`'SE'`).
   - Pass `inSafehouse: !this.menuPreview && !ending && this.model.operation.node === 'safehouse'` to `thresholdAmbience.updateFrame`.
4. **Wave 2 Gate:** Run `yarn lint` and `yarn build` from `the-getaway/`; verify exit `0` (and confirm existing `yarn playcheck --route public` still passes before Wave 3 UI swaps).

---

## Wave 3: Editorial Neo-Noir UI Overhaul

*Runs after Wave 2. Single owner: Claude Opus 5.5 (`effort: high`). Owns all UI components & CSS under `the-getaway/src/components/level0/**` (excluding `Level0GameCanvas.tsx`).*

- **Owned paths:**
  - `the-getaway/src/components/level0/Level0RuntimeShell.tsx` & `.css`
  - `the-getaway/src/components/level0/Level0StreetMomentBanner.css`
  - `the-getaway/src/components/level0/hud/Level0MainMenu.tsx` & `.css`
  - `the-getaway/src/components/level0/hud/Level0TimeBar.tsx` & `.css`
  - `the-getaway/src/components/level0/hud/Level0HudGoal.tsx` & `.css`
  - `the-getaway/src/components/level0/hud/Level0StageMoment.tsx` & `.css`
  - `the-getaway/src/components/level0/hud/Level0HudStatus.tsx` & `.css`
  - `the-getaway/src/components/level0/hud/Level0HudIdentity.tsx` & `.css`
  - `the-getaway/src/components/level0/hud/Level0HudHero.tsx` & `.css`
  - `the-getaway/src/components/level0/hud/Level0HudGeorge.tsx` & `.css`
  - `the-getaway/src/components/level0/hud/Level0HudActions.tsx` & `.css`
  - `the-getaway/src/components/level0/hud/Level0DistrictMapSvg.css`
  - `the-getaway/src/components/level0/hud/Level0SafehouseScreen.tsx` & `.css`
  - `the-getaway/src/components/level0/dialogue/Level0DialogueWindow.tsx` & `.css`
  - `the-getaway/src/components/level0/HidzuEpisodeInteraction.tsx` & `.css`
  - `the-getaway/src/components/level0/Level0CharacterPanel.tsx` & `.css`
  - `the-getaway/src/components/level0/hud/Level0ReconciliationPanel.tsx` & `.css`
  - `the-getaway/src/components/level0/endings/Level0EndingScene.tsx` & `.css`
  - `the-getaway/src/components/level0/level0RpgCopy.ts` (add `safehouse.blocked.already_calm` EN/UK copy)
  - `the-getaway/src/content/levels/level0/dialogueCopy.ts` (scaffold new typed keys `menu.premise`, `ending.success.george.{clean,chase,traced_to_ban}`, `ending.bittersweet.george.{clean,chase,traced_to_ban}`, `ending.witness.{witnessed,unseen}` so Wave 3 `tsc -b` compiles cleanly; Wave 4 Task 4.1 performs the full literary rewrite)

### Task 3.1: Persistent Canvas Shell, Lifted Mute, `J`/`C` Unified Toggle & Live Main Menu
1. In `Level0RuntimeShell.tsx`:
   - Keep **one persistent** `<Level0GameCanvas run={run} sceneRevision={runtime.sceneRevision} menuPreview={menuPreview} ... />` rendered across `menu ↔ gameplay` (remove `key="${run.sessionId}:${runtime.sceneRevision}"` remounting).
   - Unmount ALL Street HUD components and gameplay overlays while `menuPreview === true` so `<Level0MainMenu />` owns the sole `[data-testid="level0-sound-toggle"]`.
   - Lift audio mute state, `'untagged-audio-muted'` `localStorage` persistence, and global `KeyM` / `M` keyboard listener out of `Level0HudActions.tsx` into `Level0RuntimeShell.tsx`; pass `muted` and `onToggleMute` to both `Level0MainMenu` and `Level0HudActions`.
   - Wire both `KeyJ` and `KeyC` (`event.code` + `event.key` for UK layout parity) to toggle `characterOpen` open AND closed (allowed on the street and when `'observation'` is the sole pause owner; blocked during active dialogue, safehouse, or endings).
   - Intercept `choice === 'dossier'` (`Level0RuntimeShell.tsx:457`) to close dialogue via `dispatch(chooseHidzuOperation('leave'))` and open the Case screen directly via `dispatch(acquireLevel0Pause('character')); setCharacterOpen(true);` (never routing through a closure-guarded helper that still sees truthy `conversation` in the same render tick).
   - Remove `Level0HudMap` import/render from the street HUD.
   - Remove `pendingSafehouseAction` confirm modal (`Level0RuntimeShell.tsx:971-1022`); execute safehouse Rest/Research directly on hotspot click or `Digit1`–`Digit3`.
2. In `Level0MainMenu.tsx` & `.css`:
   - Render left-aligned Editorial Neo-Noir gradient veil (`96deg` fading into the live raining street on the right; zero centered SaaS box, zero blue pills).
   - Read `GAME_TITLE` from `src/content/brand.ts` into `<h1 className="level0-menu__title">` and render the 1-line premise via `dialogueLine('menu.premise', ukrainian)` (scaffolded in `dialogueCopy.ts`).
   - Preserve ALL functional controls & `data-testid`s: `New game` (`level0-new-game`), `Continue` (`level0-continue`), `Restart from departure` (`level0-restart-attempt-menu` when `departureTime !== null`), `Language · UK / EN` (`level0-locale-toggle`), `retired-save-notice` (when `retiredSave`), civic notice hairline, and `Sound · M` (`level0-sound-toggle`).

### Task 3.2: Minimalist Street HUD (`≥ 92%` Open Street)
1. Move top/bottom dark edge scrims strictly onto `.level0-runtime__hud::before` and `::after` (`pointer-events: none`) so `.level0-timebar` and `.level0-hud-goal` bounding boxes stay compact and clear the HIDZU Logistics sign (`playcheck.mjs:366-369`).
2. `Level0TimeBar`: borderless tabular mono `20:30` (`level0-clock`) + amber `Deadline 24:00 · 3h 30m` (`level0-countdown`) + muted `Curfew at 22:00` (`level0-next-event`).
3. `Level0HudGoal` + `Level0StageMoment`: quiet 1-line objective with amber dot; non-blocking italic hairline stage whisper underneath (zero dim, zero pause).
4. `Level0HudStatus` + `Level0HudIdentity`: completely empty when clear/unobserved; right-edge hairline strips only when observed/pursuit or Ban log active (`level0-identity`).
5. `Level0HudHero` + `Level0HudGeorge`:
   - Frameless `44 px` Hero portrait (`data-testid="level0-character-open"`, `.level0-hud-hero`, remove `.level0-hud-hero__name`) + `2 px` hairline Paranoia track + tier label (`Calm` / `Tense` / `On the edge`).
   - Borderless George whisper (`level0-hud-george`): `36 px` non-human cyan AR orb (`portraits/level0/george.png`) + `1.5 px` left cyan hairline + 1–2 lines over soft text shadow (zero box border; fades 7 s; hidden on endings).
6. `Level0HudActions`: borderless bottom-center text strip `Observe O · George G · Case J · Menu Esc · Sound M` (`Огляд O · Джордж G · Справа J · Меню Esc · Звук M`), zero capsule frame, zero `title` attributes, `0 ms` instant keyboard triggers, pointer hover gated on `@media (hover: hover) and (pointer: fine)`.
7. `Level0StreetMomentBanner.css`: harmonize PA banner and caption from legacy `--ui-blue*` tokens / `10 px` radius to Editorial Neo-Noir tokens & `2 px` corners, and drop `.level0-street-moments__caption` to `bottom: var(--hud-gutter)` now that the bottom-right minimap is removed.

### Task 3.3: Editorial Lower Noir Dialogue Band
1. Restyle `Level0DialogueWindow.tsx` & `.css` (and `HidzuEpisodeInteraction.tsx/.css`) into the full-width lower noir band (`border-top: 1px solid` speaker-coded amber/cyan/crimson, max-width `920 px` two-column editorial grid):
   - Left (`124 px` desktop / `84 px` compact `1280×720 DPR 2`): crisp portrait (`contact_*`, `security_*`, non-human `george.png`, or hairline object emblem) + quiet tracked speaker name.
   - Right: italic physical gesture beat → warm ivory `IBM Plex Serif` spoken quote (`≤ 68ch`) → compact Hero (`You` / `Ви`) turn divider + `H · History` (using `event.code === 'KeyH'` + `event.key` for UK layout parity!) → borderless left-ruled choices (`Digit1`–`Digit9` + click) with warm amber hover wash, muted crimson locked reasons, and right-aligned mono costs **preserving the space before live-second units** (`2 s` / `3.5 s` / `2 с` / `3.5 с` per `playcheck.mjs:319`).
2. Verify zero scroll and zero top-clock overlap at `1280×720 DPR 2`.

### Task 3.4: Warm 2D Safehouse Interior, Unified Case Screen, Reconciliation & Endings
1. **`Level0SafehouseScreen.tsx` & `.css`:**
   - Full-bleed `public/environment/august/safehouse-room.png` backdrop with subtle warm vignette and top hairline (`Room above the café · Safehouse · <clock> · <tier>`).
   - **Auto-Reconciliation over room:** When `medkitsReturned && !transitValidated` and reconciliation isn't dismissed, render `Level0ReconciliationPanel` directly over the `safehouse-room.png` backdrop (`Other safehouse actions` reveals the 3 room hotspots).
   - **3 interactive room hotspots + bottom `1 · 2 · 3 · Esc` strip** (`Digit1`–`Digit3` / `Escape`, UK layout parity):
     1. Armchair & kettle (`data-testid="safehouse-rest"`, `−30 Paranoia · 20 min`, disabled cleanly when `paranoia === 0` showing `"Calm"` / `"Спокій"`),
     2. Desk notes (`data-testid="safehouse-research"`, inline quiet selection for available Research `Steady Voice` / `Terminal Craft`, `20 min`),
     3. Desk terminal (`data-testid="safehouse-terminal"`, lights cyan with Lira's receipt → opens `Level0ReconciliationPanel`; quiet disabled status before receipt).
   - `Esc` / `"Step back into the rain"` (`data-testid="safehouse-leave"`). Drop `Wait`, `Review departure`, and `Ask George`.
2. **`Level0CharacterPanel.tsx` & `.css` (Unified Case / Справа):**
   - Full-viewport smoky overlay (`rgba(7, 8, 11, 0.94)`), zero pill tabs (`[role="tab"]` count `0`), zero nested rounded cards, single header hairline + single vertical `1 px` center divider.
   - Left column: Hero `64 px` portrait, erased-record line (`Record erased 14 months ago · reason sealed`), `2 px` Paranoia track with tier consequences (`Calm · 3.5s latch` / `Tense · calm lie locked` / `On the edge · 5.5s latch`), clean hairline list of binary abilities (`Fragile` vs `Hardened`).
   - Right column: `Level0DistrictMapSvg` (with `[data-marker="hero"]` and harmonized Editorial Neo-Noir CSS tokens) beside concise evening timetable (`20:30 → 24:00`), confirmed facts (1-line bullets), and **HIDZU · Civic Feed** powered by `deriveCityBureaucraticNotices(run, ukrainian)`. Must fit with zero scroll (`scrollHeight <= clientHeight + 1`) at `1920×1080`.
3. **`Level0ReconciliationPanel.tsx` & `.css`:** Harmonize warm-paper Receipt vs cold HIDZU Extract `≠` layout to `--ink-veil`, `2 px` sharp corners, `IBM Plex Serif` headings, `--ui-amber` / `--ui-george` hairlines; keep `reconciliation-lot-receipt`, `reconciliation-lot-extract`, `safehouse-choice-validate` test IDs and zero-scroll guarantee at 1920 & 1280 DPR 2.
4. **`Level0EndingScene.tsx` & `.css`:** Editorial Neo-Noir restyle; replace inline `<GeorgeOrb />` with `48 px` `portraits/level0/george.png` cyan hairline frame; render George's playstyle-aware closing line (`dialogueLine(...)` via `level0GeorgeEndingVariant(run)`), verdict (`level0-ending-line`), Ban's fate (`level0-ending-ban`), Witness Description Bridge (`data-testid="level0-ending-witness"` guarded strictly on `ending.id === 'success' || ending.id === 'bittersweet'`), mono run summary, and borderless `1`/`2` actions with `Digit1`/`Digit2` `event.code` UK layout parity (`Level0EndingScene.tsx:68`).
5. **Wave 3 Gate:** Run `yarn lint` and `yarn build` from `the-getaway/`; verify exit `0` and zero hard-coded hex colors in component CSS.

---

## Wave 4: Authorial EN/UK Voice Polish & `playcheck.mjs` Contract Sync

*Runs sequentially: Task 4.1 (Claude Opus 5.5 prose craft) → Task 4.2 (Codex `playcheck.mjs` update + full 5-route verification).*

### Task 4.1: Brautigan–Vonnegut / Cold Noir EN + UK Dialogue & Feed Rewrite
- **Owner:** Claude Opus 5.5 (`effort: high`)
- **Owned paths:**
  - `the-getaway/src/content/levels/level0/dialogueCopy.ts`
  - `the-getaway/src/game/level0/city/georgeThresholdLines.ts`
  - `the-getaway/src/game/level0/scene/civicDisplayCopy.ts` (copy strings only, preserving Wave 2 selector API)
- **Steps:**
  1. Rewrite spoken EN & UK lines following Spec §6 (80% Cold Noir / 20% Brautigan–Vonnegut dry absurdity, zero game rules recited inside spoken quotes, ≤ 180 chars per beat, distinct tired/deadpan voices for Lira, Ban, Naila, Gate Officer, and fallible George).
  2. Add native EN + UK lines for:
     - George's 3 playstyle-aware ending debriefs (`clean`, `chase`, `traced_to_ban`) for `success` and `bittersweet`,
     - Witness Description Bridge (`witnessed` vs `unseen`),
     - All 5 cold facilities-management bureaucratic notices (`shortStatus` ≤ 30ch + `feedLine` ≤ 95ch) in `civicDisplayCopy.ts`,
     - Editorial Main Menu premise subtitle.
  3. Record in the handoff receipt whether any `playcheck.mjs`-asserted ID (`registry.firstTag`, `gate.answer.enter`, `identity.signed`, `reconcile.*`, `ending.success.line`, `ending.ban.*`) was intentionally polished so Task 4.2 syncs `playcheck.mjs` in lockstep.
  4. Verify zero Japanese kanji/kana across all edited files (`rg '[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]' the-getaway/src` empty), plus `yarn lint` & `yarn build` green.

### Task 4.2: `playcheck.mjs` Contract Sync & Full 5-Route Live Verification
- **Owner:** Codex (`gpt-6.2-astra`, `xhigh`)
- **Owned paths:**
  - `the-getaway/scripts/playcheck.mjs`
  - `output/review/2026-11-29-editorial-noir/` (verification frames)
- **Steps:**
  1. Update `the-getaway/scripts/playcheck.mjs` per Spec §9.1:
     - Read/verify `GAME_TITLE` on `document.title` and `.level0-menu__title` (`:159-160`); keep `New game` / `Нова гра` (`:165`) and `level0-restart-attempt-menu` (`:459`).
     - Assert `[data-scene-ready="true"]` is `0` during `menuPreview` and appears after clicking `New game` (`:169`) without flashing `Loading district…`.
     - Replace `.level0-hud-hero__name` check (`:170`) with asserting `[data-testid="level0-character-open"]` renders hero portrait + Paranoia meter; keep `level0-countdown` and `level0-next-event` (`:179-180`).
     - Assert `.level0-hud-map` count is `0` on the street (`:188,195`); update action bar expected labels to `['Observe O', 'George G', 'Case J', 'Menu Esc', 'Sound M']` / `['Огляд O', 'Джордж G', 'Справа J', 'Меню Esc', 'Звук M']` and check `bar.left >= hero.right + 8`.
     - Update `panelProof` (`:46-53,254-272`): enable `panelProof` assertions on `route === 'public'` for **`desktopEN` (`1920×1080 EN`)** as well as `desktopUK` and `retinaUK` (running assertions unconditionally on `route === 'public'`, gating only `capture(...)` calls on `proofDir`) so the `1920×1080` zero-scroll Case check executes in every standard run; verify BOTH `J` and `C` toggle `level0-character-panel`, containing `[data-marker="hero"]`, `[role="tab"]` count `0`, Civic Feed present, and `scrollHeight <= clientHeight + 1` at `1920×1080`.
     - Verify `safehouse-room.png` loads behind auto-opened `level0-reconciliation` (`:429-435`), `[data-testid="level0-ending-witness"]` renders on `success`, and sync any intentionally polished copy strings from Task 4.1 (`:280,290,295,431-432,438,442-454`).
  2. Run from `the-getaway/`:
     - `yarn lint`
     - `yarn build`
     - `yarn playcheck --proof-dir ../output/review/2026-11-29-editorial-noir` (all 4 routes at `1920×1080 EN`)
     - `yarn playcheck --route public --size 1280x720 --dpr 2 --uk --proof-dir ../output/review/2026-11-29-editorial-noir`
  3. Capture matched live screenshots of Main Menu (live raining street), Street HUD, Dialogue lower band (Lira + George), Warm 2D Safehouse (both 3-hotspot room & auto-reconciliation), Unified Case screen, Observation lens, and Ending scene at `1920×1080` and `1280×720 DPR 2`.

---

## Wave 5: Cleanup, Cross-Model `grill-me-review` Gate & Publication

### Task 5.1: Transitional Token & Dead Component Cleanup
- **Owner:** Codex (`gpt-6.2-astra`, `xhigh`)
- **Owned paths:**
  - `the-getaway/src/styles/level0-tokens.css`
  - `the-getaway/src/components/level0/hud/Level0HudMap.tsx` & `.css` (delete if unreferenced)
  - `output/handoff/2026-11-28-claude-to-codex-observation-lens.md` (mark `Status: superseded`)
- **Steps:**
  1. Grep `the-getaway/src/` for all 9 transitional legacy CSS aliases (`--ui-blue`, `--ui-blue-text`, `--ui-blue-line`, `--ui-button`, `--ui-button-line`, `--ui-glass-cool`, `--ui-capsule`, `--ui-capsule-line`, `--ui-par-track`) and `Level0HudMap`; remove all confirmed dead aliases and dead `Level0HudMap` files.
  2. Re-run `yarn lint`, `yarn build`, and all 5 `yarn playcheck` runs (`0` console errors, `0` kanji, `0.00 s` service dead wait).

### Task 5.2: Antigravity `grill-me-review`, Docs Sync & Review Host Publication
- **Owner:** Antigravity (`grill-me-review` quality audit) → Claude Lead (docs + publish)
- **Owned paths:**
  - `docs/milestones/untagged-slice.md`
  - `docs/game.md`
  - `output/review/2026-11-29-editorial-noir/index.html`
  - `/Users/deus/Projects/Vault-Tec/35 Context/Projects/The Getaway Current State.md`
- **Steps:**
  1. Antigravity runs full cross-model `grill-me-review` inspecting git diff + all rendered `1920×1080` and `1280×720 DPR 2` screenshots against Spec §9.2 acceptance checklist (Stride B legs, non-human cyan George orb everywhere, live raining Menu, `≥ 92%` clear Street HUD, warm 2D Safehouse, zero-scroll Unified Case, zero Japanese script, sound/audio cleanliness). Fix any P0/P1 finding before publishing.
  2. Build before/after review page `output/review/2026-11-29-editorial-noir/index.html` (`AGENTS.md` §6), run `scripts/publish-review.py 2026-11-29-editorial-noir` to `https://untagged.exmachina`, and update `docs/milestones/untagged-slice.md`, `docs/game.md`, and Vault current state.
  3. Present live `https://untagged.exmachina` build + review link to Deus for 15-minute live playtest, final `GAME_TITLE` confirmation, explicit human-only commit approval (`AGENTS.md` §13), and `demo-0.2` tag.
