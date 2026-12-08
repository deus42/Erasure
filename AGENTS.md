# The Getaway Agent Guide

A lasting instruction from Deus in chat becomes one dated line in §1, in his words; agents add no process rules without them. Shared policy lives in the Vault Agent Operating System; this overlay decides the project's process (§§1–10). Contract (commands, gates, lanes, dated model overrides): `.agents/project.yaml`. Chronicle and retired procedures: [docs/milestones/history.md](docs/milestones/history.md).

## 1. Now

Deus owns this block; the lead keeps it current.

- **Next milestone (awaiting Deus direction):** `demo-0.3` (`REDACTED`) is live on `https://redacted.exmachina`; next-stage planning thread launched after `demo-0.3` governance closeout.
- **Baselines:** `demo-0.1` `6778466f` (old story, H3 look) · `demo-0.2` `e82ac696` · Slice A `4559c17e` · `demo-0.3` Slice B (local tag, no push).
- **Title and premise:** playable title **`REDACTED`** (Deus 2026-12-07: «redacted давай поки»); the registry status **`UNTAGGED` / `НЕЗАРЕЄСТРОВАНИЙ`** stays distinct. «Людина якої не існує. Проти системи. Пройти квест, зламати режим … я не хочу бігти кудись або збігати. Треба міняти.» The hero's record was erased. Concept: `docs/concept/untagged.md`.
- **Standing playtest rules** (Deus 2026-11-28 → 2026-12-06): the **Phone / Телефон** is an unnamed automated pocket bot with dry, short system lines and logs (no human buddy, no hologram); no kanji in UI; direct click-to-move without pathfinding; no world-text pileups outside Observation; non-blocking toasts; a clear midnight deadline clock.
- **World look:** the lived-in August street (reference frames listed in `docs/milestones/untagged-slice.md`), NOT cold glossy H3.
- **Parked** until this block changes: W3 café and street staging (`f01360de`; decisions in `docs/specs/block-1/W3-placement.md` before Clean slate, copy in `~/Archive/the-getaway/2026-11-22/uncommitted-docs/`); Y2 street life; C1/C2 3D characters; full A1 audio (one small free sound pack only); H3/Blender Cycles tuning.
- **Review host: `https://redacted.exmachina`** (Deus 2026-11-22: «завжди публікуй туди мені для перевірки»; renamed from `untagged.exmachina` 2026-12-07). Every build or review page goes there first and the link goes to Deus. Publish with `scripts/publish-review.py [YYYY-MM-DD]` from the repo root; runbook `docs/ops/review-host.md`; `/version.json` shows the live commit.
- **Permissions:** commit only when Deus says so each time; push never without Deus; Linear `Done` only after Deus verifies the committed build.

## 2. Roles

Deus 2026-11-22: every agent/chat «підхоплює саме тільки свою частину, іншу делегує правильному агенту». Split each request by this table, do only your part, delegate the rest (§8).

| Owner | Owns | Delegates |
| --- | --- | --- |
| **Deus** | Direction, scope, frozen list, taste, playtests, commits/pushes, purchases | Never relays between agents |
| **Claude (Opus)**, lead | Milestone plan, briefs, receipts, review gates, publishing, EN/UK voice, fine UI/CSS, approved commits | Bulk work → Codex; look or design pivots → Antigravity + Deus |
| **Antigravity (Gemini 4 Neon)**, creative and technical director | Game design, core loop, art direction, reference audits, architecture cuts, unsticking milestones, prototypes Deus assigns | Orchestration and dialogue → Claude; bulk runs → Codex |
| **Codex**, bounded executor | Written briefs in named paths: cleanup, migrations, asset/Blender scripts, play-checks, measurements | Design, fairness and taste calls; commits, pushes, server start/stop |

- Codex model: the temporary `gpt-6.2-astra` `xhigh` exception (Deus 2026-11-22: «щоб ми не жгли токени Клода») is `model_overrides.bulk_executor` in `.agents/project.yaml`, `review_after: 2026-12-20`; ask Deus before relying on it after that date.
- Antigravity is read-only during a Claude-led milestone unless Deus asks for instructions, briefs or a bounded prototype; it is not a fallback executor. If Codex seems capped, test it with a one-word prompt, note the real reset time and wait.
- Codex writes readable code (no code-golf, no magic coordinates in inline `if` chains, no `JSON.parse(JSON.stringify(...))` in hot loops), stays in its owned paths, writes a factual receipt, and stops to report an unfair timing window, broken sightline or reference contradiction instead of hiding it.

## 3. The working loop

1. Run the Vault preflight (§11). Read §§1–2 and the active milestone. Take the assigned brief or the first unchecked item in your lane.
2. Before locking the visual base, a HUD overhaul, a major mechanic or the final gate, the lead requests a short read-only Antigravity check.
3. Make the smallest playable change. Keep New Game through an ending playable on `main`. Preserve other people's work.
4. Play from New Game with ordinary input at 1920×1080 and 1280×720 (DPR 2 for visual changes), before/after of the same spot. Human play decides fun and fairness.
5. Run `yarn lint` and `yarn build`, tick the milestone item with one line of evidence, commit as §1 permits, batch visual questions for the next gate.

## 4. Size of a change

- **S** (bug, copy, value, small placement): the lead decides, plays it, writes one line in the milestone note.
- **M** (a new piece inside the milestone): 3–5 lines in the note (goal, done when), build, play, show at the next gate; update `docs/game.md` when it lands.
- **L** (anything frozen in §1, a new system, geometry, camera, HUD layout, cast identity, licensed sources, save format): stop, write a one-page proposal with before/after frames; Deus decides.

## 5. What needs Deus

Scope and order, the frozen list, any L change, visual acceptance, commits and pushes (unless §1 grants them), Linear `Done`, publishing, buying assets. The lead decides everything else and writes it down.

## 6. Review gates

- A gate is a playable build plus `output/review/<YYYY-MM-DD>/index.html`, both on `https://redacted.exmachina`: before/after pairs of the same spot and state, a 3–6 step playtest, known issues, one line per question with options.
- Deus answers each item (accept, fix, drop); the lead handles all answers in one pass. At least weekly while a milestone is active.

## 7. One source of truth

Focus and permissions: §1. Checklists, decisions, evidence, render receipts: `docs/milestones/<milestone>.md`. Current game, cast and rules: `docs/game.md`; premise: `docs/concept/untagged.md`. Outside status: one Linear issue per milestone, updated at gates. `progress/` is scratch. Write each fact once and link to it.

## 8. Several agents and delegation

- Delegate through **T3 Code `delegate_task`** to the lane owner with a self-contained brief: **Goal**, **Context / files**, **Owned paths**, **Constraints**, **Done when**; the delegate returns a factual receipt.
- **Sandbox fallback only:** write `output/handoff/<YYYY-MM-DD>-<from>-to-<to>-<topic>.md` (`claude`, `antigravity`, `codex`) with the same fields and a `## Receipt` section, then give Deus one short Ukrainian line naming the file and harness. Never bypass a sandbox. `scripts/check-handoffs.mjs` surfaces open briefs (`node scripts/check-handoffs.mjs codex` for Codex).
- Project skills live in `.agents/skills/` (`phaser3-iso-2d`, `game-core-architecture`, `harness-handoff`), symlinked into `.claude/skills/`.
- Owned paths in the milestone note and active briefs are off-limits to others while in flight. Never commit while another agent has unfinished edits. One active milestone. Keep §§1, 2, 8 and 11 intact when trimming this file.

## 9. Milestone done

Every ending reachable from New Game; no errors at 1920×1080 and 1280×720, DPR 1 and 2; Restart from departure works; Deus accepted the last gate; `yarn lint` and `yarn build` green; committed and tagged `demo-<x.y>`; known-issues list in the note; §1 points at the next milestone; Vault current-state note updated.

## 10. Talking to Deus

Talk to Deus in plain, short **Ukrainian**, result first. Never a bare key (GET-…, B1-…): say what it is. Every visual question shows before/after frames of the same spot. One question at a time, with options. No slogans or filler. Agent handoffs are in English.

## 11. Vault preload

- Before each new task, follow-up or compaction/resume, run `node <vault-tec-checkout>/scripts/vault-preflight.mjs` here (the maintainer's local checkout, kept out of this public file) and read the complete output; stop project changes if it fails. Apply the Vault OS `Mandatory Current Vault and Writeback` contract before handoff.
- The preflight loads `00 Agent Memory.md`, `35 Context/Agent Operating System.md`, overlay `local-the-getaway`, workspace record `the-getaway` and `.agents/project.yaml`. This file is the repo-specific specialization after Vault defaults.
- Local overrides: shared `main` unless Deus asks for a branch (T3 threads here default to worktrees); prove live behaviour before closeout; commit only with Deus's permission.

## 12. Workspace

- The app lives in `the-getaway/` (Vite, React, TypeScript, Redux Toolkit, Phaser; `src/`, `public/`, `dist/`). Use Yarn: `yarn lint`, `yarn build`, `yarn playcheck` (both routes against the running dev server; `--size 1280x720 --dpr 2 --uk` for the small Ukrainian run).
- The LaunchAgent owns Vite at `http://localhost:5174`: navigate to it, never start or stop it. `yarn preview` serves `http://localhost:4174`. Both ports are strict. Secrets go in `.env.local` with `VITE_` prefixes; large optimized assets in `public/`. Keep shared exported APIs explicitly typed.

## 13. Commits

 `type(GET-XXX): imperative summary` (`feat`, `fix`, `improvement`, `docs`, `refactor`, `test`, `perf`; summary ≤ 72 chars). Human-only history: no AI, agent or tool attribution anywhere; preserve the configured identity; inspect `git log '@{upstream}..HEAD' --format='%an%n%ae%n%cn%n%ce%n%B'` before pushing. Commit only intended files; never secrets or uncurated playtest reports.

## 14. Testing

**No tests until the game is finished** (Deus 2026-11-22: «ми палимо мільярди токенів для тестів»): do not write, update or fix unit tests (the old suite is in Git history), no AI Gamer runs, no coverage gates. A change is checked by `yarn lint`, `yarn build`, one play-check run from New Game to an ending, and a look at the changed spot.

## 15. World, art and HUD rules

- **Placement is measured geometry:** keep collision footprint, visual base, door anchor and reachability aligned; change one variable class per pass (footprint, render offset, anchor, depth/opacity); if a pass moves the wrong edge, restore the baseline first.
- **Provenance:** 2D plates, paint-over and hybrid art are allowed for the slice; settle commercial provenance before any public release. Raw 3D masters keep KitBash3D Neo Tokyo 2 / Poly Haven (CC0) provenance; no new Cycles tuning.
- City detail serves gameplay, human scale or readability. Level 0 actors run in `HidzuEpisodeScene` via `the-getaway/src/content/characters/spriteManifest.ts` and `the-getaway/public/characters/`; the only missing-asset fallback is a neutral diagnostic human.
- Each HUD component owns its CSS with semantic theme tokens: no style blob, no hard-coded colours. Never delete or overwrite source masters, recovery archives or another agent's uncommitted work. Deus sees only strong candidates, in the live game, with before/after.

## 16. Canon

- The former canon is in Git at `e6f283b2` (`git show e6f283b2:<path>`); the former process text at `4b74a0cd`; the full pre-slim guide at `29d1af7a`. §§1–10 take precedence over older procedures.
