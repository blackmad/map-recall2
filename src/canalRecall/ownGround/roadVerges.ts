// Flush grass verges (lane small-pieces-20261222, David 2026-12-22 "still some broken road surface"; plan section 16 kind C).
//
// Every grass verge of the survey was drawn as pavement: 14 cm over the road with a granite kerb round it, 1,290 km of it,
// also along the polder dykes, the motorways and the cycle paths through grass. On street photos drawn at random along
// those kerbs, wherever the grass edge could be seen, a verge without a footway beside it lay flush with the road; the
// exceptions were small beds in town streets. BGT does not say where a kerb is, so the verge's own
// neighbours decide: a verge whose road-and-pavement border is under FLUSH_MAX_PAVEMENT pavement lies flush with the road
// and has no kerb; one that runs along a footway (the grass strip between a carriageway and its sidewalk) keeps it. A
// driveway, paved berm or yard that touches a flush verge lies flush with it, out of town only: in town (a footway within
// TOWN_M) the paved berms are the quays' and squares' raised strips, on the photos too, and so are the small verges
// (TOWN_VERGE_MIN_M2).
//
// So does a footpath through grass whose edge is toothed by its own large tiles (toothed; lane weird-ground-20261225, David on
// the Funenpark: "is the path really this ragged?"). It is: the aerial and street photos show five-sided tiles laid level into
// the lawn there, and tooth-edged paths in the park at the Houthavens. The 14 cm rim made the true outline look like a tear.
//
// The rule needs a polygon's neighbours in other cells, so it runs over all cells at once, offline
// (scripts/own-ground/build-flush-verges.ts), and is written into the cells: `f: 1` on the polygon, its kerbs taken out.
// Pure and dependency-free.

import type { EncodedLine, RoadCell, RoadSurface } from './roadCells.js';

type P = [number, number];

/** A verge with at least this share of footway in its border with roads and footways keeps its kerb. */
export const FLUSH_MAX_PAVEMENT = 0.25;
/** A footway this near makes a place a town street (m, on a TOWN_CELL_DM grid). */
export const TOWN_M = 15;
const TOWN_CELL_DM = 50;
/** A smaller piece of footway makes no town: the stairs and crossings of 6 to 10 m2 over the Uitdammerdijk kept the kerbs round the path on its top. */
export const TOWN_FOOTWAY_MIN_M2 = 20;
/** In town a verge smaller than this is a planted bed in the pavement or by a crossing, and keeps its kerb. */
export const TOWN_VERGE_MIN_M2 = 150;
/** A verge whose border with streets and footways is under this share of its border with cycle paths lies in the grass beside a path: no bed in the pavement, also in town. */
export const BY_PATH_MAX = 0.05;
/** A path is toothed when its outline turns this many times right round, and this often per 10 m: a drawn curve turns once or twice in all. */
export const TOOTHED_TURNS = 12, TOOTHED_TURNS_10M = 1.8;
/** What is left of a kerb run beside a removed stretch is drawn from this length (dm). */
const KERB_REST_MIN_DM = 3;
/** A kerb segment that is no polygon's edge (merged slivers moved it) is judged by the polygons this far either side (dm). */
const SIDE_PROBE_DM = 2;

const LOW: ReadonlySet<string> = new Set(['carriage', 'parking', 'cycle']);
/** Paved pieces that lie flush with a flush verge they touch, when no footway runs along them either. */
const BESIDE: ReadonlySet<string> = new Set(['driveway', 'berm', 'square']);
const PAVEMENT: ReadonlySet<string> = new Set(['foot', 'pedestrian']);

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
const edgeKey = (a: P, b: P): string => (a[0] < b[0] || (a[0] === b[0] && a[1] <= b[1]) ? `${a[0]},${a[1]}|${b[0]},${b[1]}` : `${b[0]},${b[1]}|${a[0]},${a[1]}`);
const length = (a: P, b: P) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const inside = (rings: readonly P[][], x: number, y: number): boolean => {
  let c = false;
  for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
  return c;
};

/** Is the outline (rings in decimetres) toothed by the tiles it is laid in? */
export function toothed(rings: readonly (readonly P[])[]): boolean {
  let turned = 0, along = 0;
  for (const r of rings) for (let i = 0; i < r.length; i++) {
    const a = r[i], b = r[(i + 1) % r.length], c = r[(i + 2) % r.length], d = Math.abs(Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.atan2(c[1] - b[1], c[0] - b[0]));
    along += Math.hypot(b[0] - a[0], b[1] - a[1]) / 10; turned += Math.min(d, 2 * Math.PI - d) / (2 * Math.PI);
  }
  return turned >= TOOTHED_TURNS && turned / along * 10 >= TOOTHED_TURNS_10M;
}

export interface FlushStats {
  verges: number; flushVerges: number; /** Paved pieces beside them drawn flush too, by class. */ flushBeside: Record<string, number>; /** Footpaths laid level into the grass by their toothed edge, and the pieces between them. */ toothedPaths: number;
  /** Metres of kerb before and after, and those left against a flush polygon on the road's side (0 after a run). */
  kerbM: number; kerbAfterM: number; kerbOnFlushM: number;
  /** Metres where a flush polygon meets pavement level: a step without a kerb (the seam skirts close it, seamTears.ts). */
  stepM: number;
}

/** Marks the flush verges of a whole city's cells and takes their kerbs out. Idempotent. The input is not changed. */
export function flushVerges(cells: readonly RoadCell[]): { cells: RoadCell[]; stats: FlushStats } {
  const polys: { s: RoadSurface; rings: P[][] }[] = [], first: number[] = [];
  const owners = new Map<string, number[]>();
  for (const cell of cells) {
    first.push(polys.length);
    for (const s of cell.surfaces) {
      const i = polys.length, rings = s.r.map(decode);
      polys.push({ s, rings });
      if (s.h !== 0) continue;
      for (const r of rings) for (let a = 0; a < r.length; a++) {
        const p = r[a], q = r[(a + 1) % r.length];
        if (p[0] === q[0] && p[1] === q[1]) continue;
        const k = edgeKey(p, q), l = owners.get(k);
        if (!l) owners.set(k, [i]); else if (!l.includes(i)) l.push(i);
      }
    }
  }
  const neighbours = (i: number, f: (j: number, m: number) => void) => {
    for (const r of polys[i].rings) for (let a = 0; a < r.length; a++) {
      const p = r[a], q = r[(a + 1) % r.length], l = owners.get(edgeKey(p, q));
      if (l) for (const j of l) if (j !== i) f(j, length(p, q));
    }
  };
  // Where the footways are, on a coarse grid.
  const cellKey = (i: number, j: number) => (i + 1e5) * 1e6 + (j + 1e5), town = new Set<number>(), R = Math.ceil(TOWN_M * 10 / TOWN_CELL_DM);
  const along = (rings: readonly P[][], f: (i: number, j: number) => boolean): boolean => rings.some(r => r.some((p, a) => {
    const q = r[(a + 1) % r.length], n = Math.max(1, Math.ceil(length(p, q) / TOWN_CELL_DM));
    for (let t = 0; t < n; t++) if (f(Math.floor((p[0] + (q[0] - p[0]) * t / n) / TOWN_CELL_DM), Math.floor((p[1] + (q[1] - p[1]) * t / n) / TOWN_CELL_DM))) return true;
    return false;
  }));
  const areaM2 = (rings: readonly P[][]) => rings.reduce((sum, r, n) => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return sum + (n ? -1 : 1) * Math.abs(a) / 200; }, 0);
  for (const { s, rings } of polys) if (s.h === 0 && PAVEMENT.has(s.c) && (s.p || areaM2(rings) >= TOWN_FOOTWAY_MIN_M2)) along(rings, (i, j) => { town.add(cellKey(i, j)); return false; });
  const inTown = (rings: readonly P[][]) => along(rings.slice(0, 1), (i, j) => { for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) if (town.has(cellKey(i + a, j + b))) return true; return false; });
  const flush = new Uint8Array(polys.length);
  const stats: FlushStats = { verges: 0, flushVerges: 0, flushBeside: {}, toothedPaths: 0, kerbM: 0, kerbAfterM: 0, kerbOnFlushM: 0, stepM: 0 };
  /** The border with roads and with footways, and whether a flush polygon touches. */
  const border = (i: number) => {
    let road = 0, street = 0, pavement = 0, beside = false;
    neighbours(i, (j, m) => { const c = polys[j].s.c; if (LOW.has(c)) { road += m; if (c !== 'cycle') street += m; } else if (PAVEMENT.has(c)) pavement += m; if (flush[j]) beside = true; });
    return { road, street, pavement, few: pavement < FLUSH_MAX_PAVEMENT * (road + pavement) || road + pavement === 0, beside };
  };
  /** A verge cut at its cell's edge (overhangs.ts) with its other parts, which meet it there from another cell. */
  const cellOf = (i: number) => { let c = 0; while (c + 1 < first.length && first[c + 1] <= i) c++; return c; };
  const wholes = new Map<number, number[]>();
  const wholeOf = (i: number): number[] => {
    if (!polys[i].s.p) return [i];
    if (!wholes.has(i)) {
      const parts = [i];
      for (const p of parts) neighbours(p, j => { if (polys[j].s.p && polys[j].s.c === 'verge' && !parts.includes(j) && cellOf(j) !== cellOf(p)) parts.push(j); });
      for (const p of parts) wholes.set(p, parts);
    }
    return wholes.get(i)!;
  };
  /** Judged whole: a part alone has another border, and is always small. */
  const liesFlush = (i: number) => {
    const parts = wholeOf(i), sum = { road: 0, street: 0, pavement: 0 };
    for (const p of parts) { const b = border(p); sum.road += b.road; sum.street += b.street; sum.pavement += b.pavement; }
    const all = sum.road + sum.pavement;
    if (all > 0 && sum.pavement >= FLUSH_MAX_PAVEMENT * all) return false;
    const byPath = sum.road > 0 && sum.street + sum.pavement < BY_PATH_MAX * sum.road;
    return byPath || parts.reduce((m, p) => m + areaM2(polys[p].rings), 0) >= TOWN_VERGE_MIN_M2 || !parts.some(p => inTown(polys[p].rings));
  };
  // A part once found flush stays so: its kerbs are gone.
  polys.forEach(({ s }, i) => { if (s.c !== 'verge' || s.h !== 0) return; stats.verges++; if ((s.p && s.f === 1) || liesFlush(i)) { flush[i] = 1; stats.flushVerges++; } });
  // Decided on the verges alone (one step out, no chain), so the order of the polygons changes nothing.
  const beside: number[] = [];
  polys.forEach(({ s, rings }, i) => { if (!BESIDE.has(s.c) || s.h !== 0) return; if (s.p) { if (s.f) beside.push(i); return; } const b = border(i); if (b.few && b.beside && !inTown(rings)) beside.push(i); });
  for (const i of beside) { flush[i] = 1; stats.flushBeside[polys[i].s.c] = (stats.flushBeside[polys[i].s.c] ?? 0) + 1; }
  // Toothed paths through grass, away from the roads; then the plain pieces between them.
  const paths = new Set<number>(), whole = (i: number) => polys[i].rings.reduce((m, r) => m + r.reduce((n, p, a) => n + length(p, r[(a + 1) % r.length]), 0), 0);
  /** The share of a piece's border along paving that is no such path: over FLUSH_MAX_PAVEMENT it is part of a square or a street. */
  const paved = (i: number) => { let m = 0; neighbours(i, (j, d) => { if (polys[j].s.k !== 'grass' && !paths.has(j) && !toothed(polys[j].rings)) m += d; }); return m / whole(i); };
  const free = ({ s }: { s: RoadSurface }, i: number) => s.h === 0 && s.c === 'foot' && s.k === 'paving' && border(i).road === 0;
  polys.forEach((p, i) => { if (p.s.p ? p.s.c === 'foot' && p.s.f === 1 : free(p, i) && toothed(p.rings) && paved(i) <= FLUSH_MAX_PAVEMENT) paths.add(i); });
  const joins: number[] = [];
  polys.forEach((p, i) => { if (paths.has(i) || p.s.p || !free(p, i)) return; let n = 0; neighbours(i, j => { if (paths.has(j)) n++; }); if (n && paved(i) <= FLUSH_MAX_PAVEMENT) joins.push(i); });
  for (const i of [...paths, ...joins]) { flush[i] = 1; stats.toothedPaths++; }

  // Polygons by 20 m squares, for the kerb segments that lie on no polygon's edge.
  const G = 200, grid = new Map<string, number[]>();
  polys.forEach(({ s, rings }, i) => {
    if (s.h !== 0 || !rings[0]?.length) return;
    const xs = rings[0].map(p => p[0]), ys = rings[0].map(p => p[1]);
    for (let x = Math.floor(Math.min(...xs) / G); x <= Math.floor(Math.max(...xs) / G); x++) for (let y = Math.floor(Math.min(...ys) / G); y <= Math.floor(Math.max(...ys) / G); y++) {
      const k = `${x},${y}`, l = grid.get(k);
      if (l) l.push(i); else grid.set(k, [i]);
    }
  });
  const at = (x: number, y: number) => (grid.get(`${Math.floor(x / G)},${Math.floor(y / G)}`) ?? []).find(i => inside(polys[i].rings, x, y));
  /** A kerb segment with nothing to stand between: one side flush, the other flush or at road level. */
  const levelAcross = (a: P, b: P): boolean => {
    let l = owners.get(edgeKey(a, b));
    if (l?.length !== 2) {
      const d = length(a, b) || 1, nx = -(b[1] - a[1]) / d * SIDE_PROBE_DM, ny = (b[0] - a[0]) / d * SIDE_PROBE_DM, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      const p = at(mx + nx, my + ny), q = at(mx - nx, my - ny);
      if (p === undefined || q === undefined) return false;
      l = [p, q];
    }
    const low = (i: number) => flush[i] === 1 || LOW.has(polys[i].s.c);
    return l.some(i => flush[i]) && l.every(low);
  };
  const out = cells.map((cell, ci): RoadCell => {
    const surfaces = cell.surfaces.map((s, k) => {
      const { f: _f, ...rest } = s;
      void _f;
      return flush[first[ci] + k] ? { ...rest, f: 1 as const } : rest;
    });
    const kerbs: EncodedLine[] = [];
    for (const e of cell.kerbs) {
      const run = decode(e);
      let cur: P[] = [], cut = false;
      const parts: P[][] = [];
      for (let i = 0; i + 1 < run.length; i++) {
        const m = length(run[i], run[i + 1]);
        stats.kerbM += m;
        if (levelAcross(run[i], run[i + 1])) { cut = true; if (cur.length) parts.push(cur); cur = []; continue; }
        if (!cur.length) cur.push(run[i]);
        cur.push(run[i + 1]);
      }
      if (cur.length) parts.push(cur);
      if (!cut) { kerbs.push(e); for (let i = 0; i + 1 < run.length; i++) stats.kerbAfterM += length(run[i], run[i + 1]); continue; }
      for (const p of parts) {
        let m = 0;
        for (let i = 0; i + 1 < p.length; i++) m += length(p[i], p[i + 1]);
        if (m >= KERB_REST_MIN_DM) { kerbs.push(encode(p)); stats.kerbAfterM += m; }
      }
    }
    return { ...cell, surfaces, kerbs };
  });
  for (const [k, l] of owners) {
    if (l.length !== 2 || flush[l[0]] === flush[l[1]]) continue;
    const other = polys[flush[l[0]] ? l[1] : l[0]].s.c;
    if (LOW.has(other)) continue;
    const [a, b] = k.split('|').map(s => s.split(',').map(Number) as P);
    stats.stepM += length(a, b);
  }
  stats.kerbOnFlushM = Math.round((stats.kerbM - stats.kerbAfterM) / 10);
  for (const f of ['kerbM', 'kerbAfterM', 'stepM'] as const) stats[f] = Math.round(stats[f] / 10);
  return { cells: out, stats };
}
