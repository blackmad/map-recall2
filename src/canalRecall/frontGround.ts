// Lane shop-interiors-20261211 (`?frontGround=0` off): a template front owns the ground floor it stands on. David's
// 12-11 notes 7e0ce493, 08b9ff6b, 9f30f284, 0f9921f7, f0863d66, 838bed6c and his Fysio Beter and corner-bookshop shots:
// the house's ground storey under a 9 m template front still drew (its door's doorcase and stoop in front of the shop
// glass, its window heads behind it), and a painted shop cell cut by the front's end showed a sliver of white frame
// beside it. With the flag the mesher:
//  - draws the ground and door cells under the front as a dark backing (they show only through its glass);
//  - turns the partial cell a front's end leaves into plain wall (a pier), so no cell is cut in two;
//  - drops the ground-level extras (stoop, doorcase, bench, plinth, window dressing) standing before the front;
//  - slides a front whose end stops within CORNER_SNAP_M of a street corner to the corner, so it can turn it.

/** `?frontGround=0` (FRONT_GROUND=0, the global set false) turns it off. */
export function frontGroundOn(): boolean {
  const g = globalThis as { __canalRecallFrontGround?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallFrontGround === 'boolean') return g.__canalRecallFrontGround;
  return !/[?&]frontGround=0\b/.test(g.location?.search ?? '') && g.process?.env?.FRONT_GROUND !== '0';
}

/** A front whose end stops this close to its run's corner end (m) is slid to the corner. */
export const CORNER_SNAP_M = 3;
/** A piece of a cell narrower than this (m) is dropped rather than drawn as a pier. */
const SLIVER_M = 0.02;
/** A cut cell's piece left beside a front turns to plain wall only when narrower than this (m): a sliver of frame. A
 *  wider piece keeps its cell, clipped at the front's end (frames 0f9921f7, Boycott Books: a whole window or shop pane
 *  beside the front turned to blank wall, its frame trim left floating). */
export const PIER_MAX_M = 0.6;

/** A front's footprint on one wall: metres along the edge and the height it covers to. */
export type FrontSpan<E> = { e: E; a0: number; a1: number; top: number };

/** The front [s0, s1] of a stepped run, as spans on the run's edges (each part's own metres from its start). */
export function spansOnRun<E>(parts: ReadonlyArray<{ e: E; t0: number; t1: number }>, s0: number, s1: number, top: number): FrontSpan<E>[] {
  const out: FrontSpan<E>[] = [];
  for (const p of parts) {
    const a = Math.max(s0, p.t0), z = Math.min(s1, p.t1);
    if (z - a > 0.01) out.push({ e: p.e, a0: a - p.t0, a1: z - p.t0, top });
  }
  return out;
}

/** One piece of a ground quad after the split: `keep` as it was, `under` the front, `pier` the cut cell's plain wall. */
export type GroundPiece = { along0: number; along1: number; u0: number; u1: number; role: 'keep' | 'under' | 'pier' };

/**
 * A ground quad over [along0, along1] of an edge `lenM` long (fractions), cells at whole values of u (u0 at along0, u1
 * at along1), split by the fronts' spans [a0, a1] (metres) on that edge. The part under a front is `under`; a cell the
 * front's end cuts keeps no part beside it: from the cut to the cell's boundary is `pier`. Null when no span touches it.
 */
export function splitGroundQuad(along0: number, along1: number, u0: number, u1: number, lenM: number, spans: ReadonlyArray<readonly [number, number]>): GroundPiece[] | null {
  const f0 = Math.min(along0, along1), f1 = Math.max(along0, along1);
  const hits = spans.map(([a, b]) => [Math.max(f0, a / lenM), Math.min(f1, b / lenM)] as [number, number]).filter(([a, b]) => b - a > 1e-6).sort((p, q) => p[0] - q[0]);
  if (!hits.length) return null;
  const uAt = (f: number) => u0 + (u1 - u0) * (f - along0) / (along1 - along0);
  const fAt = (u: number) => along0 + (along1 - along0) * (u - u0) / (u1 - u0);
  const out: GroundPiece[] = [];
  const piece = (a: number, b: number, role: GroundPiece['role']) => { if ((b - a) * lenM > SLIVER_M) out.push({ along0: a, along1: b, u0: uAt(a), u1: uAt(b), role }); };
  // The free stretches between the hits; each keeps its whole cells, the cut cell at a hit's side turns pier.
  let at = f0;
  for (const [a, b] of [...hits, [f1, f1] as [number, number]]) {
    if (a > at + 1e-9) {
      const leftCut = at > f0 + 1e-9, rightCut = a < f1 - 1e-9;
      let k0 = at, k1 = a;
      if (leftCut) { const u = uAt(at), w = (u1 > u0 ? Math.ceil(u - 1e-6) : Math.floor(u + 1e-6)); k0 = Math.min(a, Math.max(at, fAt(w))); if ((k0 - at) * lenM > PIER_MAX_M) k0 = at; }
      if (rightCut) { const u = uAt(a), w = (u1 > u0 ? Math.floor(u + 1e-6) : Math.ceil(u - 1e-6)); k1 = Math.max(k0, Math.min(a, fAt(w))); if ((a - k1) * lenM > PIER_MAX_M) k1 = a; }
      piece(at, k0, 'pier');
      piece(k0, k1, 'keep');
      piece(k1, a, 'pier');
    }
    if (b > a) piece(a, b, 'under');
    at = Math.max(at, b);
  }
  return out;
}

/** Whether a ground-level extra triangle stands before a front: its centroid within a span's length, below its top and
 *  within `reachM` out from (or 0.5 m into) the wall's plane. Edges are lines x0,y0 + t*(ux,uy), normal nx,ny outward. */
export function beforeFront(p: ReadonlyArray<readonly [number, number, number]>, f: { x0: number; y0: number; ux: number; uy: number; nx: number; ny: number }, a0: number, a1: number, top: number, reachM = 2.5): boolean {
  let x = 0, y = 0, z = 0;
  for (const q of p) { x += q[0]; y += q[1]; z += q[2]; }
  x /= p.length; y /= p.length; z /= p.length;
  const dx = x - f.x0, dy = y - f.y0, t = dx * f.ux + dy * f.uy, o = dx * f.nx + dy * f.ny;
  return t >= a0 - 0.05 && t <= a1 + 0.05 && z <= top + 0.05 && o >= -0.5 && o <= reachM;
}
