import assert from 'node:assert/strict';
import test from 'node:test';
import {
  assertPlacementParity,
  placementSignature,
  toDerivedForegroundEntry,
} from './get205-state-foregrounds.mjs';

const canonical = [
  {
    clusterId: 'cluster.safehouse.home',
    path: 'source.png',
    sha256: 'a'.repeat(64),
    bytes: 123,
    crop: { left: 317, top: 837, width: 1107, height: 1191 },
    depthAnchor: { x: 7, y: 41 },
    targetLayout: { x: 29, y: 22 },
    renderZoom: 2,
    colorSource: 'registered-stable-runtime-plate',
    fullPlate: { width: 6400, height: 3600 },
  },
];

test('keeps registration metadata independent from state-specific files', () => {
  const derived = canonical.map((entry) =>
    toDerivedForegroundEntry(entry, {
      path: 'target.png',
      sha256: 'b'.repeat(64),
      bytes: 456,
      alphaSha256: 'c'.repeat(64),
    })
  );

  assert.equal(placementSignature(derived), placementSignature(canonical));
  assert.doesNotThrow(() => assertPlacementParity(canonical, derived));
  assert.deepEqual(derived[0], {
    ...canonical[0],
    path: 'target.png',
    sha256: 'b'.repeat(64),
    bytes: 456,
    alphaSha256: 'c'.repeat(64),
  });
});

test('rejects crop or depth drift between lighting states', () => {
  assert.throws(
    () => assertPlacementParity(canonical, [
      {
        ...canonical[0],
        crop: { ...canonical[0].crop, left: canonical[0].crop.left + 1 },
      },
    ]),
    /registration drift/
  );
  assert.throws(
    () => assertPlacementParity(canonical, [
      {
        ...canonical[0],
        depthAnchor: { ...canonical[0].depthAnchor, y: 42 },
      },
    ]),
    /registration drift/
  );
});
