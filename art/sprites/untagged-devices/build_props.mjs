// Run with Node after installing the game's Playwright dependency and Chromium.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const sources = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(sources, '../../..');
const props = path.join(root, 'the-getaway/public/environment/august/props');
const review = path.join(root, 'output/review/2026-11-28-wave3');
const require = createRequire(path.join(root, 'the-getaway/package.json'));
const { chromium } = require('playwright');
const devices = [
  { name: 'terminal', height: 100 },
  { name: 'locker', height: 96 },
  { name: 'drone', width: 100 },
  { name: 'camera', width: 56 },
  { name: 'umbrella', width: 86 },
  { name: 'insulin-case', width: 38 },
];

async function buildSprite({ jpeg, width, height }) {
  const raw = await createImageBitmap(await (await fetch(jpeg)).blob());
  const source = new OffscreenCanvas(raw.width, raw.height);
  const ctx = source.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(raw, 0, 0);
  const pixels = ctx.getImageData(0, 0, raw.width, raw.height);
  const rgba = pixels.data;
  const border = [[], [], []];
  function sample(x, y) {
    const offset = 4 * (y * raw.width + x);
    border.forEach((values, channel) => values.push(rgba[offset + channel]));
  }
  for (let x = 0; x < raw.width; x += 3) {
    sample(x, 0);
    sample(x, raw.height - 1);
  }
  for (let y = 0; y < raw.height; y += 3) {
    sample(0, y);
    sample(raw.width - 1, y);
  }
  const key = border.map(values => {
    values.sort((a, b) => a - b);
    const mid = Math.floor(values.length / 2);
    const median = values.length % 2 ? values[mid] : (values[mid - 1] + values[mid]) / 2;
    return Uint8ClampedArray.of(median)[0];
  });

  // Literal chroma_to_alpha.py distance ramp, hue attenuation and despill.
  // Uint8ClampedArray uses the same round-half-to-even rule as Python round.
  const clamp = value => Math.max(0, Math.min(1, value));
  let left = raw.width, right = -1, top = raw.height, bottom = -1;
  for (let i = 0; i < rgba.length; i += 4) {
    const [r, g, b] = [rgba[i], rgba[i + 1], rgba[i + 2]];
    const distance = Math.hypot(r - key[0], g - key[1], b - key[2]);
    let alpha = clamp((distance - 70) / (170 - 70));
    const floor = Math.min(r, b);
    if (floor > 24 && Math.abs(r - b) / Math.max(r, b) < 0.50 && g / floor < 0.60) {
      alpha *= clamp((g / floor - 0.35) / (0.60 - 0.35));
    }
    if (alpha > 0 && floor > g) {
      const correction = (floor - g) * (1 - alpha);
      rgba[i] = r - correction;
      rgba[i + 2] = b - correction;
    }
    rgba[i + 3] = alpha * 255;
    if (rgba[i + 3]) {
      const x = (i / 4) % raw.width;
      const y = Math.floor(i / 4 / raw.width);
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  }
  if (right < left) throw new Error('The key removed the entire sprite');
  ctx.putImageData(pixels, 0, 0);

  const cropWidth = right - left + 1, cropHeight = bottom - top + 1;
  const targetWidth = width ?? Math.round(cropWidth * height / cropHeight);
  const targetHeight = height ?? Math.round(cropHeight * width / cropWidth);
  let stage = new OffscreenCanvas(cropWidth, cropHeight);
  stage.getContext('2d').drawImage(source, -left, -top);
  // Filter premultiplied pixels so RGB behind alpha zero never enters a rim or hole.
  while (stage.width !== targetWidth || stage.height !== targetHeight) {
    const next = new OffscreenCanvas(
      Math.max(targetWidth, Math.ceil(stage.width / 2)),
      Math.max(targetHeight, Math.ceil(stage.height / 2)),
    );
    const scaled = next.getContext('2d');
    scaled.imageSmoothingQuality = 'high';
    scaled.drawImage(stage, 0, 0, next.width, next.height);
    stage = next;
  }
  const output = document.createElement('canvas');
  output.width = stage.width;
  output.height = stage.height;
  const final = output.getContext('2d', { willReadFrequently: true });
  final.drawImage(stage, 0, 0);
  // JPEG chroma bleed can survive the reference ramp just inside fully opaque
  // paint. Neutralize the remaining joint red/blue excess in a one-pixel rim
  // around the final matte (including enclosed rotor apertures).
  const matte = final.getImageData(0, 0, output.width, output.height);
  const data = matte.data;
  for (let y = 0; y < output.height; y++) {
    for (let x = 0; x < output.width; x++) {
      const i = 4 * (y * output.width + x);
      const spill = Math.min(data[i], data[i + 2]) - data[i + 1];
      if (!data[i + 3] || spill <= 0) continue;
      let onRim = false;
      for (let yy = y - 1; yy <= y + 1 && !onRim; yy++) {
        for (let xx = x - 1; xx <= x + 1; xx++) {
          if (xx < 0 || xx >= output.width || yy < 0 || yy >= output.height ||
              data[4 * (yy * output.width + xx) + 3] < 255) {
            onRim = true;
            break;
          }
        }
      }
      if (onRim) {
        data[i] -= spill;
        data[i + 2] -= spill;
      }
    }
  }
  final.putImageData(matte, 0, 0);
  return { png: output.toDataURL(), key, crop: [left, top, cropWidth, cropHeight] };
}

async function contactSheet(sprites) {
  const cell = 222, row = 236, gutter = 120, header = 56;
  const backdrops = [
    { label: 'Wet paving', color: '#121820' },
    { label: 'Mid-grey', color: '#555c66' },
    { label: 'Checker', color: '#b5b9bf' },
  ];
  const sheet = document.createElement('canvas');
  sheet.width = gutter + cell * sprites.length;
  sheet.height = header + row * backdrops.length;
  const ctx = sheet.getContext('2d');
  ctx.fillStyle = '#20242a';
  ctx.fillRect(0, 0, sheet.width, sheet.height);
  ctx.font = '16px sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  const images = [];
  for (const [column, sprite] of sprites.entries()) {
    images.push(await createImageBitmap(await (await fetch(sprite.png)).blob()));
    ctx.fillStyle = '#e4e6e8';
    ctx.fillText(sprite.name, gutter + (column + 0.5) * cell, header / 2);
  }
  for (const [index, { label, color }] of backdrops.entries()) {
    const y = header + row * index;
    ctx.fillStyle = '#e4e6e8';
    ctx.fillText(label, gutter / 2, y + row / 2);
    ctx.fillStyle = color;
    ctx.fillRect(gutter, y, sheet.width - gutter, row);
    if (label === 'Checker') {
      const tile = 10;
      ctx.fillStyle = '#70757d';
      for (let yy = 0; yy < row; yy += tile) {
        for (let xx = (yy / tile % 2) * tile; xx < sheet.width - gutter; xx += 2 * tile) {
          ctx.fillRect(gutter + xx, y + yy, tile, Math.min(tile, row - yy));
        }
      }
    }
    ctx.imageSmoothingEnabled = false;
    for (const [column, img] of images.entries()) {
      const x = gutter + (column + 0.5) * cell - img.width;
      ctx.drawImage(img, x, y + row / 2 - img.height, img.width * 2, img.height * 2);
    }
  }
  return sheet.toDataURL();
}

const pngBytes = url => Buffer.from(url.split(',')[1], 'base64');
const browser = await chromium.launch({ channel: 'chromium' });
try {
  await mkdir(props, { recursive: true });
  const selected = process.argv[2];
  if (selected && !devices.some(d => d.name === selected)) throw new Error('Unknown prop: ' + selected);
  const page = await browser.newPage();
  const sprites = [];
  for (const device of devices.filter(d => !selected || d.name === selected)) {
    const jpg = await readFile(path.join(sources, device.name + '-raw.jpg'));
    const jpeg = 'data:image/jpeg;base64,' + jpg.toString('base64');
    const { png, crop, key } = await page.evaluate(buildSprite, { ...device, jpeg });
    await writeFile(path.join(props, device.name + '.png'), pngBytes(png));
    sprites.push({ name: device.name, png });
    console.log(device.name, { key, crop });
  }
  if (!selected) {
    await mkdir(review, { recursive: true });
    const sheet = await page.evaluate(contactSheet, sprites);
    await writeFile(path.join(review, 'props-sheet.png'), pngBytes(sheet));
  }
} finally {
  await browser.close();
}
