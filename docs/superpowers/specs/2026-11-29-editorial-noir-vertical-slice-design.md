# Editorial Neo-Noir Vertical Slice — Design Specification

- **Date:** 2026-11-29
- **Status:** Spec-reviewed (`APPROVED`) — ready for Owner Approval
- **Author:** Antigravity (Gemini 4 Neon — Creative & Technical Director)
- **Target Milestone:** Finalize playable vertical slice (`demo-0.2`) on `https://untagged.exmachina`
- **Size-L Governance Note (`AGENTS.md` §4):** Removing the previously accepted bottom-right street minimap (`docs/milestones/untagged-slice.md`), converting the safehouse modal into a 2D room interior, merging Profile + Dossier into a single Case screen, and adding the backwards-compatible `livingEyesWitnessed` save field (`persistence.ts:557,679-682`) are Size-L HUD/save-format changes. Owner approval of this specification authorizes updating `docs/milestones/untagged-slice.md` accordingly before implementation begins.
- **Brand / Working Title vs. In-World Status:**
  - Centralize the game's display title in a single `GAME_TITLE` constant (`the-getaway/src/content/brand.ts`, initialized to `'UNTAGGED'` until Deus selects a final title in the *"Unidentified"* noir direction — e.g. `NO ENTRY`, `UNPERSON`, `UNID`, `RAIN LEDGER`).
  - `GAME_TITLE` drives `document.title` (kept synced with `the-getaway/index.html` `<title>`) and `Level0MainMenu` `<h1>` — zero hardcoded `"The Getaway"` or `"Untagged"` scattered across branding UI.
  - The in-world municipal registry status tag (`UNTAGGED` / `НЕЗАРЕЄСТРОВАНИЙ` in `dialogueCopy.ts:15,22,198`, camera-cone tags, and Observation) remains an in-world canonical status **independent of `GAME_TITLE`**, so changing the game title later never breaks narrative or camera-tag copy.

---

## 1. Core Creative Vision ("What the Game Is About")

**Premise:** Near-future noir about a person quietly erased from Tokyo's municipal registry fourteen months ago — who refuses to disappear.

**Primary Antagonist — The Living Polite City:**
There is no shouting villain or gunfight boss. The antagonist is the smoothly functioning, rain-soaked city itself: its clock, its cameras, its schedules, its queues, its automated transit announcements, and HIDZU Logistics' polite corporate paperwork that strikes a clinic off the list on a Tuesday and certifies stolen insulin as *"destroyed per procedure."*

**Emotional Loop:**
- **Cold city outside ↔ warm human refuge inside.** Wet stone, surveillance cones, and indifferent schedules press on the hero's nerves (Paranoia) until his voice breaks on a simple lie and his hands shake on a locker latch. Above the corner café sits one warm tungsten-lit room (the Safehouse) where the rain sounds muffled and no camera looks.
- **Small human cases that break real pillars of the regime.** In Case 01 (Lot 041), the player chooses between borrowing courier Ban's name at the public post (risking binding theft footage to a real person) or slipping through the timed service alley — then exposes the contradiction between Lira's paper receipt (`Lot 041 · Insulin`) and HIDZU's digital extract (`Lot 041 · Destroyed`), stripping the warehouse of self-certification.
- **Voice (80% Cold Noir / 20% Brautigan–Vonnegut Dry Absurdity):** Short, tired, deadpan human speech marked by small, slightly strange everyday details colliding with soulless bureaucratic politeness. Never "comedy", never generic cyberpunk jargon, never rules recited out loud.

---

## 2. Visual & Interaction Design System — Editorial Neo-Noir

### 2.1 Why the Current UI Must Change
The existing HUD and overlays read as a generic dark-navy SaaS dashboard (`#0f151f` rounded `12 px` cards with `#517697` borders, blue pill buttons, Jira-style profile tabs, and 6 floating boxes crowding the painterly August street). Every UI surface must feel like **editorial neo-noir cinema** laid lightly over a painted night world.

### 2.2 Semantic Color Tokens (`the-getaway/src/styles/level0-tokens.css` & `worldLabels.ts`)
All literal colors remain strictly inside `level0-tokens.css` (and its mirrored Phaser label table in `the-getaway/src/game/level0/scene/worldLabels.ts`). No hard-coded hex values in component CSS. Replace the blue SaaS palette with five intentional semantic families:

| Role | Token | Value | Usage |
| --- | --- | --- | --- |
| Deep rainy charcoal ink | `--ink-void` / `--ui-bg` | `#07080b` | Scrims, menu backing, dark frames (replaces navy `#07090e`) |
| Smoky film veil | `--ink-veil` / `--ui-glass` | `rgba(8, 10, 14, 0.84)` | Dialogue lower band, unified Case sheet, subtle scrims |
| Architectural hairlines | `--ui-line` / `--ui-line-strong` | `rgba(236, 230, 216, 0.14)` / `0.28` | `1 px` rules and left/top accents (replaces bright blue borders) |
| Warm editorial paper | `--ui-text` / `--ui-text-soft` / `--ui-muted` | `#ece6d8` / `#c9c2b2` / `#8b8579` | Spoken dialogue, titles, warm human labels |
| Tungsten lamp amber | `--ui-amber` / `--ui-amber-line` | `#d99b4e` / `rgba(217, 155, 78, 0.34)` | Deadlines, time/action costs, café/safehouse warmth, Ban log entry |
| Cold HIDZU / George cyan | `--ui-george` / `--ui-george-line` | `#67c3d6` / `rgba(103, 195, 214, 0.38)` | George AR orb, camera terminals, Observation wiring, corporate feed |
| Real danger crimson | `--ui-danger` / `--ui-danger-line` | `#d94e43` / `rgba(217, 78, 67, 0.44)` | Active pursuit, `On the edge` warning, Ban trace bound, locked-by-stress reason |

**Token Migration & Scene Sync Safety:**
- Keep temporary legacy CSS aliases (`--ui-blue`, `--ui-blue-text`, `--ui-blue-line`, `--ui-button`, `--ui-button-line`, `--ui-glass-cool`, `--ui-capsule`, `--ui-capsule-line`, `--ui-par-track`) mapped to the new Editorial Neo-Noir values in `level0-tokens.css` throughout intermediate waves so no unmigrated component ever renders broken/transparent borders or surfaces; remove unused legacy aliases in the final polish wave after verifying zero references in `src/`.
- Synchronize `WORLD_LABEL_COLOR` in `the-getaway/src/game/level0/scene/worldLabels.ts:8-26` to match the new charcoal ink (`0x07080b` / `0x080a0e`), warm ivory (`#ece6d8` / `0xece6d8`), muted stone (`#8b8579`), amber (`#d99b4e` / `0xd99b4e`), and cyan (`#67c3d6`) values, and sharpen `RADIUS` from `4` → `2` and `CUE_RADIUS` from `8` → `2`.
- Remove dead `--ui-jp` from `level0-tokens.css` and `WORLD_FONT_JP` (plus the unused 3rd JP display line) from `worldLabels.ts`.

### 2.3 Typography (EN + UK Full Latin & Cyrillic Parity)
Install `@fontsource/ibm-plex-serif` in `the-getaway/package.json` alongside existing `@fontsource/onest` and `@fontsource/ibm-plex-mono`.
- **Mandatory Dual-Script Imports (`the-getaway/src/main.tsx`):** Because `main.tsx:6-10` currently imports *only* `cyrillic-*` CSS for `Onest` and `IBM Plex Mono` (relying on `DM Sans`/`DM Mono` for Latin), update `main.tsx` to import **both `latin` and `cyrillic` subsets** for all three font families:
  - `@fontsource/ibm-plex-serif/{latin,cyrillic}-400.css`, `{latin,cyrillic}-400-italic.css`, `{latin,cyrillic}-500.css`
  - `@fontsource/onest/{latin,cyrillic}-400.css`, `{latin,cyrillic}-500.css`, `{latin,cyrillic}-600.css`
  - `@fontsource/ibm-plex-mono/{latin,cyrillic}-400.css`, `{latin,cyrillic}-500.css`
  - Remove legacy `@fontsource-variable/dm-sans` and `@fontsource/dm-mono` imports from `main.tsx` (and update `WORLD_FONT_MONO`, `WORLD_FONT_SANS`, and `WORLD_FONT_LOADS` in `worldLabels.ts:28-38` to preload `IBM Plex Mono` and `Onest` for both Latin and Cyrillic `'Ж'`).
- **Type Hierarchy:**
  - **`--ui-serif` (`'IBM Plex Serif', Georgia, serif`):** Game title, spoken dialogue lines, italic physical gestures, safehouse quiet copy, ending verdict lines. Line length capped at `≤ 68ch`, `line-height: 1.52`.
  - **`--ui-font` (`'Onest', -apple-system, 'Helvetica Neue', Arial, sans-serif`):** Concise UI labels, dialogue reply choices, objectives, confirmed facts.
  - **`--ui-mono` (`'IBM Plex Mono', ui-monospace, Menlo, monospace`, `tabular-nums`):** World clock, deadlines, time/Paranoia costs, HIDZU terminal labels, bureaucratic notices, keyboard hints.
- **Anti-slop typography rules:** No ALL-CAPS eyebrow spam above every block, no decorative middle-dot chains (`A · B · C` only where truly paired), no `→` glued to ordinary buttons, zero Japanese kanji/kana anywhere in `src/` or rendered DOM.

### 2.4 Geometry, Motion & Keyboard Contract (`emil-design-eng`)
- **Geometry:** Sharp `0–2 px` corners (`--hud-radius: 2px`). Replace outer rounded card borders with top or left `1 px` structural hairlines and soft directional edge scrims.
- **Zero animation on keyboard-initiated actions:** Toggling Observation (`O`), opening/closing Case (`J`/`C`), pressing `1–9` in dialogue, toggling Mute (`M`), and `Esc` respond instantaneously (`0 ms` entrance latency).
- **Pointer & reveal polish:**
  - Hover/active feedback gated behind `@media (hover: hover) and (pointer: fine)`; pressable elements use `140–180 ms cubic-bezier(0.23, 1, 0.32, 1)` on `transform`/`opacity`/`border-color`/`color` ONLY (never `transition: all`).
  - Subtle reveal transitions (George whisper, stage banner, safehouse crossfade) run `200–240 ms` enter, `160 ms` exit, starting from `opacity: 0; translateY(4px)` (never `scale(0)`).
  - Full `prefers-reduced-motion: reduce` support (opacity-only fades, zero transforms).
- **Ukrainian Keyboard Layout Parity (`event.code`):** Every React and Phaser keyboard shortcut listener — including `Level0RuntimeShell.tsx`, `Level0DialogueWindow.tsx:115` (`KeyH` for History), and `Level0SafehouseScreen.tsx` (`Digit1`–`Digit3`, `Escape`) — MUST match `event.code` (`KeyG`, `KeyH`, `KeyJ`, `KeyC`, `KeyM`, `KeyO`, `KeyE`, `Digit1`–`Digit9`, `Escape`) alongside `event.key`, so all shortcuts work identically under English and Ukrainian keyboard layouts.
- **Minimalism invariant:** Zero side slide-over panels, drawers, accordions, or collapsible sections.

---

## 3. George Identity Contract (Non-Negotiable)

- **George is NEVER a human face, bust, or older man.** The erroneous human-portrait `the-getaway/public/portraits/level0/george.png` must be replaced with a **256×256 painted/rendered non-human luminous cyan AR orb / concentric optical aperture** on dark nocturnal ink — cohesive with the floating in-world `georgeOrbTexture.ts` sphere.
- George's non-human orb portrait (`portraits/level0/george.png`) appears consistently across:
  1. Street whispers (`Level0HudGeorge`: `36 px` cyan hairline square, soft cyan glow, subtle pulse during pursuit).
  2. George dialogues (`Level0DialogueWindow`: `124 px` desktop / `84 px` compact with cyan hairline framing).
  3. Ending debrief card (`Level0EndingScene`: `48 px` cyan hairline frame, replacing inline `<GeorgeOrb />`).
- Keep `GeorgeOrb.tsx` SVG only for tiny inline monochrome/cyan indicator icons (e.g. `14–16 px` action bar glyph if needed) so George has one unmistakable non-human visual identity everywhere.

---

## 4. Screen-by-Screen UX & Architecture Specification

### 4.1 Main Menu (`Level0MainMenu.tsx/.css`) & Live Phaser `menuPreview` Lifecycle
- **Live raining August street directly behind the menu** — no black void, no centered SaaS modal card, no blue pill buttons.
- **Persistent Phaser Canvas (`Level0RuntimeShell.tsx` + `Level0GameCanvas.tsx` + `HidzuEpisodeScene.ts`):**
  - Keep **one persistent** `Level0GameCanvas` mounted across `menu ↔ active run` (remove the remounting `key="${run.sessionId}:${runtime.sceneRevision}"` so clicking `New game` transitions seamlessly into 20:30 with zero WebGL destruction and zero `Loading district…` flash).
  - Pass `run: Level0RunState | null`, `sceneRevision: number`, and `menuPreview: boolean` (`!run || menuOpen`) to `Level0GameCanvas`. Trigger `syncRun(run, menuPreview)` inside `useLayoutEffect` on `[run?.sessionId, sceneRevision, menuPreview]` AND once inside `HidzuEpisodeScene.create()` once the scene finishes booting: unconditionally adopt `run.hidzuEpisode`, clear transient/ending state (`endingId`, `endingCameraReturn`, `endingCameraTarget`, `destination`, `departureRequested`, `firstTagCueUntil`) without firing `playOperationSounds` diff SFX (`HidzuEpisodeScene.ts:463`), and snap the camera via `followHero()` when entering active gameplay (so `Restart from departure`, which keeps `sessionId` and increments `sceneRevision`, never inherits stale ending or camera state).
  - While `menuPreview === true`:
    - Render the wet August street plate, café/lamp warm glows, red gate beacon, slanted rain, puddle ripples, and ambient idle NPCs framed peacefully around the corner café (`camera` centered gently toward the café/crossing glow).
    - Guard all null-`run` and Redux-write surfaces: omit `Level0StreetMomentBanner` and guard `data-player-x/y` in `Level0GameCanvas.tsx:171-172,218`, and skip `this.publish()`, `reachedStreetDeparture`, and `this.runtime.getRun()!` gameplay branches in `HidzuEpisodeScene.ts:265,475,641,757` so cold load (`run === null`) and returning to menu never throw `TypeError` or overwrite Redux state.
    - Suppress ALL gameplay visuals and input: hide Hero ring, George orb, `[E]` prompts, target chevrons, place labels, civic displays, vision cones, and `streetPointer` cursors; pause clock/simulation ticks; disable Phaser keyboard captures (`W/A/S/D/E/O/Arrows`) and canvas pointer movement listeners so clicks/keys on the menu never leak into the scene.
    - **Unmount all Street HUD and gameplay overlays** while `menuPreview === true` so `Level0MainMenu` owns the sole `[data-testid="level0-sound-toggle"]` button in the DOM (preventing Playwright strict-mode duplicate-testid collisions).
    - Gate `[data-scene-ready="true"]` strictly on `!menuPreview && sceneReady && activeRunSynced` so `playcheck.mjs:169` waits accurately for the playable run after clicking `New game`.
- **Menu Layout & Preserved Actions:**
  - Left-aligned dark ink gradient (`96deg` fading cleanly into the wet raining street on the right).
  - Top hairline caption: `Tokyo · 2036 · HIDZU Block` / `Токіо · 2036 · Квартал HIDZU`.
  - Editorial serif game title (`<h1>` reading `GAME_TITLE`, class `.level0-menu__title`) + 1-line italic premise line.
  - Preserve `retiredSave` hairline notice (`retired-save-notice`) whenever an incompatible legacy save was archived.
  - Borderless left-ruled text links (with existing `data-testid` hooks preserved):
    1. `New game` / `Нова гра` (`data-testid="level0-new-game"` — keep exact sentence case matching `playcheck.mjs:165`),
    2. `Continue` / `Продовжити` + saved clock (`data-testid="level0-continue"`, shown when `save !== null`),
    3. `Restart from departure` / `Заново з виходу` + departure clock (`data-testid="level0-restart-attempt-menu"`, shown when `departureTime !== null`, required by `AGENTS.md` §9 and `playcheck.mjs:459`),
    4. `Language · UK / EN` (`data-testid="level0-locale-toggle"`).
  - Bottom hairline: HIDZU civic notice + `Sound · M` toggle (`data-testid="level0-sound-toggle"`).
  - **Lifted Mute State (`Level0RuntimeShell.tsx`):** Lift audio mute state, `localStorage` `'untagged-audio-muted'` persistence, and the `KeyM` / `M` global keyboard handler out of `Level0HudActions.tsx` into `Level0RuntimeShell.tsx` so `Sound · M` works identically on the Main Menu and live street.

### 4.2 Minimalist Street HUD (`Level0RuntimeShell.tsx` + `hud/*`)
**Goal:** `≥ 92%` unobstructed wet street canvas. Zero floating navy boxes.
- **Edge Scrims (Bounding-Box Guard):** Render subtle top and bottom darkening scrims strictly on `.level0-runtime__hud::before` and `::after` (`pointer-events: none`), NEVER expanding `.level0-timebar` or `.level0-hud-goal` bounding boxes (preserving `playcheck.mjs:366-369` HIDZU sign clearance checks).
- **Top-left (`Level0TimeBar`):** Bare tabular mono clock (`20:30`, `data-testid="level0-clock"`) with two clean borderless lines beside/below it: amber `Deadline 24:00 · 3h 30m` (`data-testid="level0-countdown"`, UK `Дедлайн 24:00 · 3 г 30 хв`) and muted `Curfew at 22:00` (`data-testid="level0-next-event"`, UK `Комендантська о 22:00`) — preserving exact `playcheck.mjs:179-180` copy contracts while eliminating the card box.
- **Top-center (`Level0HudGoal` + `Level0StageMoment`):** Quiet 1-line objective with a small amber dot (dims gently after settling; clears HIDZU sign). When an evening stage boundary triggers, `Level0StageMoment` (`data-testid="level0-stage-moment"`) glides in cleanly underneath as a non-blocking hairline italic whisper (no `.level0-stage-moment__dim`, no pause owner `'stage'`, no key swallow).
- **Top-right (`Level0HudStatus` + `Level0HudIdentity`):** **Completely empty when safe/unobserved** (`level0-observation-status` count `0`). Shows ONLY active surveillance warning (`Observed` / `Pursuit`) or active borrowed-name strip (`LOGGED AS: BAN` in amber, `TRACE ON BAN` in crimson, `LOG WIPED` muted; `data-testid="level0-identity"`) aligned strictly to the top-right gutter (`playcheck.mjs:297-308`).
- **Bottom-left (`Level0HudGeorge` + `Level0HudHero`):**
  - Frameless **`44 px` Hero portrait** (`border: 1px solid var(--ui-line-strong)`) beside a `2 px` hairline **Paranoia track** + named state (`Calm` / `Tense` / `On the edge` — `Спокій` / `Напруга` / `На межі`), removing `.level0-hud-hero__name` from the street HUD. Clicking opens unified Case screen (`J`/`C`).
  - Above it (only when George has a line, fading cleanly after 7 s, hidden during endings): borderless **George whisper** (`data-testid="level0-hud-george"`) — `36 px` non-human cyan AR orb + `1.5 px` left cyan vertical hairline + 1–2 concise lines over soft text shadow (zero outer rectangle).
- **Bottom-center (`Level0HudActions`):** Weightless borderless text strip (`Observe O · George G · Case J · Menu Esc · Sound M` / `Огляд O · Джордж G · Справа J · Меню Esc · Звук M`) over subtle bottom scrim — zero capsule frame, zero native `title` tooltips, preserving `Menu Esc` before `Sound M`.
- **Bottom-right:** **Intentionally empty.** Remove `Level0HudMap` from the live street HUD; the district schematic (`Level0DistrictMapSvg`) lives inside the unified **Case** screen (`J`/`C`) and **Observation** (`O`).

### 4.3 Editorial Lower Noir Dialogue (`Level0DialogueWindow.tsx/.css`)
- Replaces the centered rounded blue card with a **full-width lower editorial noir band** anchored cleanly at the bottom (`border-top: 1px solid` colored by speaker: amber for contacts, cyan for George/terminal, crimson for gate/interception; dark gradient backdrop letting the upper wet street breathe).
- **Two-column editorial grid (`max-width: 920px`):**
  - Left (`124 px` desktop / `84 px` compact): crisp portrait (`contact_*`, `security_*`, non-human `george.png`, or recessed hairline prop/emblem card for physical objects) + quiet tracked name below.
  - Right:
    1. Muted italic physical gesture line (1 concise visual beat).
    2. Warm ivory `IBM Plex Serif` spoken dialogue (`18–19 px` desktop / `16 px` compact, `≤ 68ch`).
    3. Compact Hero turn divider (`26–28 px` Hero portrait + `You` / `Ви` + hairline + `H · History`, toggled via `KeyH` / `h` on both EN & UK layouts).
    4. **Borderless editorial reply lines** (`1–4`, `Digit1`–`Digit9` + click): left `1 px` hairline that lights warm amber on hover with subtle `5%` ivory wash; locked replies dim cleanly with crimson reason right-aligned (`Locked · Tense`); time/Paranoia costs sit right-aligned in muted amber mono (preserving the space before units in live-second costs such as `2 s` / `3.5 s` / `2 с` / `3.5 с` per `Level0DialogueWindow.tsx:74` & `playcheck.mjs:319`, alongside minute costs such as `15 min · 20:45`). Zero chunky blue rectangles or ALL-CAPS badge boxes.
- **Compact `1280×720 DPR 2` guarantee:** Portrait stays `≥ 84×84 px`, all choices visible with zero scrolling and zero overlap with the dimmed top clock.

### 4.4 Dedicated Warm 2D Safehouse Interior (`Level0SafehouseScreen.tsx/.css`)
- **Asset:** New painted 2D room plate `the-getaway/public/environment/august/safehouse-room.png` (`1920×1080` matching the August painterly wet-night style): a cramped, quiet upstairs room above the corner café — tall rain-streaked window looking down at cool blue wet Tokyo on the left, warm tungsten desk lamp illuminating wooden desk on the right, worn armchair/kettle left-center, pinned paper notes, and compact glowing cyan desk terminal upper-right.
- **Auto-Reconciliation Invariant:** Entering the safehouse while holding Lira's clinic receipt (`medkitsReturned && !transitValidated`) **auto-opens `Level0ReconciliationPanel` directly over `safehouse-room.png`** (preserving immediate player payoff and `playcheck.mjs:429-430`). Clicking `Other safehouse actions` dismisses the reconciliation sheet and reveals the 3 warm room hotspots (where clicking hotspot #3 `Desk terminal` re-opens `Level0ReconciliationPanel`).
- **Audio Transition (`thresholdAmbience.ts` + `HidzuEpisodeScene.ts`):**
  - Add `inSafehouse: boolean` to `AmbienceFrameInput` (`thresholdAmbience.ts:193-200`), passed from `HidzuEpisodeScene.ts:484-493` as `!menuPreview && !ending && this.model.operation.node === 'safehouse'` (so crossing midnight `24:00` into `L0_FAILED` during Rest/Research immediately exits the safehouse ambience filter cleanly).
  - Insert a `BiquadFilterNode` (`type: 'lowpass'`) into the `'rain-street'` `StreetLoop` chain (`source → filter → gain → output`): `18000 Hz` on the street, smoothly ramping (`setTargetAtTime`, `0.25 s`) to `520 Hz` at gain `0.18` when `inSafehouse === true`; mute `drone-hum` and `music-tension` to `0` indoors; keep `music-night` warm and **un-ducked** at `0.22` indoors (overriding the generic `paused: true` 50% music duck). Cleanly disconnect `filter` in `dispose()`.
- **Streamlined Action Set & Removals:**
  - Remove `Wait (30m)` (`safehouse-wait`), `Review departure`, `Ask George` (available directly via `G` on the street), and the extra `pendingSafehouseAction` confirmation modal (`Level0RuntimeShell.tsx:971-1022`). Each hotspot displays its exact inline cost (`−30 Paranoia · 20 min`, `20 min`) and executes on single click or `Digit1`–`Digit3` keypress.
  - Gate `Rest` in `evaluateSafehouseAction(run, 'rest')` (`the-getaway/src/game/level0/runtime/safehouse.ts:145-182`) on `run.paranoia > 0`, returning `blocked('safehouse.blocked.already_calm')` when `paranoia === 0` so the armchair hotspot disables cleanly with `"Calm"` / `"Спокій"`.
- **Interaction Layout (Zero heavy modals):**
  - Top header hairline: `Room above the café · Safehouse` + current time + Paranoia state.
  - **3 clickable room hotspots** anchored cleanly to the room illustration (warm amber or cyan dot + left hairline label), mirrored by a quiet **`1 · 2 · 3 · Esc` bottom shortcut strip** (`Digit1`–`Digit3`, `Escape`):
    1. **Armchair & kettle — Catch your breath** (`data-testid="safehouse-rest"`, `−30 Paranoia · 20 min`, disabled when calm or unavailable).
    2. **Desk notes — Work through facts** (`data-testid="safehouse-research"`, inline quiet choice of available Research: `Steady Voice` from Ban's protocol or `Terminal Craft` from Naila's camera map — `20 min`, preserves source fact).
    3. **Desk terminal — Reconcile Lot 041** (`data-testid="safehouse-terminal"`, lights cyan once holding Lira's clinic receipt → opens `Level0ReconciliationPanel`; before holding receipt, shows quiet disabled status `"Waiting for Lot 041 receipt"`).
  - **`Esc` / "Step back into the rain"** (`data-testid="safehouse-leave"`): returns directly to the café sidewalk spawn outside.

### 4.5 Unified "Case / Справа" Screen (`Level0CharacterPanel.tsx/.css`)
- **Merge Profile (`C`) and Dossier (`J`) into ONE screen:**
  - Both `J` (`KeyJ`) and `C` (`KeyC`) toggle the same unified `Level0CharacterPanel` (`data-testid="level0-character-panel"`) open AND closed (`Escape` also closes).
  - Allowed both on the street and when `'observation'` is the only active pause owner (matching prior `J` ergonomics; blocked during dialogue, safehouse, or endings).
  - Intercept `choice === 'dossier'` in `Level0RuntimeShell.tsx:457` (from George's dialogue option `dialogueGraph.ts:320` or legacy `hidzuOperationDialogue.ts:13`) to close dialogue and open `Level0CharacterPanel` directly. Keep `'dossier'` and `'social'` in `OPERATION_NODES` (`hidzuOperation.ts` / `persistence.ts`) solely for backwards-compatible save validation.
- **Zero nested rounded SaaS cards and zero pill tabs (`[role="tab"]` count `0`):**
  - Clean full-viewport smoky overlay (`rgba(7, 8, 11, 0.94)`) with one horizontal header hairline and one vertical `1 px` center divider:
  - **Left column (Identity & Pressure):** Hero `64 px` portrait, erased-record status (`Record erased 14 months ago · reason sealed`), `2 px` Paranoia track showing exact tier consequences (`Calm · 3.5s latch` / `Tense · calm lie locked` / `On the edge · 5.5s latch`), and clean hairline-divided list of binary abilities (`Fragile` vs `Hardened`, lit / locked / researchable in safehouse).
  - **Right column (The Case & The City):** `Level0DistrictMapSvg` schematic (carrying `[data-marker="hero"]`, non-overlapping labels) alongside the concise evening timetable (`20:30 → 24:00`), confirmed facts list (1-line bullets, zero scroll at `1920×1080`, scroll-safe at `1280×720`), and the **Living City Bureaucratic Feed** (`HIDZU · Civic Feed`, reading directly from `deriveCityBureaucraticNotices`).

### 4.6 Reconciliation & Endings (`Level0ReconciliationPanel`, `Level0EndingScene`)
- **Reconciliation Panel:** Keep the proven warm-paper Clinic Receipt (`Lot 041 · Insulin`, `data-testid="reconciliation-lot-receipt"`) vs cold HIDZU Extract (`Lot 041 · Destroyed`, `data-testid="reconciliation-lot-extract"`) `≠` layout, harmonized to `--ink-veil`, `2 px` sharp corners, `IBM Plex Serif` headers, and `--ui-amber` / `--ui-george` hairlines. Must fit without scroll (`scrollHeight <= clientHeight + 1`) at both `1920` and `1280×720 DPR 2`.
- **Ending Scene:** Restyle container into Editorial Neo-Noir (no navy card), replace inline `<GeorgeOrb />` with the new `48 px` non-human cyan AR orb (`portraits/level0/george.png`), and render:
  1. **George's playstyle-aware closing line** (`level0GeorgeEndingVariant(run)` in `endings.ts` for `success` and `bittersweet`, strict deterministic priority: `'traced_to_ban'` (`op.borrowedNameState === 'traced_to_ban'`) > `'chase'` (`op.peakNetwork === 'pursuit' || op.interceptions > 0 || Math.max(op.peakParanoia, run.paranoia) >= 70`, matching `endings.ts:48,74` so resting right before reconciling never erases an earlier `On the edge` run) > `'clean'`),
  2. The ending verdict line (`data-testid="level0-ending-line"`),
  3. Ban's fate line (`data-testid="level0-ending-ban"`),
  4. **New:** The **Witness Description Bridge** line (`data-testid="level0-ending-witness"`, Section 5.4),
  5. Quiet mono run summary + borderless `1` / `2` actions (`Finish demo` / `Stay in block` or `Restart` / `Menu`).

---

## 5. Living City as Antagonist (3 Layers + Finale Bridge)

All simulation rules live cleanly in pure TypeScript (`src/game/level0/episode/` and `city/`); `HidzuEpisodeScene.ts` only projects state.

### 5.1 Layer 1 — Scheduled Departures & Night Contraction
Drive street actor presence & café lighting directly from `LEVEL0_EVENING_TIMETABLE` (`eveningTimetable.ts` / `level0Available`):
- **`21:30` (Ban leaves):** Ban vacates his corner streetlamp anchor (if learned earlier, Ban's protocol still works at the public gate until `22:00`).
- **`22:00` (Curfew contraction):** Naila and Commuter vacate the bus shelter; café warm spill dims by ~35% (retain explicit sprite handles for the 3 café glow sprites in `augustAtmosphere.ts:88-90` so `HidzuEpisodeScene` smoothly reduces their alpha on `curfewActive`); Needle quad-drone launches; curfew mood wash settles over the wet street.
- **Complete Departure Gating Invariant:** Never vanish an NPC mid-conversation (defer while `operation.node` is open for that contact). Once departed, gate ALL of the following together on `level0Available(...)`:
  1. Actor sprite visibility,
  2. Corresponding directional ground shadow (`this.shadows[3..5]`),
  3. Interactive pointer hit area (disabled so `--cursor-talk` never triggers on empty pavement),
  4. `registryTags` (hidden in Observation and camera cones),
  5. `operationKnownMarkers` (hidden on both street labels and Case schematic map),
  6. `[E]` interact prompt (`HidzuEpisodeScene.ts:636`) AND `interactOperation` (`hidzuOperation.ts:112`, preventing ghost `E` dialogue on empty pavement).

### 5.2 Layer 2 — Social Paranoia Head-Turning (`On the edge`)
- When `paranoiaTier === 'on_edge'` (`≥ 70`) AND `!this.reducedMotion`, stationary actors keyed `'commuter'`, `'ban'`, `'naila'`, and `'gate'` (`HidzuEpisodeScene.ts:36-42`) within `3.2` world units subtly orient their facing toward the passing hero (even outside the normal `2.6` greeting radius).
- **Intentional exclusions & guards:**
  - `'lira'` is intentionally excluded (warm human ally anchored in café refuge).
  - `'gate'` facing is clamped strictly to his front two quadrants (`'SW'` / `'SE'`) so he tracks the hero nervously across the apron without ever turning his back on his fixed `publicFacing` sight cone.
  - Pure renderer reaction: zero hallucinations, zero movement translation, fully disabled when `this.reducedMotion === true` (gating the tracking boolean itself so nothing snaps).

### 5.3 Layer 3 — Reactive Bureaucratic Advisories (`civicDisplayCopy.ts` & City Feed)
Add a pure selector `deriveCityBureaucraticNotices(run, locale)` returning up to 4 active structured notices (`{ id, shortStatus, feedLine }`, newest/highest-priority first) reacting **only** to confirmed ledger events (never leaking unknown secrets or unseen ghost thefts):

| # | Trigger (Confirmed Ledger Event) | `shortStatus` (Street Display #2, `≤ 30ch`) | `feedLine` (Case Civic Feed, `≤ 95ch`) |
| --- | --- | --- | --- |
| 1 | Default evening baseline | `Curfew at 22:00` | *Sector 3 · Evening pass processing operating normally. Curfew at 22:00.* |
| 2 | After Lira's clinic fact (`Boolean(run.facts.known['fact.lira.stakes'] \|\| run.facts.known['fact.lira.medkits_seized'])`) | `Clinic 04 suspended` | *Clinic 04 · Medical recipient status suspended per compliance review.* |
| 3 | After camera loop or log wipe | `Optical feed resynced` | *Sector 3 Logistics · Optical feed resynchronized. Manual gate audit enabled.* |
| 4 | After `borrowedNameState === 'traced_to_ban'` | `Shift reassignment queued` | *HIDZU Dispatch · Courier shift reassignment queued pending loading-bay review.* |
| 5 | After `cache.witnessed || completion.transitValidated` *(strictly NEVER unseen `op.medkits`)* | `Lot 041 discrepancy` | *Warehouse 04 · Lot 041 discrepancy logged. Dual-signature release protocol pending.* |

- **Two consumers, one source of truth:**
  - Street civic display `index === 2` (`HIDZU · LOGISTICS` in `civicDisplayCopy.ts`) renders `[header, topNotice.shortStatus]`, staying crisp and 2-line inside `WorldLabel('display')` with zero text overflow.
  - Unified `Level0CharacterPanel` renders all active `feedLine` entries under **HIDZU · Civic Feed** (superseding legacy `operationFeed` / `operationAdvisories` UI lists cleanly).

### 5.4 Layer 4 — Witness Description Bridge (`endings.ts`, `hidzuNetwork.ts`, `hidzuEpisode.ts`, `hidzuOperation.ts`, `persistence.ts`)
- Add `livingEyesWitnessed: boolean` (default `false`) to `HidzuOperation` (`hidzuOperation.ts:22-43`).
- **Strictly Human Observation Trigger (Zero Machine False Positives):**
  - `observeHidzuNetwork` (`hidzuNetwork.ts:61-68,167`) returns a pure `humanWitnessed: boolean` field (`humanBreach || n.closeGuardSeconds > 0`) on `NetworkObservation` — explicitly **excluding** camera-only (`capturingCamera`) and Needle-drone-only (`needleTimer >= 2`) alerts/pursuits.
  - `stepHidzuEpisode` (`hidzuEpisode.ts:228-320`) propagates `if (observation.humanWitnessed) ep.operation.livingEyesWitnessed = true`.
  - Guard interception (`hidzuOperation.ts:341-349`) sets `ep.operation.livingEyesWitnessed = true`.
  - Watched contact talk (`hidzuOperation.ts:121-125`) sets `livingEyesWitnessed = true` **only** when a live human guard has LOS (`guardWatchesTerminal(ep)` at `hidzuOperation.ts:53-56`), NEVER from generic `run.surveillance.directlyObserved` or `witnessedSource ?? 'security.human'` fallback.
- **Strict Save Schema Compatibility (`persistence.ts`):**
  - Update `isHidzuOperation` (`hasExactKeys`, `persistence.ts:557`) to include `'livingEyesWitnessed'`.
  - Backfill `episode.operation.livingEyesWitnessed ??= false` inside `decodeEnvelope` (`persistence.ts:679-682`, matching the existing `untaggedCueShown` pattern) so existing autosaves and attempt baselines upgrade cleanly without throwing or invalidating saves.
  - Automatically resets to the departure snapshot on Restart from departure via `OperationAttemptBaseline`.
- **Ending Line (`Level0EndingScene` for `success` and `bittersweet`, `data-testid="level0-ending-witness"`):**
  - `livingEyesWitnessed === true`: EN *"District security opened a physical-description file: unidentified male, dark coat, blank name field."* / UK *"Охорона кварталу відкрила орієнтування за прикметами: невідомий у темній куртці, графа імені порожня."*
  - `livingEyesWitnessed === false` (ghost run): EN *"No witness matched a face to the evening. You remain absent from the ledger."* / UK *"Жоден свідок не зв'язав обличчя з цим вечором. У відомостях тебе досі немає."*

---

## 6. Authorial Voice & Dialogue Style Guide (80% Noir / 20% Brautigan–Vonnegut)

**Reference Anchor:** Deus's October 2025 narrative sample (*coyotes, zoo during shelling, Kobayashi Maru / Maruv, llama eating cabbage leaf*) + Lira's accepted lines.

### Hard Rules for Claude Opus 5.5 Rewrite (`dialogueCopy.ts`, `georgeThresholdLines.ts`, `civicDisplayCopy.ts`)
1. **Zero game mechanics recited inside spoken quotes.** Never write *"From nine both ways in are open: the post takes deliveries until ten..."* inside Lira's mouth. Characters speak from lived habit; exact opening minutes and costs belong on mono chips and the Case timetable.
2. **Concrete strange humanity vs polite corporate euphemisms.** Pair one specific, slightly absurd real-world detail (a folded receipt crane, warm vending-machine coffee that tastes like hot copper, a scanner that beeps politely when refusing your existence) against HIDZU's calm administrative vocabulary (*compliance*, *manual review*, *reassignment*).
3. **Brevity:** Most beats are **1–2 sentences** (`≤ 180` characters per beat). No lore lectures, no thriller melodrama, no forced jokes.
4. **Character Voices:**
   - **Lira:** Exhausted precision, dark dry understatement (*"We stopped being recognized on Tuesday. Nobody sent the patients a memo."*).
   - **Ban:** Practical courier fatalism; measures trust in shifts and wet boots; knows lending his name is a real debt.
   - **Naila:** Sharp, slightly amused by HIDZU's blind spots; treats corporate infrastructure like leaky plumbing.
   - **Gate Officer:** Unnervingly polite bureaucracy — not angry, just mildly inconvenienced that you lack a row in the table.
   - **George (AR Orb):** Dry, exact, fallible — explicitly says *"I don't know"* when data is missing, never talks over another character's scene, and delivers **1 tailored playstyle comment** in `Level0EndingScene` (`traced_to_ban` > `chase` > `clean`).
5. **EN + UK Native Craft:** Write both English and Ukrainian as native literary voices with identical gameplay meaning (not stiff machine translation).
6. **Playcheck-Asserted Strings Lockstep:** `playcheck.mjs` directly asserts wording on these copy IDs: `registry.firstTag` (`:280`), `gate.answer.enter` (`:290`), `identity.signed` (`:295`), `reconcile.*` (`:431-432,438`), `ending.success.line` (`:442-444`), and `ending.ban.*` (`:449-454`). Either preserve their asserted phrases verbatim or update the corresponding `playcheck.mjs` assertions in the exact same wave.

---

## 7. Pre-Requisite Asset Hygiene (Bundled Into Wave A)

1. **Fix `hero` & `guard` Front Stride B Leg Warp (`art/sprites/untagged-cast/build_cast.mjs:140-190`):**
   - Verified pixel inspection shows all 7 atlases already pass full-frame chroma keying (`0` pixels with `min(R,B) - G > 10`), whereas `oppositeStep` (`lines 162–169`, `4 * Math.sin(Math.PI * t)`) pinches front-facing Stride B knees (`row 2, cols 0–1`) inward into knock-kneed X-shapes on both `hero.png` and `guard.png`.
   - Replace the inward sinusoidal pinch in `oppositeStep` with clean natural alternating forward/back leg separation (matching Stride A leg proportion & boot width), regenerate `hero.png`, `guard.png`, and `output/review/2026-11-29-cast/cast-sheet.png`, and keep a whole-frame chroma check (`min(R,B) - G > 20 && G < 0.5 * min(R,B) === 0` across all 64 frames — avoiding false failures on warm natural skin pixels).
2. **Replace human-face `george.png`:** Generate & pack a clean `256×256` luminous cyan non-human AR orb portrait at `the-getaway/public/portraits/level0/george.png`.
3. **Generate warm 2D Safehouse interior:** Generate & polish `the-getaway/public/environment/august/safehouse-room.png` (`1920×1080` painterly wet-night upstairs room above café: rainy window overlooking cool Tokyo on left, armchair & kettle left-center, warm tungsten desk lamp & pinned paper notes right, subtle cyan desk terminal glow upper-right — aligned to Section 4.4 hotspots).

---

## 8. Explicit Out-of-Scope Boundaries (Stay Strict for `demo-0.2`)

- No combat, weapons, inventory weight, crafting, or SPECIAL numbers.
- No procedural dialogue-tone mixer / random template assembly.
- No Case 02 location, multi-cover selector screen, or borrowed-name debt economy (Case 02+ roadmap only; the Witness Description Bridge is the sole lightweight hook).
- No new Blender 3D renders or unit tests (`AGENTS.md` §14).

---

## 9. Acceptance, `playcheck.mjs` Contract Updates & Verification Gate

### 9.1 Required `playcheck.mjs` Contract Updates (Executed in Lockstep)
Update `the-getaway/scripts/playcheck.mjs` in the same wave as the corresponding UI/copy changes:
1. **Menu & Title (`:159-160,165,169`):** Read/match `GAME_TITLE` on `document.title` and `.level0-menu__title`; keep `New game` / `Нова гра` check; verify `[data-scene-ready="true"]` stays absent during `menuPreview` and appears after clicking `New game`; keep `level0-restart-attempt-menu` verification (`:459`).
2. **Street HUD (`:170,179-196`):** Replace `.level0-hud-hero__name` check with verifying `[data-testid="level0-character-open"]` (class `.level0-hud-hero`) renders the hero portrait + Paranoia track; keep `level0-countdown` (`Deadline 24:00 · 3h 30m`) and `level0-next-event` (`Curfew at 22:00`) intact; verify `.level0-hud-map` count is `0` on the street; update action bar expected labels to `['Observe O', 'George G', 'Case J', 'Menu Esc', 'Sound M']` / `['Огляд O', 'Джордж G', 'Справа J', 'Меню Esc', 'Звук M']` and check `bar.left >= hero.right + 8`.
3. **Unified Case Panel (`:254-272`):** Update `panelProof` so both `J` and `C` toggle `level0-character-panel` open/closed, asserting `[data-marker="hero"]` (schematic map) is visible inside it, `[role="tab"]` count is `0`, and `scrollHeight <= clientHeight + 1` at `1920×1080`.
4. **Safehouse & Witness Bridge (`:429-456`):** Keep auto-opened `level0-reconciliation` check over `safehouse-room.png`, assert `[data-testid="level0-ending-witness"]` renders on `success`, and sync any intentionally polished copy strings (`:280,290,295,431-432,438,442-454`).

### 9.2 Final Verification Gate (`demo-0.2`)
The vertical slice passes final review when:
1. `yarn lint` and `yarn build` (from `the-getaway/`) exit `0`.
2. All 5 `yarn playcheck` runs (`public`, `service`, `public-wipe`, `public-trace` at `1920×1080 EN` + `public` at `1280×720 DPR 2 UK`) pass with `0` console/page errors and `0.00 s` service dead wait.
3. Visual verification confirms:
   - `0` high-chroma magenta pixels (`min(R,B) - G > 20 && G < 0.5 * min(R,B)`) across all 64 cast frames AND clean, unwarped front Stride B legs on `hero.png` and `guard.png`;
   - George appears strictly as a non-human cyan AR orb everywhere;
   - Main Menu opens over the live raining street (`menuPreview`) with zero SaaS card and zero `Loading district…` flash on `New game`;
   - Street HUD has zero permanent minimap, zero navy boxes, `≥ 92%` clear canvas, and clean Latin + Cyrillic `IBM Plex Serif` / `Onest` / `IBM Plex Mono` rendering;
   - Warm 2D Safehouse interior plays smoothly with muffled low-pass rain, un-ducked warm music, auto-reconciliation over the room, and all 3 interactive hotspots (`1–3` / `Esc`);
   - Unified Case screen (`J`/`C`) has zero pill tabs and zero scroll at `1920×1080`;
   - `0` Japanese kanji/kana in DOM or `src/`.
4. Cross-model review (`Codex` + `Opus` code audited by `Antigravity` `grill-me-review`) passes, published to `https://untagged.exmachina`, and accepted by Deus in a 15-minute live playthrough.
