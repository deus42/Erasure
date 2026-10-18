import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

const repositoryRoot = resolve(import.meta.dirname, '../..');
const manifestPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/wet-blue-black-v4.json'
);

const digest = (path) =>
  createHash('sha256').update(readFileSync(path)).digest('hex');

test('locks the GET-205 v4 source-level hero rebake contract', () => {
  assert.equal(existsSync(manifestPath), true, 'wet v4 manifest must exist');
  if (!existsSync(manifestPath)) return;

  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const sourceScene = resolve(repositoryRoot, manifest.source.scene);
  const reference = resolve(repositoryRoot, manifest.acceptance.reference.path);

  assert.deepEqual(
    {
      schemaVersion: manifest.schemaVersion,
      id: manifest.id,
      ticket: manifest.ticket,
      stage: manifest.stage,
      source: manifest.source,
    },
    {
      schemaVersion: 4,
      id: 'get205-wet-blue-black-v4',
      ticket: 'GET-205',
      stage: 'blue-hour-hero-approval',
      source: {
        scene:
          'art/blender/get205/.generated/four-block-baked-v3/master/get205-four-block-baked-v3.blend',
        sha256:
          '5da064cdb6509accfbfea1633b4b53f18d27c76b8d43bb99be1919835bf044a8',
        registrationRecipe:
          'art/blender/get204/manifests/mission-district-rebuild.json',
        geometryOwner: 'GET-204',
        sourcePack: 'KitBash3D Neo Tokyo 2',
        preservedBuildingCount: 16,
        geometryChanges: 'targeted-connected-components-only',
      },
    }
  );
  assert.equal(existsSync(sourceScene), true);
  assert.equal(digest(sourceScene), manifest.source.sha256);

  assert.deepEqual(manifest.render, {
    engine: 'CYCLES',
    computeDevice: 'METAL',
    samples: 256,
    adaptiveSampling: true,
    adaptiveThreshold: 0.01,
    denoising: true,
    transparentFilm: false,
    colorManagement: {
      viewTransform: 'AgX',
      look: 'AgX - Medium High Contrast',
      exposure: 0.95,
    },
  });

  assert.deepEqual(manifest.camera.views, [
    {
      id: 'blue-hour-hero',
      state: 'blue-hour',
      output: 'hero/blue-hour-1440x900.png',
      width: 1440,
      height: 900,
      targetLayout: { x: 29, y: 22 },
      renderZoom: 2.9,
      azimuthDegrees: 45,
      elevationDegrees: 30,
      hideClusterIds: [],
      peopleBakedIntoPlate: false,
    },
  ]);

  assert.equal(manifest.palette.baseline, 'wet-blue-black-surveillance-noir');
  assert.deepEqual(manifest.palette.amberAuthority, [
    'windows',
    'entrance-pools',
    'lamp-falloff',
  ]);
  assert.deepEqual(manifest.palette.cyanAuthority, [
    'screens',
    'cameras',
    'terminals',
    'hidzu-technology',
    'declared-nondirectional-facade-seams',
  ]);
  assert.deepEqual(manifest.palette.redAuthority, ['threat-specific-accents']);
  assert.equal(manifest.materials.wetRoad.reflections, 'source-rendered-cycles');
  assert.equal(manifest.materials.wetRoad.postComposite, false);
  assert.equal(manifest.materials.wetRoad.bloom, false);

  assert.equal(existsSync(reference), true);
  assert.equal(digest(reference), manifest.acceptance.reference.sha256);
  assert.equal(manifest.acceptance.inspectionScalePercent, 200);
  assert.deepEqual(manifest.acceptance.presentation, [
    'reference',
    'candidate',
    'delta-notes',
    'road-reflection-crop-200-percent',
  ]);

  assert.deepEqual(manifest.output, {
    root: 'art/blender/get205/.generated/wet-blue-black-v4',
    scene: 'master/get205-wet-blue-black-v4.blend',
    metadata: 'metadata.json',
  });
  assert.equal(manifest.gates.requesterHeroApprovalRequired, true);
  assert.equal(manifest.gates.productionMastersAllowed, false);
  assert.equal(manifest.gates.foregroundCutoutsAllowed, false);
  assert.equal(manifest.gates.runtimeMutationAllowed, false);
});
