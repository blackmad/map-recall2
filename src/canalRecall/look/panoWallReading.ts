/**
 * A wall colour read from a rectified panorama crop for the wall families (lane wall-colour-20261130, #407). Pure.
 *
 * Why not the kit facts' dominant cluster (facade/dominantWallColour.ts): on brick fronts it averaged brick, mortar and
 * the pale stone bands into one grey (Johannes Vermeerstraat, three crops of red-brown, grey-mauve and salmon brick read
 * #736d6c, #61615c and #96948e). Here:
 *  1. the capture's cast is removed first (`groundCast`: grey-world over the low-saturation street pixels of the same
 *     equirectangular panorama; the 2025 missions read cyan, ground R 8-15 % under G and B);
 *  2. wall candidates drop sky, leaves, glass (dark or cool), burnt-out pixels and the white trim (light, neutral);
 *  3. a brick wall (at least BRICK_SHARE of the candidates warm and chromatic) reads its lightness over every candidate
 *     but its hue and chroma over the upper half (by chroma) of the chromatic pixels: the brick faces, not the mortar
 *     joints and the brick-mortar blend between them;
 *     otherwise (render, paint) the plain median.
 */
import { rgbToLab, labToRgb } from './brickTone.js';

/** Candidates at least this chromatic (C*) and warm count as brick pixels. */
export const BRICK_C = 6;
/** A front is brick when this share of its candidates is brick pixels. */
export const BRICK_SHARE = 0.35;
/** The white trim: lighter than this L* and under TRIM_C chroma. */
export const TRIM_L = 78;
export const TRIM_C = 10;

export type Gains = readonly [number, number, number];
export type WallReading = { rgb: [number, number, number]; brick: boolean; candidates: number; brickShare: number; trim: [number, number, number] | null };

const med = (a: number[]) => { if (!a.length) return NaN; const s = a.slice().sort((p, q) => p - q); return s[s.length >> 1]; };

/** Channel gains that make the median low-saturation street pixel neutral (luma kept); null when too few pixels. */
export function groundCast(data: ArrayLike<number>, width: number, height: number, channels: number, rows: readonly [number, number] = [0.58, 0.8]): Gains | null {
  const R: number[] = [], G: number[] = [], B: number[] = [];
  for (let y = Math.floor(height * rows[0]); y < height * rows[1]; y++) for (let x = 0; x < width; x += 2) {
    const o = (y * width + x) * channels, r = data[o], g = data[o + 1], b = data[o + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    if (mx < 40 || mx > 235 || (mx - mn) / mx > 0.22) continue;
    R.push(r); G.push(g); B.push(b);
  }
  if (R.length < 500) return null;
  const m = [med(R), med(G), med(B)], y = 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2];
  const gains = m.map(v => Math.max(0.8, Math.min(1.25, y / Math.max(1, v)))) as unknown as Gains;
  return gains;
}

/** The wall of a crop (rows `band` as shares of its height), cast removed by `gains`; null with too few candidates. */
function readWallOnce(data: ArrayLike<number>, width: number, height: number, channels: number, gains: Gains = [1, 1, 1], band: readonly [number, number] = [0.12, 0.8]): WallReading | null {
  const Ls: number[] = [], all: number[][] = [], brick: number[][] = [], trim: number[][] = [];
  for (let y = Math.floor(height * band[0]); y < height * band[1]; y++) for (let x = 0; x < width; x += 2) {
    const o = (y * width + x) * channels, r0 = data[o], g0 = data[o + 1], b0 = data[o + 2];
    if (Math.max(r0, g0, b0) >= 250) continue; // burnt out
    if (g0 > r0 + 6 && g0 > b0 + 3) continue; // leaves
    const c = [r0 * gains[0], g0 * gains[1], b0 * gains[2]].map(v => Math.min(255, v));
    const [L, a, b] = rgbToLab(c), C = Math.hypot(a, b);
    if (L < 20) continue; // glass, doorways, deep shade
    if (b < -6) continue; // sky, glass reflecting it
    if (L > TRIM_L && C < TRIM_C) { trim.push(c); continue; }
    Ls.push(L); all.push([L, a, b]);
    if (C >= BRICK_C && a > -2 && b > -2) brick.push([L, a, b]);
  }
  if (all.length < 200) return null;
  const share = brick.length / all.length, isBrick = share >= BRICK_SHARE;
  // Brick: hue and chroma from the upper half (by C*) of the brick pixels, the brick faces; the lower half are the
  // joints and the brick-mortar blend a 50 px/m crop makes of them.
  let src = all;
  if (isBrick) { const cMed = med(brick.map(p => Math.hypot(p[1], p[2]))); src = brick.filter(p => Math.hypot(p[1], p[2]) >= cMed); }
  const lab = [med(Ls), med(src.map(p => p[1])), med(src.map(p => p[2]))];
  const rgb = labToRgb(lab).map(v => Math.max(0, Math.min(255, v))) as [number, number, number];
  const tr = trim.length >= 100 ? [0, 1, 2].map(i => med(trim.map(p => p[i]))) as [number, number, number] : null;
  return { rgb, brick: isBrick, candidates: all.length, brickShare: +share.toFixed(3), trim: tr };
}

/**
 * readWall with the white trim as the neutral: a first pass under the ground cast finds the trim (window frames, white
 * bands); when there is one, a second pass balances on it (luma kept, each channel within [0.8, 1.3]) — the frames are
 * white paint, the most reliable neutral in a facade crop. No trim: the first pass.
 */
export function readWall(data: ArrayLike<number>, width: number, height: number, channels: number, gains: Gains = [1, 1, 1], band: readonly [number, number] = [0.12, 0.8]): (WallReading & { gains: Gains }) | null {
  const first = readWallOnce(data, width, height, channels, gains, band);
  if (!first?.trim) return first ? { ...first, gains } : null;
  const t = first.trim, y = 0.2126 * t[0] + 0.7152 * t[1] + 0.0722 * t[2];
  const g2 = [0, 1, 2].map(i => Math.max(0.8, Math.min(1.3, gains[i] * y / Math.max(1, t[i])))) as unknown as Gains;
  const second = readWallOnce(data, width, height, channels, g2, band);
  return second ? { ...second, trim: second.trim ?? first.trim, gains: g2 } : { ...first, gains };
}
