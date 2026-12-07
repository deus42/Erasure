import Phaser from 'phaser';
import { toPlate } from '../episode/augustGeometry';
import type { EpisodeZoneId } from '../episode/zoneRegistry';
import { zoneSightDistance, SIGHT_MIN_DOT, SIGHT_RANGE } from '../episode/hidzuEpisode';
import type { WorldPoint } from '../layout/types';

type VisionMode = 'ambient' | 'observing' | 'alert';
const HALF_ANGLE = Math.acos(SIGHT_MIN_DOT);
const SEGMENTS = 26;
// Outer to inner. The seven translucent washes composite to 0.24 at the apex.
const WASH_ALPHA = [.035, .031, .035, .043, .048, .042, .035] as const;
const ORIGIN = toPlate({ x: 0, y: 0 });
const AX = toPlate({ x: 1, y: 0 });
const AY = toPlate({ x: 0, y: 1 });

/** Reuse the clipped ray fan for fill, edges and the alert pulse. */
export class SightCone {
  private readonly ink: Phaser.GameObjects.Graphics;
  private readonly rays = Array.from({ length: SEGMENTS + 1 }, () => ({ dx: 0, dy: 0, hit: 0 }));
  private readonly direction = { x: 0, y: 0 };
  // The play-check also reads the last rendered pose to time the cooler sweep.
  private readonly previous = {
    position: { x: NaN, y: NaN }, facing: { x: NaN, y: NaN },
    range: NaN, zone: 'street' as EpisodeZoneId, mode: 'ambient' as VisionMode,
  };

  constructor(scene: Phaser.Scene, private readonly camera: boolean) {
    this.ink = scene.add.graphics().setDepth(-1).setVisible(false);
  }

  hide(): void {
    this.ink.setVisible(false);
  }

  draw(position: WorldPoint, facing: WorldPoint, visible: boolean, mode: VisionMode,
    zone: EpisodeZoneId = 'street', range = SIGHT_RANGE, pulse = 1): void {
    const ink = this.ink.setVisible(visible);
    if (!visible) return;
    // Leave headroom for the pulse so it never invalidates cached geometry.
    ink.setAlpha(mode === 'alert' ? pulse / 1.1 : 1);
    const prev = this.previous;
    const moved = prev.position.x !== position.x || prev.position.y !== position.y ||
      prev.facing.x !== facing.x || prev.facing.y !== facing.y || prev.range !== range || prev.zone !== zone;
    if (!moved && prev.mode === mode) return;
    if (moved) {
      prev.position.x = position.x;
      prev.position.y = position.y;
      prev.facing.x = facing.x;
      prev.facing.y = facing.y;
      prev.range = range;
      prev.zone = zone;
      const angle = Math.atan2(facing.y, facing.x);
      for (let i = 0; i <= SEGMENTS; i++) {
        const bearing = angle - HALF_ANGLE + 2 * HALF_ANGLE * i / SEGMENTS;
        const direction = this.direction;
        direction.x = Math.cos(bearing);
        direction.y = Math.sin(bearing);
        const ray = this.rays[i];
        ray.hit = zoneSightDistance(zone, position, direction, range);
        ray.dx = (AX.x - ORIGIN.x) * direction.x + (AY.x - ORIGIN.x) * direction.y;
        ray.dy = (AX.y - ORIGIN.y) * direction.x + (AY.y - ORIGIN.y) * direction.y;
      }
      ink.setPosition(ORIGIN.x + (AX.x - ORIGIN.x) * position.x + (AY.x - ORIGIN.x) * position.y,
        ORIGIN.y + (AX.y - ORIGIN.y) * position.x + (AY.y - ORIGIN.y) * position.y);
    }
    prev.mode = mode;
    ink.clear();
    const alert = mode === 'alert';
    const fill = alert ? 0xdc5749 : this.camera ? 0x6bc2d6 : 0xd4ae77;
    const edge = alert ? 0xffb06b : this.camera ? 0x9be0ee : 0xe5c898;
    const clarity = alert ? 1.30 * 1.1 : mode === 'observing' ? 1.22 : 1;
    const edgeAlpha = alert ? .72 * 1.1 : mode === 'observing' ? .66 : this.camera ? .54 : .48;
    for (let i = 0; i < WASH_ALPHA.length; i++) {
      const radius = range * (1 - i / WASH_ALPHA.length);
      ink.fillStyle(fill, WASH_ALPHA[i] * clarity * (this.camera ? 1.1 : 1)).beginPath().moveTo(0, 0);
      for (const ray of this.rays) {
        const d = Math.min(ray.hit, radius);
        ink.lineTo(ray.dx * d, ray.dy * d);
      }
      ink.closePath().fillPath();
    }
    const first = this.rays[0], last = this.rays[SEGMENTS];
    ink.lineStyle(.85, edge, edgeAlpha * .45)
      .lineBetween(0, 0, first.dx * first.hit, first.dy * first.hit)
      .lineBetween(0, 0, last.dx * last.hit, last.dy * last.hit);
    ink.lineStyle(1, edge, edgeAlpha).beginPath().moveTo(first.dx * first.hit, first.dy * first.hit);
    for (let i = 1; i <= SEGMENTS; i++) {
      const ray = this.rays[i];
      ink.lineTo(ray.dx * ray.hit, ray.dy * ray.hit);
    }
    ink.strokePath().fillStyle(edge, edgeAlpha * .6).fillCircle(0, 0, 1.55);
  }
}
