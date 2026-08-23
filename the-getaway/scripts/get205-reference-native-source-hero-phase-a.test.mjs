import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

const repositoryRoot = resolve(import.meta.dirname, '../..');
const manifestPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6-source-hero-phase-a.json'
);
const builderPath = resolve(
  repositoryRoot,
  'art/blender/get205/scripts/build_reference_native_v6_source_hero_phase_a.py'
);
const rendererPath = resolve(
  repositoryRoot,
  'art/blender/get205/scripts/render_reference_native_v6_source_hero_phase_a.py'
);
const validatorPath = resolve(
  repositoryRoot,
  'the-getaway/scripts/validate-get205-reference-native-source-hero-phase-a.mjs'
);
const runnerPath = resolve(
  repositoryRoot,
  'the-getaway/scripts/run-get205-reference-native-source-hero-phase-a.mjs'
);

const sha256 = (path) =>
  createHash('sha256').update(readFileSync(path)).digest('hex');

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));

test('declares a versioned real-source Phase A derivative and immutable inputs', () => {
  assert.equal(existsSync(manifestPath), true, 'Phase A manifest must exist');
  if (!existsSync(manifestPath)) return;
  const manifest = readJson(manifestPath);
  assert.equal(manifest.schemaVersion, 1);
  assert.equal(manifest.id, 'get205-reference-native-v6-source-hero-phase-a');
  assert.equal(manifest.ticket, 'GET-205');
  assert.equal(manifest.stage, 'source-architecture-phase-a-gate');
  assert.equal(manifest.source.pack, 'KitBash3D Neo Tokyo 2');
  assert.equal(
    manifest.source.geometryMode,
    'real-source-assemblies-no-camera-visible-envelopes'
  );
  assert.equal(manifest.source.referencePixelsUsedInProduction, false);
  assert.deepEqual(manifest.source.immutableInputs, {
    get204Donor: {
      path: 'art/blender/get204/.generated/mission-district/master/get204-mission-district.blend',
      sha256: 'b500c0608bd8b10d5a7ec691ecea417fbc32c44cbf8c29526b49fd83e33e55a4',
      bytes: 24484575,
      auditedMissingExternalImages: 125,
    },
    rejectedV6Hero: {
      path: 'art/references/get205/.generated/reference-native-v6-facade-hero/get205-reference-native-v6-facade-hero.blend',
      sha256: '3eeb293a4c1ca94bad6e5f9ae6972fbc6b1ce69197098d5ec3940e3756211d7f',
      bytes: 21537895,
      auditedMissingExternalImages: 13,
    },
  });
  for (const input of Object.values(manifest.source.immutableInputs)) {
    const path = resolve(repositoryRoot, input.path);
    assert.equal(existsSync(path), true, `immutable input missing: ${input.path}`);
    assert.equal(sha256(path), input.sha256, `immutable input drifted: ${input.path}`);
  }
});

test('keeps the approved layout and camera while declaring all 27 source assemblies', () => {
  const manifest = readJson(manifestPath);
  const layout = readJson(resolve(repositoryRoot, manifest.authority.layoutManifest.path));
  assert.equal(sha256(resolve(repositoryRoot, manifest.authority.layoutManifest.path)), manifest.authority.layoutManifest.sha256);
  assert.deepEqual(manifest.camera, {
    width: 1440,
    height: 900,
    projection: 'orthographic-isometric',
    azimuthDegrees: 45,
    elevationDegrees: 30,
    targetLayout: { x: 21.177121, y: 17.126983, z: 1.621967 },
    orthographicScale: 25.687085,
    frozen: true,
  });
  assert.deepEqual(manifest.camera.targetLayout, layout.camera.derivation.targetLayout);
  assert.equal(manifest.camera.orthographicScale, layout.camera.derivation.orthographicScale);
  assert.equal(
    manifest.assembly.maximumSourceReliefMeters,
    0.48,
    'real source facade and roof relief must stay bounded while closing the approved silhouette'
  );
  assert.equal(manifest.parcelSources.length, 27);
  assert.deepEqual(
    [...manifest.parcelSources.map(({ id }) => id)].sort(),
    [...layout.parcels.map(({ id }) => id)].sort()
  );
  for (const source of manifest.parcelSources) {
    assert.match(source.sourcePrefix, /^(Large|Medium|Small)[A-J]$/u);
    assert.equal(source.sourceCollection, `KitBash3D Neo Tokyo 2/${source.sourcePrefix}`);
    assert.match(source.donorCollection, /^GET204_CITY_CLUSTER_[A-Z_]+$/u);
    assert.equal(typeof source.sourceRegion?.id, 'string');
    assert.match(source.streetFace, /^(north|south|east|west)$/u);
    assert.match(source.overflowDirection, /^(north|south|east|west)$/u);
    assert.equal(source.fitMode, 'bounded-axis-fit-street-face-anchored');
  }
});

test('requires durable save-reopen, full provenance, source-only IoU, and dimensional HIDZU', () => {
  const manifest = readJson(manifestPath);
  assert.deepEqual(manifest.durability, {
    durableTextureRoot: 'art/blender/get204/.staging/get205-v6-texture-cache/Textures',
    saveReopenRequired: true,
    maximumMissingExternalImages: 0,
    renderBlockedUntilPassed: true,
  });
  assert.deepEqual(manifest.acceptance.massingParity, {
    evidence: 'source-only-occlusion-aware-rendered-building-silhouette-masks',
    minimumIntersectionOverUnion: 0.85,
  });
  assert.deepEqual(manifest.acceptance.provenance.requiredPerParcelFields, [
    'sourceCollection',
    'retainedSourceObjects',
    'retainedSourceMaterials',
    'sourceBounds',
    'placedBounds',
    'transform',
    'vertexCount',
    'triangleCount',
    'meshSha256',
    'authoredOperations',
  ]);
  assert.deepEqual(manifest.identity.hidzu.requiredComponents, [
    'steel-frame',
    'mounting-brackets',
    'dark-sign-box',
    'hex-mark',
    'extruded-letters',
    'dark-letter-returns',
    'gate-box-sign',
    'unit-plates',
  ]);
  assert.equal(manifest.identity.hidzu.bannerPlanesAllowed, false);
  assert.equal(manifest.identity.hidzu.decalsAllowed, false);
  assert.equal(manifest.identity.hidzu.glyphPreview.requiredCopy, 'HIDZU');
  assert.equal(manifest.identity.hidzu.glyphPreview.nonMirroredRequired, true);
  assert.equal(manifest.identity.hidzu.glyphPreview.frozenCameraRequired, true);
});

test('authorizes only the Phase A composition render and names every gate artifact', () => {
  const manifest = readJson(manifestPath);
  assert.equal(manifest.gates.phaseACompositionRenderAllowed, true);
  for (const key of [
    'phaseBClutterAllowed',
    'phaseCPhotographicFinishAllowed',
    'blueHourHeroAllowed',
    'stateBakesAllowed',
    'cutoutsAllowed',
    'mobileProfileAllowed',
    'runtimeMutationAllowed',
    'publicationAllowed',
    'commitAuthorized',
  ]) {
    assert.equal(manifest.gates[key], false, `${key} must remain blocked`);
  }
  for (const key of [
    'scene',
    'rawComposition',
    'sourceOnlyMask',
    'glyphPreview',
    'dependencyReport',
    'provenanceReport',
    'massingReport',
    'glyphReport',
    'validationReport',
  ]) {
    assert.equal(typeof manifest.outputs[key], 'string', `missing output ${key}`);
  }
});

test('provides a preflight-first pipeline with no camera-visible parcel envelopes', () => {
  for (const path of [builderPath, rendererPath, validatorPath, runnerPath]) {
    assert.equal(existsSync(path), true, `missing ${path}`);
  }
  if (![builderPath, rendererPath, validatorPath, runnerPath].every(existsSync)) return;
  const builder = readFileSync(builderPath, 'utf8');
  const renderer = readFileSync(rendererPath, 'utf8');
  const runner = readFileSync(runnerPath, 'utf8');
  assert.match(builder, /bounded-axis-fit-street-face-anchored/u);
  assert.match(builder, /maximumSourceReliefMeters/u);
  assert.match(builder, /get205_source_architecture/u);
  assert.match(builder, /retainedSourceObjects/u);
  assert.match(builder, /retainedSourceMaterials/u);
  assert.match(builder, /meshSha256/u);
  assert.match(builder, /verify_immutable_inputs/u);
  assert.match(builder, /durableTextureRoot/u);
  assert.match(builder, /dark-letter-returns/u);
  assert.match(builder, /mounting-brackets/u);
  assert.doesNotMatch(builder, /build_parcel_envelope\s*\(/u);
  assert.doesNotMatch(builder, /GET205\.V6\.ENVELOPE\./u);
  assert.doesNotMatch(builder, /visible_camera\s*=\s*True/u);
  assert.match(renderer, /audit_external_images/u);
  assert.match(renderer, /maximumMissingExternalImages/u);
  assert.match(renderer, /render_source_only_mask/u);
  assert.match(renderer, /render_glyph_preview/u);
  assert.match(runner, /validate-get205-reference-native-source-hero-phase-a\.mjs/u);
  assert.match(runner, /immutable input changed during Phase A build/u);
  assert.ok(
    runner.indexOf('dependency-report.json') < runner.indexOf('render_reference_native_v6_source_hero_phase_a.py'),
    'save-reopen dependency preflight must run before render'
  );
});
