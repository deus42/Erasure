jest.mock('phaser', () => ({ __esModule: true, default: { GameObjects: { Container: class {} } } }));
import { parsePrompt, resolveLabelOverlaps, WORLD_LABEL_COLOR, type LabelBox } from '../worldLabels';
import { CIVIC_STATUS_COPY, civicDisplayLines } from '../civicDisplayCopy';
import { ensureGeorgeOrbTexture, georgeOrbScale, GEORGE_ORB_TEXTURE } from '../georgeOrbTexture';
import { createInitialLevel0RunState } from '../../runtime/safehouse';
import { createHidzuOperation, syncOperation } from '../../episode/hidzuOperation';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const box = (x: number, y: number, width = 100, height = 20) => {
  const label = {
    x,
    y,
    setY: (next: number) => { label.y = next; },
    occupiedBox: (): LabelBox => ({ left: label.x - width / 2, right: label.x + width / 2, top: label.y - height / 2, bottom: label.y + height / 2 }),
  };
  return label;
};

describe('world labels (V3)', () => {
  it('splits a one-key action prompt and keeps countdowns whole', () => {
    expect(parsePrompt('E · Talk')).toEqual({ key: 'E', text: 'Talk' });
    expect(parsePrompt('E · Сховок / термінал')).toEqual({ key: 'E', text: 'Сховок / термінал' });
    expect(parsePrompt('Latch: 5s · E — cancel')).toEqual({ key: null, text: 'Latch: 5s · E — cancel' });
    expect(parsePrompt('Guard attention: 40%')).toEqual({ key: null, text: 'Guard attention: 40%' });
  });

  it('lifts a later label clear of an earlier one and leaves separate labels alone', () => {
    const prompt = box(0, 0);
    const name = box(30, 10);
    const far = box(400, 0);
    resolveLabelOverlaps([prompt, name, far], 2);
    expect(prompt.y).toBe(0);
    expect(name.occupiedBox().bottom).toBeLessThanOrEqual(prompt.occupiedBox().top - 2);
    expect(far.y).toBe(0);
  });

  it('keeps lifting through a stack until the label is clear', () => {
    const a = box(0, 0);
    const b = box(0, -22);
    const c = box(0, 0);
    resolveLabelOverlaps([a, b, c], 2);
    const boxes = [a, b, c].map((label) => label.occupiedBox());
    expect(boxes[2].bottom).toBeLessThanOrEqual(Math.min(boxes[0].top, boxes[1].top) - 2);
  });

  it('drops a label below its obstacle when lifting would push it into the HUD band', () => {
    const display = box(0, 40, 100, 40);
    const place = box(0, 40);
    resolveLabelOverlaps([display, place], 2, 0);
    expect(display.y).toBe(40);
    expect(place.occupiedBox().top).toBeGreaterThanOrEqual(display.occupiedBox().bottom + 2);
  });

  it('writes scene colours only as the V1/V2 token values', () => {
    const tokens = readFileSync(resolve(__dirname, '../../../../styles/level0-tokens.css'), 'utf8');
    for (const value of [WORLD_LABEL_COLOR.text, WORLD_LABEL_COLOR.muted, WORLD_LABEL_COLOR.amber, WORLD_LABEL_COLOR.george]) {
      expect(tokens).toContain(value);
    }
  });

  it('draws George’s orb texture once from the v9 shapes, with room for its glow', () => {
    const ctx = new Proxy({} as Record<string, unknown>, { get: (target, key) => target[key as string] ?? (target[key as string] = jest.fn()), set: (target, key, value) => { target[key as string] = value; return true; } });
    const getContext = jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as unknown as CanvasRenderingContext2D);
    (globalThis as unknown as { Path2D: unknown }).Path2D = class { constructor(public d: string) {} };
    const textures = { exists: jest.fn(() => false), addCanvas: jest.fn() };
    const scene = { textures } as unknown as Parameters<typeof ensureGeorgeOrbTexture>[0];
    expect(ensureGeorgeOrbTexture(scene)).toBe(GEORGE_ORB_TEXTURE);
    const [key, canvas] = textures.addCanvas.mock.calls[0] as [string, HTMLCanvasElement];
    expect(key).toBe(GEORGE_ORB_TEXTURE);
    expect([canvas.width, canvas.height]).toEqual([160, 160]);
    expect(ctx.shadowColor).toBe(WORLD_LABEL_COLOR.orbGlow);
    expect(ctx.strokeStyle).toBe(WORLD_LABEL_COLOR.george);
    textures.exists.mockReturnValue(true);
    ensureGeorgeOrbTexture(scene);
    expect(textures.addCanvas).toHaveBeenCalledTimes(1);
    getContext.mockRestore();
  });

  it('shows George’s orb at 30 CSS pixels for any pixel ratio and zoom', () => {
    expect(georgeOrbScale(1, 1) * 128).toBeCloseTo(30, 10);
    expect(georgeOrbScale(2, 2.4) * 128 * 2.4 / 2).toBeCloseTo(30, 10);
  });
});

describe('civic displays (V3)', () => {
  const run = () => syncOperation(createInitialLevel0RunState('displays', 'cover.neighbor'), createHidzuOperation());

  it('adds the Japanese status line in both languages', () => {
    const state = run();
    expect(civicDisplayLines(0, state, false)).toEqual(['TRANSIT · 18:30', 'Evening services', '夜間運行中']);
    expect(civicDisplayLines(0, state, true)).toEqual(['ТРАНЗИТ · 18:30', 'Вечірні рейси', '夜間運行中']);
    expect(civicDisplayLines(1, state, false)).toEqual(['VERIFICATION', 'Deliveries until 22:00', '配送受付は22時まで']);
    expect(civicDisplayLines(2, state, true)[0]).toBe('HIDZU · ЛОГІСТИКА');
  });

  it('switches the transit and verification displays with the evening', () => {
    const late = run();
    late.worldClock.currentMinute = 23 * 60 + 30;
    late.worldClock.curfewActive = true;
    expect(civicDisplayLines(0, late, false).slice(1)).toEqual(['Final service', '最終便']);
    expect(civicDisplayLines(1, late, true).slice(1)).toEqual(['Зачинено о 22:00', '22時に受付終了']);
  });

  it('has a Japanese line for every status', () => {
    for (const copy of Object.values(CIVIC_STATUS_COPY)) {
      expect(copy.ja).toMatch(/[぀-ヿ一-龯]/);
      expect(copy.en).not.toBe(copy.uk);
    }
  });
});
