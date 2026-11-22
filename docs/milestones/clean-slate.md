# Clean slate — speed up development

Status: active since 2026-11-22. Deus: «спочатку давай спростимо максимально і вичистимо старі артефакти системи і тд, все що нам заважатиме, воно залишиться в історії якщо треба можна буде повернути … хочеться зробити максимально чисто, також мінімізувати написання тестів … ціль спочатку пришвидшити розробку, а потім перейти до слайсу».

Lead: Claude (coordinates). Executor: Codex (`gpt-6.2-astra`, xhigh). Next: the [Untagged slice](untagged-slice.md). Baseline: Demo 0.1 at `6778466f`.

## Goal

The smallest code, asset and document set that still plays the current HIDZU evening from New Game to every ending, so every later change is cheap.

Removal rules:
- Anything tracked is removed from the tree; git history keeps it.
- Anything untracked or ignored moves out of the repo to `~/Archive/the-getaway/2026-11-22/`; nothing untracked is deleted.
- Source masters stay: Blender scripts and sources, KitBash3D and Poly Haven sources, the H3 builder.

## Checklist

1. [ ] **Inventory** (read-only). One table of every removal candidate: path, size, why it is unused, the evidence, and the action (remove / archive / keep). Covers:
   - code reachable from the entry point;
   - unused `public/` assets;
   - unused npm dependencies and `package.json` scripts;
   - lint validators that only guard dead data;
   - the test suite and the AI Gamer harness;
   - docs and canon with their references;
   - the bulky ignored and untracked folders (`output/` 11 GB, `art/` 9.8 GB).
2. [ ] **Code.**
   - Remove:
     - the unreachable 2025 combat-RPG code;
     - the dead Redux slices;
     - `Level0Scene` and the legacy `MainScene` rig;
     - the old operation dialogue;
     - unused content, scripts and dependencies.
   - Slim `yarn lint` to what guards live code.
3. [ ] **Tests.** Remove the Jest suite, its config and dependencies, and the AI Gamer harness. Add one tracked play-check script: New Game → public route → success, and the service route, by real input. It is the only regression check.
4. [ ] **Assets.** Remove the unused files in `the-getaway/public/`.
5. [ ] **Docs.**
   - Keep only:
     - `AGENTS.md`;
     - one living game document `docs/game.md` of at most three pages, holding the current rules and values, cast, evening timetable and endings;
     - `docs/concept/untagged.md`;
     - the milestone notes.
   - Remove the rest from the tree, including `memory-bank/`, the old specs, `docs/superpowers/` and the slice bible.
   - Update `AGENTS.md` §16 and the Vault source overlay.
6. [ ] **Bulk outside git.** Move old renders and evidence out of `output/` and `art/` into the archive folder. Keep the source masters and today's handoff, review and audit folders.
7. [ ] **Process.** Cut `AGENTS.md` to what an agent needs to work.
8. [ ] **Close.**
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

Started. Inventory handed to Codex (task T8).
