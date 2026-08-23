const SQRT_TWO = Math.sqrt(2);
const COMPOSITION_TOLERANCE = 0.015;
const ROOF_CAP_LAYOUT_HEIGHT = 0.28 / 3;
const EPSILON = 1e-9;

const centre = (bounds) => ({
  x: (bounds.left + bounds.right) / 2,
  y: (bounds.top + bounds.bottom) / 2,
});

const evidencePoints = (manifest) => {
  const fixtureById = new Map(manifest.fixtures.map((fixture) => [fixture.id, fixture]));
  const parcelById = new Map(manifest.parcels.map((parcel) => [parcel.id, parcel]));
  const sneak = manifest.walkableSurfaces.find(({ id }) => id === 'route.sneak-seam-a');
  const cafe = fixtureById.get('fixture.cafe-terrace').bounds;
  const transit = fixtureById.get('fixture.transit-shelter').bounds;
  const landmark = parcelById.get('hidzu.landmark');
  return new Map([
    ['junction', { ...manifest.junction.point, z: 0 }],
    ['cafe', { x: cafe.left + 0.9, y: cafe.top + 0.1, z: 0.6 }],
    ['transit', { x: transit.right, y: transit.bottom, z: 0 }],
    ['barrier', { ...manifest.gate.barrier.segment.to, z: 0.9 }],
    ['hidzu-crown', { ...centre(landmark.bounds), z: landmark.floors - 0.8 }],
    ['sneak-mouth', { x: sneak.bounds.right - 2.2, y: sneak.bounds.bottom - 0.3, z: 0 }],
  ]);
};

export const projectReferenceNativePoint = (point, candidate, viewport) => {
  const elevation = candidate.elevationDegrees * Math.PI / 180;
  const aspect = viewport.width / viewport.height;
  const horizontal = ((point.x - candidate.targetLayout.x) -
    (point.y - candidate.targetLayout.y)) / SQRT_TWO;
  const vertical =
    (-Math.sin(elevation) / SQRT_TWO) * (point.x - candidate.targetLayout.x) +
    (-Math.sin(elevation) / SQRT_TWO) * (point.y - candidate.targetLayout.y) +
    Math.cos(elevation) * (point.z - candidate.targetLayout.z);
  return {
    x: 0.5 + horizontal / (candidate.orthographicScale * aspect),
    y: 0.5 - vertical / candidate.orthographicScale,
  };
};

const outsideDistance = (position, box) => ({
  x: Math.max(box.left - position.x, 0, position.x - box.right),
  y: Math.max(box.top - position.y, 0, position.y - box.bottom),
});

const scoreCandidate = (manifest, candidate) => {
  const points = evidencePoints(manifest);
  let score = 0;
  for (const fact of manifest.camera.compositionFacts) {
    const position = projectReferenceNativePoint(
      points.get(fact.id),
      candidate,
      manifest.camera.family.viewport
    );
    const distance = outsideDistance(position, fact.normalizedBox);
    const boxCentre = centre(fact.normalizedBox);
    score += 1_000_000 * (distance.x ** 2 + distance.y ** 2);
    score += (position.x - boxCentre.x) ** 2 + (position.y - boxCentre.y) ** 2;
  }
  score += 6 * candidate.orthographicScale ** 2;
  return score;
};

export const solveReferenceNativeCamera = (manifest) => {
  const viewport = manifest.camera.family.viewport;
  const failed = manifest.camera.derivation.failedGreyboxTargetLayout;
  const amendment = manifest.camera.derivation.northwardTargetAmendment;
  const frozenTarget = manifest.camera.derivation.targetLayout;
  const frozenScale = manifest.camera.derivation.orthographicScale;
  const isFrozen = manifest.camera.derivation.status === 'frozen-requester-approved-greybox' &&
    manifest.camera.derivation.frozen === true &&
    frozenTarget && Number.isFinite(frozenScale);
  const minimumY = failed.y - amendment.maximum;
  const maximumY = failed.y - amendment.minimum;
  const candidate = {
    targetLayout: isFrozen ? structuredClone(frozenTarget) : {
      x: failed.x,
      y: maximumY,
      z: failed.z,
    },
    orthographicScale: isFrozen
      ? frozenScale
      : manifest.camera.derivation.failedGreyboxOrthographicScale,
    azimuthDegrees: manifest.camera.family.azimuthDegrees,
    elevationDegrees: manifest.camera.family.elevationDegrees,
  };
  const steps = { x: 4, y: 0.5, z: 2, orthographicScale: 5 };
  for (let pass = 0; !isFrozen && pass < 30; pass += 1) {
    for (const key of ['x', 'y', 'z', 'orthographicScale']) {
      let bestValue = key === 'orthographicScale'
        ? candidate.orthographicScale
        : candidate.targetLayout[key];
      let bestScore = scoreCandidate(manifest, candidate);
      for (let sample = -40; sample <= 40; sample += 1) {
        const value = bestValue + steps[key] * sample / 40;
        if (key === 'orthographicScale' && value <= 0) continue;
        if (key === 'y' && (value < minimumY || value > maximumY)) continue;
        const trial = structuredClone(candidate);
        if (key === 'orthographicScale') trial.orthographicScale = value;
        else trial.targetLayout[key] = value;
        const trialScore = scoreCandidate(manifest, trial);
        if (trialScore < bestScore) {
          bestScore = trialScore;
          bestValue = value;
        }
      }
      if (key === 'orthographicScale') candidate.orthographicScale = bestValue;
      else candidate.targetLayout[key] = bestValue;
    }
    for (const key of Object.keys(steps)) steps[key] *= 0.6;
  }

  const points = evidencePoints(manifest);
  const facts = manifest.camera.compositionFacts.map((fact) => {
    const position = projectReferenceNativePoint(points.get(fact.id), candidate, viewport);
    const distance = outsideDistance(position, fact.normalizedBox);
    return {
      id: fact.id,
      source: fact.source,
      evidencePoint: points.get(fact.id),
      normalizedPosition: {
        x: Number(position.x.toFixed(6)),
        y: Number(position.y.toFixed(6)),
      },
      requiredBox: fact.normalizedBox,
      tolerance: COMPOSITION_TOLERANCE,
      inside: distance.x <= COMPOSITION_TOLERANCE && distance.y <= COMPOSITION_TOLERANCE,
    };
  });
  const northwardTargetDelta = failed.y - candidate.targetLayout.y;
  return {
    schemaVersion: 2,
    id: isFrozen
      ? 'get205-reference-native-v6-camera-baseline'
      : 'get205-reference-native-v6-camera-candidate',
    status: isFrozen
      ? 'frozen-requester-approved-greybox'
      : 'provisional-requester-greybox-candidate',
    valid: facts.every(({ inside }) => inside) &&
      northwardTargetDelta >= amendment.minimum - EPSILON &&
      northwardTargetDelta <= amendment.maximum + EPSILON,
    frozen: isFrozen,
    viewport,
    projection: manifest.camera.family.projection,
    azimuthDegrees: candidate.azimuthDegrees,
    elevationDegrees: candidate.elevationDegrees,
    targetLayout: Object.fromEntries(
      Object.entries(candidate.targetLayout).map(([key, value]) => [key, Number(value.toFixed(6))])
    ),
    northwardTargetDelta: Number(northwardTargetDelta.toFixed(6)),
    orthographicScale: Number(candidate.orthographicScale.toFixed(6)),
    horizontalMirror: true,
    retiredTargetUsed: false,
    facts,
  };
};

const polygonArea = (points) => Math.abs(points.reduce((area, point, index) => {
  const next = points[(index + 1) % points.length];
  return area + point.x * next.y - next.x * point.y;
}, 0)) / 2;

const orientation = (a, b, c) =>
  (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);

const pointOnSegment = (point, a, b) =>
  Math.abs(orientation(a, b, point)) <= EPSILON &&
  point.x >= Math.min(a.x, b.x) - EPSILON &&
  point.x <= Math.max(a.x, b.x) + EPSILON &&
  point.y >= Math.min(a.y, b.y) - EPSILON &&
  point.y <= Math.max(a.y, b.y) + EPSILON;

const pointInPolygon = (point, polygon) => {
  let inside = false;
  for (let first = 0, second = polygon.length - 1; first < polygon.length; second = first++) {
    const a = polygon[first];
    const b = polygon[second];
    if (pointOnSegment(point, a, b)) return true;
    const crosses = (a.y > point.y) !== (b.y > point.y) &&
      point.x < (b.x - a.x) * (point.y - a.y) / (b.y - a.y) + a.x;
    if (crosses) inside = !inside;
  }
  return inside;
};

const segmentsIntersect = (a, b, c, d) => {
  const abC = orientation(a, b, c);
  const abD = orientation(a, b, d);
  const cdA = orientation(c, d, a);
  const cdB = orientation(c, d, b);
  if (((abC > EPSILON && abD < -EPSILON) || (abC < -EPSILON && abD > EPSILON)) &&
      ((cdA > EPSILON && cdB < -EPSILON) || (cdA < -EPSILON && cdB > EPSILON))) {
    return true;
  }
  return pointOnSegment(c, a, b) || pointOnSegment(d, a, b) ||
    pointOnSegment(a, c, d) || pointOnSegment(b, c, d);
};

const rectanglePolygon = (bounds) => [
  { x: bounds.left, y: bounds.top },
  { x: bounds.right, y: bounds.top },
  { x: bounds.right, y: bounds.bottom },
  { x: bounds.left, y: bounds.bottom },
];

export const rectangleIntersectsReferenceNativeWedge = (bounds, polygon) => {
  const rectangle = rectanglePolygon(bounds);
  const strictPointInPolygon = (point, candidate) =>
    pointInPolygon(point, candidate) && !candidate.some((vertex, index) =>
      pointOnSegment(point, vertex, candidate[(index + 1) % candidate.length])
    );
  if (rectangle.some((point) => strictPointInPolygon(point, polygon)) ||
      polygon.some((point) => strictPointInPolygon(point, rectangle))) return true;
  for (let first = 0; first < rectangle.length; first += 1) {
    const a = rectangle[first];
    const b = rectangle[(first + 1) % rectangle.length];
    for (let second = 0; second < polygon.length; second += 1) {
      const c = polygon[second];
      const d = polygon[(second + 1) % polygon.length];
      const abC = orientation(a, b, c);
      const abD = orientation(a, b, d);
      const cdA = orientation(c, d, a);
      const cdB = orientation(c, d, b);
      if (((abC > EPSILON && abD < -EPSILON) || (abC < -EPSILON && abD > EPSILON)) &&
          ((cdA > EPSILON && cdB < -EPSILON) || (cdA < -EPSILON && cdB > EPSILON))) {
        return true;
      }
    }
  }
  return false;
};

const clipSegmentToBounds = (segment, bounds) => {
  const dx = segment.to.x - segment.from.x;
  const dy = segment.to.y - segment.from.y;
  let minimum = 0;
  let maximum = 1;
  for (const [origin, delta, lower, upper] of [
    [segment.from.x, dx, bounds.left, bounds.right],
    [segment.from.y, dy, bounds.top, bounds.bottom],
  ]) {
    if (Math.abs(delta) <= EPSILON) {
      if (origin < lower - EPSILON || origin > upper + EPSILON) return null;
      continue;
    }
    const first = (lower - origin) / delta;
    const second = (upper - origin) / delta;
    minimum = Math.max(minimum, Math.min(first, second));
    maximum = Math.min(maximum, Math.max(first, second));
    if (maximum < minimum) return null;
  }
  return { minimum, maximum };
};

export const segmentHasPositiveReferenceNativeOverlap = (segment, bounds) => {
  const clipped = clipSegmentToBounds(segment, bounds);
  if (!clipped) return false;
  const length = Math.hypot(segment.to.x - segment.from.x, segment.to.y - segment.from.y);
  return (clipped.maximum - clipped.minimum) * length > EPSILON;
};

const projectedPolygonPixels = (polygon, camera, viewport, z = 0) => {
  const projected = polygon.map((point) => projectReferenceNativePoint({ ...point, z }, camera, viewport));
  return polygonArea(projected) * viewport.width * viewport.height;
};

const projectedCuboidBounds = (parcel, camera, viewport) => {
  const zTop = parcel.floors + ROOF_CAP_LAYOUT_HEIGHT;
  const points = [];
  for (const z of [0, zTop]) {
    for (const point of rectanglePolygon(parcel.bounds)) {
      points.push(projectReferenceNativePoint({ ...point, z }, camera, viewport));
    }
  }
  return {
    left: Math.min(...points.map(({ x }) => x)),
    top: Math.min(...points.map(({ y }) => y)),
    right: Math.max(...points.map(({ x }) => x)),
    bottom: Math.max(...points.map(({ y }) => y)),
  };
};

export const evaluateReferenceNativeRoofBand = (roofBoxes, limit = 0.18) => {
  const spans = roofBoxes.map(({ id, top, bottom }) => ({
    id,
    frameHeightFraction: bottom - top,
  }));
  const maximumParcelFrameHeightFraction = spans.length
    ? Math.max(...spans.map(({ frameHeightFraction }) => frameHeightFraction))
    : 0;
  const unionFrameHeightFraction = spans.length
    ? Math.max(...roofBoxes.map(({ bottom }) => bottom)) -
      Math.min(...roofBoxes.map(({ top }) => top)
    )
    : 0;
  return {
    maximumParcelFrameHeightFraction: Number(maximumParcelFrameHeightFraction.toFixed(6)),
    unionFrameHeightFraction: Number(unionFrameHeightFraction.toFixed(6)),
    limit,
    parcels: spans.map(({ id, frameHeightFraction }) => ({
      id,
      frameHeightFraction: Number(frameHeightFraction.toFixed(6)),
    })),
    pass: maximumParcelFrameHeightFraction <= limit,
  };
};

export const evaluateReferenceNativeProjectionPreflight = (
  manifest,
  camera = solveReferenceNativeCamera(manifest)
) => {
  const errors = [];
  const config = manifest.projectionPreflight;
  const expectedWedgeFloors = new Map([
    ['transit-apron', 1],
    ['cafe-patio', 1],
    ['sneak-mouth', 1],
  ]);
  for (const wedge of config.visibilityWedges ?? []) {
    if (wedge.maximumIntersectingFloors !== expectedWedgeFloors.get(wedge.id)) {
      errors.push(`foreground projection preflight: ${wedge.id} floor cap drift`);
    }
  }
  const viewport = manifest.camera.family.viewport;
  const parcelById = new Map(manifest.parcels.map((parcel) => [parcel.id, parcel]));
  const foregroundDrift = [];
  for (const id of config.foregroundParcelIds) {
    const parcel = parcelById.get(id);
    if (!parcel || parcel.floors > config.maximumForegroundFloors) foregroundDrift.push(id);
  }
  if (foregroundDrift.length) {
    errors.push(`foreground projection preflight: parcel cap drift (${foregroundDrift.join(', ')})`);
  }
  if (config.maximumRoofPropHeight > 0.5) {
    errors.push('foreground projection preflight: roof props exceed 0.5u');
  }

  const roofBoxes = config.roofBandParcelIds.map((id) => {
    const parcel = parcelById.get(id);
    if (!parcel) return { id, top: Number.NEGATIVE_INFINITY, bottom: Number.POSITIVE_INFINITY };
    const z = parcel.floors + ROOF_CAP_LAYOUT_HEIGHT;
    const projected = rectanglePolygon(parcel.bounds).map((point) =>
      projectReferenceNativePoint({ ...point, z }, camera, viewport)
    );
    return {
      id,
      top: Math.min(...projected.map(({ y }) => y)),
      bottom: Math.max(...projected.map(({ y }) => y)),
    };
  });
  const roofGate = evaluateReferenceNativeRoofBand(
    roofBoxes,
    manifest.greyboxContract.maximumForegroundRoofFrameHeightFraction
  );
  if (!roofGate.pass) errors.push('foreground projection preflight: roof band exceeds 0.18H');

  const displaced = config.displacedSafehouseParcelIds.map((id) => {
    const parcel = parcelById.get(id);
    const bounds = parcel ? projectedCuboidBounds(parcel, camera, viewport) : null;
    return {
      id,
      projectedBounds: bounds,
      clearOfLowerBand: Boolean(bounds && bounds.bottom <= config.lowerBandTop + EPSILON),
    };
  });
  if (displaced.some(({ clearOfLowerBand }) => !clearOfLowerBand)) {
    errors.push('foreground projection preflight: displaced safehouse mass remains in lower band');
  }

  const gateName = new Map([
    ['transit-apron', 'transitApron'],
    ['cafe-patio', 'cafePatio'],
    ['sneak-mouth', 'sneakMouth'],
  ]);
  const wedgeGates = {};
  for (const wedge of config.visibilityWedges) {
    const parcelOccluders = manifest.parcels
      .filter((parcel) => parcel.floors > wedge.maximumIntersectingFloors &&
        rectangleIntersectsReferenceNativeWedge(parcel.bounds, wedge.polygon))
      .map(({ id, floors }) => ({ id, floors, kind: 'parcel' }));
    const fixtureOccluders = (manifest.projectionPreflight.fixtureOccluders ?? [])
      .filter((fixture) => fixture.heightFloors > wedge.maximumIntersectingFloors &&
        rectangleIntersectsReferenceNativeWedge(fixture.bounds, wedge.polygon))
      .map(({ id, heightFloors }) => ({ id, floors: heightFloors, kind: 'fixture' }));
    const backdropOccluders = (manifest.perimeterBackdrop ?? [])
      .filter((backdrop) => backdrop.floors > wedge.maximumIntersectingFloors &&
        rectangleIntersectsReferenceNativeWedge(backdrop.bounds, wedge.polygon))
      .map(({ id, floors }) => ({ id, floors, kind: 'backdrop' }));
    const wedgeBounds = {
      left: Math.min(...wedge.polygon.map(({ x }) => x)),
      top: Math.min(...wedge.polygon.map(({ y }) => y)),
      right: Math.max(...wedge.polygon.map(({ x }) => x)),
      bottom: Math.max(...wedge.polygon.map(({ y }) => y)),
    };
    const fenceOccluders = wedge.includeFenceCollision === true
      ? (manifest.gate?.frontageFence ?? [])
        .filter((segment) => segmentHasPositiveReferenceNativeOverlap(segment, wedgeBounds))
        .map((_, index) => ({ id: `gate.frontage-fence.${index + 1}`, floors: 2, kind: 'fence' }))
      : [];
    const occluders = [...parcelOccluders, ...fixtureOccluders, ...backdropOccluders, ...fenceOccluders];
    const projectedPixels = projectedPolygonPixels(wedge.targetPolygon, camera, viewport);
    const pass = occluders.length === 0 && projectedPixels >= wedge.minimumProjectedPixels;
    wedgeGates[gateName.get(wedge.id)] = {
      projectedPixels: Math.round(projectedPixels),
      minimumProjectedPixels: wedge.minimumProjectedPixels,
      maximumIntersectingFloors: wedge.maximumIntersectingFloors,
      occluders,
      pass,
    };
    if (!pass) {
      errors.push(
        `foreground projection preflight: ${wedge.id} failed ` +
        `(pixels ${Math.round(projectedPixels)}, occluders ${occluders.map(({ id }) => id).join(', ') || 'none'})`
      );
    }
  }

  const failed = manifest.camera.derivation.failedGreyboxTargetLayout;
  const northwardTargetDelta = failed.y - camera.targetLayout.y;
  const amendment = manifest.camera.derivation.northwardTargetAmendment;
  const cameraPass = camera.valid &&
    northwardTargetDelta >= amendment.minimum - EPSILON &&
    northwardTargetDelta <= amendment.maximum + EPSILON;
  if (!cameraPass) errors.push('foreground projection preflight: camera target missed northward amendment');

  const gates = {
    foregroundRoofBand: roofGate,
    ...wedgeGates,
  };
  return {
    schemaVersion: 1,
    id: 'get205-reference-native-v6-projection-preflight',
    ticket: 'GET-205',
    valid: errors.length === 0,
    renderAuthorized: errors.length === 0,
    errors,
    camera: {
      valid: cameraPass,
      targetLayout: camera.targetLayout,
      orthographicScale: camera.orthographicScale,
      northwardTargetDelta: Number(northwardTargetDelta.toFixed(6)),
      requiredDelta: amendment,
    },
    foreground: {
      maximumFloors: config.maximumForegroundFloors,
      maximumRoofPropHeight: config.maximumRoofPropHeight,
      cappedParcelIds: config.foregroundParcelIds,
      displacedSafehouse: displaced,
    },
    gates,
  };
};
