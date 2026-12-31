/**
 * The small picture of a placed model in the building list: which side to show and how to frame it. Pure; the drawing
 * is glbRaster (scripts/coverage/build-model-pictures.ts).
 */
import { cameraBasis, type RasterCamera, type RasterLight } from '../glbRaster/raster.ts';

export type Bounds = { min: readonly number[]; max: readonly number[] };

/** One picture in the list, px (drawn at half size, so it stays sharp on a phone). */
export const CELL = { width: 192, height: 144 };
/** Pictures per row of a sheet and the most a sheet holds. */
export const SHEET_COLUMNS = 8, SHEET_CELLS = 64;

/** Views tried per model, evenly round it. */
export const SIDES = 16;
/** Bump when the drawing changes: every picture is made again. */
export const PICTURE_VERSION = 2;

/** A side to try: where the camera stands, and for a long row which stretch of it. */
export type Side = { azimuth: number; /** Middle of the picture, when not the middle of the box. */ at?: [x: number, z: number]; /** Half the width shown, m. */ halfWidth?: number };

/**
 * The sides worth trying. A building: evenly round it. A long row (over four times as long as deep, and long for its
 * height): only from in front of it and behind it, close enough to tell the houses apart, at three places along it.
 */
export function sidesOf(positions: readonly ArrayLike<number>[], b: Bounds): Side[] {
  let n = 0, mx = 0, mz = 0, xx = 0, zz = 0, xz = 0;
  for (const p of positions) for (let i = 0; i + 2 < p.length; i += 3) { n++; mx += p[i]; mz += p[i + 2]; }
  mx /= n || 1; mz /= n || 1;
  for (const p of positions) for (let i = 0; i + 2 < p.length; i += 3) { const x = p[i] - mx, z = p[i + 2] - mz; xx += x * x; zz += z * z; xz += x * z; }
  const turn = Math.atan2(2 * xz, xx - zz) / 2, ux = Math.cos(turn), uz = Math.sin(turn);
  let l0 = Infinity, l1 = -Infinity, d0 = Infinity, d1 = -Infinity;
  for (const p of positions) for (let i = 0; i + 2 < p.length; i += 3) {
    const l = p[i] * ux + p[i + 2] * uz, d = -p[i] * uz + p[i + 2] * ux;
    if (l < l0) l0 = l; if (l > l1) l1 = l; if (d < d0) d0 = d; if (d > d1) d1 = d;
  }
  const length = l1 - l0, depth = d1 - d0, height = b.max[1] - b.min[1], halfWidth = height * 1.4;
  if (length < 4 * depth || length < 4 * halfWidth) return Array.from({ length: SIDES }, (_, i) => ({ azimuth: i * 2 * Math.PI / SIDES }));
  const out: Side[] = [], front = Math.atan2(-uz, ux), d = (d0 + d1) / 2;
  for (const side of [front, front + Math.PI]) for (const lean of [-0.35, 0.35]) for (const place of [0.25, 0.5, 0.75]) {
    const l = l0 + length * place;
    out.push({ azimuth: side + lean, at: [l * ux - d * uz, l * uz + d * ux], halfWidth });
  }
  return out;
}

/** An orthographic camera `elevation` degrees up, round the whole box or on one stretch of a row. */
export function frameModel(b: Bounds, side: Side, size: { width: number; height: number } = CELL, elevation = 16): RasterCamera {
  const mid = [0, 1, 2].map(k => (b.min[k] + b.max[k]) / 2), corners: number[][] = [], { azimuth, at } = side;
  for (const x of [b.min[0], b.max[0]]) for (const y of [b.min[1], b.max[1]]) for (const z of [b.min[2], b.max[2]]) corners.push([x, y, z]);
  const reach = 2 * Math.hypot(...[0, 1, 2].map(k => b.max[k] - b.min[k])) + 50, e = elevation * Math.PI / 180;
  const target = at ? [at[0], mid[1], at[1]] : mid;
  const eye = [target[0] + reach * Math.cos(e) * Math.sin(azimuth), target[1] + reach * Math.sin(e), target[2] + reach * Math.cos(e) * Math.cos(azimuth)];
  const { x, y } = cameraBasis(eye, target), aspect = size.width / size.height;
  const half = (axis: readonly number[]) => Math.max(...corners.map(p => Math.abs(axis[0] * (p[0] - mid[0]) + axis[1] * (p[1] - mid[1]) + axis[2] * (p[2] - mid[2]))));
  const h = side.halfWidth ? side.halfWidth / aspect : Math.max(half(y), half(x) / aspect) * 1.06, w = h * aspect;
  return { eye, target, fov: 30, width: size.width, height: size.height, ortho: [-w, w, h, -h], near: 0.1, far: reach * 3 };
}

/** The sun goes round with the camera, so the side that is shown is always the lit one. */
export function lightFrom(rig: RasterLight, azimuth: number): RasterLight {
  const c = Math.cos(azimuth), s = Math.sin(azimuth), [x, y, z] = rig.sunDir;
  return { ...rig, sunDir: [c * x + s * z, y, -s * x + c * z] };
}

/**
 * How well a side shows the building: brightness steps per drawn pixel (a front has windows and doors, a party wall
 * none), times how much of the picture the building fills. `background` is the first pixel.
 */
export function viewScore(rgba: ArrayLike<number>, width: number, height: number): number {
  let steps = 0, drawn = 0;
  const at = (i: number) => 0.3 * rgba[i] + 0.6 * rgba[i + 1] + 0.1 * rgba[i + 2];
  const empty = (i: number) => rgba[i] === rgba[0] && rgba[i + 1] === rgba[1] && rgba[i + 2] === rgba[2];
  for (let y = 0; y + 1 < height; y++) for (let x = 0; x + 1 < width; x++) {
    const i = (y * width + x) * 4, r = i + 4, d = i + width * 4;
    if (empty(i)) continue;
    drawn++;
    if (!empty(r)) steps += Math.min(60, Math.abs(at(i) - at(r)));
    if (!empty(d)) steps += Math.min(60, Math.abs(at(i) - at(d)));
  }
  return drawn ? steps / drawn * Math.sqrt(drawn / (width * height)) : 0;
}

/** Where picture `index` of a sheet sits, as the page's background-position needs it. */
export const cellOf = (index: number, count: number): [column: number, row: number, columns: number, rows: number] =>
  [index % SHEET_COLUMNS, Math.floor(index / SHEET_COLUMNS), SHEET_COLUMNS, Math.ceil(count / SHEET_COLUMNS)];
