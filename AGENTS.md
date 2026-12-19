# Erasure Agent Guide

Lasting instructions from Deus become one dated line in §1. Shared policy lives in the Vault Agent Operating System; this overlay decides repo process (§§1–10). Contract: `.agents/project.yaml`. Chronicle: [docs/milestones/history.md](docs/milestones/history.md).

## 1. Now

Deus owns this block; the lead keeps it current.

- Deus 2026-12-19 — Project consolidated under **`Erasure`** (repo and folder `Erasure`, workspace ID `erasure`, GitHub `deus42/Erasure`, review host `https://erasure.exmachina`; municipal registry status `UNTAGGED` / «без запису» preserved). Next slice locked after live `E1`/`E2` playtest (`GET-267` in Linear project `Erasure`): **Non-Linear Time** (city phases without digital minute clocks; contextual pressure thread/capsule only in high-stakes moments where hesitation yields living consequences) + **Apple Watch Paranoia Pulse** (2 resources only).
- Deus 2026-12-19 — For **Slice E2 (`Case 02: Two Signatures`)** onward in Erasure: run **`GPT-6.3 Astra` at `reasoningEffort: persistent`** on 3D/Vulkan tasks (overriding default `xhigh` for Astra here) and strictly launch **1 fresh session per distinct task**; Slice E1 committed locally at `b7e25e0a` (no push; `E0`/`E1` tickets stay `In Review` pending Deus live `./scripts/play-godot.sh`).
- Deus 2026-12-14 — Root cause of the 4 macOS `WindowServer` crashes traced to Godot 4.7.2 Metal 4.0 compute `BIF0 page fault` (`guilty_dm: 3`, `rendering_device_driver_metal3.cpp:54`, upstream `godotengine/godot#119436` under `--embedded --disable-vsync`). Safe operating rule (do NOT block game dev): run logic/nav/UI/collision QA strictly `--headless`; NEVER run `--disable-vsync` Metal stress benchmarks; for still captures prefer `--rendering-driver vulkan` (if built) or `GODOT_MTL_SYNC_MODE=none` at `--fixed-fps 30` with a hard `<= 25 s` timeout and immediate kill on the first `timeout waiting for fence`. Local Slice E0 baseline committed at `34f42566` (no push; legacy `the-getaway/` untouched).
- Deus 2026-12-14 — Team split locked: Antigravity (Gemini 4 Neon) coordinates from one single focus thread and delegates disjoint subtasks into separate child chats — **GPT-6.3 Astra `xhigh` for all 3D work**, **Claude Opus 5.5 (`high`) for everything else** (UI/HUD, dialogue/narrative, state, audio/wiring, reviews, docs).
- Deus 2026-12-13 — Antigravity (Gemini 4 Neon) owns overall game direction and coordinates GPT-6.3 Astra `xhigh` strictly as scoped builder hands (no Astra self-chaining, handoff spirals, or offline diagnostic loops).
- Deus 2026-12-12 — For Kissa 08, use the game-slice pipeline and hand off each distinct task to a fresh chat, sequentially, until independent visual review reaches ≥9/10. Keep owner acceptance separate.
- Deus 2026-12-12 — Background checks only. No visible Godot windows or focus changes.
- Deus 2026-12-11 — GPT-6.3 Astra `xhigh` builds approved Godot tickets. Keep review gates.

- **Active milestone (Deus 2026-12-19 — Evening 2 in Godot 4.7.2):** **Slice E2 — Evening 2 (`Case 02: Two Signatures`)** (`GET-259`: `E2-1`..`E2-6` ALL **`In Review`**, committed locally at `b54e268c` on top of `b7e25e0a`, no push). Spec v2 (3-family reviewed by `Astra persistent` & `Opus 5.5 xhigh`): `docs/superpowers/specs/2026-12-19-slice-e2-evening-2-two-signatures-godot4.md`; tracker: `docs/milestones/slice-e2-evening-2-two-signatures.md`. Pure 3D Detective-RPG campaign expansion: new 4th Forward+ 3D interior (**HIDZU Audit Office `9×7 m`**, emerald banker's lamp, intercom distraction with NavMesh rebake, shuttered after-hours desk, guaranteed `23:30` exit), Night 2 evolution of Street (`AUDIT OFFICE` frontage, `TWO-SIGNATURE AUDIT` banners, Sato terrace, Ban `clean/logged/traced` + `npc_relief_courier`) & Warehouse (`COLD IRON / 09` dual-sealed crate, `AUDIT HOLD · 2 SIG`), rigged `auditor.glb` + 1:1 3D-matched `contact_auditor.png`, `CampaignStore` (`E1 → E2` carryover + isolated E1/E2 save slots + E1 Success `Continue to Evening 2` + Pause switcher), **Curiosity Map (`[?]`/`[✓]`)** inside `<= 520 u` Phone (`<= 507 u` across all 8 UK 720p states, full-width timetable caption with `0` clips), Path A (confront Sato) + Path B (Case 02 Reconciliation + optional `AUD-07` erasure batch code), all 5 E2 endings, 3 new procedural 44.1 kHz MP3 stems (`<= -7.67 dBFS`), and 5-stage isolated `pipe-write` EN/UK copy (`SHIP_BILINGUAL`). Verified: **`7,035/7,035`** checks across 8 headless suites (`3×` full 4-room round trips `0` orphans/leaks, `1` active listener) + `1,124/1,124` post-P1 master + `101/101` post-P1 Vulkan Phone, Safe **Vulkan Forward+** native 1440p **`62.40–62.44 / 118.82–119.96 / 109.39–109.54 / 119.96–120.07 FPS`** (`42,334` PID samples, `0` windows/activations/errors/leaks/fence timeouts, 90 s H.264 1080p/720p video `-20.9 LUFS`), **`4/4` AI Gamer Critics `PASS`**, **`deus-anti-ai-code-slop CLEAN`**, **`deus-ui-taste-review 9.6/10 SHIP`**, **Neon `grill-me-review READY`**, live showcase `https://erasure.exmachina/review/2026-12-19-slice-e2-evening2/` (`33/33` `HTTP/2 200` + `HTTP 206` verified). Prior **Slice E1** (`b7e25e0a`, `GET-250` `E1-1..E1-6`, `https://erasure.exmachina/review/2026-12-18-slice-e1-evening1/`) and **Slice E0** (`34f42566`/`3793e890`, `GET-237`) stay `In Review` pending Deus live `./scripts/play-godot.sh`. Legacy uncommitted Phaser 2D Slice D stays parked on `main` (never commit/reset without Deus's OK); Godot in `godot-app/`.
- **Baselines:** `demo-0.1` `6778466f` · `demo-0.2` `e82ac696` · Slice A `4559c17e` · `demo-0.3` `ebaf62bd`/`29d1af7a` · `demo-0.4` `63be4c4d` (local tags, no push).
- **Workflow rules (Deus 2026-12-09: «рухатися через Linear тікети і в кожному специфікація … балк мод окремими ворктрі … спеціалізовані суб-агенти під кожен AI геймер таск … новий чат підгружає базу/віжн … не скакати між задачами … top-down інтерв’ю … авто-перехід у виконання … анти-реббіт-хоул контроли»):** spec-backed Linear ticket per task; fresh chats auto-load Vault `## Зараз`, `AGENTS.md` §1, `docs/vision.md`, active milestone and Linear with zero task-jumping; top-down visual interviews (`Vision → Scope → Details`) auto-execute on approval; anti-rabbit-hole cap (`≤ 2` P1 polish loops, stay on the game's center of gravity); disjoint tickets run in parallel worktrees and pass `pipe-write` (for EN/UK copy), `yarn playcheck`, 4 specialized AI Gamer critics, independent `GPT-6.3 Astra xhigh` review, `deus-ui-taste-review >= 9/10`, and `grill-me-review` before Deus.
- **Title & vision (Deus 2026-12-19):** playable title **`Erasure`**, registry tag **`UNTAGGED`** («без запису»). Mandatory read: `docs/vision.md`.
- **Standing playtest rules (Deus 2026-11-28 → 2026-12-08):** unnamed automated pocket-phone bot (no George, no hologram); no kanji in UI; direct click-to-move without pathfinding; no throwable distraction token (`Shift` sneak/cover, `1` umbrella, camera terminal, warehouse breaker only); no world-text pileups outside Observation; non-blocking toasts; clear midnight deadline clock.
- **World look (Deus 2026-11-22: «Шлях А»):** lived-in August street (`docs/milestones/untagged-slice.md`), not glossy H3. Legacy Cycles W3/H3 tuning parked (`f01360de`).
- **Review host: `https://erasure.exmachina`** (`scripts/publish-review.py [YYYY-MM-DD]`, runbook `docs/ops/review-host.md`, `/version.json`). Publish here before showing Deus.
- **Permissions (Deus 2026-11-22 / 2026-12-03):** commit only with Deus's approval; push never without Deus; Linear `Done` only after Deus verifies the committed build.

## 2. Roles

Split every request by lane (§8):

| Owner | Owns | Delegates |
| --- | --- | --- |
| **Deus** | Direction, scope, frozen list, taste, playtests, commits/pushes, purchases | Never relays between agents |
| **Claude (Opus)**, lead | Milestone plan, briefs, receipts, review gates, publishing, EN/UK voice, fine UI/CSS, approved commits | Bulk work → Codex; look/design pivots → Antigravity + Deus |
| **Antigravity (Gemini 4 Neon)**, creative & tech director | Game design, core loop, art direction, top-down interviews, reference audits, architecture cuts, `deus-ui-taste-review` & `grill-me-review` | Orchestration/UI → Claude; bulk runs → Codex |
| **Codex**, primary Godot builder | Approved tickets in owned paths, asset scripts, scenes, play-checks and measurements | Design, taste calls; commits, pushes, server start/stop |

- **Godot 4 routing.** Use `gpt-6.3-astra` at `xhigh` for approved builds in this project, including the asset pipeline, lookdev, navigation and HUD. The project contract, local Codex config and shared `pipe-game-slice` select this model. Use a fresh session for review. Keep independent review and visual acceptance gates. Skill `deus-godot4-forward-plus`. Evidence in Vault `36 Agents/Godot 4 GameDev Model Matrix Benchmark 2026-12-11`, wave 4.
- Codex writes readable code (no code-golf, no inline magic-coordinate `if` chains, no `JSON.parse(JSON.stringify(...))` in hot loops), stays in owned paths, returns factual receipts, and reports unfair timings or broken sightlines instead of hiding them.

## 3. Working loop

1. **Fresh-chat tail-pull (`підтягування хвоста` — 1 fresh session per Linear ticket):** Run Vault preflight (§11 — loads Vault `## Зараз`), read §§1–2, `docs/vision.md`, `docs/milestones/slice-e0-3d-corner-proof.md`, and the active Linear ticket (`E0-0`..`E0-5`). Execute ONLY the active ticket; at session end, update the milestone checkpoint, Linear status, and Vault `## Зараз`, and output the exact 1-line start prompt for the next fresh session. File side ideas as separate Linear tickets.
2. **Top-down Plan → Auto-Execution:** Run top-down visual interviews (`Vision → Center of Gravity → Scope → Details` with A/B mockups), save the balanced spec to `docs/superpowers/specs/` + Linear, and automatically enter execution upon approval.
3. **Bulk worktrees + isolated copy gate:** Run disjoint Linear tickets in parallel `isolation: "worktree"` delegates (`yarn lint` + `yarn build` green per worktree). Non-trivial EN/UK copy changes route through isolated `pipe-write`. Integrate sequentially onto `main`.
4. **Autonomous gates before Deus:** Run `yarn lint`, `yarn build`, full `yarn playcheck` (`1920×1080`, `1280×720 DPR 2`, `1180×760`, all endings), the **4 specialized AI Gamer critics** (`.agents/skills/ai-gamer-critics/SKILL.md`: `city-layout`, `cast-motion`, `audio`, `gameplay`), independent `GPT-6.3 Astra xhigh` review, `deus-ui-taste-review >= 9/10`, and `grill-me-review` (anti-rabbit-hole cap: `≤ 2` P1 polish loops).
5. **Stage publish & checkpoint:** Publish to `https://erasure.exmachina`, update milestone doc, Linear status, and Vault `## Зараз` top block so any fresh chat resumes with full context. Commit locally only as §1 permits.

## 4. Size of a change

- **S** (bug, copy, value, small placement): lead decides, verifies live, logs one line in milestone note.
- **M** (piece inside milestone): goal + done-when in note, build, verify, update `docs/game.md`.
- **L** (frozen list, `docs/vision.md` §§2/6/7, new system, geometry, camera, HUD layout, cast identity, save format): top-down interview + visual mockup; Deus decides.

## 5. What needs Deus

Scope/order, frozen list, L changes, visual acceptance, commits/pushes, Linear `Done`, public release, paid assets. The lead decides everything else and records it.

## 6. Review gates

Playable build + `output/review/<YYYY-MM-DD>/index.html` on `https://erasure.exmachina` with matched before/after frames, playtest steps, known issues, and concise A/B options.

## 7. One source of truth

Focus/permissions: §1. Vision/anti-vision: `docs/vision.md`. Checklists/evidence: `docs/milestones/<milestone>.md`. Evening 1 rules: `docs/game.md`; premise: `docs/concept/untagged.md`. External tracker: one spec-backed Linear issue per task/milestone. Write each fact once and link it.

## 8. Delegation & Bulk Worktrees

- Delegate via **T3 Code `delegate_task`** with **Linear ticket**, **Goal**, **Context/files**, **Owned paths**, **Constraints**, **Done when**. Use `isolation: "worktree"` for parallel disjoint Linear tickets (**Bulk Worktree Mode**), then integrate green branches sequentially onto `main` for `:5174` verification.
- **Sandbox fallback only:** `output/handoff/<YYYY-MM-DD>-<from>-to-<to>-<topic>.md` (`node scripts/check-handoffs.mjs`).
- Project skills: `.agents/skills/` (`phaser3-iso-2d`, `game-core-architecture`, `harness-handoff`, `ai-gamer-critics`), symlinked into `.claude/skills/`.
- Owned paths are exclusive while in flight. Keep §§1, 2, 8 and 11 intact when trimming this file.

## 9. Milestone done

All endings reachable from New Game; `0` errors at `1920×1080`, `1280×720 DPR 2`, `1180×760`; Restart works; 4 AI Gamer critics + independent `GPT-6.3 Astra xhigh` review + `deus-ui-taste-review >= 9/10` + `grill-me-review` passed; Deus accepted gate; `yarn lint` & `yarn build` green; committed & tagged `demo-<x.y>` locally; §1, Linear and Vault `## Зараз` updated.

## 10. Talking to Deus

Plain, short **Ukrainian**, result first. Never bare ticket keys (`GET-…`): explain what it is. Show before/after frames for visual choices; concise options; zero filler. Agent handoffs stay in English.

## 11. Vault preload

- Before every new task, follow-up or compaction, run `node <vault-tec-checkout>/scripts/vault-preflight.mjs` here and read full output; stop edits if it fails. Apply the Vault OS `Mandatory Current Vault and Writeback` contract before handoff.
- Loads `00 Agent Memory.md`, `35 Context/Agent Operating System.md`, `Erasure Current State.md` (`## Зараз`), workspace record `erasure` and `.agents/project.yaml`.
- Local overrides: worktrees for parallel build, integrate on `main` for `:5174` proof; commit only with Deus's permission.

## 12. Workspace

App in `the-getaway/` (`yarn lint`, `yarn build`, `yarn playcheck`; `--size 1280x720 --dpr 2 --uk`). LaunchAgent owns Vite on `http://localhost:5174` — never start/stop it (`yarn preview` uses `:4174`). Secrets in `.env.local` (`VITE_*`); large assets in `public/`.

## 13. Commits

`type(GET-XXX): imperative summary` (≤ 72 chars). Strictly human-only history (zero AI/tool attribution or trailers); inspect `git log '@{upstream}..HEAD' --format='%an%n%ae%n%cn%n%ce%n%B'` before any authorized push.

## 14. Testing & Specialized AI Gamer Critics

**No unit tests until the game is finished** (Deus 2026-11-22): never write/fix Jest unit tests or coverage gates. Verify every integrated wave via `yarn lint`, `yarn build`, full `yarn playcheck` (all routes & endings), the **4 specialized AI Gamer critics** (`.agents/skills/ai-gamer-critics/SKILL.md`: `city-layout`, `cast-motion`, `audio`, `gameplay`), independent `GPT-6.3 Astra xhigh` review, `deus-ui-taste-review >= 9/10`, and `grill-me-review`.

## 15. World, art & HUD rules

- **Measured geometry:** keep footprints, visual bases, crosswalk curbs, stop anchors and occluders aligned; change one variable class per pass.
- **Provenance:** 2D plates, paint-over and NPR 3D→2D sprites are allowed for the slice; settle commercial provenance before public release.
- Evening 1 actors run in `HidzuEpisodeScene` via `spriteManifest.ts` and `public/characters/`; fallback is neutral diagnostic human only.
- Each HUD component owns its CSS with semantic tokens (zero hard-coded hex colors). Never overwrite masters or another agent's uncommitted work.

## 16. Canon

Former canon: `e6f283b2`; former process: `4b74a0cd`; pre-slim guide: `29d1af7a`. §§1–10 override older docs.
