import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

const repositoryRoot = resolve(import.meta.dirname, '../..');
const heroManifestPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6-facade-hero.json'
);
const layoutManifestPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6.json'
);
const builderPath = resolve(
  repositoryRoot,
  'art/blender/get205/scripts/build_reference_native_v6_facade_hero.py'
);
const rendererPath = resolve(
  repositoryRoot,
  'art/blender/get205/scripts/render_reference_native_v6_facade_hero.py'
);
const validatorPath = resolve(
  repositoryRoot,
  'the-getaway/scripts/validate-get205-reference-native-facade-hero.mjs'
);
const runnerPath = resolve(
  repositoryRoot,
  'the-getaway/scripts/run-get205-reference-native-facade-hero.mjs'
);

const sha256 = (path) =>
  createHash('sha256').update(readFileSync(path)).digest('hex');

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));

test('locks one source-level blue-hour hero on the requester-approved v6 camera', () => {
  assert.equal(existsSync(heroManifestPath), true, 'facade hero manifest must exist');
  if (!existsSync(heroManifestPath)) return;

  const hero = readJson(heroManifestPath);
  const layout = readJson(layoutManifestPath);
  assert.equal(hero.schemaVersion, 1);
  assert.equal(hero.id, 'get205-reference-native-v6-facade-hero');
  assert.equal(hero.ticket, 'GET-205');
  assert.equal(hero.stage, 'blue-hour-facade-hero-gate');
  assert.equal(hero.state, 'blue-hour');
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
});

test('pins licensed Neo Tokyo 2 source geometry and covers every frozen parcel', () => {
  const hero = readJson(heroManifestPath);
  const layout = readJson(layoutManifestPath);
  const sourceScene = resolve(repositoryRoot, hero.source.scene);
  assert.equal(hero.source.pack, 'KitBash3D Neo Tokyo 2');
  assert.equal(hero.source.geometryMode, 'source-meshes-fitted-inside-frozen-parcel-envelopes');
  assert.equal(hero.source.referencePixelsUsedInProduction, false);
  assert.equal(existsSync(sourceScene), true);
  assert.equal(sha256(sourceScene), hero.source.sha256);
  assert.deepEqual(
    [...hero.parcelSources.map(({ id }) => id)].sort(),
    [...layout.parcels.map(({ id }) => id)].sort()
  );
  assert.equal(new Set(hero.parcelSources.map(({ id }) => id)).size, 27);
  assert.equal(hero.parcelSources.every(({ sourcePrefix }) => /^(Large|Medium|Small)[A-J]$/u.test(sourcePrefix)), true);
  for (const source of [...hero.parcelSources, ...hero.backdropSources]) {
    assert.equal(typeof source.sourceRegion?.id, 'string', `${source.id} must name one source building region`);
    assert.equal(Number.isFinite(source.sourceRegion?.minimum?.x), true);
    assert.equal(Number.isFinite(source.sourceRegion?.minimum?.y), true);
    assert.equal(Number.isFinite(source.sourceRegion?.maximum?.x), true);
    assert.equal(Number.isFinite(source.sourceRegion?.maximum?.y), true);
    assert.equal(source.sourceRegion.minimum.x < source.sourceRegion.maximum.x, true);
    assert.equal(source.sourceRegion.minimum.y < source.sourceRegion.maximum.y, true);
  }
  assert.deepEqual(
    [...hero.backdropSources.map(({ id }) => id)].sort(),
    [...layout.perimeterBackdrop.map(({ id }) => id)].sort()
  );
  assert.equal(
    hero.backdropSources.every(({ sourcePrefix }) => /^(Large|Medium|Small)[A-J]$/u.test(sourcePrefix)),
    true
  );
});

test('holds the wet blue-black palette, mission staging, and dark sneak mouth', () => {
  const hero = readJson(heroManifestPath);
  assert.equal(hero.look.baseline, 'wet-blue-black-surveillance-noir');
  assert.deepEqual(hero.look.amberAuthority, ['windows', 'entrances', 'lamp-falloff', 'cafe']);
  assert.deepEqual(hero.look.cyanAuthority, [
    'functional-screens',
    'terminals',
    'transit-timetable',
    'booth-screen',
    'hidzu-signage',
  ]);
  assert.deepEqual(hero.look.redAuthority, ['gate-beacons', 'roof-warning-points']);
  assert.equal(hero.look.bloom, false);
  assert.equal(hero.look.rippleBlur, false);
  assert.equal(hero.look.postRenderPanels, false);
  assert.equal(hero.look.tintOnlyGrade, false);
  assert.equal(hero.mission.sneakMouth.lightSpillAllowed, false);
  assert.deepEqual(hero.mission.authoredPresence, [
    'presence.transit.seated-west',
    'presence.transit.seated-east',
    'presence.transit.standing',
    'presence.cafe.seated-west',
    'presence.cafe.seated-east',
    'presence.guard.public',
    'presence.needle.launch',
  ]);
  assert.equal(hero.mission.randomAmbientPopulation, false);
});

test('authorizes only the single hero and declares both evidence gates', () => {
  const hero = readJson(heroManifestPath);
  assert.deepEqual(hero.render, {
    engine: 'CYCLES',
    computeDevice: 'METAL',
    samples: 128,
    adaptiveSampling: true,
    adaptiveThreshold: 0.01,
    denoising: true,
    transparentFilm: false,
    colorManagement: {
      viewTransform: 'AgX',
      look: 'AgX - Medium High Contrast',
      exposure: 1.15,
    },
  });
  assert.equal(hero.gates.heroFrameAllowed, true);
  for (const key of [
    'stateBakesAllowed',
    'cutoutsAllowed',
    'mobileProfileAllowed',
    'runtimeMutationAllowed',
    'publicationAllowed',
    'commitAuthorized',
  ]) {
    assert.equal(hero.gates[key], false, `${key} must remain blocked`);
  }
  assert.equal(hero.acceptance.referenceDelta.contract,
    'art/blender/get205/manifests/reference-delta-v6-hero.json');
  assert.deepEqual(hero.acceptance.referenceDelta.requiredGates, [
    'shadowMeanLabB',
    'amberFraction',
    'cyanFraction',
    'roadSpecularCoverage',
    'luminanceSpread',
    'luminanceP05',
    'litWindowFraction',
    'darkFacadeFraction',
    'unlitFacadeReadability',
  ]);
  assert.deepEqual(hero.acceptance.missionLegibility.minimumPixels, {
    barrier: 180,
    terminals: 700,
    transitPresence: 80,
    cafePresence: 60,
    drone: 180,
    sneakMouth: 2500,
  });
});

test('requires the dressed silhouette to retain the approved greybox at IoU 0.90', async () => {
  const hero = readJson(heroManifestPath);
  assert.deepEqual(hero.authority.approvedGreyboxBuildingMask, {
    path: 'art/references/get205/.generated/reference-native-v6-greybox/v6-building-mask-1440x900.png',
    sha256: '6b455145123a6889efb8404d39bec253648633b3e42892886eb29907605a9890',
  });
  assert.deepEqual(hero.acceptance.massingParity, {
    evidence: 'occlusion-aware-rendered-building-silhouette-masks',
    minimumIntersectionOverUnion: 0.9,
  });
  assert.equal(hero.outputs.buildingMask, 'v6-building-mask-1440x900.png');

  const validator = await import(validatorPath);
  assert.equal(typeof validator.binaryMaskIntersectionOverUnion, 'function');
  if (typeof validator.binaryMaskIntersectionOverUnion !== 'function') return;
  assert.equal(
    validator.binaryMaskIntersectionOverUnion(
      Uint8Array.from([255, 255, 0, 0]),
      Uint8Array.from([255, 0, 255, 0]),
      128
    ),
    1 / 3
  );
});

test('retains the historical hero target while applying the approved production bands', () => {
  const hero = readJson(heroManifestPath);
  const delta = readJson(resolve(repositoryRoot, hero.acceptance.referenceDelta.contract));

  assert.equal(hero.look.litWindowAreaMinimum, 0.08);
  assert.equal(hero.look.litWindowAreaTargetMaximum, 0.12);
  assert.equal(hero.look.litWindowAreaMaximum, 0.15);
  assert.equal(hero.look.windowPattern, 'clustered-irregular-warm-dominant');
  assert.deepEqual(hero.look.cyanAuthority, [
    'functional-screens',
    'terminals',
    'transit-timetable',
    'booth-screen',
    'hidzu-signage',
  ]);
  assert.deepEqual(hero.look.redAuthority, ['gate-beacons', 'roof-warning-points']);
  assert.equal(delta.masks.facade.version, 1);
  assert.equal(delta.masks.unlitFacade.version, 2);
  assert.equal(delta.masks.ground.version, 1);
  assert.equal(delta.masks.road.version, 3);
  assert.equal(delta.masks.road.authority, 'frozen-v6-road-rectangles-projected');
  assert.equal(delta.masks.road.candidate.length, 4);
  assert.ok(delta.masks.facade.reference.length > 0);
  assert.ok(delta.masks.facade.candidate.length > 0);
  assert.equal(delta.thresholds.amberFractionRatioMinimum, 0.6);
  assert.equal(delta.thresholds.amberFractionRatioMaximum, 1.15);
  assert.equal(delta.thresholds.roadSpecularCoverageRatioMinimum, 0.78);
  assert.equal(delta.thresholds.roadSpecularCoverageRatioMaximum, 1.3);
  assert.equal(delta.thresholds.litWindowFractionAbsoluteMaximum, 0.15);
  assert.equal(delta.thresholds.litWindowFractionAbsoluteMinimum, 0.065);
  assert.equal(delta.thresholds.litWindowFractionTargetMaximum, 0.12);
  assert.equal(delta.analysis.litWindowRelativeLuminanceMinimum, 0.08);
  assert.equal(delta.analysis.specularRelativeLuminanceMinimum, 0.09);
  assert.equal(delta.thresholds.luminanceP05RatioMaximum, 1.75);
  assert.equal(delta.thresholds.unlitFacadeToGroundRatioReferenceMinimum, 0.75);
  assert.equal(delta.thresholds.unlitFacadeMeanRatioMinimum, 0.55);
  assert.equal(delta.thresholds.darkFacadeFractionRatioMinimum, 0.85);
  assert.equal(delta.thresholds.darkFacadeFractionRatioMaximum, 1.25);
});

test('requires readable unlit facades and rendered surface-distinct identities', async () => {
  const hero = readJson(heroManifestPath);
  assert.deepEqual(hero.acceptance.surfaceIdentity, {
    evidence: 'raw-hero-pixels-intersected-with-occlusion-aware-parcel-masks',
    minimumDistinguishableIdentities: 12,
    minimumSurfacePixelsPerIdentity: 2500,
    maximumSignatureDistanceForSameSurface: 0.035,
  });

  const deltaValidator = await import(
    resolve(repositoryRoot, 'the-getaway/scripts/validate-get205-reference-delta.mjs')
  );
  assert.equal(typeof deltaValidator.measureUnlitFacadeReadability, 'function');
  if (typeof deltaValidator.measureUnlitFacadeReadability === 'function') {
    const luminance = Float64Array.from([0.01, 0.012, 0.04, 0.04]);
    assert.deepEqual(
      deltaValidator.measureUnlitFacadeReadability(
        luminance,
        [0, 1],
        [2, 3],
        { unlitFacadeRelativeLuminanceMaximum: 0.08 }
      ),
      {
        unlitFacadeMeanLuminance: 0.011,
        groundMeanLuminance: 0.04,
        unlitFacadeToGroundRatio: 0.275,
        unlitFacadePixels: 2,
        groundPixels: 2,
      }
    );
  }

  const validator = await import(validatorPath);
  const evaluated = validator.evaluateFacadeHeroMissionReport(hero, {
    engine: 'CYCLES',
    device: 'METAL',
    stateBakes: false,
    cutouts: false,
    mobileProfile: false,
    runtimeMutation: false,
    publication: false,
    identity: {
      evidence: hero.acceptance.missionLegibility.evidence,
      meaningfulVisibleCount: 12,
      largestFrameFraction: 0.06,
      surfaceEvidence: 'declared-recipe-count',
      surfaceDistinctIdentityCount: 27,
    },
    legibility: {
      barrierPixels: 200,
      terminalsPixels: 800,
      transitPresencePixels: 100,
      cafePresencePixels: 100,
      dronePixels: 200,
      sneakMouthPixels: 2600,
      foregroundRoofMaximumParcelFrameHeightFraction: 0.1,
    },
    massingParity: {
      evidence: hero.acceptance.massingParity.evidence,
      pass: true,
    },
  });
  assert.equal(evaluated.valid, false);
  assert.match(evaluated.errors.join('\n'), /surface identity evidence/u);
});

test('road specular coverage rejects flat colored wash without local contrast', async () => {
  const hero = readJson(heroManifestPath);
  const delta = readJson(resolve(repositoryRoot, hero.acceptance.referenceDelta.contract));
  assert.equal(delta.analysis.specularColoredLocalContrastMinimum, 0.012);
  assert.equal(delta.analysis.roadMaskErosionPixels, 0);
  const validator = await import(
    resolve(repositoryRoot, 'the-getaway/scripts/validate-get205-reference-delta.mjs')
  );
  assert.equal(typeof validator.measureRoadSpecularCoverage, 'function');
  assert.equal(typeof validator.erodeMaskIndices, 'function');
  if (typeof validator.erodeMaskIndices === 'function') {
    assert.deepEqual(
      validator.erodeMaskIndices([0, 1, 2, 3, 4, 5, 6, 7, 8], 3, 3, 1),
      [4]
    );
  }
  if (typeof validator.measureRoadSpecularCoverage !== 'function') return;
  const flatAmber = Uint8Array.from(
    Array.from({ length: 9 }, () => [200, 100, 20]).flat()
  );
  assert.equal(
    validator.measureRoadSpecularCoverage(
      flatAmber,
      3,
      3,
      Array.from({ length: 9 }, (_, index) => index),
      delta.analysis
    ),
    0
  );
});

test('builds exact approved envelopes, toned aprons, clustered windows, and no Needle red', () => {
  const builder = readFileSync(builderPath, 'utf8');
  assert.match(builder, /PARCEL_ENVELOPE_INSET_LAYOUT = 0\.055/u);
  assert.match(builder, /BACKDROP_ENVELOPE_INSET_LAYOUT = 0\.08/u);
  assert.match(builder, /WINDOW_LIT_FRACTION = 0\.52/u);
  assert.match(builder, /cluster_fraction = 0\.56/u);
  assert.match(builder, /ROAD_PUDDLE_ROUGHNESS = 0\.22/u);
  assert.match(builder, /ROAD_BASE_ROUGHNESS = 0\.94/u);
  assert.match(builder, /LIFE_STREET_POOL_ENERGY = 155/u);
  assert.match(builder, /GATE_FACADE_FILL_ENERGY = 850/u);
  assert.match(builder, /TERMINAL_GROUND_RESPONSE_ENERGY = 30/u);
  assert.match(builder, /THREAT_GROUND_RESPONSE_ENERGY = 50/u);
  assert.match(builder, /width \/ columns \* 0\.48/u);
  assert.match(builder, /depth \/ columns \* 0\.46/u);
  assert.match(builder, /\(pane_width, 0\.035, 0\.86\)/u);
  assert.match(builder, /build_wet_apron_surfaces/u);
  assert.match(builder, /SURFACE_STYLES/u);
  assert.match(builder, /build_outer_parcel_identity/u);
  assert.match(builder, /get205_surface_style/u);
  assert.match(builder, /controlled_window_material/u);
  assert.match(builder, /ShaderNodeLightPath/u);
  assert.doesNotMatch(builder, /GET205\.V6\.PUDDLE/u);
  assert.doesNotMatch(builder, /PRESENCE\.needle-status-light/u);
  assert.doesNotMatch(builder, /HIDZU\.architectural-seam/u);
});

test('provides the source build, render, validation, and comparison pipeline', () => {
  for (const path of [builderPath, rendererPath, validatorPath, runnerPath]) {
    assert.equal(existsSync(path), true, `missing ${path}`);
  }
  if (![builderPath, rendererPath, validatorPath, runnerPath].every(existsSync)) return;
  const builder = readFileSync(builderPath, 'utf8');
  const renderer = readFileSync(rendererPath, 'utf8');
  const runner = readFileSync(runnerPath, 'utf8');
  assert.match(builder, /get205_source_prefix/u);
  assert.match(builder, /referencePixelsUsedInProduction/u);
  assert.match(builder, /lightSpillAllowed/u);
  assert.match(builder, /SOURCE_TEXTURE_EXCLUSIONS/u);
  assert.match(builder, /StoneFloor/u);
  assert.match(builder, /SOURCE_TEXTURE_ARCHIVE_SHA256/u);
  assert.match(builder, /stage_source_textures/u);
  assert.match(builder, /PARCEL_ENVELOPE_INSET_LAYOUT/u);
  assert.match(builder, /BACKDROP_ENVELOPE_INSET_LAYOUT/u);
  assert.match(builder, /SOURCE_FACADE_INSET_LAYOUT/u);
  assert.match(builder, /crop_mesh_to_source_region/u);
  assert.match(builder, /build_source_perimeter_backdrop/u);
  assert.match(builder, /get205_structural_backing/u);
  assert.match(builder, /structural_backing_material/u);
  assert.match(builder, /add_south_face_windows/u);
  assert.match(builder, /add_east_face_windows/u);
  assert.match(builder, /structural_backing\.visible_camera = True/u);
  assert.match(builder, /roof_obj\.visible_camera = True/u);
  assert.match(builder, /sourceRegion/u);
  assert.match(builder, /get205_source_luminance_floor/u);
  assert.match(builder, /WINDOW_LIT_FRACTION/u);
  assert.doesNotMatch(builder, /add_reflected_light_streaks/u);
  assert.match(builder, /repair_source_materials/u);
  assert.match(builder, /HIDZU/u);
  assert.match(builder, /RESTRICTED AREA/u);
  assert.match(renderer, /render_identity_segmentation/u);
  assert.match(renderer, /measure_legibility/u);
  assert.match(renderer, /original_camera_visibility/u);
  assert.match(renderer, /show_only_architecture/u);
  assert.match(renderer, /obj\.type != "MESH"/u);
  assert.match(renderer, /CYCLES/u);
  assert.match(runner, /validate-get205-reference-delta\.mjs/u);
  assert.match(runner, /hstack/u);
});
