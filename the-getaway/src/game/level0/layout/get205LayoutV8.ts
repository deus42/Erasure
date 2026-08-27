import { LEVEL0_ACTOR_WORLD_SCALE } from '../../../content/characters/spriteManifest';
import {
  GET204_CITY_RUNTIME,
  type Get204CityPopulationActor,
  type Get204CityRuntimeVisual,
} from '../art/get204City';
import type {
  Level0Anchor,
  Level0AnchorKind,
  Level0BuildingFootprint,
  Level0LayoutContract,
  Level0SurfaceKind,
  Level0SurfaceRegion,
  WorldPoint,
  WorldPolygon,
} from './types';
import { isPointInPolygon } from './validator';

interface Bounds {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

export interface Get205LayoutV8Corridor {
  readonly id: string;
  readonly kind: 'public' | 'alley';
  readonly width: number;
}

const rect = ({ left, top, right, bottom }: Bounds): WorldPolygon => [
  { x: left, y: top },
  { x: right, y: top },
  { x: right, y: bottom },
  { x: left, y: bottom },
];

const surface = (
  id: string,
  kind: Level0SurfaceKind,
  bounds: Bounds
): Level0SurfaceRegion => ({ id, kind, polygon: rect(bounds), walkable: true });

const building = (
  id: string,
  bounds: Bounds,
  height: number,
  role: string
): Level0BuildingFootprint => ({ id, polygon: rect(bounds), height, function: role });

const anchor = (
  id: string,
  kind: Level0AnchorKind,
  position: WorldPoint,
  ownerId?: string,
  required = true
): Level0Anchor => ({
  id,
  kind,
  position,
  radius: 0.32,
  required,
  ...(ownerId ? { ownerId } : {}),
});

const BOUNDS = { left: 0, top: 2, right: 34, bottom: 34 } as const;

export const GET205_LAYOUT_V8_CORRIDORS: readonly Get205LayoutV8Corridor[] = [
  { id: 'route.life-street', kind: 'public', width: 2.4 },
  { id: 'route.approach-street', kind: 'public', width: 2.4 },
  { id: 'route.hidzu-public', kind: 'public', width: 2.4 },
  { id: 'route.hidzu-private', kind: 'public', width: 2.4 },
  { id: 'route.safehouse-lane', kind: 'public', width: 2.2 },
  { id: 'route.eastern-bypass', kind: 'alley', width: 1.3 },
  { id: 'route.bypass-mouth', kind: 'alley', width: 1.3 },
  { id: 'route.service-landing', kind: 'alley', width: 1.3 },
] as const;

const surfaces: readonly Level0SurfaceRegion[] = [
  surface('route.life-street', 'road', { left: 0, top: 18.8, right: 22.2, bottom: 21.2 }),
  surface('route.approach-street', 'road', { left: 19.8, top: 20, right: 22.2, bottom: 34 }),
  surface('route.hidzu-public', 'road', { left: 19.8, top: 13.8, right: 22.2, bottom: 20 }),
  surface('route.hidzu-private', 'road', { left: 19.8, top: 2, right: 22.2, bottom: 13.8 }),
  surface('route.safehouse-lane', 'road', { left: 13.5, top: 29, right: 19.8, bottom: 31.2 }),
  surface('route.eastern-bypass', 'alley', { left: 24.2, top: 2, right: 25.5, bottom: 20 }),
  surface('route.bypass-mouth', 'alley', { left: 22.2, top: 18.7, right: 25.5, bottom: 20 }),
  surface('route.service-landing', 'alley', { left: 22.2, top: 4.5, right: 25.5, bottom: 5.8 }),
  surface('space.cafe-apron', 'sidewalk', { left: 3.5, top: 21.2, right: 13.4, bottom: 22.8 }),
  surface('space.transit-stop-apron', 'sidewalk', { left: 13.4, top: 21.2, right: 17.4, bottom: 23 }),
  surface('space.hidzu-landmark-forecourt', 'sidewalk', { left: 16.2, top: 17.2, right: 19.8, bottom: 18.8 }),
  surface('space.gate-public-apron', 'sidewalk', { left: 22.2, top: 13.8, right: 24.2, bottom: 18.7 }),
  surface('space.safehouse-court', 'sidewalk', { left: 13.5, top: 31, right: 19.8, bottom: 34 }),
  surface('crossing.reference-junction', 'crossing', { left: 19.8, top: 18.8, right: 22.2, bottom: 21.2 }),
] as const;

const buildingFootprints: readonly Level0BuildingFootprint[] = [
  building('perimeter.northwest.01a', { left: 0, top: 2, right: 5, bottom: 8 }, 7, 'northwest-dense-frame'),
  building('perimeter.northwest.01b', { left: 0, top: 8, right: 5, bottom: 14 }, 5, 'northwest-dense-frame'),
  building('perimeter.northwest.02a', { left: 5, top: 2, right: 10, bottom: 7.5 }, 5, 'northwest-dense-frame'),
  building('perimeter.northwest.02b', { left: 5, top: 7.5, right: 10, bottom: 14 }, 7, 'northwest-dense-frame'),
  building('perimeter.northwest.03a-north', { left: 10, top: 2, right: 12.5, bottom: 8 }, 8, 'northwest-dense-frame'),
  building('perimeter.northwest.03a-south', { left: 10, top: 8, right: 12.5, bottom: 14 }, 5, 'northwest-dense-frame'),
  building('perimeter.northwest.03b-north', { left: 12.5, top: 2, right: 15, bottom: 7 }, 6, 'northwest-dense-frame'),
  building('perimeter.northwest.03b-south', { left: 12.5, top: 7, right: 15, bottom: 14 }, 7, 'northwest-dense-frame'),
  building('hidzu.support.north-upper', { left: 15, top: 2, right: 19.8, bottom: 5.75 }, 6, 'hidzu-support'),
  building('hidzu.support.north-lower', { left: 15, top: 5.75, right: 19.8, bottom: 9.5 }, 8, 'hidzu-support'),
  building('life.north.01', { left: 0, top: 14, right: 3.2, bottom: 18.8 }, 4, 'life-street-retail'),
  building('life.north.02', { left: 3.2, top: 14, right: 6.4, bottom: 18.8 }, 5, 'life-street-cafe'),
  building('life.north.03', { left: 6.4, top: 14, right: 9.6, bottom: 18.8 }, 4, 'life-street-market'),
  building('life.north.04', { left: 9.6, top: 14, right: 12.8, bottom: 18.8 }, 6, 'life-street-residential'),
  building('life.north.05', { left: 12.8, top: 14, right: 16.2, bottom: 18.8 }, 5, 'life-street-transit'),
  building('hidzu.support.gate-north', { left: 16.2, top: 9.5, right: 19.8, bottom: 13 }, 5, 'hidzu-support'),
  building('hidzu.landmark', { left: 16.2, top: 13, right: 19.8, bottom: 17.2 }, 11, 'hidzu-landmark'),
  building('life.south.01-front', { left: 0, top: 21.2, right: 3.5, bottom: 24.8 }, 4, 'life-street-corner'),
  building('life.south.01-rear', { left: 0, top: 24.8, right: 3.5, bottom: 28.5 }, 5, 'southwest-block-depth'),
  building('life.south.cafe-front', { left: 3.5, top: 22.8, right: 7, bottom: 25.65 }, 3, 'life-street-cafe'),
  building('life.south.cafe-rear', { left: 3.5, top: 25.65, right: 7, bottom: 28.5 }, 5, 'southwest-block-depth'),
  building('life.south.03-front', { left: 7, top: 22.8, right: 10.5, bottom: 25.65 }, 4, 'life-street-shop'),
  building('life.south.03-rear', { left: 7, top: 25.65, right: 10.5, bottom: 28.5 }, 5, 'southwest-block-depth'),
  building('life.south.transit-front', { left: 10.5, top: 23, right: 14, bottom: 26 }, 3, 'life-street-transit'),
  building('life.south.transit-rear', { left: 10.5, top: 26, right: 14, bottom: 29 }, 4, 'southwest-block-depth'),
  building('life.south.05-front', { left: 14, top: 23, right: 17.4, bottom: 26 }, 4, 'life-street-mixed'),
  building('life.south.05-rear', { left: 14, top: 26, right: 17.4, bottom: 29 }, 5, 'southwest-block-depth'),
  building('life.south.corner-front', { left: 17.4, top: 21.2, right: 19.8, bottom: 25.1 }, 4, 'junction-corner'),
  building('life.south.corner-rear', { left: 17.4, top: 25.1, right: 19.8, bottom: 29 }, 5, 'southwest-block-depth'),
  building('perimeter.southwest.01', { left: 0, top: 28.5, right: 4.8, bottom: 34 }, 8, 'southwest-dense-frame'),
  building('perimeter.southwest.02', { left: 4.8, top: 28.5, right: 9.5, bottom: 34 }, 7, 'southwest-dense-frame'),
  building('safehouse.home', { left: 9.5, top: 29, right: 13.5, bottom: 34 }, 5, 'safehouse-quarter'),
  building('service.south.01a-front', { left: 22.2, top: 20, right: 23.85, bottom: 23.75 }, 3, 'service-street-wall'),
  building('service.south.01a-rear', { left: 22.2, top: 23.75, right: 23.85, bottom: 27.5 }, 4, 'service-street-wall'),
  building('service.south.01b-front', { left: 23.85, top: 20, right: 25.5, bottom: 23.75 }, 4, 'service-street-wall'),
  building('service.south.01b-rear', { left: 23.85, top: 23.75, right: 25.5, bottom: 27.5 }, 3, 'service-street-wall'),
  building('service.south.02a-front', { left: 25.5, top: 20, right: 27.5, bottom: 23.75 }, 4, 'service-street-wall'),
  building('service.south.02a-rear', { left: 25.5, top: 23.75, right: 27.5, bottom: 27.5 }, 3, 'service-street-wall'),
  building('service.south.02b-front', { left: 27.5, top: 20, right: 29.5, bottom: 23.75 }, 3, 'service-street-wall'),
  building('service.south.02b-rear', { left: 27.5, top: 23.75, right: 29.5, bottom: 27.5 }, 4, 'service-street-wall'),
  building('service.south.03a-front', { left: 29.5, top: 20, right: 31.75, bottom: 23.75 }, 4, 'service-street-wall'),
  building('service.south.03a-rear', { left: 29.5, top: 23.75, right: 31.75, bottom: 27.5 }, 3, 'service-street-wall'),
  building('service.south.03b-front', { left: 31.75, top: 20, right: 34, bottom: 23.75 }, 3, 'service-street-wall'),
  building('service.south.03b-rear', { left: 31.75, top: 23.75, right: 34, bottom: 27.5 }, 4, 'service-street-wall'),
  building('perimeter.southeast.01a', { left: 22.2, top: 27.5, right: 24.2, bottom: 34 }, 8, 'southeast-dense-frame'),
  building('perimeter.southeast.01b', { left: 24.2, top: 27.5, right: 26.2, bottom: 34 }, 7, 'southeast-dense-frame'),
  building('perimeter.southeast.02', { left: 26.2, top: 27.5, right: 30.2, bottom: 34 }, 8, 'southeast-dense-frame'),
  building('perimeter.southeast.03', { left: 30.2, top: 27.5, right: 34, bottom: 34 }, 7, 'southeast-dense-frame'),
  building('logistics.east.north.01', { left: 25.5, top: 2, right: 29.5, bottom: 8 }, 7, 'logistics-depth'),
  building('logistics.east.north.02', { left: 29.5, top: 2, right: 34, bottom: 8 }, 6, 'logistics-depth'),
  building('logistics.east.mid.01', { left: 25.5, top: 8, right: 29, bottom: 13.5 }, 5, 'logistics-depth'),
  building('logistics.east.mid.02', { left: 29, top: 8, right: 34, bottom: 13.5 }, 7, 'logistics-depth'),
  building('logistics.east.south.01', { left: 25.5, top: 13.5, right: 28.5, bottom: 20 }, 4, 'logistics-service'),
  building('logistics.east.south.02', { left: 28.5, top: 13.5, right: 31.5, bottom: 20 }, 6, 'logistics-service'),
  building('logistics.east.south.03', { left: 31.5, top: 13.5, right: 34, bottom: 20 }, 5, 'logistics-service'),
  building('hidzu.east.north', { left: 22.2, top: 2, right: 24.2, bottom: 4.5 }, 7, 'hidzu-controlled-frontage'),
  building('hidzu.east.mid', { left: 22.2, top: 5.8, right: 24.2, bottom: 12 }, 5, 'hidzu-controlled-frontage'),
  building('gate.guard-booth', { left: 22.2, top: 12, right: 24.2, bottom: 13.8 }, 2, 'restricted-gate-fixture'),
] as const;

const anchors: readonly Level0Anchor[] = [
  anchor('safehouse.boundary', 'safehouse', { x: 16.8, y: 32.2 }),
  anchor('safehouse.spawn', 'safehouse', { x: 16.8, y: 32.2 }),
  anchor('safehouse.departure', 'interaction', { x: 18.5, y: 30 }),
  anchor('contact.lira', 'contact', { x: 15.5, y: 32.4 }),
  anchor('contact.naila', 'contact', { x: 8.5, y: 20 }),
  anchor('contact.brant', 'contact', { x: 11.2, y: 20 }),
  anchor('entrance.logistics.public', 'entrance', { x: 21, y: 14.5 }, 'hidzu.landmark'),
  anchor('entrance.logistics.service', 'entrance', { x: 24.8, y: 5.2 }, 'logistics.east.north.01'),
  anchor('entrance.safehouse', 'entrance', { x: 13.9, y: 32 }, 'safehouse.home'),
  anchor('terminal.camera_loop', 'terminal', { x: 24.8, y: 7 }),
  anchor('terminal.cache_locker', 'terminal', { x: 23.3, y: 15.8 }),
  anchor('terminal.outbound_transit', 'terminal', { x: 17.8, y: 20.1 }),
  anchor('camera.public_approach', 'camera', { x: 21.8, y: 17.4 }, undefined, false),
  anchor('camera.public_gate', 'camera', { x: 22.7, y: 14.2 }, undefined, false),
  anchor('camera.service_gate', 'camera', { x: 24.7, y: 5.7 }, undefined, false),
  anchor('camera.service_alley', 'camera', { x: 24.8, y: 11 }, undefined, false),
  anchor('drone.launch', 'drone-launch', { x: 23.5, y: 14.2 }),
  anchor('hide.service_recess', 'hiding', { x: 24.8, y: 17.6 }),
  anchor('hide.maintenance_bay', 'hiding', { x: 24.8, y: 10.5 }),
  anchor('hide.transit_structure', 'hiding', { x: 18.7, y: 20.1 }),
  anchor('blend.delivery_activity', 'blending', { x: 24.8, y: 18.8 }),
  anchor('blend.public_queue', 'blending', { x: 16.4, y: 21.8 }),
  anchor('objective.medkits', 'objective', { x: 21, y: 8 }),
  anchor('objective.manifest', 'objective', { x: 23.7, y: 5.2 }),
  anchor('interaction.safehouse.wait', 'interaction', { x: 16.2, y: 32.4 }),
  anchor('interaction.safehouse.rest', 'interaction', { x: 17.4, y: 32.4 }),
  anchor('interaction.grounding.vending_coffee', 'interaction', { x: 6.8, y: 21.8 }),
  anchor('interaction.grounding.shrine', 'interaction', { x: 24.8, y: 16.8 }),
  anchor('proof.hero.approach', 'interaction', { x: 21, y: 23.5 }),
] as const;

const traversalLoops = [
  {
    id: 'loop.public-contact',
    name: 'Safehouse and Life Street',
    points: [
      { x: 18.5, y: 30 }, { x: 21, y: 30 }, { x: 21, y: 20 },
      { x: 10, y: 20 }, { x: 21, y: 20 }, { x: 21, y: 30 },
      { x: 18.5, y: 30 },
    ],
    closed: true as const,
  },
  {
    id: 'loop.logistics-service',
    name: 'Gate and Eastern Bypass',
    points: [
      { x: 21, y: 20 }, { x: 22, y: 19.4 }, { x: 24.8, y: 19.4 }, { x: 24.8, y: 5.2 },
      { x: 21, y: 5.2 }, { x: 24.8, y: 5.2 }, { x: 24.8, y: 19.4 },
      { x: 22, y: 19.4 }, { x: 21, y: 20 },
    ],
    closed: true as const,
  },
  {
    id: 'loop.outer-escape',
    name: 'Safehouse to Service Return',
    points: [
      { x: 18.5, y: 30 }, { x: 21, y: 30 }, { x: 21, y: 20 },
      { x: 22, y: 19.4 }, { x: 24.8, y: 19.4 }, { x: 24.8, y: 10 },
      { x: 24.8, y: 19.4 }, { x: 22, y: 19.4 }, { x: 21, y: 20 },
      { x: 21, y: 30 }, { x: 18.5, y: 30 },
    ],
    closed: true as const,
  },
] as const;

export const GET205_LAYOUT_V8: Level0LayoutContract = {
  id: 'level0-get205-reference-native-v8',
  schemaVersion: 4,
  projection: { tileWidth: 64, tileHeight: 32, orientation: 'isometric-2:1' },
  bounds: rect(BOUNDS),
  zones: [
    { id: 'zone.life-street', name: 'Life Street', polygon: rect({ left: 0, top: 14, right: 19.8, bottom: 29 }) },
    { id: 'zone.hidzu-gate', name: 'HIDZU Gate', polygon: rect({ left: 15, top: 2, right: 25.5, bottom: 20 }) },
    { id: 'zone.safehouse-quarter', name: 'Safehouse Quarter', polygon: rect({ left: 0, top: 28.5, right: 22.2, bottom: 34 }) },
    { id: 'zone.service-depth', name: 'Service Depth', polygon: rect({ left: 22.2, top: 2, right: 34, bottom: 34 }) },
  ],
  traversalLoops: traversalLoops.map((loop) => ({
    ...loop,
    points: loop.points.map((point) => ({ ...point })),
  })),
  surfaces: surfaces.map((value) => ({ ...value, polygon: value.polygon.map((point) => ({ ...point })) })),
  buildingFootprints: buildingFootprints.map((value) => ({
    ...value,
    polygon: value.polygon.map((point) => ({ ...point })),
  })),
  entrances: [
    { id: 'entrance.logistics.public', buildingId: 'hidzu.landmark', position: { x: 21, y: 14.5 }, facingDegrees: 180, route: 'public' },
    { id: 'entrance.logistics.service', buildingId: 'logistics.east.north.01', position: { x: 24.8, y: 5.2 }, facingDegrees: 270, route: 'service' },
    { id: 'entrance.safehouse', buildingId: 'safehouse.home', position: { x: 13.9, y: 32 }, facingDegrees: 90, route: 'shared' },
  ],
  droneRegions: [
    {
      id: 'drone.region.hidzu-gate-approach',
      polygon: rect({ left: 20, top: 12.8, right: 25.4, bottom: 18.8 }),
      launchAnchorId: 'drone.launch',
    },
  ],
  anchors: anchors.map((value) => ({ ...value, position: { ...value.position } })),
  occluders: buildingFootprints.map((value) => value.polygon.map((point) => ({ ...point }))),
  semanticMaskIds: [
    'mask.level0.get205-v8.walkable',
    'mask.level0.get205-v8.blocked',
    'mask.level0.get205-v8.interaction',
    'mask.level0.get205-v8.mission-read',
  ],
  artLayerIds: [
    'layer.get205-v8.vector-ground',
    'layer.get205-v8.vector-architecture',
    'layer.get205-v8.vector-fixtures',
  ],
};

export const GET205_LAYOUT_V8_POPULATION: readonly Get204CityPopulationActor[] = [
  { id: 'presence.transit.seated-west', kind: 'civilian', spriteSetId: 'civilian_transit', position: { x: 15.6, y: 22 }, facing: 'north-east', worldScaleMultiplier: 1, blocksMovement: false },
  { id: 'presence.transit.seated-east', kind: 'civilian', spriteSetId: 'civilian_transit', position: { x: 16.4, y: 22 }, facing: 'north-west', worldScaleMultiplier: 1, blocksMovement: false },
  { id: 'presence.transit.standing', kind: 'civilian', spriteSetId: 'civilian_transit', position: { x: 17, y: 22 }, facing: 'north-east', worldScaleMultiplier: 1, blocksMovement: true },
  { id: 'presence.cafe.seated-west', kind: 'civilian', spriteSetId: 'civilian_service', position: { x: 10.8, y: 22 }, facing: 'north-east', worldScaleMultiplier: 1, blocksMovement: false },
  { id: 'presence.cafe.seated-east', kind: 'civilian', spriteSetId: 'civilian_service', position: { x: 11.8, y: 22 }, facing: 'north-west', worldScaleMultiplier: 1, blocksMovement: false },
  { id: 'presence.guard.public', kind: 'security', spriteSetId: 'security_hidzu_identity', position: { x: 23.2, y: 14.8 }, facing: 'south-west', worldScaleMultiplier: 1, blocksMovement: true },
  { id: 'presence.needle.launch', kind: 'drone', position: { x: 23.5, y: 14.2 }, facing: 'south-west', worldScaleMultiplier: 0.85, blocksMovement: false },
] as const;

const populationBlockers = GET205_LAYOUT_V8_POPULATION
  .filter(({ blocksMovement }) => blocksMovement)
  .map((actor) => building(
    `get205-v8.population-blocker.${actor.id}`,
    {
      left: actor.position.x - 0.22,
      top: actor.position.y - 0.22,
      right: actor.position.x + 0.22,
      bottom: actor.position.y + 0.22,
    },
    1,
    'authored-presence-occupancy'
  ));

const closedBarrier = building(
  'get205-v8.closed-barrier.gate.hidzu.public',
  { left: 19.8, top: 13.72, right: 22.2, bottom: 13.88 },
  1,
  'closed-restricted-barrier'
);

export const createGet205LayoutV8MovementContract = (
  gateOpen: boolean
): Level0LayoutContract => ({
  ...GET205_LAYOUT_V8,
  id: `level0-get205-reference-native-runtime-v8-${gateOpen ? 'open' : 'closed'}`,
  buildingFootprints: [
    ...GET205_LAYOUT_V8.buildingFootprints,
    ...(gateOpen ? [] : [closedBarrier]),
    ...populationBlockers,
  ],
  occluders: [
    ...GET205_LAYOUT_V8.occluders,
    ...(gateOpen ? [] : [closedBarrier.polygon]),
    ...populationBlockers.map(({ polygon }) => polygon),
  ],
});

export const GET205_LAYOUT_V8_MOVEMENT_CONTRACT =
  createGet205LayoutV8MovementContract(false);

export const GET205_LAYOUT_V8_ROUTE_PROOF = [
  { id: 'safehouse', point: { x: 16.8, y: 32.2 } },
  { id: 'departure', point: { x: 18.5, y: 30 } },
  { id: 'life-street', point: { x: 15, y: 20 } },
  { id: 'terminal', point: { x: 17.8, y: 20.1 } },
  { id: 'junction', point: { x: 21, y: 20 } },
  { id: 'closed-gate', point: { x: 21, y: 14.8 } },
  { id: 'bypass-mouth', point: { x: 24.8, y: 19.4 } },
  { id: 'shadow-route', point: { x: 24.8, y: 11 } },
  { id: 'service-entrance', point: { x: 24.8, y: 5.2 } },
] as const;

const fixtureSurfaceIds = new Set([
  'space.cafe-apron',
  'space.transit-stop-apron',
  'space.gate-public-apron',
  'space.safehouse-court',
  'route.safehouse-lane',
  'route.service-landing',
  'route.bypass-mouth',
]);

const namedAt = (point: WorldPoint): boolean =>
  GET205_LAYOUT_V8.surfaces.some(({ polygon }) => isPointInPolygon(point, polygon)) ||
  GET205_LAYOUT_V8.buildingFootprints.some(({ polygon }) => isPointInPolygon(point, polygon));

const boundedAt = (point: WorldPoint): boolean =>
  GET205_LAYOUT_V8.buildingFootprints.some(({ polygon }) => isPointInPolygon(point, polygon)) ||
  GET205_LAYOUT_V8.surfaces.some(
    ({ id, polygon }) => fixtureSurfaceIds.has(id) && isPointInPolygon(point, polygon)
  );

const range = (start: number, end: number, step: number): number[] => {
  const values: number[] = [];
  for (let value = start; value <= end + 0.0001; value += step) values.push(value);
  return values;
};

const streetEdgeSamples = (): WorldPoint[] => [
  ...range(0.5, 19.3, 0.5).map((x) => ({ x, y: 18.3 })),
  ...range(0.5, 19.3, 0.5).map((x) => ({ x, y: 21.7 })),
  ...range(21.5, 33.5, 0.5).map((y) => ({ x: 19.3, y })),
  ...range(20.5, 33.5, 0.5).map((y) => ({ x: 22.7, y })),
  ...range(2.5, 18.3, 0.5).map((y) => ({ x: 19.3, y })),
  ...range(2.5, 18.3, 0.5).map((y) => ({ x: 22.7, y })),
  ...range(2.5, 19.5, 0.5).map((y) => ({ x: 26, y })),
];

const layoutToScene = (point: WorldPoint): WorldPoint => ({
  x: (point.x - point.y) * 32,
  y: (point.x + point.y) * 16,
});

const V8_DESKTOP_ZOOM = 2.5;
const V8_MOBILE_ZOOM = 0.78;

const visibleHeroArea = (footprint: Level0BuildingFootprint): number => {
  const base = footprint.polygon.map(layoutToScene);
  const lift = Math.max(32, footprint.height * 11);
  const left = Math.min(...base.map(({ x }) => x));
  const right = Math.max(...base.map(({ x }) => x));
  const top = Math.min(...base.map(({ y }) => y)) - lift;
  const bottom = Math.max(...base.map(({ y }) => y));
  const target = layoutToScene({ x: 21, y: 20 });
  const camera = { x: target.x - 10, y: target.y - 28 };
  const view = {
    left: camera.x - 1440 / 2 / V8_DESKTOP_ZOOM,
    right: camera.x + 1440 / 2 / V8_DESKTOP_ZOOM,
    top: camera.y - 900 / 2 / V8_DESKTOP_ZOOM,
    bottom: camera.y + 900 / 2 / V8_DESKTOP_ZOOM,
  };
  const width = Math.max(0, Math.min(right, view.right) - Math.max(left, view.left));
  const height = Math.max(0, Math.min(bottom, view.bottom) - Math.max(top, view.top));
  return width * height;
};

export const measureGet205LayoutV8Composition = () => {
  const sampleStep = 0.25;
  const groundSamples = range(BOUNDS.left + sampleStep / 2, BOUNDS.right, sampleStep)
    .flatMap((x) => range(BOUNDS.top + sampleStep / 2, BOUNDS.bottom, sampleStep)
      .map((y) => ({ x, y })));
  const unnamed = groundSamples.filter((point) => !namedAt(point)).length;
  const edgeSamples = streetEdgeSamples();
  const visible = GET205_LAYOUT_V8.buildingFootprints
    .map((footprint) => ({ footprint, area: visibleHeroArea(footprint) }))
    .filter(({ area }) => area > 1);
  const visibleArea = visible.reduce((sum, { area }) => sum + area, 0);
  const largestNonLandmark = Math.max(
    0,
    ...visible
      .filter(({ footprint }) => footprint.id !== 'hidzu.landmark')
      .map(({ area }) => area)
  );
  const tallLowerLeft = GET205_LAYOUT_V8.buildingFootprints.filter((footprint) => {
    const center = {
      x: footprint.polygon.reduce((sum, point) => sum + point.x, 0) / footprint.polygon.length,
      y: footprint.polygon.reduce((sum, point) => sum + point.y, 0) / footprint.polygon.length,
    };
    return footprint.height >= 5 && center.x <= 19.8 && center.y >= 21.2;
  });

  return {
    unnamedGroundFraction: unnamed / groundSamples.length,
    boundedCoreStreetEdgeFraction:
      edgeSamples.filter((point) => boundedAt(point)).length / edgeSamples.length,
    overviewBuildingIdentityCount: GET205_LAYOUT_V8.buildingFootprints.length,
    heroVisibleBuildingIdentityCount: visible.length,
    largestNonLandmarkHeroShare: visibleArea > 0 ? largestNonLandmark / visibleArea : 1,
    tallLowerLeftIdentityCount: tallLowerLeft.length,
  } as const;
};

const createVisualProfile = (profile: 'desktop' | 'mobile'): Get204CityRuntimeVisual => ({
  ...GET204_CITY_RUNTIME,
  id: `get205-reference-native-v8-vector-${profile}`,
  runtimeEnabled: false,
  overviewCanvas: { width: 2256, height: 1260 },
  defaultZoom: profile === 'desktop' ? V8_DESKTOP_ZOOM : V8_MOBILE_ZOOM,
  maxZoom: 3.25,
  maximumZoom: 3.25,
  manualOverviewZoom: profile === 'desktop' ? 1.18 : V8_MOBILE_ZOOM,
  cameraClamp: { left: -1160, top: -140, right: 1096, bottom: 1120 },
  actorScreenHeightTargetPx: profile === 'desktop'
    ? { min: 140, max: 160 }
    : { min: 44, max: 50 },
  proofStarts: {
    'public-transit-commercial': { x: 15, y: 20 },
    'logistics-civic-control': { x: 21, y: 14.8 },
    'safehouse-backstreets': { x: 16.8, y: 32.2 },
  },
  proofStart: { x: 16.8, y: 32.2 },
  closeRegion: rect({ left: 0, top: 2, right: 34, bottom: 34 }),
  zoomPresentation: {
    geometryMode: 'vector-layout',
    actorScaleMode: 'world-locked',
    actorWorldScale: LEVEL0_ACTOR_WORLD_SCALE,
    actorVisibility: 'always',
    cameraFollowMode: 'player-locked',
    cameraFollowOffsetXScenePixels: profile === 'desktop' ? -10 : 18,
    cameraFollowOffsetScenePixels: 28,
  },
  layers: [],
  population: GET205_LAYOUT_V8_POPULATION,
  groundTiles: [],
  clusters: [],
});

export const GET205_LAYOUT_V8_VISUAL_PROFILES = {
  desktop: createVisualProfile('desktop'),
  mobile: createVisualProfile('mobile'),
} as const;

export const resolveGet205LayoutV8Visual = (
  viewportWidth: number
): Get204CityRuntimeVisual => viewportWidth <= 820
  ? GET205_LAYOUT_V8_VISUAL_PROFILES.mobile
  : GET205_LAYOUT_V8_VISUAL_PROFILES.desktop;

export const isGet205LayoutV8Visual = (
  visual: Get204CityRuntimeVisual
): boolean => visual.id.startsWith('get205-reference-native-v8-vector-');
