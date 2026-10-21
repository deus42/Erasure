import type Phaser from 'phaser';
import { WORLD_LABEL_COLOR } from './worldLabels';

/*
 * Block 1, V3: George's world orb, drawn from the v9 orb SVG
 * (frames/v9/ui-mockup-v9.html, class "worb") with its cyan glow.
 */
export const GEORGE_ORB_TEXTURE = 'george:orb';
/** The orb's own diameter in texture pixels (64 SVG units drawn at 2x). */
export const GEORGE_ORB_SIZE = 128;
/** On-screen diameter in CSS pixels. */
export const GEORGE_ORB_SCREEN_PX = 30;
/** Float: 0 → −5 → 0 CSS pixels over 3000 ms. */
export const GEORGE_ORB_FLOAT_PX = 5;
export const GEORGE_ORB_FLOAT_MS = 3000;

const SVG_SCALE = GEORGE_ORB_SIZE / 64;
const MARGIN = 8 * SVG_SCALE;

/** Adds the orb texture once; returns its key. */
export const ensureGeorgeOrbTexture = (scene: Phaser.Scene): string => {
  if (scene.textures.exists(GEORGE_ORB_TEXTURE)) return GEORGE_ORB_TEXTURE;
  const size = GEORGE_ORB_SIZE + MARGIN * 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return GEORGE_ORB_TEXTURE;
  ctx.translate(MARGIN, MARGIN);
  ctx.scale(SVG_SCALE, SVG_SCALE);
  const orb = WORLD_LABEL_COLOR.george;
  // drop-shadow(0 0 7px) around the disk.
  ctx.save();
  ctx.shadowColor = WORLD_LABEL_COLOR.orbGlow;
  ctx.shadowBlur = 7 * SVG_SCALE;
  ctx.fillStyle = WORLD_LABEL_COLOR.orbDisk;
  ctx.beginPath();
  ctx.arc(32, 32, 32, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = WORLD_LABEL_COLOR.orbFacet;
  ctx.fill(new Path2D('M32 16 L46 24 L32 32 L18 24 Z'));
  ctx.strokeStyle = orb;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(32, 32, 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(32, 32, 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.stroke(new Path2D('M32 22 V26 M32 38 V42 M22 32 H26 M38 32 H42'));
  ctx.fillStyle = orb;
  ctx.beginPath();
  ctx.arc(32, 32, 2, 0, Math.PI * 2);
  ctx.fill();
  scene.textures.addCanvas(GEORGE_ORB_TEXTURE, canvas);
  return GEORGE_ORB_TEXTURE;
};

/** Scale that shows the orb at 30 CSS pixels for a device pixel ratio and camera zoom. */
export const georgeOrbScale = (dpr: number, zoom: number): number =>
  (GEORGE_ORB_SCREEN_PX / GEORGE_ORB_SIZE) * (dpr / zoom);
