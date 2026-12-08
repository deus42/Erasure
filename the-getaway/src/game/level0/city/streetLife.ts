import { AUGUST_ANCHORS, AUGUST_POST, CAFE_GUEST_SEAT, fromPlate, toPlate } from '../episode/augustGeometry';
import { EVENING } from '../episode/eveningTimetable';
import type { WorldPoint } from '../layout/types';
import { LEVEL0_TIME_SCALE } from '../runtime/worldClock';

const WIND_DOWN = EVENING.curfew - 15;
export const guestLeaveMinute = EVENING.curfew - 10;
const EXIT_SPEED = 1.8;
const CONTACT_SPEED = 1.55;
const EDGE_FADE_PX = 28;

export const cafeStateAt = (minute: number): 'open' | 'shuttersClosed' =>
  minute < EVENING.curfew ? 'open' : 'shuttersClosed';

function route(...points: WorldPoint[]) {
  let length = 0;
  const segments = points.slice(1).map((end, i) => {
    const start = points[i];
    const dx = end.x - start.x, dy = end.y - start.y;
    const distance = Math.hypot(dx, dy);
    const offset = length;
    length += distance;
    const a = toPlate(start), b = toPlate(end);
    return { start, offset, until: length, dx: dx / distance, dy: dy / distance,
      pixelsPerUnit: Math.hypot(a.x - b.x, a.y - b.y) / distance };
  });
  return { segments, length };
}
type StreetRoute = ReturnType<typeof route>;
const pin = fromPlate;
const westCafe = pin(12, 309), westStop = pin(495, 978), eastExit = pin(1572, 925);

// The two west crossings meet the pavement on opposite sides of the shelter.
export const WALKER_ROUTES = [
  route(westCafe, pin(510, 572), pin(565, 602), pin(540, 648),
    pin(462, 753), pin(513, 800), pin(550, 869), westStop),
  route(eastExit, pin(1192, 733), pin(1128, 692), pin(1152, 616),
    pin(1240, 545), pin(971, 479), pin(943, 466), pin(794, 536),
    pin(663, 593), pin(568, 605), pin(498, 579), westCafe),
  route(pin(1567, 152), pin(1220, 352), pin(1151, 379), pin(1081, 365),
    pin(951, 436), pin(952, 472), pin(1203, 558), pin(1139, 632), pin(1118, 695),
    pin(1186, 750), pin(1572, 938)),
] as const;

export const DEPARTURE_ROUTES = {
  cafeGuest: route(pin(CAFE_GUEST_SEAT.x, CAFE_GUEST_SEAT.y), pin(578, 566), pin(593, 596), pin(548, 648),
    pin(487, 750), pin(534, 816), pin(558, 874), westStop),
  brant: route(AUGUST_ANCHORS.brant, pin(863, 462), pin(972, 427), pin(1080, 376),
    pin(1163, 383), pin(1223, 357), pin(1567, 153)),
  naila: route(AUGUST_ANCHORS.naila, pin(476, 846), pin(535, 886), pin(485, 978)),
  commuter: route(AUGUST_POST.commuter, pin(444, 880), pin(444, 917), pin(395, 978)),
} as const;
export type DepartureId = keyof typeof DEPARTURE_ROUTES;
export const DEPARTURE_IDS = ['cafeGuest', 'brant', 'naila', 'commuter'] as const;
const LEAVES = { cafeGuest: guestLeaveMinute, brant: EVENING.banLeaves, naila: EVENING.curfew, commuter: EVENING.curfew };
const DIALOGUE = { cafeGuest: undefined, brant: 'brant', naila: 'naila', commuter: 'blend' };
const WALKERS = [
  { speed: 1.36, phase: .49 }, { speed: 1.52, phase: .30 }, { speed: 1.28, phase: .21 },
] as const;

interface StreetPose {
  position: WorldPoint;
  facing: WorldPoint;
  /** Distance along the route in world units. */
  progress: number;
  edgeAlpha: number;
}
interface Walker extends StreetPose {
  active: boolean;
  direction: number;
}
export interface StreetDeparture extends StreetPose {
  status: 'present' | 'departing' | 'departed';
}
export interface StreetLifeState {
  walkers: Walker[];
  departures: Record<DepartureId, StreetDeparture>;
  windingDown: boolean;
}

function locate(actor: StreetPose, path: StreetRoute, distance: number, direction: number, fadeStart: boolean): void {
  actor.progress = Math.max(0, Math.min(path.length, distance));
  const segments = path.segments;
  let i = 0;
  while (i < segments.length - 1 && actor.progress > segments[i].until) i++;
  const s = segments[i];
  const local = actor.progress - s.offset;
  actor.position.x = s.start.x + local * s.dx;
  actor.position.y = s.start.y + local * s.dy;
  actor.facing.x = s.dx * direction;
  actor.facing.y = s.dy * direction;
  const endFade = (path.length - actor.progress) * segments[segments.length - 1].pixelsPerUnit;
  const startFade = fadeStart ? actor.progress * segments[0].pixelsPerUnit : EDGE_FADE_PX;
  actor.edgeAlpha = Math.min(1, startFade / EDGE_FADE_PX, endFade / EDGE_FADE_PX);
}

function cruise(actor: Walker, path: StreetRoute, distance: number): void {
  const phase = ((actor.direction > 0 ? actor.progress : 2 * path.length - actor.progress) + distance) % (2 * path.length);
  actor.direction = phase < path.length ? 1 : -1;
  locate(actor, path, actor.direction > 0 ? phase : 2 * path.length - phase, actor.direction, true);
}

function windDown(actor: Walker, path: StreetRoute, distance: number, starting: boolean): void {
  if (starting) actor.direction = actor.progress < path.length / 2 ? -1 : 1;
  locate(actor, path, actor.progress + actor.direction * distance, actor.direction, true);
  actor.active = actor.progress > 0 && actor.progress < path.length;
}

const initialPose = (): StreetPose => ({ progress: 0, edgeAlpha: 1, position: { x: 0, y: 0 }, facing: { x: 0, y: 1 } });

export function resetStreetLife(minute: number): StreetLifeState {
  const secondsPerMinute = 60 / LEVEL0_TIME_SCALE;
  const windingDown = minute >= WIND_DOWN;
  const walkers = WALKER_ROUTES.map((path, i) => {
    const { phase, speed } = WALKERS[i];
    const walker: Walker = { ...initialPose(), active: minute >= EVENING.start && minute < EVENING.curfew, direction: 1 };
    const minutes = Math.max(0, Math.min(minute, WIND_DOWN) - EVENING.start);
    cruise(walker, path, phase * path.length + minutes * secondsPerMinute * speed);
    if (walker.active && windingDown) windDown(walker, path, (minute - WIND_DOWN) * secondsPerMinute * EXIT_SPEED, true);
    return walker;
  });
  const departure = (id: DepartureId): StreetDeparture => {
    const departed = minute >= LEAVES[id];
    const actor: StreetDeparture = { ...initialPose(), status: departed ? 'departed' : 'present' };
    const path = DEPARTURE_ROUTES[id];
    locate(actor, path, departed ? path.length : 0, 1, false);
    return actor;
  };
  return { walkers, windingDown, departures: {
    cafeGuest: departure('cafeGuest'), brant: departure('brant'), naila: departure('naila'), commuter: departure('commuter'),
  } };
}

/** Advance only the supplied presentation state. Quest, clock and save data are read-only inputs. */
export function stepStreetLife(state: StreetLifeState, minute: number, dt: number,
  indoors: boolean, activeDialogueNode: string | null): void {
  const seconds = Math.max(0, Math.min(.05, dt));
  const windingDown = minute >= WIND_DOWN;
  for (let i = 0; i < state.walkers.length; i++) {
    const walker = state.walkers[i];
    if (minute >= EVENING.curfew || minute < EVENING.start) walker.active = false;
    if (!walker.active) continue;
    if (windingDown) windDown(walker, WALKER_ROUTES[i], EXIT_SPEED * seconds, !state.windingDown);
    else cruise(walker, WALKER_ROUTES[i], WALKERS[i].speed * seconds);
  }
  state.windingDown = windingDown;
  for (const id of DEPARTURE_IDS) {
    const actor = state.departures[id];
    if (actor.status === 'departed' || minute < LEAVES[id]) continue;
    if (actor.status === 'present' && activeDialogueNode === DIALOGUE[id]) continue;
    const path = DEPARTURE_ROUTES[id];
    const distance = indoors ? path.length : actor.progress + CONTACT_SPEED * seconds;
    locate(actor, path, distance, 1, false);
    actor.status = actor.progress >= path.length ? 'departed' : 'departing';
  }
}
