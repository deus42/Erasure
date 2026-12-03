import Phaser from 'phaser';
import { toPlate } from '../episode/augustGeometry';
import type { EpisodeZoneId } from '../episode/zoneRegistry';
import { zoneSightDistance, SIGHT_MIN_DOT, SIGHT_RANGE } from '../episode/hidzuEpisode';
import type { WorldPoint } from '../layout/types';

type VisionMode = 'ambient' | 'observing' | 'alert';
const STYLE = {
  ambient: { bandAlpha: .04, edgeAlpha: .36 },
  observing: { bandAlpha: .07, edgeAlpha: .52 },
  alert: { bandAlpha: .085, edgeAlpha: .62 },
};
const HALF_ANGLE = Math.acos(SIGHT_MIN_DOT);
const SEGMENTS = 26;
const BANDS = 4;

/** Shade concentric bands inside the same clipped sight lines used by the simulation. */
export class SightCone {
  private readonly ink: Phaser.GameObjects.Graphics;
  private previous: { position: WorldPoint; facing: WorldPoint; mode: VisionMode; range: number; zone: EpisodeZoneId } | null = null;

  constructor(scene: Phaser.Scene, private readonly camera: boolean) {
    this.ink = scene.add.graphics().setDepth(-1);
  }

  hide(): void {
    this.ink.setVisible(false);
  }

  draw(position: WorldPoint, facing: WorldPoint, visible: boolean, alert: boolean,
    mode: VisionMode = alert ? 'alert' : 'observing', zone: EpisodeZoneId = 'street', range = SIGHT_RANGE): void {
    this.ink.setVisible(visible);
    const prev = this.previous;
    if (!visible || (prev?.mode === mode && prev.range === range && prev.zone === zone && prev.position.x === position.x && prev.position.y === position.y &&
        prev.facing.x === facing.x && prev.facing.y === facing.y)) return;
    this.previous = { position: { ...position }, facing: { ...facing }, mode, zone, range };

    const origin = toPlate(position);
    const angle = Math.atan2(facing.y, facing.x);
    const rays = Array.from({ length: SEGMENTS + 1 }, (_, i) => {
      const bearing = angle - HALF_ANGLE + 2 * HALF_ANGLE * i / SEGMENTS;
      const direction = { x: Math.cos(bearing), y: Math.sin(bearing) };
      return { direction, hit: zoneSightDistance(zone, position, direction, range) };
    });

    const ink = this.ink.clear();
    const fill = mode === 'alert' ? 0xd95b4e : this.camera ? 0x81b9cb : 0xcfaa79;
    const edge = mode === 'alert' ? 0xffad68 : this.camera ? 0x99c8d6 : 0xd3b58a;
    const { bandAlpha, edgeAlpha } = STYLE[mode];
    for (let band = BANDS; band > 0; band--) {
      const points = rays.map(({ direction, hit }) => {
        const distance = Math.min(hit, range * band / BANDS);
        return toPlate({ x: position.x + direction.x * distance, y: position.y + direction.y * distance });
      });
      ink.fillStyle(fill, bandAlpha).fillPoints([origin, ...points], true);
      if (band === BANDS) ink.lineStyle(1, edge, edgeAlpha).strokePoints(points);
    }
  }
}
