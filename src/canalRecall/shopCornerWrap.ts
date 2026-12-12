// Lane shop-interiors-20261211 (note 816c73b2, "hema interior is bad"; HEMA Kinkerstraat 313 at Jan Pieter
// Heijestraat, pand 0363100012093995): a template front stands RETAIL_FRONT.maxSpanM around the shop's point on one
// street run. A corner shop whose point sits at the corner (HEMA: 3.3 m from it) has its glass on both streets, but the
// second street showed only the pand's painted shop cells (bayTextures puiAt: shelves painted on the texture, no room),
// so from Jan Pieter Heijestraat no template front, no glass and no 3D room was ever in view. With the wrap on, a front
// that reaches its run's end at a corner also fronts the other street's run from that corner, up to the same span.
import { CORNER, steppedRun, type RunEdge, type SteppedRun } from './retailHosting.js';

/** A front end within this of its run's end reaches the corner (m); the template path keeps 0.3 m off each end. */
export const WRAP_REACH_M = 0.6;
/** The wrapped front's length on the corner run: at most this (m), and the run less 0.6 m. */
export const WRAP_MAX_M = 9;
/** The shop's point must lie within this of the corner it wraps (m, along its run): the business stands at the corner
 *  (HEMA Kinkerstraat 313: 3.3 m), not a narrow shop whose front merely fills its run. */
export const WRAP_POINT_M = 4;
/** A corner run shorter than this takes no wrap (m): a template front needs 1.2 m and a bay. */
export const WRAP_MIN_M = 2.5;

/** `?shopCornerWrap=0` (SHOP_CORNER_WRAP=0, the global set false) turns the wrap off. */
export function shopCornerWrapOn(): boolean {
  const g = globalThis as { __canalRecallShopCornerWrap?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallShopCornerWrap === 'boolean') return g.__canalRecallShopCornerWrap;
  return !/[?&]shopCornerWrap=0\b/.test(g.location?.search ?? '') && g.process?.env?.SHOP_CORNER_WRAP !== '0';
}

/** Ring edges up to this long at the corner are a chamfer or an entrance notch, walked past (m). */
export const WRAP_CHAMFER_M = 4;
/** At most this much chamfer is walked past (m): HEMA Kinkerstraat's corner notch is two 3.5 m edges. */
export const WRAP_SKIP_M = 8;

/**
 * The corner run a front on [s0, s1] of `run`, for a shop whose point lies `along` the run within WRAP_POINT_M of the
 * corner, wraps onto: walking the ring on from the end the front reaches, past
 * chamfer edges (each at most WRAP_CHAMFER_M, WRAP_SKIP_M in all), the first longer edge; it must be a candidate (a
 * street wall), turn from the run by at least CORNER.minTurnDeg and its stepped run be at least WRAP_MIN_M. Returns that
 * edge, the point (wall metres, the edges' frame) in the middle of the wrapped span, and the span's length (from the
 * corner, at most WRAP_MAX_M). Null when the front reaches neither end or no street turns there.
 */
export function cornerWrap<E extends RunEdge & { hole?: boolean }>(run: SteppedRun<E>, s0: number, s1: number, along: number, candidates: readonly E[], ring: readonly E[], filled = false): { e: E; at: [number, number]; lenM: number; /** The short chamfer edges walked past between the runs (note 838bed6c: the house window in a 2 m chamfer). */ chamfer: E[] } | null {
  // A front that fills its run is the pand's own shop front (a narrow corner house): only a front that is a piece of a
  // longer frontage (the store at the corner of a block) wraps. `filled` (frontGround.ts, the store owns its run): it
  // wraps too, at the end its point is nearer.
  if (!run.parts.length || (!filled && s1 - s0 >= run.len - 2 * WRAP_REACH_M)) return null;
  const key = (x: number, y: number) => `${Math.round(x * 100)},${Math.round(y * 100)}`;
  const from = new Map<string, E>(), to = new Map<string, E>();
  for (const e of ring) { from.set(key(e.x0, e.y0), e); to.set(key(e.x1, e.y1), e); }
  const cand = new Set(candidates), own = new Set(run.parts.map(p => p.e)), cos = Math.cos(CORNER.minTurnDeg * Math.PI / 180);
  const walks: Array<{ e: E; dir: 1 | -1 }> = [];
  if (s1 >= run.len - WRAP_REACH_M && along >= run.len - WRAP_POINT_M) walks.push({ e: run.parts.reduce((a, p) => p.t1 > a.t1 ? p : a).e, dir: 1 });
  if (s0 <= WRAP_REACH_M && along <= WRAP_POINT_M) walks.push({ e: run.parts.reduce((a, p) => p.t0 < a.t0 ? p : a).e, dir: -1 });
  let best: { e: E; r: SteppedRun<E>; corner: [number, number]; chamfer: E[] } | null = null;
  for (const w of walks) {
    let at = w.e, skipped = 0;
    const walked: E[] = [];
    for (let guard = 0; guard < ring.length; guard++) {
      const next = w.dir > 0 ? from.get(key(at.x1, at.y1)) : to.get(key(at.x0, at.y0));
      if (!next || own.has(next)) break;
      if (next.len > WRAP_CHAMFER_M) {
        if (next.hole || !cand.has(next) || next.nx * run.nx + next.ny * run.ny > cos) break;
        const r = steppedRun(next, ring);
        if (r.len >= WRAP_MIN_M && (!best || r.len > best.r.len)) best = { e: next, r, corner: w.dir > 0 ? [next.x0, next.y0] : [next.x1, next.y1], chamfer: walked.slice() };
        break;
      }
      if ((skipped += next.len) > WRAP_SKIP_M) break;
      walked.push(next);
      at = next;
    }
  }
  if (!best) return null;
  const { r, corner } = best, lenM = Math.min(WRAP_MAX_M, r.len - 0.6);
  const fromStart = Math.hypot(corner[0] - r.x0, corner[1] - r.y0) <= Math.hypot(corner[0] - (r.x0 + r.ux * r.len), corner[1] - (r.y0 + r.uy * r.len));
  const t = fromStart ? lenM / 2 + 0.3 : r.len - 0.3 - lenM / 2;
  // On the part under the point, so the mesher's nearest-wall pick lands on this run.
  const part = r.parts.find(p => p.t0 <= t + 1e-6 && p.t1 >= t - 1e-6) ?? r.parts[0];
  return { e: part.e, at: [r.x0 + r.ux * t - r.nx * part.backM, r.y0 + r.uy * t - r.ny * part.backM], lenM, chamfer: best.chamfer };
}
