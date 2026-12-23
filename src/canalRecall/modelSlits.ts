// Slits beside a model (feedback fe988c08, Stadhouderskade: "why is there a hole here?"). A hand-built or large model
// stands on its register footprint, but its side wall is often drawn a few decimetres inside it, and the generated
// house next door stops at the line: between them you look through the block. partyWallGaps.ts and sliverSeams.ts do this
// for two generated houses; a model is a GLB they never see. Here: the width of that opening, and the strip that closes it.
//
// Pure geometry in local metres (x east, y north); scripts/feedback/model-slits.ts feeds it the city.
import type { SharedRun, XY } from './partyWallGaps.js';

/** A wall's cut; with a normal (nx, ny) it is drawn from that side only, as a model's single-sided walls are. */
export type Wall = readonly [x0: number, y0: number, x1: number, y1: number, nx?: number, ny?: number];

/** Under this no rider sees it; over MAX it is a passage, or a model that is really set back. */
export const MODEL_SLIT_MIN_M = 0.04, MODEL_SLIT_MAX_M = 0.8;
const STEP_M = 0.02, FRONT_M = 1, DEPTH_M = 3;

/** Distance along the ray (ox, oy) + t (ux, uy) to the segment, or Infinity. */
function hit(ox: number, oy: number, ux: number, uy: number, s: Wall): number {
  if (s[4] !== undefined && s[4] * ux + s[5]! * uy > 0) return Infinity;
  const ex = s[2] - s[0], ey = s[3] - s[1], den = ux * ey - uy * ex;
  if (Math.abs(den) < 1e-9) return Infinity;
  const t = ((s[0] - ox) * ey - (s[1] - oy) * ex) / den, k = ((s[0] - ox) * uy - (s[1] - oy) * ux) / den;
  return k >= -1e-6 && k <= 1 + 1e-6 && t >= 0 ? t : Infinity;
}

export interface ModelSlit { widthM: number; /** The strip that closes it, from the house to the model. */ from: XY; to: XY; /** Out of the slit, towards whoever looks in. */ out: XY }

/**
 * The slit at one end of the run between a house (ring a of `run`, whose edge the run lies on) and the model beside it.
 * `side`: which side of the run's direction p0 -> p1 the model is on (+1 left). `walls`: every wall cut there, the
 * model's and the other houses'. Rays go in along the run, side by side from the house's wall towards the model; the ones
 * that meet nothing for 3 m are the slit. The strip stands where the model's first wall beside it begins.
 */
export function modelSlitAt(run: Pick<SharedRun, 'p0' | 'p1'>, end: 0 | 1, side: 1 | -1, walls: readonly Wall[]): ModelSlit | null {
  const [p, q] = end ? [run.p1, run.p0] : [run.p0, run.p1], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
  if (len < 1) return null;
  const ux = (q[0] - p[0]) / len, uy = (q[1] - p[1]) / len, s = end ? -side : side, vx = -uy * s, vy = ux * s;
  const reach = FRONT_M + Math.min(DEPTH_M, len * 0.9);
  const depth = (o: number): number => walls.reduce((m, w) => Math.min(m, hit(p[0] + vx * o - ux * FRONT_M, p[1] + vy * o - uy * FRONT_M, ux, uy, w)), Infinity);
  let first = -1, last = -1;
  for (let o = 0.01; o <= MODEL_SLIT_MAX_M + STEP_M; o += STEP_M) {
    if (depth(o) > reach) { if (first < 0) first = o; last = o; } else if (first >= 0) break;
    // The slit begins at the house: past 15 cm of wall it belongs to something else.
    else if (o > 0.15) return null;
  }
  const widthM = last - first + STEP_M;
  if (first < 0 || widthM < MODEL_SLIT_MIN_M || last > MODEL_SLIT_MAX_M) return null;
  const at = depth(last + STEP_M + 0.02) - FRONT_M;
  if (!(at > -0.6 && at < 2.5)) return null;
  const d = Math.max(0.02, at + 0.02), to = last + STEP_M + 0.06;
  return { widthM, from: [p[0] + ux * d, p[1] + uy * d], to: [p[0] + ux * d + vx * to, p[1] + uy * d + vy * to], out: [-ux, -uy] };
}
