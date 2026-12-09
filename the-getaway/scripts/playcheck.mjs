import assert from 'node:assert/strict';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright';

const { values } = parseArgs({
  options: {
    uk: { type: 'boolean' },
    'hud-only': { type: 'boolean' },
    size: { type: 'string', default: '1920x1080' },
    dpr: { type: 'string', default: '1' },
    route: { type: 'string', default: 'both' },
    'video-dir': { type: 'string' },
    'proof-dir': { type: 'string' },
    'b3-proof-dir': { type: 'string' },
    'c1-proof-dir': { type: 'string' },
    'c2-proof-dir': { type: 'string' },
    'c1-boundaries': { type: 'boolean' },
  },
});
assert.match(values.size, /^[1-9]\d*x[1-9]\d*$/, 'Expected --size WIDTHxHEIGHT');
const [width, height] = values.size.split('x').map(Number);
const deviceScaleFactor = Number(values.dpr);
const c1Dir = values['c1-proof-dir'];
const c2Dir = values['c2-proof-dir'];
const districtCues = [
  'cafe-ambience', 'cafe-shutter', 'warehouse-chiller', 'warehouse-power-up',
  'rain-umbrella', 'train-distant', 'paranoia-pulse',
];
if (c1Dir) assert.ok(values.uk && values.route === 'public' && width === 1280 && height === 720 &&
  deviceScaleFactor === 2 && !values['hud-only'] && !values['proof-dir'] && !values['b3-proof-dir'],
  'C1 proofs require the public UK route at 1280x720, DPR 2');
if (values['c1-boundaries']) assert.ok(values.route === 'public' && !values['hud-only'] && !values['video-dir'],
  'Check time boundaries on a public route separately from the playthrough recording');
assert.ok(Number.isFinite(deviceScaleFactor) && deviceScaleFactor > 0, 'Invalid DPR');
assert.ok(['public', 'public-wipe', 'public-trace', 'service', 'both'].includes(values.route), 'Invalid route');

// Native plate pixels allow a reviewer to locate each walk on the actual artwork.
const points = {
  spawn: [604, 572], safehouse: [358, 464], coffee: [428, 500], lira: [656, 552], ban: [816, 468], naila: [446, 822],
  crossing: [880, 438], checkpoint: [998, 388],
  terminal: [990, 301], publicGate: [1171, 358], publicMouth: [1186, 330], apron: [1190, 295],
  serviceStaging: [1060, 315], serviceMouth: [1082, 292],
  publicDoor: [1196, 266], serviceDoor: [1088, 252], cover: [969, 292],
  boothEdge: [1016, 306],
  terrace: [724, 474], tableFace: [704, 456],
};

// Ground waypoints follow the receiving arch, the west ends of the racks and
// the clear aisle along the north wall. Device feet are approached with keys
// so a click on a painted hotspot cannot activate it before we test E.
const room = {
  publicSpawn: [1212, 812], serviceSpawn: [214, 456], arch: [1152, 734],
  southAisle: [730, 637], rackEnd: [507, 506], westAisle: [498, 402],
  rackToe: [523, 466], rackCorner: [580, 523], rackCover: [611, 502],
  aisleBetweenRacks: [878, 355], northRackTip: [820, 273],
  coolerCorner: [1090, 372], coolerStaging: [1210, 395],
  breaker: [468, 352], cooler: [1126, 328], desk: [1332, 430],
  eastAisle: [1135, 487], eastRackEnd: [1030, 545],
  exitWing: [546, 686], emergencyExit: [318, 748],
  serviceExit: [178, 436], publicExit: [1268, 854],
};

const level0Dir = new URL('../src/components/level0/', import.meta.url);
const colourFiles = (await readdir(level0Dir, { recursive: true })).filter(name => name.endsWith('.css'));
for (const name of colourFiles) {
  assert.doesNotMatch(await readFile(new URL(name, level0Dir), 'utf8'),
    /#[a-f\d]{3,8}\b/i, 'Hard-coded colour in ' + name);
}

const arrowDirections = [
  ['ArrowRight'], ['ArrowRight', 'ArrowDown'], ['ArrowDown'], ['ArrowDown', 'ArrowLeft'],
  ['ArrowLeft'], ['ArrowLeft', 'ArrowUp'], ['ArrowUp'], ['ArrowUp', 'ArrowRight'],
];

async function play(browser, route) {
  const videoDir = values['video-dir'];
  if (videoDir) assert.ok(values.uk && route === 'public' && width === 1280 && height === 720 && !values['hud-only']);
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor,
    ...(videoDir && { recordVideo: { dir: videoDir, size: { width, height } } }) });
  const recordingStart = performance.now();
  const page = await context.newPage();
  page.setDefaultTimeout(60000);
  const errors = [];
  const sampleResponses = new Map();
  let audioModuleUrl;
  page.on('response', response => {
    const path = new URL(response.url()).pathname;
    if (path === '/src/game/feedback/audioCues.ts') audioModuleUrl = response.url();
    if (path.startsWith('/audio/level0/')) sampleResponses.set(path, response.status());
  });

  page.on('pageerror', e => errors.push({ type: 'pageerror', message: e.stack ?? e.message }));
  page.on('console', m => { if (m.type() === 'error') errors.push({ type: 'console', message: m.text() }); });
  const click = id => page.getByTestId(id).click();
  const hold = ms => videoDir ? page.waitForTimeout(ms) : Promise.resolve();
  const answer = async id => {
    await hold(790);
    await click('level0-dialogue-answer-' + id);
  };
  const finalProof = values['b3-proof-dir'];
  assert.ok(!(finalProof && values['proof-dir']), 'Choose one proof directory');
  const proofDir = finalProof || values['proof-dir'];
  const desktopEN = width === 1920 && height === 1080 && !values.uk;
  const retinaUK = width === 1280 && height === 720 && deviceScaleFactor === 2 && values.uk;
  const desktopUK = width === 1920 && height === 1080 && deviceScaleFactor === 1 && values.uk;
  const sizeTag = desktopEN ? '1920-en' : desktopUK ? '1920-uk' : retinaUK ? '1280-uk' : null;
  const captureSet = Boolean(proofDir && sizeTag && route === 'public');
  const finalShowcase = new Set(['phone-terminal', 'street-gate', 'warehouse-cooler', 'reconcile-linked', 'ending-success']);
  async function capture(name, options = {}) {
    if (finalProof && !(name === 'menu' || name === 'reconcile-coldiron' || (retinaUK && finalShowcase.has(name)))) return;
    const prefix = finalProof ? 'b3-' : 'b2-';
    await mkdir(proofDir, { recursive: true });
    await page.screenshot({ path: join(proofDir, prefix + name + '-' + sizeTag + '.jpg'), quality: 93, ...options });
  }
  async function captureC1(name) {
    if (!c1Dir) return;
    await mkdir(c1Dir, { recursive: true });
    await page.screenshot({ path: join(c1Dir, 'c1-' + name + '-1280-uk.jpg'), quality: 93, scale: 'css' });
  }
  const compactUK = width === 1180 && height === 760 && deviceScaleFactor === 1 && values.uk;
  const mixerProof = c2Dir && ((route === 'public' && (retinaUK || desktopEN)) || (route === 'service' && compactUK));
  async function captureC2(name) {
    await mkdir(c2Dir, { recursive: true });
    const suffix = width + '-' + (values.uk ? 'uk' : 'en');
    await page.screenshot({ path: join(c2Dir, 'c2-' + name + '-' + suffix + '.jpg'), quality: 94 });
  }
  async function checkDistrictSamples() {
    for (const id of districtCues) {
      assert.equal(sampleResponses.get('/audio/level0/' + id + '.mp3'), 200, id + ' HTTP status');
    }
    // Read the same Vite module instance that the game loaded, including its HMR query.
    assert.ok(audioModuleUrl, 'Audio module was never loaded');
    const samples = await page.evaluate(async ({ ids, url }) => {
      const { getLevel0Sample } = await import(url);
      return Object.fromEntries(ids.map(id => [id, getLevel0Sample(id)?.length ?? 0]));
    }, { ids: districtCues, url: audioModuleUrl });
    for (const [id, frames] of Object.entries(samples)) assert.ok(frames > 0, id + ' was not decoded');
    console.log(route, 'district audio decoded frames', JSON.stringify(samples));
  }
  async function checkPauseAudio() {
    at('verify the pause mixer');
    await page.keyboard.press('Escape');
    const audio = page.getByTestId('level0-pause-audio');
    const sound = page.getByTestId('level0-sound-toggle');
    await audio.waitFor();
    assert.equal(await page.locator('.level0-menu__links button:visible').count(), 4);
    assert.equal(await audio.locator('input[type="range"]').count(), 3);
    const slider = bus => audio.getByTestId('level0-volume-' + bus);
    for (const bus of ['master', 'music', 'worldFx']) {
      assert.ok(await slider(bus).isVisible());
      assert.equal(await slider(bus).inputValue(), '100');
    }
    const geometry = await audio.evaluate(el => {
      const rect = node => {
        const { left, top, right, bottom } = node.getBoundingClientRect();
        return { left, top, right, bottom };
      };
      const foot = el.closest('section').querySelector('.level0-menu__foot');
      const clipped = [...el.querySelectorAll('input, span')].filter(node => {
        const r = rect(node), group = rect(el);
        return r.left < group.left || r.right > group.right || r.top < group.top || r.bottom > group.bottom ||
          node.scrollWidth > node.clientWidth;
      }).map(node => node.outerHTML);
      return { audio: rect(el), footer: rect(foot), clipped };
    });
    for (const box of [geometry.audio, geometry.footer]) {
      assert.ok(box.left >= 0 && box.top >= 0 && box.right <= width && box.bottom <= height, JSON.stringify(geometry));
    }
    assert.ok(geometry.audio.bottom <= geometry.footer.top, 'Overlapping pause controls: ' + JSON.stringify(geometry));
    assert.deepEqual(geometry.clipped, []);
    console.log(route, 'pause bounds (CSS px)', JSON.stringify(geometry));

    const music = slider('music'), world = slider('worldFx');
    const mix = () => page.evaluate(() => JSON.parse(localStorage.getItem('untagged-audio-mix')));
    // Chromium range inputs advance one tenth of the track per PageUp, one step per arrow.
    await music.press('Home');
    for (let i = 0; i < 4; i++) await music.press('PageUp');
    await world.press('End');
    for (let i = 0; i < 2; i++) await world.press('PageDown');
    for (let i = 0; i < 5; i++) await world.press('ArrowLeft');
    assert.deepEqual(await mix(), { master: 1, music: .4, worldFx: .75 });
    if (mixerProof) await captureC2('pause-sliders');
    assert.ok(await world.evaluate(el => document.activeElement === el));
    await page.keyboard.press('m');
    const checkMute = async expected => {
      assert.equal(await sound.getAttribute('aria-pressed'), String(expected));
      assert.equal(await audio.evaluate(el => el.classList.contains('is-muted')), expected);
    };
    await checkMute(true);
    if (mixerProof && retinaUK) await captureC2('pause-sliders-muted');
    // Native thumb travel excludes its 10 CSS pixel diameter.
    const track = await world.boundingBox();
    const thumbX = percent => track.x + 5 + (track.width - 10) * percent / 100;
    const y = track.y + track.height / 2;
    await page.mouse.move(thumbX(75), y);
    await page.mouse.down();
    await page.mouse.move(thumbX(80), y, { steps: 4 });
    await page.mouse.up();
    assert.equal(await world.inputValue(), '80');
    assert.deepEqual(await mix(), { master: 1, music: .4, worldFx: .8 });
    await checkMute(false);
    await music.press('End');
    await world.press('End');
    assert.deepEqual(await mix(), { master: 1, music: 1, worldFx: 1 });
    await checkMute(false);
    await page.keyboard.press('Escape');
    await audio.waitFor({ state: 'detached' });
  }
  async function checkZoom(label, target) {
    const sample = await page.waitForFunction(expected => {
      const scene = window.__level0Scene;
      if (scene.observationZoom) return false;
      const camera = scene.cameras.main;
      const fit = Math.max(camera.width / scene.manifest.width, camera.height / scene.manifest.height);
      const ratio = camera.zoom / fit;
      return Math.abs(ratio - expected) <= .03 && { ratio };
    }, target, { timeout: 3500 });
    console.log(route, label, 'zoom / fit', (await sample.jsonValue()).ratio.toFixed(3));
  }

  async function checkObservation() {
    const indoors = await page.evaluate(() => window.__level0Scene.model.zone === 'warehouse');
    const play = indoors ? 1.20 : 1.30;
    const overview = indoors ? 1 : 1.06;
    const zone = indoors ? 'warehouse' : 'street';
    const easing = await page.evaluateHandle(({ play, overview }) => {
      const scene = window.__level0Scene;
      const edges = { entering: 0, exiting: 0 };
      const sample = () => {
        const ratio = scene.cameras.main.zoom / scene.fitZoom;
        if (ratio > overview + .01 && ratio < play - .01) {
          edges[scene.runtime.isObservationActive() ? 'entering' : 'exiting']++;
        }
      };
      scene.game.events.on('postrender', sample);
      return { edges, stop() { scene.game.events.off('postrender', sample); } };
    }, { play, overview });
    await page.keyboard.press('o');
    await page.waitForFunction(() => {
      const scene = window.__level0Scene;
      return scene.runtime.isObservationActive() && scene.registryTags.get('hero').visible &&
        scene.wiring.ink.visible && scene.wiring.labels.some(label => label.visible) &&
        (scene.model.zone !== 'street' || scene.civicDisplays.some(display => display.visible));
    });
    await checkZoom(zone + ' observation', overview);
    await hold(1500);
    await page.keyboard.press('o');
    await page.waitForFunction(() => !window.__level0Scene.runtime.isObservationActive());
    await checkZoom(zone + ' restored', play);
    const intermediate = await easing.evaluate(w => { w.stop(); return w.edges; });
    assert.ok(intermediate.entering > 0 && intermediate.exiting > 0, 'Missing eased frames: ' + JSON.stringify(intermediate));
    console.log(route, zone, 'intermediate zoom frames', intermediate);
  }
  async function checkImage(locator, expectedWidth) {
    await locator.waitFor();
    const naturalWidth = await locator.evaluate(async img => {
      await img.decode();
      return img.complete ? img.naturalWidth : 0;
    });
    if (expectedWidth !== undefined) assert.equal(naturalWidth, expectedWidth);
    else assert.ok(naturalWidth > 0, 'Expected a loaded image in ' + locator);
  }
  async function checkPhoneSlip() {
    const slip = page.locator('[data-testid="level0-hud-george"][data-visible="true"]');
    await slip.waitFor();
    await checkImage(slip.locator('img[src$="phone.png"]'), 256);
    const clock = await slip.locator('time').textContent();
    assert.match(clock, /^\d{2}:[0-5]\d$/);
    assert.equal(clock, await page.getByTestId('level0-clock').textContent());
    const status = await slip.locator('.level0-hud-george__status').textContent();
    assert.ok((values.uk ? ['Локально', 'Розклад', 'Тривога'] : ['Local', 'Schedule', 'Alert']).includes(status), status);
    const line = await slip.getByTestId('level0-george-line').textContent();
    assert.ok(line.trim());
    assert.doesNotMatch(line, /[“”«»]/u);
    return slip;
  }

  async function checkPocketTerminal() {
    const slip = await checkPhoneSlip();
    await hold(900);
    await page.keyboard.press('g');
    const card = page.locator('[data-testid="level0-dialogue"][data-kind="george"]');
    await card.waitFor();
    await card.getByTestId('level0-dialogue-answer-dossier').waitFor();
    await checkImage(card.locator('.level0-dialogue__phonebar img[src$="phone.png"]'), 256);
    const logs = card.locator('.level0-dialogue__log');
    assert.ok(await logs.count() > 0);
    for (const log of await logs.all()) assert.match(await log.locator('time').textContent(), /^\d{2}:[0-5]\d$/);
    assert.match(await logs.first().textContent(), /\[[^\]]+\]/u);
    assert.doesNotMatch(await card.innerText(), /[“”«»]/u);
    const fits = await card.evaluate(el => {
      const r = el.getBoundingClientRect();
      return r.width < innerWidth / 2 && r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight &&
        el.scrollWidth === el.clientWidth && el.scrollHeight === el.clientHeight;
    });
    assert.ok(fits, 'Pocket terminal must fit on screen without scrolling');
    if (captureSet) await capture('phone-terminal');
    await hold(1500);
    await page.keyboard.press('Escape');
    await card.waitFor({ state: 'detached', timeout: 3000 });
    assert.ok(await page.getByTestId('level0-new-game').isHidden());
    await waitTactical(() => !window.__level0Scene.runtime.isMovementPaused());
    if (!videoDir) {
      await slip.locator('.level0-hud-george__open').click();
      await card.waitFor();
      await page.keyboard.press('Escape');
      await card.waitFor({ state: 'detached', timeout: 3000 });
    }
  }

  let step = 'New Game';
  const at = name => {
    step = name;
    console.log(route, name, ((performance.now() - recordingStart) / 1000).toFixed(2) + 's');
  };
  // Project the waypoint through the current camera. All movement is ordinary canvas input.
  async function canvasPoint(pixel) {
    return page.evaluate(([plateX, plateY]) => {
      const scene = window.__level0Scene;
      const camera = scene.cameras.main;
      const canvas = scene.game.canvas;
      const bounds = canvas.getBoundingClientRect();
      const x = bounds.left + (camera.x + (plateX - camera.worldView.x) * camera.zoom) * bounds.width / scene.scale.width;
      const y = bounds.top + (camera.y + (plateY - camera.worldView.y) * camera.zoom) * bounds.height / scene.scale.height;
      return document.elementFromPoint(x, y) === canvas ? { x, y } : null;
    }, pixel);
  }
  async function walk(pixel, radius = 0.22, input = 'auto') {
    const { x, y } = await page.evaluate(([x, y]) => window.__level0Scene.unproject({ x, y }), pixel);
    const point = await canvasPoint(pixel);
    const target = { x, y, radius };
    const arrived = ({ x, y, radius }) => {
      const p = window.__level0Scene.model.position;
      return Math.hypot(x - p.x, y - p.y) <= radius;
    };
    if (point && input !== 'keys') {
      await page.mouse.click(point.x, point.y);
      if (input === 'auto') await page.waitForTimeout(70);
    }
    if (input === 'mouse') {
      assert.ok(point, 'Expected clickable ground at plate point ' + pixel);
      await page.waitForFunction(({ x, y }) => {
        const { destination, streetPointer } = window.__level0Scene;
        return streetPointer.destinationActive && destination && Math.hypot(destination.x - x, destination.y - y) < .08;
      }, target, { timeout: 2000, polling: 'raf' });
      await page.waitForFunction(arrived, target, { timeout: 5000, polling: 'raf' });
      return;
    }
    const end = Date.now() + 45000;
    while (Date.now() < end) {
      if (await page.evaluate(arrived, target)) return;
      const state = await page.evaluate(() => {
        const scene = window.__level0Scene;
        return { position: scene.model.position, walking: Boolean(scene.destination),
          paused: scene.runtime.isMovementPaused() };
      });
      if (state.walking || state.paused) {
        await page.waitForTimeout(100);
        continue;
      }
      // Some ground points are underneath a label or HUD control. Steer with
      // the isometric arrow keys when a canvas click did not start a walk.
      const dx = x - state.position.x, dy = y - state.position.y;
      const angle = Math.round(Math.atan2(dx - dy, dx + dy) / (Math.PI / 4));
      const keys = arrowDirections[(angle + 8) % 8];
      for (const key of keys) await page.keyboard.down(key);
      const pulse = Math.min(220, Math.max(45, Math.hypot(dx, dy) * 170));
      try {
        await page.waitForFunction(arrived, target, { timeout: pulse, polling: 'raf' }).catch(e => {
          if (e.name !== 'TimeoutError') throw e;
        });
      } finally {
        for (const key of keys) await page.keyboard.up(key);
      }
    }
    throw new Error('Unreached plate point ' + pixel);
  }
  // Watch the rendered facing change. The same northeast walk cycle is visible
  // to the player in the street. Allow a full second to react to the turn.
  async function waitForPatrolTurn() {
    for (const towardBay of [false, true]) {
      await page.waitForFunction(expected => {
        const frame = Number(window.__level0Scene.patrol.frame.name);
        return ((frame - 8) % 4 === 3) === expected;
      }, towardBay, { polling: 'raf' });
    }
    await page.waitForTimeout(1000);
  }
  async function checkScreenCopy(where) {
    const text = await page.locator('body').innerText();
    assert.equal(await page.locator('body [title]').count(), 0, 'Native title on ' + where);
    assert.doesNotMatch(text, /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u, 'Japanese text on ' + where);
    assert.doesNotMatch(text, /\bERAS\b/u, 'Former game title on ' + where);
    assert.doesNotMatch(text, /\bGeorge\b|Джордж/iu, 'Old phone name on ' + where);
  }
  async function interact(point, radius = .35) {
    await walk(point, radius);
    await page.keyboard.press('e');
  }
  const terraceAction = 'grounding.cafe-terrace-pause';
  const terraceLines = values.uk ? {
    applied: '[БІО] Столик на терасі, п’ять хвилин. Пульс: знизився. Руки: не тремтять. Кави замовлено: жодної.',
    used: '[БІО] Паузу на терасі сьогодні вже зараховано. Повтор: пульс не реагує.',
    closed: '[БІО] Ролети кав’ярні: 22:00. Тераса: зачинена. Пульс: сьогодні сам по собі.',
  } : {
    applied: '[BIO] Terrace table, five minutes. Pulse: down. Hands: steady. Coffee ordered: none.',
    used: '[BIO] Terrace pause: already counted tonight. Repeat: pulse does not respond.',
    closed: '[BIO] Café shutters: 22:00. Terrace: closed. Pulse: on its own tonight.',
  };
  const cafeLights = () => {
    const s = window.__level0Scene;
    const steam = s.scenery.street.getChildren().filter(o => o.texture?.key === 'august:glow:' + 0xffe6c6);
    return { level: s.atmosphere.getCafeLevel(), shutters: s.shutters.alpha, steam: steam.filter(o => o.visible && o.alpha > 0).length,
      guest: s.population.departures.cafeGuest.status, seated: s.crowd.at(-1).visible && s.crowd.at(-1).texture.key === 'untagged:cafeGuest',
      walkers: s.streetLife.activeWalkerCount };
  };
  const enterPrompt = values.uk ? 'E · Увійти у сховок' : 'E · Enter safehouse';
  async function checkDoorSign() {
    const sign = await page.evaluate(() => {
      const scene = window.__level0Scene;
      const label = scene.knownLabels.get('safehouse');
      const foot = scene.hoverTargets.get(label).foot;
      return { label: label.content, visible: label.visible && label.input.enabled,
        x: label.x, y: label.y, box: label.occupiedBox(), foot: [foot.x, foot.y] };
    });
    assert.equal(sign.label, values.uk ? 'Сховок' : 'Safehouse');
    assert.ok(sign.visible && sign.x === 372 && Math.abs(sign.box.bottom - 334) < .01, JSON.stringify(sign));
    assert.deepEqual(sign.foot.map(Math.round), points.safehouse);
    const corners = [sign.box.left, sign.box.right].flatMap(x => [sign.box.top, sign.box.bottom].map(y => [x, y]));
    assert.ok((await Promise.all(corners.map(canvasPoint))).every(Boolean), 'Door sign is covered by the HUD');
    return [sign.x, sign.y];
  }
  async function checkDoorLights() {
    const visible = await page.evaluate(() => {
      const objects = window.__level0Scene.scenery.street.getChildren();
      return [0xffc278, 0xffb86b, 0x78e8ea].every(color => objects.some(o =>
        o.texture?.key === 'august:glow:' + color && o.visible && o.alpha > 0));
    });
    assert.ok(visible, 'Door lamp, reflection and intercom must all be lit');
  }
  async function checkStreetEntrance() {
    at('enter the safehouse from spawn and inspect the adjacent vending machine');
    const clearance = await page.evaluate(async () => {
      const scene = window.__level0Scene;
      const anchor = id => scene.unproject(scene.hoverTargets.get(scene.fixtures.find(f => f.id === id).object).foot);
      const door = anchor('safehouse'), coffee = anchor('coffee');
      const { WALKER_ROUTES, DEPARTURE_ROUTES } = await import('/src/game/level0/city/streetLife.ts');
      const routes = [...WALKER_ROUTES, ...Object.values(DEPARTURE_ROUTES)];
      const nearest = Math.min(...routes.flatMap(route => route.segments.map(s => {
        const x = door.x - s.start.x, y = door.y - s.start.y;
        const along = Math.max(0, Math.min(s.until - s.offset, x * s.dx + y * s.dy));
        return Math.hypot(x - along * s.dx, y - along * s.dy);
      })));
      return { nearest, coffee: scene.project(coffee), spacing: Math.hypot(coffee.x - door.x, coffee.y - door.y),
        spawnDistance: Math.hypot(scene.model.position.x - door.x, scene.model.position.y - door.y) };
    });
    assert.deepEqual([clearance.coffee.x, clearance.coffee.y].map(Math.round), points.coffee);
    assert.ok(clearance.spawnDistance > 6 && clearance.spacing > 2, JSON.stringify(clearance));
    assert.ok(clearance.nearest > 2 * .22, 'Pedestrian route crosses the doorstep: ' + JSON.stringify(clearance));
    console.log('C1 doorstep clearance (world units)', clearance);
    async function clickAt(pixel) {
      const p = await canvasPoint(pixel);
      assert.ok(p, 'Expected exposed canvas at ' + pixel);
      await page.mouse.click(p.x, p.y);
    }
    const roomImage = page.getByTestId('safehouse-room');
    async function enter(pixel) {
      await clickAt(pixel);
      await roomImage.waitFor({ timeout: 6000 });
      assert.ok(await page.evaluate(() => {
        const s = window.__level0Scene, door = s.unproject({ x: 358, y: 464 });
        return s.model.operation.node === 'safehouse' && Math.hypot(s.model.position.x - door.x, s.model.position.y - door.y) < .23;
      }), 'Door click must carry the hero to the physical threshold');
      await click('safehouse-leave');
      await page.waitForFunction(text => {
        const s = window.__level0Scene;
        return s.prompt.visible && s.prompt.content === text && !s.knownLabels.get('safehouse').visible;
      }, enterPrompt, { timeout: 3000 });
    }
    await checkDoorLights();
    await enter([373, 398]);
    await clickAt([426, 432]);
    await page.getByTestId('level0-dialogue-answer-ground').waitFor({ timeout: 4000 });
    assert.equal(await page.evaluate(() => window.__level0Scene.model.operation.node), 'coffee');
    await answer('leave');
    await walk(points.coffee, .2, 'keys');
    assert.equal(await page.evaluate(() => window.__level0Scene.prompt.content), values.uk ? 'E · Кава з автомата' : 'E · Vending coffee');
    await enter(await checkDoorSign());
    await walk(points.spawn, .22);
  }
  async function checkOpenCafe() {
    const live = await page.evaluate(cafeLights);
    assert.ok(live.steam > 0 && live.level === 1 && live.shutters === 0 && live.seated &&
      live.guest === 'present' && live.walkers === 3, 'Open café: ' + JSON.stringify(live));
  }
  async function terraceToast(kind) {
    const line = page.locator('[data-testid="level0-hud-george"][data-visible="true"]')
      .getByTestId('level0-george-line').filter({ hasText: terraceLines[kind] });
    await line.waitFor({ timeout: 3500 });
    assert.equal(await line.textContent(), terraceLines[kind]);
    const result = await page.evaluate(() => {
      const { operation, feedback } = window.__level0Scene.model;
      return [feedback, operation.node];
    });
    assert.deepEqual(result, ['terrace.' + kind, null]);
  }
  async function clickTable() {
    const face = await canvasPoint(points.tableFace);
    assert.ok(face, 'Terrace tabletop must be on the visible canvas');
    await page.mouse.click(face.x, face.y);
  }
  async function checkTerraceCover() {
    await pressSlot('Shift', 'sneak', true);
    await waitTactical(() => {
      const s = window.__level0Scene;
      return s.model.tactical.inCover && s.coverBadge.visible;
    });
    assert.equal(await page.evaluate(() => window.__level0Scene.coverBadge.content), values.uk ? 'В УКРИТТІ' : 'IN COVER');
  }
  async function checkCrowd(modalCount) {
    const before = await modalCount();
    const walkers = await page.evaluate(() => {
      const s = window.__level0Scene;
      return { tagged: s.crowdTags.some(t => t.visible), interactive: s.crowd.some(o => o.input?.enabled),
        feet: s.crowd.slice(0, -1).map(o => [o.x, o.y - o.displayHeight * .42]) };
    });
    assert.ok(!walkers.tagged && !walkers.interactive);
    let hit;
    for (const foot of walkers.feet) {
      hit = await canvasPoint(foot);
      if (hit) break;
    }
    assert.ok(hit, 'A passerby must be on screen');
    await page.mouse.click(hit.x, hit.y);
    // A ground click through the sprite starts direct movement. Cancel the walk
    // before it carries us around the café to the opposite side of the table.
    await page.keyboard.down('ArrowDown');
    await page.waitForTimeout(90);
    await page.keyboard.up('ArrowDown');
    assert.equal(await modalCount(), before, 'Clicking a passerby opened dialogue');
    await walk(points.terrace, .12, 'keys');
    await page.keyboard.press('o');
    await checkZoom('C1 observation', 1.06);
    await page.waitForFunction(lines => {
      const s = window.__level0Scene;
      const tags = s.crowdTags.filter(t => t.visible && t.alpha > 0 && t.alpha <= .601);
      const readable = lines.every(line => tags.some(t => t.content === line));
      const labels = s.children.list.filter(o => o.visible && typeof o.occupiedBox === 'function');
      return readable && tags.every(t => labels.every(other => {
        if (other === t) return true;
        const a = t.occupiedBox(), b = other.occupiedBox();
        return a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom;
      }));
    }, values.uk ? ['Перехожий · верифіковано', 'Відвідувач · верифіковано'] : ['Passerby · verified', 'Patron · verified'],
    { timeout: 5000 });
    await checkDoorSign();
    await captureC1('observation-registry');
    await page.keyboard.press('o');
    await checkZoom('C1 street', 1.30);
    assert.equal(await page.evaluate(() => window.__level0Scene.crowdTags.some(t => t.visible)), false);
  }
  const cameraPose = () => {
    const c = window.__level0Scene.cameras.main;
    return [c.scrollX, c.scrollY, c.zoom];
  };
  let cafeCamera;
  async function verifyTerrace(modalCount) {
    at('inspect the open café and take the terrace pause');
    await walk(points.terrace, .12, 'keys');
    await checkOpenCafe();
    await checkCrowd(modalCount);
    await page.waitForFunction(text => {
      const p = window.__level0Scene.prompt;
      return p.visible && p.content === text;
    }, values.uk ? 'E · Перечекати на терасі (+5 хв)' : 'E · Pause at terrace (+5 min)', { timeout: 3500 });
    await page.waitForTimeout(900);
    cafeCamera = await page.evaluate(cameraPose);
    await captureC1('cafe-open');
    await checkTerraceCover();
    const beforeModals = await modalCount();
    const sample = () => {
      const r = window.__level0Scene.runtime.getRun();
      return { minute: r.worldClock.currentMinute, paranoia: r.paranoia, used: r.recovery.usedGroundingActionIds,
        clear: r.surveillance.level === 'clear' && !r.surveillance.directlyObserved };
    };
    const before = await page.evaluate(sample);
    assert.ok(before.clear && !before.used.includes(terraceAction), JSON.stringify(before));
    if (values['c1-boundaries']) assert.ok(before.paranoia >= 5, 'Unaided camera loop should have raised Paranoia');
    await page.keyboard.press('e');
    await terraceToast('applied');
    const after = await page.evaluate(sample);
    assert.ok(Math.abs(after.minute - before.minute - 5) < .15, JSON.stringify({ before, after }));
    assert.equal(after.paranoia, Math.max(0, before.paranoia - 5));
    assert.deepEqual(after.used, [...before.used, terraceAction]);
    console.log('C1 terrace clock / paranoia:', before.minute, after.minute, before.paranoia, after.paranoia);
    await captureC1('terrace-pause');
    await hold(1350);
    await clickTable();
    await terraceToast('used');
    const repeat = await page.evaluate(sample);
    assert.deepEqual(repeat.used, after.used);
    assert.equal(repeat.paranoia, after.paranoia);
    assert.ok(repeat.minute - after.minute < 1, 'The same pause charged five minutes twice');
    assert.equal(await modalCount(), beforeModals);
    await pressSlot('Shift', 'sneak', false);
  }
  async function jumpClock(time) {
    await page.evaluate(time => window.__level0Dev.jumpTo(time), time);
    await page.getByTestId('level0-clock').filter({ hasText: time }).waitFor({ timeout: 2000 });
  }
  // Sample the renderer and the simulation together. A status transition alone
  // would also pass if the actor vanished at the start of its walk.
  async function watchDepartures(ids) {
    return page.evaluateHandle(ids => {
      const s = window.__level0Scene;
      const sprites = { brant: s.civilian, naila: s.transit[1], commuter: s.transit[0], cafeGuest: s.crowd.at(-1) };
      const traces = Object.fromEntries(ids.map(id => [id, { samples: 0, progress: 0, pixels: 0, reversed: false, hidden: false }]));
      const sample = () => {
        for (const id of ids) {
          const a = s.population.departures[id], o = sprites[id], t = traces[id];
          if (a.status !== 'departing') continue;
          t.reversed ||= a.progress < t.progress;
          t.hidden ||= !o.visible;
          if (t.x !== undefined) t.pixels += Math.hypot(o.x - t.x, o.y - t.y);
          if (a.progress > t.progress) t.samples++;
          Object.assign(t, { progress: a.progress, x: o.x, y: o.y });
        }
      };
      s.game.events.on('postrender', sample);
      return { traces, stop() { s.game.events.off('postrender', sample); } };
    }, ids);
  }
  async function finishDepartures(ids, watch) {
    await page.waitForFunction(ids => ids.every(id => window.__level0Scene.population.departures[id].status === 'departed'),
      ids, { timeout: 45000 });
    const traces = await watch.evaluate(w => { w.stop(); return w.traces; });
    for (const id of ids) {
      const t = traces[id];
      assert.ok(t.samples >= 3 && t.pixels > 25 && !t.reversed && !t.hidden, id + ' walk: ' + JSON.stringify(t));
      console.log('C1 departure', id, t.samples, 'moving frames;', t.pixels.toFixed(1), 'rendered px');
    }
    await watch.dispose();
  }
  async function verifyContinue() {
    // Esc writes the real v3 autosave. A fresh document gets only the browser's
    // persisted state, so Continue has to take its cold-start hydration path.
    await page.keyboard.press('Escape');
    await page.getByTestId('level0-continue').waitFor();
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('the-getaway-level0-august-autosave-v3')));
    assert.equal(stored.schemaVersion, 3);
    assert.ok(stored.payload.recovery.usedGroundingActionIds.includes(terraceAction));
    const fresh = await browser.newPage({ storageState: await context.storageState(), viewport: { width, height }, deviceScaleFactor });
    fresh.on('pageerror', e => errors.push({ type: 'pageerror', message: e.message }));
    fresh.on('console', m => { if (m.type() === 'error') errors.push({ type: 'console', message: m.text() }); });
    try {
      await fresh.goto(page.url());
      await fresh.getByTestId('level0-continue').waitFor();
      assert.equal(await fresh.getByTestId('retired-save-notice').count(), 0);
      await fresh.getByTestId('level0-continue').click();
      await fresh.waitForFunction(() => window.__level0Scene?.runtime.getRun()?.hidzuEpisode && !window.__level0Scene.menuPreview);
      const r = await fresh.evaluate(() => window.__level0Scene.runtime.getRun());
      assert.equal(r.sessionId, stored.payload.sessionId);
      assert.deepEqual(r.recovery.usedGroundingActionIds, stored.payload.recovery.usedGroundingActionIds);
      assert.equal(r.failureCause, null);
      console.log('C1 v3 cold Continue restored terrace use');
    } finally {
      await fresh.close();
    }
  }
  async function deferredDeparture(id, point, boundary, ids) {
    await walk(point, .35, 'keys');
    await page.keyboard.press('e');
    await page.getByTestId('level0-dialogue').waitFor();
    const status = () => page.evaluate(id => {
      const s = window.__level0Scene;
      return [s.model.operation.node, s.population.departures[id].status, s.population.departures[id].progress];
    }, id);
    assert.deepEqual(await status(), [id, 'present', 0]);
    const watch = await watchDepartures(ids);
    await jumpClock(boundary);
    await page.waitForTimeout(300);
    assert.deepEqual(await status(), [id, 'present', 0], 'Contact left while speaking');
    await answer('leave');
    if (id === 'brant') {
      await page.waitForFunction(() => window.__level0Scene.population.departures.brant.progress >= 3);
      await captureC1('departure-ban');
    }
    await finishDepartures(ids, watch);
  }
  async function verifyBoundaries() {
    at('verify wind-down, the guest and the closed terrace from the same camera');
    await jumpClock('21:45');
    await waitTactical(() => window.__level0Scene.population.windingDown);
    // Let the walkers run to their own exits before crossing curfew, which
    // otherwise hides everyone regardless of their remaining route distance.
    await page.waitForFunction(() => {
      const s = window.__level0Scene;
      return s.population.walkers.every((w, i) => !w.active && w.edgeAlpha === 0 && !s.crowd[i].visible);
    }, null, { timeout: 60000 });
    assert.ok(await page.evaluate(() => window.__level0Scene.runtime.getRun().worldClock.currentMinute < 1320));
    console.log('C1 walkers reached the exits by', await page.getByTestId('level0-clock').textContent());
    const guest = await watchDepartures(['cafeGuest']);
    if (await page.evaluate(() => window.__level0Scene.runtime.getRun().worldClock.currentMinute < 1310)) await jumpClock('21:50');
    await finishDepartures(['cafeGuest'], guest);
    await jumpClock('22:05');
    await waitTactical(() => window.__level0Scene.shutters.alpha === 1);
    assert.deepEqual(await page.evaluate(cafeLights), { level: 0, shutters: 1, steam: 0, guest: 'departed', seated: false, walkers: 0 });
    assert.ok(await page.evaluate(() => window.__level0Scene.runtime.getRun().rpg.paranoiaEvents.some(e => e.eventId === 'curfew.onset')));
    await checkTerraceCover();
    await clickTable();
    await terraceToast('closed');
    const camera = await page.evaluate(cameraPose);
    assert.ok(camera.every((v, i) => Math.abs(v - cafeCamera[i]) < .02), 'Café framing changed: ' + JSON.stringify([cafeCamera, camera]));
    await checkDoorLights();
    await captureC1('cafe-curfew');
    await verifyContinue();
    at('restart and hold each contact in dialogue across their departure time');
    await click('level0-restart-attempt-menu');
    await waitTactical(() => !window.__level0Scene.menuPreview && !window.__level0Scene.runtime.isMovementPaused());
    await deferredDeparture('brant', points.ban, '21:30', ['brant']);
    await walk(points.lira);
    await deferredDeparture('naila', points.naila, '22:00', ['naila', 'commuter']);
  }
  const tactical = page.getByTestId('level0-hud-tactical');
  const slot = name => tactical.getByTestId('level0-tactical-' + name);
  const waitTactical = predicate => page.waitForFunction(predicate, null, { timeout: 5000, polling: 'raf' });
  async function checkCrouchFrame() {
    const pose = await page.evaluate(() => {
      const { hero, model, knownLabels } = window.__level0Scene;
      return { frame: Number(hero.frame.name), scale: hero.scaleY / hero.getData('baseScale'),
        inCover: model.tactical.inCover, stance: model.tactical.stance,
        coverLabels: [...knownLabels].filter(([id, label]) => id.startsWith('hide.') && label.visible).map(([id]) => id) };
    });
    assert.ok(pose.inCover && pose.stance === 'sneak' && pose.frame >= 12 && pose.frame <= 15 &&
      Math.abs(pose.scale - 1) < .04, 'Crouch in cover: ' + JSON.stringify(pose));
    assert.deepEqual(pose.coverLabels, [], 'Cover prompts while already in cover');
  }
  async function pressSlot(key, name, pressed) {
    await page.keyboard.press(key);
    await slot(name).and(page.locator('[aria-pressed="' + pressed + '"]')).waitFor({ timeout: 3000 });
  }
  async function checkStreetControls() {
    at('toggle sneak and umbrella');
    await pressSlot('Shift', 'sneak', true);
    await waitTactical(() => window.__level0Scene.model.tactical.stance === 'sneak');
    await pressSlot('Shift', 'sneak', false);
    await waitTactical(() => window.__level0Scene.model.tactical.stance === 'walk');
    await pressSlot('1', 'umbrella', true);
    await waitTactical(() => window.__level0Scene.umbrella.visible);
    if (c2Dir && retinaUK) {
      await waitTactical(() => {
        const s = window.__level0Scene;
        return !s.audioFrame.underShelter && s.ambience.loops.get('rain-umbrella')?.level > 0;
      });
      await captureC2('umbrella-rain');
    }

    await pressSlot('1', 'umbrella', false);
    await waitTactical(() => !window.__level0Scene.umbrella.visible);
  }
  async function checkSneakWalk() {
    if (captureSet) await page.getByTestId('level0-stage-moment').waitFor({ state: 'detached' });
    await pressSlot('Shift', 'sneak', true);
    const watch = await page.evaluateHandle(() => {
      const scene = window.__level0Scene;
      const frames = new Set();
      let previous = -1, changes = 0, lastX = scene.hero.x, lastY = scene.hero.y;
      const sample = () => {
        const frame = Number(scene.hero.frame.name);
        if (previous !== frame) changes++;
        previous = frame;
        if (scene.model.tactical.stance === 'sneak' && (lastX !== scene.hero.x || lastY !== scene.hero.y)) {
          frames.add(frame);
        }
        lastX = scene.hero.x;
        lastY = scene.hero.y;
      };
      scene.game.events.on('postrender', sample);
      return { frames, get frame() { return previous; }, get changes() { return changes; },
        stop() { scene.game.events.off('postrender', sample); } };
    });
    // Take the still only if the rendered atlas frame stayed the same throughout
    // capture. No clocks, poses or camera state are changed for the photograph.
    async function photographStride() {
      if (!captureSet || finalProof) return;
      const deadline = Date.now() + 5500;
      while (Date.now() < deadline) {
        const stride = await page.waitForFunction(w => w.frame >= 20 && w.frame <= 27 &&
          { changes: w.changes, frame: w.frame }, watch, { timeout: 2500 });
        const before = await stride.jsonValue();
        const jpeg = await page.screenshot({ type: 'jpeg', quality: 93 });
        if (await watch.evaluate(w => w.changes) === before.changes) {
          await mkdir(proofDir, { recursive: true });
          await writeFile(join(proofDir, 'b2-street-sneak-' + sizeTag + '.jpg'), jpeg);
          console.log(route, 'photographed street stride', before.frame);
          return;
        }
      }
      throw new Error('No stable crouch stride captured on the approach to the checkpoint');
    }
    try {
      await Promise.all([walk(points.checkpoint), photographStride()]);
      const frames = await watch.evaluate(w => [...w.frames].sort((a, b) => a - b));
      assert.ok(frames.some(id => id >= 20 && id <= 23) && frames.some(id => id >= 24 && id <= 27),
        'Moving sneak frames: ' + JSON.stringify(frames));
      const idle = await page.waitForFunction(() => {
        const { hero, destination } = window.__level0Scene;
        const frame = Number(hero.frame.name);
        return !destination && frame >= 12 && frame <= 15 && frame;
      }, null, { timeout: 2000 });
      console.log(route, 'street sneak moving / idle frames', frames, await idle.jsonValue());
    } finally {
      await watch.evaluate(w => w.stop());
      await pressSlot('Shift', 'sneak', false);
    }
  }
  async function checkCameraShield() {
    at('compare the checkpoint camera and the guard under the umbrella');
    await waitTactical(() => !window.__level0Scene.runtime.isObservationActive() &&
      window.__level0Scene.registryTags.get('hero').visible);
    await pressSlot('1', 'umbrella', true);
    await waitTactical(() => {
      const scene = window.__level0Scene;
      // Here the officer also sees the pavement. With the fixed cameras
      // shielded and Needle idle, human sight still registers.
      return scene.umbrella.visible && !scene.registryTags.get('hero').visible &&
        scene.model.suspicion === 0 && scene.model.progress.directlyObserved;
    });
    await checkObservation();
    await waitTactical(() => window.__level0Scene.umbrella.visible && !window.__level0Scene.registryTags.get('hero').visible);
    await pressSlot('1', 'umbrella', false);
    await waitTactical(() => window.__level0Scene.registryTags.get('hero').visible);
  }
  async function checkBoothCover() {
    at('slide along the sloping booth wall, then crouch in cover');
    await walk(points.boothEdge, .18);
    const origin = await page.evaluate(() => window.__level0Scene.project(window.__level0Scene.model.position));
    // ArrowUp gives a vertical path on open pavement. The booth's sloping
    // south edge carries the feet left when the same input hits the wall.
    await page.keyboard.down('ArrowUp');
    try {
      await page.waitForFunction(({ x, y }) => {
        const scene = window.__level0Scene;
        const foot = scene.project(scene.model.position);
        return foot.x < x - 12 && foot.y < y - 6;
      }, origin, { timeout: 3000 });
    } finally {
      await page.keyboard.up('ArrowUp');
    }
    await walk(points.cover);
    await pressSlot('Shift', 'sneak', true);
    await slot('sneak').and(page.locator('[data-in-cover="true"]')).waitFor({ timeout: 3000 });
    await waitTactical(() => window.__level0Scene.model.tactical.inCover && window.__level0Scene.coverBadge.visible);
    await checkCrouchFrame();
    assert.ok(await page.evaluate(() => {
      const scene = window.__level0Scene;
      return scene.model.zone === 'street' && !scene.runtime.isObservationActive() &&
        scene.civicDisplays.every(display => !display.visible);
    }), 'Civic displays must be hidden in street cover outside Observation');
    if (c1Dir) {
      await page.getByTestId('level0-stage-moment').waitFor({ state: 'detached' });
      await captureC1('street-living');
    }
    if (captureSet) {
      await page.getByTestId('level0-stage-moment').waitFor({ state: 'detached' });
      await checkPhoneSlip();
      await capture('street-gate');
    }
    await pressSlot('Shift', 'sneak', false);
    await waitTactical(() => !window.__level0Scene.coverBadge.visible);
  }
  async function checkHud(stage = false) {
    const goal = page.getByTestId('level0-goal');
    const hint = goal.getByTestId('level0-step-hint');
    assert.ok(await hint.isVisible() && (await hint.innerText()).trim());
    const fits = el => ({ text: el.textContent, width: el.clientWidth, content: el.scrollWidth });
    const hintWidth = await hint.evaluate(fits);
    assert.ok(hintWidth.content <= hintWidth.width + 1, 'Clipped active hint: ' + JSON.stringify(hintWidth));
    if (values.uk && !stage) {
      // The goal shrink-wraps its contents. Lay out a hidden copy in the same HUD
      // so this longer step gets the actual flex/grid space available to it.
      const dimensions = await goal.evaluate(el => {
        const probe = el.cloneNode(true);
        probe.style.visibility = 'hidden';
        const hint = probe.querySelector('.level0-hud-goal__hint');
        hint.textContent = 'Пересидь в укритті (Shift). Ліра чекає, поки охорона піде.';
        el.after(probe);
        try {
          const bounds = probe.getBoundingClientRect();
          return { width: hint.clientWidth, content: hint.scrollWidth,
            left: bounds.left - document.querySelector('.level0-timebar').getBoundingClientRect().right,
            right: document.querySelector('.level0-runtime__topright').getBoundingClientRect().left - bounds.right };
        } finally {
          probe.remove();
        }
      });
      assert.ok(dimensions.width > 0 && dimensions.content <= dimensions.width + 1 &&
        dimensions.left >= 0 && dimensions.right >= 0,
        'Clipped UK loseAttention hint: ' + JSON.stringify(dimensions));
      console.log(route, 'UK loseAttention hint (CSS px)', dimensions);
    }
    const { gap, heights, bottoms } = await goal.evaluate((el, withStage) => {
      const box = selector => document.querySelector(selector).getBoundingClientRect();
      const bounds = el.getBoundingClientRect();
      const hero = box('.level0-hud-hero'), actions = box('.level0-hud-actions');
      const tactical = box('[data-testid="level0-hud-tactical"]');
      const gap = {
        left: bounds.left - box('.level0-timebar').right,
        right: box('.level0-runtime__topright').left - bounds.right,
        actions: actions.left - hero.right,
        tactical: tactical.left - actions.right,
        ...(withStage && { banner: box('.level0-stage-moment').top - bounds.bottom }),
      };
      const strips = [hero, actions, tactical];
      return { gap, heights: strips.map(rect => rect.height), bottoms: strips.map(rect => rect.bottom) };
    }, stage);
    assert.ok(heights.every(px => Math.abs(px - 42) <= 1) &&
      Math.max(...bottoms) - Math.min(...bottoms) <= 1, JSON.stringify({ heights, bottoms }));
    console.log(route, 'HUD heights / bottoms (CSS px)', heights, bottoms);
    assert.ok(Object.values(gap).every(value => value >= 0) && gap.actions >= 8 && gap.tactical >= 8, JSON.stringify(gap));
    if (values.uk && width === 1180 && height === 760) {
      assert.ok(gap.left >= 24, 'Clock to goal gap below 24 CSS px: ' + gap.left);
    }
    console.log(route, 'HUD gaps (CSS px)', gap);
  }

  async function checkCivicNotice(id, expectedCopy) {
    await page.keyboard.press('j');
    const feed = page.getByTestId('level0-civic-feed');
    const notice = feed.locator('[data-notice="' + id + '"]');
    await notice.waitFor({ timeout: 3000 });
    if (expectedCopy) assert.match(await notice.textContent(), expectedCopy);
    await page.keyboard.press('j');
    await feed.waitFor({ state: 'detached' });
  }

  async function directTerminal(action, withClue, modalCount) {
    const before = await modalCount();
    await page.keyboard.press('e');
    const active = await page.waitForFunction(expected => {
      const s = window.__level0Scene;
      const access = s.model.operation.terminalAccess;
      return access?.action === expected && s.actionProgressBar.visible &&
        !s.model.tactical.umbrellaOpen && { withClue: access.withClue, start: s.model.elapsed - access.seconds,
          frame: Number(s.hero.frame.name), staticLabel: ['camera', 'camera-terminal'].some(id => s.knownLabels.get(id)?.visible) };
    }, action, { timeout: 1800, polling: 'raf' });
    const first = await active.jsonValue();
    assert.equal(first.withClue, withClue);
    assert.ok(first.frame >= 16 && first.frame <= 19 && !first.staticLabel, 'Active terminal: ' + JSON.stringify(first));
    assert.equal(await page.getByTestId('level0-dialogue').count(), 0);
    const complete = await page.waitForFunction(expected => {
      const { operation, elapsed } = window.__level0Scene.model;
      const done = expected === 'wipe' ? operation.borrowedNameState === 'wiped_clean' : operation.cameraHistory !== 'unused';
      return done && !operation.terminalAccess && { elapsed, until: operation.cameraUntil, history: operation.cameraHistory };
    }, action, { timeout: 10000, polling: 'raf' });
    const end = await complete.jsonValue();
    const loopSeconds = action === 'wipe' ? 10 : 15;
    const cost = action === 'wipe' ? 4.5 : withClue ? 2 : 3.5;
    const holdSeconds = end.until - loopSeconds - first.start;
    assert.ok(Math.abs(holdSeconds - cost) < .1, 'Terminal action lasted ' + holdSeconds);
    assert.ok(end.until - end.elapsed > loopSeconds - 1 && end.until - end.elapsed <= loopSeconds + 1e-8);
    assert.equal(end.history, action === 'wipe' ? 'unused' : withClue ? 'clean' : 'traced');
    if (action === 'loop' && !withClue) await waitTactical(() => window.__level0Scene.runtime.getRun().rpg.paranoiaEvents
      .some(e => e.sourceId === 'camera.loop' && e.amount === 5));
    assert.equal(await modalCount(), before, 'Direct terminal action opened a dialogue');
    await page.waitForFunction(event => window.__level0Scene.systemicReactions.civicGlitchActive ||
      document.querySelector('[data-pa-event="' + event + '"]'), 'camera_' + action, { timeout: 2000 });
    await checkCivicNotice('optical.resync', action === 'wipe' ? /archive|архів/iu : /optical|оптичн/iu);
    console.log(route, action, 'hold / remaining (s)', holdSeconds.toFixed(2), (end.until - end.elapsed).toFixed(2));
  }

  async function changeZone(point, zone, spawn, canvas) {
    if (point) await walk(point, .48, 'keys');
    await page.keyboard.press('e');
    await page.waitForFunction(expected => {
      const s = window.__level0Scene;
      return !s.transitioningZone && s.model.zone === expected;
    }, zone, { timeout: 4500 });
    const actual = await page.evaluate(() => { const s = window.__level0Scene; return s.project(s.model.position); });
    assert.ok(Math.hypot(actual.x - spawn[0], actual.y - spawn[1]) < 2, 'Unexpected door arrival ' + JSON.stringify(actual));
    assert.ok(await page.locator('canvas').evaluate((el, original) => el === original, canvas), 'Zone transition replaced the canvas');
  }
  async function linkRecords(panel, cleanPublic, service) {
    const field = (side, pair) => panel.getByTestId('reconcile-field-' + side + '-' + pair);
    const feedback = panel.getByTestId('reconciliation-feedback');
    const progress = panel.getByTestId('reconciliation-progress');
    const expose = panel.getByTestId('safehouse-choice-validate');
    const checkProgress = async (label, enabled) => {
      assert.equal(await progress.textContent(), label);
      assert.equal(await expose.isEnabled(), enabled, 'Expose enabled at ' + label);
    };
    const pair = async id => {
      await field('receipt', id).click();
      await field('extract', id).click();
      await panel.getByTestId('reconcile-link-' + id).waitFor();
    };
    const receiptRows = ['temp', 'lot', 'bay', 'custody', ...(service ? ['coldiron'] : [])];
    const extractRows = ['custody', 'temp', ...(service ? ['coldiron'] : []), 'bay', 'lot'];
    for (const [side, expected] of [['receipt', receiptRows], ['extract', extractRows]]) {
      const prefix = 'reconcile-field-' + side + '-';
      const order = await panel.locator('[data-testid^="' + prefix + '"]').evaluateAll((buttons, prefix) =>
        buttons.sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)
          .map(button => button.dataset.testid.slice(prefix.length)), prefix);
      assert.deepEqual(order, expected);
    }
    await checkProgress('0/2', false);
    await hold(900);
    if (cleanPublic) {
      const selected = field('receipt', 'lot');
      await selected.click();
      assert.equal(await selected.getAttribute('data-selected'), 'true');
      await page.keyboard.press('Escape');
      assert.ok(await panel.isVisible(), 'Escape left the board while a field was selected');
      assert.notEqual(await selected.getAttribute('data-selected'), 'true');
    }
    const decoy = values.uk ? 'bay' : 'temp';
    await field('receipt', decoy).click();
    await field('extract', decoy).click();
    const agreement = panel.getByTestId('reconcile-agree-' + decoy);
    await agreement.waitFor();
    assert.equal(await agreement.locator('text').textContent(), '=');
    assert.equal(await feedback.getAttribute('data-feedback-kind'), 'consistent');
    if (captureSet) await capture('reconcile-consistent');
    await hold(900);
    await agreement.waitFor({ state: 'detached' });
    for (const side of ['receipt', 'extract']) {
      assert.ok(await field(side, decoy).isEnabled());
      assert.equal(await field(side, decoy).getAttribute('data-linked'), null);
    }
    assert.equal(await panel.locator('[data-testid^="reconcile-link-"]').count(), 0);
    await checkProgress('0/2', false);
    await field('receipt', 'lot').click();
    await field('extract', 'custody').click();
    assert.equal(await feedback.getAttribute('data-feedback-kind'), 'unrelated');
    assert.match(await feedback.textContent(), values.uk ? /Ці двоє не сперечаються/u : /Those two don[’']t argue/u);
    await checkProgress('0/2', false);
    await hold(950);
    if (service) {
      assert.equal(await page.evaluate(() => window.__level0Scene.model.operation.evidence), 'manifest_copied');
      assert.ok(await field('extract', 'coldiron').isVisible() && await field('receipt', 'coldiron').isVisible());
      await panel.getByTestId('reconciliation-manifest').waitFor();
      await field('receipt', 'coldiron').click();
      await field('extract', 'lot').click();
      assert.match(await feedback.innerText(), values.uk ? /У Cold Iron своя суперечка/u : /Cold Iron has its own quarrel/u);
      await checkProgress('0/2', false);
    }
    await pair('lot');
    await checkProgress('1/2', false);
    await hold(700);
    await pair('custody');
    await checkProgress('2/2', true);
    if (service) {
      await pair('coldiron');
      await checkProgress('2/2 + Cold Iron', true);
      assert.match(await feedback.innerText(), values.uk ? /Cold Iron теж іде в справу/u : /Cold Iron goes in the file/u);
    }
    // Measure both ends of each drawn path in viewport CSS pixels, in the
    // same coordinate space as the pins on the rotated receipt and extract.
    const metrics = await panel.evaluate(el => {
      const distances = [];
      const links = {};
      const badges = [];
      for (const link of el.querySelectorAll('[data-testid^="reconcile-link-"]')) {
        const id = link.dataset.testid.slice('reconcile-link-'.length);
        const path = link.querySelector('path');
        const ys = [];
        for (const side of ['receipt', 'extract']) {
          const button = el.querySelector('[data-testid="reconcile-field-' + side + '-' + id + '"]');
          const pin = button.querySelector('.level0-reconcile__pin').getBoundingClientRect();
          const point = path.getPointAtLength(side === 'receipt' ? 0 : path.getTotalLength()).matrixTransform(path.getScreenCTM());
          ys.push(point.y);
          distances.push(Math.hypot(point.x - pin.left - pin.width / 2, point.y - pin.top - pin.height / 2));
        }
        links[id] = { ys, cubic: /\bC\s/i.test(path.getAttribute('d')), mark: link.querySelector('text').textContent };
        const badge = link.querySelector('circle').getBoundingClientRect();
        badges.push({ x: badge.left + badge.width / 2, y: badge.top + badge.height / 2, radius: badge.width / 2 });
      }
      const spacings = badges.flatMap((a, i) => badges.slice(i + 1).map(b => ({
        distance: Math.hypot(a.x - b.x, a.y - b.y), radii: a.radius + b.radius,
      })));
      return { distances, links, spacings, overflow: el.scrollHeight - el.clientHeight };
    });
    assert.equal(metrics.distances.length, service ? 6 : 4);
    for (const [id, link] of Object.entries(metrics.links)) {
      assert.ok(link.cubic && Math.abs(link.ys[0] - link.ys[1]) > 1, 'Expected diagonal cubic for ' + id);
      assert.equal(link.mark, id === 'coldiron' ? '+' : '≠');
    }
    const { lot, custody } = metrics.links;
    assert.ok(lot.ys[0] < custody.ys[0] && lot.ys[1] > custody.ys[1], 'The two contradiction curves must cross');
    assert.ok(metrics.spacings.every(s => s.distance >= Math.max(18, s.radii)), 'Badge overlap: ' + JSON.stringify(metrics.spacings));
    console.log(route, 'minimum badge centre spacing (CSS px)', Math.min(...metrics.spacings.map(s => s.distance)).toFixed(3));
    assert.ok(metrics.distances.every(px => px < .0005) && metrics.overflow === 0, 'Linked board: ' + JSON.stringify(metrics));
    console.log(route, 'board max pin error / scroll (CSS px)', Math.max(...metrics.distances).toFixed(3), metrics.overflow);
    if (service && proofDir && desktopEN) await capture('reconcile-coldiron', { animations: 'disabled' });
    if (captureSet) await capture('reconcile-linked', { animations: 'disabled' });
    await hold(1150);
    await expose.click();
    const stamp = panel.getByTestId('reconciliation-stamp');
    await stamp.waitFor({ timeout: 1000 });
    assert.equal(await panel.getAttribute('data-locking'), 'true');
    assert.equal(await stamp.textContent(), values.uk ? 'Розбіжність зафіксовано' : 'Discrepancy logged');
  }
  try {
    await page.goto('http://localhost:5174/');
    const stampAudio = await page.evaluate(async () => {
      const response = await fetch('/audio/level0/paper-stamp.mp3');
      return { status: response.status, type: response.headers.get('content-type') };
    });
    assert.equal(stampAudio.status, 200);
    assert.match(stampAudio.type ?? '', /^audio\//, 'Expected the stamp audio asset');
    // Observe the whole run, including transient overlays between assertions.
    const uiWatch = await page.evaluateHandle(firstTagLine => {
      const issues = new Set();
      let dialogues = 0;
      let firstTagToast = false;
      const inspect = node => {
        if (node.nodeType === Node.TEXT_NODE) {
          if (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(node.textContent)) issues.add(node.textContent);
          if (/\bERAS\b/u.test(node.textContent)) issues.add('Former game title: ' + node.textContent);
          if (/\bGeorge\b|Джордж/iu.test(node.textContent)) issues.add('Old phone name: ' + node.textContent);
          return;
        }
        if (!(node instanceof Element) || node.matches('script, style')) return;
        if (node.matches('[data-testid="level0-tactical-distract"]')) issues.add('Removed tactical slot appeared');
        if (node.hasAttribute('title')) issues.add('Native tooltip: ' + node.title);
        if (node.matches('[data-testid="level0-dialogue"]')) dialogues++;
        node.childNodes.forEach(inspect);
      };
      inspect(document.body);
      const observer = new MutationObserver(changes => {
        for (const change of changes) {
          if (change.type === 'childList') change.addedNodes.forEach(inspect);
          else inspect(change.target);
        }
        // The camera can tag the hero mid-walk. Remember the rendered toast before other feedback replaces it.
        const scene = window.__level0Scene;
        if (!firstTagToast && scene?.model?.feedback === 'operation.first_tag' && scene.model.operation.untaggedCueShown) {
          const toast = document.querySelector('[data-testid="level0-hud-george"][data-visible="true"]');
          const line = toast?.querySelector('[data-testid="level0-george-line"][data-source="feedback"]');
          firstTagToast = line?.textContent === firstTagLine && scene.cue === undefined;
        }
      });
      observer.observe(document.body, { childList: true, subtree: true, characterData: true,
        attributes: true, attributeFilter: ['title', 'data-visible', 'data-source'] });
      return { issues, get dialogues() { return dialogues; }, get firstTagToast() { return firstTagToast; }, observer };
    }, values.uk ? 'Камера знаходить твоє обличчя. Поле імені відповідає: UNTAGGED.'
      : 'The camera finds your face. The name field comes back UNTAGGED.');
    const modalCount = () => uiWatch.evaluate(watch => watch.dialogues);
    if (values.uk) await click('level0-locale-toggle');
    assert.equal(await page.getByTestId('level0-continue').count(), 0);
    assert.equal(await page.title(), 'REDACTED');
    const menuTitle = page.locator('.level0-menu__title');
    assert.equal(await menuTitle.innerText(), 'REDACTED');
    const canvas = page.locator('canvas');
    await canvas.waitFor();
    await page.waitForFunction(() => window.__level0Scene?.sys.isActive());
    const loading = page.getByTestId('level0-scene-loading');
    await loading.waitFor({ state: 'detached' });
    const ready = page.locator('[data-scene-ready="true"]');
    assert.equal(await ready.count(), 0);
    assert.equal(await page.getByTestId('level0-hud').count(), 0);
    assert.equal(await page.getByTestId('level0-sound-toggle').count(), 1);
    assert.ok(await canvas.evaluate(el => el.offsetWidth > 0 && el.offsetHeight > 0));
    const menuCanvas = await canvas.elementHandle();
    const cameraWatch = await page.evaluateHandle(checkIdle => {
      const scene = window.__level0Scene;
      const canvas = scene.game.canvas;
      const samples = { count: 0, maxOverrun: 0, detachedFrames: 0, endingFrames: 0, visibleDisplayFrames: 0,
        idleRows: { lira: 0, brant: 0, naila: 0 } };
      scene.game.events.on('postrender', () => {
        if (checkIdle && !scene.menuPreview && scene.model.zone === 'street' && !scene.population.windingDown) {
          for (const [id, actor] of [['lira', scene.lira], ['brant', scene.civilian], ['naila', scene.transit[1]]]) {
            if (!actor.visible || (id !== 'lira' && scene.population.departures[id].status !== 'present')) continue;
            const row = Math.floor((Number(actor.frame.name) - Number(actor.texture.firstFrame)) / 4);
            samples.idleRows[id] |= 1 << row;
          }
        }
        const cam = scene.cameras.main;
        // Phaser scroll uses the unzoomed viewport origin. Convert it to the
        // visible plate edges before comparing, especially on Retina canvases.
        const left = cam.scrollX + (cam.width - cam.displayWidth) / 2;
        const top = cam.scrollY + (cam.height - cam.displayHeight) / 2;
        samples.count++;
        if (scene.endingId) {
          samples.endingFrames++;
          if (scene.civicDisplays.some(display => display.visible)) samples.visibleDisplayFrames++;
        }
        if (!canvas.isConnected || canvas !== window.__level0Scene.game.canvas) samples.detachedFrames++;
        samples.maxOverrun = Math.max(samples.maxOverrun, -left, -top,
          left + cam.displayWidth - scene.manifest.width, top + cam.displayHeight - scene.manifest.height);
      });
      return samples;
    }, Boolean(values['c1-boundaries']));
    const checkBounds = async () => {
      const bounds = await cameraWatch.jsonValue();
      assert.ok(await canvas.evaluate((current, original) => current === original, menuCanvas),
        'The original canvas must still be mounted after play');
      assert.ok(bounds.count > 0 && bounds.maxOverrun < .0005, 'Plate-edge overrun: ' + JSON.stringify(bounds));
      assert.equal(bounds.visibleDisplayFrames, 0, 'Civic display appeared before leaving the ending');
      assert.equal(bounds.detachedFrames, 0, 'WebGL canvas detached or replaced');
      if (values['c1-boundaries']) assert.deepEqual(bounds.idleRows, { lira: 3, brant: 3, naila: 3 }, 'Idle gestures');
      console.log(route, 'camera rendered frames / max overrun (plate px)', bounds.count, bounds.maxOverrun.toFixed(3));
    };
    await checkZoom('menu', 1.22);
    if (videoDir) at('Ukrainian main menu ready');
    await hold(1800);
    await checkScreenCopy('the main menu');
    assert.deepEqual(await page.evaluate(() => [innerWidth, innerHeight, devicePixelRatio]), [width, height, deviceScaleFactor]);
    const newGame = page.getByTestId('level0-new-game');
    assert.match(await newGame.textContent(), values.uk ? /Нова гра/u : /New game/);
    await page.evaluate(() => document.fonts.ready);
    const titleFits = await menuTitle.evaluate(el => {
      const range = document.createRange();
      range.selectNodeContents(el);
      const lines = range.getClientRects();
      const body = el.closest('.level0-menu__body').getBoundingClientRect();
      return lines.length === 1 && getComputedStyle(el).whiteSpace === 'nowrap' &&
        lines[0].left >= body.left && lines[0].right <= body.right;
    });
    assert.ok(titleFits, 'REDACTED must fit on one visible line');
    assert.equal(await page.getByTestId('level0-pause-audio').count(), 0, 'Mixer on opening title');
    assert.equal(await page.locator('input[type="range"], [role="slider"]').count(), 0);
    if (mixerProof && retinaUK) await captureC2('title-clean');
    if (finalProof && captureSet && (desktopEN || retinaUK)) await capture('menu');
    if (c1Dir || values['c1-boundaries']) {
      await checkOpenCafe();
      await captureC1('menu');
    }
    const start = performance.now();
    // Watch the whole menu transition, including loaders removed before the ready check.
    const loadingFlash = await page.evaluateHandle(() => {
      const selector = '[data-testid="level0-scene-loading"]';
      const watch = { seen: false, observer: new MutationObserver(records => {
        for (const change of records) {
          for (const node of change.addedNodes) {
            if (node instanceof Element && (node.matches(selector) || node.querySelector(selector))) watch.seen = true;
          }
        }
      }) };
      watch.observer.observe(document.body, { childList: true, subtree: true });
      return watch;
    });
    await newGame.click();
    await ready.waitFor({ timeout: 120000 });
    assert.ok(await canvas.evaluate((active, menu) => active === menu, menuCanvas), 'New Game replaced the menu canvas');
    assert.equal(await loadingFlash.evaluate(watch => {
      watch.observer.disconnect();
      return watch.seen;
    }), false, 'Loading district flashed on New Game');
    const plateWidth = await page.evaluate(() => window.__level0Scene.textures.get('episode:world').getSourceImage().width);
    assert.equal(plateWidth, deviceScaleFactor >= 1.5 ? 3172 : 1586);
    assert.equal(await page.getByTestId('level0-clock').textContent(), '20:30');
    const dialogue = page.getByTestId('level0-dialogue');
    assert.ok(await page.evaluate(() => window.__level0Scene.orb === undefined && window.__level0Scene.cue === undefined),
      'The active scene still has the floating orb or central WorldCue');
    await checkImage(dialogue.locator('img[src*="phone.png"]'), 256);
    await checkScreenCopy('the opening dialogue');

    await answer('begin');
    await dialogue.waitFor({ state: 'detached' });
    const hero = page.getByTestId('level0-character-open');
    await checkImage(hero.locator('img'));
    await hero.getByTestId('level0-paranoia-slider-hud').waitFor();
    assert.equal(await page.locator('.level0-hud-map').count(), 0);
    await checkScreenCopy('the street');
    // A clear street shows no observation pill; the clock says why time runs.
    assert.equal(await page.getByTestId('level0-observation-status').count(), 0, 'The clear street must not show an observation pill');
    assert.match(await page.getByTestId('level0-countdown').textContent(), values.uk ? /Дедлайн 24:00 · 3 г 30 хв/u : /Deadline 24:00 · 3h 30m/);
    assert.equal(await page.getByTestId('level0-next-event').textContent(), values.uk ? 'Комендантська о 22:00' : 'Curfew at 22:00');
    // The labelled actions clear the hero card.
    const bar = await page.evaluate(() => {
      const box = selector => document.querySelector(selector).getBoundingClientRect();
      const buttons = [...document.querySelectorAll('.level0-hud-actions__button')];
      return {
        labels: buttons.map(button => button.querySelector('.level0-hud-actions__label').textContent + ' ' + button.querySelector('.level0-hud-actions__key').textContent),
        titled: buttons.filter(button => button.hasAttribute('title')).length,
        bar: box('.level0-hud-actions'), hero: box('.level0-hud-hero'),
      };
    });
    assert.deepEqual(bar.labels, values.uk
      ? ['Огляд O', 'Телефон G', 'Справа J', 'Меню Esc', 'Звук M']
      : ['Observe O', 'Phone G', 'Case J', 'Menu Esc', 'Sound M']);
    assert.equal(bar.titled, 0, 'Action buttons must not carry native title tooltips');
    assert.ok(bar.bar.left >= bar.hero.right + 8, 'The action bar collides with the hero card: ' + JSON.stringify(bar));
    await tactical.waitFor();
    assert.equal(await tactical.getByRole('button').count(), 2);
    for (const name of ['sneak', 'umbrella']) assert.ok(await slot(name).isVisible());
    assert.equal(await tactical.locator('[title]').count(), 0);
    assert.equal(await tactical.getAttribute('title'), null);
    const removedSlot = page.getByTestId('level0-tactical-distract');
    assert.equal(await removedSlot.count(), 0);
    const pavement = await canvasPoint([692, 575]);
    assert.ok(pavement, 'Expected visible pavement near the hero');
    await page.mouse.move(pavement.x, pavement.y);
    await waitTactical(() => window.__level0Scene.streetPointer.cursorMode === 'default');
    await page.keyboard.press('2');
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    assert.equal(await page.evaluate(() => window.__level0Scene.streetPointer.cursorMode), 'default');
    assert.equal(await removedSlot.count(), 0);
    assert.ok(await newGame.isHidden());
    assert.ok(await page.evaluate(() => {
      const scene = window.__level0Scene;
      return !scene.runtime.isMovementPaused() && scene.model.tactical.stance === 'walk' &&
        !scene.model.tactical.umbrellaOpen && scene.model.tactical.activeDistraction === null;
    }));
    const tacticalGap = (await tactical.boundingBox()).x - bar.bar.right;
    assert.ok(tacticalGap >= 8, 'Tactical bar clearance: ' + tacticalGap + 'px');
    console.log(route, 'tactical bar clearance (CSS px)', tacticalGap);
    // M mutes and unmutes, and the choice persists.
    const sound = page.getByTestId('level0-sound-toggle');
    await page.keyboard.press('m');
    assert.match(await sound.textContent(), values.uk ? /Вимк\./u : /Muted/);
    assert.equal(await page.evaluate(() => localStorage.getItem('untagged-audio-muted')), '1');
    await page.keyboard.press('m');
    assert.match(await sound.textContent(), values.uk ? /Звук/u : /Sound/);
    assert.equal(await page.evaluate(() => localStorage.getItem('untagged-audio-muted')), '0');
    await checkHud();
    await checkZoom('street', 1.30);
    await checkDoorSign();
    await captureC1('safehouse-entrance');
    if (values['hud-only']) {
      await checkBounds();
      assert.deepEqual(errors, []);
      console.log('HUD PASS', values.size, 'DPR', deviceScaleFactor, values.uk ? 'UK' : 'EN');
      return;
    }
    const cleanPublic = route === 'public';
    if (cleanPublic) {
      await checkPocketTerminal();
      await checkStreetEntrance();
    }
    if (cleanPublic && !videoDir) await checkStreetControls();
    at('accept the job from Lira');
    const liraBody = await page.evaluate(() => {
      const { lira } = window.__level0Scene;
      return [lira.x, lira.y - lira.displayHeight * .45];
    });
    const hover = await canvasPoint(liraBody);
    assert.ok(hover, 'Lira should be visible from spawn');
    await page.mouse.move(hover.x, hover.y);
    await page.waitForFunction(() => window.__level0Scene.streetPointer.cursorMode === 'talk', null, { timeout: 2000 });
    const cursor = await page.evaluate(() => {
      const { game, streetPointer } = window.__level0Scene;
      const style = getComputedStyle(game.canvas);
      return {
        actual: style.cursor, talk: style.getPropertyValue('--cursor-talk').trim(),
        ground: style.getPropertyValue('--cursor-default').trim(), interact: style.getPropertyValue('--cursor-interact').trim(),
        tether: 'tether' in streetPointer,
      };
    });
    assert.equal(cursor.actual, cursor.talk);
    assert.notEqual(cursor.actual, cursor.ground);
    assert.notEqual(cursor.actual, cursor.interact);
    assert.equal(cursor.tether, false);
    await walk(points.lira, .35, 'mouse');
    await page.keyboard.press('e');
    await dialogue.waitFor();
    await checkImage(dialogue.locator('img[src*="contact_lira.png"]'));
    await checkScreenCopy('Lira dialogue');

    await answer('accept');
    await answer('accept');
    const service = route === 'service';
    at(service ? 'consult Naila' : 'consult Ban');
    await interact(service ? points.naila : points.ban);
    await answer('consult');
    await answer('leave');
    await page.waitForFunction(() => window.__level0Scene?.model.operation.departed);
    // The 21:00 stage boundary arrives as a banner that never pauses the evening or takes input.
    const stageBanner = page.getByTestId('level0-stage-moment');
    await stageBanner.and(page.locator('.is-shown')).waitFor({ timeout: 6000 });
    assert.match(await stageBanner.innerText(), /21:00/);
    await checkHud(true);
    const owners = await page.evaluate(() => window.__level0Scene.runtime.getRun().worldClock.pauseOwners);
    assert.ok(!owners.includes('stage'), 'The stage banner must not pause the evening: ' + owners);
    assert.equal(await page.locator('.level0-stage-moment__dim').count(), 0);
    await checkScreenCopy('the stage banner');
    const baselineKey = 'the-getaway-level0-august-attempt-baseline-v3';
    const baseline = await page.evaluate(key => JSON.parse(localStorage.getItem(key))?.payload, baselineKey);
    const contact = service ? 'naila' : 'brant';
    assert.ok(baseline?.contacts[contact].consulted && baseline.hidzuEpisode.operation.departed);
    if (cleanPublic && !videoDir) {
      at('open and close the unified Case screen');
      await dialogue.waitFor({ state: 'detached' });
      const panel = page.getByTestId('level0-character-panel');
      await page.keyboard.press('j');
      await panel.waitFor();
      assert.equal(await panel.locator('[role="tab"]').count(), 0);
      const marker = panel.locator('[data-marker="hero"]');
      assert.equal(await marker.count(), 1);
      await marker.waitFor();
      assert.equal(await panel.getByTestId('level0-civic-feed').count(), 1);
      if (width === 1920 && height === 1080) {
        const fits = await panel.locator('.level0-character__sheet').evaluate(el => el.scrollHeight <= el.clientHeight + 1);
        assert.ok(fits, 'The Case sheet must fit without scrolling at 1920×1080');
      }
      await checkScreenCopy('the Case screen');

      await page.keyboard.press('c');
      await panel.waitFor({ state: 'detached' });
      await page.keyboard.press('c');
      await panel.waitFor();
      await page.keyboard.press('Escape');
      await panel.waitFor({ state: 'detached' });
    }
    if (c1Dir && !values['c1-boundaries']) await verifyTerrace(modalCount);
    if (service) await walk(points.lira);
    await walk(points.crossing);
    if (cleanPublic) await checkSneakWalk();
    else await walk(points.checkpoint);
    await page.waitForFunction(watch => watch.firstTagToast, uiWatch, { timeout: 3500 });
    if (cleanPublic && !videoDir) await checkCameraShield();
    if (videoDir) {
      await pressSlot('1', 'umbrella', true);
      await hold(800);
      await pressSlot('1', 'umbrella', false);
      await checkObservation();
    }
    assert.equal(await page.getByTestId('level0-identity').count(), 0);
    if (!service) {
      at('sign in as Ban at the public post');
      await interact(points.publicGate);
      const entry = page.getByTestId('level0-dialogue-answer-public_entry');
      assert.match(await entry.textContent(), values.uk ? /Записатися під іменем Бана/u : /Sign in as Ban/);
      await answer('public_entry');
      await answer('public_entry');
      const badge = page.locator('[data-identity="signed_in"]');
      await badge.waitFor();
      assert.equal(await badge.textContent(), values.uk ? 'У ЖУРНАЛІ: БАН' : 'LOGGED AS: BAN');
      // The badge sits in the top-right corner, directly under the observation pill when one shows.
      const corner = await page.evaluate(() => {
        const box = selector => document.querySelector(selector)?.getBoundingClientRect() ?? null;
        const gutter = parseFloat(getComputedStyle(document.querySelector('.level0-runtime__topright')).right);
        return { identity: box('[data-testid="level0-identity"]'), status: box('[data-testid="level0-observation-status"]'),
          gutter, width: innerWidth };
      });
      const { identity, status } = corner;
      assert.ok(identity && Math.abs(corner.width - corner.gutter - identity.right) < 1,
        'Identity must share the top-right edge: ' + JSON.stringify(corner));
      assert.ok(status ? identity.top >= status.bottom && Math.abs(identity.right - status.right) < 1
        : Math.abs(identity.top - corner.gutter) < 1,
        'Identity must sit at the corner or directly below the observation pill: ' + JSON.stringify(corner));
    }
    if (cleanPublic || service) {
      if (cleanPublic && (!videoDir || c1Dir)) {
        await walk(points.terminal);
        await checkBoothCover();
      }
      at('loop the logistics cameras directly');
      await walk(points.terminal, .15);
      if (cleanPublic) await pressSlot('1', 'umbrella', true);
      if (service) await waitForPatrolTurn();
      await directTerminal('loop', service, modalCount);
      if (values['c1-boundaries']) {
        await walk(points.checkpoint);
        await walk(points.crossing);
        await verifyTerrace(modalCount);
        await verifyBoundaries();
        await checkBounds();
        assert.deepEqual(errors, []);
        assert.deepEqual(await uiWatch.evaluate(watch => [...watch.issues]), []);
        console.log('C1 time boundaries PASS');
        return;
      }
    }
    if (service) {
      at('cross from the alley when the patrol turns toward the truck');
      await walk(points.serviceStaging);
      const gapOpen = await page.evaluate(() => window.__level0Scene.eveningConditions().serviceGapOpen);
      assert.ok(gapOpen, 'Service staging must be open on arrival');
      console.log(route, 'schedule wait at staging: 0.00 s');
      await walk(points.serviceMouth);
      console.log(route, 'entry from New Game (s)', ((performance.now() - start) / 1000).toFixed(2));
    } else {
      at('cross the public gate');
      await walk(points.publicGate);
      await walk(points.publicMouth, 0.22, 'mouse');
      console.log(route, 'entry from New Game (s)', ((performance.now() - start) / 1000).toFixed(2));
      await walk(points.apron);
      if (cleanPublic && !videoDir) {
        await walk(points.publicMouth);
        await walk(points.publicGate, .22, 'keys');
        assert.equal(await page.evaluate(() => window.__level0Scene.model.operation.publicAuthorized), true,
          'Stepping back through the empty-handed gate revoked the pass');
        await walk(points.publicMouth);
        await walk(points.apron);
      }
    }
    const zoneBadge = page.getByTestId('level0-zone-badge');
    const casePill = page.getByTestId('level0-carried-case');
    at('enter the warehouse by its ' + (service ? 'service hatch' : 'receiving bay'));
    await changeZone(service ? points.serviceDoor : points.publicDoor, 'warehouse',
      service ? room.serviceSpawn : room.publicSpawn, menuCanvas);
    assert.equal(await page.evaluate(() => window.__level0Scene.model.warehouse.enteredVia), service ? 'service' : 'public');
    assert.equal(await page.evaluate(() => window.__level0Scene.textures.get('episode:warehouse').getSourceImage().width),
      deviceScaleFactor >= 1.5 ? 3172 : 1586);
    await zoneBadge.waitFor();
    assert.equal(await zoneBadge.innerText(), values.uk ? 'СКЛАД HIDZU · ВИДАЧА' : 'HIDZU WAREHOUSE · BAY');
    assert.ok(await slot('umbrella').isDisabled());
    assert.equal(await slot('umbrella').getAttribute('data-indoors'), 'true');
    await page.keyboard.press('1');
    assert.equal(await page.evaluate(() => window.__level0Scene.model.tactical.umbrellaOpen), false);
    await checkHud();
    await checkScreenCopy('warehouse receiving');
    await checkZoom('warehouse', 1.20);
    if (!service) {
      const labels = await page.evaluate(() => {
        const scene = window.__level0Scene;
        const camera = scene.cameras.main;
        const goal = document.querySelector('.level0-hud-goal').getBoundingClientRect();
        const canvas = scene.game.canvas.getBoundingClientRect();
        const xScale = camera.zoom * canvas.width / scene.scale.width;
        const yScale = camera.zoom * canvas.height / scene.scale.height;
        const viewX = camera.scrollX + (camera.width - camera.displayWidth) / 2;
        const viewY = camera.scrollY + (camera.height - camera.displayHeight) / 2;
        const overlaps = [];
        for (const [id, label] of scene.knownLabels) {
          if (!label.visible) continue;
          const box = label.occupiedBox();
          if (canvas.left + (box.left - viewX) * xScale < goal.right && canvas.left + (box.right - viewX) * xScale > goal.left &&
              canvas.top + (box.top - viewY) * yScale < goal.bottom && canvas.top + (box.bottom - viewY) * yScale > goal.top) overlaps.push(id);
        }
        return { overlaps, hasCooler: scene.knownLabels.has('cache'), observing: scene.runtime.isObservationActive() };
      });
      assert.deepEqual(labels, { overlaps: [], hasCooler: true, observing: false });
      console.log(route, 'receiving-bay HUD / world-label intersections', labels.overlaps.length);
    }
    if (captureSet) await capture('warehouse-entry');
    await hold(1100);
    if (cleanPublic) await checkObservation();

    const directActionsStart = await modalCount();
    if (!service) await walk(room.arch);
    if (cleanPublic || service) {
      at('follow the shelves to the breaker');
      if (cleanPublic) {
        await pressSlot('Shift', 'sneak', true);
        await walk(room.southAisle);
        await walk(room.rackEnd);
        await pressSlot('Shift', 'sneak', false);
      } else {
        await walk([320, 427]);
      }
      await walk(room.westAisle);
      await walk(room.breaker, .5, 'keys');
      await page.keyboard.press('e');
      await waitTactical(() => {
        const { model, investigationBadge, hero, interactPoseUntil, time } = window.__level0Scene;
        const frame = Number(hero.frame.name);
        return model.warehouse.breakerBlackoutUntil > model.elapsed && model.warehouse.breakerUses === 1 &&
          model.warehouse.security.mode === 'investigate' && investigationBadge.visible &&
          model.tactical.activeDistraction?.source === 'breaker' &&
          ((frame >= 16 && frame <= 19) || interactPoseUntil > time.now);
      });
      assert.equal(await dialogue.count(), 0);
      if (cleanPublic) {
        await walk(room.rackToe, .30, 'keys');
        await walk(room.rackCorner, .25, 'keys');
        await walk(room.rackCover, .25, 'keys');
        await pressSlot('Shift', 'sneak', true);
        await waitTactical(() => {
          const { model, coverBadge, investigationBadge } = window.__level0Scene;
          return model.tactical.inCover && coverBadge.visible && investigationBadge.visible &&
            model.warehouse.breakerBlackoutUntil > model.elapsed;
        });
        await checkCrouchFrame();
        if (c2Dir && retinaUK) {
          assert.ok(await page.evaluate(() => {
            const s = window.__level0Scene;
            return s.audioFrame.warehouseBlackout && s.ambience.loops.get('warehouse-chiller')?.level === 0;
          }), 'Blackout must cut the running warehouse chiller');
          await captureC2('warehouse-blackout');
          assert.ok(await page.evaluate(() => window.__level0Scene.audioFrame.warehouseBlackout));
        }
        await hold(800);
        await pressSlot('Shift', 'sneak', false);
        await walk(room.aisleBetweenRacks);
      } else {
        await walk([569, 401]);
        await walk(room.northRackTip);
      }
      await walk(room.coolerCorner);
    } else {
      await walk(room.eastRackEnd);
      await walk(room.eastAisle);
    }
    // The manifest alcove is outside the storekeeper's sneak sight range.
    // Wait there on the longer west-rack route; the east aisle reaches the
    // cooler immediately after the patrol passes it.
    if (cleanPublic) {
      await pressSlot('Shift', 'sneak', true);
      await walk([1300, 426], .4, 'keys');
    } else {
      await walk(room.coolerStaging);
    }
    at('open the cooler directly');
    // From the open floor outside camera range, watch the rendered cone sweep
    // across the latch and away. Its full clear sweep lasts about ten seconds.
    for (const watched of [true, false]) {
      await page.waitForFunction(({ pixel, watched }) => {
        const s = window.__level0Scene;
        const beam = s.cones[2];
        if (!beam.ink.visible || !beam.previous) return false;
        const { position, facing } = beam.previous;
        const latch = s.unproject({ x: pixel[0], y: pixel[1] });
        const dx = latch.x - position.x, dy = latch.y - position.y;
        const dot = (dx * facing.x + dy * facing.y) / Math.hypot(dx, dy);
        return (dot >= .55) === watched;
      }, { pixel: room.cooler, watched }, { timeout: 30000 });
    }
    await page.waitForTimeout(250);
    await walk(room.cooler, .48, 'keys');
    await waitTactical(() => {
      const { surveillance } = window.__level0Scene.runtime.getRun();
      return surveillance.level === 'clear' && !surveillance.directlyObserved;
    });
    await page.keyboard.press('e');
    await waitTactical(() => {
      const s = window.__level0Scene;
      const frame = Number(s.hero.frame.name);
      return s.model.progress.extractionSeconds !== null && s.actionProgressBar.visible &&
        frame >= 16 && frame <= 19 && !s.knownLabels.get('cache')?.visible;
    });
    assert.equal(await dialogue.count(), 0);
    if (captureSet) {
      await waitTactical(() => window.__level0Scene.model.progress.extractionSeconds >= 1);
      await capture('warehouse-cooler');
    }
    await page.waitForFunction(() => window.__level0Scene.model.operation.medkits && window.__level0Scene.carriedCase.visible,
      null, { timeout: 9000 });
    assert.equal(await modalCount(), directActionsStart, 'Direct warehouse action opened a dialogue');
    await casePill.waitFor();
    assert.equal(await casePill.innerText(), values.uk ? 'ІНСУЛІН · ПАРТІЯ 041' : 'INSULIN · LOT 041');
    if (cleanPublic) await pressSlot('Shift', 'sneak', false);
    await walk(room.coolerStaging, .3, 'keys');
    if (service) {
      at('inspect the indoor Cold Iron manifest');
      await walk(room.desk, .5, 'keys');
      await page.keyboard.press('e');
      await dialogue.waitFor();
      await waitTactical(() => window.__level0Scene.model.operation.node === 'manifest');
      await page.getByTestId('level0-dialogue-answer-recognize').waitFor();
      await checkScreenCopy('the manifest');
      await answer('recognize');
      await answer('copy');
      await waitTactical(() => window.__level0Scene.model.operation.evidence === 'manifest_copied');
      await answer('leave');
      await dialogue.waitFor({ state: 'detached' });
    }
    await walk(room.eastAisle);
    await walk(room.eastRackEnd);
    await walk(room.southAisle);
    if (service || cleanPublic) {
      at('leave via the emergency exit');
      await walk(room.exitWing);
      await walk(room.emergencyExit, .45, 'keys');
      if (values.uk) {
        const goal = page.getByTestId('level0-goal');
        assert.equal(await goal.getAttribute('data-step'), '4');
        const hint = goal.getByTestId('level0-step-hint');
        assert.equal(await hint.textContent(), 'Двері EXIT ліворуч ведуть у провулок. Двері приймання ведуть назад до брами.');
        const widths = await hint.evaluate(el => [el.clientWidth, el.scrollWidth]);
        assert.ok(widths[0] > 0 && widths[1] <= widths[0] + 1, 'Clipped leaveWarehouse hint: ' + widths);
        console.log(route, 'leaveWarehouse hint client / scroll (CSS px)', ...widths);
        await checkHud();
      }
      if (captureSet) await capture('warehouse-carrying-exit');
      await changeZone(null, 'street', points.cover, menuCanvas);
    } else {
      at('return through the receiving bay to the gate camera');
      assert.equal(await page.evaluate(() => window.__level0Scene.model.operation.borrowedNameState), 'signed_in');
      await walk(room.arch);
      await changeZone(room.publicExit, 'street', [1196, 276], menuCanvas);
    }
    await zoneBadge.waitFor({ state: 'detached' });
    assert.ok(await casePill.isVisible());
    assert.ok(await page.evaluate(() => window.__level0Scene.carriedCase.visible));
    await checkScreenCopy('the street with the case');
    if ((service || cleanPublic) && await page.evaluate(() => window.__level0Scene.runtime.getRun().surveillance.level !== 'clear')) {
      at('shake off alert in alley cover');
      await pressSlot('Shift', 'sneak', true);
      await page.waitForFunction(() => window.__level0Scene.runtime.getRun().surveillance.level === 'clear', null, { timeout: 25000 });
      await pressSlot('Shift', 'sneak', false);
    }
    if (cleanPublic) {
      await walk([935, 354]);
      if (captureSet) await capture('street-carrying');
    }
    if (!service && !cleanPublic) {
      await walk(points.apron);
      await walk(points.publicMouth);
      await page.locator('[data-identity="traced_to_ban"]').waitFor({ timeout: 7000 });
      assert.ok(await page.evaluate(() => {
        const { model, systemicReactions } = window.__level0Scene;
        const alert = model.suspicion > 0 || model.warehouse.emergencyExitSpillUntil > model.elapsed;
        return systemicReactions.gateBeaconMode === (alert ? 'alert' : 'audit');
      }));
      await checkCivicNotice('shift.reassignment');
      await walk(points.publicGate);
      await walk(points.checkpoint);
      at('break sight behind the booth');
      await walk(points.terminal);
      await walk(points.cover);
      await page.waitForFunction(() => window.__level0Scene.runtime.getRun().surveillance.level === 'clear');
      if (route === 'public-wipe') {
        at('wipe the footage without Naila');
        await walk(points.terminal, .15);
        await directTerminal('wipe', false, modalCount);
        await page.locator('[data-identity="wiped_clean"]').waitFor();
        const result = await page.evaluate(() => window.__level0Scene.runtime.getRun());
        assert.ok(result.rpg.paranoiaEvents.some(e => e.sourceId === 'camera.wiped' && e.amount === 12));
        assert.equal(result.hidzuEpisode.operation.cameraHistory, 'unused');
      }
      // The alley returns to the crossing on the sheltered side of the booth.
      await walk(points.cover);
    }
    await walk(points.crossing);
    at('hand the medkits to Lira');
    await walk(points.lira);
    await page.waitForFunction(() => {
      const { surveillance } = window.__level0Scene.runtime.getRun();
      return surveillance.level === 'clear' && !surveillance.directlyObserved;
    });
    await page.keyboard.press('e');
    await answer('handoff');
    await answer('handoff');
    at('reconcile lot 041 and verify the ending');
    // Round the corner of the café before following its west pavement.
    await walk(points.spawn);
    await walk(points.safehouse, .35);
    assert.equal(await page.evaluate(() => window.__level0Scene.prompt.content), enterPrompt);
    await page.keyboard.press('e');
    const reconciliation = page.getByTestId('level0-reconciliation');
    await reconciliation.waitFor();
    await checkImage(page.locator('img[data-testid="safehouse-room"][src*="safehouse-room.png"]'), 1920);
    assert.equal(await page.getByTestId('reconciliation-lot-receipt').textContent(), values.uk ? 'Партія 041 · Інсулін' : 'Lot 041 · Insulin');
    assert.equal(await page.getByTestId('reconciliation-lot-extract').textContent(), values.uk ? 'Партія 041 · Знищено' : 'Lot 041 · Destroyed');
    const reconcileFits = await reconciliation.evaluate(panel => panel.scrollHeight === panel.clientHeight);
    assert.ok(reconcileFits, 'The reconciliation screen must fit without scrolling');
    await checkScreenCopy('the reconciliation');
    if (captureSet && !videoDir) {
      await click('reconciliation-other');
      await reconciliation.waitFor({ state: 'detached' });
      for (const id of ['safehouse-rest', 'safehouse-research', 'safehouse-terminal']) {
        const hotspot = page.getByTestId(id);
        await hotspot.waitFor();
        const fits = await hotspot.evaluate(el => {
          const box = el.getBoundingClientRect();
          return box.left >= 0 && box.top >= 0 && box.right <= innerWidth && box.bottom <= innerHeight;
        });
        assert.ok(fits, id + ' must fit inside the viewport');
      }
      await checkScreenCopy('the safehouse');

      await click('safehouse-terminal');
      await reconciliation.waitFor();
    }
    const expose = page.getByTestId('safehouse-choice-validate');
    assert.match(await expose.textContent(), values.uk ? /Зафіксувати розбіжність і викрити/u : /Log discrepancy and expose/);
    await linkRecords(reconciliation, cleanPublic, service);
    await page.locator('[data-testid="level0-ending"][data-ending="success"]').waitFor();
    assert.equal(await page.getByTestId('level0-hud-george').count(), 0, 'Phone toast must hide under the ending');
    await checkImage(page.getByTestId('level0-ending-george').locator('img[src*="phone.png"]'), 256);
    const witness = page.getByTestId('level0-ending-witness');
    await witness.waitFor();
    assert.match(await witness.innerText(), values.uk ? /орієнтування|Жоден свідок/iu : /unidentified male|No witness/i);
    assert.equal(await page.getByTestId('level0-ending-line').textContent(), values.uk
      ? "Ліра отримала партію 041. Склад розписався за її знищення. Від завтра на видачу вантажу потрібні два підписи."
      : "Lira received Lot 041. The warehouse signed for its destruction. From tomorrow, releasing a shipment takes two signatures.");
    const finalOperation = await page.evaluate(() => window.__level0Scene.model.operation);
    assert.equal(finalOperation.route, service ? 'service' : 'public');
    const expectedName = { public: 'signed_in', 'public-wipe': 'wiped_clean', 'public-trace': 'traced_to_ban', service: 'unused' }[route];
    assert.equal(finalOperation.borrowedNameState, expectedName);
    const banLine = service
      ? ["Ban keeps his next delivery. His name stayed out of the gate log for Lot 041.", "Наступна доставка лишається за Баном. У журналі брами за партією 041 його імені немає."]
      : route === 'public-trace'
        ? ["HIDZU gave Ban's next delivery to someone else. The footage is filed under his name.", "HIDZU віддала наступну доставку Бана комусь іншому. Відео підшито під його іменем."]
        : ["Ban's name is in the gate log. His next delivery is still on the board.", "У журналі брами є рядок з іменем Бана. Його наступна доставка досі висить на дошці."];
    assert.equal(await page.getByTestId('level0-ending-ban').textContent(), banLine[values.uk ? 1 : 0]);
    const endingLog = await page.getByTestId('level0-ending-george').innerText();
    assert.match(endingLog, values.uk ? /\[(ЗВІРКА|ЛОГ)\]/u : /\[(CHECK|LOG)\]/u);
    assert.doesNotMatch(endingLog, /[“”«»]/u);
    if (captureSet && retinaUK) await capture('ending-success');
    await hold(3000);
    if (videoDir) console.log('ending hold complete at recording wall second', (performance.now() - recordingStart) / 1000);
    await page.waitForFunction(samples => samples.endingFrames > 0, cameraWatch);
    const endingSamples = await cameraWatch.jsonValue();
    assert.equal(endingSamples.visibleDisplayFrames, 0, 'Visible civic display behind the ending');
    assert.ok(await page.evaluate(() => !window.__level0Scene.civicDisplays.some(d => d.visible)));
    console.log(route, 'ending frames / frames with civic displays', endingSamples.endingFrames, endingSamples.visibleDisplayFrames);
    assert.equal(await page.getByTestId('level0-street-announcement').count(), 0);
    await checkScreenCopy('the ending');
    at('restart at the first consultation');
    await click('level0-ending-end');
    await page.getByTestId('level0-start-menu').waitFor();
    assert.equal(await page.getByTestId('level0-pause-audio').count(), 0, 'Mixer must stay hidden after End demo');
    assert.equal(await page.locator('input[type="range"], [role="slider"]').count(), 0);
    await click('level0-restart-attempt-menu');
    await page.waitForFunction(() => window.__level0Scene?.model.operation.route === 'unentered' &&
      !window.__level0Scene.runtime.isMovementPaused());
    const restored = await page.evaluate(() => window.__level0Scene.runtime.getRun());
    assert.equal(restored.hidzuEpisode.operation.borrowedNameState, 'unused');
    assert.equal(await page.getByTestId('level0-identity').count(), 0);
    assert.equal(restored.hidzuEpisode.zone, 'street');
    assert.equal(restored.hidzuEpisode.operation.medkits, false);
    assert.deepEqual(restored.contacts, baseline.contacts);
    assert.deepEqual(restored.player.position, baseline.player.position);
    assert.equal(restored.paranoia, baseline.paranoia);
    assert.ok(Math.abs(restored.worldClock.currentMinute - baseline.createdAtWorldMinute) < 1);
    const routeSeconds = ((performance.now() - start) / 1000).toFixed(2);
    await checkDistrictSamples();
    await checkPauseAudio();
    await checkBounds();
    assert.deepEqual(errors, []);
    assert.deepEqual(await uiWatch.evaluate(watch => [...watch.issues]), []);
    console.log(route, 'New Game to Restart (s)', routeSeconds);
    console.log(route, 'PASS', values.size, 'DPR', deviceScaleFactor, values.uk ? 'UK' : 'EN', '(0 console/page errors, old phone names, Japanese UI text or native titles)');
  } catch (error) {
    const state = await page.evaluate(() => {
      const scene = window.__level0Scene;
      return {
        paused: scene?.runtime.getRun()?.worldClock.pauseOwners,
        destination: scene?.destination, zone: scene?.model.zone, positionPx: scene?.project(scene.model.position),
        warehouse: scene?.model.warehouse, observed: scene?.model.progress.directlyObserved,
        stance: scene?.model.tactical, clock: scene?.runtime.getRun()?.worldClock.currentMinute,
        position: scene?.model.position,
        feedback: scene?.model.feedback,
        tagged: scene?.model.operation.untaggedCueShown,
        phone: document.querySelector('[data-testid="level0-george-line"]')?.textContent,
        phase: scene?.model.phase, suspicion: scene?.model.suspicion, elapsed: scene?.model.elapsed,
        name: scene?.model.operation.borrowedNameState, paranoia: scene?.runtime.getRun()?.paranoia,
        node: scene?.model.operation?.node,
        buttons: Array.from(document.querySelectorAll('button')).filter(b => b.offsetWidth).map(b => b.dataset.testid),
      };
    }).catch(() => null);
    if (values['proof-dir']) {
      await mkdir(proofDir, { recursive: true });
      await page.screenshot({ path: join(proofDir, 'b2-failure-' + route + '-' + values.size + '-' + (values.uk ? 'uk' : 'en') + '.jpg') });
    }
    throw new Error(route + ' / ' + step + ': ' + error.stack + '\n' + JSON.stringify({ state, errors }));
  } finally {
    await context.close();
    if (videoDir) console.log('Raw recording', await page.video().path());
  }
}

const browser = await chromium.launch({
  channel: 'chromium',
  args: ['--disable-audio-output', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'],
});
try {
  for (const route of values['hud-only'] ? ['public'] : values.route === 'both' ? ['public', 'service', 'public-wipe', 'public-trace'] : [values.route]) {
    try {
      await play(browser, route);
    } catch (error) {
      console.error(error.message);
      process.exitCode = 1;
    }
  }
} finally {
  await browser.close();
}
