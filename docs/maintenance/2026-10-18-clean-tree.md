# Cleanup decisions — 2026-10-18

Baseline: `d563eeb273dc2194e4df5b2ca30faa938dc70d2f`. Cleanup only; no new gameplay, art or UI.

## Original modified files

| File | Decision | Reason |
| --- | --- | --- |
| `.gitignore` | Restore to baseline | Discard old one-off ignore; replace with scoped rules preserving local iteration evidence. |
| `art/blender/get205/manifests/reference-delta-v6-hero.json` | Restore to baseline | Discard unfinished v6 experimental pipeline edits; retain the committed pipeline. |
| `art/blender/get205/scripts/derive_reference_native_v6_dense_r1_live_occluders.py` | Restore to baseline | Discard unfinished v6 experimental pipeline edits; retain the committed pipeline. |
| `art/blender/get205/scripts/render_reference_native_v6_dense_r1_live_cutout_masks.py` | Restore to baseline | Discard unfinished v6 experimental pipeline edits; retain the committed pipeline. |
| `art/blender/get205/scripts/render_reference_native_v6_greybox.py` | Restore to baseline | Discard unfinished v6 experimental pipeline edits; retain the committed pipeline. |
| `art/blender/get205/scripts/validate_reference_native_v6_dense_r1_plate_registration.py` | Restore to baseline | Discard unfinished v6 experimental pipeline edits; retain the committed pipeline. |
| `docs/superpowers/plans/2026-08-12-get-205-reference-native-rebuild.md` | Restore to baseline | Discard stale compact/v8 governance or experimental plan additions; retain committed documentation for the later authorized specification pass. |
| `memory-bank/01 MVP/10 MVP Spine.md` | Restore to baseline | Discard stale compact/v8 governance or experimental plan additions; retain committed documentation for the later authorized specification pass. |
| `memory-bank/01 MVP/11 Level 0 Vertical Slice Contract.md` | Restore to baseline | Discard stale compact/v8 governance or experimental plan additions; retain committed documentation for the later authorized specification pass. |
| `memory-bank/01 MVP/12 Game Design Decision Register.md` | Restore to baseline | Discard stale compact/v8 governance or experimental plan additions; retain committed documentation for the later authorized specification pass. |
| `memory-bank/01 MVP/13 Level 0 Content and State Matrix.md` | Restore to baseline | Discard stale compact/v8 governance or experimental plan additions; retain committed documentation for the later authorized specification pass. |
| `memory-bank/01 MVP/14 Specification Review Queue.md` | Restore to baseline | Discard stale compact/v8 governance or experimental plan additions; retain committed documentation for the later authorized specification pass. |
| `memory-bank/01 MVP/15 Linear Implementation Program.md` | Restore to baseline | Discard stale compact/v8 governance or experimental plan additions; retain committed documentation for the later authorized specification pass. |
| `memory-bank/01 MVP/30 Art Direction (MVP).md` | Restore to baseline | Discard stale compact/v8 governance or experimental plan additions; retain committed documentation for the later authorized specification pass. |
| `memory-bank/01 MVP/32 GET-205 Reference-Native Layout Contract.md` | Restore to baseline | Discard stale compact/v8 governance or experimental plan additions; retain committed documentation for the later authorized specification pass. |
| `memory-bank/01 MVP/44 Safehouse, Save & Restart Attempt.md` | Restore to baseline | Discard stale compact/v8 governance or experimental plan additions; retain committed documentation for the later authorized specification pass. |
| `memory-bank/01 MVP/45 HUD & Information Architecture.md` | Restore to baseline | Discard stale compact/v8 governance or experimental plan additions; retain committed documentation for the later authorized specification pass. |
| `memory-bank/01 MVP/48 Actors & Portraits.md` | Restore to baseline | Discard stale compact/v8 governance or experimental plan additions; retain committed documentation for the later authorized specification pass. |
| `memory-bank/01 MVP/95 MVP Readiness Checklist.md` | Restore to baseline | Discard stale compact/v8 governance or experimental plan additions; retain committed documentation for the later authorized specification pass. |
| `memory-bank/01 MVP/Game Design.md` | Restore to baseline | Discard stale compact/v8 governance or experimental plan additions; retain committed documentation for the later authorized specification pass. |
| `memory-bank/04 Engineering/3D-to-2D Sprite Pipeline (Blender POC).md` | Restore to baseline | Discard stale compact/v8 governance or experimental plan additions; retain committed documentation for the later authorized specification pass. |
| `memory-bank/04 Engineering/Architecture.md` | Restore to baseline | Discard stale compact/v8 governance or experimental plan additions; retain committed documentation for the later authorized specification pass. |
| `memory-bank/04 Engineering/Roadmap.md` | Restore to baseline | Discard stale compact/v8 governance or experimental plan additions; retain committed documentation for the later authorized specification pass. |
| `the-getaway/scripts/build-get205-dense-r1-live-cutouts.py` | Restore to baseline | Discard stale experiment/unfinished behavior deltas. Only the narrow retirement of the committed v8 route is added separately. |
| `the-getaway/scripts/validate-get205-reference-delta.mjs` | Restore to baseline | Discard stale experiment/unfinished behavior deltas. Only the narrow retirement of the committed v8 route is added separately. |
| `the-getaway/src/components/ui/DialogueOverlay.tsx` | Restore to baseline | Discard stale experiment/unfinished behavior deltas. Only the narrow retirement of the committed v8 route is added separately. |
| `the-getaway/src/content/levels/level0/layoutContract.ts` | Restore to baseline | Discard stale experiment/unfinished behavior deltas. Only the narrow retirement of the committed v8 route is added separately. |
| `the-getaway/src/game/level0/art/__tests__/get205HidzuRuntime.test.ts` | Restore to baseline | Discard stale experiment/unfinished behavior deltas. Only the narrow retirement of the committed v8 route is added separately. |
| `the-getaway/src/game/level0/art/__tests__/get205SceneTransitionIntegration.test.ts` | Restore to baseline | Discard stale experiment/unfinished behavior deltas. Only the narrow retirement of the committed v8 route is added separately. |
| `the-getaway/src/game/level0/art/get204City.ts` | Restore to baseline | Discard stale experiment/unfinished behavior deltas. Only the narrow retirement of the committed v8 route is added separately. |
| `the-getaway/src/game/level0/art/get205HidzuRuntime.ts` | Restore to baseline | Discard stale experiment/unfinished behavior deltas. Only the narrow retirement of the committed v8 route is added separately. |
| `the-getaway/src/game/level0/layout/__tests__/get205LayoutV8.test.ts` | Restore to baseline | Discard stale experiment/unfinished behavior deltas. Only the narrow retirement of the committed v8 route is added separately. |
| `the-getaway/src/game/level0/layout/__tests__/level0LayoutContract.test.ts` | Restore to baseline | Discard stale experiment/unfinished behavior deltas. Only the narrow retirement of the committed v8 route is added separately. |
| `the-getaway/src/game/level0/layout/get205LayoutV8.ts` | Restore to baseline | Discard stale experiment/unfinished behavior deltas. Only the narrow retirement of the committed v8 route is added separately. |
| `the-getaway/src/game/level0/scene/Level0Scene.ts` | Restore to baseline | Discard stale experiment/unfinished behavior deltas. Only the narrow retirement of the committed v8 route is added separately. |
| `the-getaway/src/game/level0/scene/__tests__/selectiveOcclusion.test.ts` | Restore to baseline | Discard stale experiment/unfinished behavior deltas. Only the narrow retirement of the committed v8 route is added separately. |
| `the-getaway/src/game/level0/scene/selectiveOcclusion.ts` | Restore to baseline | Discard stale experiment/unfinished behavior deltas. Only the narrow retirement of the committed v8 route is added separately. |
| `the-getaway/src/game/playtest/playtestContractV2.ts` | Restore to baseline | Discard compact-entry harness deltas; no GET-179 implementation remains. |
| `tools/ai-playtester/v2/browserRuntime.ts` | Restore to baseline | Discard compact-entry harness deltas; no GET-179 implementation remains. |
| `tools/ai-playtester/v2/gate.ts` | Restore to baseline | Discard compact-entry harness deltas; no GET-179 implementation remains. |

## Assets

All 653 proposed deletions canceled: 13 portraits, 301 character files, 308 environment files, 18 building files, 10 atlas files and 3 normals. These families are still referenced by manifests, runtime/loaders or tests. All restored blobs match the baseline. This creates no new diff and no empty portrait/asset commit.

## Removed experimental files

All files below are checksum-verified in the recovery archive before removal. They are rejected iteration scripts, manifests, tests or diagnostic modules, not accepted production source. Existing tracked manifests referring to them do so under historical metadata; no retained code/test import points to a removed file.

- `art/blender/get205/manifests/dense-four-block-v5-coverage-r1.json`
- `art/blender/get205/manifests/dense-four-block-v5.json`
- `art/blender/get205/manifests/get205-preserved-topology-v1.json`
- `art/blender/get205/manifests/get205-route-probes-v1.json`
- `art/blender/get205/manifests/neo-tokyo2-building-catalog-v2.json`
- `art/blender/get205/manifests/neo-tokyo2-building-classification-v1.json`
- `art/blender/get205/manifests/neo-tokyo2-building-components-v1.json`
- `art/blender/get205/manifests/reference-delta-v7-user-plan-compact-hero.json`
- `art/blender/get205/manifests/reference-native-v6-composed-r3-live-blue-hour.json`
- `art/blender/get205/manifests/reference-native-v6-composed-r3-source-hero.json`
- `art/blender/get205/manifests/reference-native-v6-composed-r3.json`
- `art/blender/get205/manifests/reference-native-v6-composed-r4-live-blue-hour.json`
- `art/blender/get205/manifests/reference-native-v6-composed-r4-source-hero.json`
- `art/blender/get205/manifests/reference-native-v6-composed-r4.json`
- `art/blender/get205/manifests/reference-native-v7-dense.json`
- `art/blender/get205/manifests/reference-native-v7-user-corrected-r1.json`
- `art/blender/get205/manifests/reference-native-v7-user-corrected-r2.json`
- `art/blender/get205/manifests/reference-native-v7-user-corrected-r3-source-hero.json`
- `art/blender/get205/manifests/reference-native-v7-user-corrected-r3-source-plan.json`
- `art/blender/get205/manifests/reference-native-v7-user-corrected-r3.json`
- `art/blender/get205/manifests/reference-native-v7-user-plan-compact-live-blue-hour.json`
- `art/blender/get205/manifests/reference-native-v7-user-plan-compact-source-hero.json`
- `art/blender/get205/manifests/reference-native-v7-user-plan-compact-source-plan.json`
- `art/blender/get205/manifests/reference-native-v8-fable-r1.json`
- `art/blender/get205/scripts/build_dense_four_block_v5.py`
- `art/blender/get205/scripts/build_reference2_building_mask.py`
- `art/blender/get205/scripts/build_reference_native_user_corrected_r3_source_hero.py`
- `art/blender/get205/scripts/build_reference_native_v6_composed_r3_greybox.py`
- `art/blender/get205/scripts/build_reference_native_v6_composed_r3_source_hero.py`
- `art/blender/get205/scripts/build_reference_native_v6_composed_r4_greybox.py`
- `art/blender/get205/scripts/build_reference_native_v6_composed_r4_source_hero.py`
- `art/blender/get205/scripts/build_reference_native_v6_cutouts.py`
- `art/blender/get205/scripts/build_reference_native_v7_user_plan_compact_source_hero.py`
- `art/blender/get205/scripts/build_reference_native_v8_fable_r1_greybox.py`
- `art/blender/get205/scripts/compact_ground_ownership.py`
- `art/blender/get205/scripts/compose_fable_r1_city_composer.py`
- `art/blender/get205/scripts/compose_reference_native_v8_fable_r1_evidence.py`
- `art/blender/get205/scripts/fingerprint_connected_components.py`
- `art/blender/get205/scripts/inspect_camera_pixels.py`
- `art/blender/get205/scripts/inspect_dense_four_block_v5_visibility.py`
- `art/blender/get205/scripts/inspect_neo_tokyo_building_seed_groups.py`
- `art/blender/get205/scripts/inspect_neo_tokyo_source_regions.py`
- `art/blender/get205/scripts/inspect_reference_native_v6_composed_source_projection.py`
- `art/blender/get205/scripts/inspect_reference_native_v6_composed_transit_occlusion.py`
- `art/blender/get205/scripts/inspect_scene_state.py`
- `art/blender/get205/scripts/plan_reference_native_v7_dense.py`
- `art/blender/get205/scripts/probe_neo_tokyo_building_components.py`
- `art/blender/get205/scripts/project_dense_four_block_v5_layout.py`
- `art/blender/get205/scripts/reference-native-v6-unification/01_unify_city.py`
- `art/blender/get205/scripts/reference-native-v6-unification/02_unify_city2.py`
- `art/blender/get205/scripts/reference-native-v6-unification/03_unify_city3.py`
- `art/blender/get205/scripts/reference-native-v6-unification/04_unify_city4.py`
- `art/blender/get205/scripts/reference-native-v6-unification/05_build_streets.py`
- `art/blender/get205/scripts/reference-native-v6-unification/CHAIN.md`
- `art/blender/get205/scripts/reference_native_v6_build_citygrid.py`
- `art/blender/get205/scripts/render_dense_four_block_v5_massing.py`
- `art/blender/get205/scripts/render_reference_native_user_corrected_r3_source_hero.py`
- `art/blender/get205/scripts/render_reference_native_v6_composed_r3_greybox.py`
- `art/blender/get205/scripts/render_reference_native_v6_composed_r3_source_hero.py`
- `art/blender/get205/scripts/render_reference_native_v6_composed_r4_greybox.py`
- `art/blender/get205/scripts/render_reference_native_v6_composed_r4_source_hero.py`
- `art/blender/get205/scripts/render_reference_native_v7_user_plan_compact_live_blue_hour.py`
- `art/blender/get205/scripts/render_reference_native_v7_user_plan_compact_source_hero.py`
- `art/blender/get205/scripts/render_safehouse_cleanup_evidence.py`
- `the-getaway/scripts/build-get205-building-catalog.mjs`
- `the-getaway/scripts/build-get205-city-composer-plate.mjs`
- `the-getaway/scripts/build-get205-city-plan-corrected.mjs`
- `the-getaway/scripts/build-get205-composed-r3-plan.mjs`
- `the-getaway/scripts/build-get205-composed-r3-source-manifest.mjs`
- `the-getaway/scripts/build-get205-composed-r3-state-contracts.mjs`
- `the-getaway/scripts/build-get205-composed-r4-plan.mjs`
- `the-getaway/scripts/build-get205-composed-r4-source-manifest.mjs`
- `the-getaway/scripts/build-get205-composed-r4-state-contracts.mjs`
- `the-getaway/scripts/build-get205-fable-r1-greybox-plan.mjs`
- `the-getaway/scripts/build-get205-user-corrected-greybox-plan.mjs`
- `the-getaway/scripts/build-get205-user-corrected-source-hero.mjs`
- `the-getaway/scripts/build-get205-user-plan-compact-live-blue-hour.mjs`
- `the-getaway/scripts/build-get205-user-plan-compact-source-hero.mjs`
- `the-getaway/scripts/get205-block-composer.mjs`
- `the-getaway/scripts/get205-building-component-catalog.test.mjs`
- `the-getaway/scripts/get205-city-composer-plate.test.mjs`
- `the-getaway/scripts/get205-city-plan-corrected.test.mjs`
- `the-getaway/scripts/get205-composed-r3-greybox.test.mjs`
- `the-getaway/scripts/get205-composed-r3-plan.test.mjs`
- `the-getaway/scripts/get205-composed-r3-projection.mjs`
- `the-getaway/scripts/get205-composed-r3-source-hero.test.mjs`
- `the-getaway/scripts/get205-composed-r4-greybox.test.mjs`
- `the-getaway/scripts/get205-composed-r4-live-blue-hour.test.mjs`
- `the-getaway/scripts/get205-composed-r4-source-hero.test.mjs`
- `the-getaway/scripts/get205-density-metric.test.mjs`
- `the-getaway/scripts/get205-density-rebuild-contract.test.mjs`
- `the-getaway/scripts/get205-density-route-graph.test.mjs`
- `the-getaway/scripts/get205-user-corrected-greybox-render.test.mjs`
- `the-getaway/scripts/get205-user-corrected-greybox.test.mjs`
- `the-getaway/scripts/get205-user-corrected-source-hero.test.mjs`
- `the-getaway/scripts/get205-user-plan-compact-source-hero.test.mjs`
- `the-getaway/scripts/get205-v6-derive-foregrounds.mjs`
- `the-getaway/scripts/process-get205-user-plan-compact-live-blue-hour.py`
- `the-getaway/scripts/render-get205-composed-r3-plan.mjs`
- `the-getaway/scripts/run-get205-composed-r3-greybox.mjs`
- `the-getaway/scripts/run-get205-composed-r4-greybox.mjs`
- `the-getaway/scripts/run-get205-density-massing.mjs`
- `the-getaway/scripts/run-get205-fable-r1-greybox.mjs`
- `the-getaway/scripts/test_get205_compact_ground_ownership.py`
- `the-getaway/scripts/test_get205_compact_live_layers.py`
- `the-getaway/scripts/validate-get205-composed-r3-plan.mjs`
- `the-getaway/scripts/validate-get205-density-route-graph.mjs`
- `the-getaway/src/game/level0/art/get205ComposedR4Diagnostic.ts`
- `the-getaway/src/game/level0/art/get205UserPlanCompactBlueHourDiagnostic.ts`
- `the-getaway/src/game/level0/layout/__tests__/get205UserPlanCompact.test.ts`
- `the-getaway/src/game/level0/layout/get205UserPlanCompact.ts`

## Preserved source

Accepted composition `.blend`, runtime geometry, episode builder, donor manifest and actor source are preserved. Already committed accepted recipes/metadata/PNG/export script remain unchanged. The accepted `full-comparison.png` was already tracked at the baseline; no new comparison is staged.

Wet v4: preserve four Python recipe files, four wet manifests, reference-delta and safehouse-cleanup dependencies, and four existing tests. The 124 generated bake files remain on disk.

The v6 comparison helper is preserved because `get205-reference-native-plan.test.mjs` imports it; all 15 helper/plan checks pass.

## Local evidence

Composition iterations, screenshots, generated reference outputs and old derived episode PNGs stay on disk under scoped ignore rules. The empty `-l` artifact is removed after its prior progress records establish it as generated; an exact empty backup remains in recovery.

## Ownership boundary

Claude files and final progress section stay byte-identical and unstaged. Extra ownership questions cover `.claude/launch.json`, the old reference shelf and two loading-court documents; no mutation pending an answer.

Recovery archive: `/Users/deus/.codex/recovery/the-getaway/clean-tree-20261018T183318Z`.


## Verified delivery

- `a6b2d668`: retire rejected layout experiments.
- `e2a50722`: preserve accepted episode sources.
- `89c4afd`: preserve wet bake recipe.
- All three groups independently passed lint, build, full Jest (171 suites / 1,197 tests), sprite validation, then normal New Game → Begin at dusk → Step outside with an inspected 1440×900 screenshot and no browser errors.
- Coverage: 80.60% statements/lines; existing plan helper 15/15; wet recipe checks 7/7. No bake/export or production asset replacement was performed.
- Generated evidence is local under `output/clean-tree-2026-10-18/`. The original dated intent/history audit is preserved with its scope/limits; the canonical 17 documentation files remain at their baseline versions.
- Readiness does not advance: this is cleanup, not another slice delivery or acceptance. No push or issue closure. The explicit ownership question remains the only clean-tree completion blocker.
