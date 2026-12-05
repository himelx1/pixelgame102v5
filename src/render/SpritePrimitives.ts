import { ATLAS_SCALE, HALF_H, HALF_W, TILE_H, TILE_W } from '../config/constants';
import { PALETTE } from './PixelArtPalette';

export type SpriteCanvas = HTMLCanvasElement;

export function makeCanvas(
  w: number,
  h: number,
  scale = ATLAS_SCALE
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  if (scale !== 1) {
    ctx.scale(scale, scale);
  }
  return { canvas, ctx };
}

/** Draws a crisp rectangle snapped onto the 0.5-logical-unit (1px @ 2x atlas) pixel grid */
export function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
): void {
  ctx.fillStyle = color;
  ctx.fillRect(
    Math.round(x * 2) * 0.5,
    Math.round(y * 2) * 0.5,
    Math.max(0.5, Math.round(w * 2) * 0.5),
    Math.max(0.5, Math.round(h * 2) * 0.5)
  );
}

export function fillOval(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string,
  step = 0.5
): void {
  ctx.fillStyle = color;
  for (let dy = -Math.ceil(ry); dy <= Math.ceil(ry); dy += step) {
    for (let dx = -Math.ceil(rx); dx <= Math.ceil(rx); dx += step) {
      const n = (dx * dx) / Math.max(0.5, rx * rx) + (dy * dy) / Math.max(0.5, ry * ry);
      if (n <= 1) {
        ctx.fillRect(Math.round((cx + dx) * 2) * 0.5, Math.round((cy + dy) * 2) * 0.5, step, step);
      }
    }
  }
}

export function drawScallopedCluster(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  outline: string,
  shadow: string,
  mid: string,
  light: string,
  highlight?: string
): void {
  fillOval(ctx, cx, cy + 0.8, rx + 1.2, ry + 1.0, outline, 0.5);
  fillOval(ctx, cx, cy, rx, ry, shadow, 0.5);
  fillOval(ctx, cx - rx * 0.08, cy - ry * 0.14, rx * 0.88, ry * 0.84, mid, 0.5);
  fillOval(ctx, cx - rx * 0.2, cy - ry * 0.28, rx * 0.56, ry * 0.5, light, 0.5);
  if (highlight) {
    fillOval(
      ctx,
      cx - rx * 0.26,
      cy - ry * 0.36,
      Math.max(1.5, rx * 0.28),
      Math.max(1.5, ry * 0.22),
      highlight,
      0.5
    );
  }
}

export function drawFlaredTrunk(
  ctx: CanvasRenderingContext2D,
  cx: number,
  groundY: number,
  trunkW: number,
  trunkH: number,
  dark: string,
  mid: string,
  light: string,
  damageStage: number
): void {
  const hw = Math.max(3, Math.floor(trunkW * 0.5));
  px(ctx, cx - hw - 1, groundY - trunkH, hw * 2 + 2, trunkH - 2, PALETTE.outlineDark);
  px(ctx, cx - hw - 5.5, groundY - 6, hw * 2 + 11, 6, PALETTE.outlineDark);
  px(ctx, cx - hw - 4.5, groundY - 5, 4.5, 5, dark);
  px(ctx, cx + hw, groundY - 5, 4.5, 5, dark);
  px(ctx, cx - hw - 1, groundY - 3, hw * 2 + 2, 4, mid);

  px(ctx, cx - hw, groundY - trunkH, hw * 2, trunkH - 2, dark);
  px(ctx, cx - hw + 1, groundY - trunkH, Math.max(2, hw * 1.15), trunkH - 2, mid);
  px(ctx, cx - hw + 1.5, groundY - trunkH + 2, Math.max(1, hw * 0.65), trunkH - 4.5, light);

  px(ctx, cx - 1, groundY - trunkH * 0.62, 1.5, 3, dark);
  px(ctx, cx + 1, groundY - trunkH * 0.36, 1.5, 2.5, dark);

  if (damageStage >= 1) px(ctx, cx - hw, groundY - 12, hw + 1, 3, '#e3be8a');
  if (damageStage >= 2) px(ctx, cx - 1, groundY - 16, hw + 2, 4, '#f0d4a8');
  if (damageStage >= 3) px(ctx, cx - hw + 1, groundY - 13, hw * 2 - 2, 4, '#1b1410');
}

export function isoDiamond(
  ctx: CanvasRenderingContext2D,
  topColor: string,
  leftSide: string,
  rightSide: string,
  outlineColor: string,
  depth = 8
): void {
  if (depth > 0) {
    ctx.fillStyle = leftSide;
    ctx.beginPath();
    ctx.moveTo(0, HALF_H);
    ctx.lineTo(HALF_W, TILE_H);
    ctx.lineTo(HALF_W, TILE_H + depth);
    ctx.lineTo(0, HALF_H + depth);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = rightSide;
    ctx.beginPath();
    ctx.moveTo(HALF_W, TILE_H);
    ctx.lineTo(TILE_W, HALF_H);
    ctx.lineTo(TILE_W, HALF_H + depth);
    ctx.lineTo(HALF_W, TILE_H + depth);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = topColor;
  ctx.beginPath();
  ctx.moveTo(HALF_W, 0);
  ctx.lineTo(TILE_W, HALF_H);
  ctx.lineTo(HALF_W, TILE_H);
  ctx.lineTo(0, HALF_H);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = outlineColor;
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.moveTo(HALF_W, 0.4);
  ctx.lineTo(TILE_W - 0.4, HALF_H);
  ctx.lineTo(HALF_W, TILE_H - 0.4);
  ctx.lineTo(0.4, HALF_H);
  ctx.closePath();
  ctx.stroke();
}

export function isInsideIsoDiamond(x: number, y: number): boolean {
  const dx = Math.abs(x - HALF_W) / HALF_W;
  const dy = Math.abs(y - HALF_H) / HALF_H;
  return dx + dy <= 0.985;
}
