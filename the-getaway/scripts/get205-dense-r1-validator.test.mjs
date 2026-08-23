import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

const repositoryRoot = resolve(import.meta.dirname, '../..');
const validatorPath = resolve(
  import.meta.dirname,
  'validate-get205-dense-r1-plan.mjs'
);
const basePath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6.json'
);
const densePath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6-dense-r1.json'
);

const loadJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
const clone = (value) => structuredClone(value);
const loadValidator = async () => {
  assert.equal(existsSync(validatorPath), true, 'dense-r1 validator must exist');
  return import('./validate-get205-dense-r1-plan.mjs');
};

test('accepts the generated dense-r1 manifest with exact measured coverage', async () => {
  const { validateDenseR1Plan } = await loadValidator();
  const result = validateDenseR1Plan(loadJson(densePath), loadJson(basePath));
  assert.deepEqual(result.errors, []);
  assert.equal(result.valid, true);
  assert.deepEqual(result.summary.coverage, {
    totalArea: 909,
    parcelArea: 577.63,
    namedGroundArea: 331.37,
    unnamedArea: 0,
    unnamedFraction: 0,
  });
  assert.equal(result.summary.parcels, 46);
  assert.equal(result.summary.protectedAnchors, 29);
  assert.equal(result.summary.staticProbes, 22);
  assert.equal(result.summary.dynamicProbes, 4);
});

test('rejects any protected route, anchor, gate, role, or probe drift', async () => {
  const { validateDenseR1Plan } = await loadValidator();
  const base = loadJson(basePath);
  const cases = [
    ['route', (manifest) => { manifest.walkableSurfaces[0].bounds.left += 0.1; }],
    ['anchor', (manifest) => { manifest.anchors[0].point.x += 0.1; }],
    ['gate', (manifest) => { manifest.gate.barrier.segment.from.x += 0.1; }],
    ['role', (manifest) => { manifest.runtimePresence.pop(); }],
    ['probe', (manifest) => { manifest.probes.dynamic[0].expected = 'crosses'; }],
  ];

  for (const [label, mutate] of cases) {
    const manifest = loadJson(densePath);
    mutate(manifest);
    const result = validateDenseR1Plan(manifest, base);
    assert.equal(result.valid, false, `${label} drift must fail`);
    assert.ok(
      result.errors.some((error) => error.includes('protected v6 input drift')),
      `${label} drift must identify protected authority`
    );
  }
});

test('rejects parcel overlap, route intrusion, anchor intrusion, and unnamed ground', async () => {
  const { validateDenseR1Plan } = await loadValidator();
  const base = loadJson(basePath);

  const overlap = loadJson(densePath);
  overlap.parcels.at(-1).bounds = clone(overlap.parcels.at(-2).bounds);
  assert.ok(
    validateDenseR1Plan(overlap, base).errors.some((error) => error.includes('parcel overlap'))
  );

  const route = loadJson(densePath);
  route.parcels.at(-1).bounds = { left: 22, top: 20.8, right: 23, bottom: 21.8 };
  assert.ok(
    validateDenseR1Plan(route, base).errors.some((error) => error.includes('protected route'))
  );

  const anchor = loadJson(densePath);
  anchor.parcels.at(-1).bounds = { left: 17.6, top: 32.8, right: 18, bottom: 33.2 };
  assert.ok(
    validateDenseR1Plan(anchor, base).errors.some((error) => error.includes('anchor clearance'))
  );

  const ground = loadJson(densePath);
  ground.parcels = ground.parcels.filter(({ id }) => !id.startsWith('dense.northwest'));
  const groundResult = validateDenseR1Plan(ground, base);
  assert.ok(groundResult.summary.coverage.unnamedFraction > 0.1);
  assert.ok(groundResult.errors.some((error) => error.includes('unnamed ground')));
});

test('rejects weakened edge, source-perimeter, actor-scale, and cutout contracts', async () => {
  const { validateDenseR1Plan } = await loadValidator();
  const base = loadJson(basePath);

  const edge = loadJson(densePath);
  edge.edgeSafety.requiredProjectedDomain.maximum.x -= 100;
  assert.ok(
    validateDenseR1Plan(edge, base).errors.some((error) => error.includes('edge-safety domain'))
  );

  const canvas = loadJson(densePath);
  canvas.edgeSafety.requiredMasterPixels.width = 6400;
  assert.ok(
    validateDenseR1Plan(canvas, base).errors.some((error) => error.includes('master canvas'))
  );

  const perimeter = loadJson(densePath);
  perimeter.edgeSafety.perimeterRule.sourceBacked = false;
  assert.ok(
    validateDenseR1Plan(perimeter, base).errors.some((error) => error.includes('source-backed perimeter'))
  );

  const actor = loadJson(densePath);
  actor.cameraDerivation.firstDesktopTrial.actorBodyPx = 90;
  assert.ok(
    validateDenseR1Plan(actor, base).errors.some((error) => error.includes('actor-scale'))
  );

  const layers = loadJson(densePath);
  layers.rayTestDomain.fixedLayerCap = 16;
  assert.ok(
    validateDenseR1Plan(layers, base).errors.some((error) => error.includes('fixed layer cap'))
  );
});
