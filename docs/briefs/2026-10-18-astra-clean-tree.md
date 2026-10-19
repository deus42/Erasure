# Brief for Astra: commit or discard your uncommitted work

Date: 2026-10-18. From Deus.

## Why

The next step (F0/D0) edits the canonical docs in `memory-bank/`. Many of them already carry your uncommitted changes. Before that work starts, the tree must contain only intentional, committed work. Do not start anything else until this is done.

## What is in the tree now (`main`, on top of `d563eeb2`)

| Group | Count | Examples |
| --- | --- | --- |
| Modified docs | 17 | `memory-bank/01 MVP/10, 11, 12, 13, 14, 15, 30, 32, 44, 45, 48, 95`, `Game Design.md`, `04 Engineering/Architecture.md`, `Roadmap.md`, `3D-to-2D Sprite Pipeline (Blender POC).md`, `docs/superpowers/plans/2026-08-12-get-205-reference-native-rebuild.md` |
| Modified code | 17 | `src/components/ui/DialogueOverlay.tsx`, `content/levels/level0/layoutContract.ts`, `game/level0/art/get204City.ts`, `get205HidzuRuntime.ts`, `layout/get205LayoutV8.ts`, `scene/Level0Scene.ts`, `scene/selectiveOcclusion.ts`, `game/playtest/playtestContractV2.ts`, their tests, `tools/ai-playtester/v2/browserRuntime.ts`, `gate.ts`, two `the-getaway/scripts/*` |
| Modified v6 pipeline | 5 | `art/blender/get205/scripts/*v6*`, `manifests/reference-delta-v6-hero.json` |
| Modified other | 2 | `.gitignore` (one ignore line), `progress/GET-205.md` |
| Deleted assets | 653 | `public/environment/level0/` (308), 12 legacy sets in `public/characters/` (301), `public/portraits/level0/` (13), `public/buildings/level0/` (18), `public/atlases/*` (10), `public/normals/*` (3) |
| Untracked | 218 | `art/blender/get205/composition-frame/` (56, 163 MB), `scripts/` (40), `manifests/` (30), `the-getaway/scripts/*get205*` (~40), 4 files in `src/game/level0/` (`get205ComposedR4Diagnostic.ts`, `get205UserPlanCompactBlueHourDiagnostic.ts`, `layout/get205UserPlanCompact.ts` and its test) |

## Must keep

1. **Portraits.** Restore all 13: `git restore the-getaway/public/portraits/level0/`. Code still references them (`dialoguePortraits.ts:38,46,54`, `spriteManifest.ts:215,306`), and Deus kept the GET-206 portraits on 2026-10-18.
2. **Source of the live plates.** Commit:
   - `composition-frame/accepted-2026-10-16/`: `compose.py`, `surface_study.py`, `acceptance.json`, `study.json`, `verification.json`, `composition.png`, and `composition.blend` (26 MB; the repo already tracks one `.blend`).
   - `composition-frame/runtime-export/`: `export.py`, `geometry.json`.
   - `art/blender/get205/scripts/build_hidzu_episode.py`.
   - Do not commit the iteration evidence (`pass-*`, `continued-*`, `before-*`, `composition.blend1`, `full-comparison.png`, logs). Leave it on disk.
3. **Wet bake recipe.** It is the look reference for W1. Commit `scripts/build_wet_blue_black_v4.py`, `render_wet_blue_black_{merge,samples,states}.py` and `manifests/wet-blue-black-v4*.json`. Do not delete `art/blender/get205/.generated/wet-blue-black-v4/` (ignored, stays on disk).

## Do not touch (Claude's work)

- `AGENTS.md` (AI Gamer advisory edit).
- The last section of `progress/GET-205.md`: `## 2026-10-18 — AI Gamer becomes advisory; independent verification of d563eeb2`. Stage your own hunks with `git add -p` and leave this one unstaged.
- `docs/slice-bible.md`, `docs/superpowers/plans/2026-10-18-*.md`, `docs/briefs/`, `reports/the-getaway-*-2026-10-18.md`.

## Your call, with a reason for each

Commit or discard, and say which and why:

- every modified doc and code file listed above;
- the v6 pipeline edits;
- the rejected experiments (r3, r4, v8, compact user-plan, density, Fable greybox): their untracked scripts, tests, manifests and the 4 `src/game/level0` files. They must not stay in live code paths. Either delete them or commit them as clearly labeled history outside `src/`;
- the asset deletions other than portraits. Delete only what nothing live or tested references.

Not sure whose a file is, or whether it is still needed: ask Deus. Do not guess.

Also check `docs/research/`, `docs/superpowers/plans/2026-09-03-get-205-loading-court-correction.md`, `docs/superpowers/specs/2026-09-03-*.md` and `reports/the-getaway-intent-history-audit-2026-10-15.md`. If they are yours, commit or discard them; if not, leave them alone.

## How to commit

- Separate commits by group: docs, live-plate source, wet recipe, portrait restore, asset cleanup, experiments. Harness changes (`tools/ai-playtester`, `playtestContractV2.ts`) go under GET-179, not GET-205.
- Message format: `type(GET-XXX): imperative summary`, at most 72 characters. Human-only history: no AI or tool attribution, no `Co-Authored-By`.
- Before each code or asset commit, from `the-getaway/`: `yarn lint`, `yarn build`, `yarn test --runInBand`, `yarn sprites:validate`. Then New Game must start and reach the street.
- Do not push. Do not change gameplay, art or UI. This is cleanup only.

## Done when

`git status --short` shows only Claude's files from the list above. Report to Deus:

- the list of commits;
- what you discarded and why;
- the final `git status --short`.
