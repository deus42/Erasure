// From the repo root: node art/sprites/untagged-cast/build_cast.mjs
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const source = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(source, '../../..');
const publicDir = path.join(root, 'the-getaway/public');
const output = path.join(publicDir, 'characters/untagged-cast');
const review = path.join(root, 'output/review/2026-11-29-cast');
const heroReview = path.join(root, 'output/review/2026-12-06-slice-b1');
const c1Review = path.join(root, 'output/review/2026-12-08-slice-c1');
const { chromium } = createRequire(path.join(root, 'the-getaway/package.json'))('playwright');

// Native columns, in output order SW / SE / NW / NE.
const flip = col => ({ flipped: col });
// A ~29 px head at atlas scale, measured across the front-facing temples.
const heroActions = [
  { height: 182, columns: [1, 0, 3, 2] },
  { height: 200, columns: [flip(0), 0, 3, flip(3)] },
];
// Landmarks measured on the 182 px crouched figures (SE and NW). Each joint
// maps a donor coordinate to its new contact, from hip through knee to ankle.
// Separate boot contacts keep the lifted heel and planted sole in perspective.
const crouchSteps = {
  0: {
    hem: [[0,121],[29,120],[46,115],[52,104],[69,96],[80,100],[89,97],[93,116],[109,116]],
    legs: [
      { mask: [[41,90],[61,86],[83,101],[98,120],[98,165],[49,165],[47,117],[41,102]],
        joints: [[53,95,58,98],[77,116,76,125],[65,143,32,150]], bootAngle: 24 },
      { mask: [[17,106],[33,106],[42,101],[46,103],[47,132],[33,149],[34,182],[0,182],[0,138],[20,121]],
        joints: [[32,106,38,109],[31,128,56,138],[16,162,66,163]], bootAngle: -15 },
    ],
  },
  3: {
    hem: [[0,115],[28,110],[38,114],[51,117],[64,116],[79,111],[84,114],[101,118]],
    legs: [
      { mask: [[13,119],[40,119],[47,122],[41,142],[46,182],[0,182],[0,122]],
        joints: [[30,121,40,113],[24,131,43,134],[31,166,78,152]], bootAngle: -38 },
      { mask: [[57,111],[76,108],[90,139],[90,153],[74,153],[71,146],[62,137],[56,132]],
        joints: [[67,114,71,112],[72,133,51,138],[80,151,35,166]], bootAngle: 0, boot: [31,166,0,49] },
    ],
  },
};
// Front-step landmarks are measured on the 212 px extracted figures. The seam
// follows the walking coat and bag; the source hip edges exclude idle accessories.
const recipes = {
  hero: {
    rowCuts: [356, 688],
    poses: [[1, 0, 2, flip(2)], [flip(0), 0, 3, flip(3)], [flip(0), 0, flip(2), 2]],
    oppositeFrontStep: {
      hipY: 120, pantsLeft: 23, split: 42, pantsRight: 63,
      nearOffset: 6, farOffset: -5, farSole: 193,
      seam: [[28, 133], [31, 126], [41, 127], [44, 120]],
    },
  },
  guard: {
    rowCuts: [313, 596],
    poses: [[1, 0, 2, flip(2)], [flip(0), 0, 2, flip(2)], [flip(0), 0, 3, flip(3)]],
    oppositeFrontStep: {
      hipY: 118, pantsLeft: 19, split: 42, pantsRight: 64,
      nearOffset: 4, farOffset: -4, farSole: 195,
      seam: [[18, 133], [20, 119], [25, 121], [29, 118]],
    },
  },
  'guard-gate': { poses: [[1, 0, 3, 2], [1, 0, 3, 2]] },
  lira: { poses: [[1, 0, 2, flip(2)], [flip(0), 0, flip(2), 2]] },
  ban: { poses: [[1, 0, 3, 2], [flip(0), 0, 3, flip(3)]] },
  naila: { poses: [[1, 0, 3, 2], [1, 0, 3, 2]] },
  commuter: { poses: [[flip(0), 0, 2, flip(2)], [flip(0), 0, 2, flip(2)]] },
  'cafe-guest': {
    height: 168,
    rowCuts: [389],
    poses: [[1, 0, 2, flip(2)], [1, 0, 3, flip(3)]],
  },
  'passerby-a': {
    height: 236,
    rowCuts: [351, 680],
    poses: [[1, 0, 2, flip(2)], [flip(0), 0, 2, flip(2)], [1, flip(1), 2, flip(2)]],
  },
  'passerby-b': {
    height: 234,
    rowCuts: [350, 681],
    poses: [[flip(0), 0, 2, flip(2)], [flip(1), 1, 2, flip(2)], [1, flip(1), 2, flip(2)]],
  },
};
const cell = 256, height = 212, foot = { x: 128, y: 242 };
const png = url => Buffer.from(url.split(',')[1], 'base64');
async function dataUrl(file, mime) {
  return 'data:' + mime + ';base64,' + (await readFile(file)).toString('base64');
}

async function buildAtlas({ name, url, recipe, actionUrl, actions, crouchUrl, crouchSteps, baselineUrl, cell, height, foot }) {
  const source = await createImageBitmap(await (await fetch(url)).blob());
  function canvas(width, height) {
    const node = document.createElement('canvas');
    node.width = width;
    node.height = height;
    return node.getContext('2d', { willReadFrequently: true });
  }
  // The three-row drawings slightly overlap an even grid. Cut in the measured gutters.
  const rowEdges = [0, ...(recipe.rowCuts ?? [Math.round(source.height / 2)]), source.height];
  const rowHeight = recipe.height ?? height;
  const rows = recipe.poses.map((columns, i) => ({
    source, columns, height: rowHeight, y: rowEdges[i], end: rowEdges[i + 1],
  }));
  if (actionUrl) {
    const sheet = await createImageBitmap(await (await fetch(actionUrl)).blob());
    actions.forEach((action, i) => rows.push({
      ...action, source: sheet, y: i * sheet.height / 2, end: (i + 1) * sheet.height / 2,
    }));
  }
  if (crouchUrl) {
    const sheet = await createImageBitmap(await (await fetch(crouchUrl)).blob());
    const stride = { source: sheet, height: 182, y: 0, end: sheet.height / 2 };
    rows.push({ ...stride, columns: [1, 0, 3, { flipped: 3 }] },
      { ...stride, columns: [{ flipped: 0 }, 0, 3, { flipped: 3 }] });
  }
  const atlas = canvas(cell * 4, cell * rows.length);
  let verifiedFrames = 0;

  function extract({ source, y, end, height }, col) {
    const x = Math.round(col * source.width / 4);
    const w = Math.round((col + 1) * source.width / 4) - x;
    const h = end - y;
    const ctx = canvas(w, h);
    ctx.drawImage(source, x, y, w, h, 0, 0, w, h);
    const pixels = ctx.getImageData(0, 0, w, h);
    const rgba = pixels.data;
    let left = w, right = -1, top = h, bottom = -1;
    for (let i = 0; i < w * h; i++) {
      const k = i * 4;
      const r = rgba[k], g = rgba[k + 1], b = rgba[k + 2];
      const key = Math.min(r, b);
      const chroma = key - g;
      // The same backing shows through handles, elbows and between the legs.
      // Key it there too, even when JPEG compression darkens a narrow opening.
      if (chroma > 65 && g < .35 * key) {
        rgba[k + 3] = 0;
        continue;
      }
      const spill = chroma > 10 ? chroma : 0;
      const a = 1 - spill / 255;
      // Unmix the JPEG backing before resampling premultiplied pixels.
      rgba[k] = ((r - spill) / a) * .77;
      rgba[k + 1] = (g / a) * .80;
      rgba[k + 2] = ((b - spill) / a) * .85;
      rgba[k + 3] = 255 * a;
      left = Math.min(left, i % w);
      right = Math.max(right, i % w);
      top = Math.min(top, Math.floor(i / w));
      bottom = Math.max(bottom, Math.floor(i / w));
    }
    if (right < left || left === 0 || right === w - 1 || top === 0 || bottom === h - 1) {
      throw new Error('Empty or clipped source at y=' + y + ', column ' + col);
    }
    ctx.putImageData(pixels, 0, 0);
    const figure = canvas(Math.round((right - left + 1) * height / (bottom - top + 1)), height);
    figure.imageSmoothingQuality = 'high';
    figure.drawImage(ctx.canvas, left, top, right - left + 1, bottom - top + 1,
      0, 0, figure.canvas.width, height);
    return figure.canvas;
  }

  function stance(pixels, height) {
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
  function balanceStance(pixels, height) {
    const { weight, moment } = stance(pixels, height);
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

  // The walking sheets repeat the same front step. Graft the idle trousers
  // at the hip, retaining the walking coat, satchel and hands above the seam.
  function oppositeStep(pose, stance, profile) {
    const { hipY, pantsLeft, split, pantsRight, nearOffset, farOffset, farSole, seam } = profile;
    const clearY = Math.round(height * .64); // Below both actors' hands and bags.
    const shinY = Math.round(height * .765);
    const bleed = 6;
    const trousers = canvas(stance.width, height);
    const pantsWidth = pantsRight - pantsLeft;
    const upperY = hipY - bleed;
    trousers.drawImage(stance, pantsLeft, upperY, pantsWidth, clearY - upperY,
      pantsLeft, upperY, pantsWidth, clearY - upperY);
    trousers.drawImage(stance, 0, clearY, stance.width, height - clearY,
      0, clearY, stance.width, height - clearY);

    const ctx = canvas(cell, height);
    ctx.translate(Math.floor((cell - pose.width) / 2), 0);

    // Offset each thigh from the hip to the knee. Below it, move the whole
    // painted shin and boot rigidly; a small overlap seals the rotated joint.
    function drawLeg(left, right, hipOffset, stepX, stepY, angle) {
      const width = right - left;
      const pivot = (Math.max(left, pantsLeft) + Math.min(right, pantsRight)) / 2;
      const thighHeight = shinY - hipY;
      ctx.save();
      ctx.translate(hipOffset + pivot, hipY);
      ctx.rotate(angle);
      ctx.translate(-pivot, -hipY);
      ctx.drawImage(trousers.canvas, left, shinY - bleed, width, height - shinY + bleed,
        left + stepX, shinY - bleed + stepY, width, height - shinY + bleed);
      ctx.translate(left, hipY);
      ctx.transform(1, 0, stepX / thighHeight, 1 + stepY / thighHeight, 0, 0);
      ctx.drawImage(trousers.canvas, left, upperY, width, shinY - upperY,
        0, -bleed, width, shinY - upperY);
      ctx.restore();
    }
    // The far foot takes the weight. The nearer heel lifts behind the knee.
    drawLeg(split, stance.width, farOffset, 12, height - 1 - farSole, 0);
    drawLeg(0, split, nearOffset, 12, -12, 18 * Math.PI / 180);

    ctx.beginPath();
    ctx.moveTo(0, clearY);
    for (const [x, y] of seam) ctx.lineTo(x, y);
    ctx.lineTo(pose.width, hipY);
    ctx.lineTo(pose.width, 0);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(pose, 0, 0);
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

  function oppositeCrouchStep(pose, donor, profile) {
    const ctx = canvas(cell, pose.height);
    ctx.translate(Math.floor((cell - pose.width) / 2), 0);
    function clip(ctx, points) {
      ctx.beginPath();
      ctx.moveTo(...points[0]);
      for (const [x, y] of points.slice(1)) ctx.lineTo(x, y);
      ctx.closePath();
      ctx.clip();
    }
    for (const { mask, joints, bootAngle, boot } of profile.legs) {
      const leg = canvas(donor.width, donor.height);
      clip(leg, mask);
      leg.drawImage(donor, 0, 0);
      // Rotate each painted limb about its joint. A short overlap keeps the
      // bent knee and ankle continuous without stretching the painted boot.
      for (let i = 0; i < joints.length; i++) {
        const [x, y, targetX, targetY] = joints[i];
        const next = joints[i + 1];
        const start = i === 0 ? 0 : y - 3;
        const end = next ? next[1] + 1 : donor.height;
        ctx.save();
        ctx.translate(targetX, targetY);
        if (next) {
          const [sx, sy, dx, dy] = next;
          const sourceAngle = Math.atan2(sy - y, sx - x);
          ctx.rotate(Math.atan2(dy - targetY, dx - targetX));
          ctx.scale(Math.hypot(dx - targetX, dy - targetY) / Math.hypot(sx - x, sy - y), 1);
          ctx.rotate(-sourceAngle);
        } else {
          ctx.rotate(bootAngle * Math.PI / 180);
          if (boot) {
            const [bx, by, left, width] = boot;
            ctx.drawImage(donor, left, by - 3, width, donor.height - by + 3,
              left - bx, -3, width, donor.height - by + 3);
            ctx.restore();
            continue;
          }
        }
        ctx.drawImage(leg.canvas, 0, start, donor.width, end - start, -x, start - y, donor.width, end - start);
        ctx.restore();
      }
    }
    clip(ctx, [[0, 0], ...profile.hem, [pose.width, 0]]);
    ctx.drawImage(pose, 0, 0);
    return ctx.canvas;
  }

  function pack(figure, mirror, height) {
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
    const shift = foot.x - stance(original, height).center;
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
      if (data[best + 3] < 40) throw new Error('Uncertain tip of hair or sole at y=' + y);
      data[best + 3] = 255;
    }
    balanceStance(pixels, height);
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

  for (const [row, layout] of rows.entries()) {
    const cache = new Map();
    for (const [col, entry] of layout.columns.entries()) {
      const mirror = typeof entry !== 'number';
      const sourceCol = mirror ? entry.flipped : entry;
      if (!cache.has(sourceCol)) {
        let figure = extract(layout, sourceCol);
        if (row === 2 && recipe.oppositeFrontStep && sourceCol === 0) {
          figure = oppositeStep(figure, extract(rows[0], 0), recipe.oppositeFrontStep);
        } else if (row === 6) {
          figure = oppositeCrouchStep(figure, extract(rows[3], sourceCol), crouchSteps[sourceCol]);
        }
        cache.set(sourceCol, figure);
      }
      try {
        atlas.drawImage(pack(cache.get(sourceCol), mirror, layout.height), col * cell, row * cell);
      } catch (error) {
        throw new Error(name + ' row ' + row + ' column ' + col + ': ' + error.message);
      }
    }
  }
  // Check the encoded PNG, including transparent holes and antialiased edges.
  const packed = atlas.canvas.toDataURL();
  const decoded = await createImageBitmap(await (await fetch(packed)).blob());
  atlas.clearRect(0, 0, decoded.width, decoded.height);
  atlas.drawImage(decoded, 0, 0);
  if (baselineUrl) {
    const baseline = await createImageBitmap(await (await fetch(baselineUrl)).blob());
    const original = canvas(cell * 4, cell * 5);
    original.drawImage(baseline, 0, 0);
    const before = original.getImageData(0, 0, cell * 4, cell * 5).data;
    const after = atlas.getImageData(0, 0, cell * 4, cell * 5).data;
    if (!before.every((v, i) => v === after[i])) throw new Error('Hero baseline rows 0..4 changed');
  }
  if (crouchUrl) {
    for (let facing = 0; facing < 4; facing++) {
      const legs = [3, 5, 6].map(row => atlas.getImageData(facing * cell, row * cell + foot.y - 72, cell, 73).data);
      for (const [left, right] of [[0, 1], [1, 2], [0, 2]]) {
        let changed = 0, union = 0;
        for (let i = 3; i < legs[left].length; i += 4) {
          const a = legs[left][i] > 127, b = legs[right][i] > 127;
          if (a !== b) changed++;
          if (a || b) union++;
        }
        if (changed < union * .20) throw new Error('Crouch silhouettes too similar, facing ' + facing);
      }
    }
  }
  for (const [row, { height }] of rows.entries()) {
    for (let col = 0; col < 4; col++) {
      const frame = atlas.getImageData(col * cell, row * cell, cell, cell);
      const data = frame.data, center = stance(frame, height).center;
      let top = cell, bottom = -1, opaqueTop = cell, opaqueBottom = -1;
      for (let i = 0; i < data.length; i += 4) {
        if (!data[i + 3]) continue;
        const x = i / 4 % cell, y = Math.floor(i / 4 / cell);
        if (!x || x === cell - 1) throw new Error('Clipped silhouette at column ' + col);
        top = Math.min(top, y);
        bottom = y;
        if (data[i + 3] === 255) { opaqueTop = Math.min(opaqueTop, y); opaqueBottom = y; }
        const redBlue = Math.min(data[i], data[i + 2]);
        const green = data[i + 1];
        if (redBlue - green > 20 && green < 0.5 * redBlue) {
          throw new Error(`High-chroma magenta in ${name}, frame (${row}, ${col}), pixel (${x}, ${y})`);
        }
        if (!isRim(data, i)) continue;
        if (Math.min(data[i], data[i + 2]) > data[i + 1]) throw new Error('Magenta rim in ' + name);
      }
      if (top !== foot.y - height + 1 || opaqueTop !== top || bottom !== foot.y ||
          opaqueBottom !== bottom || center !== foot.x) {
        throw new Error('Invalid packed footprint: ' + JSON.stringify({ name, row, col, top, bottom, center }));
      }
      verifiedFrames++;
    }
  }
  return { url: packed, verifiedFrames, heights: rows.map(row => row.height) };
}

async function makeReview({ sprites, plate, cell, tileW = 154, tileH = 236, cropY = 18 }) {
  const bitmap = async url => createImageBitmap(await (await fetch(url)).blob());
  const street = await bitmap(plate);
  const gutter = 108, header = 58;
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
      const labels = sprite.rows === 2 ? ['At rest', 'Action'] : ['Idle', 'Stride A', 'Stride B', 'Crouch', 'Interact', 'Crouch A', 'Crouch B'];
      ctx.fillText(labels[row], 10, y + tileH / 2 + 15);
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
        ctx.drawImage(img, (col % 4) * cell + (cell - tileW) / 2, row * cell + cropY,
          tileW, tileH, x, y, tileW, tileH);
      }
    }
  }
  return sheet.toDataURL();
}

const browser = await chromium.launch({ channel: 'chromium' });
try {
  const page = await browser.newPage();
  const heroOnly = process.argv.includes('--hero-only');
  const c1Only = process.argv.includes('--c1-only');
  const c1Names = new Set(['cafe-guest', 'passerby-a', 'passerby-b']);
  const sprites = [];
  for (const [name, recipe] of Object.entries(recipes)) {
    if (heroOnly && name !== 'hero') continue;
    if (c1Only && !c1Names.has(name) && name !== 'commuter') continue;
    const url = await dataUrl(path.join(source, name + '-sheet-raw.jpg'), 'image/jpeg');
    const actionUrl = name === 'hero' ? await dataUrl(path.join(source, 'hero-actions-sheet-raw.jpg'), 'image/jpeg') : null;
    const crouchUrl = name === 'hero' ? await dataUrl(path.join(source, 'hero-crouch-walk-raw.jpg'), 'image/jpeg') : null;
    const baselineUrl = name === 'hero' ? await dataUrl(path.join(output, 'hero.png'), 'image/png').catch(error => {
      if (error.code !== 'ENOENT') throw error;
      return null;
    }) : null;
    const result = await page.evaluate(buildAtlas, {
      name, url, recipe, actionUrl, actions: heroActions, crouchUrl, crouchSteps, baselineUrl, cell, height, foot,
    });
    console.log(`${name}: ${result.verifiedFrames} frames, 0 high-chroma magenta pixels, ` +
      `0 magenta rim pixels, row heights ${result.heights.join('/')} px, stance (${foot.x}, ${foot.y})`);
    sprites.push({ name, rows: result.heights.length, url: result.url });
  }
  const plate = await dataUrl(path.join(publicDir, 'environment/august/2x/world.png'), 'image/png');
  await mkdir(output, { recursive: true });
  for (const sprite of sprites) {
    if (c1Only && !c1Names.has(sprite.name)) continue;
    await writeFile(path.join(output, sprite.name + '.png'), png(sprite.url));
  }
  const c1Sprites = sprites.filter(sprite => c1Names.has(sprite.name) || sprite.name === 'commuter');
  if (c1Sprites.some(sprite => c1Names.has(sprite.name))) {
    const c1Sheet = await page.evaluate(makeReview, {
      sprites: c1Sprites, plate, cell, tileW: 204, tileH: 250, cropY: 3,
    });
    await mkdir(c1Review, { recursive: true });
    await writeFile(path.join(c1Review, 'c1-art-check.png'), png(c1Sheet));
  }
  if (!c1Only) {
    const heroSheet = await page.evaluate(makeReview, { sprites: sprites.filter(sprite => sprite.name === 'hero'), plate, cell });
    await mkdir(heroReview, { recursive: true });
    await writeFile(path.join(heroReview, 'hero-cast-check.png'), png(heroSheet));
    if (!heroOnly) {
      const sheet = await page.evaluate(makeReview, { sprites, plate, cell });
      await mkdir(review, { recursive: true });
      await writeFile(path.join(review, 'cast-sheet.png'), png(sheet));
    }
  }
} finally {
  await browser.close();
}
