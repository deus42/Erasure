import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repositoryRoot = resolve(import.meta.dirname, '../..');
const defaultBasePath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6.json'
);
const defaultOutputPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6-dense-r1.json'
);

const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const clone = (value) => structuredClone(value);
const round = (value, digits = 6) => Number(value.toFixed(digits));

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

const adjustedFloors = new Map([
  ['life.south-west', 5],
  ['life.south-market', 4],
  ['life.south-service', 6],
  ['life.south-transit-west', 3],
  ['life.south-transit-east', 4],
  ['life.south-corner', 5],
  ['service.terminal', 3],
  ['service.mid', 5],
  ['service.workshop', 4],
  ['safehouse.workshop', 4],
]);

const adjustedBounds = new Map([
  ['service.north', { left: 30, top: 14.5, right: 33, bottom: 18 }],
  ['safehouse.home', { left: 0.5, top: 28.5, right: 4, bottom: 38 }],
  ['safehouse.corner', { left: 4, top: 28.5, right: 8, bottom: 38 }],
  ['life.south-service', { left: 8, top: 35.5, right: 9.5, bottom: 38 }],
  ['life.south-transit-east', { left: 11, top: 35.5, right: 12.5, bottom: 38 }],
  ['life.south-corner', { left: 17, top: 35.5, right: 18.5, bottom: 38 }],
  ['service.terminal', { left: 31.4, top: 18, right: 33, bottom: 19.8 }],
  ['service.mid', { left: 36, top: 20, right: 39, bottom: 23 }],
  ['service.workshop', { left: 39.5, top: 23, right: 43, bottom: 26 }],
]);

const addedParcelSpecs = [
  ['dense.northwest.north-01', [4, 5.5, 7.5, 11], 5, 'northwest-city-depth'],
  ['dense.northwest.north-02', [7.5, 5.5, 11, 11], 4, 'northwest-city-depth'],
  ['dense.northwest.north-03', [11, 5.5, 14.5, 11], 6, 'northwest-city-depth'],
  ['dense.northwest.north-04', [14.5, 5.5, 18.5, 11], 3, 'northwest-city-depth'],
  ['dense.northwest.south-01', [4, 11, 7.5, 16.5], 4, 'northwest-city-wall'],
  ['dense.northwest.south-02', [7.5, 11, 11, 16.5], 6, 'northwest-city-wall'],
  ['dense.northwest.south-03', [11, 11, 14.5, 16.5], 3, 'northwest-city-wall'],
  ['dense.northwest.south-04', [14.5, 11, 18.5, 16.5], 5, 'northwest-city-wall'],
  ['dense.safehouse.west', [-3, 28.5, 0.5, 31], 4, 'lower-left-city-frame'],
  ['dense.safehouse.north-east', [8, 28.5, 12, 31], 5, 'lower-city-frame'],
  ['dense.safehouse.mid-west', [8, 31, 12, 35.5], 6, 'lower-city-frame'],
  ['dense.safehouse.mid-east', [12, 31, 15.5, 35.5], 4, 'safehouse-court-frame'],
  ['dense.safehouse.south-01', [9.5, 35.5, 11, 38], 5, 'south-city-depth'],
  ['dense.safehouse.south-02', [12.5, 35.5, 14, 38], 4, 'south-city-depth'],
  ['dense.safehouse.south-03', [14, 35.5, 17, 38], 6, 'south-city-depth'],
  ['dense.safehouse.south-04', [18.5, 35.5, 20.5, 38], 5, 'south-city-depth'],
  ['dense.east.junction', [34, 17, 36, 20], 4, 'east-junction-edge-identity'],
  ['dense.east.mid', [24.5, 23, 26.8, 25.5], 6, 'east-approach-wall'],
  ['dense.east.south', [24.5, 25.5, 28, 28], 5, 'east-return-wall'],
];

const boundsFromTuple = ([left, top, right, bottom]) => ({ left, top, right, bottom });

const projectedBoundsForSurfaces = (surfaces) => {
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

const inverseProjection = (sceneX, sceneY) => {
  const difference = sceneX / 32;
  const sum = sceneY / 16;
  return {
    x: round((difference + sum) / 2),
    y: round((sum - difference) / 2),
  };
};

const deriveEdgeSafety = (walkableSurfaces) => {
  const supportedViewports = [
    { width: 1280, height: 720 },
    { width: 1440, height: 900 },
    { width: 1920, height: 1080 },
    { width: 390, height: 844 },
  ];
  const maximumZoomOutTrial = 1.4;
  const largestViewport = { width: 1920, height: 1080 };
  const viewportScene = {
    width: largestViewport.width / maximumZoomOutTrial,
    height: largestViewport.height / maximumZoomOutTrial,
  };
  const playable = projectedBoundsForSurfaces(walkableSurfaces);
  const requiredProjectedDomain = {
    minimum: {
      x: round(playable.minimum.x - viewportScene.width),
      y: round(playable.minimum.y - viewportScene.height),
    },
    maximum: {
      x: round(playable.maximum.x + viewportScene.width),
      y: round(playable.maximum.y + viewportScene.height),
    },
  };
  const renderZoom = 2;
  const projectedWidth = requiredProjectedDomain.maximum.x - requiredProjectedDomain.minimum.x;
  const projectedHeight = requiredProjectedDomain.maximum.y - requiredProjectedDomain.minimum.y;
  const requiredMasterPixels = {
    width: Math.ceil((projectedWidth * renderZoom) / 64) * 64,
    height: Math.ceil((projectedHeight * renderZoom) / 32) * 32,
    renderZoom,
    tileWidth: 64,
    tileHeight: 32,
  };
  const { minimum, maximum } = requiredProjectedDomain;
  const layoutDiamond = [
    inverseProjection(minimum.x, minimum.y),
    inverseProjection(maximum.x, minimum.y),
    inverseProjection(maximum.x, maximum.y),
    inverseProjection(minimum.x, maximum.y),
  ];

  return {
    supportedViewports,
    maximumZoomOutTrial,
    largestViewport,
    largestViewportScene: {
      width: round(viewportScene.width),
      height: round(viewportScene.height),
    },
    protectedPlayableProjectedBounds: playable,
    marginRule: 'one-full-maximum-zoom-viewport',
    requiredProjectedDomain,
    requiredLayoutDiamond: layoutDiamond,
    requiredMasterPixels,
    cameraAndCanvasFrozen: false,
    perimeterRule: {
      sourceBacked: true,
      walkable: false,
      semanticAnchorsAllowed: false,
      interactiveFrontageAllowed: false,
      coverage: 'continuous-across-required-projected-domain',
      minimumFloors: 3,
      oneFloorFillerAllowed: false,
    },
  };
};

export const buildDenseR1Manifest = (base) => {
  const retainedParcels = base.parcels.map((parcel) => {
    const adjusted = adjustedBounds.get(parcel.id);
    const floors = adjustedFloors.get(parcel.id) ?? parcel.floors;
    const sourceArea = (parcel.bounds.right - parcel.bounds.left) *
      (parcel.bounds.bottom - parcel.bounds.top);
    const targetBounds = adjusted ?? parcel.bounds;
    const targetArea = (targetBounds.right - targetBounds.left) *
      (targetBounds.bottom - targetBounds.top);
    const containsSource =
      targetBounds.left <= parcel.bounds.left && targetBounds.top <= parcel.bounds.top &&
      targetBounds.right >= parcel.bounds.right && targetBounds.bottom >= parcel.bounds.bottom;
    const insideSource =
      targetBounds.left >= parcel.bounds.left && targetBounds.top >= parcel.bounds.top &&
      targetBounds.right <= parcel.bounds.right && targetBounds.bottom <= parcel.bounds.bottom;
    const disposition = !adjusted
      ? 'retained'
      : containsSource && targetArea > sourceArea
        ? 'expanded'
        : insideSource && targetArea < sourceArea
          ? 'contracted'
          : 'relocated';
    return {
      ...clone(parcel),
      bounds: clone(targetBounds),
      floors,
      disposition,
      sourceBounds: clone(parcel.bounds),
      heightDisposition:
        floors === parcel.floors ? 'retained' : 'raised-for-dense-r1-frame',
    };
  });
  const addedParcels = addedParcelSpecs.map(([id, tuple, floors, role]) => ({
    id,
    bounds: boundsFromTuple(tuple),
    floors,
    role,
    depthOwner: id,
    mergedWallOwner: false,
    disposition: 'added',
    sourceBounds: null,
    sourceAssignment: 'required-after-greybox-acceptance',
  }));
  const addedNamedGround = [
    {
      id: 'space.hidzu-west-frontage',
      bounds: { left: 18.5, top: 15.35, right: 21.5, bottom: 16.5 },
      role: 'checkpoint-west-frontage',
    },
    {
      id: 'space.hidzu-landmark-threshold',
      bounds: { left: 24.5, top: 15.2, right: 28, bottom: 15.35 },
      role: 'landmark-threshold-strip',
    },
    {
      id: 'space.guard-booth-foundation',
      bounds: { left: 24.5, top: 15.35, right: 26.2, bottom: 17.2 },
      role: 'guard-booth-structure-ground',
    },
    {
      id: 'space.life-camera-court',
      bounds: { left: 10, top: 23.5, right: 13, bottom: 28.5 },
      role: 'cafe-sightline-and-life-street-court',
    },
    {
      id: 'space.transit-camera-apron',
      bounds: { left: 15.5, top: 25.4, right: 18, bottom: 28.5 },
      role: 'transit-presence-sightline',
    },
    {
      id: 'space.junction-camera-apron',
      bounds: { left: 18, top: 23.5, right: 21.5, bottom: 28.5 },
      role: 'junction-terminal-sightline',
    },
    {
      id: 'space.service-visibility-strip',
      bounds: { left: 30, top: 18, right: 31.4, bottom: 19.8 },
      role: 'service-terminal-and-sneak-sightline',
    },
    {
      id: 'space.service-yard',
      bounds: { left: 30, top: 19.8, right: 33, bottom: 27 },
      role: 'service-route-visibility-and-source-building-setback',
    },
    {
      id: 'space.sneak-visibility-court',
      bounds: { left: 25.5, top: 20.5, right: 28, bottom: 23 },
      role: 'shadow-bypass-mouth-sightline',
    },
    {
      id: 'space.sneak-west-apron',
      bounds: { left: 24.5, top: 20.5, right: 25.5, bottom: 23 },
      role: 'shadow-bypass-west-sightline',
    },
    {
      id: 'space.east-approach-buffer',
      bounds: { left: 26.8, top: 23, right: 28, bottom: 25.5 },
      role: 'shadow-route-projection-clearance',
    },
  ];
  const protectedInput = protectedView(base);
  const edgeSafety = deriveEdgeSafety(base.walkableSurfaces);
  const actorSourcePx = 62;
  const actorWorldScale = 0.96;
  const actorBodyPx = (zoom) => round(actorSourcePx * actorWorldScale * zoom, 3);

  return {
    ...clone(base),
    schemaVersion: 7,
    id: 'get205-reference-native-v6-dense-r1',
    stage: 'density-greybox',
    decision: 'GDR-ART-020',
    openDecision: 'OPEN-MOV-003',
    runtimeIdentity: {
      planned: 'get205-reference-native-production-v4',
      currentPublic: base.runtimeIdentity.currentPublic,
      published: false,
    },
    approval: {
      documentation: 'committed-fb8a7cb',
      densityGreybox: 'pending-requester',
      blueHour: 'blocked-by-density-greybox',
      production: 'blocked-by-blue-hour',
    },
    authority: {
      ...clone(base.authority),
      documentationCommit: 'fb8a7cb0ef9b226a9475937c4f624d2a7627545b',
      baseManifest: {
        id: base.id,
        path: 'art/blender/get205/manifests/reference-native-v6.json',
      },
      referenceBoundary:
        'composition-density-proportion-only-no-reference-pixels-or-production-geometry',
    },
    protectedInput: {
      baseId: base.id,
      fields: Object.keys(protectedInput),
      sha256: sha256(JSON.stringify(protectedInput)),
    },
    gates: {
      densityManifestAllowed: true,
      neutralGreyboxAllowed: true,
      sourceArtAllowed: false,
      sourceRefitScope: null,
      runtimeMutationAllowed: false,
      stateBakeAllowed: false,
      publicationAllowed: false,
    },
    parcels: [...retainedParcels, ...addedParcels],
    namedGroundSurfaces: [...clone(base.walkableSurfaces), ...addedNamedGround],
    densityContract: {
      districtMask: [
        clone(base.coordinateSystem.coreBounds),
        clone(base.coordinateSystem.safehouseExtension),
      ],
      maximumUnnamedFraction: 0.1,
      gridAuditStep: 0.05,
      maximumStreetSetback: 0.5,
      contiguousVoidRunsAllowed: false,
      exposedRoadTerminiAllowed: false,
      expectedPreflight: {
        parcelCount: 46,
        parcelArea: 577.63,
        namedGroundArea: 331.37,
        unnamedArea: 0,
        unnamedFraction: 0,
      },
    },
    camera: {
      family: clone(base.camera.family),
      historicalV6: clone(base.camera.derivation),
      status: 'reopened-by-GDR-ART-020',
      accepted: null,
    },
    cameraDerivation: {
      projectionFamily: clone(base.camera.family),
      actorSourcePx,
      actorWorldScale,
      actorBodyTargetPx: { minimum: 140, nominal: 150, maximum: 160 },
      desktopTrials: [2.6, 2.8, 3].map((zoom) => ({ zoom, actorBodyPx: actorBodyPx(zoom) })),
      firstDesktopTrial: { zoom: 2.6, actorBodyPx: actorBodyPx(2.6) },
      documentedNominalTrial: { zoom: 2.8, actorBodyPx: actorBodyPx(2.8) },
      mobileTrial: { viewport: { width: 390, height: 844 }, zoom: 2.36, actorBodyPx: actorBodyPx(2.36) },
      accepted: null,
      freezeAt: 'requester-approved-density-greybox-and-live-blue-hour',
    },
    edgeSafety,
    perimeterCity: {
      id: 'get205-dense-r1-source-perimeter',
      stage: 'greybox-generator-input',
      requiredProjectedDomain: clone(edgeSafety.requiredProjectedDomain),
      requiredLayoutDiamond: clone(edgeSafety.requiredLayoutDiamond),
      segmentation: {
        maximumLayoutCell: 8,
        independentDepthOwners: true,
        minimumFloors: 3,
        maximumFloors: 7,
        repeatedVisibleSourceCollectionAllowed: false,
        sourceAssignment: 'required-after-greybox-acceptance',
      },
    },
    projectionPreflight: {
      ...clone(base.projectionPreflight),
      evidence: 'dense-r1-protected-seed-and-edge-math-before-blender',
      foregroundParcelIds: retainedParcels
        .filter(({ role }) => /lower|south|safehouse|return/.test(role))
        .map(({ id }) => id),
      maximumForegroundFloors: 6,
      maximumRoofPropHeight: 0.5,
      visibilityWedges: clone(base.projectionPreflight.visibilityWedges),
    },
    greyboxContract: {
      ...clone(base.greyboxContract),
      facadeDetailAllowed: false,
      productionLightingAllowed: false,
      maximumForegroundRoofFrameHeightFraction: null,
      retiredForegroundRule:
        'v6-one-floor-roof-sliver-cap-superseded-by-GDR-ART-020-dense-lower-left-architecture',
      cameraCandidateMayFreeze: true,
      requiredFrames: [
        '1440x900-normal-play',
        '1440x900-maximum-zoom-out',
        '390x844-sanity',
      ],
      referenceDirectionalRequirement:
        'substantial-lower-and-left-architecture-with-no-one-floor-filler',
    },
    outputs: {
      ...clone(base.outputs),
      greybox: {
        root: 'art/references/get205/.generated/reference-native-v6-dense-r1-greybox',
        scene: 'get205-reference-native-v6-dense-r1-greybox.blend',
        normalPlay: 'dense-r1-normal-play-1440x900.png',
        maximumZoomOut: 'dense-r1-maximum-zoom-out-1440x900.png',
        mobileSanity: 'dense-r1-mobile-sanity-390x844.png',
        routeOverlay: 'dense-r1-route-overlay-1440x900.png',
        namedGroundMask: 'dense-r1-named-ground-mask-1440x900.png',
        identitySegmentation: 'dense-r1-identity-segmentation-1440x900.png',
        perimeterMask: 'dense-r1-perimeter-mask-1440x900.png',
        hiddenMissionKey: 'dense-r1-mission-key-1440x900.png',
        referenceComparison: 'dense-r1-reference2-vs-normal-play-2880x900.png',
        recoveredComparison: 'dense-r1-reference2-recovered-r2-candidate-4320x900.png',
        sightlineReport: 'sightline-diagnostics.json',
        cameraReport: 'camera-report.json',
        identityReport: 'identity-report.json',
        validationReport: 'greybox-validation.json',
        metadata: 'metadata.json',
      },
    },
    edgeSafetySamples: {
      viewports: clone(edgeSafety.supportedViewports),
      zooms: [1.4, 2.6, 2.8, 3],
      clampSamples: ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'centre'],
      failOn: ['plate-edge', 'floor-diamond', 'void-run', 'road-terminus', 'unassigned-exterior'],
    },
    rayTestDomain: {
      actorBodySourcePx: actorSourcePx,
      actorWorldScale,
      routeSampleStep: 0.25,
      viewports: clone(edgeSafety.supportedViewports),
      zooms: [1.4, 2.6],
      clampExtremes: true,
      fixedLayerCap: null,
      stage: 'derive-after-blue-hour-approval',
    },
  };
};

export const writeDenseR1Manifest = ({
  basePath = defaultBasePath,
  outputPath = defaultOutputPath,
} = {}) => {
  const baseBytes = readFileSync(basePath);
  const base = JSON.parse(baseBytes.toString('utf8'));
  const manifest = buildDenseR1Manifest(base);
  manifest.authority.baseManifest.sha256 = sha256(baseBytes);
  writeFileSync(outputPath, `${JSON.stringify(manifest, null, 2)}\n`);
  return { outputPath, manifest };
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { outputPath, manifest } = writeDenseR1Manifest();
  process.stdout.write(
    `${JSON.stringify({
      outputPath,
      id: manifest.id,
      parcels: manifest.parcels.length,
      namedGroundSurfaces: manifest.namedGroundSurfaces.length,
      requiredMasterPixels: manifest.edgeSafety.requiredMasterPixels,
    }, null, 2)}\n`
  );
}
