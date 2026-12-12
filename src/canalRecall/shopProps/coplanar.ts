// Coplanar overlaps (lane props-flags-20261211, David 12-11 06bc9b79 "tearing in the machines when I drive past"):
// two triangles of different colours in one plane, overlapping, z-fight as the camera moves. The laundromat's porthole
// disc sat with its front face on the washer's front (both at -1.07 m), so the dark glass and the steel tore in and out
// of each other. This finds such pairs in a triangle list (the shop rooms, the props) and can separate them: the later
// triangle of a pair (the detail drawn on a surface) moves out along its normal by `pushM`.
import type { V3 } from './kit.js';

/** Any triangle with a colour: a shop prop's PropTri, a retail front's FrontTri. */
export type CoTri = { p: readonly V3[]; hex: string };

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Planes closer than this (m) along a shared normal z-fight at street distance on a 24-bit depth buffer. */
export const COPLANAR_EPS_M = 0.0015;
/** How far the detail of a coplanar pair moves out of its surface (m): 4 mm, clear at 60 m and invisible at 1 m. */
export const COPLANAR_PUSH_M = 0.004;

type Prep = { t: CoTri; n: V3; d: number; u: V3; v: V3; area: number };
function prep(t: CoTri): Prep | null {
  const [a, b, c] = t.p, n0 = cross(sub(b, a), sub(c, a)), l = Math.hypot(...n0);
  if (l < 1e-9) return null;
  const n: V3 = [n0[0] / l, n0[1] / l, n0[2] / l];
  const u0 = Math.abs(n[0]) < 0.9 ? cross(n, [1, 0, 0]) : cross(n, [0, 1, 0]), ul = Math.hypot(...u0);
  const u: V3 = [u0[0] / ul, u0[1] / ul, u0[2] / ul], v = cross(n, u);
  return { t, n, d: dot(n, a), u, v, area: l / 2 };
}
type P2 = [number, number];
const proj = (p: Prep, q: V3): P2 => [dot(p.u, q), dot(p.v, q)];
/** Separating-axis test of two 2D triangles, shrunk so shared edges and touching corners do not count. */
function overlap2(a: P2[], b: P2[]): boolean {
  const shrink = (t: P2[]): P2[] => { const cx = (t[0][0] + t[1][0] + t[2][0]) / 3, cy = (t[0][1] + t[1][1] + t[2][1]) / 3; return t.map(([x, y]) => [cx + (x - cx) * 0.98, cy + (y - cy) * 0.98] as P2); };
  const A = shrink(a), B = shrink(b);
  for (const T of [A, B]) for (let i = 0; i < 3; i++) {
    const p = T[i], q = T[(i + 1) % 3], ax: P2 = [q[1] - p[1], p[0] - q[0]];
    const pa = A.map(s => s[0] * ax[0] + s[1] * ax[1]), pb = B.map(s => s[0] * ax[0] + s[1] * ax[1]);
    if (Math.max(...pa) <= Math.min(...pb) + 1e-6 || Math.max(...pb) <= Math.min(...pa) + 1e-6) return false;
  }
  return true;
}

/** Index pairs [i, j] (i < j) of differently coloured triangles facing the same way in one plane and overlapping. */
export function coplanarPairs(tris: readonly CoTri[], eps = COPLANAR_EPS_M): Array<[number, number]> {
  const preps = tris.map(prep), out: Array<[number, number]> = [];
  // Bucket by quantised normal so the pair loop only meets candidates.
  const buckets = new Map<string, number[]>();
  preps.forEach((p, i) => { if (!p) return; const k = p.n.map(x => Math.round(x * 50)).join(','); (buckets.get(k) ?? buckets.set(k, []).get(k)!).push(i); });
  for (const idx of buckets.values()) {
    idx.sort((i, j) => preps[i]!.d - preps[j]!.d);
    for (let a = 0; a < idx.length; a++) {
      const P = preps[idx[a]]!;
      for (let b = a + 1; b < idx.length; b++) {
        const Q = preps[idx[b]]!;
        if (Q.d - P.d > eps) break;
        if (P.t.hex === Q.t.hex || dot(P.n, Q.n) < 0.9995) continue;
        if (overlap2(P.t.p.map(q => proj(P, q)), Q.t.p.map(q => proj(P, q)))) out.push(idx[a] < idx[b] ? [idx[a], idx[b]] : [idx[b], idx[a]]);
      }
    }
  }
  return out;
}

/** The list with every coplanar pair separated: the later triangle (drawn on the earlier surface) moves out by
 *  `pushM` along its normal, pass by pass (a label on a panel on a shelf takes two steps) up to `passes`. A pair-free
 *  list comes back unchanged (the same array), so rooms without overlaps stay byte-identical. */
export function separateCoplanar<T extends CoTri>(tris: T[], pushM = COPLANAR_PUSH_M, passes = 4): T[] {
  let cur = tris;
  for (let k = 0; k < passes; k++) {
    const pairs = coplanarPairs(cur);
    if (!pairs.length) break;
    const moved = new Set<number>(pairs.map(([, j]) => j));
    cur = cur.map((t, i) => {
      if (!moved.has(i)) return t;
      const p = prep(t)!, o: V3 = [p.n[0] * pushM, p.n[1] * pushM, p.n[2] * pushM];
      return { ...t, p: t.p.map(q => [q[0] + o[0], q[1] + o[1], q[2] + o[2]] as V3) };
    });
  }
  return cur;
}
