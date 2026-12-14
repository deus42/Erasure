# Slice E0 — Godot 4.7.2 Forward+ Full 3D SOTA Architecture, Agent Pipeline & Blind Cross-Model Benchmark

- **Date:** 2026-12-11
- **Owner / Director:** Deus
- **Primary Criterion (Deus 2026-12-11):** **«КРАСИВА гра»** (true Steam-indie visual quality — *Gamedec / Disco Elysium / The Ascent* wet-rain 3D bar, zero browser WebGL compromises, zero flat 2D AI-plate slop).
- **Engine:** **Godot 4.7.2 (Forward+ Native Metal on Apple Silicon)** — 100% text-based scenes (`.tscn`), materials (`.tres`), shaders (`.gdshader`), and scripts (`.gd`) in git for maximum AI-agent velocity.
- **Owned AAA 3D Assets:** **`KitBash3D Neo Tokyo 2`** (`wet.blend`, `Kitbash3d_NeoTokyo2-Native.FBX`, `142` full-res 2K/4K `KB3D_NTT_*` PBR maps) + CC0 Innerscene parked 3D vehicles + rigged CC0 MPFB2 skeletal `.glb` cast.
- **Genre & Core Loop:** Pure **Isometric 3D Detective-RPG (*Disco Elysium / Gamedec*)** — zero moving arcade traffic, zero clunky stealth timers; 100% focus on gorgeous rainy Tokyo atmosphere, rock-solid 3D obstacles (`NavigationRegion3D` Recast NavMesh), smooth 360° skeletal motion, `Tab` world clue inspection, skill checks, branching dialogues, and deductions.
- **Linear Epic:** [GET-237](https://linear.app/the-getaway/issue/GET-237/slice-e0-3d-isometric-detective-rpg-corner-vertical-proof-threejs-r3f) (`E0-0` → `E0-5`, **one fresh session per ticket with mandatory tail-pull continuity**).

---

## 1. SOTA Technical Stack (Godot 4.7.2 Forward+ Native Metal)

| Layer | SOTA Choice | Why It Maximizes Beauty + AI Speed |
| --- | --- | --- |
| **3D Engine & Renderer** | **Godot 4.7.2 Forward+ (Metal)** | Native Apple Silicon Metal GPU; zero 15 MB web ceiling; plain-text `.tscn`/`.tres`/`.gdshader`/`.gd` files cleanly authored & diffed by AI agents. |
| **AAA Architecture Assets** | **Owned `KitBash3D Neo Tokyo 2`** (`art/blender/get205/.generated/hidzu-h3-w4/export-23/wet.blend`, `art/blender/get204/.staging/Kitbash3d_NeoTokyo2-Native.FBX`, `142` `KB3D_NTT_*` PBR maps) | Real multi-story Tokyo cyberpunk buildings, signage, vending machines, bus shelter, curbs, gate — loaded at full 2K/4K PBR detail via Blender `.glb` export. |
| **Lookdev / Lighting / Wet Rain** | **`VoxelGI / SDFGI` + `VolumetricFog` + `SSR` + `SSIL` + `SSAO` + `AgX` Filmic + `Decal` + `GPUParticles3D`** | Real volumetric light shafts in rainy mist, real indirect bounce from warm café windows & neon onto wet coats, true screen-space reflections on every puddle/roof/hood, Blender-matched `AgX` filmic color. |
| **Obstacles & Navigation** | **`NavigationRegion3D` (Recast) + `CharacterBody3D` + `NavigationAgent3D`** | Automatic 3D NavMesh cutout for every building, curb, shelter, parked bus/van, vending machine, bollard, and NPC capsule → mathematically **`0` ghost penetrations**. |
| **3D Characters & Motion** | **CC0 MPFB2 + Moveset IK → rigged `.glb`** (`AnimationTree` BlendSpace + smooth 360° slerp + head look-at) | Real skeletal animation (`Idle / Walk / Jog / Talk`), unified dynamic lighting & soft shadows, zero snapped sprite sheets. |
| **Minimalist UI & Audio** | **Godot `Control` port of approved D1 UI** + existing **Sumi-Ink Noir portraits** + existing procedural audio MP3s (`AudioStreamPlayer3D` spatialized in 3D!) | Centered 42 px bottom dock, 1-block dialogues, Unified Phone/Case, real 3D spatial rain/café/noir audio. |
| **Verification & Playtest** | **Godot CLI Metal automated QA script** (zero-penetration walk grid, FPS telemetry, automated 1440p + 3× captures & video) + 1-click macOS launch + `https://redacted.exmachina` visual review gate | AI agents verify live Metal GPU pixels and zero collisions autonomously before Deus opens the native macOS build. |

---

## 2. Empirical Blind Cross-Model 3-Subscription Benchmark (`E0-0`)

Before writing production game code, we run an **empirical, cryptographically blinded cross-model benchmark** across all **3 active subscriptions** (`Claude`, `Codex`, `Antigravity`) modeled directly on our proven `Writing and Anti-AI Model Matrix Benchmark 2026-12-02.md` — optimizing explicitly for **Quality × Token-Efficiency Balance** (*«якщо результат трохи гірше, але економить багато токенів — обираємо БАЛАНС»*).

### Contestant Pool (3 Subscriptions × Frontier + Balanced Tiers)
| Subscription | Frontier Tier | Token-Efficient / Balanced Tier |
| --- | --- | --- |
| **Claude ($100)** | `claude-opus-5-5 (high / xhigh)` | `claude-sonnet-5-5 (high)` |
| **Codex ($100)** | `gpt-6.2-sol (xhigh)` | `gpt-6.2-astra (xhigh)` / `gpt-6.2-sol (high)` |
| **Antigravity (Gemini)** | `gemini-4-neon (xhigh / high)` | `gemini-4-carbon (high)` |

### 4 Real Executable Godot 4.7.2 Benchmark Tracks
Every candidate runs in an isolated zero-history worktree/directory against a shared minimal Godot 4.7.2 fixture, MUST actually load/compile/run in Godot 4.7.2 (`0` parse/runtime errors), and outputs real runnable files + Metal renders:
1. **Track A — 3D Lookdev, Shaders & Lighting:** `.gdshader` wet rainy cobblestone/asphalt puddle shader (roughness + animated raindrop ripples + specular response) + `WorldEnvironment` (`AgX`, `VolumetricFog`, `VoxelGI`, `SSR`, `Glow`) + moody 3-point Tokyo street lighting rig + Metal render capture.
2. **Track B — 3D Navigation, Physics & Character Controller (`GDScript`):** `NavigationRegion3D` + `CharacterBody3D` + `NavigationAgent3D` click-to-move (walk/double-click jog) + `WASD` wall-slide + 360° slerp + `AnimationTree` crossfade + obstacle-grid zero-penetration test.
3. **Track C — Minimalist Godot `Control` UI (`Theme` + `.tscn` + `.gd`):** Centered 42 px bottom HUD dock + 1-block Sumi-Ink Noir dialogue overlay matching our Dieter Rams / Editorial Neo-Noir standard (zero clutter, crisp keyboard/mouse parity, 1440p & 1080p responsive).
4. **Track D — Blender-to-Godot Asset Export & Automated Metal QA Harness:** Headless Blender `.glb` export script (clean collision meshes, PBR relink, scale/pivot validation) + Godot CLI Metal verification/screenshot harness.

### Blind 3-Judge Protocol & Token-Efficiency Balance Formula
- **Blind Anonymization:** All candidate outputs and rendered frames are cryptographically shuffled (`Candidate A..F`), stripped of model names, comments, timestamps, and path leaks via `anonymize.mjs`.
- **3-Family Judge Panel (No Single-Family Bias):**
  1. `gemini-4-neon (xhigh)` (Google — Lookdev, UI Taste, Architecture)
  2. `gpt-6.2-sol (xhigh)` (OpenAI — Correctness, Edge Cases, Godot 4 API Rigor, Perf)
  3. `claude-opus-5-5 (xhigh)` (Anthropic — Cleanliness, Maintainability, UX Craft)
- **Verified Token Accounting:** Read exact total/non-cached/output tokens & wall time per run from local session logs, plus quota tier weight (`Sonnet / Carbon / Astra = 1.0×`, `Opus / Sol / Neon = 3.0–4.0×`).
- **Balance Selection Rule:**
  - Record both **`#1 Peak Quality`** and **`#1 Balanced Default`** per track.
  - **Default Rule:** If a token-efficient model scores within **`<= 0.45`** points of the frontier `#1` while cutting weighted token/quota cost by **`>= 40%`**, the **Balanced** model becomes the default daily executor for that lane, reserving frontier models (`Opus xhigh`, `Sol xhigh`, `Neon xhigh`) strictly for **cross-family review gates, Lookdev/Taste sign-off, and complex architectural cuts**!
- **Mandatory Persistence:** Write full empirical tables, traps ("Ловушки"), and final routing matrix into:
  1. `Vault-Tec/36 Agents/Godot 4 GameDev Model Matrix Benchmark 2026-12-11.md`
  2. `Vault-Tec/35 Context/Agent Operating System.md` (add `Godot 4 GameDev Model Matrix` beside `Writing Matrix` & `UI Taste Mix`)
  3. `The Getaway/AGENTS.md` (update §§1–3, 8, 12, 14 for Godot 4.7.2 + empirical matrix)
  4. `AgentSkills/pipelines/pipe-game-slice.yaml` (recompile `~/.t3/workflows/pipe-game-slice.ts`, `drift: 0`).

---

## 3. Session-by-Session Linear Roadmap (1 Fresh Session Per Task + Automatic Tail-Pull)

Every ticket runs in a **brand-new chat session**. At session start, the agent automatically pulls the "tail" (`підтягування хвоста`) by running Vault preflight (`## Зараз`), reading `AGENTS.md` §1, `docs/milestones/slice-e0-3d-corner-proof.md`, and the active Linear ticket. At session end, the agent updates the milestone checkpoint, Linear status, and Vault `## Зараз`, and prints the exact 1-line start prompt for the next fresh session.

| Order | Ticket | Goal | Session Deliverable & Gate |
| --- | --- | --- | --- |
| **0** | **`E0-0`** | Godot 4.7.2 Skills + Blind 3-Subscription Benchmark (3 Judges + Token-Efficiency Balance) | Installed Godot skills + `deus-godot4-forward-plus`; completed blind 4-track benchmark; empirical routing matrix saved in Vault, `AGENTS.md`, and `pipe-game-slice`. |
| **1** | **`E0-1`** | Clean Godot 4.7.2 Project (`godot-app/`) + `KitBash3D Neo Tokyo 2` & Rigged Skeletal Cast `.glb` Pipeline | `godot-app/` scaffold (Forward+ Metal, `AgX`); exported `KitBash3D Neo Tokyo 2` corner (`wet.blend` + 2K/4K `KB3D_NTT_*` + parked CC0 bus/van) + rigged MPFB2 `.glb` (`hero`, `lira`, `ban`); `0` Godot import errors. |
| **2** | **`E0-2`** | *Gamedec* Wet-Rain Lookdev & Camera Gate (`VolumetricFog`, `VoxelGI`, `SSR`, `AgX`, Rain) | Playable camera orbit/zoom scene in Godot Metal with wet puddles, warm café spill, neon reflections, 3D rain; **Beauty Gate `>= 9.0/10`** verified on live 1440p + 3× Metal captures BEFORE gameplay. |
| **3** | **`E0-3`** | Real 3D `NavigationRegion3D` (Recast) + `CharacterBody3D` + Smooth 360° Skeletal Motion | Automatic NavMesh cutout around every 3D mesh & NPC capsule; click-to-move (walk/jog) + `WASD`; `AnimationTree` crossfade; automated collision grid proves **`0` penetrations** and **`>= 60 fps`**. |
| **4** | **`E0-4`** | Pure Detective-RPG Loop (*Disco Elysium / Gamedec*) & D1 Minimalist Godot UI + 3D Audio | `Tab` world clue highlight (`3–4` clues), Lira & Ban interactive look-at NPCs, Godot `Control` port of D1 42 px dock + 1-block Sumi-Ink Noir dialogue + Unified Phone, spatial 3D Web/OGG rain & noir audio. |
| **5** | **`E0-5`** | 4-Critic 3D AI Gamer Gate, Cross-Model Review, `deus-ui-taste-review` & Deus Native Playtest | Full automated Godot Metal QA (`0` errors, `0` penetrations), 4 specialized 3D critics + cross-model code review + `deus-ui-taste-review >= 9/10` + `grill-me-review`, review page with 1440p video/3× frames + 1-click macOS launch for Deus. |

---

## 4. Workspace Hygiene Policy

- Legacy Phaser 2D code (`the-getaway/`) stays intact as historical `demo-0.4` reference; uncommitted Slice D Phaser edits are archived cleanly to a local branch `archive/slice-d-phaser-2d` ONLY after Deus confirms (never lost, never pushed).
- The brand-new Godot 4.7.2 game lives cleanly in `/Users/deus/Projects/The Getaway/godot-app/` (and asset export scripts in `/Users/deus/Projects/The Getaway/art/godot/`).
- Standing owner rules unchanged: human-only git commits (only with Deus's OK), zero `git push` without Deus, Linear `Done` only after Deus verifies the live build, anti-rabbit-hole cap `<= 2` P1 polish loops per gate.
