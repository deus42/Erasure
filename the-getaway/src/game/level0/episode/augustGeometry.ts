import plate from '../../../../public/environment/august/manifest.json';
import type { WorldPoint, WorldPolygon } from '../layout/types';
import { isPointInPolygon } from '../layout/validator';

export const AUGUST_PLATE = plate;
const { origin, axisX, axisY } = plate;
const ax = axisX.x - origin.x, ay = axisX.y - origin.y;
const bx = axisY.x - origin.x, by = axisY.y - origin.y;
const determinant = ax * by - ay * bx;

const plateX = (point: WorldPoint): number => origin.x + ax * point.x + bx * point.y;
const plateY = (point: WorldPoint): number => origin.y + ay * point.x + by * point.y;

export function toPlate(point: WorldPoint): WorldPoint {
  return toPlateInto(point, { x: 0, y: 0 });
}

export function toPlateInto(point: WorldPoint, out: WorldPoint): WorldPoint {
  out.x = plateX(point);
  out.y = plateY(point);
  return out;
}

export function fromPlate(x: number, y: number): WorldPoint {
  const dx = x - origin.x, dy = y - origin.y;
  return { x: (by * dx - bx * dy) / determinant, y: (ax * dy - ay * dx) / determinant };
}

type Pixel = [number, number];
const region = (id: string, ...vertices: Pixel[]) => ({
  id, polygon: vertices.map(([x, y]) => fromPlate(x, y)),
});

const loadingApron = region('loading-apron', [1040,290],[1068,270],[1075,245],[1107,238],[1168,202],[1215,214],[1270,232],[1220,317],[1205,343],[1157,317],[1138,327],[1101,306],[1057,284]);

// Trace the street in native plate pixels. The two booth mouths are the only
// joins between the loading apron and the public pavement.
export const AUGUST_STREETS = [
  region('cafe-pavement', [10,281],[519,533],[829,388],[866,365],[1001,436],[973,467],[663,618],[550,628],[10,319]),
  region('west-road', [10,308],[565,608],[703,605],[906,771],[663,967],[11,579]),
  region('stop-pavement', [11,548],[634,880],[640,926],[503,980],[209,980],[175,851],[32,751]),
  region('main-road', [442,744],[977,455],[1141,370],[1569,147],[1569,255],[1341,408],[1331,511],[1142,649],[1099,755],[587,980],[445,980]),
  region('south-road', [716,704],[1121,680],[1134,766],[1575,960],[1575,982],[612,982]),
  region('east-pavement', [1100,695],[1138,610],[1321,493],[1325,568],[1290,629],[1308,738],[1574,880],[1574,949],[1134,772]),
  region('service-alley', [807,340],[841,269],[817,247],[832,229],[983,277],[1045,302],[1105,336],[1006,436],[960,453],[850,395]),
  region('checkpoint-pavement', [976,281],[1037,297],[1057,284],[1101,306],[1138,327],[1157,317],[1205,343],[1224,323],[1569,136],[1569,167],[1170,386],[1118,395],[973,452],[907,410]),
  loadingApron,
];

export const AUGUST_FOOTPRINTS = [
  region('cafe', [0,0],[793,0],[788,245],[842,306],[844,384],[734,445],[572,527],[520,534],[453,492],[344,426],[178,345],[0,260]),
  region('cafe-tables', [570,494],[720,428],[736,452],[600,536]),
  region('bus', [0,420],[154,500],[221,513],[220,548],[167,570],[0,475]),
  region('shelter', [145,746],[230,706],[413,809],[416,849],[338,895]),
  region('west-fence', [789,207],[986,266],[987,279],[816,229]),
  region('guard-booth', [986,273],[1024,255],[1073,276],[1037,299]),
  region('blue-kiosk', [1095,305],[1122,286],[1168,305],[1138,326]),
  region('east-fence', [1220,318],[1545,135],[1552,142],[1222,328]),
  region('warehouse', [978,103],[1302,27],[1307,167],[1168,202],[1073,256],[984,215]),
  region('corner-building', [1313,566],[1586,400],[1586,910],[1300,759],[1277,701]),
];

export const SAFEHOUSE_DOOR_ORIGIN = { x: 240, y: 260 } as const;
export const SAFEHOUSE_DOOR_PIN = { x: 373, y: 398 } as const;
export const SAFEHOUSE_DOOR_LABEL = { x: 372, y: 334 } as const;
export const SAFEHOUSE_INTERCOM_PIN = { x: 353, y: 382 } as const;
export const SAFEHOUSE_THRESHOLD = { x: 362, y: 462 } as const;

export const CAFE_AMBIENCE_ANCHOR = fromPlate(648, 474);
export const CAFE_SHUTTER_ORIGIN = { x: 490, y: 250 } as const;
export const CAFE_GUEST_SEAT = { x: 592, y: 525 } as const;
export const CAFE_STEAM_PINS = [{ x: 608, y: 486 }, { x: 702, y: 448 }] as const;

export const AUGUST_ANCHORS = {
  terrace: fromPlate(724,474),
  safehouse: fromPlate(358,464), lira: fromPlate(668,538),
  naila: fromPlate(456,812), brant: fromPlate(824,464),
  coffee: fromPlate(428,500), shrine: fromPlate(904,287),
  blend: fromPlate(454,844), gate: fromPlate(1171,358),
  camera: fromPlate(1020,307), cache: fromPlate(1095,253),
};

export const AUGUST_HIDES = {
  'hide.service_recess': fromPlate(858,326),
  'hide.maintenance_bay': fromPlate(969,292),
};

export function isUnderStreetShelter(point: WorldPoint): boolean {
  const x = plateX(point), y = plateY(point);
  // Inverse projection can put an authored edge a few ULPs outside its rectangle.
  const epsilon = 1e-9;
  const cafeAwning = x >= 518 - epsilon && x <= 838 + epsilon && y >= 392 - epsilon && y <= 546 + epsilon;
  const transitRoof = x >= 145 - epsilon && x <= 450 + epsilon && y >= 740 - epsilon && y <= 896 + epsilon;
  const { blend, safehouse } = AUGUST_ANCHORS;
  const recess = AUGUST_HIDES['hide.service_recess'];
  return cafeAwning || transitRoof
    || Math.hypot(point.x - blend.x, point.y - blend.y) <= 1.45
    || Math.hypot(point.x - safehouse.x, point.y - safehouse.y) <= 1.15
    || Math.hypot(point.x - recess.x, point.y - recess.y) <= 1.35;
}

export const AUGUST_POST = {
  spawn: fromPlate(604,572),
  publicMouth: region('public-mouth', [1147,311],[1224,339],[1216,351],[1139,323]),
  serviceMouth: region('service-mouth', [1038,280],[1107,303],[1101,315],[1031,290]),
  apron: loadingApron.polygon,
  fixedGuard: fromPlate(1150,339),
  deliveryYard: fromPlate(1190,295),
  lockerBase: fromPlate(1086,246),
  publicFacing: { x: 0, y: -1 },
  patrolNear: fromPlate(1112,276), patrolFar: fromPlate(1192,231),
  entryCamera: fromPlate(1224,315), lockerCamera: fromPlate(1179,214),
  droneCenter: fromPlate(1163,259),
  commuter: fromPlate(426,856),
};

export const onApron = (p: WorldPoint): boolean => isPointInPolygon(p, AUGUST_POST.apron);
export const inQueue = (p: WorldPoint): boolean =>
  Math.hypot(p.x - AUGUST_ANCHORS.blend.x, p.y - AUGUST_ANCHORS.blend.y) < 1.45;
export const inAlleyCover = (p: WorldPoint): boolean =>
  Object.values(AUGUST_HIDES).some(h => Math.hypot(p.x - h.x, p.y - h.y) < 1.55);

// The painted panels stand clear of the apron. Proximity is measured at
// ground level, while each label is attached to its own facade or shelter.
export const AUGUST_DISPLAYS = [
  { near: AUGUST_ANCHORS.blend, bottom: {x: 276, y: 655} },
  { near: AUGUST_ANCHORS.gate, bottom: {x: 1418, y: 189} },
  { near: AUGUST_ANCHORS.camera, bottom: {x: 900, y: 168} },
];

// A vertical slice of each silhouette sorts at the corresponding ground edge.
// Drawing the plate through these silhouettes keeps the two texture densities aligned.
export interface AugustOccluder { id: string; pixels: WorldPolygon; base: [WorldPoint, WorldPoint] }
const occluder = (id: string, edge: [Pixel, Pixel], ...silhouette: Pixel[]): AugustOccluder => ({
  id, base: [{x: edge[0][0], y: edge[0][1]}, {x: edge[1][0], y: edge[1][1]}],
  pixels: silhouette.map(([x,y]) => ({x,y})),
});
export const AUGUST_OCCLUDERS = [
  occluder('glass-shelter', [[144,753],[414,851]], [138,624],[221,594],[408,709],[424,737],[424,847],[340,896],[145,773]),
  occluder('cafe-awning', [[519,539],[843,390]], [518,365],[839,260],[845,320],[716,390],[527,458]),
  occluder('cafe-tree', [[665,452],[832,369]], [665,278],[708,213],[764,193],[813,217],[829,283],[802,334],[769,346],[752,425],[739,439],[735,351],[693,350]),
  occluder('guard-booth', [[986,273],[1037,299]], [985,203],[1024,181],[1078,198],[1072,277],[1037,298],[986,277]),
  occluder('blue-kiosk', [[1096,309],[1138,326]], [1094,233],[1127,219],[1169,234],[1164,240],[1164,311],[1138,326],[1096,309],[1097,239],[1094,237]),
  occluder('hidzu-fence', [[1221,326],[1586,122]], [1219,249],[1586,48],[1586,123],[1220,327]),
  occluder('front-right', [[1291,722],[1586,890]], [1331,327],[1586,169],[1586,899],[1291,744],[1294,647],[1315,609]),
];
