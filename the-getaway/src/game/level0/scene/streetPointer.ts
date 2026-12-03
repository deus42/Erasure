import type Phaser from 'phaser';
import type { WorldPoint } from '../layout/types';
import { BREAKER_BLACKOUT_SECONDS } from '../episode/hidzuEpisode';
import { toPlate } from '../episode/augustGeometry';
import { DISTRACTION_DURATION_SECONDS, DISTRACTION_VISUAL_RADIUS, type ActiveDistraction } from '../episode/steering';
import { STREET_CURSORS, type StreetCursorMode } from './streetCursors';

const CYAN = 0x6bd1ea;
const AMBER = 0xeaa243;
const BLOCKED = 0xd9735b;
const RIPPLE_MS = 440;
const REJECTION_MS = 260;
const DISSOLVE_MS = 180;

// Graphics.strokeEllipse allocates an ellipse and an array of points on each call.
const UNIT_RING = Array.from({ length: 32 }, (_, index) => {
  const angle = index * Math.PI / 16;
  return { x: Math.cos(angle), y: 0.5 * Math.sin(angle) };
});

// A world-space circle seen through the same projection as the street plate.
const plateOrigin = toPlate({ x: 0, y: 0 });
const acousticRing = UNIT_RING.map(direction => {
  const point = toPlate({ x: direction.x, y: direction.y * 2 });
  return { x: point.x - plateOrigin.x, y: point.y - plateOrigin.y };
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
    hasDestination: boolean): void {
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
      if (mode === 'talk') {
        g.lineStyle(3, AMBER, .16);
        this.ring(hover, 13.5);
        g.lineStyle(1, AMBER, .62);
        this.ring(hover, 13.5);
        g.fillStyle(AMBER, .65).fillCircle(hover.x, hover.y, 1.5);
      } else if (mode === 'interact') {
        g.lineStyle(1, AMBER, .50);
        this.ring(hover, 11);
      } else if (mode === 'default') {
        g.lineStyle(1, CYAN, .30);
        this.ring(hover, 8.5);
        g.fillStyle(CYAN, .42).fillCircle(hover.x, hover.y, 1.5);
      }
    }

    const ripple = (time - this.rippleAt) / RIPPLE_MS;
    if (!this.reducedMotion && ripple < 1) {
      const ease = 1 - (1 - ripple) ** 2;
      g.lineStyle(2, this.color, .30 * (1 - ripple));
      this.ring(this.target, 8 + 21 * ease);
      g.lineStyle(1, this.color, .78 * (1 - ripple));
      this.ring(this.target, 5 + 17 * ease);
    }

    if (!hasDestination && this.destinationActive) this.dissolveAt = time;
    this.destinationActive = hasDestination;
    const alpha = this.destinationActive ? 1 : 1 - (time - this.dissolveAt) / DISSOLVE_MS;
    if (alpha > 0) {
      const { x, y } = this.target;
      const breath = this.reducedMotion ? 1 : 1 + 0.12 * Math.sin(time * 0.006);
      const radius = 9.5 * breath;
      g.lineStyle(3, this.color, 0.13 * alpha);
      this.ring(this.target, radius);
      g.lineStyle(1, this.color, 0.72 * alpha);
      this.ring(this.target, radius);
      g.lineStyle(1, this.color, .48 * alpha);
      // Short inward ticks stay on the four diagonal corners of the beacon.
      for (let i = 4; i < UNIT_RING.length; i += 8) {
        const corner = UNIT_RING[i];
        const edgeX = x + radius * corner.x, edgeY = y + radius * corner.y;
        const outer = 2.5 / Math.hypot(corner.x, corner.y);
        g.lineBetween(edgeX + corner.x * outer, edgeY + corner.y * outer, edgeX, edgeY);
      }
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

  drawThrowAim(hand: WorldPoint, target: WorldPoint, valid: boolean): void {
    const color = valid ? AMBER : BLOCKED;
    const g = this.graphics;
    this.acousticRadius(target, DISTRACTION_VISUAL_RADIUS, color, 0.32, true);
    g.lineStyle(1.5, color, 0.82);
    const dx = target.x - hand.x, dy = target.y - hand.y;
    const lift = Math.min(42, 12 + Math.hypot(dx, dy) * 0.14);
    const arcY = (t: number) => hand.y + dy * t - 4 * lift * t * (1 - t);
    for (let i = 0; i < 24; i += 2) {
      const t = i / 24, end = (i + 1) / 24;
      g.lineBetween(hand.x + dx * t, arcY(t), hand.x + dx * end, arcY(end));
    }
    this.ring(target, 10);
    if (valid) g.fillStyle(color, 0.85).fillCircle(target.x, target.y, 1.6);
    else g.lineBetween(target.x - 4, target.y - 2, target.x + 4, target.y + 2)
      .lineBetween(target.x + 4, target.y - 2, target.x - 4, target.y + 2);
  }

  drawDistraction(active: ActiveDistraction): void {
    const duration = active.source === 'breaker' ? BREAKER_BLACKOUT_SECONDS : DISTRACTION_DURATION_SECONDS;
    const age = duration - active.remaining;
    const center = toPlate(active.position);
    const phase = this.reducedMotion ? 1 : (age % 1.2) / 1.2;
    const fade = Math.min(1, active.remaining);
    this.acousticRadius(center, active.radius * (0.15 + 0.85 * phase), AMBER,
      fade * (this.reducedMotion ? 0.32 : 0.62 - 0.5 * phase), false);
  }

  private acousticRadius(center: WorldPoint, radius: number, color: number, alpha: number, fill: boolean): void {
    const g = this.graphics.lineStyle(1, color, alpha).beginPath();
    for (const [i, offset] of acousticRing.entries()) {
      const x = center.x + radius * offset.x, y = center.y + radius * offset.y;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.closePath();
    if (fill) g.fillStyle(color, 0.045).fillPath();
    g.strokePath();
  }

  private ring(center: WorldPoint, radius: number): void {
    const g = this.graphics.beginPath().moveTo(center.x + radius, center.y);
    for (let i = 1; i < UNIT_RING.length; i++) {
      g.lineTo(center.x + radius * UNIT_RING[i].x, center.y + radius * UNIT_RING[i].y);
    }
    g.closePath().strokePath();
  }

  destroy(): void {
    this.graphics.destroy();
  }
}
