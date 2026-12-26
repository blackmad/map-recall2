/**
 * The pavement runs on to the stone edge beside a bridge (David, note 8aaf01b7: "broken pavement" at the Reguliersgracht).
 *
 * The survey's pavement stops at the quay wall's back and the map's shore lies up to three metres off it. Along a level quay
 * that strip of bare land passes for the wall's own top. Beside a bridge the pavement climbs and the land does not: a pale
 * wedge lay open between the two. There the strip gets the paving of the surface it lies against.
 */
import type { CopingPiece } from './bridgeWings.js';
import { emptyMesh, vertex, type MeshArrays } from './drape.js';
import type { RoadMesh } from './roadCells.js';
import type { HeightFn, Vec2 } from './surface.js';

/** Paved this far from a bridge's corner, m; further on the pavement and the land are level again. */
export const CORNER_REACH_M = 14;
/** The pavement is looked for this far inland of the stone, m: the map's shore is no further off. */
const STRIP_MAX_M = 3.5;
const LOOK_STEP_M = 0.1, ALONG_M = 0.5;
/** It goes in under the stone and over the pavement's edge by this much, m, and lies this much over the land. */
const LAP_M = 0.06, OVER_M = 0.015;

type Foot = { at: Vec2; z: number; in: Vec2 };

/**
 * `corners`: where the bridges' faces end; `paving(x, y)`: what the survey has there, null where nothing; `height`: what is ridden there; `capM`: the stone's width.
 * Per surface, the strips between the stone and it.
 */
export function cornerPaving(pieces: readonly CopingPiece[], corners: readonly Vec2[], capM: number, paving: (x: number, y: number) => RoadMesh | null, height: HeightFn): Partial<Record<RoadMesh, MeshArrays>> {
  const out: Partial<Record<RoadMesh, MeshArrays>> = {}, key = (p: ArrayLike<number>) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`;
  const near = pieces.filter(c => corners.some(e => Math.min(Math.hypot(c.a[0] - e[0], c.a[1] - e[1]), Math.hypot(c.b[0] - e[0], c.b[1] - e[1])) < CORNER_REACH_M));
  // At a corner both pieces look the same way inland, or a wedge stayed open between them.
  const ways = new Map<string, Vec2>();
  for (const c of near) for (const p of [c.a, c.b]) { const w = ways.get(key(p)) ?? [0, 0]; ways.set(key(p), [w[0] + c.in[0], w[1] + c.in[1]]); }
  const inland = (p: ArrayLike<number>, own: Vec2): Vec2 => { const w = ways.get(key(p))!, l = Math.hypot(w[0], w[1]); return l < 0.5 ? own : [w[0] / l, w[1] / l]; };
  /** Where the pavement begins, looking inland from the stone; null when it lies against it already, or there is none. */
  const hit = (f: Foot): { at: Vec2; of: RoadMesh; d: number } | null => {
    for (let d = capM; d <= STRIP_MAX_M; d += LOOK_STEP_M) {
      const x = f.at[0] + f.in[0] * d, y = f.at[1] + f.in[1] * d, of = paving(x, y);
      if (of) return { at: [f.at[0] + f.in[0] * (d + LAP_M), f.at[1] + f.in[1] * (d + LAP_M)], of, d };
    }
    return null;
  };
  for (const c of near) {
    const l = Math.hypot(c.b[0] - c.a[0], c.b[1] - c.a[1]), n = Math.max(1, Math.ceil(l / ALONG_M)), ia = inland(c.a, c.in), ib = inland(c.b, c.in);
    const feet = Array.from({ length: n + 1 }, (_, k): Foot => {
      const t = k / n, w: Vec2 = [ia[0] + (ib[0] - ia[0]) * t, ia[1] + (ib[1] - ia[1]) * t], wl = Math.hypot(w[0], w[1]) || 1;
      return { at: [c.a[0] + (c.b[0] - c.a[0]) * t, c.a[1] + (c.b[1] - c.a[1]) * t], z: c.a[2] + (c.b[2] - c.a[2]) * t, in: [w[0] / wl, w[1] / wl] };
    });
    const hits = feet.map(hit);
    for (let k = 0; k < n; k++) {
      const p = hits[k], q = hits[k + 1];
      if (!p || !q || p.of === 'grass' || Math.max(p.d, q.d) < capM + LOOK_STEP_M / 2) continue;
      const m = (out[p.of] ??= emptyMesh()), rows = [[feet[k], p], [feet[k + 1], q]].map(([f, h]) => {
        const foot = f as Foot, to = h as NonNullable<ReturnType<typeof hit>>, from: Vec2 = [foot.at[0] + foot.in[0] * (capM - LAP_M), foot.at[1] + foot.in[1] * (capM - LAP_M)];
        const z0 = foot.z - OVER_M, z1 = height(to.at[0], to.at[1]) + OVER_M;
        return [0, 0.5, 1].map(t => {
          const x = from[0] + (to.at[0] - from[0]) * t, y = from[1] + (to.at[1] - from[1]) * t, z = z0 + (z1 - z0) * t;
          return vertex(m, x, y, t === 0.5 ? Math.max(z, height(x, y) + OVER_M) : z);
        });
      });
      const [a, b] = rows;
      for (let r = 0; r < 2; r++) tri(m, a[r], b[r], b[r + 1]), tri(m, a[r], b[r + 1], a[r + 1]);
    }
  }
  return out;
}

/** A triangle that faces up. */
function tri(m: MeshArrays, a: number, b: number, c: number): void {
  const P = m.positions, up = (P[b * 3] - P[a * 3]) * (P[c * 3 + 1] - P[a * 3 + 1]) - (P[b * 3 + 1] - P[a * 3 + 1]) * (P[c * 3] - P[a * 3]);
  if (Math.abs(up) > 1e-6) m.indices.push(a, up > 0 ? b : c, up > 0 ? c : b);
}
