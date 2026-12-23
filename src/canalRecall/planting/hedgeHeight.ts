/**
 * How high a hedge really is, from the national height survey. The city's register gives 6,000 hedges exactly 1 m and
 * thousands none, but the laser puts both kinds at the same 0.75 m (middle value): the 1 m is a default, not a reading.
 *
 * A clipped hedge is flat on top, so its survey cells crowd into one narrow band of heights; a tree above it or grass
 * beside it spreads out. The band that holds the most cells is the hedge, if it holds enough of them.
 *
 * Pure. Tested in planting.test.ts; scripts/planting/measure-hedges.ts feeds it.
 */
/** Lower than this is grass, a kerb or the hedge's own foot, metres. */
const FOOT_M = 0.25;
/** A clipped top's own spread over the survey's cells, metres. */
const BAND_M = 0.25;
const MIN_CELLS = 12, MIN_SHARE = 0.4;
/** The survey reads clipped leaves a little low: hedges the register measured at 0.8 m come out at 0.72. */
export const LASER_LOW_M = 0.08;
/** Higher than this is a row of shrubs or a tree's crown. */
const TALLEST_M = 2.5;

/** `above`: height over the ground of every survey cell inside the outline. Metres, or null when no clear top shows. */
export function hedgeHeight(above: readonly number[]): number | null {
  const v = above.filter(x => x > FOOT_M).sort((a, b) => a - b);
  if (v.length < MIN_CELLS) return null;
  let n = 0, at = 0;
  for (let i = 0, j = 0; i < v.length; i++) { while (j < v.length && v[j] <= v[i] + BAND_M) j++; if (j - i > n) { n = j - i; at = i; } }
  const h = v[at + (n >> 1)] + LASER_LOW_M;
  return n / v.length >= MIN_SHARE && h <= TALLEST_M ? h : null;
}

/** What to draw: the measured height; else what the register says, unless that is its default. 0: not known (PLANT_SPEC decides). */
export const hedgeDecimetres = (measured: number | null, register: number): number => (measured !== null ? Math.round(measured * 10) : register === 10 ? 0 : register);
