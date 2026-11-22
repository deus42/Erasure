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

// The T1 walks in the frozen HIDZU block, in world coordinates.
const points = {
  lira: { x: -2.5, y: 0.8 },
  ban: { x: -7.60, y: 3.53 },
  naila: { x: -4.33, y: -4.02 },
  safehouse: { x: -3.75, y: 6.3 },
  publicGate: { x: -2.2, y: 11.7 },
  publicYard: { x: 0.5, y: 13 },
  serviceApproach: { x: 2.1, y: 10.06 },
  serviceStaging: { x: 5.13, y: 10.04 },
  locker: { x: 1.1, y: 17.4 },
  serviceExit: { x: 5.03, y: 10.04 },
  serviceCrossing: { x: 2.1, y: 10.04 },
  serviceStreet: { x: 0.4, y: 6.1 },
  publicExit: { x: -1.2, y: 12.6 },
  streetCover: { x: 1.5, y: 7.2 },
  liraHandoff: { x: -2.5, y: 1.6 },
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
  async function walk({ x, y }, radius = 0.35) {
    const point = await page.evaluate(waypoint => {
      const scene = window.__level0Scene;
      const camera = scene.cameras.main;
      const screen = scene.project(waypoint);
      const canvas = scene.game.canvas;
      const bounds = canvas.getBoundingClientRect();
      const x = bounds.left + (screen.x - camera.worldView.x) * camera.zoom * bounds.width / scene.scale.width;
      const y = bounds.top + (screen.y - camera.worldView.y) * camera.zoom * bounds.height / scene.scale.height;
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
  async function interact(point, radius) {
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
    await newGame.click();
    await click('level0-cover-select-confirm');
    await page.locator('[data-scene-ready="true"]').waitFor({ timeout: 120000 });
    await answer('begin');
    at('accept the job from Lira');
    await interact(points.lira, 1.15);
    await answer('accept');
    await answer('accept');
    const service = route === 'service';
    at(service ? 'consult Naila' : 'consult Ban');
    if (service) await interact(points.naila, 1.1);
    else await interact(points.ban, 1.15);
    await answer('consult');
    await answer('leave');
    at('wait at the safehouse and depart');
    await interact(points.safehouse, 1.15);
    const minute = () => page.evaluate(() => window.__level0Scene.runtime.getRun().worldClock.currentMinute);
    for (let n = 0; await minute() < (service ? 1320 : 1260); n++) {
      assert.ok(n < 32, 'Clock did not advance');
      await click('safehouse-wait');
      await click('safehouse-confirm');
    }
    await click('safehouse-choice-departure');
    await answer('confirm_departure');
    await page.waitForFunction(() => window.__level0Scene?.model.operation?.departed && !window.__level0Scene.runtime.isMovementPaused() && document.querySelector('[data-scene-ready="true"]'));
    if (service) {
      at('cross the service gap on the outward patrol');
      await walk(points.serviceApproach);
      await walk(points.serviceStaging);
      await page.waitForFunction(() => {
        const m = window.__level0Scene.model;
        return m.security.mode === 'patrol' && m.security.patrolSeconds >= 14.7 &&
          m.security.patrolSeconds < 15.15 && m.elapsed % 26 >= 14.4 && m.elapsed % 26 < 15.45;
      }, null, { polling: 'raf', timeout: 75000 });
    } else {
      at('present the delivery slip at the public gate');
      await interact(points.publicGate, 0.35);
      await answer('public_entry');
      await answer('public_entry');
      await walk(points.publicYard);
    }
    at('extract the medkits');
    await walk(points.locker, 0.29);
    if (!service) {
      // The slip permits standing in the yard. Open the latch as the guard walks away.
      await page.waitForFunction(() => {
        const m = window.__level0Scene.model;
        const phase = m.security.patrolSeconds % 26;
        return phase >= 17.5 && phase < 18.2 && !m.progress.directlyObserved;
      }, null, { polling: 'raf', timeout: 90000 });
    }
    const extract = page.getByTestId('level0-dialogue-answer-extract');
    for (let i = 0; i < 12; i++) {
      await page.waitForFunction(() => {
        const m = window.__level0Scene.model;
        return !m.progress.directlyObserved && !m.suspicion;
      });
      await page.keyboard.press('e');
      await extract.waitFor();
      if (await extract.isEnabled()) break;
      await page.keyboard.press('Escape');
    }
    await extract.click();
    await page.waitForFunction(() => window.__level0Scene.model.operation.medkits);
    at('leave the yard');
    if (service) {
      await walk(points.serviceExit);
      await walk(points.serviceCrossing);
      await walk(points.serviceStreet);
    } else {
      // Walk south in world space with the isometric diagonal keys.
      await page.keyboard.down('ArrowLeft');
      await page.keyboard.down('ArrowDown');
      try {
        await page.waitForFunction(() => window.__level0Scene.model.position.y < 13.4);
      } finally {
        await page.keyboard.up('ArrowLeft');
        await page.keyboard.up('ArrowDown');
      }
      await walk(points.publicExit);
      if (await page.evaluate(() => window.__level0Scene.model.suspicion > 0)) {
        await walk(points.streetCover);
        await page.waitForFunction(() => window.__level0Scene.model.suspicion === 0);
      }
    }
    at('hand the medkits to Lira');
    await walk(points.liraHandoff);
    await page.waitForFunction(() => {
      const { surveillance } = window.__level0Scene.runtime.getRun();
      return surveillance.level === 'clear' && !surveillance.directlyObserved;
    });
    await page.keyboard.press('e');
    await answer('handoff');
    await answer('handoff');
    at('validate transit and verify the ending');
    await interact(points.safehouse, 1.15);
    await click('safehouse-choice-validate');
    await page.locator('[data-testid="level0-ending"][data-ending="success"]').waitFor();
    assert.equal(await page.evaluate(() => window.__level0Scene.model.operation.route), route);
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
