# Clean slate — speed up development

Status: done 2026-11-22. Deus: «спочатку давай спростимо максимально і вичистимо старі артефакти системи і тд, все що нам заважатиме, воно залишиться в історії якщо треба можна буде повернути … хочеться зробити максимально чисто, також мінімізувати написання тестів … ціль спочатку пришвидшити розробку, а потім перейти до слайсу».

Lead: Claude (coordinates). Executor: Codex (`gpt-6.2-astra`, xhigh). Next: the [Untagged slice](untagged-slice.md). Baseline: Demo 0.1 at `6778466f`.

## Goal

The smallest code, asset and document set that still plays the current HIDZU evening from New Game to every ending, so every later change is cheap.

Removal rules:
- Anything tracked is removed from the tree; git history keeps it.
- Anything untracked or ignored moves out of the repo to `~/Archive/the-getaway/2026-11-22/`; nothing untracked is deleted.
- Source masters stay: Blender scripts and sources, KitBash3D and Poly Haven sources, the H3 builder.
- The slice's visual references stay in the tree (Neon's brief, pasted by Deus 2026-11-22):
  - `art/references/get204/`;
  - `art/references/get205/kitbash-reference2-blend-concept-v1.png`;
  - `art/painterly/level0/master-style-board.png`;
  - the two `art/actors/get206/references/grounded-*-board-v1.png`;
  - `art/references/b1-v10/h3-developed-v5/H3B-observation.png`;
  - `output/hud-redesign-2026-10-31/`;
  - `output/look/`.
- Time limit: 1–2 days. This is not a perfect refactor.

## Checklist

1. [x] **Inventory** (read-only). One table of every removal candidate: path, size, why it is unused, the evidence, and the action (remove / archive / keep). Covers:
   - code reachable from the entry point;
   - unused `public/` assets;
   - unused npm dependencies and `package.json` scripts;
   - lint validators that only guard dead data;
   - the test suite and the AI Gamer harness;
   - docs and canon with their references;
   - the bulky ignored and untracked folders (`output/` 11 GB, `art/` 9.8 GB).
2. [x] **Code.** This also replaces the whole-run deep copy on every scene sync (`JSON.parse(JSON.stringify(run))`).
   - Remove:
     - the unreachable 2025 combat-RPG code;
     - the dead Redux slices;
     - `Level0Scene` and the legacy `MainScene` rig;
     - the old operation dialogue;
     - unused content, scripts and dependencies.
   - Slim `yarn lint` to what guards live code.
3. [x] **Tests.** Remove the Jest suite, its config and dependencies, and the AI Gamer harness. Add one tracked play-check script: New Game → public route → success, and the service route, by real input. It is the only regression check.
4. [x] **Assets.** Remove the unused files in `the-getaway/public/`.
5. [x] **Docs.**
   - Keep only:
     - `AGENTS.md`;
     - one living game document `docs/game.md` of at most three pages, holding the current rules and values, cast, evening timetable and endings;
     - `docs/concept/untagged.md`;
     - the milestone notes.
   - Remove the rest from the tree, including `memory-bank/`, the old specs, `docs/superpowers/` and the slice bible.
   - Update `AGENTS.md` §16 and the Vault source overlay.
6. [x] **Bulk outside git.** Move old renders and evidence out of `output/` and `art/` into the archive folder. Keep the source masters and today's handoff, review and audit folders.
7. [x] **Process.** Cut `AGENTS.md` to what an agent needs to work. Keep §§1, 2, 8 and 11 intact: the three-harness ownership matrix, the self-triage rule, the verified CLIs, and the Codex quality and stop guardrails (Antigravity's handoff `output/handoff/2026-11-22-antigravity-to-claude-team-routing.md`).
8. [x] **Close.**
   - Lint, build and play-check green.
   - Tree clean.
   - Before/after numbers: files, lines of code, repo size, `dist/` size, lint and build time.
   - Commits; Vault note.

## Done when

- A New Game plays to success on both routes and reaches all five endings, exactly as at `6778466f`.
- `yarn lint` and `yarn build` are green and faster.
- The tree is clean and only live things remain.

## Decisions

| Date | Decision | Deus's words |
| --- | --- | --- |
| 2026-11-22 | Clean slate first, then the Untagged slice | «ціль спочатку пришвидшити розробку, а потім перейти до слайсу» |
| 2026-11-22 | No tests until the game is finished; the old suite goes | «мінімізувати написання тестів … тести, які треба писати вже на готову гру» |

## Progress log

### 2026-11-22

Started. Codex finished the inventory (task T8): `output/clean-slate/inventory.md` and `.json`, 1,604 rows with evidence. Removal candidates by pass:
- code: 271 files, 65 k lines;
- tests and harness: 261 files, 49 k lines;
- assets: 341 files, 7.4 MB;
- docs: 89 files, 15 k lines;
- bulk: 18.9 k files, 12.1 GB moved out of the repo.

Lead decisions on top of the inventory:
- the in-game design bible goes;
- old-save compatibility goes (there are no players);
- the H3 builder stays untouched, and a rebuild needs a checkout of `6778466f`.

Running now:
- T9 (Codex): the play-check, then the tests and the dead code;
- T10 (Codex), in parallel: the bulk archive to `~/Archive/the-getaway/2026-11-22/`.
- T10 was stopped before it moved anything. It was relaunched with the keep list above.
- T9 was cut off by a session restart around 16:30, partway through, with no receipt. It was resumed detached at about 16:45 from the partial tree.

**Bulk pass (Codex T10) done.**
- Moved 18,860 files (12.1 GB) to `~/Archive/the-getaway/2026-11-22/`, with checksums, `MANIFEST.json` and a restore `README.md`. `output/` went from 11.5 GB to 238 MB.
- The keep list is intact.
- Four old tracked GET-155 renders are staged for removal. Commit waits until T9 finishes (AGENTS §8: never commit while another agent has unfinished edits).

**Code and tests (Codex T9) committed `e6f283b2`.** The lead re-ran lint (2 s), build (5 s) and `yarn playcheck --route public` (pass).
- 613 files removed and `yarn playcheck` added.
- App code went from 755 files and 165,356 lines to 143 files and 33,087 lines. The JS bundle is 19.9% smaller.
- Lint went from minutes to 2.8 s, build to 6 s.
- The scene sync no longer deep-copies the whole run.
- Verified: both routes at EN 1920 and UK 1280 DPR 2; midnight, bittersweet, capture and breakdown; Continue, the language switch and Restart from departure.
- The four old GET-155 renders were removed in `5a661d7e`. The routing docs went in at `08ee489c`.
- Running now: T11, which covers assets, docs (`docs/game.md` replaces the old canon) and the `AGENTS.md` references.

**Assets, docs and AGENTS (Codex T11).** Committed `6b4955a7` (assets) and `f4ccdcf7` (docs). The lead re-ran sprites:validate, lint, build and `yarn playcheck --route service`: all green.
- `public/` went from 374 files to 29, and `dist/` to 35 MB. Network logs over both routes and the other endings show 1,404 requests with zero failures.
- `docs/game.md` (two pages) replaces the old canon. 94 tracked docs left the tree. The five docs with uncommitted edits by other agents, and the untracked research, were archived first.
- The Vault source overlay was regenerated by its own generator.
- `AGENTS.md` §§1, 2, 8 and 11 are unchanged; the other references follow the clean tree.
- The observation-lens reference is now tracked (`9924c1d7`).

**Close, 2026-11-22.**

| | Before (`6778466f`) | After (`9924c1d7`) |
| --- | --- | --- |
| Tracked files | 1,786 | 737, mostly art source masters |
| App code | 755 files, 165 k lines | 143 files, 33 k lines |
| `public/` | 374 files | 29 files |
| `dist/` | 122 MiB | 35 MB |
| Lint, build | minutes | 2–3 s, 5–6 s |
| `output/` working folder | 11.5 GB | 0.27 GB, the rest archived |
| Tests | 183 Jest files and the AI Gamer harness | one `yarn playcheck` |

- Published to `https://untagged.exmachina` at `9924c1d7`.
- Known: `.claude/` stays untracked as local preview config.
- Known: `untagged.exmachina` name lookup is intermittent because Tailscale DNS on the Mac is affected. All `.exmachina` domains are hit the same way. The direct IP works.

