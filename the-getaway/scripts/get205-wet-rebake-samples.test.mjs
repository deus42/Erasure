import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

const repositoryRoot = resolve(import.meta.dirname, '../..');
const manifestPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/wet-blue-black-v4-samples.json'
);
const rendererPath = resolve(
  repositoryRoot,
  'art/blender/get205/scripts/render_wet_blue_black_samples.py'
);

const digest = (path) =>
  createHash('sha256').update(readFileSync(path)).digest('hex');

test('locks five geometry-identical blue-hour look samples', () => {
  assert.equal(existsSync(manifestPath), true, 'sample manifest must exist');
  if (!existsSync(manifestPath)) return;

  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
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
      id: 'get205-wet-blue-black-v4-look-samples',
      ticket: 'GET-205',
      stage: 'blue-hour-hero-look-samples',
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

  assert.deepEqual(
    manifest.samples.map(({ id }) => id),
    [
      '01-reference-asphalt',
      '02-local-practical-pools',
      '03-facade-microcontrast',
      '04-surveillance-tension',
      '05-balanced-reference',
    ]
  );
  assert.equal(new Set(manifest.samples.map(({ id }) => id)).size, 5);
  for (const sample of manifest.samples) {
    assert.equal(typeof sample.primaryVariableClass, 'string');
    assert.ok(sample.primaryVariableClass.length > 0);
    assert.equal(
      sample.output,
      `samples/${sample.id}-1440x900.png`
    );
    assert.equal(sample.peopleBakedIntoPlate, false);
    assert.equal(sample.postProcessRecolor, false);
    assert.ok(sample.look.groundAlbedoSpread > 0);
    assert.ok(sample.look.groundAlbedoSpread <= 0.3);
    assert.equal(sample.look.facadeShadowFloor.length, 4);
    assert.ok(sample.look.facadeShadowFloor.slice(0, 3).every((value) => value > 0));
  }
  const range = (values) => Math.max(...values) - Math.min(...values);
  assert.ok(range(manifest.samples.map(({ look }) => look.exposure)) >= 0.25);
  assert.ok(range(manifest.samples.map(({ look }) => look.fillEnergy)) >= 6000);
  assert.ok(
    range(manifest.samples.map(({ look }) => look.warmLightEnergy)) >= 300
  );
  assert.ok(
    range(manifest.samples.map(({ look }) => look.facadeValueScale)) >= 0.3
  );

  assert.deepEqual(manifest.gates, {
    requesterHeroApprovalRequired: true,
    productionMastersAllowed: false,
    foregroundCutoutsAllowed: false,
    runtimeMutationAllowed: false,
  });
});

test('sample renderer enforces the approval-stage safety boundary', () => {
  assert.equal(existsSync(rendererPath), true, 'sample renderer must exist');
  if (!existsSync(rendererPath)) return;

  const source = readFileSync(rendererPath, 'utf8');
  assert.match(source, /blue-hour-hero-look-samples/);
  assert.match(source, /geometryFingerprint/);
  assert.match(source, /productionMastersAllowed/);
  assert.match(source, /foregroundCutoutsAllowed/);
  assert.match(source, /runtimeMutationAllowed/);
  assert.match(source, /peopleBakedIntoPlate/);
  assert.match(source, /groundAlbedoSpread/);
  assert.match(source, /facadeShadowFloor/);
  assert.match(source, /bpy\.ops\.render\.render\(write_still=True\)/);
  assert.match(
    source,
    /if requested and requested != \{sample\["id"\] for sample in samples\}:/,
    'an empty sample filter must select all five manifest samples'
  );
});
