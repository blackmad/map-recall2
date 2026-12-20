// Is a street clear to ride? Along a line, at rider width and from 0.4 m over its ground to 2.5 m up, no drawn triangle may
// cross it (the box check-under-rail.ts judges by).
import type { BuiltCell } from '../../src/canalRecall/ownGround/groundCell.ts';

export const RIDER_HALF_M = 0.6, RIDER_LOW_M = 0.4, RIDER_HIGH_M = 2.5;

/** What stands across the rider along `line` (x, y, street z): layer -> the lowest height over the street, metres. */
export function acrossRider(cells: readonly BuiltCell[], line: readonly (readonly [number, number, number])[], /** Filled with the half metres along the line where each layer stands. */ where?: Map<string, Set<number>>): Map<string, number> {
  const found = new Map<string, number>();
  for (const c of cells) for (const [layer, m] of Object.entries(c.layers)) {
    if (!m?.indices) continue;
    const P = m.positions, I = m.indices;
    let run = 0;
    for (let i = 0; i + 1 < line.length; i++) {
      const [ax, ay, z0] = line[i], [bx, by, z1] = line[i + 1], L = Math.hypot(bx - ax, by - ay);
      if (L < 1e-6) continue;
      const s0 = run; run += L;
      const ux = (bx - ax) / L, uy = (by - ay) / L;
      for (let t = 0; t < I.length; t += 3) {
        // The triangle clipped to the rider's box: (along, across, height over the street's own line).
        let poly: number[][] = [];
        for (let q = 0; q < 3; q++) { const j = I[t + q] * 3, x = P[j] - ax, y = P[j + 1] - ay, s = x * ux + y * uy; poly.push([s, y * ux - x * uy, P[j + 2] - (z0 + (z1 - z0) * s / L)]); }
        for (const [a, lo, hi] of [[0, 0, L], [1, -RIDER_HALF_M, RIDER_HALF_M], [2, RIDER_LOW_M, RIDER_HIGH_M]] as const) for (const [lim, sign] of [[lo, 1], [hi, -1]] as const) {
          if (!poly.length) break;
          const out: number[][] = [];
          for (let q = 0; q < poly.length; q++) { const A = poly[q], B = poly[(q + 1) % poly.length], da = (A[a] - lim) * sign, db = (B[a] - lim) * sign; if (da > 1e-6) out.push(A); if ((da > 1e-6) !== (db > 1e-6)) { const w = da / (da - db); out.push(A.map((v, n) => v + (B[n] - v) * w)); } }
          poly = out;
        }
        if (poly.length < 3) continue;
        found.set(layer, Math.min(found.get(layer) ?? 99, ...poly.map(q => q[2])));
        if (where) { const at = where.get(layer) ?? where.set(layer, new Set()).get(layer)!, s = poly.map(q => q[0] + s0); for (let n = Math.floor(Math.min(...s) * 2); n <= Math.floor(Math.max(...s) * 2); n++) at.add(n); }
      }
    }
  }
  return found;
}
