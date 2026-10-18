import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

const repositoryRoot = resolve(import.meta.dirname, '../..');
const mergeManifestPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/wet-blue-black-v4-merge.json'
);
const maskManifestPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-delta-v1.json'
);
const rendererPath = resolve(
  repositoryRoot,
  'art/blender/get205/scripts/render_wet_blue_black_merge.py'
);
const validatorPath = resolve(
  repositoryRoot,
  'the-getaway/scripts/validate-get205-reference-delta.mjs'
);

const digest = (path) =>
  createHash('sha256').update(readFileSync(path)).digest('hex');

test('locks the single geometry-frozen GET-205 merge candidate', () => {
  for (const path of [mergeManifestPath, rendererPath]) {
    assert.equal(existsSync(path), true, `${path} must exist`);
  }
  if (!existsSync(mergeManifestPath) || !existsSync(rendererPath)) return;

  const manifest = JSON.parse(readFileSync(mergeManifestPath, 'utf8'));
  const sourceScene = resolve(repositoryRoot, manifest.source.scene);

  assert.deepEqual(
    {
      schemaVersion: manifest.schemaVersion,
      id: manifest.id,
      ticket: manifest.ticket,
      stage: manifest.stage,
    },
    {
      schemaVersion: 1,
      id: 'get205-wet-blue-black-v4-merge-candidate',
      ticket: 'GET-205',
      stage: 'blue-hour-hero-merge-approval',
    }
  );
  assert.equal(existsSync(sourceScene), true);
  assert.equal(digest(sourceScene), manifest.source.sha256);
  assert.equal(
    manifest.source.geometryFingerprint,
    '55aefc16eb01e6eb4967691cea89a04ec384bbfbd43dad5fb97246e85748bca4'
  );
  assert.deepEqual(manifest.camera, {
    width: 1440,
    height: 900,
    targetLayout: { x: 29, y: 22 },
    renderZoom: 2.9,
    azimuthDegrees: 45,
    elevationDegrees: 30,
    hideClusterIds: [],
    peopleBakedIntoPlate: false,
  });
  assert.deepEqual(manifest.render, {
    engine: 'CYCLES',
    computeDevice: 'METAL',
    samples: 256,
    adaptiveSampling: true,
    adaptiveThreshold: 0.01,
    denoising: true,
  });
  assert.equal(manifest.output, 'hero/blue-hour-merge-1440x900.png');
  assert.deepEqual(manifest.mergePedigree, {
    balance: '05-balanced-reference',
    asphalt: '01-reference-asphalt',
    facadeDetail: '03-facade-microcontrast',
  });
  assert.ok(manifest.look.shadowLiftStops >= 0.5);
  assert.ok(manifest.look.shadowLiftStops <= 1.0);
  assert.equal(manifest.look.continuousDistrictSheen, true);
  assert.equal(manifest.look.emissiveGroundResponse, true);
  assert.ok(manifest.look.windowActiveEmission < 3.0);
  assert.ok(manifest.look.baseRoughnessScale < 1.0);
  assert.ok(manifest.look.coatWeightScale >= 1.0);
  assert.ok(manifest.look.groundSpecularIorLevel >= 0.55);

  assert.deepEqual(
    manifest.fixtureSigns.map(({ role }) => role),
    ['architectural-cool-white', 'architectural-cyan', 'confirmed-threat-red']
  );
  assert.equal(manifest.fixtureSigns.length, 3);
  assert.equal(
    new Set(manifest.fixtureSigns.map(({ sourceObject }) => sourceObject)).size,
    1
  );
  assert.deepEqual(
    manifest.fixtureSigns.map(({ componentSha256 }) => componentSha256),
    [
      'd404f31e3ce7157f2ae265f52db12da5d377e8366155c253ca718030b32137f5',
      'c0a5a40451ec812c07e9b412f358f74b04682d3ff1ec698c00df540c2e660884',
      'caf7cdc2d37961c6a957bc20e1767a419476afe1671c22a7191b1d0be8dbac59',
    ]
  );
  assert.ok(
    manifest.reflectionSources.includes('GET204.CITY.control.bollards.*.band')
  );
  assert.ok(manifest.reflectionSources.includes('GET204.CITY.light.*.warm-light'));
  assert.ok(manifest.reflectionSources.includes('GET205.IDENTITY.*'));
  assert.deepEqual(manifest.scope, {
    geometryMutationAllowed: false,
    topologyMutationAllowed: false,
    cameraMutationAllowed: false,
    densityReopened: false,
    postProcessRecolor: false,
  });
  assert.deepEqual(manifest.gates, {
    requesterHeroApprovalRequired: true,
    productionMastersAllowed: false,
    foregroundCutoutsAllowed: false,
    runtimeMutationAllowed: false,
  });

  const renderer = readFileSync(rendererPath, 'utf8');
  assert.match(renderer, /geometryFingerprint/);
  assert.match(renderer, /componentSha256/);
  assert.match(renderer, /continuousDistrictSheen/);
  assert.match(renderer, /emissiveGroundResponse/);
  assert.match(renderer, /render_sample\(scene, output\)/);
});

test('versions the six fixed-frame reference-delta gates and spatial masks', () => {
  for (const path of [maskManifestPath, validatorPath]) {
    assert.equal(existsSync(path), true, `${path} must exist`);
  }
  if (!existsSync(maskManifestPath) || !existsSync(validatorPath)) return;

  const contract = JSON.parse(readFileSync(maskManifestPath, 'utf8'));
  assert.equal(contract.schemaVersion, 1);
  assert.equal(contract.id, 'get205-reference-delta-v1');
  assert.equal(contract.analysis.width, 720);
  assert.equal(contract.analysis.height, 450);
  assert.deepEqual(Object.keys(contract.masks).sort(), [
    'amber',
    'cyan',
    'road',
    'shadow',
  ]);
  for (const name of ['shadow', 'road', 'amber', 'cyan']) {
    assert.equal(contract.masks[name].version, 1);
    assert.ok(contract.masks[name].reference.length > 0);
    assert.ok(contract.masks[name].candidate.length > 0);
  }
  assert.deepEqual(contract.thresholds, {
    shadowMeanLabBMaximum: 0,
    shadowWarmthDeltaMaximum: 2,
    amberFractionRatioMaximum: 1.15,
    cyanFractionRatioMinimum: 0.85,
    cyanFractionRatioMaximum: 1.4,
    roadSpecularCoverageRatioMinimum: 0.85,
    luminanceSpreadRatioMinimum: 0.9,
    luminanceSpreadRatioMaximum: 1.6,
    luminanceP05RatioMinimum: 0.5,
  });

  const validator = readFileSync(validatorPath, 'utf8');
  assert.match(validator, /rgbToLab/);
  assert.match(validator, /classifyAmber/);
  assert.match(validator, /classifyCyan/);
  assert.match(validator, /roadSpecularCoverage/);
  assert.match(validator, /shadowMeanLabB/);
  assert.match(validator, /luminanceSpread/);
  assert.match(validator, /luminanceP05/);
  assert.match(validator, /cyanFractionRatioMaximum/);
  assert.match(validator, /luminanceSpreadRatioMaximum/);
  assert.match(validator, /luminanceP05RatioMinimum/);
  assert.match(validator, /spawnSync\('ffmpeg'/);
});

test('implements the perceptual color and percentile primitives', async () => {
  assert.equal(existsSync(validatorPath), true, `${validatorPath} must exist`);
  if (!existsSync(validatorPath)) return;

  const {
    classifyAmber,
    classifyCyan,
    percentile,
    rgbToLab,
  } = await import(validatorPath);
  assert.ok(rgbToLab([20, 50, 90]).b < 0, 'cold blue must have negative Lab b*');
  assert.ok(rgbToLab([230, 145, 60]).b > 0, 'warm amber must have positive Lab b*');
  assert.equal(
    classifyAmber([230, 145, 60], {
      hueMinimum: 18,
      hueMaximum: 58,
      saturationMinimum: 0.25,
      valueMinimum: 0.16,
    }),
    true
  );
  assert.equal(
    classifyCyan([20, 170, 220], {
      hueMinimum: 165,
      hueMaximum: 215,
      saturationMinimum: 0.25,
      valueMinimum: 0.12,
    }),
    true
  );
  assert.equal(percentile([0, 10, 20, 30, 40], 0.5), 20);
});
