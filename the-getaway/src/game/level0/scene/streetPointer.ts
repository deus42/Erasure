import type Phaser from 'phaser';
import type { WorldPoint } from '../layout/types';
import { STREET_CURSORS, type StreetCursorMode } from './streetCursors';

const CYAN = 0x6bd1ea;
const AMBER = 0xeaa243;
const BLOCKED = 0xd9735b;
const RIPPLE_MS = 420;
const REJECTION_MS = 260;
const DISSOLVE_MS = 180;
const TETHER_FADE_DISTANCE = 0.85;

// Graphics.strokeEllipse allocates an ellipse and an array of points on each call.
const UNIT_RING = Array.from({ length: 32 }, (_, index) => {
  const angle = index * Math.PI / 16;
  return { x: Math.cos(angle), y: 0.5 * Math.sin(angle) };
});

/** Plate-space feedback for the current direct movement command. */
export class StreetPointer {
  cursorMode: StreetCursorMode = 'default';
  destinationActive = false;
  private readonly graphics: Phaser.GameObjects.Graphics;
  private readonly target = { x: 0, y: 0 };
  private readonly rejected = { x: 0, y: 0 };
  private color = CYAN;
  private rippleAt = -Infinity;
  private rejectedAt = -Infinity;
  private dissolveAt = -Infinity;

  private readonly input: Phaser.Input.InputPlugin;

  constructor(scene: Phaser.Scene, private readonly reducedMotion: boolean) {
    this.input = scene.input;
    this.graphics = scene.add.graphics().setDepth(-0.25);
    this.input.setDefaultCursor(STREET_CURSORS.default);
  }

  moveTo(plate: WorldPoint, interact: boolean, time: number): void {
    this.target.x = plate.x;
    this.target.y = plate.y;
    this.color = interact ? AMBER : CYAN;
    this.destinationActive = true;
    this.rippleAt = time;
    this.rejectedAt = this.dissolveAt = -Infinity;
  }

  reject(plate: WorldPoint, time: number): void {
    this.rejected.x = plate.x;
    this.rejected.y = plate.y;
    this.rejectedAt = time;
    this.rippleAt = -Infinity;
  }

  draw(time: number, exploring: boolean, mode: StreetCursorMode, hover: WorldPoint | null,
    heroFoot: WorldPoint, remaining: number | null): void {
    if (mode !== this.cursorMode) {
      this.input.setDefaultCursor(STREET_CURSORS[mode]);
      this.cursorMode = mode;
    }
    const g = this.graphics.clear().setVisible(exploring);
    if (!exploring) {
      this.destinationActive = false;
      this.rippleAt = this.dissolveAt = this.rejectedAt = -Infinity;
      return;
    }

    if (hover) {
      const interact = mode === 'interact';
      const color = interact ? AMBER : 0x82d8ec;
      g.lineStyle(1, color, interact ? 0.48 : 0.26);
      this.ring(hover, interact ? 13 : 9);
      g.fillStyle(color, 0.42).fillCircle(hover.x, hover.y, 1.6);
    }

    const ripple = (time - this.rippleAt) / RIPPLE_MS;
    if (!this.reducedMotion && ripple < 1) {
      g.lineStyle(1, this.color, 0.78 * (1 - ripple));
      this.ring(this.target, 22 - 16 * (1 - ripple) ** 2);
    }

    if (remaining === null && this.destinationActive) this.dissolveAt = time;
    this.destinationActive = remaining !== null;
    if (remaining !== null) this.tether(heroFoot, remaining);
    const alpha = this.destinationActive ? 1 : 1 - (time - this.dissolveAt) / DISSOLVE_MS;
    if (alpha > 0) {
      const { x, y } = this.target;
      const breath = this.reducedMotion ? 1 : 1 + 0.12 * Math.sin(time * 0.006);
      const radius = 9.5 * breath;
      g.lineStyle(3, this.color, 0.13 * alpha);
      this.ring(this.target, radius);
      g.lineStyle(1, this.color, 0.72 * alpha);
      this.ring(this.target, radius);
      g.fillStyle(this.color, 0.9 * alpha).beginPath()
        .moveTo(x - 2.8, y).lineTo(x, y - 1.7).lineTo(x + 2.8, y).lineTo(x, y + 1.7).closePath().fillPath();
    }

    const rejection = (time - this.rejectedAt) / REJECTION_MS;
    if (rejection < 1) {
      const { x, y } = this.rejected;
      g.lineStyle(1, BLOCKED, 0.8 * (1 - rejection));
      this.ring(this.rejected, this.reducedMotion ? 8 : 12 - 6 * rejection);
      g.lineBetween(x - 3, y - 1.8, x + 3, y + 1.8).lineBetween(x - 3, y + 1.8, x + 3, y - 1.8);
    }
  }

  private ring(center: WorldPoint, radius: number): void {
    const g = this.graphics.beginPath().moveTo(center.x + radius, center.y);
    for (let i = 1; i < UNIT_RING.length; i++) {
      g.lineTo(center.x + radius * UNIT_RING[i].x, center.y + radius * UNIT_RING[i].y);
    }
    g.closePath().strokePath();
  }

  private tether(foot: WorldPoint, distance: number): void {
    const dx = this.target.x - foot.x, dy = this.target.y - foot.y;
    const length = Math.hypot(dx, dy);
    const g = this.graphics.lineStyle(1, this.color, 0.26 * Math.min(1, distance / TETHER_FADE_DISTANCE));
    for (let start = 0; start < length; start += 9) {
      const end = Math.min(start + 4, length);
      g.lineBetween(foot.x + dx * start / length, foot.y + dy * start / length,
        foot.x + dx * end / length, foot.y + dy * end / length);
    }
  }

  destroy(): void {
    this.graphics.destroy();
  }
}
