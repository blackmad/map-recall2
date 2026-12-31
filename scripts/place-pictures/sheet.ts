/** Finishing one drawn place (brick sides, black line, size) and laying the finished pictures on sheets. */
import sharp from 'sharp';
import { boxOf, type Drawing } from './draw.ts';

/** Twice the card's own box (overlay/NoticeCard.tsx PICTURE). */
export const PICTURE_BOX = { width: 344, height: 392 };
const LINE = 3;

/** A black line round everything drawn, `LINE` pixels wide, softened at its outer edge. */
export function outlined(rgba: Uint8Array, width: number, height: number): Buffer {
  const out = Buffer.alloc(width * height * 4), reach = LINE + 1;
  const near: [number, number, number][] = [];
  for (let dy = -reach; dy <= reach; dy++) for (let dx = -reach; dx <= reach; dx++) {
    const strength = Math.min(1, LINE + 0.7 - Math.hypot(dx, dy));
    if (strength > 0) near.push([dx, dy, strength]);
  }
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const k = (y * width + x) * 4, a = rgba[k + 3] / 255;
    let line = 0;
    if (a < 1) for (const [dx, dy, strength] of near) {
      const px = x + dx, py = y + dy;
      if (px < 0 || py < 0 || px >= width || py >= height) continue;
      line = Math.max(line, strength * (rgba[(py * width + px) * 4 + 3] / 255));
      if (line === 1) break;
    }
    const alpha = a + line * (1 - a);
    for (let c = 0; c < 3; c++) out[k + c] = alpha ? Math.round((rgba[k + c] * a + 17 * line * (1 - a)) / alpha) : 0;
    out[k + 3] = Math.round(alpha * 255);
  }
  return out;
}

export async function finish(drawing: Drawing): Promise<{ data: Buffer; width: number; height: number }> {
  let { rgba, width, height } = drawing;
  if (drawing.corners) {
    const { top, bottom } = drawing.corners, reach = Math.ceil(Math.max(0, ...bottom.map(p => p[1])) - height + 4);
    const extra = Math.max(0, reach);
    const poly = (points: [number, number][], fill: string) => `<polygon points="${points.map(p => p.map(v => v.toFixed(1)).join()).join(' ')}" fill="${fill}"/>`;
    // The two sides that meet at the corner nearest the eye.
    const front = top.reduce((best, p, i) => (p[1] > top[best][1] ? i : best), 0), next = (front + 1) % 4, last = (front + 3) % 4;
    const side = (i: number) => [top[front], top[i], bottom[i], bottom[front]];
    const [left, right] = top[next][0] < top[last][0] ? [next, last] : [last, next];
    const under = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height + extra}">${poly(top, '#c4beb4')}${poly(side(left), '#76402e')}${poly(side(right), '#96543a')}</svg>`;
    const made = await sharp(Buffer.from(under)).composite([{ input: rgba, raw: { width, height, channels: 4 }, left: 0, top: 0 }]).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    rgba = made.data; width = made.info.width; height = made.info.height;
  }
  const box = boxOf(rgba, width, height);
  if (!box) throw new Error('nothing drawn');
  const room = { width: PICTURE_BOX.width - 2 * (LINE + 1), height: PICTURE_BOX.height - 2 * (LINE + 1) }, pad = LINE + 1;
  const small = await sharp(rgba, { raw: { width, height, channels: 4 } })
    .extract({ left: box.x0, top: box.y0, width: box.x1 - box.x0 + 1, height: box.y1 - box.y0 + 1 })
    .resize({ ...room, fit: 'inside' })
    .extend({ top: pad, bottom: pad, left: pad, right: pad, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .raw().toBuffer({ resolveWithObject: true });
  return { data: outlined(small.data, small.info.width, small.info.height), width: small.info.width, height: small.info.height };
}

export interface Placed { id: string; sheet: number; x: number; y: number; width: number; height: number }

/** Pictures in rows on sheets, in the order given; a sheet holds `perSheet`. */
export function layOut(pictures: { id: string; width: number; height: number }[], perSheet: number, columns = 4): { placed: Placed[]; sheets: { width: number; height: number }[] } {
  const placed: Placed[] = [], sheets: { width: number; height: number }[] = [];
  for (let from = 0; from < pictures.length; from += perSheet) {
    let y = 0, wide = 0;
    const on = pictures.slice(from, from + perSheet);
    for (let row = 0; row < on.length; row += columns) {
      let x = 0, tall = 0;
      for (const { id, width, height } of on.slice(row, row + columns)) {
        placed.push({ id, sheet: sheets.length, x, y, width, height });
        x += width + 2; tall = Math.max(tall, height);
      }
      wide = Math.max(wide, x); y += tall + 2;
    }
    sheets.push({ width: wide, height: y });
  }
  return { placed, sheets };
}

/** Along a curve that keeps neighbours together, so that a ride finds its next pictures on the sheet it has. */
export function nearbyOrder<T extends { at: [number, number] }>(places: T[]): T[] {
  const spread = (v: number) => { let n = 0; for (let i = 0; i < 16; i++) n += ((v >> i) & 1) * 4 ** i; return n; };
  const key = ({ at }: T) => spread(Math.floor((at[0] - 4.6) * 40000)) + 2 * spread(Math.floor((at[1] - 52.2) * 65000));
  return [...places].sort((a, b) => key(a) - key(b));
}
