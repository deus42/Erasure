import { STREET_DOORS } from '../episode/warehouseGeometry';
import Phaser from 'phaser';
import { AUGUST_ANCHORS, AUGUST_OCCLUDERS, type AugustOccluder, AUGUST_POST, SAFEHOUSE_DOOR_PIN, SAFEHOUSE_INTERCOM_PIN, SAFEHOUSE_THRESHOLD, toPlate } from '../episode/augustGeometry';
import { LOGISTICS_CAMERAS, logisticsCameraPoses } from '../episode/hidzuNetwork';
import type { HidzuEpisodeState } from '../episode/hidzuEpisode';
import type { WorldPoint } from '../layout/types';
import { isPointInPolygon } from '../layout/validator';

interface CurfewOverlay { image: HTMLImageElement; x: number; y: number; density: number }

export function createAugustOccluders(scene: Phaser.Scene, source: HTMLImageElement, density: number,
  outlines: readonly AugustOccluder[] = AUGUST_OCCLUDERS, zone = 'august', overlay?: CurfewOverlay) {
  return outlines.map(({ id, pixels, base }) => {
    const left = Math.min(...pixels.map(p => p.x)), right = Math.max(...pixels.map(p => p.x));
    const top = Math.min(...pixels.map(p => p.y)), bottom = Math.max(...pixels.map(p => p.y));
    const key = zone + ':cutout:' + id;
    const baseline = (x: number) => Phaser.Math.Linear(base[0].y, base[1].y,
      Phaser.Math.Clamp((x - base[0].x) / (base[1].x - base[0].x), 0, 1));
    function strips(textureKey: string, curfew?: CurfewOverlay) {
      const texture = scene.textures.createCanvas(textureKey, (right - left) * density, (bottom - top) * density)!;
      const ctx = texture.context;
      ctx.scale(density, density);
      ctx.translate(-left, -top);
      ctx.beginPath();
      pixels.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(source, 0, 0, source.width / density, source.height / density);
      if (curfew) ctx.drawImage(curfew.image, curfew.x, curfew.y,
        curfew.image.width / curfew.density, curfew.image.height / curfew.density);
      texture.refresh();

      const images: Phaser.GameObjects.Image[] = [];
      for (let x = left; x < right; x += 16) {
        const width = Math.min(16, right - x);
        texture.add(x, 0, (x - left) * density, 0, width * density, (bottom - top) * density);
        images.push(scene.add.image(x, top, textureKey, x).setOrigin(0).setScale(1 / density)
          .setDepth(baseline(x + width / 2)).setAlpha(curfew ? 0 : 1));
      }
      return images;
    }
    const open = strips(key);
    const closed = overlay && left < overlay.x + overlay.image.width / overlay.density &&
      right > overlay.x && top < overlay.y + overlay.image.height / overlay.density && bottom > overlay.y
      ? strips(key + ':curfew', overlay) : null;
    const probe = { x: 0, y: 0 };
    let curfewAlpha = 0;
    return {
      setCurfewAlpha(alpha: number) { curfewAlpha = alpha; },
      update(foot: WorldPoint, height: number) {
        let opacity = 1;
        if (foot.x >= left && foot.x <= right && foot.y <= baseline(foot.x)) {
          probe.x = foot.x;
          for (let i = 0; i <= 4; i++) {
            probe.y = foot.y - height * i / 4;
            if (isPointInPolygon(probe, pixels)) { opacity = .28; break; }
          }
        }
        // Source-over compensation keeps the hero reveal constant throughout the crossfade.
        const front = closed ? opacity * curfewAlpha : 0;
        const back = front === 1 ? 0 : (opacity - front) / (1 - front);
        for (const strip of open) strip.setAlpha(back);
        if (closed) for (const strip of closed) strip.setAlpha(front);
      },
      dispose() {
        for (const strip of open) strip.destroy();
        scene.textures.remove(key);
        if (closed) {
          for (const strip of closed) strip.destroy();
          scene.textures.remove(key + ':curfew');
        }
      },
    };
  });
}

export function contactShadow(scene: Phaser.Scene, directional = true): Phaser.GameObjects.Image {
  const key = directional ? 'august:actor-shadow' : 'august:contact-shadow';
  const width = 96, height = 42;
  const bootX = directional ? 66 : width / 2, bootY = directional ? 16 : height / 2;
  if (!scene.textures.exists(key)) {
    const texture = scene.textures.createCanvas(key, width, height)!;
    const ctx = texture.context;
    const ellipse = (x: number, y: number, rx: number, ry: number, angle: number, alpha: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.scale(rx, ry);
      const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      gradient.addColorStop(0, `rgba(7, 8, 10, ${alpha})`);
      gradient.addColorStop(.48, `rgba(7, 8, 10, ${alpha * .65})`);
      gradient.addColorStop(1, 'rgba(7, 8, 10, 0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    };
    if (directional) {
      ellipse(42, 23, 42, 12, -.26, .34);
      ellipse(bootX, bootY, 28, 12, 0, .76);
    } else {
      ellipse(bootX, bootY, width / 2, height / 2, 0, .72);
    }
    texture.refresh();
  }
  return scene.add.image(0, 0, key).setOrigin(bootX / width, bootY / height).setDisplaySize(33, 15);
}

export const PROP_SCALE = 0.5;
const PROP_IDS = ['terminal', 'drone', 'camera', 'umbrella', 'insulin-case'] as const;
export function preloadAugustProps(scene: Phaser.Scene): void {
  for (const id of PROP_IDS) scene.load.image('august:' + id, '/environment/august/props/' + id + '.png');
}

// Pins in half-size plate pixels, measured on the trimmed 2× art.
const terminal = toPlate(AUGUST_ANCHORS.camera);
export const terminalScreen = { x: terminal.x - 3.5, y: terminal.y - 35.5 };
export function cameraMount(position: WorldPoint, facing: WorldPoint) {
  const ground = toPlate(position);
  const flip = toPlate(facing).x > toPlate({ x: 0, y: 0 }).x;
  const x = ground.x, y = ground.y - 57;
  // Mount stays on its bracket. Only the housing and its lens turn.
  return { x, y, flip, lens: { x: x + (flip ? 17 : -17), y: y - 4 } };
}

export function softLight(scene: Phaser.Scene, x: number, y: number, width: number, height: number,
  color: number, alpha: number, depth: number): Phaser.GameObjects.Image {
  const key = 'august:glow:' + color;
  if (!scene.textures.exists(key)) {
    const texture = scene.textures.createCanvas(key, 96, 96)!;
    const ctx = texture.context;
    const rgb = [(color >> 16) & 255, (color >> 8) & 255, color & 255].join(',');
    const gradient = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
    for (const [stop, opacity] of [[0, 1], [.16, .76], [.40, .34], [.72, .075], [1, 0]]) {
      gradient.addColorStop(stop, 'rgba(' + rgb + ',' + opacity + ')');
    }
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 96, 96);
    texture.refresh();
  }
  return scene.add.image(x, y, key).setDisplaySize(width, height).setDepth(depth)
    .setAlpha(alpha).setBlendMode(Phaser.BlendModes.ADD);
}

function scannerTexture(scene: Phaser.Scene): string {
  const key = 'august:scanner';
  if (scene.textures.exists(key)) return key;
  const texture = scene.textures.createCanvas(key, 96, 128)!;
  const ctx = texture.context;
  // Each scan line widens towards the road. A soft optical edge survives zoom.
  for (let y = 0; y < 128; y++) {
    const t = y / 128, radius = 1 + 47 * t;
    const gradient = ctx.createLinearGradient(48 - radius, 0, 48 + radius, 0);
    const density = (.92 - .68 * t) * Math.min(1, (1 - t) * 13);
    for (const [edge, opacity] of [[0, 0], [.17, .62], [.5, 1], [.83, .62], [1, 0]]) {
      gradient.addColorStop(edge, 'rgba(255,255,255,' + density * opacity + ')');
    }
    ctx.fillStyle = gradient;
    ctx.fillRect(48 - radius, y, radius * 2, 1);
  }
  texture.refresh();
  return key;
}

export function createAugustDevices(scene: Phaser.Scene) {
  const prop = (id: typeof PROP_IDS[number], p: WorldPoint) =>
    scene.add.image(p.x, p.y, 'august:' + id).setOrigin(.5, 1).setScale(PROP_SCALE).setDepth(p.y);
  const shadow = (p: WorldPoint, width: number, height: number) =>
    contactShadow(scene, false).setDisplaySize(width, height).setPosition(p.x, p.y).setDepth(p.y - .1);
  const led = (pin: WorldPoint, size: number, depth: number) =>
    softLight(scene, pin.x, pin.y, size, size, 0xffffff, .7, depth + .02);
  softLight(scene, SAFEHOUSE_DOOR_PIN.x, SAFEHOUSE_DOOR_PIN.y - 8, 38, 56, 0xffc278, .22, 450);
  softLight(scene, SAFEHOUSE_THRESHOLD.x, SAFEHOUSE_THRESHOLD.y, 56, 18, 0xffb86b, .22, -2);
  softLight(scene, SAFEHOUSE_INTERCOM_PIN.x, SAFEHOUSE_INTERCOM_PIN.y, 5, 5, 0x78e8ea, .78, 452);
  shadow(terminal, 26, 7);
  prop('terminal', terminal);
  const screen = led(terminalScreen, 8, terminal.y).setDisplaySize(8, 6).setAngle(18);
  const doorLights: { image: Phaser.GameObjects.Image; baseAlpha: number }[] = [];
  for (const [door, color] of [[STREET_DOORS.warehouse_public, 0xffc073], [STREET_DOORS.warehouse_service, 0x85d7df]] as const) {
    const foot = toPlate(door);
    const doorLamp = softLight(scene, foot.x, foot.y - 20, 42, 44, color, .30, foot.y - .1);
    const spill = softLight(scene, foot.x, foot.y, 52, 14, color, .28, -2);
    doorLights.push({ image: doorLamp, baseAlpha: doorLamp.alpha }, { image: spill, baseAlpha: spill.alpha });
  }
  const cameras = LOGISTICS_CAMERAS.map(camera => {
    const ground = toPlate(camera.position);
    // The front camera sits on the street face of the painted fence.
    const depth = ground.y + 14;
    return { body: prop('camera', ground).setOrigin(.82, .75).setDepth(depth), eye: led(ground, 5, depth) };
  });
  const drone = prop('drone', toPlate(AUGUST_POST.droneCenter)).setOrigin(.5);
  const droneShadow = shadow(toPlate(AUGUST_POST.droneCenter), 43, 12);
  const eye = led(terminal, 8, 0);
  const beam = scene.add.image(0, 0, scannerTexture(scene)).setOrigin(.5, 0).setBlendMode(Phaser.BlendModes.ADD);
  const pool = softLight(scene, 0, 0, 37, 10, 0xffffff, .17, 0);
  const flight = [drone, droneShadow, eye, beam, pool];
  return {
    update(model: HidzuEpisodeState, curfew: boolean, time: number, reducedMotion: boolean, exteriorBayLevel = 1) {
      const { operation, elapsed } = model;
      for (const light of doorLights) light.image.setAlpha(light.baseAlpha * exteriorBayLevel);
      const pulse = reducedMotion ? .9 : .78 + .22 * Math.cos(time / 240);
      const looped = operation.cameraUntil > elapsed;
      const traced = operation.borrowedNameState === 'traced_to_ban';
      screen.setTint(traced ? 0xff3e40 : 0x78e8ea)
        .setAlpha(traced ? pulse : looped || operation.cameraHistory === 'unused' ? .72 : .17);
      const poses = logisticsCameraPoses(elapsed);
      poses.forEach(({ position, facing }, index) => {
        const { x, y, lens, flip } = cameraMount(position, facing);
        const { body, eye } = cameras[index];
        body.setFlipX(flip).setOrigin(flip ? .18 : .82, .75).setPosition(x, y);
        eye.setPosition(lens.x, lens.y).setTint(looped ? 0x59ddef : 0xff844e).setAlpha(looped ? .55 : .88);
      });
      for (const part of flight) part.setVisible(curfew);
      if (!curfew) return;
      const foot = toPlate(operation.network.needlePosition);
      const bob = reducedMotion ? 0 : 2.5 * Math.sin(time / 610);
      drone.setPosition(foot.x, foot.y - 46 + bob).setDepth(foot.y + 1);
      droneShadow.setPosition(foot.x, foot.y).setDepth(foot.y - .1).setAlpha(.79 - bob * .025);
      const color = operation.network.needleMode === 'verify' ? 0xff4941 : 0xffc47b;
      const lens = { x: drone.x - 10.5, y: drone.y + 10.5 };
      const dx = -13 + (reducedMotion ? 0 : 4 * Math.sin(time / 1600));
      const dy = foot.y - lens.y;
      eye.setPosition(lens.x, lens.y).setDepth(drone.depth + .02).setTint(color).setAlpha(pulse);
      beam.setPosition(lens.x, lens.y).setDepth(drone.depth - .02).setTint(color)
        .setDisplaySize(34, Math.hypot(dx, dy)).setRotation(Math.atan2(-dx, dy)).setAlpha(.46);
      pool.setPosition(lens.x + dx, foot.y).setDepth(foot.y - .08).setTint(color);
    },
  };
}
