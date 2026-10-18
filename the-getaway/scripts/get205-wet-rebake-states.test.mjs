import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

const repositoryRoot = resolve(import.meta.dirname, '../..');
const manifestPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/wet-blue-black-v4-states.json'
);
const rendererPath = resolve(
  repositoryRoot,
  'art/blender/get205/scripts/render_wet_blue_black_states.py'
);
const cleanupPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/safehouse-cleanup-v1.json'
);
const approvedHeroPath = resolve(
  repositoryRoot,
  'art/blender/get205/.generated/wet-blue-black-v4/hero/blue-hour-merge-1440x900.png'
);

const sha256 = (path) =>
  createHash('sha256').update(readFileSync(path)).digest('hex');

test('authorizes only the geometry-frozen three-state export after the approved hero', () => {
  assert.equal(existsSync(manifestPath), true, `${manifestPath} must exist`);
  assert.equal(existsSync(rendererPath), true, `${rendererPath} must exist`);
  if (!existsSync(manifestPath) || !existsSync(rendererPath)) return;

  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  assert.deepEqual(
    {
      schemaVersion: manifest.schemaVersion,
      id: manifest.id,
      ticket: manifest.ticket,
      stage: manifest.stage,
    },
    {
      schemaVersion: 1,
      id: 'get205-wet-blue-black-v4-three-state-export',
      ticket: 'GET-205',
      stage: 'post-hero-approved-state-export',
    }
  );
  assert.equal(manifest.approvedHero.sha256, sha256(approvedHeroPath));
  assert.equal(
    manifest.approvedHero.sha256,
    '8108385ae04ea58e470e1e6c2d3293e1afd594f2a2939cb5f7157d8dd75ac608'
  );
  assert.equal(
    manifest.source.geometryFingerprint,
    '55aefc16eb01e6eb4967691cea89a04ec384bbfbd43dad5fb97246e85748bca4'
  );
  assert.deepEqual(manifest.scope, {
    geometryMutationAllowed: false,
    topologyMutationAllowed: false,
    cameraMutationAllowed: false,
    densityReopened: false,
    peopleBakedIntoPlate: false,
    connectedComponentCleanupOnly: true,
  });
  assert.deepEqual(manifest.camera.production, {
    width: 6400,
    height: 3600,
    targetLayout: { x: 29, y: 22 },
    renderZoom: 2,
    azimuthDegrees: 45,
    elevationDegrees: 30,
    hideClusterIds: [],
    peopleBakedIntoPlate: false,
  });
  assert.deepEqual(manifest.render.production, {
    engine: 'CYCLES',
    computeDevice: 'METAL',
    samples: 128,
    adaptiveSampling: true,
    adaptiveThreshold: 0.01,
    denoising: true,
  });
  assert.equal(
    manifest.output.foregroundRunMetadataPattern,
    'metadata/{state}-foregrounds.json'
  );
  assert.deepEqual(manifest.exportCorrections.referenceDelta, {
    luminanceP05RatioMinimum: 0.5,
    luminanceSpreadRatioMinimum: 0.9,
    luminanceSpreadRatioMaximum: 1.6,
    cyanFractionRatioMinimum: 0.85,
    cyanFractionRatioMaximum: 1.4,
  });
  assert.ok(manifest.exportCorrections.groundShadowFloor.every((value) => value > 0));
  assert.ok(manifest.exportCorrections.groundShadowEmissionStrength > 0);

  assert.deepEqual(manifest.states.map(({ id }) => id), [
    'dusk',
    'blue-hour',
    'curfew',
  ]);
  const [dusk, blueHour, curfew] = manifest.states;
  assert.ok(dusk.look.worldStrength > blueHour.look.worldStrength);
  assert.ok(dusk.look.windowActiveEmission > blueHour.look.windowActiveEmission);
  assert.ok(curfew.look.worldStrength < blueHour.look.worldStrength);
  assert.ok(curfew.look.windowActiveEmission < blueHour.look.windowActiveEmission);
  assert.ok(curfew.look.cyanEmissionScale > blueHour.look.cyanEmissionScale);
  assert.ok(curfew.look.redEmissionScale >= blueHour.look.redEmissionScale);
  assert.ok(
    dusk.windowPopulation.objectActiveCutoff >
      blueHour.windowPopulation.objectActiveCutoff
  );
  assert.ok(
    blueHour.windowPopulation.objectActiveCutoff >
      curfew.windowPopulation.objectActiveCutoff
  );
  assert.ok(
    dusk.windowPopulation.glassActiveCutoffPreferred >
      blueHour.windowPopulation.glassActiveCutoffPreferred
  );
  assert.ok(
    blueHour.windowPopulation.glassActiveCutoffPreferred >
      curfew.windowPopulation.glassActiveCutoffPreferred
  );
  assert.ok(
    dusk.windowPopulation.glassDimCutoff >
      blueHour.windowPopulation.glassDimCutoff
  );
  assert.ok(
    blueHour.windowPopulation.glassDimCutoff >
      curfew.windowPopulation.glassDimCutoff
  );

  assert.equal(existsSync(cleanupPath), true, `${cleanupPath} must exist`);
  assert.deepEqual(manifest.cleanup.targetIds, [
    'safehouse-court-vent-ring-assembly-a',
    'safehouse-court-vent-ring-assembly-b',
    'wait-rest-rooftop-hvac-clutter',
  ]);
  assert.equal(manifest.cleanup.path, cleanupPath.slice(repositoryRoot.length + 1));
  assert.match(manifest.cleanup.sha256, /^[a-f0-9]{64}$/);
  if (!existsSync(cleanupPath)) return;

  assert.equal(sha256(cleanupPath), manifest.cleanup.sha256);
  const cleanup = JSON.parse(readFileSync(cleanupPath, 'utf8'));
  assert.deepEqual(cleanup.targets.map(({ id }) => id), manifest.cleanup.targetIds);
  assert.equal(cleanup.wholeObjectDeletionAllowed, false);
  assert.equal(
    cleanup.aggregateFingerprint,
    'sha256(sorted componentSha256s joined with newline)'
  );
  const componentHashes = [];
  cleanup.targets.forEach((target) => {
    assert.ok(target.vertexCount > 0);
    assert.ok(target.componentCount > 0);
    assert.match(target.sha256, /^[a-f0-9]{64}$/);
    assert.deepEqual(Object.keys(target.worldBounds).sort(), ['max', 'min']);
    target.selections.forEach((selection) => {
      assert.match(
        selection.sourceObject,
        /^GET204\.CITY\.cluster\.safehouse\.corner\./
      );
      assert.ok(selection.sourceMaterial.length > 0);
      assert.ok(selection.vertexCount > 0);
      assert.equal(selection.componentSha256s.length, selection.componentCount);
      assert.match(selection.sha256, /^[a-f0-9]{64}$/);
      selection.componentSha256s.forEach((hash) => {
        assert.match(hash, /^[a-f0-9]{64}$/);
        componentHashes.push(hash);
      });
    });
  });
  assert.equal(componentHashes.length, 133);
  assert.equal(new Set(componentHashes).size, componentHashes.length);

  const renderer = readFileSync(rendererPath, 'utf8');
  assert.match(renderer, /component_index/);
  assert.match(renderer, /remove_connected_components/);
  assert.doesNotMatch(renderer, /bpy\.data\.objects\.remove/);
  assert.match(renderer, /render_foreground_layers/);
  assert.match(renderer, /cluster_geometry_snapshot/);
  assert.match(renderer, /groundShadowFloor/);
  assert.match(renderer, /apply_window_population/);
  assert.match(renderer, /windowPopulation/);
  assert.match(renderer, /foregroundRunMetadataPattern/);
});
