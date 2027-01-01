// The saddle roof the laser measured, for houses the generic grammar gave a flat lid (random city ride, 2026-12-23: the
// dike houses of Zwanenburg stood as flat-topped city blocks).
//
// planRoof draws a roof kind by chance per facade style, and none at all for `modern`, which is every house since 1945
// nobody described. 3DBAG has the real roof: 123,742 pands have one ridge axis, and 90,460 of those were drawn flat.
//
// One axis is not yet a saddle: a block of 1900 with a slate slope to the street and a flat top behind it has one too.
// The tile height (the 70th percentile of the laser points) tells them apart: over a plain saddle it lies 0.7 of the way
// from the eaves to the ridge, over a flat top at the ridge. Pure.

/** Where the 70th percentile lies between eaves and ridge over a plain saddle: 0.70, and up to 0.80 with dormers. */
export const SADDLE_P70: readonly [number, number] = [0.58, 0.82];
/**
 * A low kitchen or porch pulls the measured eaves down and the share up. After 1945 nobody built the slate slope with a
 * flat top behind it, so a higher share is still a saddle there.
 */
export const SADDLE_P70_MODERN_MAX = 0.93, SADDLE_MODERN_FROM = 1945;
/** A real roof, not a shallow lid; and not a tower's crown. */
export const SADDLE_MIN_RISE_M = 1.5, SADDLE_MAX_RIDGE_M = 20;

/** Are these the eaves and ridge of a roof that is one saddle over the whole pand? */
export function isSaddle(eavesM: number, ridgeM: number, heightM: number, year: number | null = null): boolean {
  const rise = ridgeM - eavesM;
  if (!(rise >= SADDLE_MIN_RISE_M) || !(ridgeM <= SADDLE_MAX_RIDGE_M) || !(eavesM >= 1.8)) return false;
  const at = (heightM - eavesM) / rise;
  return at >= SADDLE_P70[0] && at <= (year !== null && year >= SADDLE_MODERN_FROM ? SADDLE_P70_MODERN_MAX : SADDLE_P70[1]);
}

/** Pitches Dutch houses are built with. */
export const SADDLE_PITCH_DEG: readonly [number, number] = [14, 60];
/** Where the slopes could not be read: the eaves are the lowest of the pand then, often a kitchen's or a porch's. */
export const SADDLE_UNREAD_PITCH_DEG: readonly [number, number] = [20, 52];
/** The laser's slopes are of another roof than 3DBAG's ridge when their tops are this far apart. */
const SAME_RIDGE_M = 1.5;
/** The lowest wall a house keeps under its roof. */
export const SADDLE_MIN_WALL_M = 2.3;
/** Smaller plans are sheds and garages (gardenSheds.ts); wider ones halls, with a roof of several bays. */
export const SADDLE_MIN_M2 = 35, SADDLE_MAX_SPAN_M = 16;

/** The rise of the saddle over a span, from the measured heights and what a roof of that span can be; null for none. */
export function saddleRiseM(eavesM: number, ridgeM: number, spanM: number): number | null {
  if (!(spanM >= 3.6) || spanM > SADDLE_MAX_SPAN_M) return null;
  const at = (deg: number) => (spanM / 2) * Math.tan((deg * Math.PI) / 180);
  const rise = Math.min(ridgeM - SADDLE_MIN_WALL_M, Math.max(at(SADDLE_PITCH_DEG[0]), Math.min(at(SADDLE_PITCH_DEG[1]), ridgeM - eavesM)));
  return rise >= 1.2 ? rise : null;
}

/**
 * How many roofs of a building decade carry a chimney, counted in the laser raster: cells more than 0.6 m above the ridge on
 * 14,500 one-ridge roofs (2026-12-25). The dice gave 62 % of every age a brick stack, also the rows of 1986 with a thin flue.
 */
const CHIMNEY_SHARE: ReadonlyArray<readonly [before: number, share: number]> = [[1950, 0.38], [1960, 0.62], [1970, 0.49], [1980, 0.29], [1990, 0.17]];
export const chimneyShare = (year: number | null): number => (year === null ? 0.38 : CHIMNEY_SHARE.find(([before]) => year < before)?.[1] ?? 0.11);

/** `[eaves, ridge]`, and where the saddle stands on part of the outline only: from, to, across the ridge from its middle (saddleReachM). */
export type SaddleStamp = readonly [eavesM: number, ridgeM: number, fromM?: number, toM?: number];
export const saddleOf = (v: unknown): SaddleStamp | null =>
  Array.isArray(v) && (v.length === 2 || (v.length === 4 && v[3] > v[2])) && v.every(n => typeof n === 'number' && Number.isFinite(n)) && v[1] > v[0] ? (v as unknown as SaddleStamp) : null;

/** A row of scripts/data/laser-saddles.json.gz (scripts/roofs/laser-saddles.ts): the ridge (dm), where it stands and how far
 *  each slope reaches, across the ridge from the outline's middle (dm), the two pitches (degrees), the cells read, the side of the street (-1 left, 1 right). */
export type LaserRow = readonly [ridgeDm: number, offsetDm: number, leftDeg: number, rightDeg: number, leftReachDm: number, rightReachDm: number, cells?: number, streetSide?: number];
/** The last clean cell of a slope lies this far inside the wall: the next one mixes roof and ground. */
const EDGE_M = 0.6;

/** A slope that stops at least this far inside the wall has something else behind it: a kitchen, a flat-roofed annex. */
const ANNEX_M = 1.4;

const usable = (ridgeM: number, spanM: number, laser: LaserRow | null | undefined): laser is LaserRow =>
  !!laser && Math.abs(laser[0] / 10 - ridgeM) <= SAME_RIDGE_M && Math.abs(laser[1] / 10) <= spanM * 0.35;

/** The part of the outline under the saddle, metres across the ridge from the middle; null when it is all of it. */
export function saddleReachM(ridgeM: number, spanM: number, laser?: LaserRow | null): [number, number] | null {
  if (!usable(ridgeM, spanM, laser)) return null;
  const half = spanM / 2, from = laser[4] / 10 - EDGE_M, to = laser[5] / 10 + EDGE_M;
  const a = from + half >= ANNEX_M ? from : -half, b = half - to >= ANNEX_M ? to : half;
  return (a > -half || b < half) && b - a >= 4 ? [a, b] : null;
}

/** The heights at which the two slopes the laser read end: at the wall, or where a low kitchen begins. */
export function laserEavesM(ridgeM: number, spanM: number, laser: LaserRow): [number, number] {
  const tan = (deg: number) => Math.tan((deg * Math.PI) / 180), at = laser[1] / 10, half = spanM / 2;
  return [ridgeM - tan(laser[2]) * (at - Math.max(-half, laser[4] / 10 - EDGE_M)), ridgeM - tan(laser[3]) * (Math.min(half, laser[5] / 10 + EDGE_M) - at)];
}

/**
 * The eaves to draw a saddle under this ridge with, over an outline of this span. The kit draws both sides alike, so a house
 * with a long and a short side gets the wall that one of them has (never the mean: a wall of one and a half storeys
 * stretches its doors): the one on the street, else the one whose roof is nearer the pitch the laser read. Without a reading, 3DBAG's eaves within
 * SADDLE_UNREAD_PITCH_DEG.
 */
export function drawnEavesM(eavesM: number, ridgeM: number, spanM: number, laser?: LaserRow | null): number {
  const tan = (deg: number) => Math.tan((deg * Math.PI) / 180);
  if (usable(ridgeM, spanM, laser)) {
    const reach = saddleReachM(ridgeM, spanM, laser), half = (reach ? reach[1] - reach[0] : spanM) / 2, wanted = (laser[2] + laser[3]) / 2;
    const [l, r] = laserEavesM(ridgeM, spanM, laser), miss = (e: number) => Math.abs((Math.atan((ridgeM - e) / half) * 180) / Math.PI - wanted);
    return Math.max(SADDLE_MIN_WALL_M, Math.abs(l - r) < 1 ? (l + r) / 2 : laser[7] ? (laser[7] < 0 ? l : r) : miss(l) < miss(r) ? l : r);
  }
  const half = spanM / 2;
  return Math.max(SADDLE_MIN_WALL_M, ridgeM - Math.max(half * tan(SADDLE_UNREAD_PITCH_DEG[0]), Math.min(half * tan(SADDLE_UNREAD_PITCH_DEG[1]), ridgeM - eavesM)));
}
