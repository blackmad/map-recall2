/**
 * The blue enamel street sign, drawn on a canvas: the corner signs of a delivery round and of a junction call. The
 * overlay's own (overlay/StreetSign.tsx, css/ui.css) is the same sign in HTML; keep the two alike.
 *
 * Blue enamel means a place name and only that. After the real ones (2026-12-24): a plain plate with rounded corners
 * and no line round it, open capitals of a regular weight. The geometry is separate from the drawing so that it can be
 * tested without a canvas.
 */
import { enamelTheme } from './hudTheme.ts';

export interface EnamelSignLayout {
  x: number;
  y: number;
  width: number;
  height: number;
  /** Text baseline. */
  baseline: number;
  fontSize: number;
  text: string;
  radius: number;
}

export interface TextMeasure { (text: string, font: string): number }

/** The sign's font at a size. */
export function enamelSignFont(size: number, family: string = enamelTheme.fontSign): string {
  return `500 condensed ${size}px ${family}`;
}

/**
 * Lay a sign out at (x, top) holding `text` in capitals, no wider than `maxWidth`. The sign is sized to its text; a
 * long name steps the type down to `minFontSize`, then is ellipsised.
 */
export function enamelSignLayout(
  measure: TextMeasure,
  opts: { x: number; top: number; height: number; maxWidth: number; text: string; family?: string; minFontSize?: number },
): EnamelSignLayout {
  const { x, top, height } = opts;
  const family = opts.family ?? enamelTheme.fontSign;
  const padX = Math.round(height * 0.38);
  const maxFont = Math.round(height * 0.68);
  const minFont = Math.min(maxFont, opts.minFontSize ?? Math.round(height * 0.5));
  let text = String(opts.text || '').toLocaleUpperCase('nl');
  const room = Math.max(10, opts.maxWidth - padX * 2);
  let size = maxFont;
  while (size > minFont && measure(text, enamelSignFont(size, family)) > room) size -= 1;
  if (measure(text, enamelSignFont(size, family)) > room) {
    let cut = text;
    while (cut.length > 1 && measure(`${cut}…`, enamelSignFont(size, family)) > room) cut = cut.slice(0, -1);
    text = `${cut.trimEnd()}…`;
  }
  const width = Math.min(opts.maxWidth, Math.ceil(measure(text, enamelSignFont(size, family)) + padX * 2));
  return {
    x, y: top, width, height,
    // Capitals are 0.7 of the type size.
    baseline: Math.round(top + height / 2 + size * 0.35),
    fontSize: size,
    text,
    radius: Math.max(3, Math.round(height * 0.17)),
  };
}

function roundedPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

/** Draw a laid-out sign. Leaves the context as it found it. */
export function drawEnamelSign(ctx: CanvasRenderingContext2D, layout: EnamelSignLayout, family: string = enamelTheme.fontSign): void {
  const { x, y, width: w, height: h, radius } = layout;
  ctx.save();
  ctx.shadowColor = 'rgba(31,28,23,0.4)';
  ctx.shadowBlur = Math.max(2, h * 0.14);
  ctx.shadowOffsetY = Math.max(1, h * 0.06);
  ctx.fillStyle = enamelTheme.enamel;
  roundedPath(ctx, x, y, w, h, radius);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  // A little sky in the enamel, and light on the pressed edge.
  const gloss = ctx.createLinearGradient(0, y, 0, y + h);
  gloss.addColorStop(0, 'rgba(255,255,255,0.06)');
  gloss.addColorStop(0.55, 'rgba(255,255,255,0)');
  ctx.fillStyle = gloss;
  ctx.fill();
  const edge = ctx.createLinearGradient(0, y, 0, y + h);
  edge.addColorStop(0, 'rgba(255,255,255,0.3)');
  edge.addColorStop(0.4, 'rgba(255,255,255,0)');
  edge.addColorStop(0.8, 'rgba(0,0,0,0)');
  edge.addColorStop(1, 'rgba(0,0,0,0.35)');
  ctx.strokeStyle = edge;
  ctx.lineWidth = 1;
  roundedPath(ctx, x + 0.5, y + 0.5, w - 1, h - 1, radius - 0.5);
  ctx.stroke();
  ctx.fillStyle = enamelTheme.ink;
  ctx.font = enamelSignFont(layout.fontSize, family);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(layout.text, x + w / 2, layout.baseline);
  ctx.restore();
}
