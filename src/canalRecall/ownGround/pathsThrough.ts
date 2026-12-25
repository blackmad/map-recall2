// Cycle paths run on across a driveway (David, 2026-12-25, Stadhouderskade at Park Centraal: "still some bad terrain here").
//
// The survey (BGT) gives a garage entrance its own polygon ("inrit") from the road to the gate, so the red cycle path
// stops on one side of it and starts again on the other. On the street the path runs on and the car crosses it: every
// photo looked at says so. Here the strip between the two ends goes to the path. The entrance is split, not covered:
// strip, entrance before it and entrance behind it share their edges, so there is still one owner per spot.
//
// Offline (scripts/own-ground/build-paths-through.ts), on the published roads-v1 cells. Pure and dependency-free.
import { kerbBetween, type EncodedLine, type RoadCell, type RoadClass, type RoadSurface } from './roadCells.js';

type P = [number, number];

/** A path's end is this wide (m); a longer contact is a path running along the entrance, not into it. */
export const END_MIN_M = 0.8, END_MAX_M = 9;
/** The longest entrance a path is carried across (m). */
export const ACROSS_MAX_M = 45;
/** How far either side of the path may turn between its end and the line to the other end (degrees). */
export const TURN_MAX_DEG = 40;
/** The two ends' widths, square to the path, differ by at most this factor. */
export const WIDTH_RATIO = 2;
/** A piece of entrance smaller than this (m²) left beside the strip goes to the strip. */
export const LEFTOVER_M2 = 0.4;
/** Nor is a piece kept that is nowhere wider than this (m). */
export const SLIVER_M = 0.6;
/** Where neither a bend nor a straight line fits, the entrance's own edge serves when it stays this close to the straight line (m). */
export const OWN_EDGE_M = 1.5;
/** Points along each side of the strip, so a bent path stays bent. */
const BEND_STEPS = 6;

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
const areaOf = (r: readonly P[]) => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return Math.abs(a / 2); };
const offLine = (a: P, b: P, v: P) => Math.abs((b[0] - a[0]) * (v[1] - a[1]) - (b[1] - a[1]) * (v[0] - a[0])) / (dist(a, b) || 1);
const degrees = (ax: number, ay: number, bx: number, by: number) => Math.abs(Math.atan2(ax * by - ay * bx, ax * bx + ay * by)) * 180 / Math.PI;
const tidy = (r: readonly P[]): P[] => r.filter((p, i) => !same(p, r[(i + r.length - 1) % r.length]));

const inside = (r: readonly P[], [x, y]: P): boolean => { let on = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) on = !on; return on; };

/** No edge of the ring crosses or touches another one than its neighbours. */
function simple(r: readonly P[]): boolean {
  const side = (p: P, q: P, v: P) => Math.sign((q[0] - p[0]) * (v[1] - p[1]) - (q[1] - p[1]) * (v[0] - p[0])), n = r.length;
  const on = (p: P, q: P, v: P) => side(p, q, v) === 0 && v[0] >= Math.min(p[0], q[0]) && v[0] <= Math.max(p[0], q[0]) && v[1] >= Math.min(p[1], q[1]) && v[1] <= Math.max(p[1], q[1]);
  if (n < 3) return false;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const a = r[i], b = r[(i + 1) % n], c = r[j], d = r[(j + 1) % n];
    if (same(a, c)) return false;
    if (j === i + 1) { if (on(a, b, d) || on(c, d, a)) return false; continue; }
    if ((j + 1) % n === i) { if (on(a, b, c) || on(c, d, b)) return false; continue; }
    if (on(a, b, c) || on(a, b, d) || on(c, d, a) || on(c, d, b) || (side(a, b, c) !== side(a, b, d) && side(c, d, a) !== side(c, d, b))) return false;
  }
  return true;
}

export interface ThroughPlace { /** Middle of the strip, local metres. */ x: number; y: number; /** Length along the path (m). */ m: number; m2: number }
export interface PathsThroughStats { strips: number; metres: number; m2: number; /** Two ends that face each other but whose strip does not fit in the entrance. */ unfit: number; where: ThroughPlace[] }

/** A new polygon and the old one whose paving it has, both by outline (decimetres). A strip has the path's. */
export interface MadePiece { cell: number; ring: [number, number][]; likeCell: number; like: [number, number][] }

interface Poly { s: RoadSurface; cell: number; rings: P[][]; changed: boolean; /** Split: its parts stand for it. */ gone?: boolean; /** The published polygon whose paving it has. */ like?: number }
/** A path's end on the entrance: `pts` in the entrance's ring order, the way each side of the path runs into the entrance. */
interface End { at: number; pts: P[]; poly: number; first: P; last: P }

/** Carries every cycle path across the `across` polygons (entrances) that cut it. The input is not changed; a second run finds nothing. */
export function pathsThrough(cells: readonly RoadCell[], across: ReadonlySet<RoadClass> = new Set<RoadClass>(['driveway'])): { cells: RoadCell[]; stats: PathsThroughStats; made: MadePiece[] } {
  const polys: Poly[] = [], owners = new Map<string, number[]>();
  const link = (i: number) => { for (const r of polys[i].rings) for (let a = 0; a < r.length; a++) { const k = edgeKey(r[a], r[(a + 1) % r.length]), l = owners.get(k); if (!l) owners.set(k, [i]); else if (!l.includes(i)) l.push(i); } };
  const unlink = (i: number) => { for (const r of polys[i].rings) for (let a = 0; a < r.length; a++) { const k = edgeKey(r[a], r[(a + 1) % r.length]), l = owners.get(k)?.filter(j => j !== i); if (l?.length) owners.set(k, l); else owners.delete(k); } };
  cells.forEach((cell, c) => cell.surfaces.forEach(s => {
    polys.push({ s, cell: c, rings: s.r.map(e => tidy(decode(e))), changed: false });
    if (s.h === 0) link(polys.length - 1);
  }));
  const stats: PathsThroughStats = { strips: 0, metres: 0, m2: 0, unfit: 0, where: [] };
  const kerbGone = new Set<string>(), kerbNew = new Map<number, P[][]>();
  const pathAt = (i: number, a: P, b: P): number => owners.get(edgeKey(a, b))?.find(j => j !== i && polys[j].s.c === 'cycle' && polys[j].s.k === 'cycle') ?? -1;

  /** The way the path's side runs on past `p`, one of the two corners of its end: from a metre and a half back along the side. */
  const runOn = (poly: Poly, p: P, inEnd: P): P | null => {
    for (const r of poly.rings) {
      const k = r.findIndex(q => same(q, p)), n = r.length;
      if (k < 0) continue;
      const dir = same(r[(k + 1) % n], inEnd) ? -1 : 1;
      let left = 15, a = r[k];
      for (let i = 1; i < n; i++) {
        const b = r[(k + dir * i + n * i) % n], m = dist(a, b);
        if (m >= left || i === n - 1) { const f = Math.min(1, left / (m || 1)), q: P = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], l = dist(q, p) || 1; return [(p[0] - q[0]) / l, (p[1] - q[1]) / l]; }
        left -= m; a = b;
      }
    }
    return null;
  };
  const endsOf = (i: number): End[] => {
    const r = polys[i].rings[0], n = r.length, hit = r.map((p, k) => pathAt(i, p, r[(k + 1) % n]));
    const out: End[] = [];
    if (hit.every(h => h >= 0)) return out;
    for (let k = 0; k < n; k++) {
      if (hit[k] < 0 || hit[(k + n - 1) % n] >= 0) continue;
      const pts: P[] = [r[k]];
      let m = k, len = 0;
      while (hit[m % n] >= 0) { len += dist(r[m % n], r[(m + 1) % n]); pts.push(r[(m + 1) % n]); m++; }
      if (len < END_MIN_M * 10 || len > END_MAX_M * 10) continue;
      const first = runOn(polys[hit[k]], pts[0], pts[1]), last = runOn(polys[hit[(m - 1) % n]], pts[pts.length - 1], pts[pts.length - 2]);
      if (first && last) out.push({ at: k, pts, poly: hit[k], first, last });
    }
    return out;
  };
  /** A side of the strip from `a` (running on along `da`) to `b` (whose own side runs on along `db`, towards `a`). */
  const bend = (a: P, da: P, b: P, db: P): P[] => {
    const l = dist(a, b), out: P[] = [a];
    if (l > 40) for (let k = 1; k < BEND_STEPS; k++) {
      const t = k / BEND_STEPS, t2 = t * t, t3 = t2 * t, h = [2 * t3 - 3 * t2 + 1, t3 - 2 * t2 + t, -2 * t3 + 3 * t2, t3 - t2];
      out.push([0, 1].map(d => Math.round(h[0] * a[d] + h[1] * l * da[d] + h[2] * b[d] - h[3] * l * db[d])) as P);
    }
    out.push(b);
    return tidyLine(out);
  };
  const turnMax = (a: P, da: P, b: P, db: P) => Math.max(degrees(da[0], da[1], b[0] - a[0], b[1] - a[1]), degrees(db[0], db[1], a[0] - b[0], a[1] - b[1]));
  /** Width of an end square to the path. */
  const wide = (e: End) => { const a = e.pts[0], b = e.pts[e.pts.length - 1], d = e.first; return Math.abs((b[0] - a[0]) * d[1] - (b[1] - a[1]) * d[0]); };

  const queue = polys.flatMap((p, i) => (p.s.h === 0 && across.has(p.s.c) && p.rings.length === 1 ? [i] : []));
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q], poly = polys[i], ends = endsOf(i);
    if (ends.length < 2) continue;
    const pairs: { a: End; b: End; turn: number; m: number }[] = [];
    for (let u = 0; u < ends.length; u++) for (let v = u + 1; v < ends.length; v++) {
      const a = ends[u], b = ends[v], a1 = a.pts[a.pts.length - 1], b0 = b.pts[0], b1 = b.pts[b.pts.length - 1], a0 = a.pts[0];
      const m = Math.max(dist(a1, b0), dist(b1, a0));
      if (m > ACROSS_MAX_M * 10 || Math.min(dist(a1, b0), dist(b1, a0)) < 5) continue;
      const w0 = wide(a), w1 = wide(b);
      if (Math.min(w0, w1) < END_MIN_M * 10 || Math.max(w0, w1) > WIDTH_RATIO * Math.min(w0, w1)) continue;
      const turn = Math.max(turnMax(a1, a.last, b0, b.first), turnMax(b1, b.last, a0, a.first));
      if (turn <= TURN_MAX_DEG) pairs.push({ a, b, turn, m });
    }
    pairs.sort((x, y) => x.turn - y.turn);
    let fit = false;
    for (const { a, b, m } of pairs) {
      const r = poly.rings[0], n = r.length, a0 = a.pts[0], a1 = a.pts[a.pts.length - 1], b0 = b.pts[0], b1 = b.pts[b.pts.length - 1];
      const chain = (from: P, to: P): P[] => { const s = r.findIndex(p => same(p, from)), out: P[] = [from]; for (let k = 1; k < n; k++) { const p = r[(s + k) % n]; out.push(p); if (same(p, to)) break; } return out; };
      const middle: P = [(a0[0] + a1[0] + b0[0] + b1[0]) / 4, (a0[1] + a1[1] + b0[1] + b1[1]) / 4];
      // Side by side: the entrance's own outline and the path's side. What is too small to be entrance goes to the strip.
      const sides = ([[a1, b0, a.last, b.first], [b1, a0, b.last, a.first]] as const).map(([p, t, dp, dt]) => {
        const out = chain(p, t);
        // The entrance's own edge is as good as straight there: the strip runs along it, so no needle stays behind.
        if (areaOf(out) < LEFTOVER_M2 * 100 || out.every(v => offLine(p, t, v) <= SLIVER_M * 10)) return { line: out, parts: [{ line: out, rest: null }], ok: true };
        for (const line of [bend(p, dp, t, dt), [p, t] as P[]]) {
          if (!line.slice(1).every((p1, k) => inside(r, [(line[k][0] + p1[0]) / 2, (line[k][1] + p1[1]) / 2]) && (k + 2 === line.length || inside(r, p1)))) continue;
          const rest = tidy([...out, ...line.slice(1, -1).reverse()]);
          if (rest.length < 3 || areaOf(rest) < 1) return { line: out, parts: [{ line: out, rest: null }], ok: true };
          if (simple(rest)) return { line, parts: [{ line, rest }], ok: true };
        }
        const parts = aroundCorners(r, out, middle);
        if (parts) return { line: parts.flatMap((q, k) => (k ? q.line.slice(1) : q.line)), parts, ok: true };
        // The survey often draws the crossing itself as a piece of its own: then its edge is the path's.
        return { line: out, parts: [{ line: out, rest: null }], ok: out.every(v => offLine(p, t, v) <= OWN_EDGE_M * 10) };
      });
      const strip = tidy([...a.pts, ...sides[0].line.slice(1), ...b.pts.slice(1), ...sides[1].line.slice(1, -1)]);
      const total = areaOf(strip) + sides.reduce((s, x) => s + x.parts.reduce((t, q) => t + (q.rest ? areaOf(q.rest) : 0), 0), 0);
      if (!sides.every(s => s.ok) || !simple(strip) || Math.abs(total - areaOf(r)) > 1) continue;
      unlink(i); poly.gone = true; poly.changed = true;
      const flush = poly.s.f === 1;
      for (const e of [a, b]) for (let k = 0; k + 1 < e.pts.length; k++) kerbGone.add(edgeKey(e.pts[k], e.pts[k + 1]));
      const { f: _flush, ...plain } = poly.s;
      polys.push({ s: { ...plain, c: 'cycle', k: 'cycle' }, cell: poly.cell, rings: [strip], changed: true, like: polys[a.poly].like ?? a.poly }); link(polys.length - 1);
      for (const s of sides.flatMap(x => x.parts)) if (s.rest) {
        polys.push({ s: poly.s, cell: poly.cell, rings: [s.rest], changed: true, like: poly.like ?? i }); link(polys.length - 1); queue.push(polys.length - 1);
        if (!flush && kerbBetween({ c: poly.s.c, h: 0 }, { c: 'cycle', h: 0 })) (kerbNew.get(poly.cell) ?? kerbNew.set(poly.cell, []).get(poly.cell)!).push(s.line);
      }
      // Where the strip now borders what the entrance bordered itself: a kerb to paving, none to the road.
      for (const s of sides.flatMap(x => x.parts)) if (!s.rest) for (let k = 0; k + 1 < s.line.length; k++) {
        const e = edgeKey(s.line[k], s.line[k + 1]), by = owners.get(e)?.find(j => j !== polys.length - 1 && !polys[j].gone && polys[j].s.c !== 'cycle');
        kerbGone.add(e);
        if (by !== undefined && !polys[by].s.f && kerbBetween({ c: polys[by].s.c, h: 0 }, { c: 'cycle', h: 0 })) (kerbNew.get(poly.cell) ?? kerbNew.set(poly.cell, []).get(poly.cell)!).push([s.line[k], s.line[k + 1]]);
      }
      const m2 = areaOf(strip) / 100, mid = strip.reduce((s, p) => [s[0] + p[0] / strip.length, s[1] + p[1] / strip.length], [0, 0]);
      stats.strips++; stats.metres += m / 10; stats.m2 += m2;
      stats.where.push({ x: Math.round(mid[0]) / 10, y: Math.round(mid[1]) / 10, m: Math.round(m) / 10, m2: Math.round(m2 * 10) / 10 });
      fit = true;
      break;
    }
    if (pairs.length && !fit) stats.unfit++;
  }

  const byCell = cells.map(() => [] as Poly[]);
  for (const p of polys) if (!p.gone) byCell[p.cell].push(p);
  const out = cells.map((cell, c): RoadCell => {
    const mine = byCell[c], runs = cell.kerbs.map(decode), cut = runs.some(r => r.some((p, k) => k + 1 < r.length && kerbGone.has(edgeKey(p, r[k + 1]))));
    if (!cut && !kerbNew.has(c) && mine.length === cell.surfaces.length && !mine.some(p => p.changed)) return cell;
    const kerbs: P[][] = [];
    for (const r of runs) {
      let cur: P[] = [r[0]];
      for (let k = 0; k + 1 < r.length; k++) {
        if (kerbGone.has(edgeKey(r[k], r[k + 1]))) { if (cur.length > 1) kerbs.push(cur); cur = [r[k + 1]]; } else cur.push(r[k + 1]);
      }
      if (cur.length > 1) kerbs.push(cur);
    }
    return { ...cell, surfaces: mine.map(p => (p.changed ? { ...p.s, r: p.rings.map(encode) } : p.s)), kerbs: [...kerbs, ...(kerbNew.get(c) ?? [])].map(encode) };
  });
  stats.metres = Math.round(stats.metres); stats.m2 = Math.round(stats.m2);
  const made = polys.flatMap((p): MadePiece[] => (p.like === undefined || p.gone ? [] : [{ cell: p.cell, ring: p.rings[0], likeCell: polys[p.like].cell, like: polys[p.like].rings[0] }]));
  return { cells: out, stats, made };
}

/** One stretch of a strip's side: its line, and the piece of entrance beside it. */
interface SidePart { line: P[]; rest: P[] | null }
/**
 * The side of a strip from the first to the last point of `out`, a stretch of the entrance's outline `ring`, drawn tight round the corners of the
 * outline that stick into the strip (it lies on `mid`'s side) by OWN_EDGE_M at most: one part from corner to corner. Null when a corner sticks in further.
 */
function aroundCorners(ring: readonly P[], out: readonly P[], mid: P): SidePart[] | null {
  const knots = [0, out.length - 1];
  for (let k = 0; k + 1 < knots.length;) {
    const a = out[knots[k]], b = out[knots[k + 1]], side = (q: P) => (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]);
    let far = 0, at = -1;
    for (let i = knots[k] + 1; i < knots[k + 1]; i++) { const d = offLine(a, b, out[i]); if (side(out[i]) * side(mid) > 0 && d > far) { far = d; at = i; } }
    if (far > OWN_EDGE_M * 10) return null;
    if (at < 0) k++; else knots.splice(k + 1, 0, at);
  }
  if (knots.length < 3) return null;
  const parts: SidePart[] = [];
  for (let k = 0; k + 1 < knots.length; k++) {
    const own = out.slice(knots[k], knots[k + 1] + 1), a = own[0], b = own[own.length - 1], rest = tidy(own.slice());
    if (own.length < 3 || rest.length < 3 || areaOf(rest) < LEFTOVER_M2 * 100) { parts.push({ line: own, rest: null }); continue; }
    if (!simple(rest) || !inside(ring, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2])) return null;
    parts.push({ line: [a, b], rest });
  }
  return parts;
}

/** A line without repeated points. */
function tidyLine(pts: readonly P[]): P[] { return pts.filter((p, i) => !i || !same(p, pts[i - 1])); }
