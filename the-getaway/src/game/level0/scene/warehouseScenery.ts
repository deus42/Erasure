import Phaser from 'phaser';
import { toPlate } from '../episode/augustGeometry';
import { WAREHOUSE_CAMERA, warehouseCameraPose } from '../episode/warehouseGeometry';
import type { WorldPoint } from '../layout/types';
import { cameraMount, PROP_SCALE, softLight } from './augustScenery';

// Painted control faces in plate pixels. The walkable interaction anchors sit at their feet.
export const WAREHOUSE_CONTROLS = {
  breaker: { x: 450, y: 253 },
  cache: { x: 1162, y: 245 },
} as const;
const SPARK_TRAVEL = [[-18, -9], [-10, -22], [2, -15], [15, -18], [23, -4], [9, 8]] as const;
const BREAKER_SPARK_MS = 280;
const TRIP_FLICKER_MS = 260;
const RECOVERY_FLICKER_MS = 180;
const COOLER_FLASH_MS = 380;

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

export function createWarehouseDevices(scene: Phaser.Scene, reducedMotion: boolean) {
  const { breaker, cache } = WAREHOUSE_CONTROLS;
  const fixtures = [
    softLight(scene, 1220, 770, 160, 82, 0xffb35b, .23, -2),
    softLight(scene, 1150, 720, 210, 62, 0xffb463, .15, -1.8).setAngle(-24),
    softLight(scene, cache.x, cache.y, 150, 100, 0x72ddf0, .28, -2),
    softLight(scene, 1440, 393, 90, 62, 0xffb16a, .26, -2),
    softLight(scene, breaker.x, breaker.y, 14, 12, 0x7ae4cc, .55, 350),
  ];
  const fixtureAlphas = fixtures.map(light => light.alpha);
  const mist = [[1105, 328], [1140, 305], [1171, 320]].map(([x, y], i) => ({
    x, y, wisp: softLight(scene, x, y, 68 + i * 8, 15 + i * 2, 0x9beeff, .11, -1.6),
  }));
  const exit = softLight(scene, 280, 580, 68, 34, 0x69ed98, .30, 750);
  const dim = scene.add.rectangle(0, 0, 1586, 992, 0x081020, .54).setOrigin(0).setDepth(2300);
  const foot = toPlate(WAREHOUSE_CAMERA.position);
  const camera = scene.add.image(0, 0, 'august:camera').setScale(PROP_SCALE).setDepth(foot.y);
  const led = softLight(scene, 0, 0, 6, 6, 0xffffff, .7, foot.y + .1);
  // Scene-owned display objects are reused on each trip and destroyed with the display list.
  const spark = softLight(scene, breaker.x, breaker.y, 44, 38, 0xffe6b2, 0, 2301);
  const flecks = scene.add.graphics().setPosition(breaker.x, breaker.y).setDepth(2302);
  const frost = softLight(scene, cache.x, cache.y, 86, 62, 0xb1f4ff, 0, 2301);
  const ring = scene.add.ellipse(cache.x, cache.y, 60, 42).setStrokeStyle(2, 0xacf2ff).setDepth(2302);
  const caseGlint = softLight(scene, 0, 0, 11, 9, 0xd7fbff, 0, 0);
  let tripAt = -Infinity, recoveryAt = -Infinity, unlockAt = -Infinity;
  let wasBlackout = false;

  return {
    triggerBreakerTrip(nowMs: number) {
      if (!reducedMotion) tripAt = nowMs;
    },
    triggerCoolerUnlock(nowMs: number) {
      if (!reducedMotion) unlockAt = nowMs;
    },
    reset() {
      tripAt = recoveryAt = unlockAt = -Infinity;
      wasBlackout = false;
    },
    update(seconds: number, blackout: boolean, looped: boolean, carriedCase: Phaser.GameObjects.Image) {
      const now = scene.time.now;
      if (wasBlackout && !blackout && !reducedMotion) recoveryAt = now;
      wasBlackout = blackout;
      const tripAge = now - tripAt;
      const recoveryAge = now - recoveryAt;
      let lightLevel = blackout ? 0 : 1;
      if (blackout && tripAge < TRIP_FLICKER_MS) {
        const t = Phaser.Math.Clamp(tripAge / TRIP_FLICKER_MS, 0, 1);
        lightLevel = .70 * (1 - t) * Math.sin(2 * Math.PI * t) ** 2;
      } else if (!blackout && recoveryAge < RECOVERY_FLICKER_MS) {
        const t = Phaser.Math.Clamp(recoveryAge / RECOVERY_FLICKER_MS, 0, 1);
        lightLevel = 1 - .38 * (1 - t) * Math.cos(Math.PI * t) ** 2;
      }
      dim.setVisible(lightLevel < 1).setAlpha(1 - lightLevel);
      for (let i = 0; i < fixtures.length; i++) {
        fixtures[i].setVisible(lightLevel > 0).setAlpha(fixtureAlphas[i] * lightLevel);
      }
      for (let i = 0; i < mist.length; i++) {
        const { wisp, x, y } = mist[i];
        const drift = reducedMotion ? 0 : Math.sin(seconds * .36 + i * 2);
        const lift = reducedMotion ? 0 : Math.sin(seconds * .23 + i);
        wisp.setPosition(x + drift * 13, y + lift * 4)
          .setVisible(lightLevel > 0).setAlpha((.115 + .035 * drift) * lightLevel);
      }
      const sparking = tripAge < BREAKER_SPARK_MS;
      spark.setVisible(sparking);
      flecks.setVisible(sparking);
      if (sparking) {
        const t = Phaser.Math.Clamp(tripAge / BREAKER_SPARK_MS, 0, 1);
        spark.setAlpha(.8 * (1 - t) ** 2);
        flecks.clear().lineStyle(1.4, 0xffe6b2, .92 * (1 - t));
        for (const [dx, dy] of SPARK_TRAVEL) {
          const x = dx * t, y = dy * t + 5 * t * t;
          flecks.lineBetween(x, y, x + dx * .16, y + dy * .16);
        }
      }
      const frostAge = now - unlockAt;
      const flashing = frostAge < COOLER_FLASH_MS;
      frost.setVisible(flashing);
      ring.setVisible(flashing);
      caseGlint.setVisible(flashing && carriedCase.visible);
      if (flashing) {
        const t = Phaser.Math.Clamp(frostAge / COOLER_FLASH_MS, 0, 1);
        frost.setAlpha(.42 * (1 - t));
        ring.setScale(.22 + t).setAlpha(.42 * (1 - t));
        caseGlint.setPosition(carriedCase.x + (t - .5) * 7, carriedCase.y + 4)
          .setDepth(carriedCase.depth + .01).setAlpha(.84 * Math.sin(Math.PI * t));
      }
      exit.setAlpha(reducedMotion ? .32 : .31 + .06 * Math.sin(seconds * 2));
      const mount = cameraMount(WAREHOUSE_CAMERA.position, warehouseCameraPose(seconds).facing);
      camera.setFlipX(mount.flip).setOrigin(mount.flip ? .18 : .82, .75).setPosition(mount.x, mount.y);
      led.setPosition(mount.lens.x, mount.lens.y).setVisible(!blackout).setTint(looped ? 0x63d9e3 : 0xff975e);
    },
  };
}
