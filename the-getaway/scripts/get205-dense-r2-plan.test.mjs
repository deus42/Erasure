import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

import { validateDenseR2Plan } from './validate-get205-dense-r2-plan.mjs';

const repositoryRoot = resolve(import.meta.dirname, '../..');
const r1Path = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6-dense-r1.json'
);
const r2Path = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6-dense-r2.json'
);

const load = (path) => JSON.parse(readFileSync(path, 'utf8'));

test('versions the visual-density correction without replacing the accepted v6 plan', () => {
  assert.equal(existsSync(r2Path), true, 'dense-r2 manifest must be generated');
  const r1 = load(r1Path);
  const r2 = load(r2Path);

  assert.equal(r2.id, 'get205-reference-native-v6-dense-r2');
  assert.equal(r2.parentPlan.id, r1.id);
  assert.equal(r2.stage, 'density-greybox');
  assert.deepEqual(r2.walkableSurfaces, r1.walkableSurfaces);
  assert.deepEqual(r2.anchors, r1.anchors);
  assert.deepEqual(r2.gate, r1.gate);
  assert.deepEqual(r2.runtimePresence, r1.runtimePresence);
  assert.deepEqual(r2.probes, r1.probes);
});

test('adds source-backed frame mass without filling the protected mission sightlines', () => {
  const r1 = load(r1Path);
  const r2 = load(r2Path);
  const result = validateDenseR2Plan(r2, r1);

  assert.deepEqual(result.errors, []);
  assert.equal(result.valid, true);
  assert.ok(result.summary.parcelFraction >= 0.63);
  assert.ok(result.summary.extraOpenFraction <= 0.1);
  assert.equal(result.summary.unnamedFraction, 0);

  const parcelIds = new Set(r2.parcels.map(({ id }) => id));
  for (const id of [
    'dense.r2.frame.southwest-01',
    'dense.r2.frame.southwest-02',
    'dense.r2.frame.south-03',
    'dense.r2.frame.east-north-01',
    'dense.r2.frame.east-north-02',
    'dense.r2.frame.east-mid-03',
    'dense.r2.frame.east-south-01',
    'dense.r2.frame.east-south-02',
    'dense.r2.frame.north-hidzu-04',
    'dense.r2.frame.south-04',
    'dense.r2.frame.south-05',
  ]) {
    assert.equal(parcelIds.has(id), true, `${id} must be source-fit after the greybox gate`);
  }
  for (const prohibited of [
    'dense.r2.life-foreground',
    'dense.r2.junction-foreground',
    'dense.r2.sneak-corner',
    'dense.r2.service-yard-north',
    'dense.r2.service-yard-south',
  ]) {
    assert.equal(parcelIds.has(prohibited), false, `${prohibited} would bury a mission read`);
  }
});

test('fails closed when a protected anchor or broad empty court returns', () => {
  const r1 = load(r1Path);
  const r2 = load(r2Path);

  const movedAnchor = structuredClone(r2);
  movedAnchor.anchors[0].point.x += 0.1;
  assert.equal(validateDenseR2Plan(movedAnchor, r1).valid, false);

  const sightlineBlocker = structuredClone(r2);
  sightlineBlocker.parcels.push({
    id: 'dense.r2.invalid-sightline-blocker',
    bounds: { left: 25, top: 20.5, right: 28, bottom: 23 },
    floors: 3,
    depthOwner: 'dense.r2.invalid-sightline-blocker',
    mergedWallOwner: false,
  });
  assert.equal(validateDenseR2Plan(sightlineBlocker, r1).valid, false);
});

test('fails closed when the one-viewport edge-safety canvas is understated', () => {
  const r1 = load(r1Path);
  const r2 = load(r2Path);
  const understatedCanvas = structuredClone(r2);

  understatedCanvas.edgeSafety.requiredMasterPixels.width -= 64;

  const result = validateDenseR2Plan(understatedCanvas, r1);
  assert.equal(result.valid, false);
  assert.match(result.errors.join('\n'), /edge-safety master canvas/u);
});

test('keeps source art and every downstream stage blocked', () => {
  const r2 = load(r2Path);
  assert.equal(r2.gates.sourceArtAllowed, false);
  assert.equal(r2.gates.runtimeMutationAllowed, false);
  assert.equal(r2.gates.stateBakeAllowed, false);
  assert.equal(r2.gates.publicationAllowed, false);
  assert.equal(r2.cameraDerivation.firstDesktopTrial.zoom, 2.6);
  assert.deepEqual(r2.actualOpenGroundContract.referenceMaskRatios, {
    upperLeft: 0.75,
    upperRight: 0.75,
    lowerLeft: 0.75,
    lowerRight: 0.75,
    lowerHalf: 0.75,
  });
});
