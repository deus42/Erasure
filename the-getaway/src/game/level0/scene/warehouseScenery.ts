import Phaser from 'phaser';
import { toPlate } from '../episode/augustGeometry';
import { WAREHOUSE_CAMERA, warehouseCameraPose } from '../episode/warehouseGeometry';
import type { WorldPoint } from '../layout/types';
import { cameraMount, PROP_SCALE, softLight } from './augustScenery';

export const WAREHOUSE_FIXTURES = [
  { id: 'cache', pin: { x: 1162, y: 224 }, width: 150, height: 160 },
  { id: 'manifest', pin: { x: 1454, y: 412 }, width: 128, height: 110 },
  { id: 'breaker', pin: { x: 448, y: 252 }, width: 140, height: 120 },
  { id: 'exit_emergency', pin: { x: 280, y: 636 }, width: 105, height: 165 },
  { id: 'exit_public', pin: { x: 1268, y: 854 }, width: 130, height: 65 },
  { id: 'exit_service', pin: { x: 160, y: 340 }, width: 105, height: 160 },
] as const;

export function warehouseLightTint(foot: WorldPoint, blackout: boolean): number {
  if (blackout) return 0x9ca8b8;
  return foot.x > 1190 && foot.y > 550 || foot.x > 1290 && foot.y < 530 ? 0xffe6c6 : 0xd1e4ee;
}

export function createWarehouseDevices(scene: Phaser.Scene) {
  const fixtures = [
    softLight(scene, 1220, 770, 160, 82, 0xffb35b, .23, -2),
    softLight(scene, 1162, 245, 150, 100, 0x72ddf0, .28, -2),
    softLight(scene, 1440, 393, 90, 62, 0xffb16a, .26, -2),
    softLight(scene, 450, 253, 14, 12, 0x7ae4cc, .55, 350),
  ];
  const exit = softLight(scene, 280, 580, 68, 34, 0x69ed98, .30, 750);
  const dim = scene.add.rectangle(0, 0, 1586, 992, 0x081020, .54).setOrigin(0).setDepth(2300);
  const foot = toPlate(WAREHOUSE_CAMERA.position);
  const camera = scene.add.image(0, 0, 'august:camera').setScale(PROP_SCALE).setDepth(foot.y);
  const led = softLight(scene, 0, 0, 6, 6, 0xffffff, .7, foot.y + .1);
  return {
    update(seconds: number, blackout: boolean, looped: boolean, reducedMotion: boolean) {
      dim.setVisible(blackout);
      for (const light of fixtures) light.setVisible(!blackout);
      exit.setAlpha(reducedMotion ? .32 : .31 + .06 * Math.sin(seconds * 2));
      const mount = cameraMount(WAREHOUSE_CAMERA.position, warehouseCameraPose(seconds).facing);
      camera.setFlipX(mount.flip).setOrigin(mount.flip ? .18 : .82, .75).setPosition(mount.x, mount.y);
      led.setPosition(mount.lens.x, mount.lens.y).setVisible(!blackout).setTint(looped ? 0x63d9e3 : 0xff975e);
    },
  };
}
