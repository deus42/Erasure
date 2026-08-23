import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export { evaluateReferenceNativeProjectionPreflight } from './validate-get205-reference-native-projection.mjs';
import { evaluateReferenceNativeProjectionPreflight } from './validate-get205-reference-native-projection.mjs';

const EPSILON = 1e-9;
const EXPECTED_ID = 'get205-reference-native-v6';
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
const EXPECTED_PARCEL_IDS = [
  'life.west-residential',
  'life.cafe',
  'life.shop',
  'life.mixed',
  'life.transit-corner',
  'life.junction-corner',
  'life.south-west',
  'life.south-market',
  'life.south-service',
  'life.south-transit-west',
  'life.south-transit-east',
  'life.south-corner',
  'hidzu.west-north',
  'hidzu.west-mid',
  'hidzu.west-south',
  'hidzu.landmark',
  'logistics.depth-north',
  'logistics.depth-south',
  'service.north',
  'service.terminal',
  'service.mid',
  'service.workshop',
  'service.shrine-wall',
  'safehouse.workshop',
  'safehouse.home',
  'safehouse.corner',
  'safehouse.service-edge',
];
const EXPECTED_ANCHOR_IDS = [
  'safehouse.boundary',
  'safehouse.spawn',
  'safehouse.departure',
  'contact.lira',
  'contact.naila',
  'contact.brant',
  'entrance.logistics.public',
  'entrance.logistics.service',
  'entrance.safehouse',
  'terminal.camera_loop',
  'terminal.cache_locker',
  'terminal.outbound_transit',
  'camera.public_approach',
  'camera.public_gate',
  'camera.service_gate',
  'camera.service_alley',
  'drone.launch',
  'hide.service_recess',
  'hide.maintenance_bay',
  'hide.transit_structure',
  'blend.delivery_activity',
  'blend.public_queue',
  'objective.medkits',
  'objective.manifest',
  'interaction.safehouse.wait',
  'interaction.safehouse.rest',
  'interaction.grounding.vending_coffee',
  'interaction.grounding.shrine',
  'proof.hero.approach',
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

const pointIsFinite = (point) =>
  Number.isFinite(point?.x) && Number.isFinite(point?.y);

const boundsAreFinite = (bounds) =>
  Number.isFinite(bounds?.left) &&
  Number.isFinite(bounds?.top) &&
  Number.isFinite(bounds?.right) &&
  Number.isFinite(bounds?.bottom) &&
  bounds.left < bounds.right &&
  bounds.top < bounds.bottom;

const sameNumber = (a, b) => Math.abs(a - b) <= EPSILON;

const samePoint = (a, b) =>
  pointIsFinite(a) && pointIsFinite(b) && sameNumber(a.x, b.x) && sameNumber(a.y, b.y);

const boundsTuple = (bounds) => [bounds.left, bounds.top, bounds.right, bounds.bottom];

const sameTuple = (a, b) =>
  a.length === b.length && a.every((value, index) => sameNumber(value, b[index]));

const pointInBounds = (point, bounds, padding = 0) =>
  point.x >= bounds.left - padding - EPSILON &&
  point.x <= bounds.right + padding + EPSILON &&
  point.y >= bounds.top - padding - EPSILON &&
  point.y <= bounds.bottom + padding + EPSILON;

const distancePointToBounds = (point, bounds) => {
  const dx = Math.max(bounds.left - point.x, 0, point.x - bounds.right);
  const dy = Math.max(bounds.top - point.y, 0, point.y - bounds.bottom);
  return Math.hypot(dx, dy);
};

const boundsOverlapWithArea = (a, b) =>
  Math.min(a.right, b.right) - Math.max(a.left, b.left) > EPSILON &&
  Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > EPSILON;

const segmentLength = ({ from, to }) => Math.hypot(to.x - from.x, to.y - from.y);

const uniqueIds = (items) => new Set(items.map(({ id }) => id)).size === items.length;

const errorResult = (errors, manifest) => ({
  valid: errors.length === 0,
  errors,
  summary: {
    walkableSurfaces: manifest?.walkableSurfaces?.length ?? 0,
    parcels: manifest?.parcels?.length ?? 0,
    fixtures: manifest?.fixtures?.length ?? 0,
    runtimePresence: manifest?.runtimePresence?.length ?? 0,
    anchors: manifest?.anchors?.length ?? 0,
    staticProbes: manifest?.probes?.static?.length ?? 0,
    dynamicProbes: manifest?.probes?.dynamic?.length ?? 0,
  },
});

export const loadReferenceNativePlan = (path) => {
  if (!existsSync(path)) throw new Error(`missing reference-native plan manifest: ${path}`);
  return JSON.parse(readFileSync(path, 'utf8'));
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

export const evaluateStaticProbe = (manifest, point) => {
  const district = manifest.coordinateSystem.bounds;
  if (!pointInBounds(point, district)) {
    return { verdict: 'rejected', ownerId: 'outside-district' };
  }

  if (samePoint(point, manifest.junction.point)) {
    return { verdict: 'walkable', ownerId: manifest.junction.id };
  }

  if (pointInBounds(point, manifest.gate.guardBooth.bounds)) {
    return { verdict: 'rejected', ownerId: manifest.gate.guardBooth.id };
  }

  const parcel = manifest.parcels.find(({ bounds }) => pointInBounds(point, bounds));
  if (parcel) return { verdict: 'rejected', ownerId: parcel.id };

  const ownershipZone = (manifest.probeOwnershipZones ?? []).find(({ bounds }) =>
    pointInBounds(point, bounds)
  );
  if (ownershipZone) return { verdict: 'walkable', ownerId: ownershipZone.ownerId };

  const surface = manifest.walkableSurfaces.find(({ bounds }) => pointInBounds(point, bounds));
  if (surface) return { verdict: 'walkable', ownerId: surface.id };

  return { verdict: 'rejected', ownerId: 'unlabelled-ground' };
};

const validateSurfaceAuthority = (manifest, errors) => {
  const surfaces = manifest.walkableSurfaces ?? [];
  if (surfaces.length !== EXPECTED_SURFACES.length || !uniqueIds(surfaces)) {
    errors.push('street skeleton drift: expected 14 unique named walkable surfaces');
    return;
  }

  for (let index = 0; index < EXPECTED_SURFACES.length; index += 1) {
    const [expectedId, expectedBounds, expectedWidth] = EXPECTED_SURFACES[index];
    const actual = surfaces[index];
    if (
      actual?.id !== expectedId ||
      !boundsAreFinite(actual?.bounds) ||
      !sameTuple(boundsTuple(actual.bounds), expectedBounds) ||
      (actual.width ?? null) !== expectedWidth
    ) {
      errors.push(`street skeleton drift: ${expectedId}`);
    }
  }
};

const validateParcelAuthority = (manifest, errors) => {
  const parcels = manifest.parcels ?? [];
  if (parcels.length !== 27 || !uniqueIds(parcels)) {
    errors.push('parcel authority drift: expected 27 unique parcel identities');
  }
  if (parcels.map(({ id }) => id).join('|') !== EXPECTED_PARCEL_IDS.join('|')) {
    errors.push('parcel authority drift: canonical parcel ID order changed');
  }

  for (let index = 0; index < EXPECTED_PARCELS.length; index += 1) {
    const [expectedId, expectedBounds, expectedFloors] = EXPECTED_PARCELS[index];
    const parcel = parcels[index];
    if (parcel?.id !== expectedId ||
        !boundsAreFinite(parcel?.bounds) ||
        !sameTuple(boundsTuple(parcel.bounds), expectedBounds) ||
        parcel?.floors !== expectedFloors) {
      errors.push(`parcel authority drift: ${expectedId}`);
    }
  }

  const district = manifest.coordinateSystem?.bounds;
  for (const parcel of parcels) {
    if (!boundsAreFinite(parcel.bounds)) {
      errors.push(`parcel ${parcel.id} has invalid bounds`);
      continue;
    }
    if (
      !pointInBounds({ x: parcel.bounds.left, y: parcel.bounds.top }, district) ||
      !pointInBounds({ x: parcel.bounds.right, y: parcel.bounds.bottom }, district)
    ) {
      errors.push(`parcel ${parcel.id} leaves district bounds`);
    }
    if (!Number.isInteger(parcel.floors) || parcel.floors < 1 || parcel.floors > 10) {
      errors.push(`parcel ${parcel.id} has invalid floor count`);
    }
    if (parcel.depthOwner !== parcel.id || parcel.mergedWallOwner !== false) {
      errors.push(`parcel ${parcel.id} lost independent depth ownership`);
    }
  }

  for (let first = 0; first < parcels.length; first += 1) {
    for (let second = first + 1; second < parcels.length; second += 1) {
      if (boundsOverlapWithArea(parcels[first].bounds, parcels[second].bounds)) {
        errors.push(`parcel overlap: ${parcels[first].id} intersects ${parcels[second].id}`);
      }
    }
  }

  const towers = parcels.filter(({ floors }) => floors > 7);
  if (towers.length !== 1 || towers[0]?.id !== 'hidzu.landmark' || towers[0]?.floors !== 10) {
    errors.push('height rhythm drift: hidzu.landmark must be the only mass above seven floors');
  }
  const nextTallest = Math.max(...parcels.filter(({ id }) => id !== 'hidzu.landmark').map(({ floors }) => floors));
  if (10 - nextTallest < 2) {
    errors.push('height rhythm drift: landmark must lead by at least two floors');
  }
};

const validateGateAuthority = (manifest, errors) => {
  const barrier = manifest.gate?.barrier;
  if (
    barrier?.id !== 'gate.hidzu.public' ||
    !samePoint(barrier?.segment?.from, { x: 21.5, y: 15.8 }) ||
    !samePoint(barrier?.segment?.to, { x: 24.5, y: 15.8 }) ||
    barrier?.closedCollision !== true ||
    barrier?.openCollision !== false
  ) {
    errors.push('barrier drift: gate.hidzu.public must span the controlled road at y=15.8');
  }
  if (!sameNumber(segmentLength(manifest.gate?.sightCorridor ?? { from: {}, to: {} }), 6.5)) {
    errors.push('gate sight corridor drift: expected exact 6.5-unit glance line');
  }
  if (manifest.gate?.restrictedSpaceStarts !== 'north-of-barrier') {
    errors.push('restricted-space drift: private space must start north of the barrier');
  }
  if (!boundsAreFinite(manifest.gate?.guardBooth?.bounds)) {
    errors.push('gate guard booth has invalid bounds');
  }
  if ((manifest.gate?.beacons ?? []).length !== 2 || (manifest.gate?.frontageFence ?? []).length !== 3) {
    errors.push('gate staging drift: expected two beacons and three fence segments');
  }
};

const validateAnchorClearance = (manifest, errors) => {
  const anchors = manifest.anchors ?? [];
  if (anchors.length !== 29 || !uniqueIds(anchors)) {
    errors.push('anchor authority drift: expected 29 unique semantic anchors');
  }
  if (anchors.map(({ id }) => id).join('|') !== EXPECTED_ANCHOR_IDS.join('|')) {
    errors.push('anchor authority drift: canonical anchor ID order changed');
  }

  const fixtureById = new Map((manifest.fixtures ?? []).map((fixture) => [fixture.id, fixture]));
  for (const anchor of anchors) {
    if (!pointIsFinite(anchor.point) || anchor.clearanceRadius !== 0.32) {
      errors.push(`anchor clearance drift: ${anchor.id} must retain a finite point and 0.32 radius`);
      continue;
    }
    if (!pointInBounds(anchor.point, manifest.coordinateSystem.bounds)) {
      errors.push(`anchor clearance: ${anchor.id} leaves district bounds`);
    }
    for (const parcel of manifest.parcels ?? []) {
      if (distancePointToBounds(anchor.point, parcel.bounds) < anchor.clearanceRadius - EPSILON) {
        errors.push(`anchor clearance: ${anchor.id} intersects parcel ${parcel.id}`);
      }
    }
    for (const fixture of manifest.fixtures ?? []) {
      if (fixture.id === anchor.ownFixture) continue;
      const bounds = fixtureBounds(fixture);
      if (bounds && distancePointToBounds(anchor.point, bounds) < anchor.clearanceRadius - EPSILON) {
        errors.push(`anchor clearance: ${anchor.id} intersects fixture ${fixture.id}`);
      }
    }
    if (anchor.ownFixture && !fixtureById.has(anchor.ownFixture)) {
      errors.push(`anchor ${anchor.id} names missing own fixture ${anchor.ownFixture}`);
    }
  }
};

const validateFixtures = (manifest, errors) => {
  const fixtures = manifest.fixtures ?? [];
  if (fixtures.length !== 5 || !uniqueIds(fixtures)) {
    errors.push('fixture authority drift: expected shelter, café, and three terminals');
  }
  for (const fixture of fixtures) {
    const bounds = fixtureBounds(fixture);
    if (!boundsAreFinite(bounds)) errors.push(`fixture ${fixture.id} has invalid bounds`);
  }
  if ((manifest.runtimePresence ?? []).length !== 7 || !uniqueIds(manifest.runtimePresence ?? [])) {
    errors.push('presence authority drift: expected seven authored runtime slots');
  }
  if (manifest.populationPolicy?.randomAmbientAllocation !== 'prohibited') {
    errors.push('population policy drift: random ambient allocation must remain prohibited');
  }
  if (manifest.populationPolicy?.peopleBakedIntoPlates !== false) {
    errors.push('population policy drift: people may not be baked into plates');
  }
};

const validateCamera = (manifest, errors) => {
  const camera = manifest.camera;
  if (
    camera?.family?.viewport?.width !== 1440 ||
    camera?.family?.viewport?.height !== 900 ||
    camera?.family?.projection !== 'orthographic-isometric' ||
    camera?.family?.azimuthDegrees !== 45 ||
    camera?.family?.elevationDegrees !== 30
  ) {
    errors.push('camera family drift: expected 1440x900 orthographic 45/30');
  }
  if (camera?.inheritedTargetAllowed !== false || !samePoint(camera?.retiredTarget, { x: 29, y: 22 })) {
    errors.push('camera authority drift: old target must remain retired');
  }
  if (
    camera?.derivation?.status !== 'frozen-requester-approved-greybox' ||
    camera?.derivation?.frozen !== true ||
    camera?.derivation?.approvedAt !== '2026-08-13' ||
    !samePoint(camera?.derivation?.targetLayout, { x: 21.177121, y: 17.126983, z: 1.621967 }) ||
    camera?.derivation?.orthographicScale !== 25.687085
  ) {
    errors.push('camera derivation drift: expected requester-approved v6 target/scale freeze');
  }
  if ((camera?.compositionFacts ?? []).length !== 6 || camera?.maximumForegroundRoofFraction !== 0.18) {
    errors.push('camera composition drift: required fact boxes or roof cap changed');
  }
};

export const validateDynamicAccess = (manifest) => {
  const errors = [];
  const dynamic = manifest.probes?.dynamic ?? [];
  const byId = new Map(dynamic.map((probe) => [probe.id, probe]));
  const barrier = manifest.gate?.barrier?.segment;

  const closed = byId.get('gate.closed-direct-blocks');
  if (
    closed?.gateState !== 'closed' ||
    !samePoint(closed?.from, { x: 23, y: 17 }) ||
    !samePoint(closed?.to, { x: 23, y: 14 }) ||
    !(closed.from.y > barrier.from.y && closed.to.y < barrier.from.y) ||
    closed.expected !== 'blocked-south-of-15.8'
  ) {
    errors.push('dynamic probe gate.closed-direct-blocks drifted');
  }

  const open = byId.get('gate.open-direct-crosses');
  if (
    open?.gateState !== 'open' ||
    !samePoint(open?.from, closed?.from) ||
    !samePoint(open?.to, closed?.to) ||
    open?.expected !== 'crosses-into-hidzu-private'
  ) {
    errors.push('dynamic probe gate.open-direct-crosses drifted');
  }

  const bypass = byId.get('gate.closed-sneak-bypasses');
  const expectedVia = ['space.gate-public-apron', 'route.sneak-seam-a', 'route.sneak-seam-b'];
  const surfaceById = new Map(manifest.walkableSurfaces.map((surface) => [surface.id, surface]));
  if (
    bypass?.gateState !== 'closed' ||
    bypass?.toAnchor !== 'entrance.logistics.service' ||
    bypass?.via?.join('|') !== expectedVia.join('|') ||
    bypass?.expected !== 'reachable-without-barrier-crossing'
  ) {
    errors.push('dynamic probe gate.closed-sneak-bypasses drifted');
  } else {
    const via = bypass.via.map((id) => surfaceById.get(id));
    if (via.some((surface) => !surface)) {
      errors.push('closed-gate bypass references a missing surface');
    } else {
      for (let index = 0; index < via.length - 1; index += 1) {
        const first = via[index].bounds;
        const second = via[index + 1].bounds;
        const touches =
          Math.min(first.right, second.right) - Math.max(first.left, second.left) >= -EPSILON &&
          Math.min(first.bottom, second.bottom) - Math.max(first.top, second.top) >= -EPSILON;
        if (!touches) errors.push(`closed-gate bypass disconnects at ${via[index].id}`);
      }
    }
    const serviceEntry = manifest.anchors.find(({ id }) => id === bypass.toAnchor);
    if (!serviceEntry || !pointInBounds(serviceEntry.point, surfaceById.get('route.sneak-seam-b').bounds)) {
      errors.push('closed-gate bypass does not reach entrance.logistics.service');
    }
  }

  const restart = byId.get('restart-restores-closed-gate-and-spawn');
  if (
    restart?.event !== 'restart-attempt' ||
    restart?.expectedGateState !== 'closed' ||
    restart?.expectedSpawnAnchor !== 'safehouse.spawn' ||
    restart?.expected !== 'static-and-dynamic-verdicts-restored'
  ) {
    errors.push('dynamic probe restart-restores-closed-gate-and-spawn drifted');
  }

  return { valid: errors.length === 0, errors };
};

const validateProbes = (manifest, errors) => {
  const probes = manifest.probes;
  if (probes?.clearanceRadius !== 0.32) errors.push('probe clearance drift: expected 0.32');
  if (
    probes?.status !== 'frozen-requester-approved-greybox' ||
    probes?.approvedAt !== '2026-08-13' ||
    probes?.baselineRawHeroSha256 !== 'ddf5a224da0eec2fe8af5b1c0bf2f7ca8f5e618080ef1d63b4a18c4c72aa7369'
  ) {
    errors.push('probe authority drift: expected requester-approved 22+4 v6 fixture');
  }
  if ((probes?.static ?? []).length !== 22) errors.push('probe authority drift: expected 22 static probes');
  if ((probes?.dynamic ?? []).length !== 4) errors.push('probe authority drift: expected four dynamic probes');

  for (let index = 0; index < (probes?.static ?? []).length; index += 1) {
    const probe = probes.static[index];
    if (probe.number !== index + 1 || !pointIsFinite(probe.point)) {
      errors.push(`static probe ${index + 1} has invalid number or point`);
      continue;
    }
    const actual = evaluateStaticProbe(manifest, probe.point);
    if (actual.verdict !== probe.expected?.verdict || actual.ownerId !== probe.expected?.ownerId) {
      errors.push(
        `static probe ${probe.number} drift: expected ${probe.expected?.verdict}/${probe.expected?.ownerId}, got ${actual.verdict}/${actual.ownerId}`
      );
    }
  }

  errors.push(...validateDynamicAccess(manifest).errors);
};

export const validateReferenceNativePlan = (manifest) => {
  const errors = [];
  if (manifest?.schemaVersion !== 6) errors.push('schemaVersion must be 6');
  if (manifest?.id !== EXPECTED_ID) errors.push(`manifest ID must be ${EXPECTED_ID}`);
  if (manifest?.ticket !== 'GET-205') errors.push('ticket must be GET-205');
  if (manifest?.decision !== 'GDR-ART-019' || manifest?.openDecision !== null) {
    errors.push('decision authority drift: expected resolved GDR-ART-019 layout authority');
  }
  const outerDistrict = manifest?.coordinateSystem?.bounds;
  if (
    !boundsAreFinite(manifest?.coordinateSystem?.bounds) ||
    !sameTuple(boundsTuple(manifest.coordinateSystem.bounds), [-3, 0, 44, 38]) ||
    manifest.coordinateSystem?.unitMeters !== 3
  ) {
    errors.push('coordinate authority drift: expected amended -3..44 by 0..38 at 3m per unit');
  }
  if (
    manifest?.stage !== 'source-facade-hero' ||
    manifest?.approval?.dimensionedPlan !== 'approved-requester-2026-08-13' ||
    manifest?.approval?.greybox !== 'approved-requester-2026-08-13' ||
    manifest?.approval?.facades !== 'authorized-after-layout-closure-commit' ||
    manifest?.runtimeIdentity?.published !== false ||
    manifest?.gates?.blenderGeometryAllowed !== true ||
    manifest?.gates?.blenderGeometryScope !== 'source-derived-v6-hero-only' ||
    manifest?.gates?.runtimeMutationAllowed !== false ||
    manifest?.gates?.facadeAuthoringAllowed !== true ||
    manifest?.gates?.lookDevelopmentAllowed !== true ||
    manifest?.gates?.stateBakeAllowed !== false ||
    manifest?.gates?.publicationAllowed !== false
  ) {
    errors.push('gate drift: only source-derived v6 hero work may proceed after layout closure');
  }

  validateSurfaceAuthority(manifest, errors);
  validateParcelAuthority(manifest, errors);
  validateGateAuthority(manifest, errors);
  validateFixtures(manifest, errors);
  validateAnchorClearance(manifest, errors);
  validateCamera(manifest, errors);
  validateProbes(manifest, errors);
  const projectionPreflight = evaluateReferenceNativeProjectionPreflight(manifest);
  errors.push(...projectionPreflight.errors);

  return errorResult(errors, manifest);
};

const isDirectRun = () => {
  const ownPath = fileURLToPath(import.meta.url);
  return process.argv[1] && resolve(process.argv[1]) === ownPath;
};

const parseArgs = (args) => {
  const values = { manifest: null, report: null };
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === '--manifest') values.manifest = args[index + 1];
    if (args[index] === '--report') values.report = args[index + 1];
  }
  return values;
};

if (isDirectRun()) {
  const repositoryRoot = resolve(import.meta.dirname, '../..');
  const args = parseArgs(process.argv.slice(2));
  const manifestPath = resolve(
    repositoryRoot,
    args.manifest ?? 'art/blender/get205/manifests/reference-native-v6.json'
  );
  const manifest = loadReferenceNativePlan(manifestPath);
  const result = validateReferenceNativePlan(manifest);
  const report = {
    schemaVersion: 1,
    id: 'get205-reference-native-v6-plan-validation',
    ticket: 'GET-205',
    manifest: manifest.id,
    valid: result.valid,
    errors: result.errors,
    summary: result.summary,
    gates: {
      dimensionedPlan: manifest.approval.dimensionedPlan,
      greybox: manifest.approval.greybox,
      blenderGeometryAllowed: manifest.gates.blenderGeometryAllowed,
      runtimeMutationAllowed: manifest.gates.runtimeMutationAllowed
    }
  };
  const json = `${JSON.stringify(report, null, 2)}\n`;
  if (args.report) writeFileSync(resolve(repositoryRoot, args.report), json);
  process.stdout.write(json);
  if (!result.valid) process.exitCode = 1;
}
