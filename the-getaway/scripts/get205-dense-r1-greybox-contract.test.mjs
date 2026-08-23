import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

const repositoryRoot = resolve(import.meta.dirname, '../..');
const manifestPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6-dense-r1.json'
);
const builderPath = resolve(
  repositoryRoot,
  'art/blender/get205/scripts/build_reference_native_v6_dense_r1_greybox.py'
);
const rendererPath = resolve(
  repositoryRoot,
  'art/blender/get205/scripts/render_reference_native_v6_dense_r1_greybox.py'
);
const runnerPath = resolve(
  repositoryRoot,
  'the-getaway/scripts/run-get205-dense-r1-greybox.mjs'
);

test('isolates dense-r1 greybox evidence from the approved v6 evidence', () => {
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  assert.equal(
    manifest.outputs.greybox.root,
    'art/references/get205/.generated/reference-native-v6-dense-r1-greybox'
  );
  assert.equal(manifest.outputs.greybox.scene, 'get205-reference-native-v6-dense-r1-greybox.blend');
  assert.equal(manifest.outputs.greybox.normalPlay, 'dense-r1-normal-play-1440x900.png');
  assert.equal(manifest.outputs.greybox.maximumZoomOut, 'dense-r1-maximum-zoom-out-1440x900.png');
  assert.equal(manifest.outputs.greybox.mobileSanity, 'dense-r1-mobile-sanity-390x844.png');
  assert.equal(manifest.outputs.greybox.sightlineReport, 'sightline-diagnostics.json');
  assert.equal(manifest.greyboxContract.maximumForegroundRoofFrameHeightFraction, null);
  assert.match(manifest.greyboxContract.retiredForegroundRule, /GDR-ART-020/);
});

test('provides a dense-only Blender build and render path', () => {
  assert.equal(existsSync(builderPath), true, 'dense-r1 Blender builder is required');
  assert.equal(existsSync(rendererPath), true, 'dense-r1 Blender renderer is required');
  assert.equal(existsSync(runnerPath), true, 'dense-r1 orchestration runner is required');
});

test('keeps downstream production blocked in the render manifest', () => {
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  assert.equal(manifest.stage, 'density-greybox');
  assert.equal(manifest.gates.sourceArtAllowed, false);
  assert.equal(manifest.gates.runtimeMutationAllowed, false);
  assert.equal(manifest.gates.stateBakeAllowed, false);
  assert.equal(manifest.gates.publicationAllowed, false);
});
