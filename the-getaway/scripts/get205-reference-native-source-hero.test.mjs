import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

const repositoryRoot = resolve(import.meta.dirname, '../..');
const manifestPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6-source-hero.json'
);
const builderPath = resolve(
  repositoryRoot,
  'art/blender/get205/scripts/build_reference_native_v6_source_hero.py'
);
const rendererPath = resolve(
  repositoryRoot,
  'art/blender/get205/scripts/render_reference_native_v6_source_hero.py'
);
const validatorPath = resolve(
  repositoryRoot,
  'the-getaway/scripts/validate-get205-reference-native-source-hero.mjs'
);
const runnerPath = resolve(
  repositoryRoot,
  'the-getaway/scripts/run-get205-reference-native-source-hero.mjs'
);

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
const sha256 = (path) => createHash('sha256').update(readFileSync(path)).digest('hex');

test('derives B/C from the accepted immutable Phase A source scene', () => {
  assert.equal(existsSync(manifestPath), true, 'source hero manifest must exist');
  if (!existsSync(manifestPath)) return;
  const hero = readJson(manifestPath);
  const sourcePath = resolve(repositoryRoot, hero.source.acceptedPhaseAScene.path);
  assert.equal(hero.schemaVersion, 1);
  assert.equal(hero.id, 'get205-reference-native-v6-source-hero');
  assert.equal(hero.stage, 'source-architecture-blue-hour-hero-gate');
  assert.equal(hero.state, 'blue-hour');
  assert.equal(hero.source.geometryMode, 'accepted-real-source-architecture-plus-bounded-dressing');
  assert.equal(hero.source.referencePixelsUsedInProduction, false);
  assert.equal(existsSync(sourcePath), true);
  assert.equal(sha256(sourcePath), hero.source.acceptedPhaseAScene.sha256);
  assert.equal(hero.source.acceptedPhaseAScene.sha256,
    'bf528cfce769911b63afdc2dd5b49674e1b20b5a0e00166b5b96b181ae04e35b');
  assert.equal(hero.source.cameraVisibleProceduralEnvelopeAllowed, false);
  assert.equal(hero.source.generatedFacadeAllowed, false);
});

test('freezes the approved camera and source-only massing floor', () => {
  const hero = readJson(manifestPath);
  const layout = readJson(resolve(repositoryRoot, hero.authority.layoutManifest.path));
  assert.deepEqual(hero.camera, {
    width: 1440,
    height: 900,
    projection: 'orthographic-isometric',
    azimuthDegrees: 45,
    elevationDegrees: 30,
    targetLayout: { x: 21.177121, y: 17.126983, z: 1.621967 },
    orthographicScale: 25.687085,
    frozen: true,
  });
  assert.deepEqual(hero.camera.targetLayout, layout.camera.derivation.targetLayout);
  assert.equal(hero.camera.orthographicScale, layout.camera.derivation.orthographicScale);
  assert.deepEqual(hero.acceptance.massingParity, {
    evidence: 'source-only-occlusion-aware-rendered-building-silhouette-masks',
    minimumIntersectionOverUnion: 0.85,
  });
});

test('declares bounded purposeful Phase B clutter without random population', () => {
  const hero = readJson(manifestPath);
  assert.deepEqual(hero.phaseB.requiredCategories, [
    'market-stall', 'awning', 'vending-machine', 'utility-pole',
    'catenary-wire', 'bin', 'planter', 'roadside-cabinet', 'secondary-sign',
  ]);
  assert.equal(hero.phaseB.randomFillerAllowed, false);
  assert.equal(hero.phaseB.randomAmbientPopulation, false);
  assert.deepEqual(hero.phaseB.authoredPresence, [
    'presence.transit.seated-west',
    'presence.transit.seated-east',
    'presence.transit.standing',
    'presence.cafe.seated-west',
    'presence.cafe.seated-east',
    'presence.guard.public',
    'presence.needle.launch',
  ]);
  const categories = new Set(hero.phaseB.clutter.map(({ category }) => category));
  for (const category of hero.phaseB.requiredCategories) {
    assert.equal(categories.has(category), true, `missing clutter category ${category}`);
  }
  for (const item of hero.phaseB.clutter) {
    assert.equal(typeof item.id, 'string');
    assert.equal(typeof item.purpose, 'string');
    assert.ok(item.purpose.length >= 12, `${item.id} needs a concrete purpose`);
    assert.match(item.provenance, /^(project-authored-public-realm|KitBash3D Neo Tokyo 2)/u);
    assert.equal(Number.isFinite(item.position?.x), true);
    assert.equal(Number.isFinite(item.position?.y), true);
    assert.equal(Number.isFinite(item.position?.z), true);
    assert.equal(Number.isFinite(item.clearanceRadius), true);
  }
});

test('uses existing source window geometry and bounded photographic finish', () => {
  const hero = readJson(manifestPath);
  assert.deepEqual(hero.phaseC.windows, {
    geometryAuthority: 'source-window-mesh-instances-bounded-relief',
    litAreaMinimum: 0.08,
    litAreaTargetMaximum: 0.12,
    litAreaAbsoluteMaximum: 0.15,
    pattern: 'clustered-irregular-warm-dominant',
    cyanResidentialWindowsAllowed: false,
    generatedWindowGridAllowed: false,
  });
  assert.equal(hero.phaseC.unlitFacadeReadable, true);
  assert.equal(hero.phaseC.sneakMouthLightSpillAllowed, false);
  assert.deepEqual(hero.phaseC.photographicFinish, {
    depthFog: 'subtle-bounded-world-volume',
    viewTransform: 'AgX',
    look: 'AgX - Medium High Contrast',
    neutralGrain: 'post-gate-presentation-only',
    mayHideArchitecture: false,
    tintOnlyGradeAllowed: false,
    bloomAllowed: false,
    reflectionBlurAllowed: false,
  });
  assert.deepEqual(hero.phaseC.cyanAuthority, [
    'terminals', 'transit-timetable', 'booth-screen', 'hidzu-signage',
  ]);
  assert.deepEqual(hero.phaseC.redAuthority, ['gate-beacons', 'roof-warning-points']);
  assert.deepEqual(hero.phaseC.sourceSurfaceIdentity.parcelToneOverrides, [
    {
      parcelId: 'logistics.depth-south',
      tint: [0.08, 0.09, 0.11, 1.0],
      mix: 0.18,
      accentTint: [0.08, 0.09, 0.11, 1.0],
      accentMix: 0.18,
      accentModulo: 2,
      roughness: 0.16,
      purpose: 'give the logistics depth parcel a distinct dark-metal identity',
    },
  ]);
});

test('keeps the future populated-to-wind-down obligation explicit but blocked', () => {
  const hero = readJson(manifestPath);
  assert.deepEqual(hero.futureStateObligation, {
    camera: 'same-frozen-hero-camera',
    populatedTime: '18:45',
    windDownAfter: '21:30',
    populationOwnership: 'runtime-only-never-baked',
    requiredDuringStateWork: true,
    producedByThisGate: false,
  });
  assert.equal(hero.gates.phaseBClutterAllowed, true);
  assert.equal(hero.gates.phaseCPhotographicFinishAllowed, true);
  assert.equal(hero.gates.blueHourHeroAllowed, true);
  for (const key of [
    'stateBakesAllowed', 'cutoutsAllowed', 'mobileProfileAllowed',
    'runtimeMutationAllowed', 'publicationAllowed', 'commitAuthorized',
  ]) {
    assert.equal(hero.gates[key], false, `${key} must remain blocked`);
  }
});

test('provides a durability-first source hero pipeline with no envelope or window-grid path', () => {
  for (const path of [builderPath, rendererPath, validatorPath, runnerPath]) {
    assert.equal(existsSync(path), true, `missing ${path}`);
  }
  if (![builderPath, rendererPath, validatorPath, runnerPath].every(existsSync)) return;
  const builder = readFileSync(builderPath, 'utf8');
  const renderer = readFileSync(rendererPath, 'utf8');
  const runner = readFileSync(runnerPath, 'utf8');
  assert.match(builder, /acceptedPhaseAScene/u);
  assert.match(builder, /get205_source_architecture/u);
  assert.match(builder, /source-window-mesh-instances-bounded-relief/u);
  assert.match(builder, /get205_clutter_purpose/u);
  assert.match(builder, /sneakMouthLightSpillAllowed/u);
  assert.match(builder, /parcelToneOverrides/u);
  assert.doesNotMatch(builder, /build_parcel_envelope\s*\(/u);
  assert.doesNotMatch(builder, /add_south_face_windows\s*\(/u);
  assert.doesNotMatch(builder, /add_east_face_windows\s*\(/u);
  assert.doesNotMatch(builder, /GET205\.V6\.WINDOW\./u);
  assert.match(renderer, /audit_external_images/u);
  assert.match(renderer, /render_source_only_mask/u);
  assert.match(renderer, /render_identity_segmentation/u);
  assert.match(renderer, /measure_legibility/u);
  assert.match(runner, /--preflight-only/u);
  assert.match(runner, /validate-get205-reference-delta\.mjs/u);
  assert.match(runner, /validate-get205-reference-native-source-hero\.mjs/u);
  assert.match(runner, /manifest\.outputs\.windowAuthorityMask/u);
  assert.match(runner, /manifest\.outputs\.missionReport/u);
  const validator = readFileSync(validatorPath, 'utf8');
  assert.match(validator, /manifest\.outputs\.missionReport/u);
});
