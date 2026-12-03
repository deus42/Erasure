import { AUGUST_FOOTPRINTS, AUGUST_STREETS } from './augustGeometry';
import { WAREHOUSE_FLOOR, WAREHOUSE_FOOTPRINTS } from './warehouseGeometry';
import type { WorldPolygon, WorldPoint } from '../layout/types';

export type EpisodeZoneId = 'street' | 'warehouse';
type Region = { id: string; polygon: WorldPolygon };
export interface ZoneGeometry {
  floor: Region[];
  footprints: Region[];
  slidePolygons: WorldPolygon[];
  cover: { polygon: WorldPolygon; center: WorldPoint }[];
}

function geometry(floor: Region[], footprints: Region[], coverIds: string[]): ZoneGeometry {
  return {
    floor, footprints, slidePolygons: [...footprints, ...floor].map(r => r.polygon),
    cover: footprints.filter(r => coverIds.includes(r.id)).map(({ polygon }) => ({
      polygon, center: {
        x: polygon.reduce((sum, p) => sum + p.x, 0) / polygon.length,
        y: polygon.reduce((sum, p) => sum + p.y, 0) / polygon.length,
      },
    })),
  };
}
export const ZONE_REGISTRY: Record<EpisodeZoneId, ZoneGeometry> = {
  street: geometry(AUGUST_STREETS, AUGUST_FOOTPRINTS,
    ['guard-booth', 'blue-kiosk', 'shelter', 'cafe-tables', 'west-fence', 'east-fence']),
  warehouse: geometry(WAREHOUSE_FLOOR, WAREHOUSE_FOOTPRINTS,
    ['rack-west', 'rack-east', 'exit-wing-wall', 'archway-left-jamb', 'archway-right-wall', 'receiving-counter']),
};
export const getZoneGeometry = (zone: EpisodeZoneId): ZoneGeometry => ZONE_REGISTRY[zone];
