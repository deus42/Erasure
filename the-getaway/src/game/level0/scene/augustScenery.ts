import Phaser from 'phaser';
import { AUGUST_OCCLUDERS } from '../episode/augustGeometry';
import type { WorldPoint } from '../layout/types';
import { isPointInPolygon } from '../layout/validator';

export function createAugustOccluders(scene: Phaser.Scene, source: HTMLImageElement, density: number) {
  return AUGUST_OCCLUDERS.map(({ id, pixels, base }) => {
    const left = Math.min(...pixels.map(p => p.x)), right = Math.max(...pixels.map(p => p.x));
    const top = Math.min(...pixels.map(p => p.y)), bottom = Math.max(...pixels.map(p => p.y));
    const key = 'august:cutout:' + id;
    const texture = scene.textures.createCanvas(key, (right - left) * density, (bottom - top) * density)!;
    const ctx = texture.context;
    ctx.scale(density, density);
    ctx.translate(-left, -top);
    ctx.beginPath();
    pixels.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(source, 0, 0, source.width / density, source.height / density);
    texture.refresh();

    const baseline = (x: number) => Phaser.Math.Linear(base[0].y, base[1].y,
      Phaser.Math.Clamp((x - base[0].x) / (base[1].x - base[0].x), 0, 1));
    // Sloping facades need different depths at their two ends. Adjacent
    // frames share one clipped texture and are ordered by projected foot Y.
    const strips: Phaser.GameObjects.Image[] = [];
    for (let x = left; x < right; x += 16) {
      const width = Math.min(16, right - x);
      texture.add(x, 0, (x - left) * density, 0, width * density, (bottom - top) * density);
      strips.push(scene.add.image(x, top, key, x).setOrigin(0).setScale(1 / density).setDepth(baseline(x + width / 2)));
    }
    return {
      update(foot: WorldPoint, height: number) {
        const behind = foot.x >= left && foot.x <= right && foot.y <= baseline(foot.x) &&
          [0, .25, .5, .75, 1].some(fraction => isPointInPolygon({ x: foot.x, y: foot.y - height * fraction }, pixels));
        for (const strip of strips) strip.setAlpha(behind ? .28 : 1);
      },
      dispose() {
        for (const strip of strips) strip.destroy();
        scene.textures.remove(key);
      },
    };
  });
}

export function contactShadow(scene: Phaser.Scene): Phaser.GameObjects.Image {
  const key = 'august:contact-shadow';
  if (!scene.textures.exists(key)) {
    const texture = scene.textures.createCanvas(key, 64, 64)!;
    const ctx = texture.context;
    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(7, 8, 10, .72)');
    gradient.addColorStop(.48, 'rgba(7, 8, 10, .47)');
    gradient.addColorStop(1, 'rgba(7, 8, 10, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);
    texture.refresh();
  }
  return scene.add.image(0, 0, key).setDisplaySize(29, 10);
}

// A low steel case sits against the service wall. Its latch faces the apron.
export function drawServiceLocker(scene: Phaser.Scene, base: WorldPoint): void {
  const casework = scene.add.graphics().setPosition(base.x, base.y).setDepth(base.y);
  casework.fillStyle(0x091218, .4).fillEllipse(1, 0, 29, 9);
  casework.fillStyle(0x263238).fillPoints([{x:-12,y:-23},{x:4,y:-16},{x:4,y:3},{x:-12,y:-4}], true);
  casework.fillStyle(0x19252c).fillPoints([{x:4,y:-16},{x:14,y:-22},{x:14,y:-3},{x:4,y:3}], true);
  casework.fillStyle(0x425157).fillPoints([{x:-12,y:-23},{x:-2,y:-29},{x:14,y:-22},{x:4,y:-16}], true);
  casework.lineStyle(1, 0x677573, .8).lineBetween(-10, -19, 2, -14);
  casework.fillStyle(0xb9a887).fillRect(-2, -12, 3, 3);
}
