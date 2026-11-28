import assert from 'node:assert/strict';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright';

const { values } = parseArgs({
  options: {
    uk: { type: 'boolean' },
    size: { type: 'string', default: '1920x1080' },
    dpr: { type: 'string', default: '1' },
    route: { type: 'string', default: 'both' },
  },
});
assert.match(values.size, /^[1-9]\d*x[1-9]\d*$/, 'Expected --size WIDTHxHEIGHT');
const [width, height] = values.size.split('x').map(Number);
const deviceScaleFactor = Number(values.dpr);
assert.ok(Number.isFinite(deviceScaleFactor) && deviceScaleFactor > 0, 'Invalid DPR');
assert.ok(['public', 'service', 'both'].includes(values.route), 'Invalid route');

// Native plate pixels allow a reviewer to locate each walk on the actual artwork.
const points = {
  safehouse: [564, 553], lira: [645, 594], ban: [817, 437], naila: [428, 842],
  crossing: [880, 438], checkpoint: [998, 388],
  terminal: [990, 301], publicGate: [1171, 358], publicMouth: [1186, 330], apron: [1190, 295],
  kioskBack: [1147, 273], serviceStaging: [1060, 315], serviceMouth: [1082, 292],
  locker: [1095, 253],
};

const arrowDirections = [
  ['ArrowRight'], ['ArrowRight', 'ArrowDown'], ['ArrowDown'], ['ArrowDown', 'ArrowLeft'],
  ['ArrowLeft'], ['ArrowLeft', 'ArrowUp'], ['ArrowUp'], ['ArrowUp', 'ArrowRight'],
];

async function play(browser, route) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor });
  const page = await context.newPage();
  page.setDefaultTimeout(60000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  const click = id => page.getByTestId(id).click();
  const answer = id => click('level0-dialogue-answer-' + id);
  let step = 'New Game';
  const at = name => {
    step = name;
    console.log(route, name);
  };
  // Project the waypoint through the current camera. All movement is ordinary canvas input.
  async function walk(pixel, radius = 0.22, input = 'auto') {
    const { x, y } = await page.evaluate(([x, y]) => window.__level0Scene.unproject({ x, y }), pixel);
    const point = await page.evaluate(waypoint => {
      const scene = window.__level0Scene;
      const camera = scene.cameras.main;
      const screen = scene.project(waypoint);
      const canvas = scene.game.canvas;
      const bounds = canvas.getBoundingClientRect();
      const x = bounds.left + (camera.x + (screen.x - camera.worldView.x) * camera.zoom) * bounds.width / scene.scale.width;
      const y = bounds.top + (camera.y + (screen.y - camera.worldView.y) * camera.zoom) * bounds.height / scene.scale.height;
      return document.elementFromPoint(x, y) === canvas ? { x, y } : null;
    }, { x, y });
    const target = { x, y, radius };
    const arrived = ({ x, y, radius }) => {
      const p = window.__level0Scene.model.position;
      return Math.hypot(x - p.x, y - p.y) <= radius;
    };
    if (point) {
      await page.mouse.click(point.x, point.y);
      await page.waitForTimeout(70);
    }
    if (input === 'mouse') {
      assert.ok(point, 'Expected clickable ground at plate point ' + pixel);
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
      try {
        await page.waitForFunction(arrived, target, { timeout: 220, polling: 'raf' }).catch(e => {
          if (e.name !== 'TimeoutError') throw e;
        });
      } finally {
        for (const key of keys) await page.keyboard.up(key);
      }
    }
    throw new Error('Unreached waypoint ' + [x, y]);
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
  async function interact(point, radius = .35) {
    await walk(point, radius);
    await page.keyboard.press('e');
  }
  try {
    await page.goto('http://localhost:5174/');
    if (values.uk) await click('level0-locale-toggle');
    assert.equal(await page.getByTestId('level0-continue').count(), 0);
    assert.deepEqual(await page.evaluate(() => [innerWidth, innerHeight, devicePixelRatio]), [width, height, deviceScaleFactor]);
    const newGame = page.getByTestId('level0-new-game');
    assert.match(await newGame.textContent(), values.uk ? /Нова гра/u : /New game/);
    const start = performance.now();
    await newGame.click();
    await click('level0-cover-select-confirm');
    await page.locator('[data-scene-ready="true"]').waitFor({ timeout: 120000 });
    const plateWidth = await page.evaluate(() => window.__level0Scene.textures.get('episode:world').getSourceImage().width);
    assert.equal(plateWidth, deviceScaleFactor >= 1.5 ? 3172 : 1586);
    assert.equal(await page.getByTestId('level0-clock').textContent(), '20:30');
    await answer('begin');
    at('accept the job from Lira');
    await interact(points.lira);
    await answer('accept');
    await answer('accept');
    const service = route === 'service';
    at(service ? 'consult Naila' : 'consult Ban');
    await interact(service ? points.naila : points.ban);
    await answer('consult');
    await answer('leave');
    await page.waitForFunction(() => window.__level0Scene?.model.operation.departed);
    const baselineKey = 'the-getaway-level0-august-attempt-baseline-v3';
    const baseline = await page.evaluate(key => JSON.parse(localStorage.getItem(key))?.payload, baselineKey);
    const contact = service ? 'naila' : 'brant';
    assert.ok(baseline?.contacts[contact].consulted && baseline.hidzuEpisode.operation.departed);
    if (service) await walk(points.lira);
    await walk(points.crossing);
    await walk(points.checkpoint);

    at('loop the logistics cameras');
    await walk(points.terminal, .15);
    // The booth shelters this side of the terminal. Start on a visible turn so the service crossing can use this loop.
    if (service) await waitForPatrolTurn();
    await page.keyboard.press('e');
    const loop = page.getByTestId('level0-dialogue-answer-loop');
    assert.ok(await loop.isEnabled(), 'Camera terminal disabled: ' + await loop.textContent());
    const terminalCost = await loop.textContent();
    assert.ok(terminalCost.includes(service ? '2 ' : '3.5 '), 'Incorrect terminal cost: ' + terminalCost);
    await answer('loop');
    await page.waitForFunction(() => window.__level0Scene.model.operation.cameraHistory !== 'unused');
    const remaining = await page.evaluate(() => {
      const { operation, elapsed } = window.__level0Scene.model;
      return operation.cameraUntil - elapsed;
    });
    assert.ok(remaining > 14 && remaining <= 15);
    if (!service) await page.waitForFunction(() => window.__level0Scene.runtime.getRun().rpg.paranoiaEvents.some(e => e.sourceId === 'camera.loop' && e.amount === 5));
    if (service) {
      at('cross from the alley when the patrol turns toward the truck');
      await walk(points.serviceStaging);
      const gapOpen = await page.evaluate(() => window.__level0Scene.eveningConditions().serviceGapOpen);
      assert.ok(gapOpen, 'Service staging must be open on arrival');
      console.log(route, 'schedule wait at staging: 0.00 s');
      await walk(points.serviceMouth);
      console.log(route, 'entry from New Game (s)', ((performance.now() - start) / 1000).toFixed(2));
    } else {
      at('present the delivery slip at the public gate');
      await interact(points.publicGate);
      await answer('public_entry');
      await answer('public_entry');
      await walk(points.publicMouth, 0.22, 'mouse');
      console.log(route, 'entry from New Game (s)', ((performance.now() - start) / 1000).toFixed(2));
      await walk(points.apron);
      await walk(points.kioskBack);
      assert.equal(await page.evaluate(() => window.__level0Scene.model.operation.publicAuthorized), true,
        'Delivery access was lost while approaching the locker');
    }
    at('extract the medkits');
    await walk(points.locker);
    const framing = await page.evaluate(() => {
      const scene = window.__level0Scene;
      const camera = scene.cameras.main;
      const view = camera.worldView;
      // The HIDZU LOGISTICS sign on the plate, in screen CSS pixels.
      const toScreen = (x, y) => ({
        x: (x - view.left) * camera.zoom / scene.dpr,
        y: (y - view.top) * camera.zoom / scene.dpr,
      });
      const signFrom = toScreen(1190, 20);
      const signTo = toScreen(1300, 80);
      const signCovered = ['.level0-timebar', '.level0-hud-goal', '.level0-hud-status'].some((selector) => {
        const box = document.querySelector(selector)?.getBoundingClientRect();
        return Boolean(box) && box.left < signTo.x && box.right > signFrom.x && box.top < signTo.y && box.bottom > signFrom.y;
      });
      return { left: view.left, top: view.top, right: view.right, bottom: view.bottom,
        signCovered, relativeZoom: camera.zoom / scene.fitZoom };
    });
    assert.ok(framing.left <= 1190 && framing.top <= 18 && framing.right >= 1305 && framing.bottom >= 385,
      'HIDZU sign, truck and apron must fit in the camera at the locker: ' + JSON.stringify(framing));
    assert.ok(!framing.signCovered && framing.relativeZoom <= 1.25,
      'A top capsule covers the HIDZU sign, or the zoom is too close: ' + JSON.stringify(framing));

    if (!service) await page.waitForFunction(() => !window.__level0Scene.model.progress.directlyObserved);
    await page.keyboard.press('e');
    await answer('extract');
    const latch = await page.evaluate(() => window.__level0Scene.runtime.getRun().hidzuEpisode.progress.latchDuration);
    assert.ok([3.5, 4, 5.5].includes(latch));
    await page.waitForFunction(() => window.__level0Scene.model.operation.medkits);
    at('leave the yard');
    if (service) {
      await walk(points.serviceMouth);
      await walk(points.serviceStaging);
    } else {
      await walk(points.kioskBack);
      await walk(points.apron);
      await walk(points.publicMouth);
      await walk(points.publicGate);
    }
    await walk(points.checkpoint);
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
    at('validate transit and verify the ending');
    await interact(points.safehouse);
    await click('safehouse-choice-validate');
    await page.locator('[data-testid="level0-ending"][data-ending="success"]').waitFor();
    assert.equal(await page.evaluate(() => window.__level0Scene.model.operation.route), route);
    at('restart at the first consultation');
    await click('level0-ending-end');
    await click('level0-restart-attempt-menu');
    await page.waitForFunction(() => window.__level0Scene?.model.operation.route === 'unentered' &&
      !window.__level0Scene.runtime.isMovementPaused());
    const restored = await page.evaluate(() => window.__level0Scene.runtime.getRun());
    assert.deepEqual(restored.contacts, baseline.contacts);
    assert.deepEqual(restored.player.position, baseline.player.position);
    assert.equal(restored.paranoia, baseline.paranoia);
    assert.ok(Math.abs(restored.worldClock.currentMinute - baseline.createdAtWorldMinute) < 1);
    assert.deepEqual(errors, []);
    console.log(route, 'PASS', values.size, 'DPR', deviceScaleFactor, values.uk ? 'UK' : 'EN');
  } catch (error) {
    const state = await page.evaluate(() => {
      const scene = window.__level0Scene;
      return {
        paused: scene?.runtime.getRun()?.worldClock.pauseOwners,
        destination: scene?.destination,
        position: scene?.model.position,
        feedback: scene?.model.feedback,
        node: scene?.model.operation?.node,
        buttons: Array.from(document.querySelectorAll('button')).filter(b => b.offsetWidth).map(b => b.dataset.testid),
      };
    }).catch(() => null);
    throw new Error(route + ' / ' + step + ': ' + error.message + '\n' + JSON.stringify({ state, errors }));
  } finally {
    await context.close();
  }
}

const browser = await chromium.launch({
  channel: 'chromium',
  args: ['--disable-audio-output', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'],
});
try {
  for (const route of values.route === 'both' ? ['public', 'service'] : [values.route]) {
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
