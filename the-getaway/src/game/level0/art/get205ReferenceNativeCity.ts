/**
 * GET-205 reference-native city: translates the frozen v6 manifest
 * (art/blender/get205/manifests/reference-native-v6.json) into the Level 0
 * layout contract. Gameplay ids are preserved 1:1 with the v4 city so
 * missions, NPCs, and persistence keep working; geometry, walkable surfaces,
 * anchors, and registration all come from the v6 authorities.
 *
 * Walkability is authored-surface based: only the manifest's walkable
 * surfaces are traversable, so the perimeter ring buildings outside the
 * district bounds need no collision footprints here (nothing outside the
 * surfaces is walkable at all). Their measured footprints live in
 * reference-native-v6-footprints.json for map/minimap consumers.
 */
import manifestJson from '../../../../../art/blender/get205/manifests/reference-native-v6.json';
import footprintsJson from '../../../../../art/blender/get205/manifests/reference-native-v6-footprints.json';
import { isPointWalkableWithClearance } from '../layout/validator';
import type {
  Level0Anchor,
  Level0AnchorKind,
  Level0BuildingFootprint,
  Level0LayoutContract,
  Level0SurfaceKind,
  Level0SurfaceRegion,
  WorldPoint,
  WorldPolygon,
} from '../layout/types';

interface ManifestBounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

interface ManifestAnchor {
  id: string;
  point: WorldPoint;
  role: string;
  clearanceRadius?: number;
}

interface ManifestSurface {
  id: string;
  bounds: ManifestBounds;
  width?: number;
  role?: string;
}

interface ManifestParcel {
  id: string;
  bounds: ManifestBounds;
  floors: number;
  role: string;
}

interface ManifestLoop {
  id: string;
  name: string;
  path: string[];
}

interface ReferenceNativeManifest {
  coordinateSystem: {
    bounds: ManifestBounds;
    unitMeters: number;
  };
  junction: { id: string; point: WorldPoint };
  gate: {
    barrier: { id: string; segment: { from: WorldPoint; to: WorldPoint } };
    verificationLane: { id: string; bounds: ManifestBounds };
    guardBooth: { id: string; bounds: ManifestBounds };
  };
  walkableSurfaces: ManifestSurface[];
  parcels: ManifestParcel[];
  anchors: ManifestAnchor[];
  traversalLoops: ManifestLoop[];
  runtimePresence: ManifestPresence[];
  populationPolicy: {
    randomAmbientAllocation: string;
    peopleBakedIntoPlates: boolean;
    authoredMissionPresenceOnly: boolean;
    deliveryBlendAvailable: boolean;
  };
}

interface ManifestPresence {
  id: string;
  point: WorldPoint;
  mode: string;
  collisionOwner?: string;
  collision?: { radius: number } | null;
}

const manifest = manifestJson as unknown as ReferenceNativeManifest;

interface FootprintsManifest {
  registration: {
    plate: { width: number; height: number };
    junction: { layout: WorldPoint; platePixel: [number, number] };
  };
}

const footprints = footprintsJson as unknown as FootprintsManifest;

const rect = (bounds: ManifestBounds): WorldPolygon => [
  { x: bounds.left, y: bounds.top },
  { x: bounds.right, y: bounds.top },
  { x: bounds.right, y: bounds.bottom },
  { x: bounds.left, y: bounds.bottom },
];

const boundsCenter = (bounds: ManifestBounds): WorldPoint => ({
  x: (bounds.left + bounds.right) / 2,
  y: (bounds.top + bounds.bottom) / 2,
});

// ---------------------------------------------------------------------------
// Surfaces
// ---------------------------------------------------------------------------

const SURFACE_KINDS: Record<string, Level0SurfaceKind> = {
  'route.life-street': 'road',
  'route.approach-street': 'road',
  'route.hidzu-public': 'road',
  'route.hidzu-private': 'road',
  'route.safehouse-lane': 'road',
  'route.service-alley': 'alley',
  'route.service-return': 'alley',
  'route.sneak-seam-a': 'alley',
  'route.sneak-seam-b': 'alley',
  'route.sneak-seam-c': 'alley',
  'space.gate-public-apron': 'sidewalk',
  'space.transit-stop-apron': 'sidewalk',
  'space.safehouse-court': 'sidewalk',
  'space.gate-operations-pad': 'plaza',
};

const surfaces: Level0SurfaceRegion[] = [
  ...manifest.walkableSurfaces.map((surface) => ({
    id: surface.id,
    kind: SURFACE_KINDS[surface.id] ?? 'road',
    polygon: rect(surface.bounds),
    walkable: true,
  })),
  {
    id: manifest.gate.verificationLane.id,
    kind: 'crossing',
    polygon: rect(manifest.gate.verificationLane.bounds),
    walkable: true,
  },
];

const surfaceById = new Map(
  manifest.walkableSurfaces.map((surface) => [surface.id, surface])
);

// ---------------------------------------------------------------------------
// Building footprints (parcels only; ring buildings sit outside walkable space)
// ---------------------------------------------------------------------------

const buildingFootprints: Level0BuildingFootprint[] = manifest.parcels.map(
  (parcel) => ({
    id: parcel.id,
    polygon: rect(parcel.bounds),
    height: parcel.floors * 3,
    function: parcel.role,
  })
);

const nearestParcelId = (point: WorldPoint): string => {
  let best = manifest.parcels[0]!.id;
  let bestDistance = Number.POSITIVE_INFINITY;
  manifest.parcels.forEach((parcel) => {
    const center = boundsCenter(parcel.bounds);
    const distance = Math.hypot(center.x - point.x, center.y - point.y);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = parcel.id;
    }
  });
  return best;
};

// ---------------------------------------------------------------------------
// Anchors
// ---------------------------------------------------------------------------

/** Gameplay ownership links preserved from the four-block city. */
const ANCHOR_OWNERS: Record<string, string> = {
  'interaction.grounding.vending_coffee': 'grounding.transit-road-vending-coffee',
  'interaction.grounding.shrine': 'grounding.market-ring-shrine',
};

/**
 * Gameplay radii. The manifest's clearanceRadius is player collision
 * clearance, not gameplay reach: the safehouse boundary must cover the
 * whole court (spawn, wait, rest, and Lira all count as "inside").
 */
const ANCHOR_GAMEPLAY_RADII: Record<string, number> = {
  'safehouse.boundary': 4.1,
};

/** Internal loop names; localized display names live in routeNames.ts. */
const LOOP_INTERNAL_NAMES: Record<string, string> = {
  'loop.public-contact': 'Public contact loop',
  'loop.logistics-service': 'Logistics service loop',
  'loop.outer-escape': 'Outer escape loop',
};

const anchorKind = (id: string): Level0AnchorKind => {
  if (id.startsWith('contact.')) return 'contact';
  if (id.startsWith('entrance.')) return 'entrance';
  if (id.startsWith('terminal.')) return 'terminal';
  if (id.startsWith('camera.')) return 'camera';
  if (id === 'drone.launch') return 'drone-launch';
  if (id.startsWith('hide.')) return 'hiding';
  if (id.startsWith('blend.')) return 'blending';
  if (id.startsWith('objective.')) return 'objective';
  if (id.startsWith('interaction.')) return 'interaction';
  if (id.startsWith('audio.')) return 'audio';
  if (id.startsWith('safehouse.')) return 'safehouse';
  return 'interaction';
};

const entranceOwners = new Map<string, string>();

const manifestAnchors: Level0Anchor[] = manifest.anchors.map((anchor) => {
  const kind = anchorKind(anchor.id);
  if (kind === 'entrance') {
    entranceOwners.set(anchor.id, nearestParcelId(anchor.point));
  }
  return {
    id: anchor.id,
    kind,
    position: anchor.point,
    radius: ANCHOR_GAMEPLAY_RADII[anchor.id] ?? anchor.clearanceRadius ?? 0.32,
    required: kind !== 'camera',
    ownerId:
      ANCHOR_OWNERS[anchor.id] ??
      (kind === 'entrance' ? entranceOwners.get(anchor.id) : undefined),
  };
});

/** Ambience anchors: legacy ids, placed on the street in front of the parcel. */
const AMBIENCE_SOURCES: ReadonlyArray<{
  id: string;
  parcelId: string;
  surfaceId: string;
}> = [
  { id: 'audio.ambience.apartment', parcelId: 'life.west-residential', surfaceId: 'route.life-street' },
  { id: 'audio.ambience.restaurant', parcelId: 'life.cafe', surfaceId: 'route.life-street' },
  { id: 'audio.ambience.workshop', parcelId: 'safehouse.workshop', surfaceId: 'route.safehouse-lane' },
];

const clamp = (value: number, low: number, high: number): number =>
  Math.min(high, Math.max(low, value));

const ambienceAnchors: Level0Anchor[] = AMBIENCE_SOURCES.map((source) => {
  const parcel = manifest.parcels.find(({ id }) => id === source.parcelId);
  const surface = surfaceById.get(source.surfaceId);
  if (!parcel || !surface) {
    throw new Error(`GET-205 ambience anchor sources missing for ${source.id}`);
  }
  const parcelCenter = boundsCenter(parcel.bounds);
  const position = {
    x: clamp(parcelCenter.x, surface.bounds.left + 0.6, surface.bounds.right - 0.6),
    y: clamp(parcelCenter.y, surface.bounds.top + 0.6, surface.bounds.bottom - 0.6),
  };
  return {
    id: source.id,
    kind: 'audio' as const,
    position,
    radius: 3.5,
    required: true,
    ownerId: source.id.replace(/^audio\./, ''),
  };
});

const anchors: Level0Anchor[] = [...manifestAnchors, ...ambienceAnchors];

const anchorById = new Map(anchors.map((anchor) => [anchor.id, anchor]));

// ---------------------------------------------------------------------------
// Traversal loops: resolve authored waypoint names, insert street elbows
// ---------------------------------------------------------------------------

const resolveWaypoint = (name: string): WorldPoint => {
  const anchor = anchorById.get(name);
  if (anchor) return anchor.position;
  if (name === manifest.junction.id) return manifest.junction.point;
  const surface = surfaceById.get(name);
  if (surface) return boundsCenter(surface.bounds);
  if (name === manifest.gate.barrier.id) {
    const { from, to } = manifest.gate.barrier.segment;
    return { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
  }
  if (name === manifest.gate.verificationLane.id) {
    return boundsCenter(manifest.gate.verificationLane.bounds);
  }
  if (name === manifest.gate.guardBooth.id) {
    return boundsCenter(manifest.gate.guardBooth.bounds);
  }
  throw new Error(`GET-205 loop waypoint cannot be resolved: ${name}`);
};

/**
 * Loop legs are routed on the real walkable grid (quarter-unit cells with
 * player clearance), so every validator sample along a loop is walkable by
 * construction. Authored waypoints snap to the nearest clear cell first.
 */
const GRID_STEP = 0.25;

const walkableCellCache = new Map<string, boolean>();

const cellKey = (x: number, y: number): string => `${x.toFixed(2)}:${y.toFixed(2)}`;

const partialContractForRouting: Level0LayoutContract = {
  id: 'routing-probe',
  schemaVersion: 3,
  projection: { tileWidth: 64, tileHeight: 32, orientation: 'isometric-2:1' },
  bounds: rect(manifest.coordinateSystem.bounds),
  zones: [],
  traversalLoops: [],
  surfaces,
  buildingFootprints,
  entrances: [],
  droneRegions: [],
  anchors: [],
  occluders: [],
  semanticMaskIds: ['routing'],
  artLayerIds: ['routing'],
};

const cellWalkable = (x: number, y: number): boolean => {
  const key = cellKey(x, y);
  const cached = walkableCellCache.get(key);
  if (cached !== undefined) return cached;
  const walkable = isPointWalkableWithClearance(partialContractForRouting, { x, y });
  walkableCellCache.set(key, walkable);
  return walkable;
};

const snapToGrid = (value: number): number => Math.round(value / GRID_STEP) * GRID_STEP;

const snapToWalkable = (point: WorldPoint): WorldPoint => {
  const base = { x: snapToGrid(point.x), y: snapToGrid(point.y) };
  if (cellWalkable(base.x, base.y)) return base;
  for (let radius = 1; radius <= 16; radius += 1) {
    for (let dy = -radius; dy <= radius; dy += 1) {
      for (let dx = -radius; dx <= radius; dx += 1) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== radius) continue;
        const candidate = {
          x: base.x + dx * GRID_STEP,
          y: base.y + dy * GRID_STEP,
        };
        if (cellWalkable(candidate.x, candidate.y)) return candidate;
      }
    }
  }
  throw new Error(
    `GET-205 loop waypoint has no walkable cell nearby: (${point.x}, ${point.y})`
  );
};

const routeLeg = (start: WorldPoint, goal: WorldPoint): WorldPoint[] => {
  const from = snapToWalkable(start);
  const to = snapToWalkable(goal);
  const startKey = cellKey(from.x, from.y);
  const goalKey = cellKey(to.x, to.y);
  if (startKey === goalKey) return [from];
  const queue: WorldPoint[] = [from];
  const cameFrom = new Map<string, WorldPoint>([[startKey, from]]);
  const directions = [
    { x: GRID_STEP, y: 0 },
    { x: -GRID_STEP, y: 0 },
    { x: 0, y: GRID_STEP },
    { x: 0, y: -GRID_STEP },
  ];
  for (let index = 0; index < queue.length; index += 1) {
    const current = queue[index]!;
    if (cellKey(current.x, current.y) === goalKey) break;
    for (const direction of directions) {
      const next = { x: current.x + direction.x, y: current.y + direction.y };
      const key = cellKey(next.x, next.y);
      if (cameFrom.has(key) || !cellWalkable(next.x, next.y)) continue;
      cameFrom.set(key, current);
      queue.push(next);
    }
  }
  if (!cameFrom.has(goalKey)) {
    throw new Error(
      `GET-205 loop leg is not routable: (${start.x},${start.y}) -> (${goal.x},${goal.y})`
    );
  }
  const path: WorldPoint[] = [to];
  let cursor = to;
  while (cellKey(cursor.x, cursor.y) !== startKey) {
    cursor = cameFrom.get(cellKey(cursor.x, cursor.y))!;
    path.push(cursor);
  }
  path.reverse();
  return path;
};

const simplifyCollinear = (points: WorldPoint[]): WorldPoint[] =>
  points.filter((point, index) => {
    if (index === 0 || index === points.length - 1) return true;
    const previous = points[index - 1]!;
    const next = points[index + 1]!;
    const collinear =
      (Math.abs(previous.x - point.x) < 0.0001 && Math.abs(point.x - next.x) < 0.0001) ||
      (Math.abs(previous.y - point.y) < 0.0001 && Math.abs(point.y - next.y) < 0.0001);
    return !collinear;
  });

const traversalLoops = manifest.traversalLoops.map((loop) => {
  const waypoints = loop.path.map(resolveWaypoint).map(snapToWalkable);
  const stitched: WorldPoint[] = [];
  waypoints.slice(1).forEach((goal, index) => {
    const leg = routeLeg(waypoints[index]!, goal);
    leg.forEach((point) => {
      const previous = stitched[stitched.length - 1];
      if (!previous ||
        Math.abs(previous.x - point.x) > 0.0001 ||
        Math.abs(previous.y - point.y) > 0.0001) {
        stitched.push(point);
      }
    });
  });
  const first = stitched[0]!;
  const last = stitched[stitched.length - 1]!;
  const closedPoints =
    Math.abs(first.x - last.x) < 0.0001 && Math.abs(first.y - last.y) < 0.0001
      ? stitched
      : [...stitched, first];
  return {
    id: loop.id,
    name: LOOP_INTERNAL_NAMES[loop.id] ?? loop.name,
    points: simplifyCollinear(closedPoints),
    closed: true as const,
  };
});

// ---------------------------------------------------------------------------
// Entrances, drone region, zones
// ---------------------------------------------------------------------------

const entranceSpec = (
  id: string,
  facingDegrees: number,
  route: 'public' | 'service' | 'shared'
) => {
  const anchor = anchorById.get(id);
  if (!anchor || !anchor.ownerId) {
    throw new Error(`GET-205 entrance anchor missing: ${id}`);
  }
  return {
    id,
    buildingId: anchor.ownerId,
    position: anchor.position,
    facingDegrees,
    route,
  };
};

const droneLaunch = anchorById.get('drone.launch');
if (!droneLaunch) throw new Error('GET-205 requires a drone.launch anchor');
const droneRegionPolygon = rect({
  left: Math.min(18.5, droneLaunch.position.x - 1),
  top: Math.min(5.5, droneLaunch.position.y - 1),
  right: Math.max(33, droneLaunch.position.x + 1),
  bottom: Math.max(19.5, droneLaunch.position.y + 1),
});

export const GET205_REFERENCE_NATIVE_LAYOUT: Level0LayoutContract = {
  id: 'level0-get205-reference-native-v6',
  schemaVersion: 3,
  projection: {
    tileWidth: 64,
    tileHeight: 32,
    orientation: 'isometric-2:1',
  },
  bounds: rect(manifest.coordinateSystem.bounds),
  zones: [
    {
      id: 'zone.public-transit-commercial',
      name: 'Life Street & Transit',
      polygon: rect({ left: 4, top: 16, right: 23, bottom: 30 }),
    },
    {
      id: 'zone.logistics-civic-control',
      name: 'HIDZU Gate Control',
      polygon: rect({ left: 18.5, top: 5.5, right: 33, bottom: 15.8 }),
    },
    {
      id: 'zone.safehouse-backstreets',
      name: 'Safehouse Backstreets',
      polygon: rect({ left: -3, top: 28.5, right: 20.5, bottom: 38 }),
    },
    {
      id: 'zone.service-seam',
      name: 'Service Seam',
      polygon: rect({ left: 23, top: 15.8, right: 33, bottom: 30 }),
    },
  ],
  traversalLoops,
  surfaces,
  buildingFootprints,
  entrances: [
    entranceSpec('entrance.logistics.public', 225, 'public'),
    entranceSpec('entrance.logistics.service', 315, 'service'),
    entranceSpec('entrance.safehouse', 135, 'shared'),
  ],
  droneRegions: [
    {
      id: 'drone.region.logistics-verification',
      polygon: droneRegionPolygon,
      launchAnchorId: 'drone.launch',
    },
  ],
  anchors,
  occluders: buildingFootprints.map((footprint) => footprint.polygon),
  semanticMaskIds: [
    'mask.level0.get205.walkable',
    'mask.level0.get205.blocked',
    'mask.level0.get205.occlusion',
    'mask.level0.get205.interaction',
    'mask.level0.get205.surveillance',
  ],
  artLayerIds: [
    'layer.get205-hidzu.ground',
    'layer.get205-hidzu.architecture',
    'layer.get205-hidzu.lighting',
  ],
};

/**
 * Runtime population: exactly the manifest's authored mission presence
 * (populationPolicy: authoredMissionPresenceOnly, random ambient allocation
 * prohibited, delivery blend unavailable). Seven slots — three transit
 * passengers, two cafe patrons, the public guard, and Needle's drone origin.
 * No seated sprite sets exist yet, so seated slots use standing idles at the
 * authored seat points (seated poses are an art follow-up).
 */
interface Get205PopulationActor {
  id: string;
  kind: 'civilian' | 'security' | 'drone';
  spriteSetId?: string;
  position: WorldPoint;
  facing: 'south-east' | 'south-west' | 'north-east' | 'north-west';
  worldScaleMultiplier: number;
  blocksMovement: boolean;
}

const PRESENCE_PRESENTATION: Record<string, {
  kind: Get205PopulationActor['kind'];
  spriteSetId?: string;
  facing: Get205PopulationActor['facing'];
  worldScaleMultiplier?: number;
}> = {
  'presence.transit.seated-west': { kind: 'civilian', spriteSetId: 'civilian_transit', facing: 'south-east' },
  'presence.transit.seated-east': { kind: 'civilian', spriteSetId: 'civilian_transit', facing: 'south-west' },
  'presence.transit.standing': { kind: 'civilian', spriteSetId: 'civilian_transit', facing: 'south-east' },
  'presence.cafe.seated-west': { kind: 'civilian', spriteSetId: 'civilian_service', facing: 'north-east' },
  'presence.cafe.seated-east': { kind: 'civilian', spriteSetId: 'civilian_service', facing: 'north-west' },
  'presence.guard.public': { kind: 'security', spriteSetId: 'security_hidzu_identity', facing: 'south-west' },
  'presence.needle.launch': { kind: 'drone', facing: 'south-west', worldScaleMultiplier: 0.85 },
};

export const GET205_V6_POPULATION: readonly Get205PopulationActor[] =
  manifest.runtimePresence.map((presence) => {
    const presentation = PRESENCE_PRESENTATION[presence.id];
    if (!presentation) {
      throw new Error(`GET-205 presence slot has no presentation: ${presence.id}`);
    }
    return {
      id: presence.id,
      kind: presentation.kind,
      spriteSetId: presentation.spriteSetId,
      position: { ...presence.point },
      facing: presentation.facing,
      worldScaleMultiplier: presentation.worldScaleMultiplier ?? 1,
      blocksMovement: Boolean(presence.collision?.radius),
    };
  });

if (GET205_V6_POPULATION.length !== 7) {
  throw new Error(
    `GET-205 requires exactly seven authored presence slots, found ${GET205_V6_POPULATION.length}`
  );
}

const populationBlockerFootprints: Level0BuildingFootprint[] =
  manifest.runtimePresence
    .filter((presence) => presence.collision?.radius)
    .map((presence) => {
      const radius = presence.collision!.radius;
      return {
        id: `get205.population-blocker.${presence.id}`,
        function: 'get205-authored-presence-occupancy',
        polygon: [
          { x: presence.point.x - radius, y: presence.point.y - radius },
          { x: presence.point.x + radius, y: presence.point.y - radius },
          { x: presence.point.x + radius, y: presence.point.y + radius },
          { x: presence.point.x - radius, y: presence.point.y + radius },
        ],
        height: 1.8,
      };
    });

const gateBarrier = manifest.gate.barrier.segment;
const CLOSED_BARRIER_HALF_DEPTH = 0.08;
const closedBarrierFootprint: Level0BuildingFootprint = {
  id: `get205.closed-barrier.${manifest.gate.barrier.id}`,
  function: 'get205-closed-restricted-barrier',
  polygon: rect({
    left: Math.min(gateBarrier.from.x, gateBarrier.to.x),
    top: Math.min(gateBarrier.from.y, gateBarrier.to.y) - CLOSED_BARRIER_HALF_DEPTH,
    right: Math.max(gateBarrier.from.x, gateBarrier.to.x),
    bottom: Math.max(gateBarrier.from.y, gateBarrier.to.y) + CLOSED_BARRIER_HALF_DEPTH,
  }),
  height: 1.2,
};

export const GET205_POPULATION_POLICY = manifest.populationPolicy;

/**
 * Runtime movement contract: the layout plus occupancy blockers for the
 * blocking members of the v6 ambient population. The authored-surface model
 * already prevents walking anywhere outside the manifest streets.
 */
export const GET205_REFERENCE_NATIVE_MOVEMENT_CONTRACT: Level0LayoutContract = {
  ...GET205_REFERENCE_NATIVE_LAYOUT,
  id: 'level0-get205-reference-native-runtime-v6',
  buildingFootprints: [
    ...GET205_REFERENCE_NATIVE_LAYOUT.buildingFootprints,
    closedBarrierFootprint,
    ...populationBlockerFootprints,
  ],
};

/**
 * Plate registration derived from the recorded v6 plate camera: the junction
 * tile projects to this exact plate pixel at renderZoom 2 (desktop plate);
 * the mobile plate is the same camera at half resolution.
 */
export const GET205_V6_REGISTRATION = {
  targetLayout: footprints.registration.junction.layout,
  focusPixel: {
    desktop: {
      x: footprints.registration.junction.platePixel[0],
      y: footprints.registration.junction.platePixel[1],
    },
    mobile: {
      x: footprints.registration.junction.platePixel[0] / 2,
      y: footprints.registration.junction.platePixel[1] / 2,
    },
  },
} as const;
