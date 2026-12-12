import type {BuildingTools} from './cultural-builders';
import {poly, roofHeightAt, slab, type Frame} from './nearbar-kit';
import {addPolys, face, flushFaces, opening, resetFaces, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, roofSlope, stripDormer, type Front, type P2, type Seg, type Win} from './hand-block-kit';
import {outerRuns, type Run, type Shell} from './harmoniehof-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import {pandSpans} from './gratama-haga-builder';
import westSource from './leliman-tugela-west-footprints.json';
import oostSource from './leliman-tugela-oost-footprints.json';

/**
 * J.H.W. Leliman's housing for the Transvaalbuurt between the Tugelaweg, Spitskopstraat, Retiefstraat and
 * Magersfonteinstraat (1919-21; ordekaart object 12971, orde 2, 20 BAG panden in artifacts/blocks/candidates.json;
 * gemeentelijk monument 230011). One block wrapped round a garden court that opens to the Tugelaweg; split in two on the whole
 * complex's frame (block-complex-prepare --complex --surface-pand --party=shell --foot-to-ground):
 *  - leliman-tugela-west: Tugelaweg (west of the court), Spitskopstraat and the Retiefstraat to the Smitstraat bend (10 panden);
 *  - leliman-tugela-oost: the Smitstraat bend, the Retiefstraat east, Magersfonteinstraat and the Tugelaweg east (10).
 *
 * Read off the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of scripts/landmarks/leliman-tugela-{west,oost}-brief.md
 * (50 px per metre, bottom row at the street; positions in `LAYOUTS` in metres from each crop's left end):
 *  - four storeys of purple-brown brick (three on the Spitskopstraat middle), eaves at 12.4-13 m;
 *  - two-light windows with ochre outer frames and white sashes, set in; narrow single lights in the stair bays;
 *  - a frieze of darker brick in a lattice of headers under the eaves, the top-storey windows cut into it, over a corbel course;
 *  - very deep eaves: a white boarded soffit 1.2 m out with an ochre fascia;
 *  - pairs of green doors with top lights in ochre frames; a green panelled double door in a light stone surround;
 *  - white-capped dormers with ochre cheeks on the red pantile roofs;
 *  - ochre timber oriels over two storeys at the corners, under zinc caps.
 */
const C = {brick: 'brick', frieze: 'greyBrick', ochre: 'ochre', fascia: 'pink', white: 'stone', sash: 'frame', door: 'green', surround: 'concrete',
  tile: 'red', flat: 'slate', glass: 'glass', zinc: 'blue'} as const satisfies Record<string, Col>;
const WIN = (o: Partial<OpenOpts> = {}): OpenOpts => ({depth: 0.18, edge: 0.1, bar: 0.06, frame: C.ochre, barCol: C.sash, cols: 2, ...o});

type Src = Shell & {complexRings: number[][][]; complexBagIds: string[]; bagId: string; extraBagIds: string[]};

/** Storey rows (sill, head) at eaves 12.7 m (west w01-334, 50 px/m): scaled by each front's eaves. */
const ROWS: [number, number][] = [[1.0, 2.85], [3.95, 5.8], [6.95, 8.8], [9.95, 11.65]];
const EAVES = 12.7, FRIEZE = 1.25, PROJ = 1.2;

/** Street centrelines near the block, native metres (streets-routing.json, OSM ODbL): a run whose normal meets one within 22 m
 * before meeting the complex is a street front; the rest face the court. */
const STREETS: P2[][] = [
  [[-95, 80], [-85, 75], [-38, 51], [13, 25], [63, -1], [135, -35]],
  [[107, -94], [35, -56], [-25, -25], [-53, -10], [-66, -4], [-112, 19]],
  [[-38, 51], [-64, 0], [-66, -4]],
  [[35, -56], [63, -1]],
  [[13, 25], [42, 82]],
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
export function facesStreet(rings: number[][][], m: P2, n: P2): boolean {
  for (let d = 1; d <= 22; d += 0.5) {
    const p: P2 = [m[0] + n[0] * d, m[1] + n[1] * d];
    if (rings.some(r => inRing(r, p[0], p[1]))) return false;
    if (nearStreet(p)) return true;
  }
  return false;
}

/** A street front: collinear-ish runs (normals within 3 deg, planes within 1.2 m, gaps under 3 m) joined into one line. */
type Line = {a: P2; b: P2; n: P2; u: P2; len: number; top: number; runs: Run[]};
export function streetLines(runs: Run[]): Line[] {
  const out: Line[] = [], used = new Set<Run>();
  const sorted = runs.slice().sort((p, q) => q.len - p.len);
  for (const seed of sorted) {
    if (used.has(seed)) continue;
    const n = seed.n, u: P2 = [-n[1], n[0]], off = (r: Run) => ((r.a[0] + r.b[0]) / 2) * n[0] + ((r.a[1] + r.b[1]) / 2) * n[1];
    const o0 = off(seed);
    const mine = runs.filter(r => !used.has(r) && r.n[0] * n[0] + r.n[1] * n[1] > 0.9986 && Math.abs(off(r) - o0) < 1.2);
    const along = (p: P2) => p[0] * u[0] + p[1] * u[1];
    // grow from the seed across gaps under 3 m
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
    const tops = group.flatMap(r => (r.pieces ?? []).map(pc => pc[2])).sort((p, q) => p - q);
    out.push({a: at(lo), b: at(hi), n, u, len: hi - lo, top: tops[Math.floor(tops.length / 2)] ?? EAVES, runs: group});
  }
  return out.filter(L => L.len >= 2.5);
}

/**
 * An explicit front read off a rectified crop (hand-block-walls.ts --union gives a / b, the crop's left and right ends in the
 * native frame): positions `s` in metres from a. `w2`: two-light windows; `w1`: single lights; `doors`: door pairs (1.7 m);
 * `gate`: the green panelled double door in its stone surround; `dormers`: dormer centres; rows 0-3 as ROWS (absent: all).
 */
type Col2 = {s: number; rows?: number[]; w?: number; lights?: number};
type Layout = {a: P2; b: P2; w2?: Col2[]; w1?: Col2[]; doors?: number[]; gate?: number[]; dormers?: number[]; oriel?: {s: number; w: number}[];
  /** stair columns: small lights at the half landings (one, or a pair 0.6 m apart); `single`: single doors (0.9 m);
   * `surround`: a plain door in a light stone surround */
  stair?: Col2[]; stairPair?: number[]; single?: number[]; surround?: number[];
  /** ochre canopies on stone brackets over the ground floor, [s0, s1]; the monogram stone in a gable top over s */
  canopy?: [number, number][]; crest?: number[]};

const LAYOUTS: Record<string, Layout[]> = {
  west: [
    /** w01-334 (recording_2025-06-20_09-22-37_01820): Tugelaweg west of the court, from the court corner to the Spitskopstraat. */
    {a: [-25.56, -19.5], b: [-58.23, -3.25],
      w2: [{s: 2.7}, {s: 10.4}, {s: 14.6}, {s: 22.2}, {s: 26.7}, {s: 30.2}, {s: 33.5}],
      w1: [{s: 5.0, rows: [1, 2, 3]}, {s: 7.2}, {s: 17.6, rows: [1, 2, 3]}, {s: 19.6, rows: [1, 2, 3]}],
      doors: [5.0, 17.6, 19.7], dormers: [2.6, 10.4, 14.7, 21.0, 25.8, 30.8]},
    /** w03-243 (_01798): the Spitskopstraat side of the Tugelaweg corner house, four storeys under a hipped roof. */
    {a: [-58.23, -3.25], b: [-50.96, 11.04], w1: [{s: 2.2}, {s: 8.1}], stair: [{s: 5.2}], surround: [5.2], dormers: [4.8]},
    /** leliman-tmp-sw w01-243 (_01785): the three-storey Spitskopstraat middle, north to south. */
    {a: [-50.75, 11.18], b: [-35.31, 41.47],
      w2: [{s: 1.8, w: 2.4, lights: 3}, {s: 15.8, w: 2.5, lights: 3}, {s: 20.0, w: 2.5, lights: 3}],
      w1: [{s: 5.2}, {s: 7.8}, {s: 12.6}, {s: 23.5}, {s: 25.1}, {s: 32.1}],
      stair: [{s: 10.0, w: 0.6}, {s: 28.5, w: 0.6}], single: [10.0], surround: [28.6], dormers: [6.4, 19.7, 27.5]},
    /** leliman-tmp-bend w08-152 (_01752) and w06-149 (_01750): Retiefstraat west of the Smitstraat, the last two houses, the
     * ochre canopy on stone brackets over the ground-floor lights of the end house. */
    {a: [-13.81, 29.99], b: [-8.34, 27.08], doors: [1.0], w1: [{s: 0.9, rows: [1, 2, 3]}], w2: [{s: 4.0}], dormers: [4.0]},
    {a: [-8.12, 27.57], b: [-0.66, 23.09], w2: [{s: 2.4, rows: [1, 2, 3]}], w1: [{s: 0.6, rows: [0]}, {s: 2.2, rows: [0]}, {s: 4.0, rows: [0]}, {s: 6.8}],
      canopy: [[0.05, 5.1]], dormers: [2.6]},
  ],
  oost: [
    /** w01-63 (recording_2025-06-20_09-22-37_01843, 45.66 px/m): Magersfonteinstraat, from the Retiefstraat to the Tugelaweg. */
    {a: [54.94, -4.63], b: [32.34, -49.4],
      w1: [{s: 2.5}, {s: 9.3}, {s: 10.9}, {s: 21.3}, {s: 26.4, rows: [1, 2, 3]}, {s: 37.9, rows: [1, 2, 3]}, {s: 46.3}],
      w2: [{s: 14.0, w: 2.4, lights: 3}, {s: 18.1, w: 2.4, lights: 3}, {s: 29.1}, {s: 35.0}, {s: 41.0}],
      stair: [{s: 6.0}, {s: 23.6}, {s: 43.7}], stairPair: [32.7],
      doors: [32.7], single: [23.6, 37.9, 43.7], gate: [26.3], surround: [6.1],
      dormers: [9.9, 14.5, 21.3, 28.8, 34.6, 40.0]},
    /** w02-154 (recording_2025-06-20_09-22-37_01719): Retiefstraat east, from the Smitstraat side to the Magersfonteinstraat. */
    {a: [27.55, 8.76], b: [54.94, -4.63],
      w2: [{s: 1.6}, {s: 7.8}, {s: 14.0}, {s: 20.4}, {s: 23.9}, {s: 27.4}],
      w1: [{s: 4.6, rows: [1, 2, 3]}, {s: 10.8, rows: [1, 2, 3]}, {s: 17.0, rows: [1, 2, 3]}],
      doors: [4.6, 10.9, 17.0], dormers: [1.8, 8.1, 14.0, 20.4, 26.3]},
    /** w06-333 (_01835): Tugelaweg 1 east, from the Magersfonteinstraat corner. */
    {a: [32.34, -49.4], b: [21.61, -43.9],
      w1: [{s: 3.9}, {s: 6.3, rows: [1, 2, 3]}], w2: [{s: 9.5}], doors: [6.3], dormers: [4.5, 9.4]},
    /** w05-333 (_01833): the next Tugelaweg house west. */
    {a: [21.74, -43.57], b: [10.87, -38.07],
      w2: [{s: 2.3}, {s: 10.0}], w1: [{s: 5.1, rows: [1, 2, 3]}, {s: 7.3}], doors: [5.1], dormers: [2.3, 10.0]},
    /** leliman-tmp-bend w04-152 (_01748): the gabled middle of the forecourt at the Smitstraat, a two-storey ochre oriel over
     * the passage door, the monogram stone in the gable top. */
    {a: [0.27, 10.07], b: [8.57, 5.66], w2: [{s: 1.8}, {s: 6.7}, {s: 4.4, rows: [3]}], doors: [4.4], oriel: [{s: 4.4, w: 2.8}], crest: [4.4]},
    /** w05-198 (_01749): the forecourt's south-facing side, its oriel beside the gable. */
    {a: [8.55, 5.61], b: [17.01, 8.36], w1: [{s: 2.9}, {s: 4.8, rows: [0, 3]}, {s: 6.8}], oriel: [{s: 4.9, w: 2.6}], dormers: [4.6, 6.8]},
    /** w09-113 (_01725): the forecourt's east-facing side. */
    {a: [-2.77, 19.16], b: [-0.5, 13.82], w1: [{s: 2.4}, {s: 4.4, rows: [0, 3]}], single: [0.5], oriel: [{s: 4.5, w: 2.6}], dormers: [2.4]},
  ],
};

type Made = {F: Front; line: Line; dormers: number[]; oriels: {s: number; w: number; top: number}[]; tops: (s: number) => number; crests: number[]};
/** Three-storey stretches (eaves ~9.2 m, the Spitskopstraat middle, leliman-tmp-sw w01-243) keep the storey heights and carry
 * no frieze; four-storey ones scale the rows by their eaves. */
const isFour = (top: number) => top > 11;
const scaleOf = (top: number) => (isFour(top) ? top / EAVES : 1);
const rowsAt = (top: number) => { const k = scaleOf(top); return ROWS.map(([a, c]): [number, number] => [a * k, c * k]).filter(y => y[1] < top - 0.35); };

/** The openings of a layout on its line, by projecting the crop positions (a + u s) onto the line; each at its own eaves. */
function laid(L: Line, lay: Layout, hAt: (s: number) => number): {wins: Win[]; dormers: number[]; oriels: {s: number; w: number; top: number}[]; canopies: [number, number][]; crests: number[]} {
  const len = Math.hypot(lay.b[0] - lay.a[0], lay.b[1] - lay.a[1]), v: P2 = [(lay.b[0] - lay.a[0]) / len, (lay.b[1] - lay.a[1]) / len];
  const sOf = (s: number) => { const p: P2 = [lay.a[0] + v[0] * s, lay.a[1] + v[1] * s]; return (p[0] - L.a[0]) * L.u[0] + (p[1] - L.a[1]) * L.u[1]; };
  const wins: Win[] = [];
  const at = (x: number) => { const s = sOf(x), top = hAt(s); return {s, top, k: scaleOf(top), ys: rowsAt(top)}; };
  // the panelled green double door in its light stone surround (w01-63): the surround as a 0.28 m frame in the reveal
  for (const g of lay.gate ?? []) wins.push({s: sOf(g), w: 2.3, y: [0.05, 3.1], o: {depth: 0.32, edge: 0.28, frame: C.surround, barCol: C.door, cols: 2, bars: [2.35], back: C.door}});
  for (const d of lay.doors ?? []) { const {s, k} = at(d); wins.push({s, w: 1.7, y: [0.05, 2.85 * k], o: {depth: 0.25, edge: 0.1, frame: C.ochre, cols: 2, bars: [2.85 * k - 0.55], back: C.door}}); }
  for (const c of lay.w2 ?? []) { const {s, ys} = at(c.s); for (const r of c.rows ?? ys.map((_, i) => i)) if (ys[r]) wins.push({s, w: c.w ?? 1.8, y: ys[r], o: WIN({cols: c.lights ?? 2, bars: [0.68 * (ys[r][1] - ys[r][0])]})}); }
  for (const d of lay.single ?? []) { const {s, k} = at(d); wins.push({s, w: 0.9, y: [0.05, 2.85 * k], o: {depth: 0.25, edge: 0.09, frame: C.ochre, bars: [2.85 * k - 0.5], back: C.door}}); }
  for (const d of lay.surround ?? []) { const {s, k} = at(d); wins.push({s, w: 1.1, y: [0.05, 2.6 * k], o: {depth: 0.3, edge: 0.3, frame: C.surround, bars: [2.6 * k - 0.6], back: C.door}}); }
  // the half-landing lights of the stair columns, between the storey rows
  const landings = (top: number) => [4.35, 7.2, 10.1].map(c => c * scaleOf(top)).filter(c => c + 0.45 < top - 0.35);
  for (const c of lay.stair ?? []) { const {s, top} = at(c.s); for (const y of landings(top)) wins.push({s, w: c.w ?? 0.75, y: [y - 0.42, y + 0.42], o: WIN({cols: 1, bars: [0.55]})}); }
  for (const x of lay.stairPair ?? []) { const {s, top, k} = at(x); for (const y of landings(top).map(v => v + 1.0 * k)) for (const d of [-0.33, 0.33]) wins.push({s: s + d, w: 0.52, y: [y - 0.4, y + 0.4], o: WIN({cols: 1, edge: 0.08, bars: [0.5]})}); }
  for (const c of lay.w1 ?? []) { const {s, ys} = at(c.s); for (const r of c.rows ?? ys.map((_, i) => i)) if (ys[r]) wins.push({s, w: c.w ?? 0.9, y: ys[r], o: WIN({cols: 1, bars: [0.68 * (ys[r][1] - ys[r][0])]})}); }
  return {wins, dormers: (lay.dormers ?? []).map(sOf), oriels: (lay.oriel ?? []).map(o => { const {s, top} = at(o.s); return {s, w: o.w, top}; }),
    canopies: (lay.canopy ?? []).map(([p, q]) => [sOf(p), sOf(q)].sort((x, y) => x - y) as [number, number]), crests: (lay.crest ?? []).map(sOf)};
}

/**
 * The fronts no crop was read for (the Retiefstraat west of the Smitstraat bend: no panorama ranked for it): per house the
 * Retiefstraat east module (w02-154), a two-light window either side of a stair column with a door pair; houses under 5 m one
 * two-light window. Only on the stretches of `free` (outside every layout).
 */
function generic(L: Line, hAt: (s: number) => number, spans: [number, number][], free0: (s: number) => boolean, fits: (s: number, w: number) => boolean): Win[] {
  const free = (s: number) => free0(s) && fits(s, 1.8);
  const wins: Win[] = [];
  const put = (s: number, w: number, cols: number, rows?: number[]) => { if (!free(s)) return; const ys = rowsAt(hAt(s)); for (const r of rows ?? ys.map((_, i) => i)) if (ys[r]) wins.push({s, w, y: ys[r], o: WIN({cols, bars: [0.68 * (ys[r][1] - ys[r][0])]})}); };
  for (const [p, q] of spans) {
    const len = q - p, m = (p + q) / 2;
    if (len < 5) { put(m, Math.min(1.8, len - 1.2), 2); continue; }
    const k = scaleOf(hAt(m));
    if (free(m)) wins.push({s: m, w: 1.7, y: [0.05, 2.85 * k], o: {depth: 0.25, edge: 0.1, frame: C.ochre, cols: 2, bars: [2.85 * k - 0.55], back: C.door}});
    put(m, 0.9, 1, [1, 2, 3]);
    put(p + len * 0.2, 1.8, 2); put(q - len * 0.2, 1.8, 2);
  }
  return wins;
}

function makeFront(L: Line, lays: Layout[], i: number, rings: number[][][]): Made {
  // the 3DBAG wall pieces along the line with their eaves (a four-storey corner house beside a three-storey row)
  const pcs = L.runs.flatMap(r => r.pieces ?? []).map(([p, q, h]) => {
    const [s0, s1] = [p, q].map(v => (v[0] - L.a[0]) * L.u[0] + (v[1] - L.a[1]) * L.u[1]).sort((x, y) => x - y);
    return {s0, s1, h};
  }).filter(pc => pc.s1 - pc.s0 > 0.3).sort((x, y) => x.s0 - y.s0);
  const hAt = (s: number) => { const pc = pcs.find(p => s >= p.s0 - 0.05 && s <= p.s1 + 0.05) ?? pcs.reduce((a, p) => (Math.min(Math.abs(s - p.s0), Math.abs(s - p.s1)) < Math.min(Math.abs(s - a.s0), Math.abs(s - a.s1)) ? p : a), pcs[0]); return pc?.h ?? L.top; };
  const mine = lays.filter(lay => {
    const m: P2 = [(lay.a[0] + lay.b[0]) / 2, (lay.a[1] + lay.b[1]) / 2], v = [lay.b[0] - lay.a[0], lay.b[1] - lay.a[1]], len = Math.hypot(v[0], v[1]);
    return Math.abs((m[0] - L.a[0]) * L.n[0] + (m[1] - L.a[1]) * L.n[1]) < 1.5 && Math.abs((v[0] * L.u[0] + v[1] * L.u[1]) / len) > 0.98
      && (m[0] - L.a[0]) * L.u[0] + (m[1] - L.a[1]) * L.u[1] > 0 && (m[0] - L.a[0]) * L.u[0] + (m[1] - L.a[1]) * L.u[1] < L.len;
  });
  const parts = mine.map(lay => laid(L, lay, hAt));
  const covered = mine.map(lay => [lay.a, lay.b].map(p => (p[0] - L.a[0]) * L.u[0] + (p[1] - L.a[1]) * L.u[1]).sort((x, y) => x - y));
  const free = (s: number) => !covered.some(([p, q]) => s > p - 0.6 && s < q + 0.6);
  const spans = pandSpans({a: L.a, b: L.b, n: L.n, len: L.len} as Run, rings);
  // a generic window only on one wall piece of the line (a stretch stepped back off it has none)
  const fits = (s: number, w: number) => pcs.some(p => s - w / 2 > p.s0 + 0.1 && s + w / 2 < p.s1 - 0.1);
  // two adjacent crops may both read the opening on their shared edge: keep the first
  const wins = [...parts.flatMap(p => p.wins), ...generic(L, hAt, spans, free, fits)]
    .filter((w, k, all) => !all.slice(0, k).some(v => Math.abs(v.s - w.s) < 0.5 && Math.abs(v.y[0] - w.y[0]) < 0.3 && Math.abs(v.w - w.w) < 0.2));
  // one segment per stretch of one storey count, cut halfway across the step between them
  const segs: Seg[] = [];
  for (const pc of pcs) {
    const four = isFour(pc.h), last = segs[segs.length - 1] as (Seg & {four?: boolean}) | undefined;
    if (last && last.four === four) { last.s[1] = Math.max(last.s[1], pc.s1); continue; }
    const fr = pc.h - FRIEZE * scaleOf(pc.h);
    segs.push({s: [pc.s0, pc.s1], bands: four ? [[fr, C.brick], [99, C.frieze]] : [[99, C.brick]], wins, four} as Seg);
  }
  segs[0].s[0] = 0; segs[segs.length - 1].s[1] = L.len;
  for (let k = 1; k < segs.length; k++) segs[k - 1].s[1] = segs[k].s[0];
  // bandCut false: generated top-storey windows reaching into the frieze stay dropped (the frieze reads unbroken; lane model-fixes-20261212)
  const F: Front = {tag: `l${i}`, a: L.a, b: L.b, n: L.n, ownEdge: true, bandCut: false, segs, extra: (b, FF) => {
    // per piece: the corbel course under the frieze and the deep eaves, a white soffit box with an ochre fascia; the line's
    // first and last pieces carried past the corners
    pcs.forEach((pc, j) => {
      // interior ends 4 cm past the step wall between pieces (an end cap on it would z-fight)
      const s0 = j === 0 ? -PROJ : pc.s0 - 0.04, s1 = j === pcs.length - 1 ? L.len + PROJ : pc.s1 + 0.04, top = pc.h;
      if (isFour(top)) longBand(b, FF, Math.max(0.02, pc.s0), Math.min(L.len - 0.02, pc.s1), top - FRIEZE * scaleOf(top) - 0.14, top - FRIEZE * scaleOf(top), 0.07, C.frieze);
      // the eaves stop at the forecourt gable, which rises through them
      const cuts = parts.flatMap(x => x.crests).map(c => [c - 4.35, c + 4.35]);
      const runs: [number, number][] = [[s0, s1]];
      for (const [p, q] of cuts) for (let r = runs.length - 1; r >= 0; r--) {
        const [u, v] = runs[r]; if (q <= u || p >= v) continue;
        runs.splice(r, 1, ...([[u, p], [q, v]] as [number, number][]).filter(([x, y]) => y - x > 0.05));
      }
      for (const [u, v] of runs) for (let a = u; a < v - 0.01; a += 12) {
        const c1 = Math.min(v, a + 12), w = c1 - a, c = (a + c1) / 2;
        slab(b, FF.f, c, top - 0.27, w, 0.2, PROJ + 0.4, C.white, -0.4); // under the wall tops (their caps vary +-0.15 m)
        slab(b, FF.f, c, top - 0.12, w, 0.34, 0.1, C.fascia, PROJ - 0.02);
      }
    });
    // the ochre canopies: a boarded box on stone brackets every 0.85 m (w06-149)
    for (const [p, q] of parts.flatMap(x => x.canopies)) {
      longBand(b, FF, p, q, 2.88, 3.12, 0.42, C.fascia);
      for (let t = p + 0.3; t <= q - 0.25; t += 0.85) if (!pcs.some(pc => [pc.s0, pc.s1].some(e => Math.abs(e - t) < 0.2))) slab(b, FF.f, t, 2.45, 0.22, 0.43, 0.3, C.surround);
    }
  }};
  return {F, line: L, dormers: parts.flatMap(p => p.dormers), oriels: parts.flatMap(p => p.oriels), tops: hAt, crests: parts.flatMap(p => p.crests)};
}

/** A dormer on the street slope: white front with a two-light window, white cheeks, an ochre flared cap. */
function dormer(b: BuildingTools, src: Shell, L: Line, s: number, top: number) {
  const FR: FR = {f: {origin: L.a, tangent: L.u, n: L.n}, len: L.len};
  const roofAt = (t: number, o: number) => roofHeightAt(src.surfaces as never, L.a[0] + L.u[0] * t + L.n[0] * o, L.a[1] + L.u[1] * t + L.n[1] * o);
  const out = -1.2, depth = 2.4, w = 2.2, t0 = s - w / 2, t1 = s + w / 2;
  const yF = roofAt(s, out), yB = roofAt(s, out - depth);
  if (yF === null || yB === null || yF < top - 0.3 || yF > top + 2.5 || yB < yF + 1.9) return;
  const ok = [t0 + 0.1, s, t1 - 0.1].every(t => { const f = roofAt(t, out), k = roofAt(t, out - depth); return f !== null && k !== null && Math.abs(f - yF) < 0.35 && k > yF + 1.8; });
  if (!ok) return;
  const y0 = yF - 0.12, y1 = yF + 1.6;
  stripDormer(b, FR, {t0, t1, y0, y1, out, depth, wall: C.white, cap: C.fascia,
    lights: [{s, w: 1.6, y: [y0 + 0.4, y1 - 0.2], o: {depth: 0.1, edge: 0.07, frame: C.ochre, barCol: C.sash, cols: 2, bars: [0.75]}}]});
}

/**
 * Two members' walls kept on one line where 3DBAG doubles a short return (west: pands 4/5 at the Spitskopstraat court corner,
 * 0.2 m apart, 3.4 and 3.9 m long): the shorter, lying within 0.3 m of the longer's plane and over 80 % inside its span, is
 * dropped, so its windows are not cut behind the other wall.
 */
export function dropDoubledWalls<S extends {type: string; rings: number[][][]}>(surfs: S[], pands: number[]): {surfaces: S[]; pands: number[]} {
  type G = {i: number; n: P2; off: number; t0: number; t1: number; y0: number; y1: number};
  const geo: (G | null)[] = surfs.map((sf, i) => {
    if (sf.type !== 'WallSurface') return null;
    const r = sf.rings[0], foot = r.filter(p => p[1] < 0.5);
    if (foot.length < 2) return null;
    let a = foot[0], c = foot[1], best = 0;
    for (const u of foot) for (const v of foot) { const l = Math.hypot(u[0] - v[0], u[2] - v[2]); if (l > best) { best = l; a = u; c = v; } }
    if (best < 0.5) return null;
    const t: P2 = [(c[0] - a[0]) / best, (c[2] - a[2]) / best], n: P2 = [t[1], -t[0]];
    const ts = r.map(p => p[0] * t[0] + p[2] * t[1]);
    // a canonical tangent (x first) so two walls on one line compare
    const sg = t[0] > 1e-6 || (Math.abs(t[0]) <= 1e-6 && t[1] > 0) ? 1 : -1;
    return {i, n: [n[0] * sg, n[1] * sg], off: (a[0] * n[0] + a[2] * n[1]) * sg, t0: Math.min(...ts) * sg, t1: Math.max(...ts) * sg, y0: Math.min(...r.map(p => p[1])), y1: Math.max(...r.map(p => p[1]))};
  }).map(g => (g ? {...g, t0: Math.min(g.t0, g.t1), t1: Math.max(g.t0, g.t1)} : null));
  const drop = new Set<number>();
  for (const g of geo) for (const h of geo) {
    if (!g || !h || g.i === h.i || drop.has(h.i) || drop.has(g.i)) continue;
    if (g.n[0] * h.n[0] + g.n[1] * h.n[1] < 0.995 || Math.abs(g.off - h.off) > 0.3) continue;
    const lg = g.t1 - g.t0, lh = h.t1 - h.t0;
    if (lg > lh || (lg === lh && g.i < h.i)) continue;
    const ov = Math.min(g.t1, h.t1) - Math.max(g.t0, h.t0);
    if (ov > 0.8 * lg && Math.min(g.y1, h.y1) - Math.max(g.y0, h.y0) > 0.8 * (g.y1 - g.y0)) drop.add(g.i);
  }
  return {surfaces: surfs.filter((_, i) => !drop.has(i)), pands: pands.filter((_, i) => !drop.has(i))};
}

/**
 * A two-storey canted timber oriel (leliman-tmp-bend w04-152, w05-198, w09-113): three facets `out` 0.6 m deep from a `base`
 * wide foot on the wall, each a face with its windows set in (ochre frames, white sashes) over a brick spandrel, a zinc cap
 * over the second storey and a light stone corbel under the first. The facets are faces: the caller runs resetFaces /
 * flushFaces round it.
 */
function oriel(b: BuildingTools, Fr: Frame, s: number, base: number, k: number) {
  const B = base / 2, out = 0.6, Fh = B - 0.5, y0 = 3.6 * k, y1 = 9.2 * k;
  const plan: P2[] = [[s - B, -0.12], [s - Fh, out], [s + Fh, out], [s + B, -0.12]];
  const W = (p: P2): P2 => [Fr.origin[0] + Fr.tangent[0] * p[0] + Fr.n[0] * p[1], Fr.origin[1] + Fr.tangent[1] * p[0] + Fr.n[1] * p[1]];
  for (let j = 0; j < 3; j++) {
    const P = W(plan[j]), Q = W(plan[j + 1]), len = Math.hypot(Q[0] - P[0], Q[1] - P[1]), t: P2 = [(Q[0] - P[0]) / len, (Q[1] - P[1]) / len];
    const fc = face({f: {origin: P, tangent: t, n: [t[1], -t[0]]}, len}, y0, y1, C.brick);
    for (const r of [1, 2]) {
      const [a, c] = [ROWS[r][0] * k, ROWS[r][1] * k], w = len - (j === 1 ? 0.3 : 0.24);
      if (w > 0.35) opening(b, fc, len / 2, a, w, c - a, WIN({depth: 0.1, edge: 0.08, cols: j === 1 ? 3 : 1, bars: [0.68 * (c - a)]}));
    }
  }
  const grow = (g: number, back: number): P2[] => [[s - B - g, back], [s - Fh - g * 0.6, out + g], [s + Fh + g * 0.6, out + g], [s + B + g, back]];
  const box = (pl: P2[], ya: number, yb: number, c: Col) => {
    const quads: {pts: [number, number, number][]}[] = [];
    for (let j = 0; j < pl.length - 1; j++) quads.push({pts: [[pl[j][0], ya, pl[j][1]], [pl[j + 1][0], ya, pl[j + 1][1]], [pl[j + 1][0], yb, pl[j + 1][1]], [pl[j][0], yb, pl[j][1]]]});
    quads.push({pts: pl.map(([t, o]) => [t, yb, o] as [number, number, number])});
    quads.push({pts: pl.slice().reverse().map(([t, o]) => [t, ya, o] as [number, number, number])});
    addPolys(b, Fr, quads, c);
  };
  box(grow(0.12, -0.12), y1, y1 + 0.32, C.zinc);
  box(grow(0.04, -0.12), y0 - 0.45, y0, C.surround);
  box(grow(0.06, -0.12), (ROWS[1][1] + 0.12) * k, (ROWS[1][1] + 0.27) * k, C.ochre);
}

function build(b: BuildingTools, raw0: Src, part: 'west' | 'oost') {
  const dd = dropDoubledWalls(raw0.surfaces as {type: string; rings: number[][][]}[], raw0.surfacePand);
  const raw: Src = {...raw0, surfaces: dd.surfaces as never, surfacePand: dd.pands};
  const feet = raw.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const split = feet.map(f => splitSteppedWalls([f])), pandOf = split.flatMap((l, i) => l.map(() => raw.surfacePand[i]));
  const src: Shell = {...raw, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};
  const all = raw.complexRings, own = new Set([raw.bagId, ...raw.extraBagIds]);
  const inOther = (x: number, z: number) => all.some((r, k) => !own.has(raw.complexBagIds[k]) && inRing(r, x, z));
  const runs = outerRuns({...src, nativeRings: all, surfaces: split.flat()} as never, () => false)
    .filter(e => e.len >= 0.8 && !inOther((e.a[0] + e.b[0]) / 2 + e.n[0] * 0.3, (e.a[1] + e.b[1]) / 2 + e.n[1] * 0.3))
    .filter(e => facesStreet(all, [(e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2], e.n));
  const lines = streetLines(runs);
  const made = lines.map((L, i) => makeFront(L, LAYOUTS[part], i, raw.nativeRings));
  if (process.env.LELIMAN_DEBUG) made.forEach(m => console.log(part, m.F.tag, m.line.len.toFixed(1), 'top', m.line.top.toFixed(2), 'a', m.line.a.map(v => v.toFixed(2)).join(','), 'b', m.line.b.map(v => v.toFixed(2)).join(','), 'n', m.line.n.map(v => v.toFixed(3)).join(',')));
  // court sides: the storey rows in two-light windows on a 3.1 m bay under the same frieze
  const court = (w: {len: number; yt: number}) => {
    const four = w.yt > 11, k = four ? w.yt / EAVES : 1, ys = ROWS.map(([a, c]): [number, number] => [a * k, c * k]).filter(y => y[1] < w.yt - 0.35);
    return {bands: (four ? [[w.yt - FRIEZE * k, C.brick], [99, C.frieze]] : [[99, C.brick]]) as [number, Col][], rows: ys.map(y => ({y, pitch: 3.1, w: 1.6, o: WIN({bars: [0.68 * (y[1] - y[0])]})}))};
  };
  buildHandBlock(b, {
    src, fronts: made.map(m => m.F), wall: C.brick, roof: C.tile, ledge: C.brick, setbackAbove: 99, setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.08, frame: C.ochre},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flat),
    zoned: w => (w.yt - w.yb > 5 && w.len > 2.6 && w.yb < 1 ? court(w) : null),
    plain: w => w.yt - w.yb < 2.6 || w.len < 2.2 || inOther(w.cx + w.n[0] * 0.3, w.cz + w.n[1] * 0.3),
  });
  resetFaces();
  for (const m of made) for (const s of m.dormers) dormer(b, src, m.line, s, m.tops(s));
  flushFaces(b);
  resetFaces();
  for (const m of made) for (const o of m.oriels) {
    // on the wall piece's own plane (the line stands on the outermost piece; the forecourt sides step back up to 0.3 m)
    const L = m.line, run = L.runs.find(r => { const s0 = (r.a[0] - L.a[0]) * L.u[0] + (r.a[1] - L.a[1]) * L.u[1], s1 = (r.b[0] - L.a[0]) * L.u[0] + (r.b[1] - L.a[1]) * L.u[1]; return o.s > Math.min(s0, s1) && o.s < Math.max(s0, s1); });
    const d = run ? (run.a[0] - L.a[0]) * L.n[0] + (run.a[1] - L.a[1]) * L.n[1] : 0;
    // the oriels stand at the storey rows of the line's eaves, not a gable's
    oriel(b, {origin: [L.a[0] + L.n[0] * d, L.a[1] + L.n[1] * d], tangent: L.u, n: L.n}, o.s, o.w, scaleOf(L.top));
  }
  flushFaces(b);
  // the forecourt gable (w04-152): 3DBAG draws it as a narrow tower between two roof slopes, so it is drawn by hand on the
  // wall plane 0.35 m proud (clear of the 3DBAG tower): a brick gable over the line's eaves, 8.4 m wide at the base, apex at the 3DBAG apex (at least
  // 4.2 m up), a set-in two-light window in its rectangular middle, stone coping on the rakes, the monogram lozenge high up
  resetFaces();
  for (const m of made) for (const s of m.crests) {
    const L = m.line, p: P2 = [L.a[0] + L.u[0] * s, L.a[1] + L.u[1] * s], top = L.top;
    const apex = Math.max(...src.surfaces.filter(f => f.type === 'WallSurface').flatMap(f => f.rings[0])
      .filter(v => Math.hypot(v[0] - p[0], v[2] - p[1]) < 1.2).map(v => v[1]), 0);
    const A = Math.max(4.2, apex - top), H = 4.2, R = 1.6, yR = A * (1 - R / H), o = 0.35;
    const F: Frame = {origin: [L.a[0] + L.n[0] * o, L.a[1] + L.n[1] * o], tangent: L.u, n: L.n};
    const mid = face({f: {origin: [F.origin[0] + L.u[0] * (s - R), F.origin[1] + L.u[1] * (s - R)], tangent: L.u, n: L.n}, len: 2 * R}, top - 0.1, top + yR, C.brick);
    opening(b, mid, R, top + 0.35, 1.8, Math.min(1.3, yR - 1.0), WIN({bars: [0.68 * Math.min(1.3, yR - 1.0)]}));
    poly(b, F, s, top - 0.1, [[-H, 0], [-R, 0], [-R, yR + 0.1]], 0.75, C.brick);
    poly(b, F, s, top - 0.1, [[R, 0], [H, 0], [R, yR + 0.1]], 0.75, C.brick);
    poly(b, F, s, top + yR, [[-R, 0], [R, 0], [0, A - yR]], 0.75, C.brick);
    for (const sg of [-1, 1]) {
      const pts: [number, number][] = [[sg * (H + 0.15), -0.1], [0, A + 0.05], [0, A + 0.32], [sg * (H + 0.15), 0.17]];
      poly(b, F, s, top - 0.1, sg < 0 ? pts : pts.slice().reverse(), 0.45, C.surround, 0.04);
    }
    poly(b, F, s, top + A - 1.05, [[0, -0.65], [0.7, 0], [0, 0.65], [-0.7, 0]], 0.1, C.surround, 0.02);
  }
  flushFaces(b);
}

export const LELIMAN_TUGELA_IDS = ['leliman-tugela-west', 'leliman-tugela-oost'] as const;
export const buildLelimanTugela = (id: string) => (_w: number, _d: number, b: BuildingTools) =>
  build(b, (id === 'leliman-tugela-west' ? westSource : oostSource) as unknown as Src, id === 'leliman-tugela-west' ? 'west' : 'oost');
