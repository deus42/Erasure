# Slice A — Full Vertical Slice Design Spec (`A0 → A1 → A2 → A3`)

Date: 2026-12-02  
Status: Approved by Deus (`all recommended` on Q1–Q5)  
Baseline: `demo-0.2` (`e82ac696`)  
Active Milestone: [docs/milestones/slice-a-vertical.md](../../milestones/slice-a-vertical.md)

## 1. Objective & Locked Decisions (Q1–Q5)

Upgrade the playable HIDZU evening (`demo-0.2`) from a clickable street diorama into a tactile stealth-detective vertical slice worthy of public demo release, preserving strict **Core → Renderer → HUD** boundaries (`game-core-architecture`) and the August wet-Tokyo painterly aesthetic (`phaser3-iso-2d`).

| ID | Decision | Locked Choice |
| --- | --- | --- |
| **Q1** | `A0` baseline checkpoint | Commit the 24 verified `demo-0.2` files locally (`e82ac696`, human-only, no push) and tag `demo-0.2` before editing Slice A code. *(Done)* |
| **Q2** | Movement model | **Option A:** direct click-to-move (no A* pathfinding) + smooth polygon corner-sliding (`moveWithPolygonSlide`) + Sneak (`Shift`) + Tactical Cover (`inCover`). |
| **Q3** | `A2` Warehouse space | Dedicated 2D painted 40° isometric interior scene for **HIDZU Warehouse · Receiving Section** with 2 entrances (public gate → lit bay; service hatch → dark shelving corridor) + one-way emergency exit. |
| **Q4** | Tactical trio (`A1` + `A3`) | `1` Clear Umbrella (blocks overhead cameras outdoors, not living guards up close; auto-folds indoors & during latch/terminal), `2` Distraction (token toss outdoors / breaker switch indoors; patrol investigates 7 s), + Interactive 2-contradiction Reconciliation board (+ Cold Iron bonus link) in safehouse. |
| **Q5** | Final game title (`brand.ts`) | Keep working title `UNTAGGED` through `A1` and `A2`; pick and lock final replacement in `A3`. |

## 2. Architecture & Save Compatibility

- **Core (`src/game/level0/episode/`, `runtime/`, `rpg/`):** pure deterministic TypeScript, zero `Phaser`/DOM/React imports, clamped `dt <= 0.05`.
- **Renderer (`src/game/level0/scene/`, `audio/`):** projects core state into sprites, cones, pointers, occluders, and audio; emits typed player intents via `HidzuSceneRuntime`.
- **HUD (`src/components/level0/`):** React + per-component CSS using semantic tokens (`level0-tokens.css`), zero hard-coded hex colors, zero Japanese script, zero native `title` tooltips.
- **Persistence (`persistence.ts`, Schema v3 backfill):** new fields (`HidzuEpisodeState.tactical`, and in `A2` `zone`/`warehouseState`) backfill cleanly inside `decodeEnvelope()` so existing `demo-0.2` saves load without breaking.

## 3. Stage A1 — Tactile Movement, Sneak, Cover, Umbrella & Token Distraction

### 3.1 Core Module: `src/game/level0/episode/steering.ts` (NEW, pure TS)

```ts
export type PlayerStance = 'walk' | 'sneak';

export interface ActiveDistraction {
  position: WorldPoint;
  remaining: number;
  radius: number;
  source: 'token' | 'breaker';
}

export interface TacticalState {
  stance: PlayerStance;
  inCover: boolean;
  umbrellaOwned: boolean;
  umbrellaOpen: boolean;
  distractionsLeft: number;      // starts at 3; refills to 3 on entering safehouse
  distractionCooldown: number;   // 2.5 s cooldown after throw
  activeDistraction: ActiveDistraction | null;
}
```

- **Movement constants:**
  - `MOVE_SPEED = { walk: 3.4, sneak: 2.0 }`
  - `UMBRELLA_SPEED_FACTOR = 0.82`
  - `INITIAL_DISTRACTIONS = 3`
  - `DISTRACTION_DURATION_SECONDS = 7.0`
  - `DISTRACTION_COOLDOWN_SECONDS = 2.5`
  - `DISTRACTION_VISUAL_RADIUS = 3.2`
  - `DISTRACTION_HEARING_RANGE = 6.5`
  - `MAX_THROW_RANGE = 5.5`
  - `COVER_EDGE_DISTANCE = 0.65`
  - `SNEAK_SIGHT_RANGE = 4.8`
  - `COVER_SIGHT_RANGE = 3.2`
  - `SNEAK_CONCERN_FACTOR = 0.75`
  - `GUARD_INVESTIGATE_SPEED = 1.05`
- **`moveWithPolygonSlide(origin, velocity, stepDistance, canStand, polygons)`:**
  1. Test direct step `origin + velocity * stepDistance`. If `canStand`, return it.
  2. Otherwise gather unit edge tangents from nearby `polygons` (`AUGUST_FOOTPRINTS` + `AUGUST_STREETS`, edge distance `<= 1.2`) plus cardinal fallbacks `(1,0)` and `(0,1)`.
  3. For each tangent `t` with `|dot(velocity, t)| > 0.15`, project `proj = dot * stepDistance` and test `origin + t * proj` (and `0.5 * proj` if needed).
  4. Return the walkable candidate maximizing forward progress `(candidate - origin) · velocity`, else `origin`.
  - No A* pathfinding, no corner clipping, strictly enforces `canStand` (gate/service mouth locks intact).
- **`isPointInTacticalCover(player, stance, observers, sightDistanceFn)`:**
  - Returns `false` if `stance !== 'sneak'`.
  - Checks whether `inAlleyCover(player)` OR distance to any tactical cover footprint (`guard-booth`, `blue-kiosk`, `shelter`, `cafe-tables`, `west-fence`, `east-fence`) is `<= COVER_EDGE_DISTANCE`.
  - Requires either blocked LOS from an observer OR standing on the far side of that cover polygon from the nearest observer (`dot(player - center, observer - center) < 0.15`).

### 3.2 Stealth Rules (`hidzuEpisode.ts`, `hidzuNetwork.ts`, `hidzuOperation.ts`)

- **Sneak & Cover:**
  - Guard `effectiveSightRange = stance === 'sneak' ? (inCover ? 3.2 : 4.8) : 6.4`.
  - In `observeHidzuNetwork`, `concern` accumulation rate multiplies by `0.75` when `stance === 'sneak'`.
  - In alert recovery (`suspicion > 0`), `covered` accepts `tactical.inCover` alongside `inAlleyCover(p)` and `blending`.
- **Clear Umbrella (`1`):**
  - Starts owned (`umbrellaOwned: true`, `umbrellaOpen: false`).
  - Auto-folds (`umbrellaOpen = false`) on locker extraction start, terminal access start, or entering safehouse.
  - While `umbrellaOpen && !handling && !usingTerminal`, fixed overhead `LOGISTICS_CAMERAS` cannot read the hero's face/tag (`cameras = []` in `observeHidzuNetwork` and hero camera-triggered registry tag stays hidden unless Observation is active).
  - Living guards (`patrol`, `fixedGuard`) and the Needle drone are **unaffected** by the clear umbrella — close guards still intercept empty tags in `1.4 s`.
- **Token Distraction (`2`):**
  - Target must be within `MAX_THROW_RANGE = 5.5` of player and walkable (`episodeWalkable(target, 0.15, true, true)`).
  - Spawns `activeDistraction = { position: target, remaining: 7.0, radius: 3.2, source: 'token' }`, decrements `distractionsLeft`, sets `distractionCooldown = 2.5`.
  - Patrol reaction (when `suspicion <= 65` and `distance(guardPosition, target) <= 6.5`): sets `security.mode = 'investigate'`, `security.lastSeen = nearestWalkableApronTarget` (clamped/resolved so `persistence.ts` invariants hold and `moveGuard` walks briskly at `1.05 u/s` with polygon sliding), `security.searchRemaining = 7.0`, without raising `suspicion`.
  - **Crucial state machine fix:** `security.searchRemaining` ticks down while `security.mode === 'investigate'` **even when `suspicion === 0`**, transitioning cleanly to `security.mode = 'return'` and back to `'patrol'` when `searchRemaining === 0`. If the guard spots the hero during investigation, normal `noticed` logic overrides immediately.
  - Entering safehouse refills `distractionsLeft` back to `3`.

### 3.3 Scene & Audio Feedback (`HidzuEpisodeScene.ts`, `streetPointer.ts`, `augustScenery.ts`, `audioCues.ts`)

- **Umbrella visual:** painted translucent 2× RGBA sprite `public/environment/august/props/umbrella.png` positioned above the hero's head/shoulder when `umbrellaOpen === true` (`depth = hero.depth + 0.2`), softly bobbing with walk stride and glistening slightly in rain.
- **Sneak & Cover visual:** temporary crisp crouch silhouette drop (`scaleY * 0.90` until A3 dedicated crouch frames) + quieter/slower wet footsteps (`580 ms` interval, `0.11` volume vs `410 ms` / `0.22` walk) + subtle diegetic cover indicator near hero (`В УКРИТТІ` / `IN COVER`) when `tactical.inCover`.
- **Token Aim & Throw:**
  - `2` toggles aim mode (`aimingDistraction`). `Esc`, `Right-click`, or pressing `2` again cancels aim mode (and `Esc` cancels aim mode before opening Main Menu!).
  - `StreetPointer` renders parabolic dashed arc, ground target reticle, and translucent amber acoustic ring (`radius 3.2` world units projected to plate ellipse) while aiming; left-click executes throw.
  - On throw: expanding amber sound rings at impact point for `activeDistraction.remaining`, plus a crisp amber `?` overhead badge on the patrol guard while `security.mode === 'investigate' && suspicion === 0`.
- **Audio (`public/audio/level0/`):** synthesize lightweight `umbrella-open.mp3` and `token-clink.mp3` (plus `guard-hmm.mp3` optional cue) and wire in `audioCues.ts` so `1` and `2` feel tactile right in A1.

### 3.4 HUD (`Level0HudTactical.tsx`/`.css` + `Level0RuntimeShell.tsx`)

- **Bottom-right Tactical Bar (`Level0HudTactical`):** symmetrical to bottom-left Hero card (`48 px`) and bottom-center Actions dock (`44 px`), sitting at `bottom: calc(var(--hud-gutter) + 2px); right: var(--hud-gutter)` with height `44 px`, smoked-glass plate (`color-mix(in srgb, var(--ink-void) 78%, transparent)` + `1px solid var(--ui-line)`), zero hard-coded hex colors, zero native `title` tooltips:
  - `[Shift]` **Тихо / Sneak** (switches label to **В укритті / In cover** with amber/cyan tint when `tactical.inCover`, `aria-pressed={sneak}`, `data-testid="level0-tactical-sneak"`).
  - `[1]` **Парасолька / Umbrella** (`aria-pressed={umbrellaOpen}`, cyan active wash, `data-testid="level0-tactical-umbrella"`).
  - `[2]` **Жетон · N / Token · N** (`aria-pressed={aimingDistraction}`, amber aim highlight, shows remaining count `0–3`, disabled when `0` or on cooldown, `data-testid="level0-tactical-distract"`).
- **Clearance guarantee:** bottom-center `.level0-hud-actions` keeps its exact 5 buttons (`Observe O`, `George G`, `Case J` | `Menu Esc`, `Sound M`) and never collides with either `.level0-hud-hero` (left) or `.level0-hud-tactical` (right) at `1920×1080`, `1280×720 DPR 2 UK`, or `1180×760`.
- **Hotkeys (only when street exploration is active — never during menu, Case, dialogue, safehouse, Observation, or endings):**
  - `Shift` (standalone tap, `!event.repeat`) → toggles `sneak`
  - `1` (`Digit1`) → toggles `umbrellaOpen`
  - `2` (`Digit2`) → toggles token aim mode
  - `Escape` → cancels token aim mode first before opening Menu

## 4. Stage A2 — Dedicated 2D Isometric HIDZU Warehouse Interior + Visual Clarity Pass

*Expanded 2026-12-03 after Deus's A1 playtest & AI-gamer walkthrough review («ми йдемо в якийсь кут, там нічо не видно і шось тикаємо, не наглядно» → Option 1 approved).*

### 4.1 Full-Screen Warehouse Arena (`public/environment/august/warehouse/`)
- 2× painted 40° isometric interior plate (`1x/world.png` `1586×992`, `2x/world.png` `3172×1984`, `manifest.json` matching `humanHeightPx = 74` and the same 40° projection basis as the street) so the infiltration climax fills the whole viewport with crisp human scale and generous stealth maneuver space instead of an 8% corner of the street plate.
- Distinct visual zones: lit public receiving bay (lower-right), dark technical entry corridor behind shelving (upper-left), two tall industrial shelving rows providing clean `inCover` sightline breaks and occluders (`WAREHOUSE_OCCLUDERS`), illuminated cold-storage medical cooler holding clearly visible **Lot 041 Insulin** (`locker.lot041`), separate **Cold Iron manifest desk** (`desk.manifest`), west-wall **electrical breaker panel** (`panel.breaker`), and a marked one-way **emergency exit** (`exit.emergency`) back to the street service alley.
- `zoneRegistry.ts` (`EpisodeZoneId = 'street' | 'warehouse'`) + `warehouseGeometry.ts` implementing the shared `ZoneGeometry` contract alongside `augustGeometry.ts`.
- Smooth door fade transitions (`camera.fadeOut(180)` → swap plate, occluders, devices, actors, audio profile → `camera.fadeIn(220)`), zero WebGL canvas remount.
- Indoor audio & rules: muffled low-pass rain (`520 Hz`), subtle fluorescent hum, dry concrete footsteps (`footstep-dry-1..3.mp3`), automatic umbrella fold indoors (`umbrellaOwned` stays true, blocked indoors with clear cue), breaker distraction (dims section lighting + lures warehouse patrol/storekeeper for 8 s with `?`), and cross-zone alert spill if exiting via emergency door under alarm.
- Schema v3 `persistence.ts` backfill for `zone: 'street' | 'warehouse'` and `warehouseState` (existing `demo-0.2` and `A1` saves safely default to `zone: 'street'`).

### 4.2 Direct In-World Actions & Street/HUD Clarity (bundled into A2)
- **Kill menu-clicker friction on physical devices:** interacting (`E` or click) with the **camera terminal**, **breaker panel**, or **insulin cooler** triggers the physical action directly in the world (with the diegetic progress bar and clear cancel on movement/`E`), eliminating unnecessary modal dialogue boxes on hardware objects (keep dialogue for human NPCs, the Cold Iron manifest inspection/copy choice, and safehouse/interception).
- **Clear visual guidance:**
  - Render `step.hint` cleanly beneath `step.title` in `Level0HudGoal.tsx` (compact subtle secondary line, zero viewport bloat, tested at `1280×720 DPR 2 UK` and `1180×760`).
  - Cap overlapping world-space label clutter around the checkpoint/warehouse so characters and interactive props remain visually legible (prioritize active prompt + 1–2 nearest relevant markers; never stack 5–6 black boxes over actors).
  - Clearly signpost the two warehouse entrances on the street (public gate vs service hatch once unlocked) and point active amber step targets at the **actual current objective** (gate/hatch → inside warehouse cooler → Lira → safehouse).
  - Show a visible carried-case indicator on the hero (and/or compact HUD pill) once Lot 041 insulin is in hand, plus clear cover-recovery guidance whenever Lira cannot accept handoff while suspicion is active.
  - Fix Ban's delivery pass (`publicAuthorized`) so stepping briefly back outside the gate before entering the warehouse does not permanently revoke authorization during the same visit (revoke only after leaving with the case or after 22:00 curfew).

## 5. Stage A3 — Interactive Reconciliation, Hero Action Sprites, SFX & Final Title

- Interactive 2-contradiction (+ Cold Iron bonus 3rd link) document pairing board in `Level0ReconciliationPanel.tsx` (SVG links, dry George feedback on wrong pairs, zero scroll at `1920×1080` and `1280×720 DPR 2 UK`).
- Dedicated hero crouch/sneak (4 directions) and interact/hack sprite frames in `art/sprites/untagged-cast/` & `spriteManifest.ts`.
- Additional SFX (`footstep-dry-1..3.mp3`, `breaker-clunk.mp3`, `paper-stamp.mp3`).
- Final game title selected by Deus and wired into `src/content/brand.ts` & `index.html`.

## 6. Verification & Review Gates

Per `AGENTS.md` §14, zero unit tests are added. Every stage (`A1`, `A2`, `A3`) passes:
1. `yarn lint` and `yarn build` (from `the-getaway/`).
2. Full `yarn playcheck` suite (`public`, `service`, `public-wipe`, `public-trace` at `1920×1080 EN`, plus `public` at `1280×720 DPR 2 UK`) expanded to assert the stage's real-input mechanics.
3. Cross-model `grill-me-review` + visual audit of before/after frames at 1920 and 1280 DPR 2 UK.
4. Live publication to `https://untagged.exmachina/review/<slug>/` via `python3 scripts/publish-review.py <slug>`.
