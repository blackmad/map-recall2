// How far a hand-built model's own glazing bars stand in front of a shop window's glass. The live shop's name hung on the
// glass, so the bars cut through its letters (David on Mister B, 2026-12-25: "why is mister b sign behind the window
// divisions"). Pure: the extractor (scripts/retail-fit/extract-glb-apertures.ts) writes it per opening as `barOutM`.
import type { HostOpening } from './types.js';

/** Farther out than this is an awning, a lamp or a canopy, not a bar of the window. */
export const BAR_MAX_OUT_M = 0.3;
const EDGE_M = 0.08, FACING = 0.9;

type Soup = { positions: ArrayLike<number>; indices?: ArrayLike<number> | null };

/** Metres the outermost bar stands before the glass, 0 when nothing does. A face counts when its middle lies in the opening. */
export function barsInFront(op: Pick<HostOpening, 'base' | 'n' | 't' | 'widthM' | 'sillM' | 'crownM'>, solids: readonly Soup[]): number {
  const [bx, by, bz] = op.base, [nx, nz] = op.n, [tx, tz] = op.t, half = op.widthM / 2 - EDGE_M, h = op.crownM - op.sillM;
  let out = 0;
  for (const s of solids) {
    const P = s.positions, I = s.indices, count = I ? I.length : P.length / 3;
    for (let i = 0; i + 2 < count; i += 3) {
      const [a, b, c] = [0, 1, 2].map(k => (I ? I[i + k] : i + k) * 3);
      const mx = (P[a] + P[b] + P[c]) / 3 - bx, my = (P[a + 1] + P[b + 1] + P[c + 1]) / 3 - by, mz = (P[a + 2] + P[b + 2] + P[c + 2]) / 3 - bz;
      const d = mx * nx + mz * nz;
      if (d <= out || d > BAR_MAX_OUT_M || my < EDGE_M || my > h - EDGE_M || Math.abs(mx * tx + mz * tz) > half) continue;
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
      const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx, l = Math.hypot(cx, cy, cz);
      if (l > 1e-9 && Math.abs(cx * nx + cz * nz) / l > FACING) out = d;
    }
  }
  return out > 0.005 ? out : 0;
}
