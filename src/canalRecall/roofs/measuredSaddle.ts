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

export const saddleOf = (v: unknown): readonly [number, number] | null =>
  Array.isArray(v) && v.length === 2 && v.every(n => typeof n === 'number' && Number.isFinite(n)) && v[1] > v[0] ? (v as [number, number]) : null;

/** A row of scripts/data/laser-saddles.json.gz (scripts/roofs/laser-saddles.ts): dm, dm from the outline's middle, degrees, degrees, ... */
export type LaserRow = readonly [ridgeDm: number, offsetDm: number, leftDeg: number, rightDeg: number, ...rest: number[]];

/**
 * The eaves that draw the slopes the laser read, for a saddle of this span under this ridge: the mean of both sides, which
 * for a ridge off the middle or a long and a short side lies between its two eaves. Without a reading, 3DBAG's eaves within
 * the pitches of SADDLE_UNREAD_PITCH_DEG.
 */
export function drawnEavesM(eavesM: number, ridgeM: number, spanM: number, laser?: LaserRow | null): number {
  const tan = (deg: number) => Math.tan((deg * Math.PI) / 180), half = spanM / 2, off = laser ? laser[1] / 10 : 0;
  if (laser && Math.abs(laser[0] / 10 - ridgeM) <= SAME_RIDGE_M && Math.abs(off) <= spanM * 0.35)
    return Math.max(SADDLE_MIN_WALL_M, ridgeM - (tan(laser[2]) * (half + off) + tan(laser[3]) * (half - off)) / 2);
  return Math.max(SADDLE_MIN_WALL_M, ridgeM - Math.max(half * tan(SADDLE_UNREAD_PITCH_DEG[0]), Math.min(half * tan(SADDLE_UNREAD_PITCH_DEG[1]), ridgeM - eavesM)));
}
