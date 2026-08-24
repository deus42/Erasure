import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  evaluateStaticProbe,
  validateDynamicAccess,
} from './validate-get205-reference-native-plan.mjs';
import { validateDenseR1Plan } from './validate-get205-dense-r1-plan.mjs';

const EPSILON = 1e-9;
const repositoryRoot = resolve(import.meta.dirname, '../..');
const defaultManifestPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6-dense-r2.json'
);
const defaultParentPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6-dense-r1.json'
);
const defaultBasePath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6.json'
);

const round = (value, digits = 9) => Number(value.toFixed(digits));
const sameJson = (first, second) => JSON.stringify(first) === JSON.stringify(second);
const inside = (point, bounds) =>
  point.x >= bounds.left - EPSILON && point.x < bounds.right - EPSILON &&
  point.y >= bounds.top - EPSILON && point.y < bounds.bottom - EPSILON;
const area = (bounds) =>
  (bounds.right - bounds.left) * (bounds.bottom - bounds.top);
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

const sameNumber = (first, second, tolerance = 0.000001) =>
  Number.isFinite(first) && Number.isFinite(second) && Math.abs(first - second) <= tolerance;
const samePoint = (first, second) =>
  sameNumber(first?.x, second?.x) && sameNumber(first?.y, second?.y);
const alignUp = (value, quantum) => Math.ceil(value / quantum) * quantum;

const measureEdgeSafety = (manifest) => {
  const edgeSafety = manifest?.edgeSafety ?? {};
  const zoom = edgeSafety.maximumZoomOutTrial;
  const largestViewport = edgeSafety.largestViewport ?? {};
  const projectedPoints = (manifest?.walkableSurfaces ?? []).flatMap(({ bounds }) =>
    [bounds.left, bounds.right].flatMap((x) =>
      [bounds.top, bounds.bottom].map((y) => ({
        x: (x - y) * 32,
        y: (x + y) * 16,
      }))
    )
  );
  const playableBounds = {
    minimum: {
      x: Math.min(...projectedPoints.map(({ x }) => x)),
      y: Math.min(...projectedPoints.map(({ y }) => y)),
    },
    maximum: {
      x: Math.max(...projectedPoints.map(({ x }) => x)),
      y: Math.max(...projectedPoints.map(({ y }) => y)),
    },
  };
  const viewportScene = {
    width: round(largestViewport.width / zoom, 6),
    height: round(largestViewport.height / zoom, 6),
  };
  const requiredDomain = {
    minimum: {
      x: round(playableBounds.minimum.x - viewportScene.width, 6),
      y: round(playableBounds.minimum.y - viewportScene.height, 6),
    },
    maximum: {
      x: round(playableBounds.maximum.x + viewportScene.width, 6),
      y: round(playableBounds.maximum.y + viewportScene.height, 6),
    },
  };
  const inverseProjection = ({ x, y }) => ({
    x: round(x / 64 + y / 32, 6),
    y: round(y / 32 - x / 64, 6),
  });
  const requiredLayoutDiamond = [
    inverseProjection({ x: requiredDomain.minimum.x, y: requiredDomain.minimum.y }),
    inverseProjection({ x: requiredDomain.maximum.x, y: requiredDomain.minimum.y }),
    inverseProjection({ x: requiredDomain.maximum.x, y: requiredDomain.maximum.y }),
    inverseProjection({ x: requiredDomain.minimum.x, y: requiredDomain.maximum.y }),
  ];
  const renderZoom = edgeSafety.requiredMasterPixels?.renderZoom;
  const requiredMasterPixels = {
    width: alignUp(
      (requiredDomain.maximum.x - requiredDomain.minimum.x) * renderZoom,
      edgeSafety.requiredMasterPixels?.tileWidth
    ),
    height: alignUp(
      (requiredDomain.maximum.y - requiredDomain.minimum.y) * renderZoom,
      edgeSafety.requiredMasterPixels?.tileHeight
    ),
  };

  return {
    playableBounds,
    viewportScene,
    requiredDomain,
    requiredLayoutDiamond,
    requiredMasterPixels,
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

export const measureDenseR2Coverage = (manifest, step = 0.05) => {
  const regions = manifest.densityContract?.districtMask ?? [];
  const left = Math.min(...regions.map((bounds) => bounds.left));
  const top = Math.min(...regions.map((bounds) => bounds.top));
  const right = Math.max(...regions.map((bounds) => bounds.right));
  const bottom = Math.max(...regions.map((bounds) => bounds.bottom));
  let total = 0;
  let parcel = 0;
  let walkable = 0;
  let namedGround = 0;
  let extraOpen = 0;
  let unnamed = 0;

  for (let x = left; x < right - EPSILON; x += step) {
    for (let y = top; y < bottom - EPSILON; y += step) {
      const point = { x: x + step / 2, y: y + step / 2 };
      if (!regions.some((bounds) => inside(point, bounds))) continue;
      total += 1;
      const hasParcel = (manifest.parcels ?? []).some(({ bounds }) => inside(point, bounds));
      const hasWalkable = (manifest.walkableSurfaces ?? []).some(({ bounds }) =>
        inside(point, bounds)
      );
      const hasNamedGround = (manifest.namedGroundSurfaces ?? []).some(({ bounds }) =>
        inside(point, bounds)
      );
      if (hasParcel) parcel += 1;
      if (hasWalkable) walkable += 1;
      if (hasNamedGround) namedGround += 1;
      if (hasNamedGround && !hasWalkable) extraOpen += 1;
      if (!hasParcel && !hasNamedGround) unnamed += 1;
    }
  }

  const toArea = (cells) => round(cells * step * step, 3);
  return {
    totalArea: toArea(total),
    parcelArea: toArea(parcel),
    walkableArea: toArea(walkable),
    namedGroundArea: toArea(namedGround),
    extraOpenArea: toArea(extraOpen),
    unnamedArea: toArea(unnamed),
    parcelFraction: round(parcel / total),
    extraOpenFraction: round(extraOpen / total),
    unnamedFraction: round(unnamed / total),
  };
};

export const validateDenseR2Plan = (manifest, parent, base = null) => {
  const errors = [];
  if (
    manifest?.schemaVersion !== 8 ||
    manifest?.id !== 'get205-reference-native-v6-dense-r2' ||
    manifest?.stage !== 'density-greybox' ||
    manifest?.decision !== 'GDR-ART-020'
  ) {
    errors.push('dense-r2 identity or authority is invalid');
  }
  if (
    manifest?.parentPlan?.id !== parent?.id ||
    manifest?.parentPlan?.relationship !== 'corrective-parcel-edge-derivative-not-a-layout-rebuild'
  ) {
    errors.push('dense-r2 is not pinned as a corrective derivative of dense-r1');
  }
  if (!sameJson(protectedView(manifest), protectedView(parent))) {
    errors.push('protected v6 routes, anchors, gate, fixtures, roles, probes, or wedges drifted');
  }
  if (base) {
    const parentValidation = validateDenseR1Plan(parent, base);
    if (!parentValidation.valid) {
      errors.push(`parent dense-r1 no longer validates: ${parentValidation.errors.join('; ')}`);
    }
  }
  if (
    manifest?.gates?.sourceArtAllowed !== false ||
    manifest?.gates?.runtimeMutationAllowed !== false ||
    manifest?.gates?.stateBakeAllowed !== false ||
    manifest?.gates?.publicationAllowed !== false
  ) {
    errors.push('a downstream gate opened before dense-r2 greybox acceptance');
  }

  const parcels = manifest?.parcels ?? [];
  if (parcels.length !== 57 || new Set(parcels.map(({ id }) => id)).size !== parcels.length) {
    errors.push('dense-r2 must contain 57 independent parcel identities');
  }
  for (const parcel of parcels) {
    if (parcel.depthOwner !== parcel.id || parcel.mergedWallOwner !== false) {
      errors.push(`parcel ${parcel.id} lost independent depth ownership`);
    }
    if (!Number.isInteger(parcel.floors) || parcel.floors < 1 || parcel.floors > 10) {
      errors.push(`parcel ${parcel.id} has an invalid floor count`);
    }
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

  const groundContract = manifest?.actualOpenGroundContract ?? {};
  const coverage = measureDenseR2Coverage(
    manifest,
    manifest?.densityContract?.gridAuditStep ?? 0.05
  );
  if (coverage.unnamedFraction !== 0) {
    errors.push(`dense-r2 leaves ${coverage.unnamedArea}u² without a real owner`);
  }
  if (coverage.parcelFraction < groundContract.minimumParcelFraction - EPSILON) {
    errors.push(`actual parcel fraction ${coverage.parcelFraction} is below the density floor`);
  }
  if (coverage.extraOpenFraction > groundContract.maximumExtraOpenFraction + EPSILON) {
    errors.push(`extra open-ground fraction ${coverage.extraOpenFraction} exceeds the cap`);
  }
  const expected = manifest?.densityContract?.expectedPreflight;
  if (!sameJson(expected, { parcelCount: parcels.length, ...coverage })) {
    errors.push('recorded dense-r2 coverage does not match measured ownership');
  }

  for (const probe of manifest.probes?.static ?? []) {
    const actual = evaluateStaticProbe(manifest, probe.point);
    if (!sameJson(actual, probe.expected)) {
      errors.push(`static probe ${probe.number} changed outcome`);
    }
  }
  errors.push(...validateDynamicAccess(manifest).errors);

  const requiredParcels = [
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
  ];
  const parcelIds = new Set(parcels.map(({ id }) => id));
  for (const id of requiredParcels) {
    if (!parcelIds.has(id)) errors.push(`missing corrective source parcel: ${id}`);
  }
  for (const id of groundContract.prohibitedSightlineParcelIds ?? []) {
    if (parcelIds.has(id)) errors.push(`prohibited mission-sightline parcel returned: ${id}`);
  }
  if (
    manifest?.cameraDerivation?.firstDesktopTrial?.zoom !== 2.6 ||
    manifest?.cameraDerivation?.firstDesktopTrial?.actorBodyPx < 140 ||
    manifest?.cameraDerivation?.firstDesktopTrial?.actorBodyPx > 160
  ) {
    errors.push('normal-play camera moved outside the approved human-scale band');
  }

  const edgeSafety = manifest?.edgeSafety ?? {};
  const supportedViewports = edgeSafety.supportedViewports ?? [];
  const largestViewport = edgeSafety.largestViewport ?? {};
  const requiredMasterPixels = edgeSafety.requiredMasterPixels ?? {};
  const measuredEdgeSafety = measureEdgeSafety(manifest);
  if (
    supportedViewports.length !== 4 ||
    !supportedViewports.some(({ width, height }) => width === 1920 && height === 1080) ||
    largestViewport.width !== 1920 ||
    largestViewport.height !== 1080 ||
    !(edgeSafety.maximumZoomOutTrial > 0)
  ) {
    errors.push('edge-safety viewport domain is incomplete');
  }
  if (
    !samePoint(
      edgeSafety.protectedPlayableProjectedBounds?.minimum,
      measuredEdgeSafety.playableBounds.minimum
    ) ||
    !samePoint(
      edgeSafety.protectedPlayableProjectedBounds?.maximum,
      measuredEdgeSafety.playableBounds.maximum
    ) ||
    !sameNumber(edgeSafety.largestViewportScene?.width, measuredEdgeSafety.viewportScene.width) ||
    !sameNumber(edgeSafety.largestViewportScene?.height, measuredEdgeSafety.viewportScene.height) ||
    !samePoint(edgeSafety.requiredProjectedDomain?.minimum, measuredEdgeSafety.requiredDomain.minimum) ||
    !samePoint(edgeSafety.requiredProjectedDomain?.maximum, measuredEdgeSafety.requiredDomain.maximum) ||
    edgeSafety.requiredLayoutDiamond?.length !== 4 ||
    !edgeSafety.requiredLayoutDiamond.every((point, index) =>
      samePoint(point, measuredEdgeSafety.requiredLayoutDiamond[index])
    )
  ) {
    errors.push('edge-safety one-viewport perimeter derivation is stale');
  }
  if (
    requiredMasterPixels.renderZoom !== 2 ||
    requiredMasterPixels.tileWidth !== 64 ||
    requiredMasterPixels.tileHeight !== 32 ||
    requiredMasterPixels.width !== measuredEdgeSafety.requiredMasterPixels.width ||
    requiredMasterPixels.height !== measuredEdgeSafety.requiredMasterPixels.height
  ) {
    errors.push('edge-safety master canvas is smaller than the derived camera domain');
  }
  if (
    edgeSafety.marginRule !== 'one-full-maximum-zoom-viewport' ||
    edgeSafety.perimeterRule?.sourceBacked !== true ||
    edgeSafety.perimeterRule?.walkable !== false ||
    edgeSafety.perimeterRule?.coverage !== 'continuous-across-required-projected-domain' ||
    edgeSafety.perimeterRule?.minimumFloors !== 3 ||
    edgeSafety.perimeterRule?.oneFloorFillerAllowed !== false
  ) {
    errors.push('edge-safety perimeter source contract is incomplete');
  }

  return {
    valid: errors.length === 0,
    errors,
    summary: {
      id: manifest?.id ?? null,
      parcels: parcels.length,
      anchors: manifest?.anchors?.length ?? 0,
      fixtures: manifest?.fixtures?.length ?? 0,
      runtimePresence: manifest?.runtimePresence?.length ?? 0,
      parcelFraction: coverage.parcelFraction,
      extraOpenFraction: coverage.extraOpenFraction,
      unnamedFraction: coverage.unnamedFraction,
      coverage,
      edgeSafety: {
        maximumZoomOut: edgeSafety.maximumZoomOutTrial ?? null,
        requiredMasterPixels: measuredEdgeSafety.requiredMasterPixels,
      },
      sourceArtAllowed: manifest?.gates?.sourceArtAllowed ?? null,
    },
  };
};

export const validateDenseR2PlanFiles = ({
  manifestPath = defaultManifestPath,
  parentPath = defaultParentPath,
  basePath = defaultBasePath,
  reportPath = null,
} = {}) => {
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const parent = JSON.parse(readFileSync(parentPath, 'utf8'));
  const base = JSON.parse(readFileSync(basePath, 'utf8'));
  const result = validateDenseR2Plan(manifest, parent, base);
  if (reportPath) writeFileSync(reportPath, `${JSON.stringify(result, null, 2)}\n`);
  return result;
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const result = validateDenseR2PlanFiles({
    manifestPath: process.argv[2] ? resolve(process.cwd(), process.argv[2]) : defaultManifestPath,
    reportPath: process.argv[3] ? resolve(process.cwd(), process.argv[3]) : null,
  });
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  if (!result.valid) process.exitCode = 1;
}
