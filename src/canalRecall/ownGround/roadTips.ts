// Rounded pavement tips (lane small-pieces-20261222, plan section 16 kind E; David's screenshot of the Jan Vrijmanstraat).
//
// Where a parking bay or a lane ends at a slant, the survey's paved island, berm or footway runs out to a point between
// two pieces of road. Drawn 14 cm up with a kerb on both sides it is a stone needle, some of them metres long; on the
// street the kerb goes round the end. The survey gives the corner and not its rounding, so the tip is cut where it is
// TIP_WIDTH_M across and closed with a curve, and what was cut goes to the road beside it.
//
// The pieces share their corner points across cells (topoSimplify.ts), so the cut puts the same new points in every
// polygon and kerb it touches: no gap, no overlap. Offline (scripts/own-ground/build-road-tips.ts), after the flush
// verges (roadVerges.ts), whose flags it reads. Pure and dependency-free.

import type { EncodedLine, RoadCell, RoadSurface } from './roadCells.js';

type P = [number, number];

/** A tip is cut where it is this wide (m). */
export const TIP_WIDTH_M = 0.8;
/** A corner is a tip when that width is only reached this many widths back from the point (0.9: sharper than about 67 degrees). */
export const TIP_SHARPNESS = 0.9;
/**
 * Blunter corners, up to a square one, are rounded too: from the saddle a flared 70 degree bay end reads as a needle just
 * the same (Jan Vrijmanstraat), and no kerb turns a square corner. Only a plain corner: the width grows evenly from the
 * point (half of it half-way, within CORNER_EVEN), so the ends of narrow dividers and beds keep their shape.
 */
export const CORNER_SHARPNESS = 0.68, CORNER_EVEN = 0.08;
/** Never cut more than this off (m, along either side); a longer needle is left and counted. */
export const TIP_MAX_CUT_M = 4;
/** A tip keeps widening: over the last TIP_GROW_BACK_M before the cut by at least TIP_GROW_M. A narrow strip does not, and stays. */
export const TIP_GROW_BACK_M = 0.6, TIP_GROW_M = 0.15;
/** How far the curve reaches beyond the cut, as a share of the width: the roundest that stays inside the tip (0 is a straight cut). */
const BULGES = [0.4, 0.3, 0.2, 0.1, 0] as const;

const LOW: ReadonlySet<string> = new Set(['carriage', 'parking', 'cycle']);

const decode = (e: readonly number[]): P[] => {
  const out: P[] = [];
  let x = 0, y = 0;
  for (let i = 0; i + 1 < e.length; i += 2) { x += e[i]; y += e[i + 1]; out.push([x, y]); }
  return out;
};
const encode = (pts: readonly P[]): EncodedLine => {
  const out: number[] = [];
  let x = 0, y = 0;
  for (const [px, py] of pts) { out.push(px - x, py - y); x = px; y = py; }
  return out;
};
const same = (a: P, b: P) => a[0] === b[0] && a[1] === b[1];
const edgeKey = (a: P, b: P): string => (a[0] < b[0] || (a[0] === b[0] && a[1] <= b[1]) ? `${a[0]},${a[1]}|${b[0]},${b[1]}` : `${b[0]},${b[1]}|${a[0]},${a[1]}`);
const dist = (a: P, b: P) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const signed = (r: readonly P[]) => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return a / 2; };
/** A closed ring without repeated points and without a there-and-back spike. */
const tidy = (r: readonly P[]): P[] => {
  const out = r.filter((p, i) => !same(p, r[(i + r.length - 1) % r.length]));
  for (let i = 0; out.length > 3 && i < out.length;) {
    if (same(out[(i + out.length - 1) % out.length], out[(i + 1) % out.length])) { out.splice(Math.max(i, (i + 1) % out.length), 1); out.splice(Math.min(i, (i + 1) % (out.length + 1)), 1); i = 0; } else i++;
  }
  return out;
};

/** No edge crosses or touches another one than its neighbours. */
const simple = (r: readonly P[]): boolean => {
  const side = (p: P, q: P, v: P) => Math.sign((q[0] - p[0]) * (v[1] - p[1]) - (q[1] - p[1]) * (v[0] - p[0])), n = r.length;
  const on = (p: P, q: P, v: P) => side(p, q, v) === 0 && v[0] >= Math.min(p[0], q[0]) && v[0] <= Math.max(p[0], q[0]) && v[1] >= Math.min(p[1], q[1]) && v[1] <= Math.max(p[1], q[1]);
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const a = r[i], b = r[(i + 1) % n], c = r[j], d = r[(j + 1) % n];
    if (same(a, c)) return false;
    if (j === i + 1) { if (on(a, b, d) || on(c, d, a)) return false; continue; }
    if ((j + 1) % n === i) { if (on(a, b, c) || on(c, d, b)) return false; continue; }
    if (on(a, b, c) || on(a, b, d) || on(c, d, a) || on(c, d, b) || (side(a, b, c) !== side(a, b, d) && side(c, d, a) !== side(c, d, b))) return false;
  }
  return true;
};

export interface TipStats { /** Tips rounded, by class. */ rounded: Record<string, number>; /** Needles left as they are: longer than TIP_MAX_CUT_M, or the piece has no body behind the point. */ left: number; cutM2: number; where: [number, number, string][] }

interface Poly { s: RoadSurface; cell: number; rings: P[][]; changed: boolean }
/** From the tip along one side: the points passed, and the point `d` on (dm). Null where the side stops lying along a road. */
interface Side { pts: P[]; at: P }

/** Rounds the sharp raised tips of a whole city's cells. The input is not changed; a second run finds nothing. */
export function roundTips(cells: readonly RoadCell[]): { cells: RoadCell[]; stats: TipStats } {
  const polys: Poly[] = [], owners = new Map<string, number[]>();
  const link = (i: number, r: readonly P[]) => { for (let a = 0; a < r.length; a++) { const k = edgeKey(r[a], r[(a + 1) % r.length]), l = owners.get(k); if (!l) owners.set(k, [i]); else if (!l.includes(i)) l.push(i); } };
  const unlink = (i: number, r: readonly P[]) => { for (let a = 0; a < r.length; a++) { const k = edgeKey(r[a], r[(a + 1) % r.length]), l = owners.get(k)?.filter(j => j !== i); if (l?.length) owners.set(k, l); else owners.delete(k); } };
  cells.forEach((cell, c) => cell.surfaces.forEach(s => {
    const rings = s.r.map(decode);
    polys.push({ s, cell: c, rings, changed: false });
    if (s.h === 0) for (const r of rings) link(polys.length - 1, r);
  }));
  const kerbs: (P[] | null)[][] = cells.map(c => c.kerbs.map(decode)), kerbAt = new Map<string, [number, number]>(), kerbChanged = new Set<number>();
  const linkKerb = (c: number, k: number) => { const r = kerbs[c][k]!; for (let i = 0; i + 1 < r.length; i++) kerbAt.set(edgeKey(r[i], r[i + 1]), [c, k]); };
  kerbs.forEach((runs, c) => runs.forEach((_, k) => linkKerb(c, k)));

  const stats: TipStats = { rounded: {}, left: 0, cutM2: 0, where: [] };
  const roadAcross = (i: number, a: P, b: P): number => {
    const l = owners.get(edgeKey(a, b));
    if (l?.length !== 2) return -1;
    const j = l[0] === i ? l[1] : l[0];
    return LOW.has(polys[j].s.c) ? j : -1;
  };
  const W = TIP_WIDTH_M * 10, MAX = TIP_MAX_CUT_M * 10;
  const walk = (i: number, r: readonly P[], t: number, dir: 1 | -1, d: number): Side | null => {
    const pts: P[] = [], n = r.length;
    let left = d;
    for (let k = 0; k < n - 1; k++) {
      const a = r[(t + dir * k + n * (k + 1)) % n], b = r[(t + dir * (k + 1) + n * (k + 2)) % n], m = dist(a, b);
      if (roadAcross(i, a, b) < 0) return null;
      if (left <= m) {
        const at: P = [Math.round(a[0] + (b[0] - a[0]) * left / m), Math.round(a[1] + (b[1] - a[1]) * left / m)];
        return { pts, at: same(at, a) ? a : at };
      }
      pts.push(b);
      left -= m;
    }
    return null;
  };

  /** Points this run put in: never a corner to round again. */
  const made = new Set<string>();
  const roundAt = (i: number, t: number): boolean => {
    const poly = polys[i], r = poly.rings[0], n = r.length, T = r[t], sign = Math.sign(signed(r));
    const a = r[(t + n - 1) % n], b = r[(t + 1) % n];
    if (((T[0] - a[0]) * (b[1] - T[1]) - (T[1] - a[1]) * (b[0] - T[0])) * sign <= 0) return false;
    if (roadAcross(i, a, T) < 0 || roadAcross(i, T, b) < 0) return false;
    let back: Side | null = null, on: Side | null = null, d = Math.ceil(W / 2);
    for (; d <= MAX; d++) {
      back = walk(i, r, t, -1, d); on = walk(i, r, t, 1, d);
      if (!back || !on || dist(back.at, on.at) >= W) break;
    }
    const long = d > MAX;
    if (long || !back || !on) { if (long) stats.left++; return false; }
    const width = dist(back.at, on.at);
    if (d < TIP_SHARPNESS * width) {
      const h1 = walk(i, r, t, -1, Math.round(d / 2)), h2 = walk(i, r, t, 1, Math.round(d / 2));
      if (d < CORNER_SHARPNESS * width || made.has(`${T}`) || back.pts.length || on.pts.length || !h1 || !h2 || Math.abs(dist(h1.at, h2.at) / width - Math.round(d / 2) / d) > CORNER_EVEN) return false;
      // Behind the corner the piece goes on: the sides run on past the cut.
      if (!walk(i, r, t, -1, 1.5 * d) || !walk(i, r, t, 1, 1.5 * d)) return false;
    }
    const A = back.at, B = on.at, nearA = walk(i, r, t, -1, d - TIP_GROW_BACK_M * 10), nearB = walk(i, r, t, 1, d - TIP_GROW_BACK_M * 10);
    if (!nearA || !nearB || dist(A, B) - dist(nearA.at, nearB.at) < TIP_GROW_M * 10) return false;
    // The chain that goes: A … T … B, and the curve that takes its place.
    const chain = tidyLine([A, ...back.pts.slice().reverse(), T, ...on.pts, B]);
    const M: P = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], u: P = [T[0] - M[0], T[1] - M[1]], ul = Math.hypot(...u) || 1, wide = dist(A, B);
    const curveOf = (bulge: number): P[] => tidyLine([A, ...(bulge ? [1, 2, 3] : []).map((k): P => { const f = k * Math.PI / 4, c = Math.cos(f), h = Math.sin(f) * bulge * wide / ul; return [Math.round(M[0] + (A[0] - M[0]) * c + u[0] * h), Math.round(M[1] + (A[1] - M[1]) * c + u[1] * h)]; }), B]);
    const tipOf = (c: readonly P[]) => [...chain, ...c.slice(1, -1).reverse()];
    const curve = BULGES.map(curveOf).find(c => simple(tipOf(c)));
    if (!curve) return false;
    const cut = signed(tipOf(curve)) * sign;
    const body = Math.abs(signed(r));
    if (cut <= 0) return false;
    if (body - cut < cut) { stats.left++; return false; }

    // Put A and B on the edges they lie on, in every polygon and kerb that has them.
    const chainEnds: [P, P, P][] = [];
    const prev = back.pts.at(-1) ?? T, next = on.pts.at(-1) ?? T;
    const nb = (dir: 1 | -1, k: number): P => r[(t + dir * k + n * (k + 1)) % n];
    const beyondA = nb(-1, back.pts.length + 1), beyondB = nb(1, on.pts.length + 1);
    if (!same(A, beyondA) && !same(A, prev)) chainEnds.push([beyondA, A, prev]);
    if (!same(B, beyondB) && !same(B, next)) chainEnds.push([beyondB, B, next]);
    for (const [p, q, s] of chainEnds) {
      for (const j of [...(owners.get(edgeKey(p, s)) ?? [])]) {
        polys[j].changed = true;
        polys[j].rings = polys[j].rings.map(ring => { const w = ring.flatMap((v, k): P[] => { const z = ring[(k + 1) % ring.length]; return edgeKey(v, z) === edgeKey(p, s) ? [v, q] : [v]; }); if (w.length !== ring.length) { unlink(j, ring); link(j, w); } return w; });
      }
      const at = kerbAt.get(edgeKey(p, s));
      if (at) {
        const run = kerbs[at[0]][at[1]]!;
        kerbAt.delete(edgeKey(p, s));
        kerbs[at[0]][at[1]] = run.flatMap((v, k): P[] => (k + 1 < run.length && edgeKey(v, run[k + 1]) === edgeKey(p, s) ? [v, q] : [v]));
        linkKerb(at[0], at[1]); kerbChanged.add(at[0]);
      }
    }
    // The road with the longest piece of the chain takes the tip.
    const across = new Map<number, number>();
    for (let k = 0; k + 1 < chain.length; k++) { const j = roadAcross(i, chain[k], chain[k + 1]); if (j >= 0) across.set(j, (across.get(j) ?? 0) + dist(chain[k], chain[k + 1])); }
    const taker = [...across].sort((x, y) => y[1] - x[1] || x[0] - y[0])[0][0];
    let s = 0;
    while (roadAcross(i, chain[s], chain[s + 1]) !== taker) s++;
    let e = s + 1;
    while (e + 1 < chain.length && roadAcross(i, chain[e], chain[e + 1]) === taker) e++;
    // chain[s..e] in the taker's ring becomes: back to A, along the curve, and from B back to chain[e].
    const round: P[] = [...chain.slice(0, s + 1).reverse(), ...curve.slice(1, -1), ...chain.slice(e).reverse()];
    const swap = (j: number, from: readonly P[], to: readonly P[]): boolean => {
      for (let k = 0; k < polys[j].rings.length; k++) {
        const ring = polys[j].rings[k], N = ring.length;
        for (const flip of [false, true]) {
          const f = flip ? from.slice().reverse() : from;
          for (let o = 0; o < N; o++) {
            if (!f.every((p, m) => same(p, ring[(o + m) % N]))) continue;
            const rest = Array.from({ length: N - f.length }, (_, m) => ring[(o + f.length + m) % N]);
            const w = tidy([...(flip ? to.slice().reverse() : to), ...rest]);
            if (w.length < 3) return false;
            unlink(j, ring); link(j, w);
            polys[j].rings = polys[j].rings.map((q, m) => (m === k ? w : q));
            polys[j].changed = true;
            return true;
          }
        }
      }
      return false;
    };
    const before = polys[taker].rings;
    if (!swap(taker, chain.slice(s, e + 1), round)) return false;
    if (!swap(i, chain, curve)) { for (const q of polys[taker].rings) unlink(taker, q); polys[taker].rings = before; for (const q of before) link(taker, q); return false; }

    for (const p of curve) made.add(`${p}`);
    // The kerb goes round the end.
    const gone = new Set<string>();
    for (let k = 0; k + 1 < chain.length; k++) gone.add(edgeKey(chain[k], chain[k + 1]));
    const runs = new Map<string, [number, number]>();
    for (const k of gone) { const at = kerbAt.get(k); if (at) runs.set(at.join(), at); kerbAt.delete(k); }
    if (runs.size) {
      const pieces: [number, P[]][] = [];
      for (const [c, k] of runs.values()) {
        const run = kerbs[c][k]!;
        let cur: P[] = [run[0]];
        for (let m = 0; m + 1 < run.length; m++) {
          if (gone.has(edgeKey(run[m], run[m + 1]))) { if (cur.length > 1) pieces.push([c, cur]); cur = [run[m + 1]]; } else cur.push(run[m + 1]);
        }
        if (cur.length > 1) pieces.push([c, cur]);
        kerbs[c][k] = null; kerbChanged.add(c);
      }
      const home = [...runs.values()][0][0];
      let arc: P[] = curve;
      const join = (end: P) => {
        const m = pieces.findIndex(([c, p]) => c === home && (same(p[0], end) || same(p[p.length - 1], end)));
        if (m < 0) return;
        const p = pieces.splice(m, 1)[0][1];
        arc = same(end, arc[0]) ? [...(same(p[p.length - 1], end) ? p : p.slice().reverse()), ...arc.slice(1)] : [...arc.slice(0, -1), ...(same(p[0], end) ? p : p.slice().reverse())];
      };
      join(A); join(B);
      for (const [c, p] of [...pieces, [home, arc] as [number, P[]]]) { kerbs[c].push(p); linkKerb(c, kerbs[c].length - 1); }
    }
    stats.rounded[poly.s.c] = (stats.rounded[poly.s.c] ?? 0) + 1;
    stats.cutM2 += cut / 100;
    stats.where.push([T[0] / 10, T[1] / 10, poly.s.c]);
    return true;
  };

  polys.forEach((p, i) => {
    if (p.s.h !== 0 || p.s.f || LOW.has(p.s.c) || !p.rings[0]?.length) return;
    for (let t = 0; t < p.rings[0].length; t++) if (roundAt(i, t)) t = -1;
  });
  stats.cutM2 = Math.round(stats.cutM2);
  let at = 0;
  const out = cells.map((cell, c): RoadCell => {
    const mine = polys.slice(at, at += cell.surfaces.length);
    if (!kerbChanged.has(c) && !mine.some(p => p.changed)) return cell;
    return { ...cell, surfaces: mine.map(p => (p.changed ? { ...p.s, r: p.rings.map(encode) } : p.s)), kerbs: kerbs[c].flatMap(k => (k ? [encode(k)] : [])) };
  });
  return { cells: out, stats };
}

/** A line without repeated points. */
function tidyLine(pts: readonly P[]): P[] { return pts.filter((p, i) => !i || !same(p, pts[i - 1])); }
