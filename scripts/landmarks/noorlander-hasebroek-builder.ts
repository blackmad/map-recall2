import type {BuildingTools} from './cultural-builders';
import {roofHeightAt, slab} from './nearbar-kit';
import {flushFaces, resetFaces, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, mergeGableHalves, roofSlope, stripDormer, type Front, type P2, type Win} from './hand-block-kit';
import {outerRuns, type Run, type Shell} from './harmoniehof-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import {pandSpans} from './gratama-haga-builder';
import {dropDoubledWalls} from './leliman-tugela-builder';
import bellamySource from './noorlander-bellamystraat-footprints.json';
import hasebroekSource from './noorlander-hasebroekstraat-footprints.json';

/**
 * W. Noorlander's 1915 housing between the Bellamystraat, the Tweede Kostverlorenkade, the Van Effenstraat and the
 * Hasebroekstraat (Kinkerbuurt, Oud-West; ordekaart object 15511, orde 1, 29 BAG panden in artifacts/blocks/candidates.json;
 * gemeentelijk monument 224012). One block of four storeys round a court. Five of the 29 panden are already drawn by the
 * block-face installs chunk-face-hasebroek-90-98-r1 and chunk-face-effen-2-12-r1 and stay theirs; the other 24 are split in
 * two on the whole frame (block-complex-prepare --complex --surface-pand --party=shell --foot-to-ground):
 *  - noorlander-bellamystraat: the Bellamystraat row, the Kostverlorenkade leg and the Van Effenstraat corner (13 panden);
 *  - noorlander-hasebroekstraat: the Hasebroekstraat row from the kade corner to the square, and Hasebroekstraat 90 (11).
 *
 * Read off the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of scripts/landmarks/noorlander-{bellamystraat,
 * hasebroekstraat}-brief.md (50 px per metre, bottom row at the street; positions in `LAYOUTS` in metres from each crop's
 * left end):
 *  - four storeys of dark purple-brown brick, eaves at about 13.1 m, red pantile saddle roofs;
 *  - steep brick street gables over pairs of windows, a window in each gable (3DBAG draws the gables; windows by hand);
 *  - white sash windows with small-paned upper sashes, set in deep;
 *  - narrow stair bays: small square windows at the top of each storey and a row of green glazed tiles under each;
 *  - pairs of dark green doors under top lights in white frames;
 *  - a deep white boxed eaves on brackets between the gables, white dormers on the slopes;
 *  - on the Hasebroekstraat a raised middle bay with a fifth-storey window under its own hipped roof.
 */
const C = {brick: 'brick', dark: 'greyBrick', white: 'stone', sash: 'frame', door: 'green', tile: 'red', flat: 'slate',
  glass: 'glass', glaze: 'blue'} as const satisfies Record<string, Col>;

type Src = Shell & {complexRings: number[][][]; complexBagIds: string[]; bagId: string; extraBagIds: string[]};

/** Storey rows (sill, head): ground floor and three upper storeys (w02-298, 50 px/m). */
const ROWS: [number, number][] = [[1.45, 3.35], [4.45, 6.35], [7.45, 9.35], [10.5, 12.35]];
/** A gable's own window (w02-298: 13.5-14.7 m) and the raised bay's fifth-storey window (w02-159 alt: 13.2-14.3 m). */
const GABLE_WIN: [number, number] = [13.4, 14.45], TOP5: [number, number] = [13.3, 14.4];
/** a wall piece whose top is over this is a gable or the raised bay: no eaves box */
const GABLE_TOP = 14.2;
const SASH = (h: number, o: Partial<OpenOpts> = {}): OpenOpts => ({depth: 0.22, edge: 0.08, bar: 0.05, frame: C.sash, bars: [0.55 * h, 0.8 * h], ...o});
const GROUND = (h: number): OpenOpts => ({depth: 0.22, edge: 0.08, bar: 0.05, frame: C.sash, bars: [h - 0.48], cols: 2});

/** Street centrelines round the block, native metres (streets-routing.json, OSM ODbL): Bellamystraat, Tweede
 * Kostverlorenkade, Van Effenstraat, Hasebroekstraat (the road and the pedestrian square). */
const STREETS: P2[][] = [
  [[42, -49], [-6, -30], [-9, -29], [-13, -30], [-22, -33]],
  [[-74, 65], [-56, 30], [-22, -33], [24, -115]],
  [[65, 9], [62, -1], [42, -49]],
  [[22, 42], [30, 23], [65, 9], [83, 2]],
  [[22, 42], [1, 32], [-30, 43], [-56, 30]],
];
function segDist(p: P2, a: P2, b: P2): number {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz, t = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / L)) : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz);
}
function inRing(ring: number[][], x: number, z: number): boolean {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i], [xj, zj] = ring[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
  }
  return c;
}
const nearStreet = (p: P2) => STREETS.some(l => l.some((a, k) => k > 0 && segDist(p, l[k - 1], a) < 4));
function facesStreet(rings: number[][][], m: P2, n: P2): boolean {
  for (let d = 1; d <= 24; d += 0.5) {
    const p: P2 = [m[0] + n[0] * d, m[1] + n[1] * d];
    if (rings.some(r => inRing(r, p[0], p[1]))) return false;
    if (nearStreet(p)) return true;
  }
  return false;
}

/** A street front: collinear-ish runs (normals within 3 deg, planes within 1.2 m, gaps under 3 m) joined into one line. */
type Line = {a: P2; b: P2; n: P2; u: P2; len: number; runs: Run[]};
function streetLines(runs: Run[]): Line[] {
  const out: Line[] = [], used = new Set<Run>();
  for (const seed of runs.slice().sort((p, q) => q.len - p.len)) {
    if (used.has(seed)) continue;
    const n = seed.n, u: P2 = [-n[1], n[0]], off = (r: Run) => ((r.a[0] + r.b[0]) / 2) * n[0] + ((r.a[1] + r.b[1]) / 2) * n[1];
    const o0 = off(seed);
    const mine = runs.filter(r => !used.has(r) && r.n[0] * n[0] + r.n[1] * n[1] > 0.9986 && Math.abs(off(r) - o0) < 1.2);
    const along = (p: P2) => p[0] * u[0] + p[1] * u[1];
    const span = (r: Run) => [Math.min(along(r.a), along(r.b)), Math.max(along(r.a), along(r.b))];
    let [lo, hi] = span(seed);
    const group = [seed];
    for (let grew = true; grew;) {
      grew = false;
      for (const r of mine) {
        if (group.includes(r)) continue;
        const [p, q] = span(r);
        if (p < hi + 3 && q > lo - 3) { group.push(r); lo = Math.min(lo, p); hi = Math.max(hi, q); grew = true; }
      }
    }
    group.forEach(r => used.add(r));
    const o = Math.max(...group.map(off));
    const at = (s: number): P2 => [u[0] * s + n[0] * o, u[1] * s + n[1] * o];
    out.push({a: at(lo), b: at(hi), n, u, len: hi - lo, runs: group});
  }
  return out.filter(L => L.len >= 2.5);
}

/**
 * An explicit front read off a rectified crop (hand-block-walls.ts --union gives a / b, the crop's left and right ends in the
 * native frame): positions in metres from a. `big`: sash windows 1.1 m wide on every storey (`upper`: the upper storeys only);
 * `small`: the stair bays' small lights at the top of each upper storey with their glazed tiles; `doors`: door pairs (1.85 m);
 * `single`: single doors; `gwin`: ground-floor windows besides `big`;
 * `dormers`: dormer centres; `top5`: windows of the raised bay's fifth storey.
 */
type Layout = {a: P2; b: P2; big?: number[]; upper?: number[]; small?: number[]; doors?: number[]; single?: number[]; gwin?: number[];
  dormers?: number[]; top5?: number[]};

const LAYOUTS: Record<'bellamy' | 'hasebroek', Layout[]> = {
  bellamy: [
    /** w01-336 (recording_2025-07-31_10-03-10_01301; the 2024 b_20241211_0838_Track41_Sphere_00338 alt, leaf-off): the
     * Bellamystraat west of Van Effenstraat 2, east to west: gables at 3.6, 10.4, 17.2, 24.1 and 32.1 m. */
    {a: [8.38, -24.33], b: [-28.17, -8.23],
      big: [2.7, 4.56, 7.16, 9.6, 11.32, 16.4, 18.14, 20.6, 23.16, 24.96, 31.24, 32.96, 35.8, 37.54], small: [0.8, 13.3, 14.56, 26.9, 28.7],
      doors: [7.6, 13.9, 21.2, 27.8], gwin: [], dormers: [7.4, 13.4, 14.7, 20.6, 26.7, 28.4, 35.8]},
    /** w02-298 (_01312): the Tweede Kostverlorenkade from the Bellamystraat corner south; the rounded corner under one eaves. */
    {a: [-28.17, -8.23], b: [-41.36, 16.15],
      big: [1.5, 6.3, 10.5, 12.3, 14.4, 16.1, 20.2, 22.7, 24.4], small: [4.2, 8.7, 18.0, 26.6],
      doors: [8.9, 18.0, 26.5], gwin: [4.2], dormers: [4.8, 7.0, 9.1, 17.8, 20.2, 26.1]},
    /** w05-336 (_01292): the Bellamystraat at the Van Effenstraat corner, east to west. */
    {a: [25.15, -34.55], b: [7.38, -26.67],
      big: [0.8, 2.56, 8.4, 10.1, 12.5, 15.0, 16.8], small: [4.8, 6.6, 18.6],
      doors: [4.45, 12.7], single: [6.6, 18.6], dormers: [5.1, 6.8, 12.7]},
    /** w07-66 (_01413): the Van Effenstraat end, Van Effenstraat 2: a door pair, then two windows a storey. */
    {a: [29.23, -25.29], b: [25.15, -34.55], big: [4.0, 6.9], small: [1.3], doors: [1.3], dormers: [5.4]},
    /** The Van Effenstraat front, south to north (no brief crop: read off the review sheet's camera-matched 2025 panorama
     * recording_2025-07-31_10-03-10 at 7 m, 9 deg oblique, so to about 0.5 m): window pairs either side of a stair bay with a
     * door pair, the pair under the 3DBAG gable at 12.4 m, a stair bay and a pair at the Bellamystraat corner. */
    {a: [46.97, -19.82], b: [38.99, -40.27], big: [1.9, 3.7, 11.5, 13.3, 17.9, 19.7, 21.3], small: [5.6, 8.6, 15.6], doors: [5.6, 15.6], gwin: [8.6]},
  ],
  hasebroek: [
    /** w02-159 (recording_2025-07-31_10-03-10_01393; 2024 alt b_20241211_0838_Track49_Sphere_00016, leaf-off): the
     * Hasebroekstraat on the square, west to east; the raised middle bay at 11.2-14.6 m. */
    {a: [-1.14, 21.34], b: [23.47, 11.74],
      big: [0.7, 2.6, 8.6, 10.3, 12.9, 15.6, 17.4, 23.6, 25.3], small: [4.3, 6.6, 19.4, 21.6],
      doors: [4.3, 6.6, 19.4, 21.6], top5: [12.9], dormers: [4.6, 6.8, 10.2, 15.6, 19.3, 21.5, 24.9]},
    /** noorlander-tmp-sw w01-159 (TMX7316010203-000789_pano_0000_000458, 2018, sunlit): the Hasebroekstraat west of the square,
     * west to east: gables over the pairs at 1.8, 10.1 and 14.3 m, two stair bays between the first two. */
    {a: [-23.49, 31.08], b: [-6.55, 24.52],
      big: [0.4, 2.3, 9.24, 11.1, 13.4, 15.2], small: [4.75, 7.25, 17.2], doors: [4.8, 7.2, 17.2], dormers: [5.2, 7.4, 16.9]},
  ],
};

type Made = {F: Front; line: Line; dormers: number[]; gables: number[]; tops: (s: number) => number};

/** The openings of a layout on its line, by projecting the crop positions (a + u s) onto the line. */
function laid(L: Line, lay: Layout): {wins: Win[]; dormers: number[]} {
  const len = Math.hypot(lay.b[0] - lay.a[0], lay.b[1] - lay.a[1]), v: P2 = [(lay.b[0] - lay.a[0]) / len, (lay.b[1] - lay.a[1]) / len];
  const sOf = (s: number) => { const p: P2 = [lay.a[0] + v[0] * s, lay.a[1] + v[1] * s]; return (p[0] - L.a[0]) * L.u[0] + (p[1] - L.a[1]) * L.u[1]; };
  const wins: Win[] = [];
  const doorAt = [...(lay.doors ?? []), ...(lay.single ?? [])];
  const onDoor = (x: number) => doorAt.some(d => Math.abs(d - x) < 1.1);
  for (const d of lay.doors ?? []) wins.push(doorPair(sOf(d)));
  for (const d of lay.single ?? []) wins.push({s: sOf(d), w: 0.95, y: [0.25, 3.3], o: {depth: 0.25, edge: 0.08, frame: C.sash, bars: [2.55], back: C.door}});
  for (const x of lay.big ?? []) for (let r = 0; r < ROWS.length; r++) {
    if (r === 0 && onDoor(x)) continue;
    const y = ROWS[r], h = y[1] - y[0];
    wins.push({s: sOf(x), w: 1.1, y, o: r === 0 ? GROUND(h) : SASH(h)});
  }
  for (const x of lay.upper ?? []) for (let r = 1; r < ROWS.length; r++) wins.push({s: sOf(x), w: 1.1, y: ROWS[r], o: SASH(ROWS[r][1] - ROWS[r][0])});
  for (const x of lay.small ?? []) for (let r = 1; r < ROWS.length; r++) wins.push({s: sOf(x), w: 0.9, y: [ROWS[r][1] - 0.95, ROWS[r][1]], o: SASH(0.95, {bars: [0.5]})});
  for (const x of lay.gwin ?? []) if (!onDoor(x)) wins.push({s: sOf(x), w: 1.1, y: ROWS[0], o: GROUND(ROWS[0][1] - ROWS[0][0])});
  for (const x of lay.top5 ?? []) wins.push({s: sOf(x), w: 1.1, y: TOP5, o: SASH(TOP5[1] - TOP5[0])});
  // tiles under the small lights: recorded on the window list as zero-width markers, drawn by the front's extra
  for (const x of lay.small ?? []) TILES.push(sOf(x));
  return {wins, dormers: (lay.dormers ?? []).map(sOf)};
}
let TILES: number[] = [];
const doorPair = (s: number): Win => ({s, w: 1.85, y: [0.25, 3.3], o: {depth: 0.25, edge: 0.08, frame: C.sash, cols: 2, bars: [2.55], back: C.door}});

/**
 * Fronts no crop was read for (court-facing returns on a street, short ends): per pand the street module of the read fronts,
 * a sash window near each end and a stair bay with a door pair and small lights in the middle; under 5 m one window.
 */
function generic(spans: [number, number][], free: (s: number) => boolean, fits: (s: number, w: number) => boolean, tiles: number[]): Win[] {
  const wins: Win[] = [];
  const one = (s: number) => { if (!free(s) || !fits(s, 1.1)) return; ROWS.forEach((y, r) => wins.push({s, w: 1.1, y, o: r === 0 ? GROUND(y[1] - y[0]) : SASH(y[1] - y[0])})); };
  const pair = (s: number) => { one(s - 0.9); one(s + 0.9); };
  const stair = (m: number) => {
    if (!free(m) || !fits(m, 1.85)) return;
    wins.push(doorPair(m));
    for (let r = 1; r < ROWS.length; r++) wins.push({s: m, w: 0.9, y: [ROWS[r][1] - 0.95, ROWS[r][1]], o: SASH(0.95, {bars: [0.5]})});
    tiles.push(m);
  };
  for (const [p, q] of spans) {
    const len = q - p, m = (p + q) / 2;
    if (len < 3.4) { one(m); continue; }
    if (len < 5) { pair(m); continue; }
    if (len < 8) { pair(p + 2.0); stair(q - 1.5); continue; }
    pair(p + 2.1); stair(m); pair(q - 2.1);
  }
  return wins;
}

/** The street gables 3DBAG draws on a line: wall pieces within 1.3 m of its plane rising over GABLE_TOP to one apex (not a
 * flat-topped raised bay), as their span along the line and the apex. Pieces of one gable (3DBAG cuts it at the apex) join. */
type Tall = {s0: number; s1: number; apex: number; y: number; flat: boolean; off: number};
function gablesOn(L: Line, surfaces: {type: string; rings: number[][][]}[]): Tall[] {
  const out: Tall[] = [];
  for (const sf of surfaces) {
    if (sf.type !== 'WallSurface') continue;
    const r = sf.rings[0], off = r.map(p => (p[0] - L.a[0]) * L.n[0] + (p[2] - L.a[1]) * L.n[1]);
    if (off.some(o => Math.abs(o) > 1.3)) continue;
    const ys = r.map(p => p[1]), top = Math.max(...ys);
    if (top <= GABLE_TOP || Math.min(...ys) > 1) continue;
    const ss = r.map(p => (p[0] - L.a[0]) * L.u[0] + (p[2] - L.a[1]) * L.u[1]), s0 = Math.min(...ss), s1 = Math.max(...ss);
    if (s1 < 0 || s0 > L.len || s1 - s0 < 0.3) continue;
    const hi = r.map((p, k) => (p[1] > top - 0.05 ? ss[k] : null)).filter((v): v is number => v !== null);
    const flat = Math.max(...hi) - Math.min(...hi) > 0.6;
    const g = out.find(o => s0 < o.s1 + 0.1 && s1 > o.s0 - 0.1);
    const apex = hi.reduce((a, v) => a + v, 0) / hi.length;
    const o = off.reduce((a, v) => a + v, 0) / off.length;
    if (g) { g.s0 = Math.min(g.s0, s0); g.s1 = Math.max(g.s1, s1); if (top > g.y) { g.y = top; g.apex = apex; g.off = o; } g.flat = g.flat && flat; }
    else out.push({s0, s1, apex, y: top, flat, off: o});
  }
  return out.sort((a, b) => a.s0 - b.s0);
}

function makeFront(L: Line, lays: Layout[], i: number, rings: number[][][], surfaces: {type: string; rings: number[][][]}[]): Made {
  const pcs = L.runs.flatMap(r => r.pieces ?? []).map(([p, q, h]) => {
    const [s0, s1] = [p, q].map(v => (v[0] - L.a[0]) * L.u[0] + (v[1] - L.a[1]) * L.u[1]).sort((x, y) => x - y);
    return {s0, s1, h};
  }).filter(pc => pc.s1 - pc.s0 > 0.3).sort((x, y) => x.s0 - y.s0);
  const hAt = (s: number) => pcs.find(p => s >= p.s0 - 0.05 && s <= p.s1 + 0.05)?.h ?? 13.1;
  const mine = lays.filter(lay => {
    const m: P2 = [(lay.a[0] + lay.b[0]) / 2, (lay.a[1] + lay.b[1]) / 2], v = [lay.b[0] - lay.a[0], lay.b[1] - lay.a[1]], len = Math.hypot(v[0], v[1]);
    const t = (m[0] - L.a[0]) * L.u[0] + (m[1] - L.a[1]) * L.u[1];
    return Math.abs((m[0] - L.a[0]) * L.n[0] + (m[1] - L.a[1]) * L.n[1]) < 1.5 && Math.abs((v[0] * L.u[0] + v[1] * L.u[1]) / len) > 0.98 && t > 0 && t < L.len;
  });
  TILES = [];
  const parts = mine.map(lay => laid(L, lay));
  const covered = mine.map(lay => [lay.a, lay.b].map(p => (p[0] - L.a[0]) * L.u[0] + (p[1] - L.a[1]) * L.u[1]).sort((x, y) => x - y));
  const free = (s: number) => !covered.some(([p, q]) => s > p - 0.6 && s < q + 0.6);
  const spans = pandSpans({a: L.a, b: L.b, n: L.n, len: L.len} as Run, rings);
  const fits = (s: number, w: number) => pcs.some(p => s - w / 2 > p.s0 + 0.1 && s + w / 2 < p.s1 - 0.1);
  const tiles = TILES.slice();
  const wins = [...parts.flatMap(p => p.wins), ...generic(spans, free, fits, tiles)];
  // a gable window only where the triangle holds it: 0.6 m either side of the window head inside the rakes
  const tall = gablesOn(L, surfaces), gables = tall.filter(g => {
    if (g.flat || g.y - 13.1 < 2.0) return false;
    const half = Math.min(g.apex - g.s0, g.s1 - g.apex), at = half * (g.y - GABLE_WIN[1]) / (g.y - 13.1);
    return half > 1.3 && at > 0.6;
  });
  const F: Front = {tag: `n${i}`, a: L.a, b: L.b, n: L.n, ownEdge: true, segs: [{s: [0, L.len], bands: [[99, C.brick]], wins}], extra: (b, FF) => {
    // the brick string course over the ground floor
    longBand(b, FF, 0.02, L.len - 0.02, 3.78, 3.92, 0.05, C.dark);
    // the glazed tiles under the stair lights: a wide middle tile and two small ones either side (w02-298)
    for (const s of tiles) for (let r = 1; r < ROWS.length; r++) {
      const y = ROWS[r][1] - 1.95;
      slab(b, FF.f, s, y - 0.1, 0.2, 0.2, 0.03, C.glaze);
      for (const d of [-0.42, -0.24, 0.24, 0.42]) slab(b, FF.f, s + d, y - 0.06, 0.11, 0.11, 0.03, C.glaze);
    }
    // the white boxed eaves on brackets, on every piece under the gable height; carried 0.6 m past the line's ends
    // cut at the gables and the raised bay, which rise through it
    const runs: [number, number][] = [[-0.6, L.len + 0.6]];
    for (const g of tall) for (let r = runs.length - 1; r >= 0; r--) {
      const [u, v] = runs[r]; if (g.s1 + 0.02 <= u || g.s0 - 0.02 >= v) continue;
      runs.splice(r, 1, ...([[u, g.s0 - 0.02], [g.s1 + 0.02, v]] as [number, number][]).filter(([x, y]) => y - x > 0.3));
    }
    for (const [u, v] of runs) for (let a = u; a < v - 0.01; a += 12) {
      const c1 = Math.min(v, a + 12), w = c1 - a, c = (a + c1) / 2, top = hAt(Math.max(0, Math.min(L.len, c)));
      slab(b, FF.f, c, top - 0.16, w, 0.36, 0.95, C.white, -0.3);
      for (let t = a + 0.35; t < c1 - 0.2; t += 0.9) slab(b, FF.f, t, top - 0.5, 0.12, 0.34, 0.5, C.white, 0);
    }
    // the gables' own windows, on the gable triangle the shell keeps (3DBAG draws the gable; the kit rebuilds its
    // rectangle up to the eaves only): white frame and sash bars over dark glass, 4 cm proud
    for (const G of gables) {
      // on the gable's own plane (3DBAG sets some gables up to 0.3 m off the line), glass 4-6 cm and the frame 4-10 cm proud
      const [y0, y1] = GABLE_WIN, w = 0.95, g = G.apex, o = G.off - ((FF.f.origin[0] - L.a[0]) * L.n[0] + (FF.f.origin[1] - L.a[1]) * L.n[1]);
      slab(b, FF.f, g, y0, w - 0.1, y1 - y0, 0.02, C.glass, o + 0.04);
      for (const d of [-1, 1]) slab(b, FF.f, g + d * (w / 2 - 0.04), y0, 0.08, y1 - y0, 0.06, C.sash, o + 0.04);
      for (const y of [y0, (y0 + y1) / 2, y1 - 0.08]) slab(b, FF.f, g, y, w, 0.08, 0.06, C.sash, o + 0.04);
      slab(b, FF.f, g, y0 - 0.1, w + 0.12, 0.1, 0.12, C.dark, o);
    }
  }};
  return {F, line: L, dormers: parts.flatMap(p => p.dormers), gables, tops: hAt};
}

/** A dormer on the street slope: white front with a sash window, white cheeks, a white flat cap. */
function dormer(b: BuildingTools, src: Shell, L: Line, s: number, top: number) {
  const FR: FR = {f: {origin: L.a, tangent: L.u, n: L.n}, len: L.len};
  const roofAt = (t: number, o: number) => roofHeightAt(src.surfaces as never, L.a[0] + L.u[0] * t + L.n[0] * o, L.a[1] + L.u[1] * t + L.n[1] * o);
  const out = -1.0, depth = 2.2, w = 1.5, t0 = s - w / 2, t1 = s + w / 2;
  const yF = roofAt(s, out), yB = roofAt(s, out - depth);
  if (yF === null || yB === null || yF < top - 0.3 || yF > top + 2.0 || yB < yF + 1.5) return;
  const ok = [t0 + 0.1, s, t1 - 0.1].every(t => { const f = roofAt(t, out), k = roofAt(t, out - depth); return f !== null && k !== null && Math.abs(f - yF) < 0.35 && k > yF + 1.4; });
  if (!ok) return;
  const y0 = yF - 0.1, y1 = yF + 1.45;
  stripDormer(b, FR, {t0, t1, y0, y1, out, depth, wall: C.white, cap: C.white,
    lights: [{s, w: 0.95, y: [y0 + 0.3, y1 - 0.25], o: {depth: 0.1, edge: 0.07, frame: C.sash, bars: [0.55]}}]});
}

function build(b: BuildingTools, raw0: Src, part: 'bellamy' | 'hasebroek') {
  const dd = dropDoubledWalls(raw0.surfaces as {type: string; rings: number[][][]}[], raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never])), pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const src: Shell = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};
  const all = raw0.complexRings, own = new Set([raw0.bagId, ...raw0.extraBagIds]);
  const inOther = (x: number, z: number) => all.some((r, k) => !own.has(raw0.complexBagIds[k]) && inRing(r, x, z));
  const runs = outerRuns({...src, nativeRings: all, surfaces: split.flat()} as never, () => false)
    .filter(e => e.len >= 0.8 && !inOther((e.a[0] + e.b[0]) / 2 + e.n[0] * 0.3, (e.a[1] + e.b[1]) / 2 + e.n[1] * 0.3))
    .filter(e => facesStreet(all, [(e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2], e.n));
  const lines = streetLines(runs);
  const made = lines.map((L, i) => makeFront(L, LAYOUTS[part], i, raw0.nativeRings, src.surfaces as never));
  if (process.env.NOORLANDER_DEBUG) made.forEach(m => console.log(part, m.F.tag, m.line.len.toFixed(1), 'a', m.line.a.map(v => v.toFixed(2)).join(','), 'b', m.line.b.map(v => v.toFixed(2)).join(','), 'n', m.line.n.map(v => v.toFixed(3)).join(',')));
  // court sides: the street module's rhythm, a 2.9 m bay of sash windows on four storeys
  const court = () => ({bands: [[99, C.brick]] as [number, Col][], rows: ROWS.map((y, r) => ({y, pitch: 2.9, w: 1.1, o: r === 0 ? GROUND(y[1] - y[0]) : SASH(y[1] - y[0])}))});
  buildHandBlock(b, {
    src, fronts: made.map(m => m.F), wall: C.brick, roof: C.tile, ledge: C.brick, setbackAbove: 99, setbackColour: C.brick,
    gridDefaults: {depth: 0.2, edge: 0.08, frame: C.sash},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flat),
    zoned: w => (w.yt - w.yb > 5 && w.len > 2.6 && w.yb < 1 ? court() : null),
    plain: w => w.yt - w.yb < 2.6 || w.len < 2.2 || inOther(w.cx + w.n[0] * 0.3, w.cz + w.n[1] * 0.3),
  });
  resetFaces();
  for (const m of made) for (const s of m.dormers) dormer(b, src, m.line, s, Math.min(m.tops(s), 13.6));
  flushFaces(b);
}

export const NOORLANDER_IDS = ['noorlander-bellamystraat', 'noorlander-hasebroekstraat'] as const;
export const buildNoorlander = (id: string) => (_w: number, _d: number, b: BuildingTools) =>
  build(b, (id === 'noorlander-bellamystraat' ? bellamySource : hasebroekSource) as unknown as Src, id === 'noorlander-bellamystraat' ? 'bellamy' : 'hasebroek');
