import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

import {
  evaluateStaticProbe,
  evaluateReferenceNativeProjectionPreflight,
  loadReferenceNativePlan,
  validateDynamicAccess,
  validateReferenceNativePlan,
} from './validate-get205-reference-native-plan.mjs';
import {
  createAnchorOverlaySvg,
  createDimensionedPlanSvg,
} from './render-get205-reference-native-plan.mjs';
import { createPlanComparisonSvg } from './build-get205-reference-native-plan-comparison.mjs';

const repositoryRoot = resolve(import.meta.dirname, '../..');
const manifestPath = resolve(
  repositoryRoot,
  'art/blender/get205/manifests/reference-native-v6.json'
);

const loadManifest = () => loadReferenceNativePlan(manifestPath);
const clone = (value) => structuredClone(value);

const EXPECTED_SURFACES = [
  ['route.life-street', [4, 20.5, 23, 23.5], 3],
  ['route.approach-street', [21.5, 20.5, 24.5, 30], 3],
  ['route.hidzu-public', [21.5, 15.8, 24.5, 23.5], 3],
  ['route.hidzu-private', [21.5, 5.5, 24.5, 15.8], 3],
  ['space.gate-public-apron', [24.5, 17.2, 28, 18.5], null],
  ['space.gate-operations-pad', [26.2, 15.35, 28, 17.2], null],
  ['space.transit-stop-apron', [13, 23.5, 18, 25.4], null],
  ['route.safehouse-lane', [15.5, 28.5, 21.5, 31], 2.5],
  ['space.safehouse-court', [15.5, 31, 20.5, 35.5], null],
  ['route.service-alley', [28, 5.5, 30, 30], 2],
  ['route.sneak-seam-a', [24.5, 18.5, 30, 20.5], 2],
  ['route.sneak-seam-b', [28, 5.5, 30, 20.5], 2],
  ['route.sneak-seam-c', [24.5, 5.5, 30, 7], 1.5],
  ['route.service-return', [24.5, 28, 30, 30], 2],
];

const EXPECTED_PARCELS = [
  ['life.west-residential', [4, 16.5, 7, 20.5], 4],
  ['life.cafe', [7, 16.5, 10, 20.5], 3],
  ['life.shop', [10, 16.5, 13, 20.5], 5],
  ['life.mixed', [13, 16.5, 16, 20.5], 4],
  ['life.transit-corner', [16, 16.5, 19, 20.5], 6],
  ['life.junction-corner', [19, 16.5, 21.5, 20.5], 5],
  ['life.south-west', [4, 23.5, 7, 28.5], 1],
  ['life.south-market', [7, 23.5, 10, 28.5], 1],
  ['life.south-service', [10, 23.5, 13, 28.5], 1],
  ['life.south-transit-west', [13, 25.4, 15.5, 28.5], 1],
  ['life.south-transit-east', [15.5, 25.4, 18, 28.5], 1],
  ['life.south-corner', [18, 23.5, 21.5, 28.5], 1],
  ['hidzu.west-north', [18.5, 5.5, 21.5, 8.5], 5],
  ['hidzu.west-mid', [18.5, 8.5, 21.5, 11.5], 4],
  ['hidzu.west-south', [18.5, 11.5, 21.5, 15.35], 6],
  ['hidzu.landmark', [24.5, 7, 28, 15.2], 10],
  ['logistics.depth-north', [30, 5.5, 33, 10], 6],
  ['logistics.depth-south', [30, 10, 33, 14.5], 5],
  ['service.north', [30, 15, 33, 18], 4],
  ['service.terminal', [30, 18, 33, 21], 1],
  ['service.mid', [30, 21, 33, 24], 1],
  ['service.workshop', [30, 24, 33, 27], 1],
  ['service.shrine-wall', [30, 27, 33, 30], 3],
  ['safehouse.workshop', [12, 28.5, 15.5, 31], 1],
  ['safehouse.home', [0.5, 32, 4, 38], 4],
  ['safehouse.corner', [4, 32, 8, 38], 3],
  ['safehouse.service-edge', [-3, 31, 0.5, 38], 3],
];

const EXPECTED_ANCHORS = [
  ['safehouse.boundary', 18, 32.5],
  ['safehouse.spawn', 17.8, 33],
  ['safehouse.departure', 20.8, 29.6],
  ['contact.lira', 16.6, 32.5],
  ['contact.naila', 9, 22.7],
  ['contact.brant', 13, 22.7],
  ['entrance.logistics.public', 23, 16.4],
  ['entrance.logistics.service', 29.2, 13.8],
  ['entrance.safehouse', 15.9, 34.5],
  ['terminal.camera_loop', 29, 19.2],
  ['terminal.cache_locker', 25.2, 18],
  ['terminal.outbound_transit', 17.5, 22.9],
  ['camera.public_approach', 22.4, 19.2],
  ['camera.public_gate', 24.35, 16.2],
  ['camera.service_gate', 29.3, 14.2],
  ['camera.service_alley', 29, 22.5],
  ['drone.launch', 27.2, 16.4],
  ['hide.service_recess', 28.5, 20],
  ['hide.maintenance_bay', 29, 25.8],
  ['hide.transit_structure', 20.8, 20.9],
  ['blend.delivery_activity', 29, 23],
  ['blend.public_queue', 15.5, 23],
  ['objective.medkits', 23.2, 11.5],
  ['objective.manifest', 29.2, 13.2],
  ['interaction.safehouse.wait', 17.2, 32.8],
  ['interaction.safehouse.rest', 18.6, 32.8],
  ['interaction.grounding.vending_coffee', 9.8, 22.7],
  ['interaction.grounding.shrine', 29, 27.2],
  ['proof.hero.approach', 23, 25.8],
];

const EXPECTED_STATIC_PROBES = [
  [1, 6, 22, 'walkable', 'route.life-street'],
  [2, 9, 22, 'walkable', 'route.life-street'],
  [3, 15.5, 22.8, 'walkable', 'route.life-street'],
  [4, 23, 22, 'walkable', 'junction.reference2'],
  [5, 23, 19, 'walkable', 'route.hidzu-public'],
  [6, 23, 28, 'walkable', 'route.approach-street'],
  [7, 18, 29.5, 'walkable', 'route.safehouse-lane'],
  [8, 18, 33, 'walkable', 'space.safehouse-court'],
  [9, 26, 19.5, 'walkable', 'route.sneak-seam-a'],
  [10, 29, 14, 'walkable', 'route.sneak-seam-b'],
  [11, 29, 8, 'walkable', 'route.service-alley'],
  [12, 29, 26, 'walkable', 'route.service-alley'],
  [13, 23, 12, 'walkable', 'route.hidzu-private'],
  [14, 26, 6.2, 'walkable', 'route.sneak-seam-c'],
  [15, 8.5, 18.5, 'rejected', 'life.cafe'],
  [16, 20, 18.5, 'rejected', 'life.junction-corner'],
  [17, 26, 11, 'rejected', 'hidzu.landmark'],
  [18, 31.5, 19.5, 'rejected', 'service.terminal'],
  [19, 2.2, 34.5, 'rejected', 'safehouse.home'],
  [20, 25.5, 16.2, 'rejected', 'gate.guard-booth'],
  [21, -3.5, 22, 'rejected', 'outside-district'],
  [22, 23, 38.5, 'rejected', 'outside-district'],
];

test('freezes the requester-approved v6 layout without mutating the published v5 runtime', () => {
  assert.equal(existsSync(manifestPath), true, 'reference-native v6 manifest must exist');
  if (!existsSync(manifestPath)) return;

  const manifest = loadManifest();
  assert.equal(manifest.schemaVersion, 6);
  assert.equal(manifest.id, 'get205-reference-native-v6');
  assert.equal(manifest.ticket, 'GET-205');
  assert.equal(manifest.stage, 'source-facade-hero');
  assert.equal(manifest.decision, 'GDR-ART-019');
  assert.equal(manifest.openDecision, null);
  assert.deepEqual(manifest.runtimeIdentity, {
    planned: 'get205-reference-native-production-v3',
    currentPublic: 'get205-hidzu-production-v1',
    published: false,
  });
  assert.deepEqual(manifest.approval, {
    dimensionedPlan: 'approved-requester-2026-08-13',
    greybox: 'approved-requester-2026-08-13',
    facades: 'authorized-after-layout-closure-commit',
    production: 'blocked-by-hero',
  });
  assert.equal(manifest.authority.documentationCommit, 'ed98a56b943f718a5644c30215c8456e5187035c');
  assert.equal(manifest.authority.reference.sha256, 'b8e69fcbb4839cf2fb70fa80e03c42ff321e6a5ee00c2287f1f824f08e951c5d');
  assert.equal(manifest.gates.blenderGeometryAllowed, true);
  assert.equal(manifest.gates.blenderGeometryScope, 'source-derived-v6-hero-only');
  assert.equal(manifest.gates.runtimeMutationAllowed, false);
  assert.equal(manifest.gates.facadeAuthoringAllowed, true);
  assert.equal(manifest.gates.lookDevelopmentAllowed, true);
  assert.equal(manifest.gates.stateBakeAllowed, false);
  assert.equal(manifest.gates.publicationAllowed, false);
});

test('copies the complete street skeleton literally from the canonical seed', () => {
  const manifest = loadManifest();
  assert.deepEqual(manifest.coordinateSystem, {
    bounds: { left: -3, top: 0, right: 44, bottom: 38 },
    unitMeters: 3,
    north: 'decreasing-y',
    east: 'increasing-x',
    cameraApproach: 'south-west-to-north-east',
    coreBounds: { left: 4, top: 5.5, right: 33, bottom: 30 },
    safehouseExtension: { left: -3, top: 28.5, right: 20.5, bottom: 38 },
    logisticsDepth: { left: 18.5, top: 5.5, right: 33, bottom: 15.8 },
  });
  assert.deepEqual(
    manifest.walkableSurfaces.map(({ id, bounds, width }) => [
      id,
      [bounds.left, bounds.top, bounds.right, bounds.bottom],
      width ?? null,
    ]),
    EXPECTED_SURFACES
  );
  assert.deepEqual(manifest.junction, {
    id: 'junction.reference2',
    point: { x: 23, y: 22 },
    arms: ['route.life-street', 'route.approach-street', 'route.hidzu-public'],
  });
});

test('pins the real gate, private edge, booth, beacons, fence, and clear glance line', () => {
  const gate = loadManifest().gate;
  assert.deepEqual(gate.barrier, {
    id: 'gate.hidzu.public',
    segment: { from: { x: 21.5, y: 15.8 }, to: { x: 24.5, y: 15.8 } },
    closedCollision: true,
    openCollision: false,
  });
  assert.deepEqual(gate.verificationLane, {
    id: 'gate.verification-lane',
    bounds: { left: 22.2, top: 16, right: 24.3, bottom: 19.2 },
  });
  assert.deepEqual(gate.guardBooth, {
    id: 'gate.guard-booth',
    bounds: { left: 24.7, top: 15.3, right: 26.2, bottom: 17.2 },
  });
  assert.deepEqual(gate.beacons, [
    { id: 'gate.beacon.west', point: { x: 21.8, y: 15.75 } },
    { id: 'gate.beacon.east', point: { x: 24.25, y: 15.75 } },
  ]);
  assert.deepEqual(gate.frontageFence, [
    { from: { x: 18.5, y: 15.35 }, to: { x: 21.5, y: 15.35 } },
    { from: { x: 24.5, y: 15.35 }, to: { x: 24.7, y: 15.35 } },
    { from: { x: 26.2, y: 15.35 }, to: { x: 27, y: 15.35 } },
  ]);
  assert.deepEqual(gate.sightCorridor, {
    from: { x: 23, y: 22.3 },
    to: { x: 23, y: 15.8 },
    minimumLength: 6.5,
  });
  assert.equal(gate.restrictedSpaceStarts, 'north-of-barrier');
});

test('pins all 27 independent parcel identities and the one-tower rhythm', () => {
  const manifest = loadManifest();
  assert.deepEqual(
    manifest.parcels.map(({ id, bounds, floors }) => [
      id,
      [bounds.left, bounds.top, bounds.right, bounds.bottom],
      floors,
    ]),
    EXPECTED_PARCELS
  );
  assert.deepEqual(
    manifest.parcels.filter(({ floors }) => floors > 7).map(({ id, floors }) => [id, floors]),
    [['hidzu.landmark', 10]]
  );
  assert.equal(manifest.parcels.every(({ depthOwner, id }) => depthOwner === id), true);
  assert.equal(manifest.parcels.every(({ mergedWallOwner }) => mergedWallOwner === false), true);
});

test('pins the authored fixtures and runtime presence instead of random NPC allocation', () => {
  const manifest = loadManifest();
  assert.deepEqual(manifest.fixtures.map(({ id }) => id), [
    'fixture.transit-shelter',
    'fixture.cafe-terrace',
    'fixture.terminal.outbound-transit',
    'fixture.terminal.cache-locker',
    'fixture.terminal.camera-loop',
  ]);
  assert.deepEqual(manifest.runtimePresence.map(({ id, point }) => [id, point.x, point.y]), [
    ['presence.transit.seated-west', 14.8, 24],
    ['presence.transit.seated-east', 15.6, 24],
    ['presence.transit.standing', 16.5, 24],
    ['presence.cafe.seated-west', 8.1, 21],
    ['presence.cafe.seated-east', 9, 21],
    ['presence.guard.public', 26.6, 17.8],
    ['presence.needle.launch', 27.2, 16.4],
  ]);
  assert.equal(manifest.populationPolicy.randomAmbientAllocation, 'prohibited');
  assert.equal(manifest.populationPolicy.peopleBakedIntoPlates, false);
});

test('relocates all 29 semantic anchors without retaining an old coordinate pin', () => {
  const manifest = loadManifest();
  assert.deepEqual(
    manifest.anchors.map(({ id, point }) => [id, point.x, point.y]),
    EXPECTED_ANCHORS
  );
  assert.equal(manifest.anchors.every(({ clearanceRadius }) => clearanceRadius === 0.32), true);
  assert.equal(JSON.stringify(manifest).includes('"x": 36'), false);
  assert.equal(JSON.stringify(manifest.camera).includes('29,22'), false);
});

test('preserves loop identity and names while replacing their geometry', () => {
  assert.deepEqual(
    loadManifest().traversalLoops.map(({ id, name }) => [id, name]),
    [
      ['loop.public-contact', 'Transit Road'],
      ['loop.logistics-service', 'Market Ring'],
      ['loop.outer-escape', 'Outer Space'],
    ]
  );
});

test('freezes the approved camera inside the reference-native composition contract', () => {
  const camera = loadManifest().camera;
  assert.deepEqual(camera.family, {
    viewport: { width: 1440, height: 900 },
    projection: 'orthographic-isometric',
    azimuthDegrees: 45,
    elevationDegrees: 30,
  });
  assert.deepEqual(camera.retiredTarget, { x: 29, y: 22 });
  assert.equal(camera.inheritedTargetAllowed, false);
  assert.equal(camera.derivation.status, 'frozen-requester-approved-greybox');
  assert.deepEqual(camera.derivation.targetLayout, {
    x: 21.177121,
    y: 17.126983,
    z: 1.621967,
  });
  assert.equal(camera.derivation.orthographicScale, 25.687085);
  assert.equal(camera.derivation.frozen, true);
  assert.equal(camera.derivation.approvedAt, '2026-08-13');
  assert.deepEqual(camera.derivation.planProjection, {
    horizontal: 'x-y',
    verticalGround: '0.5*(x+y)',
    lifeStreetDirection: 'up-left',
    hidzuStreetDirection: 'up-right',
  });
  assert.deepEqual(camera.compositionFacts.map(({ id, normalizedBox }) => [id, normalizedBox]), [
    ['junction', { left: 0.44, top: 0.57, right: 0.52, bottom: 0.64 }],
    ['cafe', { left: 0.1, top: 0.42, right: 0.25, bottom: 0.6 }],
    ['transit', { left: 0.2, top: 0.6, right: 0.36, bottom: 0.76 }],
    ['barrier', { left: 0.58, top: 0.4, right: 0.72, bottom: 0.56 }],
    ['hidzu-crown', { left: 0.57, top: 0.08, right: 0.76, bottom: 0.35 }],
    ['sneak-mouth', { left: 0.54, top: 0.55, right: 0.66, bottom: 0.68 }],
  ]);
  assert.equal(camera.maximumForegroundRoofFraction, 0.18);
  assert.deepEqual(camera.derivation.failedGreyboxTargetLayout, {
    x: 21.734958,
    y: 18.626983,
    z: 2.499995,
  });
  assert.deepEqual(camera.derivation.northwardTargetAmendment, {
    minimum: 1.5,
    maximum: 2,
    axis: 'decreasing-y',
  });
  assert.equal(camera.derivation.failedGreyboxOrthographicScale, 25.661101);
});

test('pins the approved foreground wedge amendment and seed-level projection gates', () => {
  const manifest = loadManifest();
  assert.deepEqual(manifest.projectionPreflight.foregroundParcelIds, [
    'life.south-west',
    'life.south-market',
    'life.south-service',
    'life.south-transit-west',
    'life.south-transit-east',
    'life.south-corner',
    'safehouse.workshop',
    'service.terminal',
    'service.mid',
    'service.workshop',
  ]);
  assert.equal(manifest.projectionPreflight.maximumForegroundFloors, 1);
  assert.equal(manifest.projectionPreflight.maximumRoofPropHeight, 0.5);
  assert.deepEqual(manifest.projectionPreflight.displacedSafehouseParcelIds, [
    'safehouse.home',
    'safehouse.corner',
    'safehouse.service-edge',
  ]);
  assert.deepEqual(manifest.perimeterBackdrop.map(({ id, floors }) => [id, floors]), [
    ['north-west-a', 4],
    ['north-west-b', 5],
    ['north-mid', 4],
    ['north-east', 5],
    ['west-a', 4],
    ['west-b', 1],
    ['east-a', 5],
    ['east-b', 1],
    ['east-c', 1],
  ]);
  assert.deepEqual(
    manifest.projectionPreflight.visibilityWedges.map(({ id, maximumIntersectingFloors }) => [
      id,
      maximumIntersectingFloors,
    ]),
    [
      ['transit-apron', 1],
      ['cafe-patio', 1],
      ['sneak-mouth', 1],
    ]
  );

  const report = evaluateReferenceNativeProjectionPreflight(manifest);
  assert.equal(report.valid, true, report.errors.join('\n'));
  assert.equal(report.renderAuthorized, true);
  assert.equal(report.gates.foregroundRoofBand.pass, true);
  assert.equal(report.gates.transitApron.pass, true);
  assert.equal(report.gates.cafePatio.pass, true);
  assert.equal(report.gates.sneakMouth.pass, true);
  assert.ok(report.camera.northwardTargetDelta >= 1.5);
  assert.ok(report.camera.northwardTargetDelta <= 2);
});

test('replaces the historical fixture with 22 exact static and four dynamic probes', () => {
  const manifest = loadManifest();
  assert.equal(manifest.probes.clearanceRadius, 0.32);
  assert.equal(manifest.probes.status, 'frozen-requester-approved-greybox');
  assert.equal(manifest.probes.approvedAt, '2026-08-13');
  assert.equal(manifest.probes.baselineRawHeroSha256, 'ddf5a224da0eec2fe8af5b1c0bf2f7ca8f5e618080ef1d63b4a18c4c72aa7369');
  assert.deepEqual(
    manifest.probes.static.map(({ number, point, expected }) => [
      number,
      point.x,
      point.y,
      expected.verdict,
      expected.ownerId,
    ]),
    EXPECTED_STATIC_PROBES
  );
  assert.deepEqual(manifest.probes.dynamic.map(({ id }) => id), [
    'gate.closed-direct-blocks',
    'gate.open-direct-crosses',
    'gate.closed-sneak-bypasses',
    'restart-restores-closed-gate-and-spawn',
  ]);
});

test('validates geometry, clearance, static probes, and dynamic access as one plan', () => {
  const manifest = loadManifest();
  const result = validateReferenceNativePlan(manifest);
  assert.equal(result.valid, true, result.errors.join('\n'));
  assert.deepEqual(result.summary, {
    walkableSurfaces: 14,
    parcels: 27,
    fixtures: 5,
    runtimePresence: 7,
    anchors: 29,
    staticProbes: 22,
    dynamicProbes: 4,
  });

  for (const probe of manifest.probes.static) {
    assert.deepEqual(evaluateStaticProbe(manifest, probe.point), probe.expected);
  }
  assert.deepEqual(validateDynamicAccess(manifest), { valid: true, errors: [] });
});

test('fails closed on route, parcel, gate, anchor, and probe drift', () => {
  const routeDrift = clone(loadManifest());
  routeDrift.walkableSurfaces[0].bounds.right = 22.5;
  assert.match(validateReferenceNativePlan(routeDrift).errors.join('\n'), /street skeleton drift/);

  const parcelOverlap = clone(loadManifest());
  parcelOverlap.parcels[1].bounds.left = 6.5;
  assert.match(validateReferenceNativePlan(parcelOverlap).errors.join('\n'), /parcel overlap/);

  const foregroundHeightDrift = clone(loadManifest());
  foregroundHeightDrift.parcels.find(({ id }) => id === 'life.south-market').floors = 2;
  assert.match(
    validateReferenceNativePlan(foregroundHeightDrift).errors.join('\n'),
    /foreground projection preflight/
  );

  const visibilityDrift = clone(loadManifest());
  visibilityDrift.projectionPreflight.visibilityWedges[0].maximumIntersectingFloors = 2;
  assert.match(
    validateReferenceNativePlan(visibilityDrift).errors.join('\n'),
    /foreground projection preflight/
  );

  const gateDrift = clone(loadManifest());
  gateDrift.gate.barrier.segment.from.y = 16;
  assert.match(validateReferenceNativePlan(gateDrift).errors.join('\n'), /barrier drift/);

  const anchorCollision = clone(loadManifest());
  anchorCollision.anchors.find(({ id }) => id === 'contact.naila').point = { x: 8.5, y: 20.6 };
  assert.match(validateReferenceNativePlan(anchorCollision).errors.join('\n'), /anchor clearance/);

  const probeDrift = clone(loadManifest());
  probeDrift.probes.static[0].expected.ownerId = 'wrong-owner';
  assert.match(validateReferenceNativePlan(probeDrift).errors.join('\n'), /static probe 1 drift/);
});

test('renders deterministic plan and anchor-overlay SVGs from the manifest', () => {
  const manifest = loadManifest();
  const dimensioned = createDimensionedPlanSvg(manifest);
  const anchors = createAnchorOverlaySvg(manifest);

  assert.match(dimensioned, /^<svg[^>]+viewBox="0 0 2400 1600"/);
  assert.match(dimensioned, /GET-205 · REFERENCE-NATIVE V6 · DIMENSIONED PLAN/);
  assert.match(dimensioned, /data-parcel="hidzu\.landmark"/);
  assert.match(dimensioned, /data-gate="gate\.hidzu\.public"/);
  assert.match(dimensioned, /REFERENCE 2 DECODE/);
  assert.match(dimensioned, /transit · café · public life/);
  assert.match(dimensioned, /HIDZU tower · checkpoint/);
  assert.match(dimensioned, /LIFE STREET → UP-LEFT/);
  assert.match(dimensioned, /HIDZU STREET → UP-RIGHT/);
  assert.match(dimensioned, /10\.3u · PRIVATE CORRIDOR LENGTH/);
  assert.match(dimensioned, /7\.7u · PUBLIC CORRIDOR LENGTH/);
  assert.match(dimensioned, /3\.0u · STREET BAND WIDTH/);
  assert.match(anchors, /^<svg[^>]+viewBox="0 0 2400 1600"/);
  assert.match(anchors, /29 RELOCATED SEMANTIC ANCHORS/);
  assert.match(anchors, /data-anchor="proof\.hero\.approach"/);
  assert.match(anchors, /data-anchor-index="proof\.hero\.approach"/);
  assert.match(anchors, /proof\.hero\.approach · 23\.0, 25\.8/);
  assert.doesNotMatch(anchors, /class="anchor-label"/);
  assert.match(anchors, /22 STATIC PROBES · 4 DYNAMIC CHECKS/);
});

test('manifest remains machine-readable without generated output being present', () => {
  const raw = readFileSync(manifestPath, 'utf8');
  assert.doesNotThrow(() => JSON.parse(raw));
  assert.equal(raw.endsWith('\n'), true);
});

test('builds one 2880x900 reference-versus-plan comparison without image distortion', () => {
  const svg = createPlanComparisonSvg({
    referenceData: 'cmVmZXJlbmNl',
    planData: 'cGxhbg==',
  });
  assert.match(svg, /^<svg[^>]+viewBox="0 0 2880 900"/);
  assert.match(svg, /data-side="reference"/);
  assert.match(svg, /data-side="plan"/);
  assert.match(svg, /preserveAspectRatio="xMidYMid meet"/);
  assert.match(svg, /REFERENCE 2 · COMPOSITION AUTHORITY/);
  assert.match(svg, /V6 · DIMENSIONED PLAN SEED/);
});
