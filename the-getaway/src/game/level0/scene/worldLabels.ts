import Phaser from 'phaser';

/** Canvas equivalents of the editorial HUD tokens in styles/level0-tokens.css. */
export const WORLD_LABEL_COLOR = {
  text: '#ece6d8', // --ui-text
  muted: '#8b8579', // --ui-muted
  amber: '#d99b4e', // --ui-amber
  george: '#67c3d6', // --ui-george
  background: 0x07080b, // --ink-void
  backgroundAlpha: 0.76, // translucent callouts over the street (H3B-observation)
  line: 0xece6d8, // --ui-line
  lineAlpha: 0.14,
  amberLine: 0xd99b4e, // --ui-amber-line
  amberLineAlpha: 0.34,
  glass: 0x080a0e, // --ui-glass
  glassAlpha: 0.84,
  heroRing: 0xece6d8, // --ui-text at .35
  heroRingAlpha: 0.35,
  orbDisk: '#07080b', // --ui-bg
  orbFacet: 'rgba(236,230,216,0.14)', // --ui-chip-off
  orbGlow: 'rgba(103,195,214,0.75)', // --ui-george
} as const;

export const WORLD_FONT_MONO = '"IBM Plex Mono", ui-monospace, Menlo, monospace';
export const WORLD_FONT_SANS = '"Onest", -apple-system, "Helvetica Neue", Arial, sans-serif';

/** Fonts the canvas waits for before the game starts, so labels never draw in a fallback face. */
export const WORLD_FONT_LOADS: ReadonlyArray<[font: string, text: string]> = [
  ['400 14px "IBM Plex Mono"', 'AЖ'],
  ['500 14px "IBM Plex Mono"', 'AЖ'],
  ['400 16px "Onest"', 'AЖ'],
];

export const loadWorldFonts = async (timeoutMs = 3000): Promise<void> => {
  if (typeof document === 'undefined' || !document.fonts?.load) return;
  const loads = Promise.all(WORLD_FONT_LOADS.map(([font, text]) => document.fonts.load(font, text).catch(() => [])));
  await Promise.race([loads, new Promise((resolve) => setTimeout(resolve, timeoutMs))]);
};

/** Device pixel ratio the game renders at (V3 §4). */
export const worldDevicePixelRatio = (): number =>
  Math.min(typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1, 2);

/** Splits "E · Talk" into a key box and its text; countdown lines stay whole. */
export const parsePrompt = (label: string): { key: string | null; text: string } => {
  const match = /^([A-Z0-9]) · (.+)$/.exec(label);
  return match ? { key: match[1], text: match[2] } : { key: null, text: label };
};

export interface LabelBox { left: number; right: number; top: number; bottom: number }

/** Anything that can be lifted out of another label's way. */
export interface StackableLabel {
  y: number;
  occupiedBox(): LabelBox;
  setY(y: number): unknown;
}

const overlaps = (a: LabelBox, b: LabelBox, gap: number): boolean =>
  a.left < b.right + gap && a.right > b.left - gap && a.top < b.bottom + gap && a.bottom > b.top - gap;

/**
 * Labels keep a constant screen size while the world zooms, so at overview they
 * can meet. Earlier labels stay put; each later one lifts above whatever it
 * touches, or drops below it when lifting would cross `minTop` (the HUD band).
 */
export const resolveLabelOverlaps = (labels: readonly StackableLabel[], gap: number, minTop = -Infinity): void => {
  const placed: LabelBox[] = [];
  for (const label of labels) {
    const startY = label.y;
    let downward = false;
    for (let attempt = 0; attempt < 12; attempt++) {
      const box = label.occupiedBox();
      const hit = placed.find((other) => overlaps(box, other, gap));
      if (!hit) break;
      if (!downward && box.top - (box.bottom - hit.top) - gap < minTop) {
        downward = true;
        label.setY(startY);
        continue;
      }
      label.setY(downward ? label.y + (hit.bottom - box.top) + gap : label.y - (box.bottom - hit.top) - gap);
    }
    placed.push(label.occupiedBox());
  }
};

/** Plain labels turn amber with a chevron when they mark the current step's target. */
export type WorldLabelKind = 'plain' | 'prompt' | 'display' | 'registry' | 'node';
export type RegistryTone = 'valid' | 'empty' | 'revoked';
const REGISTRY_INK = {
  valid: { border: 0x67c3d6, text: '#c9c2b2' },
  empty: { border: 0xece6d8, text: WORLD_LABEL_COLOR.text },
  revoked: { border: 0xd94e43, text: '#f2b7b2' },
} as const;

const PAD_X = 10;
const PAD_Y = 5;
const RADIUS = 2;
const KEY_GAP = 8;
const KEY_PAD_X = 5;
const KEY_PAD_Y = 3;
const DISPLAY_LINE_GAP = 4;
const CHEVRON = { width: 18, height: 12, gap: 6, line: 2.4 } as const;

/**
 * A label anchored at its bottom centre. Its size is in CSS pixels; the scene
 * sets the scale to dpr / camera.zoom so it stays 14 CSS pixels at any zoom.
 */
export class WorldLabel extends Phaser.GameObjects.Container {
  readonly kind: WorldLabelKind;
  private readonly box: Phaser.GameObjects.Graphics;
  private readonly lines: Phaser.GameObjects.Text[];
  private readonly key: Phaser.GameObjects.Text | null;
  private readonly chevron: Phaser.GameObjects.Graphics | null;
  private readonly suffix: Phaser.GameObjects.Text | null;
  private lensDisplay = false;
  private content = '';
  private target = false;
  private markerOnly = false;
  private boxWidth = 0;
  private boxHeight = 0;

  constructor(scene: Phaser.Scene, kind: WorldLabelKind, resolution: number, private readonly tone: RegistryTone = 'valid') {
    super(scene, 0, 0);
    this.kind = kind;
    this.box = scene.add.graphics();
    const text = (style: Phaser.Types.GameObjects.Text.TextStyle) =>
      scene.add.text(0, 0, '', { resolution, ...style }).setOrigin(0, 0);
    if (kind === 'display') {
      this.lines = [
        text({ fontFamily: WORLD_FONT_MONO, fontSize: '14px', fontStyle: '500', color: WORLD_LABEL_COLOR.george }).setLetterSpacing(1.4),
        text({ fontFamily: WORLD_FONT_MONO, fontSize: '14px', fontStyle: '500', color: WORLD_LABEL_COLOR.text }),
      ];
    } else if (kind === 'registry' || kind === 'node') {
      this.lines = [text({
        fontFamily: WORLD_FONT_MONO, fontSize: kind === 'registry' ? '13px' : '12px',
        color: kind === 'node' ? WORLD_LABEL_COLOR.george : REGISTRY_INK[tone].text,
        stroke: '#07080b', strokeThickness: 2,
      })];
    } else {
      this.lines = [text({ fontFamily: WORLD_FONT_MONO, fontSize: '14px', fontStyle: '500', color: WORLD_LABEL_COLOR.text })];
    }
    this.key = kind === 'prompt'
      ? text({ fontFamily: WORLD_FONT_MONO, fontSize: '11px', fontStyle: '500', color: WORLD_LABEL_COLOR.muted })
      : null;
    this.chevron = kind === 'plain' ? scene.add.graphics() : null;
    this.suffix = tone === 'empty'
      ? text({ fontFamily: WORLD_FONT_MONO, fontSize: '12px', color: WORLD_LABEL_COLOR.amber }).setVisible(false)
      : null;
    this.add([this.box, ...(this.chevron ? [this.chevron] : []), ...(this.key ? [this.key] : []), ...this.lines]);
    if (this.suffix) this.add(this.suffix);
    scene.add.existing(this);
  }

  /**
   * Display labels pair a header with one localized status line.
   * `markerOnly` draws a distant target as its amber chevron alone, with no text box.
   */
  setLabel(content: string | readonly string[], target = false, markerOnly = false): this {
    const joined = typeof content === 'string' ? content : content.join('\n');
    const chevronOnly = markerOnly && target && this.kind === 'plain';
    if (joined === this.content && target === this.target && chevronOnly === this.markerOnly) return this;
    this.content = joined;
    this.target = target;
    this.markerOnly = chevronOnly;
    if (this.kind === 'display') {
      const lines = typeof content === 'string' ? content.split('\n') : content;
      this.lines.forEach((line, index) => line.setText(lines[index] ?? '').setVisible(Boolean(lines[index])));
    } else if (this.kind === 'prompt') {
      const { key, text } = parsePrompt(joined);
      this.key!.setText(key ?? '').setVisible(Boolean(key));
      this.lines[0].setText(text);
    } else if (this.kind === 'registry' || this.kind === 'node') {
      this.lines[0].setText(joined);
    } else {
      this.lines[0].setText(joined).setColor(target ? WORLD_LABEL_COLOR.amber : WORLD_LABEL_COLOR.text);
    }
    this.layout();
    return this;
  }

  setSuffix(value: string): this {
    if (this.suffix && this.suffix.text !== value) {
      this.suffix.setText(value).setVisible(Boolean(value));
      this.layout();
    }
    return this;
  }

  setLensDisplay(active: boolean): this {
    if (this.lensDisplay !== active) {
      this.lensDisplay = active;
      this.layout();
    }
    return this;
  }

  /** Places the label's bottom centre at a world point. */
  placeAt(x: number, bottomY: number): this {
    return this.setPosition(x, bottomY - (this.boxHeight / 2) * this.scaleY);
  }

  get labelWidth(): number { return this.boxWidth; }
  get labelHeight(): number { return this.boxHeight; }

  /** World-space rectangle of the label box (the chevron is not part of it). */
  boxBounds(): Phaser.Geom.Rectangle {
    const width = this.boxWidth * this.scaleX;
    const height = this.boxHeight * this.scaleY;
    return new Phaser.Geom.Rectangle(this.x - width / 2, this.y - height / 2, width, height);
  }

  /** Box plus the target chevron above it, for keeping labels apart. */
  occupiedBox(): LabelBox {
    const width = this.boxWidth * this.scaleX;
    const height = this.boxHeight * this.scaleY;
    const chevron = this.target && this.kind === 'plain' && !this.markerOnly ? (CHEVRON.height + CHEVRON.gap) * this.scaleY : 0;
    return { left: this.x - width / 2, right: this.x + width / 2, top: this.y - height / 2 - chevron, bottom: this.y + height / 2 };
  }

  private layout(): void {
    if (this.markerOnly) {
      this.layoutChevronOnly();
      return;
    }
    this.lines[0].setVisible(true);
    let width = 0;
    let height = 0;
    const visibleLines = this.lines.filter((line) => line.visible && line.text);
    if (this.kind === 'display') {
      width = Math.max(...visibleLines.map((line) => line.width), 0);
      height = visibleLines.reduce((sum, line) => sum + line.height, 0) + DISPLAY_LINE_GAP * Math.max(0, visibleLines.length - 1);
    } else {
      width = this.lines[0].width;
      height = this.lines[0].height;
    }
    const keyWidth = this.key?.visible ? this.key.width + KEY_PAD_X * 2 + KEY_GAP : 0;
    const compact = this.kind === 'registry' || this.kind === 'node';
    const padX = compact ? 6 : PAD_X;
    const padY = compact ? 2 : PAD_Y;
    const suffixWidth = this.suffix?.visible ? this.suffix.width + 5 : 0;
    this.boxWidth = Math.ceil(width + keyWidth + suffixWidth + padX * 2);
    this.boxHeight = Math.ceil(height + padY * 2);
    const left = -this.boxWidth / 2;
    const top = -this.boxHeight / 2;

    const border = this.target ? WORLD_LABEL_COLOR.amberLine : WORLD_LABEL_COLOR.line;
    const borderAlpha = this.target ? WORLD_LABEL_COLOR.amberLineAlpha : WORLD_LABEL_COLOR.lineAlpha;
    this.box.clear();
    if (compact || this.lensDisplay) {
      this.drawLensFrame(left, top);
    } else {
      this.box.fillStyle(WORLD_LABEL_COLOR.background, WORLD_LABEL_COLOR.backgroundAlpha)
        .fillRoundedRect(left, top, this.boxWidth, this.boxHeight, RADIUS)
        .lineStyle(1, border, borderAlpha)
        .strokeRoundedRect(left + 0.5, top + 0.5, this.boxWidth - 1, this.boxHeight - 1, RADIUS);
    }

    let x = left + padX;
    if (this.key?.visible) {
      const keyBoxWidth = this.key.width + KEY_PAD_X * 2;
      const keyBoxHeight = this.key.height + KEY_PAD_Y * 2;
      this.box.lineStyle(1, WORLD_LABEL_COLOR.line, 1)
        .strokeRoundedRect(x + 0.5, -keyBoxHeight / 2 + 0.5, keyBoxWidth - 1, keyBoxHeight - 1, RADIUS);
      this.key.setPosition(x + KEY_PAD_X, -this.key.height / 2);
      x += keyBoxWidth + KEY_GAP;
    }
    let y = top + padY;
    for (const line of this.lines) {
      line.setPosition(x, y);
      if (line.visible && line.text) y += line.height + DISPLAY_LINE_GAP;
    }
    if (this.kind !== 'display') this.lines[0].setY(-this.lines[0].height / 2);
    if (this.suffix?.visible) this.suffix.setPosition(x + width + 5, -this.suffix.height / 2);

    this.chevron?.clear();
    if (this.chevron && this.target) {
      const bottom = top - CHEVRON.gap;
      const half = CHEVRON.width / 2;
      this.chevron.lineStyle(CHEVRON.line, Phaser.Display.Color.HexStringToColor(WORLD_LABEL_COLOR.amber).color, 1)
        .beginPath()
        .moveTo(-half + 1, bottom - CHEVRON.height + 1)
        .lineTo(0, bottom - 1)
        .lineTo(half - 1, bottom - CHEVRON.height + 1)
        .strokePath();
    }
    this.setSize(this.boxWidth, this.boxHeight);
    if (this.input?.hitArea instanceof Phaser.Geom.Rectangle) this.input.hitArea.setTo(0, 0, this.boxWidth, this.boxHeight);
  }

  private drawLensFrame(left: number, top: number): void {
    const right = -left, bottom = -top;
    this.box.fillStyle(WORLD_LABEL_COLOR.background, this.kind === 'display' ? 0.64 : 0.48)
      .fillRect(left, top, this.boxWidth, this.boxHeight);
    if (this.kind === 'node') return;
    this.box.lineStyle(1, REGISTRY_INK[this.tone].border, 0.85);
    if (this.tone === 'revoked') {
      for (let x = left; x < right; x += 8) {
        this.box.lineBetween(x, top, Math.min(x + 4, right), top)
          .lineBetween(x, bottom, Math.min(x + 4, right), bottom);
      }
      this.box.lineBetween(left, top, left, bottom).lineBetween(right, top, right, bottom);
    } else if (this.lensDisplay || this.tone === 'empty') {
      for (const side of [-1, 1]) {
        for (const edge of [-1, 1]) {
          const x = side * right, y = edge * bottom;
          this.box.lineBetween(x, y, x - side * 7, y).lineBetween(x, y, x, y - edge * 5);
        }
      }
    } else {
      this.box.strokeRect(left, top, this.boxWidth, this.boxHeight);
    }
  }

  /** A distant target: the chevron fills the whole label, so it stays clickable and stackable. */
  private layoutChevronOnly(): void {
    this.lines[0].setVisible(false);
    this.box.clear();
    this.boxWidth = CHEVRON.width;
    this.boxHeight = CHEVRON.height;
    const half = CHEVRON.width / 2;
    const bottom = CHEVRON.height / 2;
    this.chevron!.clear()
      .lineStyle(CHEVRON.line, Phaser.Display.Color.HexStringToColor(WORLD_LABEL_COLOR.amber).color, 1)
      .beginPath()
      .moveTo(-half + 1, bottom - CHEVRON.height + 1)
      .lineTo(0, bottom - 1)
      .lineTo(half - 1, bottom - CHEVRON.height + 1)
      .strokePath();
    this.setSize(this.boxWidth, this.boxHeight);
    if (this.input?.hitArea instanceof Phaser.Geom.Rectangle) this.input.hitArea.setTo(0, 0, this.boxWidth, this.boxHeight);
  }
}

const CUE_PAD_X = 20;
const CUE_PAD_Y = 13;
const CUE_RADIUS = 2;

/** George's short street cue, anchored at its top centre. */
export class WorldCue extends Phaser.GameObjects.Container {
  private readonly box: Phaser.GameObjects.Graphics;
  private readonly text: Phaser.GameObjects.Text;
  private message = '';
  private wrapWidth = 580;

  constructor(scene: Phaser.Scene, resolution: number) {
    super(scene, 0, 0);
    this.box = scene.add.graphics();
    this.text = scene.add.text(0, 0, '', {
      resolution,
      fontFamily: WORLD_FONT_SANS,
      fontSize: '16px',
      color: WORLD_LABEL_COLOR.text,
      wordWrap: { width: this.wrapWidth },
    }).setOrigin(0.5, 0);
    this.add([this.box, this.text]);
    scene.add.existing(this);
  }

  setMessage(message: string): this {
    if (message === this.message) return this;
    this.message = message;
    this.text.setText(message);
    this.layout();
    return this;
  }

  /** Wrap width in CSS pixels. */
  setWrapWidth(width: number): this {
    if (width === this.wrapWidth) return this;
    this.wrapWidth = width;
    this.text.setWordWrapWidth(width);
    this.layout();
    return this;
  }

  private layout(): void {
    const width = Math.ceil(this.text.width + CUE_PAD_X * 2);
    const height = Math.ceil(this.text.height + CUE_PAD_Y * 2);
    this.text.setPosition(0, CUE_PAD_Y);
    this.box.clear()
      .fillStyle(WORLD_LABEL_COLOR.glass, WORLD_LABEL_COLOR.glassAlpha)
      .fillRoundedRect(-width / 2, 0, width, height, CUE_RADIUS)
      .lineStyle(1, WORLD_LABEL_COLOR.line, WORLD_LABEL_COLOR.lineAlpha)
      .strokeRoundedRect(-width / 2 + 0.5, 0.5, width - 1, height - 1, CUE_RADIUS);
  }
}
