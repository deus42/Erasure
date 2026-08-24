import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

const repositoryRoot = resolve(import.meta.dirname, '../..');
const manifestPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6-dense-r1-source-hero.json'
);
const builderPath = resolve(
  repositoryRoot,
  'art/blender/get205/scripts/build_reference_native_v6_dense_r1_source_hero.py'
);
const rendererPath = resolve(
  repositoryRoot,
  'art/blender/get205/scripts/render_reference_native_v6_dense_r1_source_hero.py'
);
const sourceGateMaskRendererPath = resolve(
  repositoryRoot,
  'art/blender/get205/scripts/render_reference_native_v6_dense_r1_source_gate_mask.py'
);
const liveCutoutMaskRendererPath = resolve(
  repositoryRoot,
  'art/blender/get205/scripts/render_reference_native_v6_dense_r1_live_cutout_masks.py'
);
const liveOccluderDeriverPath = resolve(
  repositoryRoot,
  'art/blender/get205/scripts/derive_reference_native_v6_dense_r1_live_occluders.py'
);
const liveBlueHourManifestPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6-dense-r1-live-blue-hour.json'
);
const liveBlueHourRendererPath = resolve(
  repositoryRoot,
  'art/blender/get205/scripts/render_reference_native_v6_dense_r1_live_blue_hour.py'
);
const liveRegistrationValidatorPath = resolve(
  repositoryRoot,
  'art/blender/get205/scripts/validate_reference_native_v6_dense_r1_plate_registration.py'
);
const liveCutoutBuilderPath = resolve(
  repositoryRoot,
  'the-getaway/scripts/build-get205-dense-r1-live-cutouts.py'
);
const validatorPath = resolve(
  repositoryRoot,
  'the-getaway/scripts/validate-get205-dense-r1-source-hero.mjs'
);
const referenceDeltaContractPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-delta-dense-r1-hero.json'
);
const referenceDeltaValidatorPath = resolve(
  repositoryRoot,
  'the-getaway/scripts/validate-get205-reference-delta.mjs'
);

const sha256 = (path) => createHash('sha256').update(readFileSync(path)).digest('hex');
const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));

test('pins the accepted dense-r1 gate and accepted r8 wet-blue-black master', () => {
  assert.equal(existsSync(manifestPath), true, 'dense-r1 source manifest must exist');
  if (!existsSync(manifestPath)) return;
  const manifest = readJson(manifestPath);
  assert.equal(manifest.schemaVersion, 1);
  assert.equal(manifest.id, 'get205-reference-native-v6-dense-r1-source-hero');
  assert.equal(manifest.stage, 'blue-hour-source-refit');
  assert.equal(manifest.ticket, 'GET-205');
  assert.equal(manifest.authority.decision, 'GDR-ART-020');
  assert.equal(manifest.authority.denseGreyboxAccepted, true);
  for (const declaration of [
    manifest.authority.denseManifest,
    manifest.authority.denseValidation,
    manifest.source.baseScene,
    manifest.source.catalog,
  ]) {
    const path = resolve(repositoryRoot, declaration.path);
    assert.equal(existsSync(path), true, `missing pinned input: ${declaration.path}`);
    assert.equal(sha256(path), declaration.sha256, `pinned input drifted: ${declaration.path}`);
  }
  assert.equal(
    manifest.source.baseScene.path.endsWith('get205-v6-blue-hour-recovery-r8.blend'),
    true
  );
  assert.equal(manifest.source.baseScene.role, 'accepted-r8-wet-blue-black-master');
  assert.equal(manifest.source.pack, 'KitBash3D Neo Tokyo 2');
  assert.equal(manifest.source.referencePixelsUsedInProduction, false);
});

test('preserves all 27 source assemblies and assigns distinct catalog donors to 19 added parcels', () => {
  const manifest = readJson(manifestPath);
  const dense = readJson(resolve(repositoryRoot, manifest.authority.denseManifest.path));
  const retained = manifest.architecture.retainedParcels;
  const added = manifest.architecture.addedParcels;
  assert.equal(manifest.architecture.sourceFitScale, 1.08);
  assert.deepEqual(manifest.architecture.insetSourceSupport, {
    mode: 'rotated-real-source-assembly',
    rotationDegrees: 180,
    xyScale: 0.96,
    zScale: 0.98,
    requiredInstances: 46,
    proceduralGeometryAllowed: false,
  });
  assert.equal(retained.length, 27);
  assert.equal(added.length, 19);
  assert.deepEqual(
    [...new Set([...retained.map(({ id }) => id), ...added.map(({ id }) => id)])].sort(),
    dense.parcels.map(({ id }) => id).sort()
  );
  assert.equal(new Set(added.map(({ sourcePrefix }) => sourcePrefix)).size, 19);
  assert.equal(new Set(added.map(({ assemblyIdentity }) => assemblyIdentity)).size, 19);
  for (const entry of retained) {
    assert.match(entry.sourceCollection, /^GET205_V6_SOURCE_/u);
    assert.equal(entry.operation, 'refit-existing-assembly');
  }
  for (const entry of added) {
    assert.match(entry.sourcePrefix, /^(Large|Medium|Small)[A-J]$/u);
    assert.match(entry.streetFace, /^(north|south|east|west)$/u);
    assert.equal(entry.operation, 'catalog-source-collection-instance');
  }
});

test('rebalance the accepted r8 look for the denser visible facade field', () => {
  const manifest = readJson(manifestPath);
  const look = manifest.lookAdjustments;
  assert.equal(look.coolAmbientEnergyScale, 0.65);
  assert.equal(look.coolAmbientSources.length, 5);
  assert.equal(new Set(look.coolAmbientSources).size, 5);
  assert.equal(look.worldBackgroundStrengthScale, 0.65);
  assert.equal(look.warmPracticalEnergyScale, 1.3);
  assert.equal(look.warmPracticalSources.length, 12);
  assert.equal(new Set(look.warmPracticalSources).size, 12);
  assert.equal(look.warmWindowMaterial, 'GET205 V6 source windows warm clustered');
  assert.equal(look.warmWindowEmissionScale, 1.15);
  assert.equal(look.deviceCyanEnergyScale, 1);
  assert.equal(look.redThreatEnergyScale, 1);
  assert.deepEqual(look.wetMaterialRoughnessLinks, [
    'GET205 V6 subdued empty safehouse apron',
    'GET205 V6 wet asphalt',
    'GET205 V6 wet district pavers candidate',
    'GET205 V6 wet sidewalk',
  ]);
  assert.equal(existsSync(referenceDeltaContractPath), true);
  const delta = readJson(referenceDeltaContractPath);
  assert.equal(delta.id, 'get205-reference-delta-dense-r1-hero');
  assert.equal(delta.candidate, `${manifest.outputs.root}/${manifest.outputs.rawHero}`);
  assert.equal(delta.thresholds.cyanFractionRatioMaximum, 1.4);
  assert.equal(delta.thresholds.roadSpecularCoverageRatioMinimum, 0.78);
  assert.equal(delta.thresholds.luminanceSpreadRatioMaximum, 1.6);
  assert.equal(delta.thresholds.luminanceP05RatioMinimum, 0.5);
  assert.equal(manifest.outputs.lookValidationReport, 'art016-validation.json');
  assert.match(
    readFileSync(referenceDeltaValidatorPath, 'utf8'),
    /startsWith\('get205-reference-delta-'\)/u
  );
});

test('requires a unique full-catalog perimeter recipe and parks downstream work', () => {
  const manifest = readJson(manifestPath);
  assert.equal(manifest.perimeter.expectedBuildings, 484);
  assert.equal(manifest.perimeter.sourcePrefixes.length, 30);
  assert.equal(new Set(manifest.perimeter.sourcePrefixes).size, 30);
  assert.equal(manifest.perimeter.foregroundFrame.length, 9);
  assert.equal(
    new Set(manifest.perimeter.foregroundFrame.map(({ id }) => id)).size,
    manifest.perimeter.foregroundFrame.length
  );
  assert.deepEqual(
    manifest.perimeter.foregroundFrame.map(({ bounds, floors, baseSourcePrefix, capSourcePrefix }) => ({
      bounds,
      floors,
      baseSourcePrefix,
      capSourcePrefix,
    })),
    [
      { bounds: { left: 24, top: 30, right: 30, bottom: 36 }, floors: 5, baseSourcePrefix: 'LargeA', capSourcePrefix: 'MediumD' },
      { bounds: { left: 30, top: 30, right: 36, bottom: 36 }, floors: 3, baseSourcePrefix: 'LargeC', capSourcePrefix: 'MediumJ' },
      { bounds: { left: 36, top: 30, right: 42, bottom: 36 }, floors: 6, baseSourcePrefix: 'LargeE', capSourcePrefix: 'SmallB' },
      { bounds: { left: 42, top: 30, right: 48, bottom: 36 }, floors: 4, baseSourcePrefix: 'LargeG', capSourcePrefix: 'SmallI' },
      { bounds: { left: 24, top: 36, right: 30, bottom: 42 }, floors: 7, baseSourcePrefix: 'LargeB', capSourcePrefix: 'MediumF' },
      { bounds: { left: 30, top: 36, right: 36, bottom: 42 }, floors: 5, baseSourcePrefix: 'LargeD', capSourcePrefix: 'MediumH' },
      { bounds: { left: 36, top: 36, right: 42, bottom: 42 }, floors: 3, baseSourcePrefix: 'LargeF', capSourcePrefix: 'SmallC' },
      { bounds: { left: 24, top: 42, right: 30, bottom: 48 }, floors: 4, baseSourcePrefix: 'LargeH', capSourcePrefix: 'SmallE' },
      { bounds: { left: 30, top: 42, right: 36, bottom: 48 }, floors: 7, baseSourcePrefix: 'LargeJ', capSourcePrefix: 'SmallG' },
    ]
  );
  assert.equal(manifest.perimeter.uniqueAssemblyIdentityRequired, true);
  assert.equal(manifest.perimeter.proceduralEnvelopeAllowed, false);
  assert.equal(manifest.camera.width, 1440);
  assert.equal(manifest.camera.height, 900);
  assert.deepEqual(manifest.camera.targetLayout, {
    x: 19.491851806641,
    y: 18.812255859375,
    z: 1.62196858724,
  });
  assert.equal(manifest.camera.verticalSpanMeters, 55);
  assert.equal(manifest.camera.scaleSemantics, 'blender-vertical-span-meters');
  assert.equal('orthographicScale' in manifest.camera, false);
  assert.equal(manifest.camera.frozenForSourceGate, true);
  assert.equal(manifest.gates.blueHourSourceHeroAllowed, true);
  for (const key of ['stateBakesAllowed', 'runtimeMutationAllowed', 'publicationAllowed']) {
    assert.equal(manifest.gates[key], false, `${key} must remain parked`);
  }
  assert.equal(manifest.identity.hidzu.font, 'DIN Alternate Bold');
  assert.equal(manifest.identity.hidzu.towerGlyphSizeMeters, 1.3);
  assert.equal(manifest.identity.hidzu.denseSceneTowerCurveSize, 1.88);
  assert.equal(manifest.identity.hidzu.minimumProjectedDWorldWidthMeters, 0.68);
  assert.equal(manifest.identity.hidzu.readabilityRevision, 'wide-mounted-r1');
  assert.equal(manifest.identity.hidzu.dimensionalGeometryRequired, true);
  assert.equal(manifest.identity.hidzu.nonMirroredGlyphProofRequired, true);
});

test('provides build, render, and validation seams for the one-frame gate', () => {
  for (const path of [builderPath, rendererPath, sourceGateMaskRendererPath, validatorPath]) {
    assert.equal(existsSync(path), true, `missing source-gate file: ${path}`);
  }
  if (![builderPath, rendererPath, sourceGateMaskRendererPath, validatorPath].every(existsSync)) return;
  const builder = readFileSync(builderPath, 'utf8');
  const renderer = readFileSync(rendererPath, 'utf8');
  const sourceGateMaskRenderer = readFileSync(sourceGateMaskRendererPath, 'utf8');
  const validator = readFileSync(validatorPath, 'utf8');
  assert.match(builder, /refit_retained_parcels/u);
  assert.match(builder, /append_catalog_templates/u);
  assert.match(builder, /build_added_parcels/u);
  assert.match(builder, /build_inset_source_support/u);
  assert.match(builder, /build_source_perimeter/u);
  assert.match(builder, /apply_dense_r1_look_adjustments/u);
  assert.match(builder, /restore_wet_material_links/u);
  assert.match(builder, /foregroundFrame/u);
  assert.match(builder, /remove_hidden_source_staging/u);
  assert.match(builder, /sourceFitScale/u);
  assert.match(builder, /DIN Alternate Bold\.ttf/u);
  assert.match(renderer, /render_source_identity_mask/u);
  assert.match(renderer, /obj\.hide_render = obj not in sources/u);
  assert.match(renderer, /occlusion-aware-all-source-geometry-silhouette/u);
  assert.match(renderer, /set_source_gate_camera/u);
  assert.match(renderer, /verticalSpanMeters/u);
  assert.match(renderer, /render_mission_masks/u);
  assert.match(renderer, /minimumProjectedDWorldWidthMeters/u);
  assert.match(renderer, /dWorldWidthMeters/u);
  assert.match(renderer, /get205_atmosphere_volume/u);
  assert.match(renderer, /audit_external_images/u);
  assert.match(validator, /missingExternalImageCount/u);
  assert.match(validator, /retainedParcelCount/u);
  assert.match(validator, /addedParcelCount/u);
  assert.match(validator, /perimeterBuildingCount/u);
  assert.match(validator, /stateBakesAllowed/u);
  assert.match(sourceGateMaskRenderer, /render_identity_segmentation/u);
  assert.match(sourceGateMaskRenderer, /verticalSpanMeters/u);
});

test('renders collection-instance cutouts without dereferencing Blender shared collections', () => {
  assert.equal(existsSync(liveCutoutMaskRendererPath), true);
  const renderer = readFileSync(liveCutoutMaskRendererPath, 'utf8');
  assert.match(renderer, /instance_type == "COLLECTION"/u);
  assert.doesNotMatch(renderer, /instance_collection\.all_objects/u);
  assert.match(renderer, /LIVE_MANIFEST/u);
  assert.match(renderer, /set_plate_camera/u);
  assert.match(renderer, /height - int\(ys\.max\(\) \+ 1\)/u);
  assert.match(renderer, /maskRaster/u);
  assert.doesNotMatch(renderer, /legacy\.mask_metrics/u);
});

test('derives every live foreground from route-body ray tests with no fixed cap', () => {
  assert.equal(existsSync(liveOccluderDeriverPath), true);
  if (!existsSync(liveOccluderDeriverPath)) return;
  const deriver = readFileSync(liveOccluderDeriverPath, 'utf8');
  assert.match(deriver, /rayTestDomain/u);
  assert.match(deriver, /routeSampleStep/u);
  assert.match(deriver, /scene\.ray_cast/u);
  assert.match(deriver, /actor_body_samples/u);
  assert.match(deriver, /fixedLayerCap/u);
});

test('defines a full registered people-free live blue-hour plate render', () => {
  assert.equal(existsSync(liveBlueHourManifestPath), true);
  assert.equal(existsSync(liveBlueHourRendererPath), true);
  assert.equal(existsSync(liveRegistrationValidatorPath), true);
  assert.equal(existsSync(liveCutoutBuilderPath), true);
  if (!existsSync(liveBlueHourManifestPath) || !existsSync(liveBlueHourRendererPath) || !existsSync(liveRegistrationValidatorPath) || !existsSync(liveCutoutBuilderPath)) return;
  const live = readJson(liveBlueHourManifestPath);
  const renderer = readFileSync(liveBlueHourRendererPath, 'utf8');
  const registrationValidator = readFileSync(liveRegistrationValidatorPath, 'utf8');
  const cutoutBuilder = readFileSync(liveCutoutBuilderPath, 'utf8');
  assert.deepEqual(live.fullPlate, {
    width: 8516,
    height: 5266,
    renderZoom: 2,
    targetLayout: { x: 23, y: 22 },
    focusPixel: { x: 4139.71, y: 3254.95 },
  });
  assert.equal(live.source.peopleBakedIntoPlate, false);
  assert.equal(live.rayTest.fixedLayerCap, null);
  assert.equal(live.cutoutClusters.length, 19);
  assert.match(renderer, /plateCamera/u);
  assert.match(renderer, /film_transparent/u);
  assert.match(renderer, /METAL/u);
  assert.match(renderer, /peopleBakedIntoPlate/u);
  assert.match(cutoutBuilder, /LIVE_MANIFEST_PATH/u);
  assert.match(cutoutBuilder, /live plate drifted from its render report/u);
  assert.match(cutoutBuilder, /background\.paste\(plate, mask=plate\.getchannel\("A"\)\)/u);
  assert.match(cutoutBuilder, /Image\.Transform\.EXTENT/u);
  assert.match(registrationValidator, /world_to_camera_view/u);
  assert.match(registrationValidator, /focusErrorPixels/u);
  assert.match(registrationValidator, /maximumBasisErrorPixels/u);
});
