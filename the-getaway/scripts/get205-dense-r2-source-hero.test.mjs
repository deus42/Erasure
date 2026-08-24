import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

const repositoryRoot = resolve(import.meta.dirname, '../..');
const manifestPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6-dense-r2-source-hero.json'
);
const builderPath = resolve(
  repositoryRoot,
  'art/blender/get205/scripts/build_reference_native_v6_dense_r1_source_hero.py'
);
const deltaPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-delta-dense-r2-hero.json'
);

const load = (path) => JSON.parse(readFileSync(path, 'utf8'));

test('promotes only the accepted dense-r2 greybox into the source gate', () => {
  assert.equal(existsSync(manifestPath), true, 'dense-r2 source manifest must be generated');
  const manifest = load(manifestPath);
  const dense = load(resolve(repositoryRoot, manifest.authority.denseManifest.path));

  assert.equal(manifest.id, 'get205-reference-native-v6-dense-r2-source-hero');
  assert.equal(manifest.authority.denseGreyboxAccepted, true);
  assert.equal(dense.id, 'get205-reference-native-v6-dense-r2');
  assert.equal(manifest.gates.blueHourSourceHeroAllowed, true);
  assert.equal(manifest.gates.stateBakesAllowed, false);
  assert.equal(manifest.gates.runtimeMutationAllowed, false);
  assert.equal(manifest.gates.publicationAllowed, false);
});

test('uses all 30 catalog identities once across the 30 added parcels', () => {
  const manifest = load(manifestPath);
  const dense = load(resolve(repositoryRoot, manifest.authority.denseManifest.path));
  const retained = manifest.architecture.retainedParcels;
  const added = manifest.architecture.addedParcels;
  const allPrefixes = new Set([
    ...Array.from({ length: 10 }, (_, index) => `Small${String.fromCharCode(65 + index)}`),
    ...Array.from({ length: 10 }, (_, index) => `Medium${String.fromCharCode(65 + index)}`),
    ...Array.from({ length: 10 }, (_, index) => `Large${String.fromCharCode(65 + index)}`),
  ]);

  assert.equal(retained.length, 27);
  assert.equal(added.length, 30);
  assert.deepEqual(new Set(added.map(({ sourcePrefix }) => sourcePrefix)), allPrefixes);
  assert.equal(new Set(added.map(({ assemblyIdentity }) => assemblyIdentity)).size, 30);
  assert.deepEqual(
    [...retained.map(({ id }) => id), ...added.map(({ id }) => id)].sort(),
    dense.parcels.map(({ id }) => id).sort()
  );
  assert.equal(manifest.architecture.insetSourceSupport.requiredInstances, 57);
  assert.equal(manifest.acceptance.requiredPlayableParcels, 57);
});

test('removes overlapping old frame fillers and preserves the accepted picture contract', () => {
  const manifest = load(manifestPath);
  const dense = load(resolve(repositoryRoot, manifest.authority.denseManifest.path));
  assert.equal(manifest.perimeter.expectedBuildings, 463);
  assert.deepEqual(
    manifest.perimeter.foregroundFrame.map(({ id }) => id),
    [
      'perimeter.foreground.mid-01',
      'perimeter.foreground.mid-02',
      'perimeter.foreground.mid-03',
      'perimeter.foreground.mid-04',
      'perimeter.foreground.south-03',
    ]
  );
  assert.deepEqual(manifest.camera.targetLayout, {
    x: 16.491851806641,
    y: 15.812255859375,
    z: 1.62196858724,
  });
  assert.equal(manifest.camera.role, 'offline-reference-density-overview');
  assert.equal(manifest.camera.basis, 'dense-r2-reference-balanced-lower-frame-target');
  assert.equal(manifest.camera.targetSumDeltaFromAcceptedR8, -6);
  assert.deepEqual(dense.cameraDerivation.accepted, {
    role: 'live-player-follow',
    basis: 'accepted-v6-recovery-r8-camera',
    targetLayout: {
      x: 19.491851806641,
      y: 18.812255859375,
      z: 1.62196858724,
    },
    desktopZoom: 2.6,
    mobileZoom: 2.36,
    mobileFollowOffsetScenePixels: 28,
  });
  assert.equal(manifest.camera.verticalSpanMeters, 55);
  assert.equal(manifest.identity.hidzu.font, 'DIN Alternate Bold');
  assert.equal(manifest.identity.hidzu.minimumProjectedDWorldWidthMeters, 0.68);
  assert.deepEqual(manifest.acceptance.directionalBuildingRatio, {
    minimum: 0.75,
    maximum: 1.25,
  });
  assert.equal(
    manifest.authority.referenceBuildingMask.path,
    'art/references/get205/masks/kitbash-reference2-building-mask-v1.png'
  );
  assert.match(readFileSync(builderPath, 'utf8'), /denseSceneTowerCurveSize/u);
  assert.equal(manifest.outputs.rawHero, 'dense-r2-blue-hour-source-hero-1440x900.png');
  const delta = load(deltaPath);
  assert.equal(delta.id, 'get205-reference-delta-dense-r2-hero');
  assert.equal(delta.candidate, `${manifest.outputs.root}/${manifest.outputs.rawHero}`);
  assert.equal(delta.thresholds.luminanceSpreadRatioMaximum, 1.6);
  assert.equal(delta.thresholds.roadSpecularCoverageRatioMaximum, 1.3);
  assert.equal(delta.camera.targetScreenShiftY, 0.18513341180156875);
  assert.equal(
    delta.camera.maskDerivation,
    'dense-r1-accepted-polygons-translated-by-exact-blender-orthographic-target-delta'
  );
});
