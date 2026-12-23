/**
 * A paper tag on the map: a dock to steer for, the start of the route. One look for all of them (DESIGN.md): paper, ink,
 * 6 px corners, the interface's own sans; the accent only on the one that matters now. `lead` is drawn muted before the
 * name ("Dock"), so no tag needs an emoji to say what it is.
 */
import { hudSurface } from '../hudTheme';

export interface MapTag {
  /** Middle of the tag. */
  x: number;
  y: number;
  lead?: string;
  text: string;
  /** Point on the map the tag stands on: a stem and a dot are drawn to it. */
  anchor?: { x: number; y: number } | null;
  strong?: boolean;
  /** Widest the tag may be, and the canvas width it has to stay inside. */
  maxWidth: number;
  within: number;
}

export const TAG_HEIGHT = 30;
const PAD = 11, GAP = 6, MARGIN = 12;

export function tagBox(tag: Pick<MapTag, 'x' | 'y' | 'maxWidth' | 'within'>, textWidth: number): { x: number; y: number; w: number; h: number } {
  const w = Math.min(tag.maxWidth, Math.ceil(textWidth) + PAD * 2);
  return { x: Math.max(MARGIN, Math.min(tag.within - w - MARGIN, tag.x - w / 2)), y: tag.y - TAG_HEIGHT / 2, w, h: TAG_HEIGHT };
}

export function drawMapTag(ctx: CanvasRenderingContext2D, tag: MapTag): { x: number; y: number; w: number; h: number } {
  const lead = tag.lead ? `500 13px ${hudSurface.fontUi}` : '', main = `600 14px ${hudSurface.fontUi}`;
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = lead || main;
  const leadWidth = tag.lead ? ctx.measureText(tag.lead).width + GAP : 0;
  ctx.font = main;
  const box = tagBox(tag, leadWidth + ctx.measureText(tag.text).width);
  if (tag.anchor) {
    ctx.strokeStyle = hudSurface.cardSolid;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tag.anchor.x, box.y + box.h);
    ctx.lineTo(tag.anchor.x, tag.anchor.y);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(tag.anchor.x, tag.anchor.y, tag.strong ? 6 : 4, 0, Math.PI * 2);
    ctx.fillStyle = tag.strong ? hudSurface.accent : hudSurface.ink;
    ctx.fill();
    ctx.stroke();
  }
  ctx.shadowColor = hudSurface.shadow;
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = hudSurface.cardSolid;
  ctx.beginPath();
  ctx.roundRect(box.x, box.y, box.w, box.h, 6);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  if (tag.strong) { ctx.lineWidth = 1.5; ctx.strokeStyle = hudSurface.accent; ctx.stroke(); }
  const middle = box.y + box.h / 2 + 0.5;
  if (tag.lead) {
    ctx.font = lead;
    ctx.fillStyle = hudSurface.inkMuted;
    ctx.fillText(tag.lead, box.x + PAD, middle);
  }
  ctx.font = main;
  ctx.fillStyle = hudSurface.ink;
  ctx.fillText(tag.text, box.x + PAD + leadWidth, middle, box.w - PAD * 2 - leadWidth);
  ctx.restore();
  return box;
}
