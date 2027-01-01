// The two slopes of a saddle roof, read straight from the laser's height raster (AHN, 0.5 m cells).
//
// 3DBAG's eaves are the lowest roof edge of the whole pand, so a kitchen or a shed under the same number made 14 % of the
// measured saddles more than ten degrees too steep, with a wall a storey too low (David, 2026-12-25: "did you cross
// check?"). A slope is found by its own cells instead: most of them share one gradient, and a dormer, a chimney or a low
// back room does not. Pure.

/** One raster cell inside the outline: metres across the ridge (`v`), height above the street, and the slope along `v`. */
export interface LaserCell { v: number; z: number; dv: number; du: number }
export interface LaserSlope { /** Degrees. */ pitch: number; /** Height of the slope's plane at v = 0. */ at0: number; /** Cells on the plane. */ n: number; /** Where the slope ends, metres along `v`: up to 0.8 m short of the wall, where a cell mixes roof and ground. */ reach: number }
export interface LaserSaddle { ridgeM: number; /** Where the ridge stands, metres along `v`. */ ridgeV: number; left: LaserSlope; right: LaserSlope }

const DEG = 180 / Math.PI, BIN = 2, MIN_PITCH = 12, MAX_PITCH = 68;
/** A cell belongs to a slope within this of its pitch, and to its plane within this height. */
const PITCH_TOL = 5, PLANE_TOL_M = 0.3;
/** The slope is followed outward in strips this wide, while most of a strip is not further below its plane than this. */
const STEP_M = 0.5, UNDER_M = 0.7;
/** No roof of a house comes lower than this. */
const LOWEST_EAVES_M = 1.8;
/** Fewer cells than this (2.5 m2) is no slope. */
export const MIN_SLOPE_CELLS = 10;

const median = (a: number[]): number => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
/** The fullest bin of a histogram, its neighbours counted at half. */
function mode(values: readonly number[], bin: number): number {
  const lo = Math.min(...values), h = new Array<number>(Math.floor((Math.max(...values) - lo) / bin) + 1).fill(0);
  for (const x of values) h[Math.floor((x - lo) / bin)]++;
  let best = 0, top = -1;
  h.forEach((_, i) => { const w = h[i] + ((h[i - 1] ?? 0) + (h[i + 1] ?? 0)) / 2; if (w > top) { top = w; best = i; } });
  return lo + (best + 0.5) * bin;
}

/** The slope that rises along +v (`sign` 1, left of the ridge) or along -v. */
function slope(cells: readonly LaserCell[], sign: 1 | -1): LaserSlope | null {
  const own = cells.filter(c => { const p = Math.atan(sign * c.dv) * DEG; return p >= MIN_PITCH && p <= MAX_PITCH && Math.abs(c.du) < Math.abs(c.dv) * 0.4; });
  if (own.length < MIN_SLOPE_CELLS) return null;
  const pitches = own.map(c => Math.atan(sign * c.dv) * DEG), at = mode(pitches, BIN);
  const near = own.filter((_, i) => Math.abs(pitches[i] - at) <= PITCH_TOL);
  if (near.length < MIN_SLOPE_CELLS) return null;
  const t = Math.tan(median(near.map(c => Math.atan(sign * c.dv) * DEG)) / DEG);
  // A low lean-to can have the same pitch: the plane most cells lie on.
  const offsets = near.map(c => c.z - sign * t * c.v), o = mode(offsets, PLANE_TOL_M), on = near.filter((_, i) => Math.abs(offsets[i] - o) <= PLANE_TOL_M);
  if (on.length < MIN_SLOPE_CELLS) return null;
  const vs = on.map(c => -sign * c.v).sort((a, b) => a - b), at0 = median(on.map(c => c.z - sign * t * c.v));
  // Out from the middle of the clean cells: a dormer or a gutter over the slope belongs to it, a kitchen lies under it.
  let reach = vs[vs.length >> 1];
  for (let from = reach; ; from += STEP_M) {
    const strip = cells.filter(c => -sign * c.v > from && -sign * c.v <= from + STEP_M);
    if (strip.length < 3) break;
    const end = Math.max(...strip.map(c => -sign * c.v));
    if (at0 - t * end < LOWEST_EAVES_M || strip.filter(c => c.z >= at0 + sign * t * c.v - UNDER_M).length < strip.length * 0.4) break;
    reach = end;
  }
  return { pitch: Math.atan(t) * DEG, at0, n: on.length, reach: -sign * reach };
}

/** The saddle over these cells, or null when they do not show two slopes that meet. */
export function laserSaddle(cells: readonly LaserCell[]): LaserSaddle | null {
  const left = slope(cells, 1), right = slope(cells, -1);
  if (!left || !right) return null;
  const tl = Math.tan(left.pitch / DEG), tr = Math.tan(right.pitch / DEG), ridgeV = (right.at0 - left.at0) / (tl + tr);
  return { ridgeM: left.at0 + tl * ridgeV, ridgeV, left, right };
}
