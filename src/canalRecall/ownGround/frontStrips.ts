/**
 * The strip between a pavement and the house fronts, paved at the pavement's level.
 *
 * The survey files the ground a house keeps in front of it (under a stoop, along a shop window) as a yard. A yard the aerial
 * photo shows green is drawn as grass; a paved one was left as bare land, 8 to 12 cm under the pavement, so a ditch ran along
 * the fronts (David's older note dc7836ba, 52.373299, 4.897913; about 48,500 such places, 2026-12-26).
 *
 * `frontStrips` looks outwards from every pavement edge that borders on nothing surveyed. Where a building stands within
 * STRIP_MAX_M with nothing else between, the pavement runs on to it. The strip shares the pavement's own edge points, so no
 * seam opens between the two; it drapes on the ground like the pavement, so a front that lies lower stays lower.
 * Offline (scripts/own-ground/build-front-strips.ts). Pure.
 */
import { type EncodedLine, type RoadCell, type RoadClass } from './roadCells.js';

type P = [number, number];
/** The widest strip paved (m); a wider yard is a yard. And the narrowest. */
export const STRIP_MAX_M = 4, STRIP_MIN_M = 0.25;
/** A strip runs this far on under the front (m), so no crack shows along the wall. */
const UNDER_M = 0.3;
/** A gap between two houses no longer than this is passed over (m), and a strip shorter than the second is left out. */
const ALLEY_M = 3, SHORT_M = 1;
/** Points along the edge at most this far apart (m), and how far the far side may be simplified (dm). */
const STEP_M = 0.75, SIMPLIFY_DM = 1;
/** A quay keeps its stone edge: no strip comes nearer to the water than this (m). */
const QUAY_M = 0.6;
/** A corner sharper than this (radians). */
const SHARP = 0.5;
/** Where the ground rises or falls more than this between pavement and front (rise over run), the yard is a bank and keeps its own surface. */
const SLOPE_MAX = 0.12;
const HIGH: ReadonlySet<RoadClass> = new Set<RoadClass>(['foot', 'pedestrian', 'square']);

/** A paved strip: its ring in decimetres, counter-clockwise, and the pavement it carries on. */
export interface FrontStrip { ring: P[]; m2: number; cell: number; like: number; /** Its edges along the pavement, longest first. */ metres: number }

const decode = (e: readonly number[]): P[] => { const out: P[] = []; let x = 0, y = 0; for (let i = 0; i + 1 < e.length; i += 2) { x += e[i]; y += e[i + 1]; out.push([x, y]); } return out; };
const encode = (pts: readonly P[]): EncodedLine => { const out: number[] = []; let x = 0, y = 0; for (const [a, b] of pts) { out.push(a - x, b - y); x = a; y = b; } return out; };
const signed = (r: readonly P[]) => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return a / 2; };
const key = (p: P) => `${p[0]},${p[1]}`;

/** Walls and other edges on a grid: what a ray from a point meets first. */
class Edges {
  private readonly grid = new Map<number, number[]>();
  private readonly at: number[] = [];
  constructor(private readonly size = 50) {}
  private id(i: number, j: number) { return (i + 5000) * 10000 + j + 5000; }
  add(a: P, b: P, wall: boolean): void {
    const n = this.at.length / 5, s = this.size; this.at.push(a[0], a[1], b[0], b[1], wall ? 1 : 0);
    for (let i = Math.floor(Math.min(a[0], b[0]) / s); i <= Math.floor(Math.max(a[0], b[0]) / s); i++) for (let j = Math.floor(Math.min(a[1], b[1]) / s); j <= Math.floor(Math.max(a[1], b[1]) / s); j++) { const k = this.id(i, j), l = this.grid.get(k); if (l) l.push(n); else this.grid.set(k, [n]); }
  }
  /** The first edge from `x, y` along the unit vector `u, v`, from `from` to `to` (dm). */
  first(x: number, y: number, u: number, v: number, from: number, to: number): { d: number; wall: boolean } | null {
    const s = this.size, x1 = x + u * to, y1 = y + v * to, seen = new Set<number>();
    let best = to, wall = false, hit = false;
    for (let i = Math.floor(Math.min(x, x1) / s); i <= Math.floor(Math.max(x, x1) / s); i++) for (let j = Math.floor(Math.min(y, y1) / s); j <= Math.floor(Math.max(y, y1) / s); j++) for (const n of this.grid.get(this.id(i, j)) ?? []) {
      if (seen.has(n)) continue; seen.add(n);
      const q = n * 5, ax = this.at[q] - x, ay = this.at[q + 1] - y, bx = this.at[q + 2] - x, by = this.at[q + 3] - y;
      const ca = u * ay - v * ax, cb = u * by - v * bx;
      if ((ca > 0) === (cb > 0)) continue;
      const t = ca / (ca - cb), d = u * (ax + (bx - ax) * t) + v * (ay + (by - ay) * t);
      if (d >= from && d < best) { best = d; wall = this.at[q + 4] === 1; hit = true; }
    }
    return hit ? { d: best, wall } : null;
  }
}

/** Rings on a grid of squares: is a point inside one? */
class Inside {
  private readonly grid = new Map<string, P[][][]>();
  add(rings: P[][]): void {
    const xs = rings[0].map(p => p[0]), ys = rings[0].map(p => p[1]);
    for (let i = Math.floor(Math.min(...xs) / 200); i <= Math.floor(Math.max(...xs) / 200); i++) for (let j = Math.floor(Math.min(...ys) / 200); j <= Math.floor(Math.max(...ys) / 200); j++) { const k = `${i},${j}`, l = this.grid.get(k); if (l) l.push(rings); else this.grid.set(k, [rings]); }
  }
  has(x: number, y: number): boolean {
    return (this.grid.get(`${Math.floor(x / 200)},${Math.floor(y / 200)}`) ?? []).some(rings => {
      let on = false;
      for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) on = !on;
      return on;
    });
  }
}

const simplify = (pts: P[]): P[] => {
  if (pts.length < 3) return pts;
  const [a, b] = [pts[0], pts[pts.length - 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  let far = 0, at = 0;
  for (let i = 1; i < pts.length - 1; i++) { const d = Math.abs((b[0] - a[0]) * (a[1] - pts[i][1]) - (a[0] - pts[i][0]) * (b[1] - a[1])) / l; if (d > far) { far = d; at = i; } }
  return far <= SIMPLIFY_DM ? [a, b] : [...simplify(pts.slice(0, at + 1)).slice(0, -1), ...simplify(pts.slice(at))];
};
/** Does the ring cross itself? A strip round a tight bend can. */
const crossesItself = (r: readonly P[]): boolean => {
  const c = (a: P, b: P, p: P) => Math.sign((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]));
  for (let i = 0; i < r.length; i++) for (let j = i + 2; j < r.length; j++) {
    if (i === 0 && j === r.length - 1) continue;
    const a = r[i], b = r[i + 1], p = r[j], q = r[(j + 1) % r.length];
    if (c(a, b, p) * c(a, b, q) <= 0 && c(p, q, a) * c(p, q, b) <= 0) return true;
  }
  return false;
};

/**
 * The strips of the first of `cells`; the others are what lies round it. `buildings`: footprints that stand on the ground, `other`: everything else that is
 * drawn there (greens, courtyards), `ground`: the height of
 * the land in metres, `water`: the canals. Rings and points in decimetres, outer rings first.
 */
export function frontStrips(cells: readonly RoadCell[], buildings: readonly P[][][], other: readonly P[][][], ground: (x: number, y: number) => number = () => 0, water: readonly P[][][] = []): FrontStrip[] {
  interface Edge { a: P; b: P; cell: number; i: number }
  const once = new Map<string, Edge | null>(), edges = new Edges(), built = new Inside(), taken = new Inside(), raised = new Inside(), shores = new Edges();
  const ring = (r: readonly P[], wall: boolean) => { for (let i = 0, j = r.length - 1; i < r.length; j = i++) edges.add(r[j], r[i], wall); };
  cells.forEach((cell, c) => cell.surfaces.forEach((s, i) => {
    const rings = s.r.map(decode);
    if (s.h !== 0) { for (const r of rings) ring(r, false); taken.add(rings); raised.add(rings); return; }
    rings.forEach((r0, k) => {
      const r = r0.filter((p, j, all) => key(p) !== key(all[(j + all.length - 1) % all.length]));
      if ((signed(r) > 0) !== (k === 0)) r.reverse();
      r.forEach((a, j) => { const b = r[(j + 1) % r.length], ka = key(a), kb = key(b), id = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`; once.set(id, once.has(id) ? null : { a, b, cell: c, i }); });
      ring(r, false);
    });
    taken.add(rings);
  }));
  for (const b of buildings) { for (const r of b) ring(r, true); built.add(b); }
  for (const w of water) for (const r of w) for (let i = 0, j = r.length - 1; i < r.length; j = i++) shores.add(r[j], r[i], false);
  for (const o of [...other, ...water]) { for (const r of o) ring(r, false); taken.add(o); }

  // The free edges of one pavement, end to end.
  const next = new Map<string, Edge>();
  for (const e of once.values()) if (e && e.cell === 0 && HIGH.has(cells[e.cell].surfaces[e.i].c) && cells[e.cell].surfaces[e.i].f !== 1) next.set(`${e.cell}/${e.i}/${key(e.a)}`, e);
  const starts = new Set([...next.values()]);
  for (const e of next.values()) { const n = next.get(`${e.cell}/${e.i}/${key(e.b)}`); if (n) starts.delete(n); }
  const used = new Set<Edge>(), out: FrontStrip[] = [];
  const walk = (first: Edge) => {
    const line: P[] = [first.a];
    for (let e: Edge | undefined = first; e && !used.has(e); e = next.get(`${e.cell}/${e.i}/${key(e.b)}`)) { used.add(e); line.push(e.b); }
    if (line.length > 1) along(line, first);
  };
  /** Does any of it lie under a road or path of a higher level? Its far side and its corners reach where no ray looked. */
  const underDeck = (r: P[]) => {
    const own = new Inside(), xs = r.map(p => p[0]), ys = r.map(p => p[1]); own.add([r]);
    for (let x = Math.min(...xs) + 1; x < Math.max(...xs); x += 4) for (let y = Math.min(...ys) + 1; y < Math.max(...ys); y += 4) if (raised.has(x, y) && own.has(x, y)) return true;
    return false;
  };
  const nearWater = (x: number, y: number, m = QUAY_M) => { for (let a = 0; a < 8; a++) if (shores.first(x, y, Math.cos(a * Math.PI / 4), Math.sin(a * Math.PI / 4), 0, m * 10)) return true; return false; };
  /** Does its outline come near the water? A house on the quay wall has the stone there, not a pavement. */
  const atQuay = (r: P[]) => {
    if (!water.length) return false;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const l = Math.hypot(r[i][0] - r[j][0], r[i][1] - r[j][1]), n = Math.max(1, Math.ceil(l / 5));
      for (let k = 0; k < n; k++) {
        const x = r[j][0] + (r[i][0] - r[j][0]) * k / n, y = r[j][1] + (r[i][1] - r[j][1]) * k / n;
        if (nearWater(x, y)) return true;
      }
    }
    return false;
  };
  const steep = (q: { x: number; y: number; u: number; v: number }, d: number) => {
    const n = Math.max(1, Math.ceil(d / 10)), at = (k: number) => ground(q.x + q.u * d * k / n, q.y + q.v * d * k / n);
    for (let k = 0; k < n; k++) if (Math.abs(at(k + 1) - at(k)) > SLOPE_MAX * Math.max(1, d / 10 / n)) return true;
    return false;
  };
  const along = (line: P[], first: Edge) => {
    // Points along the edge: its own corners, and others in between that only the far side uses.
    const pts: { at: P; x: number; y: number; u: number; v: number; corner: boolean; /** A new run begins here. */ cut: boolean; m: number; d: number }[] = [];
    let m = 0;
    for (let i = 0; i < line.length; i++) {
      const a = line[i], b = line[i + 1], p = line[i - 1];
      const dir = (s: P, e: P): P => { const l = Math.hypot(e[0] - s[0], e[1] - s[1]); return [(e[0] - s[0]) / l, (e[1] - s[1]) / l]; };
      const n1 = p ? dir(p, a) : dir(a, b), n2 = b ? dir(a, b) : n1, turn = Math.asin(Math.max(-1, Math.min(1, n1[0] * n2[1] - n1[1] * n2[0])));
      // The pavement lies on the left of its edges, the strip on the right. Round a corner of the pavement the strip looks both
      // ways; in a corner of the strip itself, one run ends and the next begins.
      const sharp = Math.abs(turn) > SHARP || n1[0] * n2[0] + n1[1] * n2[1] < 0, tx = n1[0] + n2[0], ty = n1[1] + n2[1], tl = Math.hypot(tx, ty) || 1;
      const add = (u: number, v: number, cut: boolean) => pts.push({ at: a, x: a[0], y: a[1], u, v, corner: true, cut, m, d: 0 });
      if (sharp) { add(n1[1], -n1[0], false); add(n2[1], -n2[0], turn < 0); } else add(ty / tl, -tx / tl, false);
      if (!b) break;
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 10 / STEP_M);
      for (let k = 1; k < n; k++) pts.push({ at: a, x: a[0] + (b[0] - a[0]) * k / n, y: a[1] + (b[1] - a[1]) * k / n, u: n2[1], v: -n2[0], corner: false, cut: false, m: m + l / 10 * k / n, d: 0 });
      m += l / 10;
    }
    for (const q of pts) {
      if (built.has(q.x + q.u, q.y + q.v) || taken.has(q.x + q.u, q.y + q.v)) { q.d = -1; continue; }
      const hit = edges.first(q.x, q.y, q.u, q.v, 0.5, STRIP_MAX_M * 10);
      q.d = hit ? (hit.wall ? (hit.d >= STRIP_MIN_M * 10 ? hit.d : -1) : -1) : 0;
      if (q.d > 0 && steep(q, q.d)) q.d = -1;
    }
    // An alley between two fronts: the strip runs past it.
    for (let i = 1; i < pts.length; i++) if (pts[i].d === 0 && pts[i - 1].d > 0 && !pts[i].cut) {
      let j = i; while (j < pts.length && pts[j].d === 0 && !pts[j].cut) j++;
      if (j < pts.length && pts[j].d > 0 && pts[j].m - pts[i - 1].m <= ALLEY_M) for (let k = i; k < j; k++) pts[k].d = Math.max(pts[i - 1].d, pts[j].d);
      i = j;
    }
    // It ends short of a quay, a point's distance further off than the last test below allows.
    if (water.length) for (const q of pts) if (q.d > 0 && [0, 0.5, 1].some(f => nearWater(q.x + q.u * (q.d + UNDER_M * 10) * f, q.y + q.v * (q.d + UNDER_M * 10) * f, QUAY_M + 0.1))) q.d = -1;
    // Round a corner and past an alley the strip covers ground that no ray looked at: nothing else may lie there.
    for (const q of pts) if (q.d > 0 && [0.25, 0.5, 0.75].some(f => taken.has(q.x + q.u * q.d * f, q.y + q.v * q.d * f))) q.d = -1;
    for (let i = 0; i < pts.length; i++) {
      if (pts[i].d <= 0) continue;
      let j = i; while (j + 1 < pts.length && pts[j + 1].d > 0 && !pts[j + 1].cut) j++;
      const run = pts.slice(i, j + 1); i = j;
      if (run[run.length - 1].m - run[0].m < SHORT_M) continue;
      const near = run.filter((q, k) => q.corner || k === 0 || k === run.length - 1).map((q): P => (q.corner ? q.at : [Math.round(q.x), Math.round(q.y)]));
      const far = simplify(run.map((q): P => [Math.round(q.x + q.u * (q.d + UNDER_M * 10)), Math.round(q.y + q.v * (q.d + UNDER_M * 10))]));
      const r = [...far, ...near.reverse()].filter((p, k, all) => key(p) !== key(all[(k + all.length - 1) % all.length]));
      if (r.length < 3) continue;
      if (signed(r) < 0) r.reverse();
      const m2 = signed(r) / 100;
      if (m2 < 0.25 || crossesItself(r) || underDeck(r) || atQuay(r)) continue;
      out.push({ ring: r, m2, cell: first.cell, like: first.i, metres: run[run.length - 1].m - run[0].m });
    }
  };
  for (const e of starts) walk(e);
  for (const e of next.values()) if (!used.has(e)) walk(e);
  return out;
}

export interface FrontPiece { cell: number; ring: P[]; likeCell: number; like: P[] }
/** The cells with their front strips (`cell`: which one) paved like the pavement beside each. */
export function paveFronts(cells: readonly RoadCell[], strips: readonly FrontStrip[]): { cells: RoadCell[]; made: FrontPiece[] } {
  const add = new Map<number, RoadCell['surfaces']>(), made: FrontPiece[] = [];
  for (const s of strips) {
    const { r, ...as } = cells[s.cell].surfaces[s.like], to = add.get(s.cell) ?? [];
    to.push({ ...as, r: [encode(s.ring)] }); add.set(s.cell, to);
    made.push({ cell: s.cell, ring: s.ring, likeCell: s.cell, like: decode(r[0]) });
  }
  return { cells: cells.map((c, i) => { const a = add.get(i); return a ? { ...c, surfaces: [...c.surfaces, ...a] } : c; }), made };
}
