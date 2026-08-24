import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repositoryRoot = resolve(import.meta.dirname, '../..');
const defaultParentPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6-dense-r1.json'
);
const defaultOutputPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6-dense-r2.json'
);

const clone = (value) => structuredClone(value);
const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const round = (value, digits = 6) => Number(value.toFixed(digits));
const inside = (point, bounds) =>
  point.x >= bounds.left && point.x < bounds.right &&
  point.y >= bounds.top && point.y < bounds.bottom;

const replacementBounds = new Map([
  ['service.north', { left: 30, top: 14.5, right: 34, bottom: 18 }],
]);

const replacementFloors = new Map([
  ['life.south-west', 7],
  ['life.south-market', 6],
  ['life.south-service', 7],
  ['safehouse.home', 7],
  ['safehouse.corner', 6],
  ['dense.safehouse.north-east', 6],
  ['dense.safehouse.mid-west', 7],
  ['logistics.depth-north', 7],
  ['logistics.depth-south', 6],
  ['service.mid', 7],
  ['service.workshop', 6],
  ['dense.east.junction', 6],
]);

const addedParcels = [
  {
    id: 'dense.r2.frame.southwest-01',
    bounds: { left: 4, top: 38, right: 10, bottom: 44 },
    floors: 7,
    role: 'outside-bounds-lower-left-frame',
  },
  {
    id: 'dense.r2.frame.southwest-02',
    bounds: { left: 10, top: 38, right: 16, bottom: 44 },
    floors: 6,
    role: 'outside-bounds-lower-left-frame',
  },
  {
    id: 'dense.r2.frame.south-03',
    bounds: { left: 16, top: 38, right: 22, bottom: 44 },
    floors: 7,
    role: 'outside-bounds-lower-frame',
  },
  {
    id: 'dense.r2.frame.east-north-01',
    bounds: { left: 33, top: 5.5, right: 39, bottom: 14.5 },
    floors: 7,
    role: 'outside-bounds-upper-right-frame',
  },
  {
    id: 'dense.r2.frame.east-north-02',
    bounds: { left: 39, top: 5.5, right: 45, bottom: 14 },
    floors: 6,
    role: 'outside-bounds-upper-right-frame',
  },
  {
    id: 'dense.r2.frame.east-mid-03',
    bounds: { left: 34, top: 14.5, right: 40, bottom: 17 },
    floors: 7,
    role: 'outside-bounds-upper-right-mid-frame',
  },
  {
    id: 'dense.r2.frame.east-south-01',
    bounds: { left: 43, top: 20, right: 49, bottom: 27 },
    floors: 7,
    role: 'outside-bounds-lower-right-frame',
  },
  {
    id: 'dense.r2.frame.east-south-02',
    bounds: { left: 49, top: 27, right: 55, bottom: 34 },
    floors: 6,
    role: 'outside-bounds-lower-right-depth',
  },
  {
    id: 'dense.r2.frame.north-hidzu-04',
    bounds: { left: 18.5, top: -1, right: 24.5, bottom: 5.5 },
    floors: 7,
    role: 'outside-bounds-upper-right-hidzu-depth',
  },
  {
    id: 'dense.r2.frame.south-04',
    bounds: { left: 22, top: 38, right: 29, bottom: 44 },
    floors: 7,
    role: 'outside-bounds-lower-left-frame',
  },
  {
    id: 'dense.r2.frame.south-05',
    bounds: { left: 29, top: 38, right: 36, bottom: 44 },
    floors: 6,
    role: 'outside-bounds-lower-left-frame',
  },
];

const acceptedLiveCamera = {
  role: 'live-player-follow',
  basis: 'accepted-v6-recovery-r8-camera',
  targetLayout: {
    x: 19.491851806641,
    y: 18.812255859375,
    z: 1.62196858724,
  },
  desktopZoom: 2.6,
  mobileZoom: 2.36,
  mobileFollowOffsetScenePixels: 28,
};

const measureCoverage = (manifest, step = 0.05) => {
  const regions = manifest.densityContract.districtMask;
  const left = Math.min(...regions.map(({ left: value }) => value));
  const top = Math.min(...regions.map(({ top: value }) => value));
  const right = Math.max(...regions.map(({ right: value }) => value));
  const bottom = Math.max(...regions.map(({ bottom: value }) => value));
  let total = 0;
  let parcel = 0;
  let walkable = 0;
  let namedGround = 0;
  let unnamed = 0;
  let extraOpen = 0;

  for (let x = left; x < right; x += step) {
    for (let y = top; y < bottom; y += step) {
      const point = { x: x + step / 2, y: y + step / 2 };
      if (!regions.some((bounds) => inside(point, bounds))) continue;
      total += 1;
      const hasParcel = manifest.parcels.some(({ bounds }) => inside(point, bounds));
      const hasWalkable = manifest.walkableSurfaces.some(({ bounds }) => inside(point, bounds));
      const hasNamedGround = manifest.namedGroundSurfaces.some(({ bounds }) =>
        inside(point, bounds)
      );
      if (hasParcel) parcel += 1;
      if (hasWalkable) walkable += 1;
      if (hasNamedGround) namedGround += 1;
      if (!hasParcel && !hasNamedGround) unnamed += 1;
      if (hasNamedGround && !hasWalkable) extraOpen += 1;
    }
  }

  const area = (cells) => round(cells * step * step, 3);
  return {
    totalArea: area(total),
    parcelArea: area(parcel),
    walkableArea: area(walkable),
    namedGroundArea: area(namedGround),
    extraOpenArea: area(extraOpen),
    unnamedArea: area(unnamed),
    parcelFraction: round(parcel / total, 9),
    extraOpenFraction: round(extraOpen / total, 9),
    unnamedFraction: round(unnamed / total, 9),
  };
};

export const buildDenseR2Manifest = (parent) => {
  const parcels = parent.parcels.map((parcel) => {
    const bounds = replacementBounds.get(parcel.id);
    const floors = replacementFloors.get(parcel.id) ?? parcel.floors;
    if (!bounds && floors === parcel.floors) return clone(parcel);
    return {
      ...clone(parcel),
      bounds: clone(bounds ?? parcel.bounds),
      floors,
      denseR2Disposition: bounds ? 'edge-expanded' : 'height-raised-off-sightline',
      denseR2SourceBounds: clone(parcel.bounds),
    };
  });
  for (const parcel of addedParcels) {
    parcels.push({
      ...clone(parcel),
      depthOwner: parcel.id,
      mergedWallOwner: false,
      disposition: 'added',
      denseR2Disposition: 'outside-bounds-frame-extension',
      sourceBounds: null,
      sourceAssignment: 'required-after-greybox-acceptance',
    });
  }

  const manifest = {
    ...clone(parent),
    schemaVersion: 8,
    id: 'get205-reference-native-v6-dense-r2',
    stage: 'density-greybox',
    runtimeIdentity: {
      ...clone(parent.runtimeIdentity),
      planned: 'get205-reference-native-production-v5',
      published: false,
    },
    parentPlan: {
      id: parent.id,
      path: 'art/blender/get205/manifests/reference-native-v6-dense-r1.json',
      sha256: null,
      relationship: 'corrective-parcel-edge-derivative-not-a-layout-rebuild',
    },
    approval: {
      ...clone(parent.approval),
      densityGreybox: 'internal-gate-before-one-blue-hour-candidate',
      blueHour: 'blocked-by-dense-r2-greybox',
      production: 'blocked-by-blue-hour',
    },
    cameraDerivation: {
      ...clone(parent.cameraDerivation),
      accepted: clone(acceptedLiveCamera),
    },
    parcels,
    namedGroundSurfaces: clone(parent.namedGroundSurfaces),
    actualOpenGroundContract: {
      evidence: 'layout-cell-ownership-plus-reference-building-mask',
      semanticNameDoesNotSatisfyDensity: true,
      rootCauseRevision:
        'two central-infill trials proved the protected cafe-transit-sneak rays and 70-percent footprint target mutually exclusive',
      authoritativeDensityGate: 'camera-visible-reference-mask-ratios',
      maximumExtraOpenFraction: 0.1,
      minimumParcelFraction: 0.63,
      maximumSingleCorrectiveOpenArea: null,
      referenceMask: 'art/references/get205/masks/kitbash-reference2-building-mask-v1.png',
      referenceMaskRatios: {
        upperLeft: 0.75,
        upperRight: 0.75,
        lowerLeft: 0.75,
        lowerRight: 0.75,
        lowerHalf: 0.75,
      },
      prohibitedSightlineParcelIds: [
        'dense.r2.life-foreground',
        'dense.r2.junction-foreground',
        'dense.r2.sneak-corner',
        'dense.r2.service-yard-north',
        'dense.r2.service-yard-south',
      ],
    },
    projectionPreflight: {
      ...clone(parent.projectionPreflight),
      evidence: 'dense-r2-real-open-ground-and-reference-mask-gate',
      foregroundParcelIds: [
        ...new Set([
          ...parent.projectionPreflight.foregroundParcelIds,
          'dense.r2.frame.southwest-01',
          'dense.r2.frame.southwest-02',
          'dense.r2.frame.south-03',
        ]),
      ],
    },
    outputs: {
      ...clone(parent.outputs),
      greybox: {
        root: 'art/references/get205/.generated/reference-native-v6-dense-r2-greybox',
        scene: 'get205-reference-native-v6-dense-r2-greybox.blend',
        normalPlay: 'dense-r2-normal-play-1440x900.png',
        maximumZoomOut: 'dense-r2-maximum-zoom-out-1440x900.png',
        mobileSanity: 'dense-r2-mobile-sanity-390x844.png',
        routeOverlay: 'dense-r2-route-overlay-1440x900.png',
        namedGroundMask: 'dense-r2-named-ground-mask-1440x900.png',
        identitySegmentation: 'dense-r2-identity-segmentation-1440x900.png',
        perimeterMask: 'dense-r2-perimeter-mask-1440x900.png',
        hiddenMissionKey: 'dense-r2-mission-key-1440x900.png',
        referenceComparison: 'dense-r2-reference2-vs-normal-play-2880x900.png',
        recoveredComparison: 'dense-r2-reference2-recovered-r2-candidate-4320x900.png',
        sightlineReport: 'sightline-diagnostics.json',
        cameraReport: 'camera-report.json',
        identityReport: 'identity-report.json',
        validationReport: 'greybox-validation.json',
        metadata: 'metadata.json',
      },
    },
    gates: {
      ...clone(parent.gates),
      sourceArtAllowed: false,
      runtimeMutationAllowed: false,
      stateBakeAllowed: false,
      publicationAllowed: false,
    },
  };
  manifest.densityContract.expectedPreflight = {
    parcelCount: manifest.parcels.length,
    ...measureCoverage(manifest, manifest.densityContract.gridAuditStep),
  };
  return manifest;
};

export const writeDenseR2Manifest = ({
  parentPath = defaultParentPath,
  outputPath = defaultOutputPath,
} = {}) => {
  const parentBytes = readFileSync(parentPath);
  const parent = JSON.parse(parentBytes.toString('utf8'));
  const manifest = buildDenseR2Manifest(parent);
  manifest.parentPlan.sha256 = sha256(parentBytes);
  writeFileSync(outputPath, `${JSON.stringify(manifest, null, 2)}\n`);
  return { outputPath, manifest };
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { outputPath, manifest } = writeDenseR2Manifest();
  process.stdout.write(`${JSON.stringify({
    outputPath,
    id: manifest.id,
    parcels: manifest.parcels.length,
    coverage: manifest.densityContract.expectedPreflight,
  }, null, 2)}\n`);
}
