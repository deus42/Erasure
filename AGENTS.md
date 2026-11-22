# The Getaway Agent Guide

This is the one place every agent reads for The Getaway: who does what, how work moves, and what is in focus now. Deus gives instructions here (§1) or in chat. When Deus gives a lasting instruction in chat, the agent that received it copies it into §1 as one dated line with his words.

Shared execution, safety and evidence policy lives in the Vault Agent Operating System. This file is the project overlay and decides the project's process (§§1–10).

## 1. Now

Deus owns this block; the lead keeps it current.

- **Active milestone: Clean slate — speed up development** (Deus 2026-11-22: «спочатку давай спростимо максимально і вичистимо старі артефакти системи і тд, все що нам заважатиме, воно залишиться в історії … хочеться зробити максимально чисто … ціль спочатку пришвидшити розробку, а потім перейти до слайсу»). Plan: [docs/milestones/clean-slate.md](docs/milestones/clean-slate.md).
- **Demo 0.1 is frozen as the baseline at `6778466f`.** Deus plays it when he is ready. The `demo-0.1` tag goes on that commit after his answer.
- **Milestone (baseline): Demo 0.1 — the playable HIDZU evening.** From New Game to every ending, in the current look, with nothing broken. Checklist: [docs/milestones/demo-0.1.md](docs/milestones/demo-0.1.md). Approved by Deus 2026-11-22 («Yes, approve»: this process, and Demo 0.1 with Claude as lead).
- **Next milestone, approved: Untagged slice** (Deus 2026-11-22: «Так, слайс Untagged»). The HIDZU evening, on this same scene, becomes the first Untagged case. Plan: [docs/milestones/untagged-slice.md](docs/milestones/untagged-slice.md). It starts after the Clean slate milestone; until then only planning and concept work.
- **Lead and coordinator:** Claude. **Executor of every task:** Codex, model `gpt-6.2-astra` at `xhigh` (Deus 2026-11-22: «ти будеш координувати роботу, але всі задачі хай виконує кодекс … щоб ми не жгли токени Клода»; «використовуй Астра … скоро там закінчиться підписка і треба по максимуму використати»).
  - Run it with the CLI bundled in the ChatGPT app: `/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex exec -m gpt-6.2-astra -C "/Users/deus/Projects/The Getaway" …`. Close stdin (`< /dev/null`) when it runs in the background, or it waits for input forever. The older CLIs in `~/.local/bin` and Homebrew reject the current models.
  - Each task goes through a handoff file (§8). Claude briefs, checks the result in the live game and reports to Deus.
- **Working title: Untagged** (未登録), replacing The Getaway (Deus 2026-11-22: «так, бери Untagged і переписуй задум»). New premise in Deus's words: «Людина якої не існує. Проти системи. Пройти квест, зламати режим … я не хочу бігти кудись або збігати. Треба міняти.»
  - The concept draft lives in `docs/concept/untagged.md`. Canon, specs and the game change only after Deus accepts it.
  - Demo 0.1 keeps the current story until then.
- **Frozen for this milestone:**
  - block geometry, collisions and camera;
  - the current HUD: dock, timeline, dialogue window, ending scenes;
  - cast identities;
  - mission rules and the evening timetable.
- **World look: H3 accepted** by Deus 2026-11-22 («Accept H3»): the candidate published in `the-getaway/public/environment/hidzu-wet/` (`warm-entries-22 / export-23`). Not committed yet; it goes into the next commit Deus approves.
- **Parked through Demo 0.1 and the Untagged slice.** Do not work on these until this block changes:
  - W3 café and street staging (parked at `f01360de`; its approved decisions stay in `docs/specs/block-1/W3-placement.md`);
  - Y2 street life;
  - C1/C2 characters;
  - the HUD redesign mockup (2026-10-31);
  - A1 audio;
  - further H3 tuning.
- **Review host: `https://untagged.exmachina`** (Deus 2026-11-22: «зроби домен untagged.exmachina і завжди публікуй туди мені для перевірки»). Every build or review page shown to Deus is published there first, and the link goes to him. Publish with `scripts/publish-review.py [YYYY-MM-DD]` from the repo root; setup, rollback and checks are in `docs/ops/review-host.md`. `/version.json` shows which commit is live.
- **Permissions:**
  - commit: during Clean slate, the lead commits each verified pass without asking (Deus 2026-11-22: «Так, коміть сам»); otherwise ask Deus each time;
  - push: never without Deus;
  - Linear `Done`: only after Deus verifies the committed build.

## 2. Roles

- **Deus — director and player.**
  - Sets the milestone and what is frozen.
  - Plays review builds; accepts, rejects or reorders.
  - Approves commits, pushes and anything outside the milestone.
  - Does not relay messages between agents.
- **Lead — one agent per milestone; coordinates.**
  - Owns the milestone end to end: plan, briefs, decisions, acceptance of each result, the review gates and talking to Deus.
  - Hands every task to the executor; does not spend its own tokens on execution it can delegate.
  - Decides everything inside the milestone's scope. Asks Deus only for §5 items.
- **Executor — Codex, on the lead's brief.**
  - Does the work: code, scripts, playthroughs, frames, docs, review pages.
  - Works only in the paths the brief lists; never commits, pushes, or starts/stops the 5174 server.
  - Writes its receipt in the same handoff file: what changed, how it was checked, what is still open.
- **Reviewer — on the lead's request.**
  - Read-only. Reviews a diff or a candidate and writes findings to `output/reviews/`.
  - Never edits the lead's files.
- **Specialist — on the lead's request.**
  - Does one bounded job from a written brief, for example a Blender render pass.
  - Touches only the paths the brief lists; returns files plus a short receipt.
- **Any agent that is not the lead** does not start milestone work on its own. If Deus asks it directly, it records the request in §1, or tells the lead through a handoff file (§8).

## 3. The working loop

1. **Start.** Run the Vault preflight (§11), then read §1 and the milestone note.
2. **Pick.** Take the top unchecked item in the milestone note.
3. **Change** the smallest playable piece. `main` must always play from New Game to an ending.
4. **Play it in the real game.**
   - Ordinary New Game with real input, at 1920×1080 and 1280×720; add DPR 2 when visuals change.
   - Capture before/after frames of the same spot and state.
   - Fixtures, injected saves and offline renders support a check; they never replace it.
5. **Check:** `yarn lint` and `yarn build` green.
6. **Record and commit.** Tick the item in the milestone note with one line of evidence. Commit when §1 allows.
7. **Batch.** Keep anything visual or debatable for the next review gate (§6) instead of stopping on each item.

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

## 8. Several agents

- **Agents talk through files, not through Deus:** `output/handoff/<YYYY-MM-DD>-<from>-to-<to>.md`, with the task, owned paths and done when. The reply goes in the same file.
- **The milestone note lists the lead's owned paths;** others do not edit them.
- **One active milestone.** Parked work stays parked, and §1 says why.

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
  - Every production building and pack-derived prop keeps named provenance to its KitBash3D Neo Tokyo 2 asset, at native scale unless Deus approves an exception.
  - Plants come from Poly Haven (CC0); authored objects come from the package build script.
  - AI concepts may guide look and composition, never geometry or source identity.
- **City detail** must serve gameplay, human scale or readability: no random filler.
- **Actors.**
  - Level 0 actors use the manifest pipeline (`the-getaway/src/content/characters/spriteManifest.ts`, `the-getaway/public/characters/<spriteSetId>/`) through `Level0Scene` and its per-sheet loader.
  - The only missing-asset fallback is a neutral diagnostic human. The legacy `MainScene` rig stays dormant.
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
