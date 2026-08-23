import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

const repositoryRoot = resolve(import.meta.dirname, '../..');
const basePath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6.json'
);
const densePath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6-dense-r1.json'
);

const loadJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
const loadDense = () => {
  assert.equal(existsSync(densePath), true, 'dense-r1 manifest must be generated');
  return loadJson(densePath);
};
const sha256 = (value) =>
  createHash('sha256').update(JSON.stringify(value)).digest('hex');

const protectedView = (manifest) => ({
  coordinateSystem: manifest.coordinateSystem,
  walkableSurfaces: manifest.walkableSurfaces,
  junction: manifest.junction,
  gate: manifest.gate,
  fixtures: manifest.fixtures,
  runtimePresence: manifest.runtimePresence,
  populationPolicy: manifest.populationPolicy,
  anchors: manifest.anchors,
  traversalLoops: manifest.traversalLoops,
  probeOwnershipZones: manifest.probeOwnershipZones,
  probes: manifest.probes,
  visibilityWedges: manifest.projectionPreflight.visibilityWedges,
});

const inside = (point, bounds) =>
  point.x >= bounds.left &&
  point.x < bounds.right &&
  point.y >= bounds.top &&
  point.y < bounds.bottom;

const distanceToBounds = (point, bounds) => {
  const dx = Math.max(bounds.left - point.x, 0, point.x - bounds.right);
  const dy = Math.max(bounds.top - point.y, 0, point.y - bounds.bottom);
  return Math.hypot(dx, dy);
};

const overlapArea = (a, b) =>
  Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) *
  Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));

const districtCoverage = (manifest, step = 0.05) => {
  const regions = [
    manifest.coordinateSystem.coreBounds,
    manifest.coordinateSystem.safehouseExtension,
  ];
  let total = 0;
  let parcel = 0;
  let namedGround = 0;
  let unnamed = 0;

  for (let x = -3; x < 33; x += step) {
    for (let y = 5.5; y < 38; y += step) {
      const point = { x: x + step / 2, y: y + step / 2 };
      if (!regions.some((bounds) => inside(point, bounds))) continue;
      total += 1;
      const parcelOwner = manifest.parcels.some(({ bounds }) => inside(point, bounds));
      const groundOwner = manifest.namedGroundSurfaces.some(({ bounds }) =>
        inside(point, bounds)
      );
      if (parcelOwner) parcel += 1;
      if (groundOwner) namedGround += 1;
      if (!parcelOwner && !groundOwner) unnamed += 1;
    }
  }

  const area = (cells) => Number((cells * step * step).toFixed(3));
  return {
    totalArea: area(total),
    parcelArea: area(parcel),
    namedGroundArea: area(namedGround),
    unnamedArea: area(unnamed),
    unnamedFraction: unnamed / total,
  };
};

test('versions dense-r1 as a greybox-only derivative of the accepted v6 seed', () => {
  const manifest = loadDense();
  assert.equal(manifest.schemaVersion, 7);
  assert.equal(manifest.id, 'get205-reference-native-v6-dense-r1');
  assert.equal(manifest.runtimeIdentity.planned, 'get205-reference-native-production-v4');
  assert.equal(manifest.decision, 'GDR-ART-020');
  assert.equal(manifest.stage, 'density-greybox');
  assert.equal(manifest.gates.sourceArtAllowed, false);
  assert.equal(manifest.gates.stateBakeAllowed, false);
  assert.equal(manifest.gates.publicationAllowed, false);
});

test('keeps every protected v6 mission input byte-equivalent', () => {
  const base = loadJson(basePath);
  const manifest = loadDense();
  const expected = protectedView(base);
  const actual = protectedView(manifest);

  assert.deepEqual(actual, expected);
  assert.equal(manifest.protectedInput.baseId, base.id);
  assert.equal(manifest.protectedInput.sha256, sha256(expected));
  assert.equal(manifest.anchors.length, 29);
  assert.equal(manifest.fixtures.length, 5);
  assert.equal(manifest.runtimePresence.length, 7);
  assert.equal(manifest.probes.static.length, 22);
  assert.equal(manifest.probes.dynamic.length, 4);
});

test('fills the playable district with 46 independent parcels and named ground', () => {
  const manifest = loadDense();
  const retained = manifest.parcels.filter(({ disposition }) => disposition === 'retained');
  const relocated = manifest.parcels.filter(({ disposition }) => disposition === 'relocated');
  const expanded = manifest.parcels.filter(({ disposition }) => disposition === 'expanded');
  const contracted = manifest.parcels.filter(({ disposition }) => disposition === 'contracted');
  const added = manifest.parcels.filter(({ disposition }) => disposition === 'added');

  assert.equal(manifest.parcels.length, 46);
  assert.equal(retained.length, 18);
  assert.deepEqual(relocated.map(({ id }) => id), [
    'life.south-service',
    'life.south-transit-east',
    'life.south-corner',
    'service.mid',
    'service.workshop',
  ]);
  assert.deepEqual(expanded.map(({ id }) => id), [
    'service.north',
    'safehouse.home',
    'safehouse.corner',
  ]);
  assert.deepEqual(contracted.map(({ id }) => id), ['service.terminal']);
  assert.equal(added.length, 19);
  assert.equal(new Set(manifest.parcels.map(({ id }) => id)).size, 46);
  assert.equal(
    manifest.parcels.every(({ id, depthOwner, mergedWallOwner }) =>
      depthOwner === id && mergedWallOwner === false
    ),
    true
  );
  const namedGroundIds = new Set(manifest.namedGroundSurfaces.map(({ id }) => id));
  for (const id of [
    'space.hidzu-west-frontage',
    'space.hidzu-landmark-threshold',
    'space.guard-booth-foundation',
    'space.life-camera-court',
    'space.transit-camera-apron',
    'space.junction-camera-apron',
    'space.service-visibility-strip',
    'space.service-yard',
    'space.sneak-visibility-court',
    'space.sneak-west-apron',
    'space.east-approach-buffer',
  ]) {
    assert.equal(namedGroundIds.has(id), true, `${id} must remain explicitly named`);
  }

  const coverage = districtCoverage(manifest);
  assert.deepEqual(coverage, {
    totalArea: 909,
    parcelArea: 577.63,
    namedGroundArea: 331.37,
    unnamedArea: 0,
    unnamedFraction: 0,
  });
  assert.ok(coverage.unnamedFraction <= 0.1);
});

test('keeps every dense parcel outside routes and 0.32-unit anchor clearances', () => {
  const manifest = loadDense();
  for (let first = 0; first < manifest.parcels.length; first += 1) {
    for (let second = first + 1; second < manifest.parcels.length; second += 1) {
      assert.equal(
        overlapArea(manifest.parcels[first].bounds, manifest.parcels[second].bounds),
        0,
        `${manifest.parcels[first].id} overlaps ${manifest.parcels[second].id}`
      );
    }
  }
  for (const parcel of manifest.parcels) {
    for (const surface of manifest.walkableSurfaces) {
      assert.equal(
        overlapArea(parcel.bounds, surface.bounds),
        0,
        `${parcel.id} intersects protected ${surface.id}`
      );
    }
    for (const anchor of manifest.anchors) {
      assert.ok(
        distanceToBounds(anchor.point, parcel.bounds) >= anchor.clearanceRadius,
        `${parcel.id} violates ${anchor.id} clearance`
      );
    }
  }
});

test('derives actor-scale trials and one-full-viewport edge-safe canvas', () => {
  const manifest = loadDense();
  assert.deepEqual(manifest.cameraDerivation.actorBodyTargetPx, {
    minimum: 140,
    nominal: 150,
    maximum: 160,
  });
  assert.equal(manifest.cameraDerivation.firstDesktopTrial.zoom, 2.6);
  assert.equal(manifest.cameraDerivation.firstDesktopTrial.actorBodyPx, 154.752);
  assert.equal(manifest.cameraDerivation.mobileTrial.zoom, 2.36);
  assert.equal(manifest.cameraDerivation.accepted, null);
  assert.equal(manifest.edgeSafety.maximumZoomOutTrial, 1.4);
  assert.equal(manifest.edgeSafety.marginRule, 'one-full-maximum-zoom-viewport');
  assert.deepEqual(manifest.edgeSafety.requiredMasterPixels, {
    width: 8384,
    height: 4224,
    renderZoom: 2,
    tileWidth: 64,
    tileHeight: 32,
  });
  assert.equal(manifest.edgeSafety.cameraAndCanvasFrozen, false);
  assert.equal(manifest.edgeSafety.perimeterRule.sourceBacked, true);
  assert.equal(manifest.edgeSafety.perimeterRule.walkable, false);
  assert.equal(manifest.rayTestDomain.fixedLayerCap, null);
});
