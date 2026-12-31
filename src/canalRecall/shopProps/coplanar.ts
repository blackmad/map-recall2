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
/** The two triangles of a pair in the first one's plane, x y three times; written over by every pair (a street of shops asks for millions). */
const A2 = new Float64Array(6), B2 = new Float64Array(6);
/** `t` in the plane of `p`, shrunk so shared edges and touching corners do not count. */
function projShrunk(p: Prep, t: CoTri, out: Float64Array): void {
  for (let i = 0; i < 3; i++) { out[i * 2] = dot(p.u, t.p[i]); out[i * 2 + 1] = dot(p.v, t.p[i]); }
  const cx = (out[0] + out[2] + out[4]) / 3, cy = (out[1] + out[3] + out[5]) / 3;
  for (let i = 0; i < 3; i++) { out[i * 2] = cx + (out[i * 2] - cx) * 0.98; out[i * 2 + 1] = cy + (out[i * 2 + 1] - cy) * 0.98; }
}
/** Separating-axis test of the two triangles in `A2` and `B2`. */
function overlap2(): boolean {
  for (let k = 0; k < 6; k++) {
    const T = k < 3 ? A2 : B2, i = (k % 3) * 2, j = ((k + 1) % 3) * 2, ax = T[j + 1] - T[i + 1], ay = T[i] - T[j];
    const a0 = A2[0] * ax + A2[1] * ay, a1 = A2[2] * ax + A2[3] * ay, a2 = A2[4] * ax + A2[5] * ay;
    const b0 = B2[0] * ax + B2[1] * ay, b1 = B2[2] * ax + B2[3] * ay, b2 = B2[4] * ax + B2[5] * ay;
    if (Math.max(a0, a1, a2) <= Math.min(b0, b1, b2) + 1e-6 || Math.max(b0, b1, b2) <= Math.min(a0, a1, a2) + 1e-6) return false;
  }
  return true;
}

/** Index pairs [i, j] (i < j) of differently coloured triangles facing the same way in one plane and overlapping. */
export function coplanarPairs(tris: readonly CoTri[], eps = COPLANAR_EPS_M): Array<[number, number]> {
  return pairsOf(tris.map(prep), eps);
}
/** `moved`: the triangles that moved since the list was last asked; two that both stood still can't have become a pair. */
function pairsOf(preps: readonly (Prep | null)[], eps = COPLANAR_EPS_M, moved?: ReadonlySet<number>): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  // Bucket by quantised normal (each part -50 to 50) so the pair loop only meets candidates.
  const buckets = new Map<number, number[]>();
  preps.forEach((p, i) => {
    if (!p) return;
    const k = (Math.round(p.n[0] * 50) + 50) * 10201 + (Math.round(p.n[1] * 50) + 50) * 101 + Math.round(p.n[2] * 50) + 50, here = buckets.get(k);
    if (here) here.push(i); else buckets.set(k, [i]);
  });
  for (const idx of buckets.values()) {
    idx.sort((i, j) => preps[i]!.d - preps[j]!.d);
    for (let a = 0; a < idx.length; a++) {
      const P = preps[idx[a]]!;
      const still = moved !== undefined && !moved.has(idx[a]);
      let u0 = NaN, u1 = NaN;
      for (let b = a + 1; b < idx.length; b++) {
        const Q = preps[idx[b]]!;
        if (Q.d - P.d > eps) break;
        if (still && !moved!.has(idx[b])) continue;
        if (P.t.hex === Q.t.hex || dot(P.n, Q.n) < 0.9995) continue;
        if (u0 !== u0) { projShrunk(P, P.t, A2); u0 = Math.min(A2[0], A2[2], A2[4]); u1 = Math.max(A2[0], A2[2], A2[4]); }
        projShrunk(P, Q.t, B2);
        // Beside each other along the plane: no need to ask the six edges.
        if (Math.min(B2[0], B2[2], B2[4]) > u1 || Math.max(B2[0], B2[2], B2[4]) < u0) continue;
        if (overlap2()) out.push(idx[a] < idx[b] ? [idx[a], idx[b]] : [idx[b], idx[a]]);
      }
    }
  }
  return out;
}

/** The list with every coplanar pair separated: the later triangle (drawn on the earlier surface) moves out by
 *  `pushM` along its normal, pass by pass (a label on a panel on a shelf takes two steps) up to `passes`. A pair-free
 *  list comes back unchanged (the same array), so rooms without overlaps stay byte-identical. */
export function separateCoplanar<T extends CoTri>(tris: T[], pushM = COPLANAR_PUSH_M, passes = 4): T[] {
  let cur = tris, preps = tris.map(prep), moved: Set<number> | undefined;
  for (let k = 0; k < passes; k++) {
    const pairs = pairsOf(preps, COPLANAR_EPS_M, moved);
    if (!pairs.length) break;
    const out = moved = new Set<number>(pairs.map(([, j]) => j));
    cur = cur.map((t, i) => {
      if (!out.has(i)) return t;
      const p = preps[i]!, o: V3 = [p.n[0] * pushM, p.n[1] * pushM, p.n[2] * pushM];
      return { ...t, p: t.p.map(q => [q[0] + o[0], q[1] + o[1], q[2] + o[2]] as V3) };
    });
    const next = cur;
    preps = preps.map((p, i) => (out.has(i) ? prep(next[i]) : p));
  }
  return cur;
}
