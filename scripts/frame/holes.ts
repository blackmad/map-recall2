/**
 * Holes in the ground, found by the machine: for one extra shot the sky is painted a colour nothing in the game has, so
 * every pixel of it below the horizon is a place where the ground, a wall or a shop's back is missing. Riders saw such
 * gaps as pale blue strips beside a dyke road and took them for water (random ride 5, 2026-12-22).
 */
import sharp from 'sharp';

/** The sky's colour in the extra shot. */
export const SKY_MARK = [255, 0, 255] as const;
/** The game's land ends a few kilometres out, a little below the true horizon: this much of the view is let off. */
export const EDGE_OF_WORLD_DEG = 1;
/** A hole smaller than this share of the picture is a rounding gap (65 pixels of a desktop picture). */
export const MIN_HOLE_SHARE = 0.00005;

export interface Holes { /** Share of the picture that is a hole. */ share: number; count: number; /** The largest one, in shares of the picture's width and height. */ biggest: { x: number; y: number; w: number; h: number } | null }

/** The picture row (from the top) of a line this far below the horizon, for a camera with this pitch (90 = level). */
export function rowBelowHorizon(height: number, pitchDeg: number, vfovDeg: number, belowDeg = EDGE_OF_WORLD_DEG): number {
  const down = (90 - pitchDeg - belowDeg) * Math.PI / 180, half = vfovDeg * Math.PI / 360;
  return Math.max(0, Math.min(height, Math.round(height / 2 * (1 - Math.tan(down) / Math.tan(half)))));
}

/** Marked pixels from row `top` down, in connected pieces; `rgb` holds three bytes a pixel. */
export function findHoles(rgb: Uint8Array, width: number, height: number, top: number): Holes {
  const open = new Uint8Array(width * height), least = Math.max(1, MIN_HOLE_SHARE * width * height);
  for (let i = top * width; i < open.length; i++) if (rgb[i * 3] > 235 && rgb[i * 3 + 1] < 20 && rgb[i * 3 + 2] > 235) open[i] = 1;
  let total = 0, count = 0, best = 0, biggest: Holes['biggest'] = null;
  const stack: number[] = [];
  for (let start = top * width; start < open.length; start++) {
    if (!open[start]) continue;
    let n = 0, x0 = width, x1 = 0, y0 = height, y1 = 0;
    open[start] = 0; stack.push(start);
    while (stack.length) {
      const i = stack.pop()!, x = i % width, y = (i - x) / width;
      n++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, j = (y + dy) * width + nx;
        if (nx >= 0 && nx < width && y + dy >= top && y + dy < height && open[j]) { open[j] = 0; stack.push(j); }
      }
    }
    if (n < least) continue;
    total += n; count++;
    if (n > best) { best = n; biggest = { x: x0 / width, y: y0 / height, w: (x1 - x0 + 1) / width, h: (y1 - y0 + 1) / height }; }
  }
  return { share: total / (width * height), count, biggest };
}

export async function holesInShot(marked: Buffer, pitchDeg: number, vfovDeg: number): Promise<Holes> {
  const { data, info } = await sharp(marked).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return findHoles(data, info.width, info.height, rowBelowHorizon(info.height, pitchDeg, vfovDeg));
}

/** One line for the log, or null when the picture has none. */
export function holesNote(h: Holes): string | null {
  if (!h.count || !h.biggest) return null;
  const pct = (v: number): string => `${Math.round(v * 100)} %`;
  return `SEE-THROUGH: the sky shows below the horizon in ${h.count} place${h.count === 1 ? '' : 's'}, ${(h.share * 100).toFixed(2)} % of the picture; the largest starts ${pct(h.biggest.x)} from the left, ${pct(h.biggest.y)} from the top`;
}
