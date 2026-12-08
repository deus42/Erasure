import { AUGUST_FOOTPRINTS, inAlleyCover } from './augustGeometry';
import { getZoneGeometry, type EpisodeZoneId } from './zoneRegistry';
import type { WorldPoint, WorldPolygon } from '../layout/types';

export type PlayerStance = 'walk' | 'sneak';
export type TacticalCommand = 'toggle-sneak' | 'toggle-umbrella' | 'toggle-distract-aim' | 'cancel-distract-aim';
export const TACTICAL_COMMAND_EVENT = 'level0:tactical-command';
export const TACTICAL_AIM_EVENT = 'level0:tactical-aim';

export interface ActiveDistraction {
  position: WorldPoint;
  remaining: number;
  radius: number;
  source: 'token' | 'breaker';
}

export interface TacticalState {
  stance: PlayerStance;
  inCover: boolean;
  umbrellaOwned: boolean;
  umbrellaOpen: boolean;
  distractionsLeft: number;
  distractionCooldown: number;
  activeDistraction: ActiveDistraction | null;
}

export const MOVE_SPEED: Record<PlayerStance, number> = { walk: 3.4, sneak: 2.0 };
export const UMBRELLA_SPEED_FACTOR = 0.82;
export const INITIAL_DISTRACTIONS = 3;
export const DISTRACTION_DURATION_SECONDS = 7;
export const DISTRACTION_COOLDOWN_SECONDS = 2.5;
export const DISTRACTION_VISUAL_RADIUS = 3.2;
export const DISTRACTION_HEARING_RANGE = 6.5;
export const MAX_THROW_RANGE = 5.5;
export const COVER_EDGE_DISTANCE = 0.65;
export const SNEAK_SIGHT_RANGE = 4.8;
export const COVER_SIGHT_RANGE = 3.2;
export const SNEAK_CONCERN_FACTOR = 0.75;
export const GUARD_INVESTIGATE_SPEED = 1.05;

export const createInitialTacticalState = (): TacticalState => ({
  stance: 'walk', inCover: false, umbrellaOwned: true, umbrellaOpen: false,
  distractionsLeft: INITIAL_DISTRACTIONS, distractionCooldown: 0, activeDistraction: null,
});

type CanStand = (point: WorldPoint) => boolean;
type SightDistance = (origin: WorldPoint, direction: WorldPoint, range: number) => number;

export function edgeDistanceSquared(point: WorldPoint, a: WorldPoint, b: WorldPoint): number {
  const dx = b.x - a.x, dy = b.y - a.y;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared ? Math.max(0, Math.min(1,
    ((point.x - a.x) * dx + (point.y - a.y) * dy) / lengthSquared)) : 0;
  return (point.x - a.x - t * dx) ** 2 + (point.y - a.y - t * dy) ** 2;
}

export function moveWithPolygonSlide(origin: WorldPoint, velocity: WorldPoint, stepDistance: number,
  canStand: CanStand, polygons: readonly WorldPolygon[]): WorldPoint {
  if (!stepDistance || (!velocity.x && !velocity.y)) return origin;
  const direct = { x: origin.x + velocity.x * stepDistance, y: origin.y + velocity.y * stepDistance };
  if (canStand(direct)) return direct;

  let best = origin;
  let bestProgress = 0;
  function tryTangent(x: number, y: number): void {
    const dot = velocity.x * x + velocity.y * y;
    if (Math.abs(dot) <= 0.15) return;
    for (const fraction of [1, 0.5]) {
      const along = dot * stepDistance * fraction;
      const progress = dot * along;
      if (progress <= bestProgress) return;
      const candidate = { x: origin.x + along * x, y: origin.y + along * y };
      if (canStand(candidate)) {
        best = candidate;
        bestProgress = progress;
        return;
      }
    }
  }

  for (const polygon of polygons) {
    for (let i = 0; i < polygon.length; i++) {
      const a = polygon[i], b = polygon[(i + 1) % polygon.length];
      if (edgeDistanceSquared(origin, a, b) > 1.2 ** 2) continue;
      const length = Math.hypot(b.x - a.x, b.y - a.y);
      if (length) tryTangent((b.x - a.x) / length, (b.y - a.y) / length);
    }
  }
  tryTangent(1, 0);
  tryTangent(0, 1);
  return best;
}

const cafeTables = AUGUST_FOOTPRINTS.find(region => region.id === 'cafe-tables')!.polygon;
const CAFE_CLEAR_SIGHT_DISTANCE = 4.5;

export function isPointInTacticalCover(player: WorldPoint, stance: PlayerStance,
  observers: readonly WorldPoint[], sightDistance: SightDistance, zone: EpisodeZoneId = 'street'): boolean {
  if (stance !== 'sneak' || !observers.length) return false;
  if (zone === 'street' && cafeTables.some((a, i) =>
    edgeDistanceSquared(player, a, cafeTables[(i + 1) % cafeTables.length]) <= COVER_EDGE_DISTANCE ** 2)) {
    // The low awning screens a crouched player from distant observers on either side.
    for (const observer of observers) {
      const dx = player.x - observer.x, dy = player.y - observer.y;
      const distance = Math.hypot(dx, dy);
      if (distance === 0 || (distance < CAFE_CLEAR_SIGHT_DISTANCE &&
          sightDistance(observer, { x: dx / distance, y: dy / distance }, distance) >= distance - 1e-6)) return false;
    }
    return true;
  }
  const nearby = getZoneGeometry(zone).cover.filter(({ polygon }) => polygon.some((a, i) =>
    edgeDistanceSquared(player, a, polygon[(i + 1) % polygon.length]) <= COVER_EDGE_DISTANCE ** 2));
  if (!nearby.length && !(zone === 'street' && inAlleyCover(player))) return false;

  let nearest = observers[0], closest = Infinity;
  for (const observer of observers) {
    const dx = player.x - observer.x, dy = player.y - observer.y;
    const distance = Math.hypot(dx, dy);
    if (distance > 0 && sightDistance(observer, { x: dx / distance, y: dy / distance }, distance) < distance - 1e-6) {
      return true;
    }
    if (distance < closest) {
      nearest = observer;
      closest = distance;
    }
  }
  return nearby.some(({ center }) =>
    (player.x - center.x) * (nearest.x - center.x) + (player.y - center.y) * (nearest.y - center.y) < 0.15);
}

export function nearestWalkableTarget(target: WorldPoint, origin: WorldPoint, canStand: CanStand): WorldPoint {
  for (let i = 0; i < 16; i++) {
    const t = i / 16;
    const point = { x: target.x + (origin.x - target.x) * t, y: target.y + (origin.y - target.y) * t };
    if (canStand(point)) return point;
  }
  return origin;
}
