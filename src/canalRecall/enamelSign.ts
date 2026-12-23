/**
 * The blue enamel street sign, drawn on a canvas.
 *
 * "Enamel and paper" (design rethink, 2026-12-17): blue enamel means a place
 * name and only that. The plaque's street name is drawn as a sign whenever it
 * may be shown; while it is the question the slot stays paper ("? ? ?"). A
 * right answer screws the sign on: it drops in a little large, settles, and
 * the two screws turn home. One second, no sound.
 *
 * Pure geometry (`enamelSignLayout`, `signRevealPose`) is separate from the
 * drawing so it can be tested without a canvas.
 */
import { enamelTheme } from './hudTheme.ts';

/** How long the screw-on takes, in milliseconds. */
export const SIGN_REVEAL_MS = 1000;

export interface SignRevealPose {
  /** Sign scale about its centre (1 at rest). */
  scale: number;
  /** 0..1 opacity of the sign. */
  alpha: number;
  /** Screw slot angle in radians; settles at a quarter turn. */
  screwAngle: number;
  /** Whether the reveal is still running (the caller keeps redrawing). */
  running: boolean;
}

const REST: SignRevealPose = { scale: 1, alpha: 1, screwAngle: Math.PI / 4, running: false };

/**
 * The pose of a sign `elapsedMs` after a right answer. Null or negative
 * elapsed, or past the end, is the sign at rest.
 *
 *   0–35 %   drops in from 1.18× and fades up
 *   35–55 %  a small overshoot below 1, back to 1
 *   55–100 % the screws turn a full turn home
 */
export function signRevealPose(elapsedMs: number | null | undefined, reducedMotion = false): SignRevealPose {
  if (elapsedMs == null || !Number.isFinite(elapsedMs) || elapsedMs < 0 || elapsedMs >= SIGN_REVEAL_MS) return REST;
  if (reducedMotion) return { ...REST, running: true };
  const t = elapsedMs / SIGN_REVEAL_MS;
  const ease = (x: number) => 1 - (1 - x) ** 3;
  let scale = 1;
  let alpha = 1;
  if (t < 0.35) {
    const p = ease(t / 0.35);
    scale = 1.18 - 0.22 * p;
    alpha = Math.min(1, 0.15 + p);
  } else if (t < 0.55) {
    const p = (t - 0.35) / 0.2;
    scale = 0.96 + 0.04 * Math.sin(p * Math.PI / 2);
  }
  const screwT = t < 0.55 ? 0 : ease((t - 0.55) / 0.45);
  return { scale, alpha, screwAngle: Math.PI / 4 - (1 - screwT) * Math.PI * 2, running: true };
}

export interface EnamelSignLayout {
  x: number;
  y: number;
  width: number;
  height: number;
  /** Text baseline. */
  baseline: number;
  fontSize: number;
  text: string;
  /** Screw centres, left and right. */
  screws: Array<{ x: number; y: number }>;
  screwRadius: number;
  radius: number;
  /** Inset of the white border line. */
  inset: number;
}

export interface TextMeasure { (text: string, font: string): number }

/** The sign's font at a size. Condensed capitals: the street-sign voice. */
export function enamelSignFont(size: number, family: string = enamelTheme.fontPlaque): string {
  return `700 ${size}px ${family}`;
}

/**
 * Lay a sign out at (x, top) holding `text` in capitals, no wider than
 * `maxWidth`. The sign is sized to its text; a long name steps the type down
 * to `minFontSize`, then is ellipsised.
 */
export function enamelSignLayout(
  measure: TextMeasure,
  opts: { x: number; top: number; height: number; maxWidth: number; text: string; family?: string; minFontSize?: number },
): EnamelSignLayout {
  const { x, top, height } = opts;
  const family = opts.family ?? enamelTheme.fontPlaque;
  const screwRadius = Math.max(1.6, height * 0.075);
  const padX = Math.round(height * 0.32) + screwRadius * 2;
  const inset = Math.max(2, Math.round(height * 0.09));
  const maxFont = Math.round(height * 0.66);
  const minFont = Math.min(maxFont, opts.minFontSize ?? Math.round(height * 0.5));
  // As written, like the signs on the corner houses and the overlay's own (overlay/RideHud.tsx).
  let text = String(opts.text || '');
  const room = Math.max(10, opts.maxWidth - padX * 2);
  let size = maxFont;
  while (size > minFont && measure(text, enamelSignFont(size, family)) > room) size -= 1;
  if (measure(text, enamelSignFont(size, family)) > room) {
    let cut = text;
    while (cut.length > 1 && measure(`${cut}…`, enamelSignFont(size, family)) > room) cut = cut.slice(0, -1);
    text = `${cut.trimEnd()}…`;
  }
  const width = Math.min(opts.maxWidth, Math.ceil(measure(text, enamelSignFont(size, family)) + padX * 2));
  const midY = top + height / 2;
  return {
    x, y: top, width, height,
    baseline: Math.round(midY + size * 0.36),
    fontSize: size,
    text,
    screws: [
      { x: x + inset + screwRadius * 2.1, y: midY },
      { x: x + width - inset - screwRadius * 2.1, y: midY },
    ],
    screwRadius,
    radius: Math.max(3, Math.round(height * 0.16)),
    inset,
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

/** Draw a laid-out sign in a pose. Leaves the context as it found it. */
export function drawEnamelSign(
  ctx: CanvasRenderingContext2D,
  layout: EnamelSignLayout,
  pose: SignRevealPose = REST,
  family: string = enamelTheme.fontPlaque,
): void {
  const { x, y, width: w, height: h } = layout;
  ctx.save();
  ctx.globalAlpha *= pose.alpha;
  if (pose.scale !== 1) {
    const cx = x + w / 2;
    const cy = y + h / 2;
    ctx.translate(cx, cy);
    ctx.scale(pose.scale, pose.scale);
    ctx.translate(-cx, -cy);
  }
  // Enamel plate with a slight top-lit gradient and a soft drop.
  ctx.shadowColor = 'rgba(7,20,48,0.28)';
  ctx.shadowBlur = Math.max(2, h * 0.12);
  ctx.shadowOffsetY = Math.max(1, h * 0.05);
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, enamelTheme.enamelBright);
  grad.addColorStop(1, enamelTheme.enamel);
  ctx.fillStyle = grad;
  roundedPath(ctx, x, y, w, h, layout.radius);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  // The white border line every Amsterdam sign has.
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = Math.max(1, h * 0.045);
  roundedPath(ctx, x + layout.inset, y + layout.inset, w - layout.inset * 2, h - layout.inset * 2, Math.max(2, layout.radius - layout.inset));
  ctx.stroke();
  // Name.
  ctx.fillStyle = '#ffffff';
  ctx.font = enamelSignFont(layout.fontSize, family);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(layout.text, x + w / 2, layout.baseline);
  // Screws.
  for (const screw of layout.screws) {
    ctx.fillStyle = '#d9dde6';
    ctx.beginPath();
    ctx.arc(screw.x, screw.y, layout.screwRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(7,20,48,0.55)';
    ctx.lineWidth = Math.max(0.8, layout.screwRadius * 0.35);
    const dx = Math.cos(pose.screwAngle) * layout.screwRadius * 0.75;
    const dy = Math.sin(pose.screwAngle) * layout.screwRadius * 0.75;
    ctx.beginPath();
    ctx.moveTo(screw.x - dx, screw.y - dy);
    ctx.lineTo(screw.x + dx, screw.y + dy);
    ctx.stroke();
  }
  ctx.restore();
}
