import { WAREHOUSE_FIXTURES } from './warehouseScenery';
import { WAREHOUSE_PATROL_LOOP, WAREHOUSE_CAMERA, warehouseCameraPose, STREET_DOORS } from '../episode/warehouseGeometry';
import { DEVICE_NAMES } from '../episode/hidzuKnowledge';
import Phaser from 'phaser';
import { dialogueLine, type Level0DialogueLineId } from '../../../content/levels/level0/dialogueCopy';
import { AUGUST_ANCHORS, AUGUST_POST, toPlate } from '../episode/augustGeometry';
import type { BorrowedNameState } from '../episode/hidzuOperation';
import type { WorldPoint } from '../layout/types';
import { cameraMount, terminalScreen } from './augustScenery';
import { logisticsCameraPoses } from '../episode/hidzuNetwork';
import { WorldLabel } from './worldLabels';

const CYAN = 0x6bd1ea;
const AMBER = 0xeaa243;
const RED = 0xd9584f;
const SLATE = 0x869ca8;
const booth = toPlate(AUGUST_POST.fixedGuard);
const log = toPlate(AUGUST_ANCHORS.gate);
const near = toPlate(AUGUST_POST.patrolNear);
const far = toPlate(AUGUST_POST.patrolFar);

interface NodeCallout {
  point: WorldPoint;
  copy: Level0DialogueLineId | readonly [string, string];
  dx: number;
  dy: number;
}

interface LensState {
  borrowedName: BorrowedNameState;
  looped: boolean;
  indoors: boolean;
  elapsed: number;
  pulse: number;
  ukrainian: boolean;
  unit: number;
}

function segment(g: Phaser.GameObjects.Graphics, a: WorldPoint, b: WorldPoint, dash: number): void {
  if (!dash) {
    g.lineBetween(a.x, a.y, b.x, b.y);
    return;
  }
  const dx = b.x - a.x, dy = b.y - a.y;
  const length = Math.hypot(dx, dy);
  for (let pos = 0; pos < length; pos += dash * 1.8) {
    const end = Math.min(length, pos + dash);
    g.lineBetween(a.x + dx * pos / length, a.y + dy * pos / length,
      a.x + dx * end / length, a.y + dy * end / length);
  }
}

export class ObservationWiring {
  private readonly ink: Phaser.GameObjects.Graphics;
  readonly labels: WorldLabel[];
  private nodes: NodeCallout[] = [];

  constructor(scene: Phaser.Scene, dpr: number) {
    this.ink = scene.add.graphics().setDepth(2800);
    this.labels = Array.from({ length: 5 }, () => new WorldLabel(scene, 'node', dpr).setDepth(3001).setVisible(false));
  }

  hide(): void {
    this.ink.clear().setVisible(false);
    for (const label of this.labels) label.setVisible(false);
  }

  draw({ borrowedName, looped, indoors, elapsed, pulse, ukrainian, unit }: LensState): void {
    const ink = this.ink.clear().setVisible(true);
    const link = (a: WorldPoint, b: WorldPoint, color: number, dashed = false, alpha = 0.85) => {
      ink.lineStyle(1.25 * unit, color, alpha);
      segment(ink, a, b, dashed ? 5 * unit : 0);
      ink.fillStyle(color, alpha).fillCircle(a.x, a.y, 2 * unit).fillCircle(b.x, b.y, 2 * unit);
    };
    if (indoors) {
      const fixture = (id: 'breaker' | 'cache' | 'manifest') => WAREHOUSE_FIXTURES.find(f => f.id === id)!.pin;
      const lens = cameraMount(WAREHOUSE_CAMERA.position, warehouseCameraPose(elapsed).facing).lens;
      const loop = WAREHOUSE_PATROL_LOOP.map(toPlate);
      link(fixture('breaker'), lens, looped ? SLATE : CYAN, true);
      link(lens, fixture('cache'), looped ? SLATE : AMBER, true);
      loop.forEach((point, index) => link(point, loop[(index + 1) % loop.length], CYAN, true, .55));
      this.nodes = [
        { point: lens, copy: 'observation.camera', dx: 46, dy: -10 },
        { point: fixture('breaker'), copy: DEVICE_NAMES.breaker, dx: -42, dy: -10 },
        { point: fixture('cache'), copy: DEVICE_NAMES.cache, dx: 40, dy: -12 },
        { point: fixture('manifest'), copy: DEVICE_NAMES.manifest, dx: -50, dy: -8 },
        { point: loop[0], copy: ['Patrol', 'Патруль'], dx: 42, dy: -8 },
      ];
    } else {
      const [entryCamera, lockerCamera] = logisticsCameraPoses(elapsed).map(({ position, facing }) => cameraMount(position, facing).lens);
      const traced = borrowedName === 'traced_to_ban';
      const feedColor = traced ? RED : looped ? SLATE : CYAN;
      link(entryCamera, terminalScreen, feedColor, looped && !traced, traced ? pulse : 0.85);
      const logColors: Record<BorrowedNameState, number> = {
        unused: SLATE, signed_in: AMBER, traced_to_ban: RED, wiped_clean: SLATE,
      };
      link(booth, log, logColors[borrowedName], borrowedName === 'wiped_clean');
      const cargo = toPlate(STREET_DOORS.warehouse_public);
      link(lockerCamera, cargo, looped ? SLATE : AMBER, true, 0.8);
      link(near, far, CYAN, true, 0.65);
      const dx = far.x - near.x, dy = far.y - near.y;
      const length = Math.hypot(dx, dy);
      const tickX = -dy / length * 4 * unit, tickY = dx / length * 4 * unit;
      for (const fraction of [0.12, 0.88]) {
        const x = near.x + dx * fraction, y = near.y + dy * fraction;
        ink.lineBetween(x - tickX, y - tickY, x + tickX, y + tickY);
      }
      const mid = { x: (near.x + far.x) / 2, y: (near.y + far.y) / 2 };
      ink.lineBetween(mid.x - tickY - tickX, mid.y + tickX - tickY, mid.x, mid.y)
        .lineBetween(mid.x - tickY + tickX, mid.y + tickX + tickY, mid.x, mid.y);
      this.nodes = [
        { point: entryCamera, copy: 'observation.camera', dx: 62, dy: 0 },
        { point: terminalScreen, copy: 'observation.terminal', dx: -55, dy: -5 },
        { point: log, copy: 'observation.log', dx: 52, dy: 17 },
        { point: cargo, copy: 'observation.apron', dx: 65, dy: -8 },
        { point: far, copy: 'observation.blind', dx: 48, dy: -24 },
      ];
    }
    this.nodes.forEach(({ point, copy, dx, dy }, index) => {
      this.labels[index].setScale(unit).setLabel(typeof copy === 'string' ? dialogueLine(copy, ukrainian) : copy[ukrainian ? 1 : 0])
        .placeAt(point.x + dx * unit, point.y + dy * unit).setVisible(true);
    });
  }

  finishLeaders(displays: readonly WorldLabel[], displayPins: readonly { bottom: WorldPoint }[], unit: number): void {
    this.labels.forEach((label, i) => this.leader(label, this.nodes[i].point, unit));
    displays.forEach((label, i) => this.leader(label, displayPins[i].bottom, unit));
  }

  private leader(label: WorldLabel, pin: WorldPoint, unit: number): void {
    if (!label.visible) return;
    const box = label.boxBounds();
    const x = Phaser.Math.Clamp(pin.x, box.left, box.right);
    const y = Phaser.Math.Clamp(pin.y, box.top, box.bottom);
    const dx = x - pin.x, dy = y - pin.y;
    const diagonal = Math.min(Math.abs(dx), Math.abs(dy));
    const elbow = { x: pin.x + Math.sign(dx) * diagonal, y: pin.y + Math.sign(dy) * diagonal };
    this.ink.lineStyle(unit, CYAN, 0.68)
      .lineBetween(pin.x, pin.y, elbow.x, elbow.y).lineBetween(elbow.x, elbow.y, x, y)
      .fillStyle(CYAN, 0.92).fillCircle(pin.x, pin.y, 1.8 * unit);
  }
}

