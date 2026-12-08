// From the repo root: node art/environment/build_safehouse_door.mjs
// Builds pixel-locked safehouse street-door overlays (1x and 2x) anchored
// at native 1x plate coordinates (240, 260) [size 280x280 at 1x, 560x560 at 2x].
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const sourceDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(sourceDir, '../..');
const publicDir = path.join(root, 'the-getaway/public/environment/august');
const propsDir = path.join(publicDir, 'props');
const { chromium } = createRequire(path.join(root, 'the-getaway/package.json'))('playwright');

export const SAFEHOUSE_DOOR_ORIGIN = { x: 240, y: 260, width: 280, height: 280 };

const png = url => Buffer.from(url.split(',')[1], 'base64');
async function dataUrl(file, mime) {
  return `data:${mime};base64,${(await readFile(file)).toString('base64')}`;
}

async function buildOverlays({ plateUrl, rawUrl, origin }) {
  const load = async u => createImageBitmap(await (await fetch(u)).blob());
  const plate = await load(plateUrl);
  const raw = await load(rawUrl);

  const W = origin.width * 2;  // 560
  const H = origin.height * 2; // 560
  const mk = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c.getContext('2d', { willReadFrequently: true });
  };

  const refCtx = mk(W, H);
  refCtx.drawImage(plate, origin.x * 2, origin.y * 2, W, H, 0, 0, W, H);
  const refData = refCtx.getImageData(0, 0, W, H).data;

  // Optimize independent (sx, sy, dx, dy) against unchanged landmarks:
  // upper-left storefront + balcony, right vending machine + A-frame signs, lower curb.
  const samples = [];
  for (let y = 20; y < 220; y += 6) for (let x = 20; x < 200; x += 6) samples.push([x, y]);
  for (let y = 260; y < 440; y += 6) for (let x = 330; x < 500; x += 6) samples.push([x, y]);
  for (let y = 440; y < 540; y += 6) for (let x = 20; x < 240; x += 6) samples.push([x, y]);

  const probe = mk(W, H);
  function score(sx, sy, dx, dy) {
    probe.clearRect(0, 0, W, H);
    probe.drawImage(raw, dx, dy, raw.width * sx, raw.height * sy);
    const d = probe.getImageData(0, 0, W, H).data;
    let err = 0;
    for (const [x, y] of samples) {
      const i = (y * W + x) * 4;
      const rl = refData[i] * 0.3 + refData[i + 1] * 0.59 + refData[i + 2] * 0.11;
      const gl = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
      err += Math.abs(rl - gl);
    }
    return err / samples.length;
  }

  const baseScale = W / raw.width;
  let best = { err: Infinity, sx: baseScale, sy: baseScale, dx: 0, dy: 0 };
  for (let sx = baseScale - 0.015; sx <= baseScale + 0.015; sx += 0.003) {
    for (let sy = baseScale - 0.015; sy <= baseScale + 0.015; sy += 0.003) {
      for (let dx = -8; dx <= 8; dx += 2) {
        for (let dy = -8; dy <= 8; dy += 2) {
          const err = score(sx, sy, dx, dy);
          if (err < best.err) best = { err, sx, sy, dx, dy };
        }
      }
    }
  }
  const c = { ...best };
  for (let sx = c.sx - 0.003; sx <= c.sx + 0.003; sx += 0.001) {
    for (let sy = c.sy - 0.003; sy <= c.sy + 0.003; sy += 0.001) {
      for (let dx = c.dx - 2; dx <= c.dx + 2; dx += 0.5) {
        for (let dy = c.dy - 2; dy <= c.dy + 2; dy += 0.5) {
          const err = score(sx, sy, dx, dy);
          if (err < best.err) best = { err, sx, sy, dx, dy };
        }
      }
    }
  }

  const aligned = mk(W, H);
  aligned.imageSmoothingQuality = 'high';
  aligned.drawImage(raw, best.dx, best.dy, raw.width * best.sx, raw.height * best.sy);

  // Feathered mask covering ONLY the doorway bay, intercom, overhead sconce,
  // concrete doorstep, and warm wet spill right in front of the step (in 1x plate coords).
  const toCrop = ([x1, y1]) => [(x1 - origin.x) * 2, (y1 - origin.y) * 2];
  function tracePoly(ctx, pts) {
    ctx.beginPath();
    pts.forEach((pt, idx) => {
      const [x, y] = toCrop(pt);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
  }

  const mask = mk(W, H);
  mask.filter = 'blur(5px)';
  mask.fillStyle = '#ffffff';
  tracePoly(mask, [
    [346, 332], [374, 336], [392, 355], [394, 444],
    [388, 466], [362, 488], [318, 462], [332, 434], [344, 424],
  ]);
  mask.fill();
  mask.filter = 'none';

  // Keep hard crisp opacity directly over the door frame, intercom, and doorstep
  mask.filter = 'blur(1.5px)';
  tracePoly(mask, [
    [348, 338], [388, 354], [390, 446], [380, 456], [344, 436],
  ]);
  mask.fill();
  mask.filter = 'none';

  const overlay2x = mk(W, H);
  overlay2x.drawImage(aligned.canvas, 0, 0);
  const oImg = overlay2x.getImageData(0, 0, W, H);
  const mData = mask.getImageData(0, 0, W, H).data;
  for (let i = 0; i < oImg.data.length; i += 4) {
    oImg.data[i + 3] = mData[i + 3];
  }
  overlay2x.putImageData(oImg, 0, 0);

  const overlay1x = mk(origin.width, origin.height);
  overlay1x.imageSmoothingQuality = 'high';
  overlay1x.drawImage(overlay2x.canvas, 0, 0, origin.width, origin.height);

  const preview = mk(W * 2, H);
  preview.drawImage(refCtx.canvas, 0, 0);
  preview.drawImage(refCtx.canvas, W, 0);
  preview.drawImage(overlay2x.canvas, W, 0);

  return {
    best,
    url2x: overlay2x.canvas.toDataURL('image/png'),
    url1x: overlay1x.canvas.toDataURL('image/png'),
    previewUrl: preview.canvas.toDataURL('image/png'),
  };
}

const browser = await chromium.launch({ channel: 'chromium' });
try {
  const page = await browser.newPage();
  const plateUrl = await dataUrl(path.join(publicDir, '2x/world.png'), 'image/png');
  const rawUrl = await dataUrl(path.join(sourceDir, 'safehouse-door-raw.jpg'), 'image/jpeg');
  const result = await page.evaluate(buildOverlays, {
    plateUrl,
    rawUrl,
    origin: SAFEHOUSE_DOOR_ORIGIN,
  });
  await mkdir(propsDir, { recursive: true });
  await writeFile(path.join(propsDir, 'safehouse-door-2x.png'), png(result.url2x));
  await writeFile(path.join(propsDir, 'safehouse-door-1x.png'), png(result.url1x));
  const reviewDir = path.join(root, 'output/review/2026-12-08-slice-c1');
  await mkdir(reviewDir, { recursive: true });
  await writeFile(path.join(reviewDir, 'c1-safehouse-door-check.png'), png(result.previewUrl));
  console.log('Built safehouse-door-{1x,2x}.png; alignment:', result.best);
} finally {
  await browser.close();
}
