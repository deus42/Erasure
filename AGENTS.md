# The Getaway Agent Guide

This is the one place every agent reads for The Getaway: who does what, how work moves, and what is in focus now. Deus gives instructions here (§1) or in chat. When Deus gives a lasting instruction in chat, the agent that received it copies it into §1 as one dated line with his words.

Shared execution, safety and evidence policy lives in the Vault Agent Operating System. This file is the project overlay and decides the project's process (§§1–10).

## 1. Now

Deus owns this block; the lead keeps it current.

- **Active milestone: Clean slate — speed up development** (Deus 2026-11-22: «спочатку давай спростимо максимально і вичистимо старі артефакти системи і тд, все що нам заважатиме, воно залишиться в історії … хочеться зробити максимально чисто … ціль спочатку пришвидшити розробку, а потім перейти до слайсу»). Plan: [docs/milestones/clean-slate.md](docs/milestones/clean-slate.md).
- **Demo 0.1 is frozen as the baseline at `6778466f`.** Deus plays it when he is ready. The `demo-0.1` tag goes on that commit after his answer.
- **Milestone (baseline): Demo 0.1 — the playable HIDZU evening.** From New Game to every ending, in the current look, with nothing broken. Checklist: [docs/milestones/demo-0.1.md](docs/milestones/demo-0.1.md). Approved by Deus 2026-11-22 («Yes, approve»: this process, and Demo 0.1 with Claude as lead).
- **Next milestone, approved: Untagged slice** (Deus 2026-11-22: «Так, слайс Untagged»; visual & gameplay direction per Antigravity's brief approved 2026-11-22). Starts after Clean slate; targets the August street look-and-feel, light HUD (`output/hud-redesign-2026-10-31/`), and core Untagged mechanics. Plan: [docs/milestones/untagged-slice.md](docs/milestones/untagged-slice.md).
- **Combined multi-agent team & strict role routing** (Deus 2026-11-22: «оновимо інструкції згідно з цим, щоб будь який агент/чат Кодекс/Клод/Антігравіті підхоплювали саме тільки свою частину, іншу делегували правильному агенту/харнесу — гру треба збирати зусиллями комбінованими усіх агентів, та дуже виваженого процесу»):
  - **Claude (Opus)** — Milestone lead, coordinator, EN/UK narrative & dialogue craft, fine UI/CSS polish, detail reviews, review gates & commits (when §1 allows).
  - **Antigravity (Gemini 4 Neon)** — Creative & technical director: game design & core-loop evaluation, art direction & visual-reference audits, architecture cuts, unsticking stalled milestones, and direct prototyping when Deus assigns it.
  - **Codex (`gpt-6.2-astra` at `xhigh`)** — Bounded executor (hands) for bulk/mechanical tasks on written briefs (Deus 2026-11-22: «ти будеш координувати роботу, але всі задачі хай виконує кодекс … щоб ми не жгли токени Клода»; «використовуй Астра … скоро там закінчиться підписка і треба по максимуму використати»).
  - Every agent/chat picks up **only** its own lane (§2) and delegates the rest through handoff files and/or harness CLIs (§8).
- **Working title: Untagged** (未登録), replacing The Getaway (Deus 2026-11-22: «так, бери Untagged і переписуй задум»). New premise in Deus's words: «Людина якої не існує. Проти системи. Пройти квест, зламати режим … я не хочу бігти кудись або збігати. Треба міняти.»
  - The hero was in the registry once and someone erased the record (Deus 2026-11-22: «Круче якщо стерли»).
  - The concept lives in `docs/concept/untagged.md`. Demo 0.1 keeps the old story as baseline `6778466f`.
- **Frozen during Clean slate** (preserve `6778466f` behaviour until Clean slate closes):
  - block geometry, collisions and camera;
  - the current HUD: dock, timeline, dialogue window, ending scenes;
  - cast identities;
  - mission rules and the evening timetable.
  - *Unfrozen once the Untagged slice starts:* 2D plates/paint-over/hybrid art, light HUD, camera zoom, scene geometry (if the plate switches), timetable, stealth rules, Paranoia balance and story text (`docs/milestones/untagged-slice.md`).
- **World look:**
  - Demo 0.1 baseline (`6778466f`) uses accepted H3 (`warm-entries-22 / export-23`).
  - **Untagged slice target:** the lived-in August street look (`art/references/get204/production-district-close-nopeople-matte-v2.png`, `street-play-target.png`, `art/references/get205/kitbash-reference2-blend-concept-v1.png`, `output/hud-redesign-2026-10-31/street-1920.jpg`), NOT cold glossy H3.
- **Parked through the Untagged slice.** Do not work on these until this block changes:
  - W3 café and street staging (parked at `f01360de`; its approved decisions stay in `docs/specs/block-1/W3-placement.md`);
  - Y2 street life;
  - C1/C2 3D characters and animation;
  - full A1 audio (the slice uses one small free-licence sound pack only);
  - further H3/Blender Cycles tuning.
- **Review host: `https://untagged.exmachina`** (Deus 2026-11-22: «зроби домен untagged.exmachina і завжди публікуй туди мені для перевірки»). Every build or review page shown to Deus is published there first, and the link goes to him. Publish with `scripts/publish-review.py [YYYY-MM-DD]` from the repo root; setup, rollback and checks are in `docs/ops/review-host.md`. `/version.json` shows which commit is live.
- **Permissions:**
  - commit: during Clean slate, the lead commits each verified pass without asking (Deus 2026-11-22: «Так, коміть сам»); otherwise ask Deus each time;
  - push: never without Deus;
  - Linear `Done`: only after Deus verifies the committed build.

## 2. Roles and harness ownership

Every agent or chat (**Claude**, **Antigravity**, **Codex**) must pick up **only** the work in its lane and delegate everything else to the right harness (§8). Never improvise outside your lane just because a prompt arrived in your chat.

### Ownership matrix

| Work type | Owner harness | Must NOT own (delegate instead) |
| --- | --- | --- |
| Milestone direction, scope, taste, final playtest, commits/pushes (unless §1 grants commit) | **Deus** | Relays between agents |
| Day-to-day milestone coordination, brief writing, receipt acceptance, review gates, publishing to `untagged.exmachina`, EN/UK dialogue & story voice, fine UI/CSS polish, detail reviews, approved commits | **Claude (Opus)** | Bulk refactors/scripts/bots (→ Codex); major look-and-feel or game-design pivots (→ Antigravity + Deus) |
| Game design & core-loop audits, signature mechanics design, art direction & visual-reference checks (composition, camera, lighting, HUD/world balance), cross-system architecture cuts, unsticking stalled milestones, core prototyping when assigned by Deus | **Antigravity (Gemini 4 Neon)** | Routine ticket orchestration & publishing (→ Claude); EN/UK literary dialogue polish (→ Claude); bulk file cleanup/scripts/play-check runs (→ Codex) |
| Executing written briefs in named paths: bulk code cleanup, migrations, asset/mask/Blender scripts, Playwright play-checks, review-page builds, measurements | **Codex (`gpt-6.2-astra`, `xhigh`)** | Game-design, pacing, stealth-fairness, visual-taste or art-direction decisions (→ Antigravity / Claude / Deus); commits, pushes, server start/stop |

### Role rules

- **Deus — director and player.** Sets the milestone, visual/gameplay direction and frozen list; plays review builds; approves L-changes, commits (unless §1 grants them), pushes, publishing and purchases. Does not relay messages between agents.
- **Claude (Opus) — Lead and Coordinator.**
  - Owns the active milestone end to end: plan, briefs, receipt acceptance, EN/UK voice/dialogue, fine UI/CSS craft, review gates and talking to Deus.
  - Delegates bulk/mechanical execution to **Codex** (do not burn Claude tokens on work Codex can execute).
  - Routes creative, visual-reference and major architectural checkpoints to **Antigravity** before locking expensive execution.
- **Antigravity (Gemini 4 Neon) — Creative & Technical Director.**
  - Audits gameplay fun/pacing, mechanics, visual fidelity against locked references, and technical complexity; proposes cuts and structural solutions.
  - Read-only by default during an active Claude-led milestone, except when Deus directly asks it to update instructions, write briefs/specs or prototype a bounded slice component (always recording owned paths in a handoff file).
- **Codex (`gpt-6.2-astra`, `xhigh`) — Bounded Executor.**
  - Works **only** in the paths listed in its handoff brief and writes a factual receipt in the same file.
  - **Code quality bar:** write normal, readable, well-structured TypeScript/Python — **no minified code-golf**, no magic world coordinates buried in inline `if` chains, no full-state `JSON.parse(JSON.stringify(...))` inside hot loops.
  - **Stop-on-design-flaw rule:** if a task reveals an unfair human timing window (e.g. sub-second stealth), broken sightlines, or contradiction with visual references, **stop and report the flaw** in the receipt instead of hiding it behind a bot workaround or silent hack.
  - Never commits, pushes, or starts/stops the `5174` server.
- **Self-triage rule (every chat, every turn):**
  1. Split the request into parts by the Ownership Matrix above.
  2. Execute **only** the part owned by your harness.
  3. For any other part, write a handoff file (§8) and invoke the right harness CLI if available (or report the ready handoff path to Deus in one short line if sandboxed).

## 3. The working loop

1. **Start.** Run the Vault preflight (§11), then read §1, §2 and the active milestone note. Confirm the task belongs to your harness.
2. **Pick.** Take the top unchecked item in the milestone note (or the assigned handoff brief).
3. **Checkpoint before expensive bets.** Before locking a visual base, HUD overhaul, or major mechanic change — and before a milestone's final review gate — the lead requests a short read-only check from **Antigravity** against the references and fun bar.
4. **Change** the smallest playable piece. `main` must always play from New Game to an ending.
5. **Play it in the real game.**
   - Ordinary New Game with real input, at 1920×1080 and 1280×720; add DPR 2 when visuals change.
   - Capture before/after frames of the same spot and state.
   - Automated play-checks prove "nothing crashes", never "the game is fun or fair". Fixtures, injected saves and offline renders support a check; they never replace human play.
6. **Check:** `yarn lint` and `yarn build` green.
7. **Record and commit.** Tick the item in the milestone note with one line of evidence. Commit when §1 allows.
8. **Batch.** Keep anything visual or debatable for the next review gate (§6) instead of stopping on each item.

Preserve other people's staged, unstaged and untracked work; never reset or overwrite it.

## 4. Size of a change

| Size | Examples | Process |
| --- | --- | --- |
| S | Bug, copy, a value, a small placement, cleanup | The lead decides, plays it, writes one line in the milestone note. No spec, register or Linear edit. |
| M | A new piece of a feature inside the milestone | 3–5 lines in the milestone note (goal, done when), then build, play, and show at the next gate. Update the owning spec once, when it lands. |
| L | Touches anything frozen in §1; adds a system; changes geometry, camera, HUD layout, cast identity, licensed sources or save format | Stop. Write a one-page proposal with before/after frames. Deus decides; it becomes a §1 change or a new milestone. |

## 5. What needs Deus

- Milestone scope and order, and what is frozen.
- Any L change.
- Visual acceptance at review gates.
- Commits and pushes (unless §1 grants them), Linear `Done`, publishing, buying assets.

Everything else the lead decides and writes down.

## 6. Review gates

- **A gate is a playable build plus one review page,** `output/review/<YYYY-MM-DD>/index.html`, both published to `https://untagged.exmachina` (§1). The page contains:
  - before/after pairs of the same spot and state;
  - a 3–6 step playtest;
  - known issues;
  - each question as one line with its options.
- **Deus answers each item:** accept, fix or drop. The lead handles all answers in one pass.
- **Frequency:** at least weekly while a milestone is active, or sooner when a group of items is ready.

## 7. One source of truth

| What | Where |
| --- | --- |
| Focus, lead, frozen list, parked list, permissions | §1 of this file |
| Milestone checklist, decisions, evidence, known issues | `docs/milestones/<milestone>.md` |
| How a feature works | Its spec in `docs/specs/`, updated when the feature lands |
| Lasting design rules other features must obey | Decision Register |
| Status for the outside | One Linear issue per milestone (Linear MCP), updated at gates |
| Render receipts, coordinates, pass logs | The build journal or the milestone note, never the register |

- Write each fact in one place and link to it elsewhere.
- `progress/` is optional local scratch.

## 8. Several agents and cross-harness delegation

- **Agents talk through files, not through Deus:** `output/handoff/<YYYY-MM-DD>-<from>-to-<to>-<topic>.md` (use `claude`, `antigravity`, `codex`). Every brief states: **Goal**, **Context / files to read**, **Owned paths**, **Constraints**, **Done when**, and a `## Receipt` section where the receiver replies.
- **Direct CLI delegation (verified on this Mac, 2026-11-22):** when your harness can run local commands outside a restricted sandbox, invoke the target harness directly with the handoff path:
  - **Codex (Executor):** `/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex exec -m gpt-6.2-astra -C "/Users/deus/Projects/The Getaway" … < /dev/null` *(always close stdin in background runs; older CLIs in `~/.local/bin` and Homebrew reject current models)*.
  - **Claude Code (Lead / Narrative / UI):** `/opt/homebrew/bin/claude -p "Read output/handoff/<file>.md and execute your part."` *(run from `/Users/deus/Projects/The Getaway`)*.
  - **Antigravity (Creative & Technical Director):** `/Users/deus/.local/bin/agy -p "Read output/handoff/<file>.md and execute your part."` *(run from `/Users/deus/Projects/The Getaway`; check `agy models` before overriding model)*.
- **Sandbox fallback:** if your harness runs in a sandbox that blocks launching another CLI, **never bypass the sandbox** — write the handoff file cleanly and give Deus one short Ukrainian line naming the handoff file and target harness.
- **Concurrency and ownership:**
  - The milestone note and active handoffs list owned paths; other agents must not edit those paths while a task is in flight.
  - Never commit while another agent has unfinished edits in the working tree.
  - **One active milestone.** Parked work stays parked, and §1 says why.
  - **Clean slate protection:** keep §§1, 2, 8 and 11 (including this three-harness routing contract) intact when trimming `AGENTS.md`.

## 9. Milestone done

- Every ending is reachable from New Game.
- The build plays without errors at 1920×1080 and 1280×720, DPR 1 and 2, and Restart from departure works.
- Deus accepted the last gate.
- `yarn lint` and `yarn build` are green; the work is committed and tagged `demo-<x.y>`.
- The milestone note has a known-issues list.
- §1 points at the next milestone; one line is added to `memory-bank/01 MVP/95 MVP Readiness Checklist.md`; the Vault current-state note is updated.

## 10. Talking to Deus

- **Ukrainian,** plain and short. Lead with the result.
- **Never a bare key** (GET-…, GDR-…, OPEN-…, B1-…): say what it is in words.
- **Every visual question shows two frames,** before and after, of the same spot and state.
- **One question at a time,** with clear options.
- **No slogans, theatre or filler.** Keep technical detail only when it helps a decision.
- **Handoffs between agents are in English.**

## 11. Vault preload

- Freshness gate: before each new task/session, same-task follow-up or compaction/resume, run `node /Users/deus/Projects/Vault-Tec/scripts/vault-preflight.mjs` from this workspace and read the complete output; stop project changes if it fails. Apply the Vault OS `Mandatory Current Vault and Writeback` contract before handoff.
- Before repository work, read `/Users/deus/Projects/Vault-Tec/00 Agent Memory.md`.
- From that entrypoint, preload `/Users/deus/Projects/Vault-Tec/35 Context/Agent Operating System.md`.
- Then read this repo's Source Project overlay: `/Users/deus/Projects/Vault-Tec/90 Admin/Workstream Registry/Source Projects/local-the-getaway.md`.
- Then read this repo's Project Workspace record: `/Users/deus/Projects/Vault-Tec/90 Admin/Workstream Registry/Project Workspaces/the-getaway.md`.
- Before each new session or same-task resume, re-open the Project Workspace record, this file and the active milestone note.
- After compaction or resume, also re-open the Agent Operating System and Source Project overlay.
- Local overrides to Vault defaults: work on `main` in the shared workspace unless Deus asks for a branch; prove live behaviour before closeout; commit only with Deus's permission; Linear `Done` only after Deus verifies.

## 12. Workspace

- App root: `the-getaway/` (Vite, React, TypeScript, Redux Toolkit, Phaser).
- Source: `the-getaway/src/`; runtime assets: `the-getaway/public/`; tests: `the-getaway/src/__tests__/`; build output: `the-getaway/dist/`.
- Use Yarn. From `the-getaway/`: `yarn dev`, `yarn build`, `yarn preview`, `yarn lint`, `yarn test`, `yarn test:watch`.
- Vite dev: `http://localhost:5174`, kept running by the LaunchAgent; navigate to it, never start or stop it. Preview: `http://localhost:4174`. Both use strict ports.
- Runtime secrets belong in `.env.local` with `VITE_` prefixes. Large optimized assets belong in `public/`.
- Follow existing TypeScript/React conventions; keep shared exported APIs explicitly typed.

## 13. Commits

- Message: `type(GET-XXX): imperative summary`, where `type` is `feat`, `fix`, `improvement`, `docs`, `refactor`, `test` or `perf`. The key appears once, and the summary is at most 72 characters.
- Keep history human-only: no AI, agent or tool attribution in authors, committers, subjects, bodies or trailers (`Co-Authored-By`, `Generated-By`, `Assisted-By`).
- Preserve the configured human Git identity. Before pushing, inspect `git log '@{upstream}..HEAD' --format='%an%n%ae%n%cn%n%ce%n%B'`; rewriting pushed history needs Deus.
- Commit only the intended files. Never commit secrets or generated playtest reports unless Deus curates them.

## 14. Testing

- **No tests until the game is finished** (Deus 2026-11-22: «мінімізувати написання тестів - ми палимо мільярди токенів для тестів, які треба писати вже на готову гру, і весь процес дуже буксує поки ми робимо кожну зміну»).
  - Do not write, update or fix unit tests.
  - The Clean slate milestone removes the old suite; git history keeps it.
- **A change is checked by playing it:**
  - `yarn lint` and `yarn build` green;
  - one short play-check run: New Game to an ending by real input;
  - a look at the changed spot.
- No AI Gamer runs and no coverage gates.

## 15. World, art and HUD rules

- **Placement is measured geometry.** Keep the collision footprint, visual base, door anchor and reachability aligned.
  - Change one variable class per pass: footprint, render offset, anchor, or depth/opacity.
  - If a pass moves the wrong edge, restore the baseline first. Runbook: `memory-bank/04 Engineering/Building Positioning Runbook.md`.
- **Provenance.**
  - **Untagged vertical slice exception (2026-11-22):** 2D plates (including the August clean matte plates under `art/references/get204/`), 2D paint-over and hybrid art are explicitly allowed for the slice (`docs/milestones/untagged-slice.md`). Commercial/release source provenance is settled before any public release.
  - For raw 3D Blender packs kept as source masters: record KitBash3D Neo Tokyo 2 / Poly Haven (CC0) provenance; do not run new Cycles lighting tuning passes during the Untagged slice.
- **City detail** must serve gameplay, human scale or readability: no random filler.
- **Actors.**
  - Active Level 0 actors run in `HidzuEpisodeScene` via `the-getaway/src/content/characters/spriteManifest.ts` and `the-getaway/public/characters/`.
  - The only missing-asset fallback is a neutral diagnostic human.
- **HUD.** Each component owns its CSS; use semantic theme tokens; no bundled style blob, no hard-coded colours.
- **Protected sources.** Never delete or overwrite source masters, recovery archives or another agent's uncommitted work.
- **Visual candidates.** The lead rejects weak frames internally. Deus sees the full candidate in the live game, with before/after.

## 16. Canon

- The `memory-bank/` vault describes the game. Entry points:
  - `00 Home.md`;
  - `01 MVP/Game Design.md`;
  - `10 MVP Spine.md`;
  - `11 Level 0 Vertical Slice Contract.md`;
  - `12 Game Design Decision Register.md`;
  - `13 Level 0 Content and State Matrix.md`;
  - `14 Specification Review Queue.md`;
  - `15 Linear Implementation Program.md`;
  - `30 Art Direction (MVP).md`;
  - `95 MVP Readiness Checklist.md`;
  - `03 Lore/Plot Bible.md`;
  - `04 Engineering/Architecture.md` and `Roadmap.md`;
  - `02 Post-MVP/00 Index.md`.
- Block 1 package specs: `docs/specs/block-1/`. Slice decisions: `docs/slice-bible.md`.
- **Process conflicts.** This file decides the process. Where older process rules in the canon or in specs conflict with §§1–10, this file wins. Examples: documentation-first entry gates, per-change Linear rewrites, approval of every coordinate, separate progress notes per ticket.
- The previous process text is in git history at `4b74a0cd`.
