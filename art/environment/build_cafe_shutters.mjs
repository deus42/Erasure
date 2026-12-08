// From the repo root: node art/environment/build_cafe_shutters.mjs
// Builds pixel-locked closed-shutter cafe curfew overlays (1x and 2x) anchored
// at native 1x plate coordinates (490, 250) [size 380x320 at 1x, 760x640 at 2x].
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const sourceDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(sourceDir, '../..');
const publicDir = path.join(root, 'the-getaway/public/environment/august');
const propsDir = path.join(publicDir, 'props');
const { chromium } = createRequire(path.join(root, 'the-getaway/package.json'))('playwright');

export const CAFE_SHUTTER_ORIGIN = { x: 490, y: 250, width: 380, height: 320 };

const png = url => Buffer.from(url.split(',')[1], 'base64');
async function dataUrl(file, mime) {
  return `data:${mime};base64,${(await readFile(file)).toString('base64')}`;
}

async function buildOverlays({ plateUrl, rawUrl, origin }) {
  const load = async u => createImageBitmap(await (await fetch(u)).blob());
  const plate = await load(plateUrl);
  const raw = await load(rawUrl);

  const W = origin.width * 2;  // 760
  const H = origin.height * 2; // 640
  const mk = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c.getContext('2d', { willReadFrequently: true });
  };

  // Reference 2x crop from world.png
  const refCtx = mk(W, H);
  refCtx.drawImage(plate, origin.x * 2, origin.y * 2, W, H, 0, 0, W, H);
  const refData = refCtx.getImageData(0, 0, W, H).data;

  // Optimize independent (sx, sy, dx, dy) against the cafe facade mullions,
  // awning edge, upstairs balcony, and terrace tables for sub-pixel lock.
  const samples = [];
  for (let y = 20; y < 220; y += 5) for (let x = 70; x < 480; x += 5) samples.push([x, y]);
  for (let y = 410; y < 560; y += 5) for (let x = 140; x < 540; x += 5) samples.push([x, y]);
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

  let best = { err: Infinity, sx: 0.711, sy: 0.711, dx: -43, dy: 3.5 };
  for (let sx = 0.692; sx <= 0.728; sx += 0.004) {
    for (let sy = 0.696; sy <= 0.728; sy += 0.004) {
      for (let dx = -52; dx <= -34; dx += 2) {
        for (let dy = -4; dy <= 10; dy += 2) {
          const err = score(sx, sy, dx, dy);
          if (err < best.err) best = { err, sx, sy, dx, dy };
        }
      }
    }
  }
  const c = { ...best };
  for (let sx = c.sx - 0.004; sx <= c.sx + 0.004; sx += 0.001) {
    for (let sy = c.sy - 0.004; sy <= c.sy + 0.004; sy += 0.001) {
      for (let dx = c.dx - 2; dx <= c.dx + 2; dx += 0.5) {
        for (let dy = c.dy - 2; dy <= c.dy + 2; dy += 0.5) {
          const err = score(sx, sy, dx, dy);
          if (err < best.err) best = { err, sx, sy, dx, dy };
        }
      }
    }
  }

  // Render aligned shutter source at high quality
  const aligned = mk(W, H);
  aligned.imageSmoothingQuality = 'high';
  aligned.drawImage(raw, best.dx, best.dy, raw.width * best.sx, raw.height * best.sy);

  // Helper to draw polygons defined in 1x plate pixels into 2x crop coordinates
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

  // Build clean alpha mask for ONLY the shuttered storefront & right takeaway stall
  const shutterMask = mk(W, H);
  shutterMask.filter = 'blur(2.2px)';
  shutterMask.fillStyle = '#ffffff';
  // Main 3-bay cafe storefront glass area (just under awning edge down to sill)
  tracePoly(shutterMask, [
    [560, 424], [716, 350], [722, 355], [718, 412], [563, 487], [558, 482],
  ]);
  shutterMask.fill();
  // Right-side cafe takeaway stall (both display bays under right awning)
  tracePoly(shutterMask, [
    [762, 332], [836, 298], [840, 372], [764, 412],
  ]);
  shutterMask.fill();
  shutterMask.filter = 'none';

  // Extract masked shutter pixels from aligned generated art, slightly cooled to match midnight rain
  const shutterPixels = mk(W, H);
  shutterPixels.drawImage(aligned.canvas, 0, 0);
  // Subtle cooling grade on the shutter metal so it reads unmistakably unlit & nocturnal
  const sImg = shutterPixels.getImageData(0, 0, W, H);
  const mImg = shutterMask.getImageData(0, 0, W, H).data;
  for (let i = 0; i < sImg.data.length; i += 4) {
    const a = mImg[i + 3];
    if (!a) {
      sImg.data[i + 3] = 0;
      continue;
    }
    sImg.data[i] = Math.round(sImg.data[i] * 0.72);
    sImg.data[i + 1] = Math.round(sImg.data[i + 1] * 0.78);
    sImg.data[i + 2] = Math.round(Math.min(255, sImg.data[i + 2] * 0.88));
    sImg.data[i + 3] = a;
  }
  shutterPixels.putImageData(sImg, 0, 0);

  // Build final overlay (2x):
  // 1) Cool/extinguish warm amber light spill on the doorway lamp, terrace tables,
  //    frames, awning underside, chalkboard border, and immediate wet cobblestones
  //    by sampling the reference plate itself and cooling + darkening warm pixels ONLY.
  //    Using refData keeps non-shutter geometry 100.0% pixel-locked to world.png!
  const spillMask = mk(W, H);
  spillMask.filter = 'blur(14px)';
  spillMask.fillStyle = '#ffffff';
  // Cafe terrace + storefront surround + doorway + right stall apron
  tracePoly(spillMask, [
    [548, 396], [734, 314], [750, 326], [848, 286], [856, 388],
    [774, 464], [696, 514], [610, 550], [548, 516],
  ]);
  spillMask.fill();
  spillMask.filter = 'none';

  // Extra focused extinguish mask on the warm doorway wall lamp (714..748, 332..428)
  // and the warm awning signboard highlights over the right stall (746..838, 260..334)
  const lampMask = mk(W, H);
  lampMask.filter = 'blur(3.5px)';
  lampMask.fillStyle = '#ffffff';
  tracePoly(lampMask, [[713, 332], [746, 322], [748, 428], [714, 428]]);
  lampMask.fill();
  tracePoly(lampMask, [[746, 294], [834, 260], [842, 298], [754, 334]]);
  lampMask.fill();
  lampMask.filter = 'none';

  const smData = spillMask.getImageData(0, 0, W, H).data;
  const lmData = lampMask.getImageData(0, 0, W, H).data;
  const overlay2x = mk(W, H);
  const outImg = overlay2x.createImageData(W, H);
  for (let i = 0; i < outImg.data.length; i += 4) {
    const sm = smData[i + 3] / 255;
    const lm = lmData[i + 3] / 255;
    const w = Math.max(sm, lm);
    if (w <= 0.004) continue;
    const r = refData[i], g = refData[i + 1], b = refData[i + 2];
    // Measure amber warmth (R + G excess over B)
    const warmth = Math.max(0, (r - b) / 255);
    const luma = r * 0.299 + g * 0.587 + b * 0.114;
    // Transform warm cafe spill into cool nocturnal blue-slate reflection
    const coolStrength = Math.min(1, w * (0.45 + warmth * 1.45) + lm * 0.96);
    // Target cool color preserves exact dark ink detail & cobblestone texture from world.png
    const dim = lm > 0.05 ? 0.18 : 0.60 - warmth * 0.22;
    const cr = Math.round(Math.min(r, luma * 0.78) * dim);
    const cg = Math.round(Math.min(g, luma * 0.88) * (dim + 0.05));
    const cb = Math.round(Math.min(255, Math.max(b * 0.85, luma * 1.05) * (dim + 0.12)));
    outImg.data[i] = cr;
    outImg.data[i + 1] = cg;
    outImg.data[i + 2] = cb;
    outImg.data[i + 3] = Math.round(255 * coolStrength);
  }
  overlay2x.putImageData(outImg, 0, 0);
  // Layer the physical corrugated metal shutters sharply on top
  overlay2x.drawImage(shutterPixels.canvas, 0, 0);

  // Downsample cleanly to 1x (380x320)
  const overlay1x = mk(origin.width, origin.height);
  overlay1x.imageSmoothingQuality = 'high';
  overlay1x.drawImage(overlay2x.canvas, 0, 0, origin.width, origin.height);

  // Produce before/after visual verification strip over the real world plate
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
  const rawUrl = await dataUrl(path.join(sourceDir, 'cafe-closed-raw.jpg'), 'image/jpeg');
  const result = await page.evaluate(buildOverlays, {
    plateUrl,
    rawUrl,
    origin: CAFE_SHUTTER_ORIGIN,
  });
  await mkdir(propsDir, { recursive: true });
  await writeFile(path.join(propsDir, 'cafe-shutters-2x.png'), png(result.url2x));
  await writeFile(path.join(propsDir, 'cafe-shutters-1x.png'), png(result.url1x));
  const reviewDir = path.join(root, 'output/review/2026-12-08-slice-c1');
  await mkdir(reviewDir, { recursive: true });
  await writeFile(path.join(reviewDir, 'c1-cafe-shutters-check.png'), png(result.previewUrl));
  console.log('Built cafe-shutters-{1x,2x}.png; alignment:', result.best);
} finally {
  await browser.close();
}
