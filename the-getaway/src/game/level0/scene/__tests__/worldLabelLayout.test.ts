// Layout of WorldLabel and WorldCue on a minimal Phaser stand-in: text is 8 px per character, 17 px high.
jest.mock('phaser', () => {
  class Container {
    x = 0; y = 0; scaleX = 1; scaleY = 1; width = 0; height = 0; visible = true;
    input: { hitArea: { setTo: jest.Mock } } | null = null;
    children: unknown[] = [];
    constructor(public scene: unknown, x: number, y: number) { this.x = x; this.y = y; }
    add(items: unknown[]) { this.children.push(...items); return this; }
    setSize(width: number, height: number) { this.width = width; this.height = height; return this; }
    setPosition(x: number, y: number) { this.x = x; this.y = y; return this; }
    setScale(scale: number) { this.scaleX = scale; this.scaleY = scale; return this; }
  }
  class Rectangle {
    constructor(public x: number, public y: number, public width: number, public height: number) {}
    setTo(x: number, y: number, width: number, height: number) { Object.assign(this, { x, y, width, height }); return this; }
  }
  return {
    __esModule: true,
    default: {
      GameObjects: { Container },
      Geom: { Rectangle },
      Display: { Color: { HexStringToColor: () => ({ color: 0xeaa243 }) } },
    },
  };
});
import Phaser from 'phaser';
import { WorldCue, WorldLabel } from '../worldLabels';

type Stub = Record<string, jest.Mock> & { text: string; width: number; height: number; visible: boolean; x: number; y: number; calls: string[] };

const graphics = (): Stub => {
  const g = { calls: [] as string[] } as unknown as Stub;
  for (const name of ['clear', 'fillStyle', 'fillRoundedRect', 'lineStyle', 'strokeRoundedRect', 'beginPath', 'moveTo', 'lineTo', 'strokePath']) {
    g[name] = jest.fn(() => { g.calls.push(name); return g; });
  }
  return g;
};

const text = (style: { fontSize?: string }): Stub => {
  const t = { text: '', width: 0, height: 0, visible: true, x: 0, y: 0, calls: [] } as unknown as Stub;
  const size = parseInt(style.fontSize ?? '14', 10);
  const measure = () => {
    const lines = t.text.split('\n');
    t.width = Math.max(...lines.map((line) => line.length)) * (size * 0.57);
    t.height = t.text ? lines.length * Math.round(size * 1.2) : 0;
  };
  t.setText = jest.fn((value: string) => { t.text = value; measure(); return t; });
  t.setOrigin = jest.fn(() => t);
  t.setLetterSpacing = jest.fn(() => t);
  t.setColor = jest.fn(() => t);
  t.setVisible = jest.fn((visible: boolean) => { t.visible = visible; return t; });
  t.setPosition = jest.fn((x: number, y: number) => { t.x = x; t.y = y; return t; });
  t.setX = jest.fn((x: number) => { t.x = x; return t; });
  t.setY = jest.fn((y: number) => { t.y = y; return t; });
  t.setWordWrapWidth = jest.fn(() => t);
  return t;
};

const scene = () => {
  const made = { graphics: [] as Stub[], texts: [] as Stub[] };
  return {
    made,
    add: {
      graphics: () => { const g = graphics(); made.graphics.push(g); return g; },
      text: (_x: number, _y: number, _value: string, style: { fontSize?: string }) => { const t = text(style); made.texts.push(t); return t; },
      existing: jest.fn(),
    },
  } as unknown as Phaser.Scene & { made: typeof made };
};

describe('WorldLabel layout (V3)', () => {
  it('sizes a plain label from its text with 10/5 padding and anchors it at the bottom centre', () => {
    const s = scene();
    const label = new WorldLabel(s, 'plain', 2).setLabel('Lira');
    expect(label.labelWidth).toBe(Math.ceil(4 * 14 * 0.57 + 20));
    expect(label.labelHeight).toBe(17 + 10);
    label.setScale(0.5).placeAt(100, 200);
    expect(label.occupiedBox().bottom).toBeCloseTo(200, 10);
    expect(label.boxBounds().width).toBeCloseTo(label.labelWidth * 0.5, 10);
  });

  it('turns amber with a chevron for the step target and reserves room for it', () => {
    const s = scene();
    const label = new WorldLabel(s, 'plain', 1).setLabel('Naila');
    const plainTop = label.occupiedBox().top;
    label.setLabel('Naila', true);
    const chevron = s.made.graphics[1];
    expect(chevron.calls).toContain('strokePath');
    expect(label.occupiedBox().top).toBe(plainTop - 18);
    label.setLabel('Naila', false);
    expect(label.occupiedBox().top).toBe(plainTop);
  });

  it('draws a key box for "E · …" prompts and none for countdowns', () => {
    const s = scene();
    const prompt = new WorldLabel(s, 'prompt', 1).setLabel('E · Talk');
    const [key, body] = [s.made.texts[1], s.made.texts[0]];
    expect(key.text).toBe('E');
    expect(body.text).toBe('Talk');
    const withKey = prompt.labelWidth;
    prompt.setLabel('Latch: 5s · E — cancel');
    expect(key.visible).toBe(false);
    expect(body.text).toBe('Latch: 5s · E — cancel');
    expect(prompt.labelWidth).toBeGreaterThan(withKey);
  });

  it('stacks three display lines with 4 px gaps and keeps the hit area in step with the box', () => {
    const s = scene();
    const display = new WorldLabel(s, 'display', 1);
    display.input = { hitArea: new Phaser.Geom.Rectangle(0, 0, 0, 0) } as unknown as WorldLabel['input'];
    display.setLabel(['TRANSIT · 18:30', 'Evening services', '夜間運行中']);
    expect(display.labelHeight).toBe(17 + 17 + 14 + 8 + 10);
    expect((display.input!.hitArea as Phaser.Geom.Rectangle).height).toBe(display.labelHeight);
    const [first, second, third] = s.made.texts;
    expect(second.y - first.y).toBe(17 + 4);
    expect(third.y - second.y).toBe(17 + 4);
  });

  it('skips a relayout when nothing changed', () => {
    const s = scene();
    const label = new WorldLabel(s, 'plain', 1).setLabel('Safehouse');
    const box = s.made.graphics[0];
    const before = box.clear.mock.calls.length;
    label.setLabel('Safehouse');
    expect(box.clear.mock.calls.length).toBe(before);
  });
});

describe('WorldCue layout (V3)', () => {
  it('wraps to the given CSS width and frames the text with 20/13 padding', () => {
    const s = scene();
    const cue = new WorldCue(s, 2).setMessage('The way is blocked.');
    const body = s.made.texts[0];
    expect(body.y).toBe(13);
    cue.setWrapWidth(400);
    expect(body.setWordWrapWidth).toHaveBeenLastCalledWith(400);
    const box = s.made.graphics[0];
    expect(box.fillRoundedRect).toHaveBeenLastCalledWith(-Math.ceil(body.width + 40) / 2, 0, Math.ceil(body.width + 40), Math.ceil(body.height + 26), 8);
  });
});
