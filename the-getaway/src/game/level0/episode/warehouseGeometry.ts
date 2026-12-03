import { fromPlate, type AugustOccluder } from './augustGeometry';
import { isPointInPolygon } from '../layout/validator';
import type { WorldPoint } from '../layout/types';

type Pixel = [number, number];
const region = (id: string, ...points: Pixel[]) => ({
  id, polygon: points.map(([x, y]) => fromPlate(x, y)),
});

export const WAREHOUSE_FLOOR = [
  region('main-hall', [68, 498], [295, 368], [365, 408], [426, 372], [442, 326], [790, 122], [860, 154], [902, 130], [1078, 232], [1068, 260], [1222, 350], [1268, 324], [1376, 388], [1350, 434], [1394, 464], [1312, 514], [1312, 646], [1042, 800], [1002, 782], [795, 898], [586, 780], [370, 896], [168, 782], [146, 550]),
  region('receiving-bay', [1042, 780], [1252, 660], [1466, 806], [1252, 922], [1046, 804]),
];

export const WAREHOUSE_FOOTPRINTS = [
  region('rack-west', [550, 456], [602, 492], [862, 342], [810, 308]),
  region('rack-east', [738, 568], [792, 606], [1050, 456], [998, 420]),
  region('exit-wing-wall', [138, 766], [412, 608], [428, 634], [164, 786]),
  region('archway-left-jamb', [1022, 774], [1076, 744], [1090, 770], [1038, 802]),
  region('archway-right-wall', [1228, 656], [1318, 606], [1334, 636], [1244, 688]),
  region('receiving-counter', [1248, 682], [1362, 748], [1330, 768], [1224, 706]),
  region('receiving-cart', [1368, 744], [1462, 798], [1428, 822], [1338, 768]),
  region('manifest-desk', [1382, 388], [1518, 466], [1484, 514], [1356, 438]),
];

export const inWarehouseReceivingBay = (p: WorldPoint): boolean => isPointInPolygon(p, WAREHOUSE_FLOOR[1].polygon);
export const WAREHOUSE_ANCHORS = {
  entryPublic: fromPlate(1212, 812), exitPublic: fromPlate(1268, 854),
  entryService: fromPlate(214, 456), exitService: fromPlate(178, 436),
  panelBreaker: fromPlate(468, 352), lockerLot041: fromPlate(1126, 328),
  deskManifest: fromPlate(1332, 430), exitEmergency: fromPlate(318, 748),
};
export const STREET_DOORS = {
  warehouse_public: fromPlate(1196, 266), warehouse_service: fromPlate(1088, 252),
};
export const STREET_RETURNS = {
  exit_public: fromPlate(1196, 276), exit_service: fromPlate(1090, 260), exit_emergency: fromPlate(969, 292),
};
export const WAREHOUSE_PATROL_LOOP = [
  fromPlate(918, 675), fromPlate(588, 645), fromPlate(462, 445), fromPlate(568, 348),
  fromPlate(848, 212), fromPlate(1028, 320), fromPlate(1092, 492),
];
export const WAREHOUSE_PATROL_SECONDS = 30;
export const WAREHOUSE_CAMERA = { id: 'camera.warehouse.cooler', position: fromPlate(960, 178), range: 8 } as const;

export function warehouseCameraPose(seconds: number) {
  const origin = WAREHOUSE_CAMERA.position;
  const cooler = WAREHOUSE_ANCHORS.lockerLot041;
  const center = Math.atan2(cooler.y - origin.y, cooler.x - origin.x);
  // Cross the cone boundary at 10 s and 18 s, easing continuously at each turnaround.
  const phase = seconds % 18;
  const halfCone = Math.acos(.55);
  const west = phase < 10;
  const sweep = Math.sin(Math.PI * (west ? phase / 10 : (phase - 10) / 8));
  const angle = center - halfCone + (west ? -1.35 : halfCone) * sweep;
  return { ...WAREHOUSE_CAMERA, facing: { x: Math.cos(angle), y: Math.sin(angle) } };
}

export function warehouseGuardPose(seconds: number) {
  const phase = (seconds % WAREHOUSE_PATROL_SECONDS) * WAREHOUSE_PATROL_LOOP.length / WAREHOUSE_PATROL_SECONDS;
  const index = Math.floor(phase);
  const a = WAREHOUSE_PATROL_LOOP[index], b = WAREHOUSE_PATROL_LOOP[(index + 1) % WAREHOUSE_PATROL_LOOP.length];
  const fraction = Math.min(1, (phase - index) / .86);
  const dx = b.x - a.x, dy = b.y - a.y, length = Math.hypot(dx, dy);
  return { position: { x: a.x + fraction * dx, y: a.y + fraction * dy }, facing: { x: dx / length, y: dy / length } };
}

const pixel = ([x, y]: Pixel): WorldPoint => ({ x, y });
const occluder = (id: string, base: [Pixel, Pixel], ...outline: Pixel[]): AugustOccluder => ({
  id, base: [pixel(base[0]), pixel(base[1])], pixels: outline.map(pixel),
});
export const WAREHOUSE_OCCLUDERS = [
  occluder('exit-wing-wall', [[156,782],[422,630]], [146,554],[418,404],[426,630],[160,784]),
  occluder('rack-west', [[602,492],[862,342]], [548,274],[808,132],[864,172],[862,342],[602,492],[550,456]),
  occluder('rack-east', [[792,606],[1050,456]], [736,386],[998,244],[1054,284],[1050,456],[792,606],[738,568]),
  occluder('receiving-archway-left', [[1036,802],[1086,772]], [1032,576],[1088,544],[1088,772],[1036,802]),
  occluder('receiving-archway-top', [[1082,774],[1238,684]], [1082,544],[1238,454],[1238,546],[1082,636]),
  occluder('receiving-archway-right', [[1236,686],[1314,642]], [1236,454],[1312,408],[1314,642],[1236,686]),
];
