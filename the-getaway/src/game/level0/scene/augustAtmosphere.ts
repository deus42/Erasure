import Phaser from 'phaser';
import { AUGUST_PLATE, CAFE_STEAM_PINS, SAFEHOUSE_THRESHOLD } from '../episode/augustGeometry';
import type { WorldPoint } from '../layout/types';
import { softLight } from './augustScenery';

// Fixture and puddle positions are in native August plate pixels.
const CAFE = { x: 628, y: 478 };
const VENDING = { x: 408, y: 472 };
const CORNER_LAMP = { x: 514, y: 321, footY: 571 };
const CROSSING_LAMP = { x: 861, y: 301, footY: 420 };
const ALLEY_LAMP = { x: 935, y: 138 };
const GATE_BEACON = { x: 1161, y: 239, footY: 315 };
const PUDDLES = [[355, 588], [493, 693], [742, 595], [805, 611], [998, 473], [1075, 530], [1181, 354]];
const AMBER = 0xffad61;
const CRIMSON = 0xff4033;
const WEATHER_DEPTH = 2400;

function lightProximity(foot: WorldPoint, x: number, y: number, radius: number): number {
  const dx = foot.x - x, dy = foot.y - y;
  return Math.max(0, 1 - (dx * dx + dy * dy) / (radius * radius));
}

export function actorLightTint(foot: WorldPoint, cafeLevel = 1): number {
  const warm = Math.max(lightProximity(foot, CAFE.x, CAFE.y, 240) * cafeLevel,
    lightProximity(foot, SAFEHOUSE_THRESHOLD.x, SAFEHOUSE_THRESHOLD.y, 85),
    lightProximity(foot, CORNER_LAMP.x, CORNER_LAMP.footY, 110),
    lightProximity(foot, CROSSING_LAMP.x, CROSSING_LAMP.footY, 110));
  const red = lightProximity(foot, GATE_BEACON.x, GATE_BEACON.footY, 130);
  // Multiplicative tint. Local lamps warm the slate shadows without lifting black.
  const r = Math.round(225 + 26 * warm + 22 * red);
  const g = Math.round(233 + 7 * warm - 12 * red);
  const b = Math.round(245 - 22 * warm - 20 * red);
  return (r << 16) | (g << 8) | b;
}

function reflectionTexture(scene: Phaser.Scene): string {
  const key = 'august:gate-reflection';
  if (scene.textures.exists(key)) return key;
  const texture = scene.textures.createCanvas(key, 96, 192)!;
  const ctx = texture.context;
  // Broken horizontal glints taper out over a soft, elongated ground sheen.
  for (let y = 0; y < 192; y++) {
    const t = y / 192;
    const glint = Math.sin(y * 1.37 + Math.cos(y * .39) * 3);
    const radius = (7 + 34 * t) * (.81 + .19 * glint);
    const center = 43 + 5 * t + 2 * Math.sin(y * .66);
    const alpha = (.14 + .7 * Math.max(0, glint)) * (1 - t) ** 1.25;
    const gradient = ctx.createLinearGradient(center - radius, 0, center + radius, 0);
    gradient.addColorStop(0, 'transparent');
    gradient.addColorStop(.5, 'rgba(255,65,41,' + alpha + ')');
    gradient.addColorStop(1, 'transparent');
    ctx.fillStyle = gradient;
    ctx.fillRect(center - radius, y, radius * 2, 1);
  }
  texture.refresh();
  return key;
}

function rainLayer(scene: Phaser.Scene, near: boolean): Phaser.GameObjects.TileSprite {
  const key = near ? 'august:rain-near' : 'august:rain-far';
  if (!scene.textures.exists(key)) {
    const size = 512;
    const texture = scene.textures.createCanvas(key, size, size)!;
    const ctx = texture.context;
    let seed = near ? 347 : 673;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    ctx.lineWidth = near ? 1.4 : 1;
    ctx.lineCap = 'round';
    for (let i = 0; i < (near ? 19 : 30); i++) {
      const length = (near ? 16 : 8) + random() * 12;
      const x = 12 + random() * (size - 24), y = random() * (size - length);
      const alpha = near ? .14 + random() * .14 : .09 + random() * .10;
      ctx.strokeStyle = 'rgba(183,202,216,' + alpha + ')';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - length * .249, y + length);
      ctx.stroke();
    }
    texture.refresh();
  }
  return scene.add.tileSprite(0, 0, AUGUST_PLATE.width, AUGUST_PLATE.height, key)
    .setOrigin(0).setTileScale(.5).setDepth(WEATHER_DEPTH + (near ? 1 : 0));
}

export function createAugustAtmosphere(scene: Phaser.Scene, reducedMotion: boolean) {
  const glow = (x: number, y: number, w: number, h: number, color: number, alpha: number, depth = -3) =>
    softLight(scene, x, y, w, h, color, alpha, depth);
  const cafeSpills = [
    glow(CAFE.x, CAFE.y, 247, 76, AMBER, .23).setAngle(-26),
    glow(635, 524, 204, 68, AMBER, .21).setAngle(-26),
  ];
  const awning = glow(708, 387, 96, 50, AMBER, .12, 455);
  const puddleLights = [...cafeSpills];
  let cafeDimmed = false;
  let cafeLevel = 1, dimFrom = 1, dimAt = 0;
  glow(VENDING.x, VENDING.y, 70, 38, 0x6ebac6, .12);
  for (const lamp of [CORNER_LAMP, CROSSING_LAMP]) {
    glow(lamp.x, lamp.y, 52, 52, 0xffce9b, .20, lamp.footY);
    puddleLights.push(glow(lamp.x, lamp.footY + 15, 110, 36, AMBER, .18));
  }
  const puddleAlphas = puddleLights.map(light => light.alpha);
  const alley = glow(ALLEY_LAMP.x, ALLEY_LAMP.y, 48, 55, 0xffc992, .20, 310);
  const gate = glow(GATE_BEACON.x, GATE_BEACON.y, 44, 42, CRIMSON, .44, GATE_BEACON.footY + 12);
  const bulb = glow(gate.x, gate.y, 6, 5, 0xff7761, .91, gate.depth + .1);
  const sheen = scene.add.image(gate.x, GATE_BEACON.footY, reflectionTexture(scene)).setOrigin(.5, 0)
    .setDisplaySize(38, 77).setAngle(-6).setBlendMode(Phaser.BlendModes.ADD).setDepth(-2);
  const night = scene.add.rectangle(0, 0, AUGUST_PLATE.width, AUGUST_PLATE.height, 0x101c32)
    .setOrigin(0).setDepth(WEATHER_DEPTH - 2).setAlpha(0);
  const rain = reducedMotion ? [] : [rainLayer(scene, false), rainLayer(scene, true)];
  const ripples = reducedMotion ? [] : PUDDLES.map(([x, y]) =>
    scene.add.ellipse(x, y, 22, 7).setStrokeStyle(.9, 0xbacecf).setDepth(-1.5));
  const footsteps = reducedMotion ? [] : Array.from({ length: 24 }, () => ({
    ring: scene.add.ellipse(0, 0, 20, 6.5).setStrokeStyle(.9, 0xc4d8dc).setDepth(-1.4).setVisible(false),
    start: 0, quiet: false,
  }));
  const steam = reducedMotion ? [] : Array.from({ length: 8 }, (_, i) => {
    const pin = CAFE_STEAM_PINS[i % CAFE_STEAM_PINS.length];
    return glow(pin.x, pin.y, 6, 12, 0xffe6c6, 0, 505);
  });
  let nextFootstep = 0;
  return {
    reset() {
      for (const step of footsteps) step.ring.setVisible(false);
      nextFootstep = 0;
    },
    spawnFootRipple(x: number, y: number, quiet: boolean) {
      if (reducedMotion) return;
      const step = footsteps[nextFootstep];
      nextFootstep = (nextFootstep + 1) % footsteps.length;
      step.quiet = quiet;
      step.start = scene.time.now;
      step.ring.setPosition(x, y).setScale(.15).setAlpha(quiet ? .13 : .24).setVisible(true);
    },
    getCafeLevel(): number { return cafeLevel; },
    snapCurfewCafeDim(active: boolean) {
      cafeDimmed = active;
      cafeLevel = dimFrom = active ? 0 : 1;
      dimAt = scene.time.now;
    },
    setCurfewCafeDim(active: boolean) {
      if (cafeDimmed === active) return;
      cafeDimmed = active;
      if (reducedMotion) cafeLevel = active ? 0 : 1;
      dimFrom = cafeLevel;
      dimAt = scene.time.now;
    },
    update(time: number, curfew: boolean) {
      const t = reducedMotion ? 1 : Math.min(1, (time - dimAt) / 650);
      cafeLevel = Phaser.Math.Linear(dimFrom, cafeDimmed ? 0 : 1, t * t * (3 - 2 * t));
      awning.setAlpha(.12 * cafeLevel);
      for (let i = 0; i < puddleLights.length; i++) {
        const breath = reducedMotion ? 1 : 1 + .12 * Math.sin(time / 1600 + i);
        const dim = i < cafeSpills.length ? cafeLevel : 1;
        puddleLights[i].setAlpha(Phaser.Math.Clamp(puddleAlphas[i] * breath, .14, .28) * dim);
      }
      const pulse = reducedMotion ? .5 : .5 + .5 * Math.sin(time / 1060);
      night.setAlpha(curfew ? .17 : 0);
      gate.setAlpha((curfew ? .55 : .40) + .09 * pulse);
      bulb.setAlpha(.82 + .14 * pulse);
      sheen.setAlpha((curfew ? .87 : .70) + .09 * pulse);
      if (reducedMotion) return;
      for (let i = 0; i < steam.length; i++) {
        const pin = CAFE_STEAM_PINS[i % CAFE_STEAM_PINS.length];
        const rise = (time / (1900 + i % 2 * 260) + i * .137) % 1;
        const wisp = steam[i].setVisible(cafeLevel > 0);
        if (wisp.visible) wisp.setPosition(pin.x + 3 * rise * Math.sin(rise * 5 + i), pin.y - 17 * rise)
          .setDisplaySize(3 + 5 * rise, 6 + 8 * rise).setAlpha(.13 * Math.sin(Math.PI * rise) * cafeLevel);
      }
      const flicker = Math.sin(time / 813) * Math.sin(time / 369);
      alley.setAlpha(.205 - .055 * Math.max(0, flicker) ** 8);
      for (let i = 0; i < rain.length; i++) {
        const travel = time * (i ? .41 : .26);
        rain[i].setTilePosition(travel * .249, -travel);
      }
      for (let i = 0; i < ripples.length; i++) {
        const age = (time + i * 715) % (2430 + 169 * i);
        const t = Math.min(1, age / 650);
        ripples[i].setScale(.14 + t).setAlpha(.14 * (1 - t));
      }
      for (const step of footsteps) {
        if (!step.ring.visible) continue;
        const progress = (time - step.start) / (step.quiet ? 420 : 540);
        if (progress >= 1) step.ring.setVisible(false);
        else {
          const scale = .15 + .85 * progress;
          step.ring.setScale(scale * (step.quiet ? .65 : 1), scale * (step.quiet ? 4.5 / 6.5 : 1))
            .setAlpha((1 - progress) * (step.quiet ? .13 : .24));
        }
      }
    },
  };
}
