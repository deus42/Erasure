import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  evaluateStaticProbe,
  validateDynamicAccess,
} from './validate-get205-reference-native-plan.mjs';

const EPSILON = 1e-9;
const repositoryRoot = resolve(import.meta.dirname, '../..');
const defaultBasePath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6.json'
);
const defaultManifestPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6-dense-r1.json'
);

const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const round = (value, digits = 6) => Number(value.toFixed(digits));
const sameJson = (first, second) => JSON.stringify(first) === JSON.stringify(second);
const inside = (point, bounds) =>
  point.x >= bounds.left - EPSILON &&
  point.x < bounds.right - EPSILON &&
  point.y >= bounds.top - EPSILON &&
  point.y < bounds.bottom - EPSILON;

const overlapArea = (first, second) =>
  Math.max(0, Math.min(first.right, second.right) - Math.max(first.left, second.left)) *
  Math.max(0, Math.min(first.bottom, second.bottom) - Math.max(first.top, second.top));

const distanceToBounds = (point, bounds) => {
  const dx = Math.max(bounds.left - point.x, 0, point.x - bounds.right);
  const dy = Math.max(bounds.top - point.y, 0, point.y - bounds.bottom);
  return Math.hypot(dx, dy);
};

const fixtureBounds = (fixture) => {
  if (fixture.bounds) return fixture.bounds;
  if (!fixture.centre || !fixture.dimensions) return null;
  return {
    left: fixture.centre.x - fixture.dimensions.width / 2,
    top: fixture.centre.y - fixture.dimensions.depth / 2,
    right: fixture.centre.x + fixture.dimensions.width / 2,
    bottom: fixture.centre.y + fixture.dimensions.depth / 2,
  };
};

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
  visibilityWedges: manifest.projectionPreflight?.visibilityWedges,
});

export const measureDenseR1Coverage = (manifest, step = 0.05) => {
  const regions = manifest.densityContract?.districtMask ?? [];
  let total = 0;
  let parcel = 0;
  let namedGround = 0;
  let unnamed = 0;

  const left = Math.min(...regions.map((bounds) => bounds.left));
  const top = Math.min(...regions.map((bounds) => bounds.top));
  const right = Math.max(...regions.map((bounds) => bounds.right));
  const bottom = Math.max(...regions.map((bounds) => bounds.bottom));

  for (let x = left; x < right - EPSILON; x += step) {
    for (let y = top; y < bottom - EPSILON; y += step) {
      const point = { x: x + step / 2, y: y + step / 2 };
      if (!regions.some((bounds) => inside(point, bounds))) continue;
      total += 1;
      const parcelOwner = (manifest.parcels ?? []).some(({ bounds }) => inside(point, bounds));
      const groundOwner = (manifest.namedGroundSurfaces ?? []).some(({ bounds }) =>
        inside(point, bounds)
      );
      if (parcelOwner) parcel += 1;
      if (groundOwner) namedGround += 1;
      if (!parcelOwner && !groundOwner) unnamed += 1;
    }
  }

  const area = (cells) => round(cells * step * step, 3);
  return {
    totalArea: area(total),
    parcelArea: area(parcel),
    namedGroundArea: area(namedGround),
    unnamedArea: area(unnamed),
    unnamedFraction: total === 0 ? 1 : round(unnamed / total, 9),
  };
};

const projectBounds = (surfaces) => {
  const points = [];
  for (const { bounds } of surfaces) {
    for (const x of [bounds.left, bounds.right]) {
      for (const y of [bounds.top, bounds.bottom]) {
        points.push({ x: (x - y) * 32, y: (x + y) * 16 });
      }
    }
  }
  return {
    minimum: {
      x: Math.min(...points.map(({ x }) => x)),
      y: Math.min(...points.map(({ y }) => y)),
    },
    maximum: {
      x: Math.max(...points.map(({ x }) => x)),
      y: Math.max(...points.map(({ y }) => y)),
    },
  };
};

const validateEdgeSafety = (manifest, errors) => {
  const edge = manifest.edgeSafety;
  const playable = projectBounds(manifest.walkableSurfaces ?? []);
  const largest = edge?.largestViewport;
  const zoom = edge?.maximumZoomOutTrial;
  const viewportWidth = largest?.width / zoom;
  const viewportHeight = largest?.height / zoom;
  const expectedDomain = {
    minimum: {
      x: round(playable.minimum.x - viewportWidth),
      y: round(playable.minimum.y - viewportHeight),
    },
    maximum: {
      x: round(playable.maximum.x + viewportWidth),
      y: round(playable.maximum.y + viewportHeight),
    },
  };
  if (!sameJson(edge?.requiredProjectedDomain, expectedDomain)) {
    errors.push('edge-safety domain does not preserve one full maximum-zoom viewport');
  }
  if (!sameJson(manifest.perimeterCity?.requiredProjectedDomain, expectedDomain)) {
    errors.push('edge-safety domain is not owned by the perimeter manifest');
  }

  const projectedWidth = expectedDomain.maximum.x - expectedDomain.minimum.x;
  const projectedHeight = expectedDomain.maximum.y - expectedDomain.minimum.y;
  const renderZoom = edge?.requiredMasterPixels?.renderZoom;
  const expectedCanvas = {
    width: Math.ceil((projectedWidth * renderZoom) / 64) * 64,
    height: Math.ceil((projectedHeight * renderZoom) / 32) * 32,
    renderZoom,
    tileWidth: 64,
    tileHeight: 32,
  };
  if (!sameJson(edge?.requiredMasterPixels, expectedCanvas)) {
    errors.push('master canvas is smaller than the derived edge-safe domain');
  }
  if (
    edge?.marginRule !== 'one-full-maximum-zoom-viewport' ||
    edge?.cameraAndCanvasFrozen !== false
  ) {
    errors.push('edge-safety camera/canvas freeze state is invalid before greybox approval');
  }
  if (
    edge?.perimeterRule?.sourceBacked !== true ||
    edge?.perimeterRule?.walkable !== false ||
    edge?.perimeterRule?.oneFloorFillerAllowed !== false ||
    edge?.perimeterRule?.minimumFloors < 3
  ) {
    errors.push('source-backed perimeter contract was weakened');
  }
};

export const validateDenseR1Plan = (manifest, base) => {
  const errors = [];
  const expectedProtected = protectedView(base);
  const actualProtected = protectedView(manifest);
  const expectedProtectedSha = sha256(JSON.stringify(expectedProtected));

  if (
    manifest?.schemaVersion !== 7 ||
    manifest?.id !== 'get205-reference-native-v6-dense-r1' ||
    manifest?.decision !== 'GDR-ART-020' ||
    manifest?.stage !== 'density-greybox'
  ) {
    errors.push('dense-r1 identity/stage authority is invalid');
  }
  if (
    !sameJson(actualProtected, expectedProtected) ||
    manifest?.protectedInput?.baseId !== base.id ||
    manifest?.protectedInput?.sha256 !== expectedProtectedSha
  ) {
    errors.push('protected v6 input drift: routes, anchors, gate, roles, fixtures, or probes changed');
  }
  if (
    manifest?.gates?.sourceArtAllowed !== false ||
    manifest?.gates?.stateBakeAllowed !== false ||
    manifest?.gates?.publicationAllowed !== false
  ) {
    errors.push('greybox gate illegally enables downstream production');
  }

  const parcels = manifest?.parcels ?? [];
  if (parcels.length !== 46 || new Set(parcels.map(({ id }) => id)).size !== parcels.length) {
    errors.push('parcel count/identity drift: expected 46 independent parcels');
  }
  const dispositions = parcels.reduce((counts, parcel) => {
    counts[parcel.disposition] = (counts[parcel.disposition] ?? 0) + 1;
    return counts;
  }, {});
  if (
    dispositions.retained !== 18 || dispositions.relocated !== 5 ||
    dispositions.expanded !== 3 || dispositions.contracted !== 1 ||
    dispositions.added !== 19
  ) {
    errors.push(
      'parcel disposition drift: expected 18 retained, 5 relocated, 3 expanded, 1 contracted, and 19 added'
    );
  }
  for (const parcel of parcels) {
    if (parcel.depthOwner !== parcel.id || parcel.mergedWallOwner !== false) {
      errors.push(`parcel ${parcel.id} lost independent depth ownership`);
    }
    if (!Number.isInteger(parcel.floors) || parcel.floors < 1 || parcel.floors > 10) {
      errors.push(`parcel ${parcel.id} has invalid height`);
    }
    if (parcel.disposition === 'added' && parcel.floors < 3) {
      errors.push(`parcel ${parcel.id} is prohibited low filler`);
    }
  }
  const towers = parcels.filter(({ floors }) => floors > 7);
  if (towers.length !== 1 || towers[0]?.id !== 'hidzu.landmark') {
    errors.push('HIDZU must remain the only mass above seven floors');
  }

  for (let first = 0; first < parcels.length; first += 1) {
    for (let second = first + 1; second < parcels.length; second += 1) {
      if (overlapArea(parcels[first].bounds, parcels[second].bounds) > EPSILON) {
        errors.push(`parcel overlap: ${parcels[first].id} intersects ${parcels[second].id}`);
      }
    }
  }
  for (const parcel of parcels) {
    for (const surface of manifest.walkableSurfaces ?? []) {
      if (overlapArea(parcel.bounds, surface.bounds) > EPSILON) {
        errors.push(`protected route intersection: ${parcel.id} intersects ${surface.id}`);
      }
    }
    for (const anchor of manifest.anchors ?? []) {
      if (distanceToBounds(anchor.point, parcel.bounds) < anchor.clearanceRadius - EPSILON) {
        errors.push(`anchor clearance violation: ${parcel.id} intersects ${anchor.id}`);
      }
    }
    for (const fixture of manifest.fixtures ?? []) {
      const bounds = fixtureBounds(fixture);
      if (bounds && overlapArea(parcel.bounds, bounds) > EPSILON) {
        errors.push(`fixture clearance violation: ${parcel.id} intersects ${fixture.id}`);
      }
    }
  }

  const coverage = measureDenseR1Coverage(
    manifest,
    manifest?.densityContract?.gridAuditStep ?? 0.05
  );
  if (
    coverage.unnamedFraction > (manifest?.densityContract?.maximumUnnamedFraction ?? 0.1) ||
    coverage.unnamedArea > EPSILON
  ) {
    errors.push(
      `unnamed ground exceeds dense-r1 gate: ${coverage.unnamedFraction} (${coverage.unnamedArea}u²)`
    );
  }
  const expectedCoverage = manifest?.densityContract?.expectedPreflight;
  if (
    expectedCoverage?.parcelCount !== parcels.length ||
    !sameJson(coverage, {
      totalArea: 909,
      parcelArea: expectedCoverage?.parcelArea,
      namedGroundArea: expectedCoverage?.namedGroundArea,
      unnamedArea: expectedCoverage?.unnamedArea,
      unnamedFraction: expectedCoverage?.unnamedFraction,
    })
  ) {
    errors.push('coverage preflight report drifted from measured geometry');
  }

  for (const probe of manifest.probes?.static ?? []) {
    const actual = evaluateStaticProbe(manifest, probe.point);
    if (!sameJson(actual, probe.expected)) {
      errors.push(`static probe ${probe.number} changed outcome`);
    }
  }
  const dynamic = validateDynamicAccess(manifest);
  errors.push(...dynamic.errors);

  const actor = manifest.cameraDerivation;
  const expectedActorPx = round(
    actor?.actorSourcePx * actor?.actorWorldScale * actor?.firstDesktopTrial?.zoom,
    3
  );
  if (
    actor?.firstDesktopTrial?.actorBodyPx !== expectedActorPx ||
    expectedActorPx < actor?.actorBodyTargetPx?.minimum ||
    expectedActorPx > actor?.actorBodyTargetPx?.maximum ||
    actor?.accepted !== null
  ) {
    errors.push('actor-scale trial is outside the 140–160 px gate or prematurely frozen');
  }
  validateEdgeSafety(manifest, errors);

  if (manifest?.rayTestDomain?.fixedLayerCap !== null) {
    errors.push('fixed layer cap is prohibited; foregrounds must be ray-tested');
  }

  return {
    valid: errors.length === 0,
    errors,
    summary: {
      id: manifest?.id ?? null,
      parcels: parcels.length,
      protectedAnchors: manifest?.anchors?.length ?? 0,
      protectedFixtures: manifest?.fixtures?.length ?? 0,
      runtimePresence: manifest?.runtimePresence?.length ?? 0,
      staticProbes: manifest?.probes?.static?.length ?? 0,
      dynamicProbes: manifest?.probes?.dynamic?.length ?? 0,
      coverage,
      requiredMasterPixels: manifest?.edgeSafety?.requiredMasterPixels ?? null,
      sourceArtAllowed: manifest?.gates?.sourceArtAllowed ?? null,
    },
  };
};

export const validateDenseR1PlanFiles = ({
  manifestPath = defaultManifestPath,
  basePath = defaultBasePath,
  reportPath = null,
} = {}) => {
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const base = JSON.parse(readFileSync(basePath, 'utf8'));
  const result = validateDenseR1Plan(manifest, base);
  if (reportPath) writeFileSync(reportPath, `${JSON.stringify(result, null, 2)}\n`);
  return result;
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const result = validateDenseR1PlanFiles({
    manifestPath: process.argv[2] ? resolve(process.cwd(), process.argv[2]) : defaultManifestPath,
    reportPath: process.argv[3] ? resolve(process.cwd(), process.argv[3]) : null,
  });
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  if (!result.valid) process.exitCode = 1;
}
