import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright';

const { values } = parseArgs({
  options: {
    uk: { type: 'boolean' },
    size: { type: 'string', default: '1920x1080' },
    dpr: { type: 'string', default: '1' },
    route: { type: 'string', default: 'both' },
    'proof-dir': { type: 'string' },
  },
});
assert.match(values.size, /^[1-9]\d*x[1-9]\d*$/, 'Expected --size WIDTHxHEIGHT');
const [width, height] = values.size.split('x').map(Number);
const deviceScaleFactor = Number(values.dpr);
assert.ok(Number.isFinite(deviceScaleFactor) && deviceScaleFactor > 0, 'Invalid DPR');
assert.ok(['public', 'public-wipe', 'public-trace', 'service', 'both'].includes(values.route), 'Invalid route');

// Native plate pixels allow a reviewer to locate each walk on the actual artwork.
const points = {
  safehouse: [564, 553], lira: [656, 552], ban: [816, 468], naila: [446, 822],
  crossing: [880, 438], checkpoint: [998, 388],
  terminal: [990, 301], publicGate: [1171, 358], publicMouth: [1186, 330], apron: [1190, 295],
  kioskBack: [1147, 273], serviceStaging: [1060, 315], serviceMouth: [1082, 292],
  locker: [1095, 253], cover: [969, 292],
  boothEdge: [1016, 306], aimStreet: [692, 575],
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
  page.on('pageerror', e => errors.push({ type: 'pageerror', message: e.stack ?? e.message }));
  page.on('console', m => { if (m.type() === 'error') errors.push({ type: 'console', message: m.text() }); });
  const click = id => page.getByTestId(id).click();
  const answer = id => click('level0-dialogue-answer-' + id);
  const proofDir = values['proof-dir'];
  const desktopEN = width === 1920 && height === 1080 && !values.uk;
  const retinaUK = width === 1280 && height === 720 && deviceScaleFactor === 2 && values.uk;
  const desktopUK = width === 1920 && height === 1080 && deviceScaleFactor === 1 && values.uk;
  const sizeTag = desktopEN ? '1920-en' : desktopUK ? '1920-uk' : retinaUK ? '1280-uk' : null;
  const captureSet = Boolean(proofDir && sizeTag && route === 'public');
  async function capture(name) {
    await mkdir(proofDir, { recursive: true });
    await page.screenshot({ path: join(proofDir, name + '-' + sizeTag + '.jpg'), quality: 93 });
  }
  async function checkObservation(proofName) {
    await page.keyboard.press('o');
    await page.waitForFunction(() => {
      const scene = window.__level0Scene;
      return scene.runtime.isObservationActive() && scene.registryTags.get('hero').visible &&
        scene.wiring.labels.every(label => label.visible) && scene.model.operation.untaggedCueShown;
    });
    if (proofName) await capture(proofName);
    await page.keyboard.press('o');
    await page.waitForFunction(() => !window.__level0Scene.runtime.isObservationActive());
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
  let step = 'New Game';
  const at = name => {
    step = name;
    console.log(route, name);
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
    if (point) {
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
  // No Japanese script may render anywhere in the interface (menus, HUD, banners, endings).
  async function assertNoKanji(where) {
    const found = await page.evaluate(() => document.body.innerText.match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]+/gu));
    assert.equal(found, null, 'Japanese text rendered on ' + where + ': ' + found);
  }
  async function interact(point, radius = .35) {
    await walk(point, radius);
    await page.keyboard.press('e');
  }
  const tactical = page.getByTestId('level0-hud-tactical');
  const slot = name => tactical.getByTestId('level0-tactical-' + name);
  const waitTactical = predicate => page.waitForFunction(predicate, null, { timeout: 5000, polling: 'raf' });
  async function pressSlot(key, name, pressed) {
    await page.keyboard.press(key);
    await slot(name).and(page.locator('[aria-pressed="' + pressed + '"]')).waitFor({ timeout: 3000 });
  }
  async function aimAt(pixel) {
    const point = await canvasPoint(pixel);
    assert.ok(point, 'Token target must be on the visible canvas: ' + pixel);
    await page.mouse.move(point.x, point.y);
    await waitTactical(() => window.__level0Scene.aimingDistraction &&
      window.__level0Scene.streetPointer.cursorMode === 'interact');
    return point;
  }
  async function checkStreetControls() {
    at('toggle sneak and umbrella, then cancel a targeted throw');
    await pressSlot('Shift', 'sneak', true);
    await waitTactical(() => window.__level0Scene.model.tactical.stance === 'sneak');
    await pressSlot('Shift', 'sneak', false);
    await waitTactical(() => window.__level0Scene.model.tactical.stance === 'walk');
    await pressSlot('1', 'umbrella', true);
    await waitTactical(() => window.__level0Scene.umbrella.visible);
    if (captureSet) await capture('a1-umbrella');
    await pressSlot('1', 'umbrella', false);
    await waitTactical(() => !window.__level0Scene.umbrella.visible);
    await pressSlot('2', 'distract', true);
    await aimAt(points.aimStreet);
    if (captureSet) await capture('a1-aim');
    await pressSlot('Escape', 'distract', false);
    assert.ok(await page.getByTestId('level0-new-game').isHidden(), 'Escape opened the menu while aiming');
    await waitTactical(() => {
      const scene = window.__level0Scene;
      return !scene.aimingDistraction && !scene.runtime.isMovementPaused() && scene.model.tactical.distractionsLeft === 3;
    });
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
  async function checkPatrolDistraction() {
    at('throw a token from the public post onto the loading apron');
    assert.equal(await page.evaluate(() => window.__level0Scene.model.tactical.distractionsLeft), 3);
    await pressSlot('2', 'distract', true);
    const target = await aimAt(points.kioskBack);
    await page.mouse.click(target.x, target.y);
    await waitTactical(() => {
      const scene = window.__level0Scene;
      return scene.model.tactical.activeDistraction?.source === 'token' && scene.model.tactical.distractionsLeft === 2 &&
        scene.model.security.mode === 'investigate' && scene.model.suspicion === 0 && scene.investigationBadge.visible;
    });
    if (captureSet) await capture('a1-distract');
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
    if (captureSet) await capture('a1-cover');
    await pressSlot('Shift', 'sneak', false);
    await waitTactical(() => !window.__level0Scene.coverBadge.visible);
  }
  try {
    await page.goto('http://localhost:5174/');
    if (values.uk) await click('level0-locale-toggle');
    assert.equal(await page.getByTestId('level0-continue').count(), 0);
    assert.equal(await page.title(), 'UNTAGGED');
    assert.equal(await page.locator('.level0-menu__title').textContent(), 'UNTAGGED');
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
    if (captureSet) await capture('menu');
    await assertNoKanji('the main menu');
    assert.deepEqual(await page.evaluate(() => [innerWidth, innerHeight, devicePixelRatio]), [width, height, deviceScaleFactor]);
    const newGame = page.getByTestId('level0-new-game');
    assert.match(await newGame.textContent(), values.uk ? /Нова гра/u : /New game/);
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
    await checkImage(dialogue.locator('img[src*="george.png"]'), 256);
    await assertNoKanji('the opening dialogue');
    if (captureSet) await capture('dialogue-george');
    await answer('begin');
    await dialogue.waitFor({ state: 'detached' });
    const hero = page.getByTestId('level0-character-open');
    await checkImage(hero.locator('img'));
    await hero.getByTestId('level0-paranoia-slider-hud').waitFor();
    assert.equal(await page.locator('.level0-hud-map').count(), 0);
    await assertNoKanji('the street');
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
      ? ['Огляд O', 'Джордж G', 'Справа J', 'Меню Esc', 'Звук M']
      : ['Observe O', 'George G', 'Case J', 'Menu Esc', 'Sound M']);
    assert.equal(bar.titled, 0, 'Action buttons must not carry native title tooltips');
    assert.ok(bar.bar.left >= bar.hero.right + 8, 'The action bar collides with the hero card: ' + JSON.stringify(bar));
    await tactical.waitFor();
    assert.equal(await tactical.getByRole('button').count(), 3);
    for (const name of ['sneak', 'umbrella', 'distract']) assert.ok(await slot(name).isVisible());
    assert.equal(await tactical.locator('[title]').count(), 0);
    assert.equal(await tactical.getAttribute('title'), null);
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
    if (captureSet) {
      await capture('start');
      await checkObservation('obs-street');
    }
    const cleanPublic = route === 'public';
    if (cleanPublic) await checkStreetControls();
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
    await assertNoKanji('Lira dialogue');
    if (captureSet) await capture('dialogue-lira');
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
    if (await stageBanner.waitFor({ timeout: 3000 }).then(() => true, () => false)) {
      const owners = await page.evaluate(() => window.__level0Scene.runtime.getRun().worldClock.pauseOwners);
      assert.ok(!owners.includes('stage'), 'The stage banner must not pause the evening: ' + owners);
      assert.equal(await page.locator('.level0-stage-moment__dim').count(), 0);
      await assertNoKanji('the stage banner');
    }
    const baselineKey = 'the-getaway-level0-august-attempt-baseline-v3';
    const baseline = await page.evaluate(key => JSON.parse(localStorage.getItem(key))?.payload, baselineKey);
    const contact = service ? 'naila' : 'brant';
    assert.ok(baseline?.contacts[contact].consulted && baseline.hidzuEpisode.operation.departed);
    if (cleanPublic) {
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
      await assertNoKanji('the Case screen');
      if (captureSet) await capture('case');
      await page.keyboard.press('c');
      await panel.waitFor({ state: 'detached' });
      await page.keyboard.press('c');
      await panel.waitFor();
      await page.keyboard.press('Escape');
      await panel.waitFor({ state: 'detached' });
    }
    if (service) await walk(points.lira);
    await walk(points.crossing);
    await walk(points.checkpoint);
    if (cleanPublic) await checkCameraShield();
    if (proofDir && desktopEN && route === 'public-wipe') {
      await page.waitForFunction(() => {
        const scene = window.__level0Scene;
        return !scene.runtime.isObservationActive() && scene.registryTags.get('hero').visible &&
          scene.cue.visible && scene.cue.message.includes('UNTAGGED');
      }, null, { timeout: 3500 });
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
      if (cleanPublic) {
        await checkPatrolDistraction();
        await walk(points.terminal);
        await checkBoothCover();
      }
      at('loop the logistics cameras');
      await walk(points.terminal, .15);
      if (cleanPublic) await pressSlot('1', 'umbrella', true);
      // The booth shelters this side of the terminal. Start on a visible turn so the service crossing can use this loop.
      if (service) await waitForPatrolTurn();
      await page.keyboard.press('e');
      const loop = page.getByTestId('level0-dialogue-answer-loop');
      assert.ok(await loop.isEnabled(), 'Camera terminal disabled: ' + await loop.textContent());
      const terminalCost = await loop.textContent();
      assert.ok(terminalCost.includes(service ? '2 ' : '3.5 '), 'Incorrect terminal cost: ' + terminalCost);
      // Read the first completed frame in the browser. A second round trip can
      // sample a later frame; subtracting two simulation times can also round up.
      const [loopFrame] = await Promise.all([
        page.waitForFunction(() => {
          const { operation, elapsed } = window.__level0Scene.model;
          return operation.cameraHistory !== 'unused' && { remaining: operation.cameraUntil - elapsed };
        }, null, { polling: 'raf' }),
        answer('loop'),
        ...(cleanPublic ? [waitTactical(() => {
          const scene = window.__level0Scene;
          return scene.model.operation.terminalAccess !== null && !scene.model.tactical.umbrellaOpen &&
            !scene.umbrella.visible && document.querySelector('[data-testid="level0-tactical-umbrella"]')?.disabled;
        })] : []),
      ]);
      const { remaining } = await loopFrame.jsonValue();
      assert.ok(remaining > 14 && remaining <= 15 + 1e-8, 'Camera loop time on first completed frame: ' + remaining);
      if (!service) await page.waitForFunction(() => window.__level0Scene.runtime.getRun().rpg.paranoiaEvents.some(e => e.sourceId === 'camera.loop' && e.amount === 5));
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
      await walk(points.kioskBack);
      assert.equal(await page.evaluate(() => window.__level0Scene.model.operation.publicAuthorized), true,
        'Delivery access was lost while approaching the locker');
    }
    at('extract the medkits');
    await walk(points.locker);
    if (proofDir && ((desktopEN && route === 'public-trace') || (retinaUK && cleanPublic))) await checkObservation();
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
      const signCovered = ['.level0-timebar', '.level0-hud-goal', '.level0-hud-status', '.level0-hud-identity'].some((selector) => {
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
      if (!cleanPublic) {
        at('let the gate camera see the case');
        await page.locator('[data-identity="traced_to_ban"]').waitFor({ timeout: 7000 });
      }
      await walk(points.publicGate);
    }
    await walk(points.checkpoint);
    if (!service && !cleanPublic) {
      at('break sight behind the booth');
      await walk(points.terminal);
      await walk(points.cover);
      await page.waitForFunction(() => window.__level0Scene.runtime.getRun().surveillance.level === 'clear');
      if (route === 'public-wipe') {
        at('wipe the footage without Naila');
        await interact(points.terminal, .15);
        const wipe = page.getByTestId('level0-dialogue-answer-wipe');
        assert.match(await wipe.textContent(), /4\.5/);
        await answer('wipe');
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
    await walk(points.safehouse, .35);
    if (cleanPublic) assert.equal(await page.evaluate(() => window.__level0Scene.model.tactical.distractionsLeft), 2);
    await page.keyboard.press('e');
    const reconciliation = page.getByTestId('level0-reconciliation');
    await reconciliation.waitFor();
    if (cleanPublic) await waitTactical(() => window.__level0Scene.model.tactical.distractionsLeft === 3);
    await checkImage(page.locator('img[data-testid="safehouse-room"][src*="safehouse-room.png"]'), 1920);
    assert.equal(await page.getByTestId('reconciliation-lot-receipt').textContent(), values.uk ? 'Партія 041 · Інсулін' : 'Lot 041 · Insulin');
    assert.equal(await page.getByTestId('reconciliation-lot-extract').textContent(), values.uk ? 'Партія 041 · Знищено' : 'Lot 041 · Destroyed');
    const reconcileFits = await reconciliation.evaluate(panel => panel.scrollHeight <= panel.clientHeight + 1);
    assert.ok(reconcileFits, 'The reconciliation screen must fit without scrolling');
    await assertNoKanji('the reconciliation');
    if (captureSet) {
      await capture('reconciliation');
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
      await assertNoKanji('the safehouse');
      await capture('safehouse-room');
      await click('safehouse-terminal');
      await reconciliation.waitFor();
    }
    const expose = page.getByTestId('safehouse-choice-validate');
    assert.match(await expose.textContent(), values.uk ? /Зафіксувати розбіжність і викрити/u : /Log discrepancy and expose/);
    await expose.click();
    await page.locator('[data-testid="level0-ending"][data-ending="success"]').waitFor();
    assert.equal(await page.getByTestId('level0-hud-george').count(), 0, 'George\'s street toast must hide under the ending');
    await checkImage(page.getByTestId('level0-ending-george').locator('img[src*="george.png"]'), 256);
    const witness = page.getByTestId('level0-ending-witness');
    await witness.waitFor();
    assert.match(await witness.innerText(), values.uk ? /орієнтування|Жоден свідок/iu : /unidentified male|No witness/i);
    assert.equal(await page.getByTestId('level0-ending-line').textContent(), values.uk
      ? 'Партія 041 у Ліри. Склад засвідчив її знищення. Із завтрашнього дня кожна видача потребує другого підпису.'
      : 'Lira has lot 041. The warehouse certified its destruction. Starting tomorrow, it takes two signatures to release a shipment.');
    const finalOperation = await page.evaluate(() => window.__level0Scene.model.operation);
    assert.equal(finalOperation.route, service ? 'service' : 'public');
    const expectedName = { public: 'signed_in', 'public-wipe': 'wiped_clean', 'public-trace': 'traced_to_ban', service: 'unused' }[route];
    assert.equal(finalOperation.borrowedNameState, expectedName);
    const banLine = service
      ? ["Ban's name never went in the gate log for this lot. He keeps his next delivery.", "У журналі поста немає підпису Бана за цю партію. Наступна доставка за ним."]
      : route === 'public-trace'
        ? ["Ban's next delivery has been reassigned. They have the footage and his name.", "Наступну доставку Бана віддали іншому. У них є відео та його ім'я."]
        : ["Ban's name is in the gate log. His next delivery is still on the board.", "Ім'я Бана є в журналі поста. Наступна доставка досі за ним."];
    assert.equal(await page.getByTestId('level0-ending-ban').textContent(), banLine[values.uk ? 1 : 0]);
    if (captureSet) await capture('ending-success');
    await assertNoKanji('the ending');
    at('restart at the first consultation');
    await click('level0-ending-end');
    await click('level0-restart-attempt-menu');
    await page.waitForFunction(() => window.__level0Scene?.model.operation.route === 'unentered' &&
      !window.__level0Scene.runtime.isMovementPaused());
    const restored = await page.evaluate(() => window.__level0Scene.runtime.getRun());
    assert.equal(restored.hidzuEpisode.operation.borrowedNameState, 'unused');
    assert.equal(await page.getByTestId('level0-identity').count(), 0);
    assert.deepEqual(restored.contacts, baseline.contacts);
    assert.deepEqual(restored.player.position, baseline.player.position);
    assert.equal(restored.paranoia, baseline.paranoia);
    assert.ok(Math.abs(restored.worldClock.currentMinute - baseline.createdAtWorldMinute) < 1);
    assert.deepEqual(errors, []);
    console.log(route, 'PASS', values.size, 'DPR', deviceScaleFactor, values.uk ? 'UK' : 'EN', '(0 console errors, 0 page errors)');
  } catch (error) {
    const state = await page.evaluate(() => {
      const scene = window.__level0Scene;
      return {
        paused: scene?.runtime.getRun()?.worldClock.pauseOwners,
        destination: scene?.destination,
        position: scene?.model.position,
        feedback: scene?.model.feedback,
        phase: scene?.model.phase, suspicion: scene?.model.suspicion, elapsed: scene?.model.elapsed,
        name: scene?.model.operation.borrowedNameState, paranoia: scene?.runtime.getRun()?.paranoia,
        node: scene?.model.operation?.node,
        buttons: Array.from(document.querySelectorAll('button')).filter(b => b.offsetWidth).map(b => b.dataset.testid),
      };
    }).catch(() => null);
    if (proofDir) {
      await mkdir(proofDir, { recursive: true });
      await page.screenshot({ path: join(proofDir, 'failure-' + route + '-' + values.size + '-' + (values.uk ? 'uk' : 'en') + '.jpg') });
    }
    throw new Error(route + ' / ' + step + ': ' + error.stack + '\n' + JSON.stringify({ state, errors }));
  } finally {
    await context.close();
  }
}

const browser = await chromium.launch({
  channel: 'chromium',
  args: ['--disable-audio-output', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'],
});
try {
  for (const route of values.route === 'both' ? ['public', 'service', 'public-wipe', 'public-trace'] : [values.route]) {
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
