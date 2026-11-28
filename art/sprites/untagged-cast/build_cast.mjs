// From the repo root: node art/sprites/untagged-cast/build_cast.mjs
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const source = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(source, '../../..');
const publicDir = path.join(root, 'the-getaway/public');
const output = path.join(publicDir, 'characters/untagged-cast');
const review = path.join(root, 'output/review/2026-11-28-cast');
const { chromium } = createRequire(path.join(root, 'the-getaway/package.json'))('playwright');

// Native columns, in output order SW / SE / NW / NE.
const flip = col => ({ flipped: col });
const recipes = {
  hero: { cols: 4, poses: [[flip(0), 1, 2, flip(2)], [flip(0), 0, 3, flip(3)], [flip(0), 0, 3, flip(3)]] },
  guard: { cols: 6, poses: [[1, 0, 2, 3], [flip(0), 0, 5, flip(5)], [flip(2), 2, 5, flip(5)]] },
  lira: { cols: 4, poses: [[1, 0, 3, 2]] },
  ban: { cols: 4, poses: [[flip(0), 1, 3, 2]] },
  naila: { cols: 4, poses: [[flip(0), 1, 3, 2]] },
  commuter: { cols: 4, poses: [[0, 1, 3, 2]] },
};
const cell = 256, height = 212, foot = { x: 128, y: 242 };
const png = url => Buffer.from(url.split(',')[1], 'base64');
async function dataUrl(file, mime) {
  return 'data:' + mime + ';base64,' + (await readFile(file)).toString('base64');
}

async function buildAtlas({ name, url, recipe, cell, height, foot }) {
  const source = await createImageBitmap(await (await fetch(url)).blob());
  function canvas(width, height) {
    const node = document.createElement('canvas');
    node.width = width;
    node.height = height;
    return node.getContext('2d', { willReadFrequently: true });
  }
  const atlas = canvas(cell * 4, cell * recipe.poses.length);
  const frames = [];
  const cache = new Map();

  function extract(row, col) {
    const x = Math.round(col * source.width / recipe.cols);
    const y = Math.round(row * source.height / recipe.poses.length);
    const w = Math.round((col + 1) * source.width / recipe.cols) - x;
    const h = Math.round((row + 1) * source.height / recipe.poses.length) - y;
    const ctx = canvas(w, h);
    ctx.drawImage(source, x, y, w, h, 0, 0, w, h);
    const pixels = ctx.getImageData(0, 0, w, h);
    const rgba = pixels.data;
    // Flood the near-key field. Remaining near-key islands are enclosed gaps
    // between legs, coat sleeves and umbrella handles.
    const key = new Uint8Array(w * h);
    for (let i = 0; i < key.length; i++) {
      const k = i * 4;
      const floor = Math.min(rgba[k], rgba[k + 2]);
      if (floor - rgba[k + 1] > 65 && rgba[k + 1] < .35 * floor) {
        key[i] = floor - rgba[k + 1] > 130 ? 2 : 1;
      }
    }
    const queue = new Int32Array(key.length);
    function clearField(seed) {
      let read = 0, write = 0;
      function add(i) {
        if (key[i] !== 1 && key[i] !== 2) return;
        key[i] = 3;
        queue[write++] = i;
      }
      add(seed);
      while (read < write) {
        const i = queue[read++];
        if (i % w > 0) add(i - 1);
        if (i % w < w - 1) add(i + 1);
        if (i >= w) add(i - w);
        if (i < key.length - w) add(i + w);
      }
    }
    if (key[0] !== 2) throw new Error('Missing key at grid corner');
    clearField(0);
    for (let i = 0; i < key.length; i++) {
      if (key[i] === 2) clearField(i);
    }
    let left = w, right = -1, top = h, bottom = -1;
    for (let i = 0; i < key.length; i++) {
      const k = i * 4;
      if (key[i] === 3) {
        rgba[k + 3] = 0;
        continue;
      }
      const r = rgba[k], g = rgba[k + 1], b = rgba[k + 2];
      let onMatte = false;
      // JPEG chroma subsampling bleeds two source pixels into a silhouette.
      for (let dy = -2; dy <= 2 && !onMatte; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          if (key[i + dy * w + dx] === 3) { onMatte = true; break; }
        }
      }
      const spill = onMatte ? Math.max(0, Math.min(r, b) - g) : 0;
      const a = 1 - spill / 255;
      // Unmix the JPEG backing before resampling premultiplied pixels.
      rgba[k] = ((r - spill) / a) * .81;
      rgba[k + 1] = (g / a) * .84;
      rgba[k + 2] = ((b - spill) / a) * .88;
      rgba[k + 3] = 255 * a;
      left = Math.min(left, i % w);
      right = Math.max(right, i % w);
      top = Math.min(top, Math.floor(i / w));
      bottom = Math.max(bottom, Math.floor(i / w));
    }
    if (right < left || left === 0 || right === w - 1 || top === 0 || bottom === h - 1) {
      throw new Error('Empty or clipped source at row ' + row + ', column ' + col);
    }
    ctx.putImageData(pixels, 0, 0);
    const figure = canvas(Math.round((right - left + 1) * height / (bottom - top + 1)), height);
    figure.imageSmoothingQuality = 'high';
    figure.drawImage(ctx.canvas, left, top, right - left + 1, bottom - top + 1,
      0, 0, figure.canvas.width, height);
    return figure.canvas;
  }

  function stance(pixels) {
    let weight = 0, moment = 0;
    for (let y = foot.y - Math.ceil(height * .15) + 1; y <= foot.y; y++) {
      for (let x = 0; x < cell; x++) {
        const alpha = pixels.data[4 * (y * cell + x) + 3];
        moment += x * alpha;
        weight += alpha;
      }
    }
    return { weight, moment, center: moment / weight };
  }

  // Rounding coverage to PNG's 8-bit alpha leaves a tiny first-moment error.
  // Balance it between existing antialiased shoe edges on the same scanline.
  // The total opacity, fully painted pixels and silhouette bounds stay exact.
  function balanceStance(pixels) {
    const { weight, moment } = stance(pixels);
    let remainder = foot.x * weight - moment;
    const d = pixels.data, direction = Math.sign(remainder);
    function transfer(left, right) {
      if (left === right) return;
      const [from, to] = direction > 0 ? [left, right] : [right, left];
      const distance = (to - from) / 4;
      const amount = Math.min(8, d[from] - 1, 254 - d[to], Math.floor(remainder / distance));
      d[from] -= amount;
      d[to] += amount;
      remainder -= distance * amount;
    }
    const start = foot.y - Math.ceil(height * .15) + 1;
    for (let y = start; y < foot.y && remainder; y++) {
      const soft = [];
      for (let x = 0; x < cell; x++) {
        const i = 4 * (y * cell + x) + 3;
        if (d[i] > 0 && d[i] < 255) soft.push(i);
      }
      for (let j = 0; j < soft.length / 2 && remainder; j++) transfer(soft[j], soft[soft.length - 1 - j]);
      for (let j = 1; j < soft.length && remainder; j++) transfer(soft[j - 1], soft[j]);
    }
    if (remainder) throw new Error('Could not quantize the stance center to the foot anchor');
  }

  // The guard JPEG repeats the same leading boot in both forward strides;
  // its back view and the hero's back view also lack a clear opposite step.
  // Keep the B drawing above the thighs. Re-pose its own painted legs using
  // the uncrossed stance as the source, keeping soles rigid below the ankles.
  function oppositeStep(pose, stance, back) {
    const waistRow = Math.round(height * .615);
    const join = Math.round(height * .67), bend = Math.round(height * .69);
    const blend = join - waistRow;
    function trouserSpan(figure) {
      const line = figure.getContext('2d').getImageData(0, waistRow, figure.width, 1).data;
      let start = 0, longest = [0, 0];
      for (let x = 0; x <= figure.width; x++) {
        if (x < figure.width && line[4 * x + 3] >= 128) continue;
        if (x - start > longest[1] - longest[0]) longest = [start, x];
        start = x + 1;
      }
      return { center: (longest[0] + longest[1]) / 2, width: longest[1] - longest[0] };
    }
    const hip = trouserSpan(stance), target = trouserSpan(pose);
    const ctx = canvas(cell, height);
    const left = Math.floor((cell - pose.width) / 2);
    ctx.drawImage(pose, left, 0);
    const original = ctx.getImageData(0, 0, cell, height);
    ctx.clearRect(0, 0, cell, height);
    const ankle = Math.round(height * .86);
    // Left/right refer to the viewer. The planted boot always reaches the
    // original bottom row, so changing legs does not change the actor's scale.
    const offsets = back ? [[.035, 0], [-.02, -.075]] : [[-.043, -.083], [.038, 0]];
    for (const side of [1, 0]) {
      const [dx, dy] = offsets[side].map(v => v * height);
      const sx = side ? Math.round(hip.center) : 0;
      const sw = side ? stance.width - sx : Math.round(hip.center);
      // Calibrate the planted forward boot from the last painted sole sample.
      let soleShift = dy;
      if (!back && side === 1) {
        const alpha = stance.getContext('2d').getImageData(sx, 0, sw, height).data;
        let last = height * sw - 1;
        while (last > 0 && !alpha[last * 4 + 3]) last--;
        soleShift = height - 1 - Math.floor(last / sw);
      }
      for (let y = join - blend; y < height; y++) {
        const sy = y < bend ? y : y < ankle + soleShift
          ? bend + (y - bend) * (ankle - bend) / (ankle + soleShift - bend) : y - soleShift;
        if (sy >= height) continue;
        const t = Math.min(1, Math.max(0, (sy - bend) / (ankle - bend)));
        const knee = Math.sin(Math.PI * t) * (side ? -.018 : .018) * height;
        const waist = Math.min(1, Math.max(0, 1 - (sy - join) / (ankle - join)));
        const widthScale = 1 + waist * (Math.max(.82, target.width / hip.width) - 1);
        const x = left + target.center + (sx - hip.center) * widthScale + dx * t + knee;
        ctx.drawImage(stance, sx, sy, sw, 1, x, y, sw * widthScale, 1);
      }
    }
    // Feather the change of trouser folds under the jacket. Keep the swing
    // drawing's hands where they extend beyond the trousers at this height.
    const result = ctx.getImageData(0, 0, cell, height);
    for (let y = 0; y <= join; y++) {
      const mix = Math.max(0, (y - join + blend) / blend);
      for (let x = 0; x < cell; x++) {
        const i = 4 * (y * cell + x);
        const a = original.data[i + 3] * (result.data[i + 3] ? 1 - mix : 1);
        const b = result.data[i + 3] * mix;
        if (!a && !b) continue;
        for (let c = 0; c < 3; c++) result.data[i + c] = (a * original.data[i + c] + b * result.data[i + c]) / (a + b);
        result.data[i + 3] = a + b;
      }
    }
    ctx.putImageData(result, 0, 0);
    return ctx.canvas;
  }

  function isRim(data, i) {
    if (!data[i + 3]) return false;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (data[i + 4 * (dy * cell + dx) + 3] < 255) return true;
      }
    }
    return false;
  }

  function pack(figure, mirror) {
    const ctx = canvas(cell, cell);
    const top = foot.y + 1 - height;
    ctx.translate(foot.x, top);
    if (mirror) ctx.scale(-1, 1);
    ctx.drawImage(figure, -Math.floor(figure.width / 2), 0);
    ctx.resetTransform();
    const original = ctx.getImageData(0, 0, cell, cell);
    const pixels = ctx.createImageData(cell, cell);
    const data = pixels.data;
    // Canvas implementations can snap a fractional drawImage translation to a
    // device pixel. Shift premultiplied samples explicitly at export resolution.
    const shift = foot.x - stance(original).center;
    const whole = Math.floor(shift), fraction = shift - whole;
    for (let y = top; y <= foot.y; y++) {
      for (let x = 1; x < cell - 1; x++) {
        const sx = x - whole;
        if (sx < 1 || sx >= cell) continue;
        const i = 4 * (y * cell + x), k = 4 * (y * cell + sx);
        const a = original.data[k + 3] * (1 - fraction);
        const b = original.data[k - 1] * fraction;
        if (!a && !b) continue;
        data[i + 3] = a + b;
        for (let c = 0; c < 3; c++) {
          data[i + c] = (a * original.data[k + c] + b * original.data[k - 4 + c]) / (a + b);
        }
      }
    }
    // Anchor the strongest coverage sample on each cap, retaining its paint and
    // the surrounding antialias. The packed silhouette includes both end rows.
    for (const y of [top, foot.y]) {
      let best = 4 * y * cell;
      for (let x = 1; x < cell; x++) {
        const i = 4 * (y * cell + x);
        if (data[i + 3] > data[best + 3]) best = i;
      }
      if (data[best + 3] < 40) throw new Error('Uncertain tip of hair or sole');
      data[best + 3] = 255;
    }
    balanceStance(pixels);
    for (let y = top; y <= foot.y; y++) {
      for (let x = 1; x < cell - 1; x++) {
        const i = 4 * (y * cell + x);
        if (!isRim(data, i)) continue;
        const spill = Math.max(0, Math.min(data[i], data[i + 2]) - data[i + 1]);
        data[i] -= spill;
        data[i + 2] -= spill;
      }
    }
    ctx.putImageData(pixels, 0, 0);
    return ctx.canvas;
  }

  for (const [row, columns] of recipe.poses.entries()) {
    for (const [col, entry] of columns.entries()) {
      const mirror = typeof entry !== 'number';
      const sourceCol = mirror ? entry.flipped : entry;
      const id = row * recipe.cols + sourceCol;
      if (!cache.has(id)) {
        let figure = extract(row, sourceCol);
        if (row === 2 && (name === 'guard' || col >= 2)) {
          figure = oppositeStep(figure, extract(0, col >= 2 ? 2 : 0), col >= 2);
        }
        cache.set(id, figure);
      }
      atlas.drawImage(pack(cache.get(id), mirror), col * cell, row * cell);
    }
  }
  // Check the encoded PNG, including transparent holes and antialiased edges.
  const packed = atlas.canvas.toDataURL();
  const decoded = await createImageBitmap(await (await fetch(packed)).blob());
  atlas.clearRect(0, 0, decoded.width, decoded.height);
  atlas.drawImage(decoded, 0, 0);
  for (let row = 0; row < recipe.poses.length; row++) {
    for (let col = 0; col < 4; col++) {
      const frame = atlas.getImageData(col * cell, row * cell, cell, cell);
      const data = frame.data, center = stance(frame).center;
      let rim = 0, top = cell, bottom = -1, opaqueTop = cell, opaqueBottom = -1;
      for (let i = 0; i < data.length; i += 4) {
        if (!data[i + 3]) continue;
        const x = i / 4 % cell, y = Math.floor(i / 4 / cell);
        if (!x || x === cell - 1) throw new Error('Clipped silhouette at column ' + col);
        top = Math.min(top, y);
        bottom = y;
        if (data[i + 3] === 255) { opaqueTop = Math.min(opaqueTop, y); opaqueBottom = y; }
        if (!isRim(data, i)) continue;
        rim++;
        if (Math.min(data[i], data[i + 2]) > data[i + 1]) throw new Error('Magenta rim in ' + name);
      }
      if (top !== foot.y - height + 1 || opaqueTop !== top || bottom !== foot.y ||
          opaqueBottom !== bottom || center !== foot.x) {
        throw new Error('Invalid packed footprint: ' + JSON.stringify({ name, row, col, top, bottom, center }));
      }
      frames.push({ center, rim });
    }
  }
  return { url: packed, frames };
}

async function makeReview({ sprites, plate, cell }) {
  const bitmap = async url => createImageBitmap(await (await fetch(url)).blob());
  const street = await bitmap(plate);
  const gutter = 100, tileW = 154, tileH = 236, header = 58;
  const rows = sprites.reduce((total, a) => total + a.rows, 0);
  const sheet = document.createElement('canvas');
  sheet.width = gutter + tileW * 8;
  sheet.height = header + rows * tileH;
  const ctx = sheet.getContext('2d');
  ctx.fillStyle = '#1e272e';
  ctx.fillRect(0, 0, sheet.width, sheet.height);
  ctx.font = '15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e7e9e9';
  for (let group = 0; group < 2; group++) {
    const left = gutter + group * tileW * 4;
    ctx.fillText(group ? 'Checkerboard' : 'August · wet asphalt', left + 2 * tileW, 22);
    ['SW', 'SE', 'NW', 'NE'].forEach((dir, col) => ctx.fillText(dir, left + (col + .5) * tileW, 47));
  }
  let index = 0;
  for (const sprite of sprites) {
    const img = await bitmap(sprite.url);
    for (let row = 0; row < sprite.rows; row++, index++) {
      const y = header + index * tileH;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#e7e9e9';
      ctx.fillText(sprite.name, 10, y + tileH / 2 - 5);
      ctx.fillText(['Idle', 'Stride A', 'Stride B'][row], 10, y + tileH / 2 + 15);
      for (let col = 0; col < 8; col++) {
        const x = gutter + col * tileW;
        if (col < 4) {
          ctx.drawImage(street, 1460, 1120, tileW, tileH, x, y, tileW, tileH);
        } else {
          ctx.fillStyle = '#b4b9bc';
          ctx.fillRect(x, y, tileW, tileH);
          ctx.fillStyle = '#838a8f';
          for (let dy = 0; dy < tileH; dy += 12) {
            for (let dx = (dy / 12 % 2) * 12; dx < tileW; dx += 24) {
              ctx.fillRect(x + dx, y + dy, Math.min(12, tileW - dx), Math.min(12, tileH - dy));
            }
          }
        }
        ctx.drawImage(img, (col % 4) * cell + (cell - tileW) / 2, row * cell + 18,
          tileW, tileH, x, y, tileW, tileH);
      }
    }
  }
  return sheet.toDataURL();
}

const browser = await chromium.launch({ channel: 'chromium' });
try {
  const page = await browser.newPage();
  const sprites = [];
  for (const [name, recipe] of Object.entries(recipes)) {
    const url = await dataUrl(path.join(source, name + '-sheet-raw.jpg'), 'image/jpeg');
    const result = await page.evaluate(buildAtlas, { name, url, recipe, cell, height, foot });
    console.log(name, result.frames.length + ' frames', '0 magenta /', result.frames.reduce((n, f) => n + f.rim, 0),
      'rim pixels; stance x range',
      Math.min(...result.frames.map(f => f.center)).toFixed(3), Math.max(...result.frames.map(f => f.center)).toFixed(3));
    sprites.push({ name, rows: recipe.poses.length, url: result.url });
  }
  const portrait = await page.evaluate(async ({ url, cell }) => {
    const img = await createImageBitmap(await (await fetch(url)).blob());
    const canvas = document.createElement('canvas');
    canvas.width = cell;
    canvas.height = cell;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, cell, cell);
    return canvas.toDataURL();
  }, { url: await dataUrl(path.join(source, 'hero-portrait-raw.jpg'), 'image/jpeg'), cell });
  const plate = await dataUrl(path.join(publicDir, 'environment/august/2x/world.png'), 'image/png');
  const sheet = await page.evaluate(makeReview, { sprites, plate, cell });
  await mkdir(output, { recursive: true });
  await mkdir(review, { recursive: true });
  for (const sprite of sprites) await writeFile(path.join(output, sprite.name + '.png'), png(sprite.url));
  await writeFile(path.join(publicDir, 'characters/hidzu-cast/portrait.png'), png(portrait));
  await writeFile(path.join(review, 'cast-sheet.png'), png(sheet));
} finally {
  await browser.close();
}
