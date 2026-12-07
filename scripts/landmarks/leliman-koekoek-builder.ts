import type {BuildingTools} from './cultural-builders';
import {poly, roofHeightAt, slab, type Frame} from './nearbar-kit';
import {addPolys, flushFaces, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, mergeGableHalves, roofSlope, stripDormer, type Front, type P2, type Win} from './hand-block-kit';
import {type Shell} from './harmoniehof-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {cantedBayOn} from './canted-bay-kit';
import {timberWindow} from './wallen-more-kit';
import {mansardShell} from './mansard-roof';
import source from './leliman-koekoeksplein-footprints.json';

/**
 * J.H.W. Leliman's 1920-21 housing round the court between the Fazantenweg, Kievitstraat, Koekoeksplein and Wielewaalstraat
 * (Vogelbuurt, Amsterdam-Noord; ordekaart object 14247, orde 1, 31 BAG panden in artifacts/blocks/candidates.json; municipal
 * monument 200718). One model over the 17 house panden (block-complex-prepare --surface-pand --party=shell --foot-to-ground);
 * the 14 garden sheds in the court (no address) stay with the building tiles.
 *
 * Read off the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of scripts/landmarks/leliman-koekoeksplein-brief.md (50 px
 * per metre, the crop's bottom row at the street), positions in `LAYOUTS` in metres from each crop's left end:
 *  - two storeys of purple-brown brick under a red pantile saddle roof, the street eaves at 6.7 m on a deep cream boarded
 *    overhang; the court side rises to 9.3 m (3DBAG);
 *  - cream-ochre framed windows with white sashes set in: two-light and single-light, ground [1.05, 2.95] and first floor
 *    [4.15, 6.05], a short two-light first-floor window [5.15, 6.05] over each door pair; dark green doors with top lights,
 *    single or in pairs;
 *  - cream flat-topped dormers of two lights between mint-green boarded cheeks, and at intervals a wide gabled dormer of three
 *    lights under a mint-green boarded pediment with cream bargeboards;
 *  - the Koekoeksplein corners: a cream box oriel on the first floor turning the corner, on a cream shelf;
 *  - three-storey corner houses (Kievitstraat / Fazantenweg, Wielewaalstraat): canted ground bays under cream shelves and
 *    canted oriels through the two upper storeys, a deeper eaves at 9.8 m and a gabled dormer (3DBAG draws its gable wall).
 * Fronts no crop was read for (the Wielewaalstraat and its return, behind scaffolding or too close in the 2025 and 2022 crops)
 * take the same elements at the 3DBAG piece spacing; the court walls a plain three-storey grid.
 * Lane gap-vogelbuurt-20261207 (w01-33 rectified crop, the 2024 alts of w06-123 and w08-102):
 *  - the darker soldier course of upright bricks over the ground floor, SOLDIER, 5 cm proud on every street wall piece;
 *  - the ground bays canted (three lights, the side lights turned) under their cream shelves, as the w08-102 and w06-33 crops
 *    show, instead of a flat window in the wall. w06 and w08 were checked against the 2024 alts: door pair, then canted
 *    ground bays under cream shelves with canted oriels over them, as laid out (positions not re-measured: scaffolding in
 *    2025, the 2022 and 2017 views too close).
 * Not modelled: the small panes of the upper sashes (a meeting rail only), downpipes, the iron street lamps, house numbers.
 */
const C = {brick: 'brick', board: 'stone', cream: 'ochre', sash: 'frame', door: 'green', mint: 'blue', tile: 'red',
  flat: 'slate', glass: 'glass', soldier: 'greyBrick'} as const satisfies Record<string, Col>;

type Src = Shell & {bagId: string; extraBagIds: string[]};

const GROUND: [number, number] = [1.05, 2.95], FIRST: [number, number] = [4.15, 6.05], SHORT: [number, number] = [5.15, 6.05];
const DOOR: [number, number] = [0.15, 2.95];
/** The soldier course over the ground floor (w01-33 at 50 px/m: upright bricks from the ground heads, 0.3 m). */
const SOLDIER: [number, number] = [3.0, 3.3];
/** three-storey corner houses (w09-33): ground, first, second */
const K_ROWS: [number, number][] = [[0.9, 3.0], [4.25, 6.3], [7.25, 9.2]];
const SASH = (h: number, o: Partial<OpenOpts> = {}): OpenOpts => ({depth: 0.2, edge: 0.08, bar: 0.05, frame: C.cream, barCol: C.sash, bars: [h * 0.58], ...o});
const w2 = (s: number, y: [number, number], w = 1.6): Win => ({s, w, y, o: SASH(y[1] - y[0], {cols: 2})});
const w1 = (s: number, y: [number, number]): Win => ({s, w: 0.82, y, o: SASH(y[1] - y[0])});
const door = (s: number): Win => ({s, w: 0.8, y: DOOR, o: {depth: 0.22, edge: 0.08, bar: 0.06, frame: C.cream, bars: [DOOR[1] - DOOR[0] - 0.5], back: C.door}});

/**
 * An explicit front: `a`, `b` the crop's ends (hand-block-walls.ts --union), elements `kind:s` with s in metres from a.
 * W2 / W1: two- / single-light windows on both storeys; P2: a door pair under a short two-light window; P1: a door pair under
 * a single light; D1: a single door under a single light; g2 / g1: ground only; u2 / u1 / s2: first floor only; K: a canted
 * ground bay under a cream shelf and a canted oriel through two upper storeys (three-storey corner houses); T1: a single light
 * on each of three storeys; Ca / Cb: the corner box oriel from s to 0.5 m past the front's start / end (turning the corner),
 * Cn: from s to the start, meeting the other front's Cb; d2: a cream dormer of two lights
 * between mint cheeks; G3: the gabled three-light dormer; c: a cream shelf over the door pair at s.
 */
type Layout = {tag: string; a: P2; b: P2; els: string};
const LAYOUTS: Layout[] = [
  /** w01-33 (recording_2025-09-04_07-46-10_01124, the 2024 alt): the Fazantenweg, Wielewaalstraat end to the Kievitstraat corner house. */
  {tag: 'w01', a: [42.5, -9.82], b: [-4.82, -40.16], els: 'W2:2.6 W2:6.1 P1:8.8 P1:10.75 W2:13.3 W2:16.8 W2:20.3 P1:22.9 W2:25.6 W2:29.0 W2:32.5 P1:34.9 P1:36.9 W2:39.5 W2:42.8 ' +
    'd2:6.4 d2:13.6 d2:20.6 d2:25.5 d2:31.9 d2:39.1 K:49.3 K:53.6 G3:52.8'},
  /** w02-303 (_01618, the 2024 alt): the Kievitstraat, Fazantenweg corner house to the Koekoeksplein; 19-29 m behind the tree. */
  {tag: 'w02', a: [-4.82, -40.16], b: [-31.37, 1.28], els: 'T1:2.0 T1:5.9 W1:9.4 D1:11.0 W2:13.5 W2:17.0 P2:19.75 W1:21.8 D1:23.5 P2:27.3 W2:30.1 W2:33.5 ' +
    'P2:36.3 W1:38.4 W1:40.0 W1:41.7 P2:43.9 W2:47.1 d2:13.8 d2:23.5 d2:33.2 G3:39.1'},
  /** w05-281 (_01626): the Kievitstraat south of the step, north to the Koekoeksplein corner; 14-19 m behind the trees. */
  {tag: 'w05', a: [-28.73, 3.08], b: [-33.79, 28.52], els: 'W2:1.6 W1:4.3 P1:6.45 P1:8.5 W2:10.6 W2:13.45 W2:16.8 W2:20.25 W2:24.6 G3:4.3 d2:11.5 d2:20.1'},
  /** w04-191 (_01848): the Koekoeksplein south row, Kievitstraat corner to the corner on the square. */
  {tag: 'w04', a: [-33.79, 28.52], b: [-0.88, 35.08], els: 'g1:0.9 Ca:2.0 W2:4.66 D1:7.1 W2:9.5 P2:12.5 W1:14.85 D1:16.55 W1:18.2 P2:20.4 W2:23.5 D1:25.75 W2:28.15 g1:31.9 Cb:30.6 ' +
    'd2:5.15 d2:9.9 G3:16.6 d2:23.35 d2:27.9'},
  /** w07-101 (_01853): the east side of the square, the corner oriel to the north row. */
  {tag: 'w07', a: [-0.88, 35.08], b: [2.28, 18.96], els: 'g1:1.65 Cn:2.9 g1:5.15 D1:5.85 W2:9.05 W2:12.2 P2:14.65 d2:5.65 d2:11.8'},
  /** w03-192 (_01852): the Koekoeksplein north row, west to east; 18-31 m behind the tree (dormers from the module). */
  {tag: 'w03', a: [5.36, 16.98], b: [38.61, 23.76], els: 'P2:0.76 c:0.76 W2:3.4 W2:7.3 P2:10.1 W1:12.4 D1:14.1 W1:15.7 P2:18.0 W2:20.9 W2:24.3 W2:27.8 P2:32.4 c:32.4 ' +
    'd2:7.1 G3:13.9 d2:22.6 d2:27.8'},
  /** w08-102: the Wielewaalstraat return of the north row (TMX7316010203-002572, 2022, too close to read: inferred from the
   * thumbnail, canted bays under cream shelves either side of a door pair). */
  {tag: 'w08', a: [38.61, 23.76], b: [41.63, 8.98], els: 'K2:3.0 P2:6.8 K2:10.6 W1:13.6 d2:3.0 d2:10.6'},
  /** w06-123: the Wielewaalstraat (_01111 under scaffolding; the 2024 alt too close): two-storey to 7.8 m, then the corner house. */
  {tag: 'w06', a: [41.63, 8.98], b: [50.5, -4.87], els: 'W2:1.8 P2:4.6 W1:6.8 K:9.9 T1:12.3 K:14.6 d2:3.0'},
  /** w09-33 (_01118): the Fazantenweg front of the Wielewaalstraat corner house: two stacks of canted bays. */
  {tag: 'w09', a: [50.5, -4.87], b: [42.64, -9.93], els: 'K:2.4 K:7.0 G3:4.6'},
  /** w10-147, w11-214: short returns at the steps of the square and the Kievitstraat (no crop: one window each). */
  {tag: 'w10', a: [2.28, 18.96], b: [5.36, 16.98], els: 'W1:1.83'},
  {tag: 'w11', a: [-31.37, 1.28], b: [-28.73, 3.08], els: 'W1:1.6'},
];

type El = {k: string; s: number};
type Made = {F: Front; L: Layout; len: number; u: P2; dormers: {s: number; gable: boolean}[]; bays: {s: number; tall: boolean}[]; corner: {s0: number; s1: number}[]; shelves: [number, number][]};

function makeFront(L: Layout): Made {
  const len = Math.hypot(L.b[0] - L.a[0], L.b[1] - L.a[1]), u: P2 = [(L.b[0] - L.a[0]) / len, (L.b[1] - L.a[1]) / len];
  const n: P2 = [-u[1], u[0]];
  const els: El[] = L.els.split(/\s+/).filter(Boolean).map(e => { const [k, v] = e.split(':'); return {k, s: Number(v)}; });
  const wins: Win[] = [], m: Omit<Made, 'F' | 'L' | 'len' | 'u'> = {dormers: [], bays: [], corner: [], shelves: []};
  for (const {k, s} of els) {
    if (k === 'W2' || k === 'g2') { wins.push(w2(s, GROUND)); if (k === 'W2') wins.push(w2(s, FIRST)); }
    else if (k === 'W1' || k === 'g1') { wins.push(w1(s, GROUND)); if (k === 'W1') wins.push(w1(s, FIRST)); }
    else if (k === 'u2') wins.push(w2(s, FIRST));
    else if (k === 'u1') wins.push(w1(s, FIRST));
    else if (k === 's2') wins.push(w2(s, SHORT, 1.3));
    else if (k === 'P2' || k === 'P1') { wins.push(door(s - 0.43), door(s + 0.43)); wins.push(k === 'P2' ? w2(s, SHORT, 1.3) : w1(s, SHORT)); }
    else if (k === 'D1') { wins.push(door(s), w1(s, FIRST)); }
    else if (k === 'T1') for (const y of K_ROWS) wins.push(w1(s, y));
    else if (k === 'K' || k === 'K2') m.bays.push({s, tall: k === 'K'});
    else if (k === 'Ca' || k === 'Cn') { m.corner.push({s0: k === 'Ca' ? -0.5 : 0, s1: s}); }
    else if (k === 'Cb') { m.corner.push({s0: s, s1: len + 0.5}); }
    else if (k === 'c') m.shelves.push([s - 1.05, s + 1.05]);
    else if (k === 'd2' || k === 'G3') m.dormers.push({s, gable: k === 'G3'});
  }
  // a stack of canted bays: the ground bay's glazing is drawn on the bay (bayStack); the wall behind it is left whole
  const F: Front = {tag: L.tag, a: L.a, b: L.b, n, ownEdge: true, segs: [{s: [0, len], bands: [[99, C.brick]], wins}]};
  return {F, L, len, u, ...m};
}

/** The eaves line of a front: the lowest top corner of each 3DBAG wall piece on it (a gable piece's eaves corners). */
function piecesOf(src: Shell, M: Made): {s0: number; s1: number; y: number; o: number}[] {
  const pcs: {s0: number; s1: number; y: number; o: number}[] = [];
  for (const sf of src.surfaces) {
    if (sf.type !== 'WallSurface') continue;
    const r = sf.rings[0], foot = r.filter(p => p[1] < 0.4);
    if (foot.length < 2) continue;
    const off = foot.map(p => (p[0] - M.L.a[0]) * M.F.n[0] + (p[2] - M.L.a[1]) * M.F.n[1]);
    if (off.some(o => Math.abs(o) > 1.2)) continue;
    const ss = foot.map(p => (p[0] - M.L.a[0]) * M.u[0] + (p[2] - M.L.a[1]) * M.u[1]);
    const s0 = Math.min(...ss), s1 = Math.max(...ss);
    if (s1 - s0 < 0.3 || s1 < 0 || s0 > M.len) continue;
    const tops = r.filter(p => p[1] > 2).map(p => p[1]);
    if (tops.length) pcs.push({s0, s1, y: Math.min(...tops), o: off.reduce((a, v) => a + v, 0) / off.length});
  }
  return pcs;
}
/**
 * The 3DBAG pieces of a front meet at the BAG party lines, which stand up to 0.4 m off the real ones: an opening read off the
 * crop that straddles a seam would be cut in two there and dropped by the kit (both parts under 0.45 m). Such an opening moves
 * clear of the seam, to the nearer side, by at most 0.6 m.
 */
function clearSeams(M: Made, pcs: {s0: number; s1: number}[]) {
  const seams = pcs.flatMap(p => [p.s0, p.s1]).filter(x => x > 0.3 && x < M.len - 0.3 && pcs.some(q => Math.abs(q.s0 - x) < 0.1) && pcs.some(q => Math.abs(q.s1 - x) < 0.1));
  for (const w of M.F.segs[0].wins) {
    const x = seams.find(x => w.s - w.w / 2 < x - 0.08 && w.s + w.w / 2 > x + 0.08);
    if (x === undefined) continue;
    const left = x - 0.1 - (w.s + w.w / 2), right = x + 0.1 - (w.s - w.w / 2), shift = -left < right ? left : right;
    if (Math.abs(shift) <= 0.6) w.s += shift;
  }
}
function eavesOf(src: Shell, M: Made): (s: number) => number {
  const pcs = piecesOf(src, M);
  return s => {
    const hit = pcs.filter(p => s >= p.s0 - 0.05 && s <= p.s1 + 0.05);
    if (hit.length) return Math.max(...hit.map(p => p.y));
    const near = pcs.slice().sort((p, q) => Math.min(Math.abs(s - p.s0), Math.abs(s - p.s1)) - Math.min(Math.abs(s - q.s0), Math.abs(s - q.s1)));
    return near[0]?.y ?? 6.7;
  };
}

/** The darker soldier course over the ground floor: a band 5 cm proud (2 cm z-fought the wall) on each street wall piece of the front, at its own
 * plane (the pieces stand up to 1.2 m off the crop line), over its length on the front. */
function soldier(b: BuildingTools, FF: FR, M: Made, pcs: {s0: number; s1: number; y: number; o: number}[]) {
  // (FF stands at the front's mean wall plane, `at` off the crop line)
  const at = (FF.f.origin[0] - M.L.a[0]) * FF.f.n[0] + (FF.f.origin[1] - M.L.a[1]) * FF.f.n[1];
  for (const p of pcs) {
    const t0 = Math.max(p.s0, 0) + 0.01, t1 = Math.min(p.s1, M.len) - 0.01;
    if (t1 - t0 < 0.3 || p.y < SOLDIER[1] + 1) continue;
    const o = p.o - at, f: Frame = {origin: [FF.f.origin[0] + FF.f.n[0] * o, FF.f.origin[1] + FF.f.n[1] * o], tangent: FF.f.tangent, n: FF.f.n};
    slab(b, f, (t0 + t1) / 2, SOLDIER[0], t1 - t0, SOLDIER[1] - SOLDIER[0], 0.05, C.soldier);
  }
}

/** The deep cream boarded eaves: a box 0.3 m deep in section, 0.8 m out (1.0 m on the three-storey houses), in runs of one height. */
function eaves(b: BuildingTools, FF: FR, M: Made, top: (s: number) => number) {
  const runs: {s0: number; s1: number; y: number}[] = [];
  for (let s = -0.3; s < M.len + 0.3; s += 0.25) {
    const y = top(Math.max(0, Math.min(M.len, s))), r = runs[runs.length - 1];
    if (r && Math.abs(r.y - y) < 0.25) r.s1 = s + 0.25; else runs.push({s0: s, s1: s + 0.25, y});
  }
  for (const r of runs) {
    const d = r.y > 8.5 ? 1.0 : 0.8, s1 = Math.min(r.s1, M.len + 0.6);
    for (let a = r.s0; a < s1 - 0.01; a += 12) {
      const c1 = Math.min(s1, a + 12), w = c1 - a;
      slab(b, FF.f, (a + c1) / 2, r.y - 0.2, w, 0.3, d + 0.15, C.cream, -0.15);
    }
  }
}

/** A dormer on the street slope: cream front of two lights between mint cheeks under a cream cap, or the gabled three-light
 * dormer with a mint-boarded pediment, cream bargeboards and its own pantile saddle. */
function dormer(b: BuildingTools, src: Shell, FF: FR, s: number, gable: boolean, eavesY: number) {
  const roofAt = (t: number, o: number) => roofHeightAt(src.surfaces as never, FF.f.origin[0] + FF.f.tangent[0] * t + FF.f.n[0] * o, FF.f.origin[1] + FF.f.tangent[1] * t + FF.f.n[1] * o);
  const w = gable ? 3.0 : 1.95, out = -0.45, depth = 2.4, t0 = s - w / 2, t1 = s + w / 2;
  const yF = roofAt(s, out), yB = roofAt(s, out - depth);
  if (yF === null || yB === null || yF < eavesY - 0.3 || yF > eavesY + 1.8 || yB < yF + 1.0) return;
  const y0 = yF - 0.1, y1 = Math.max(yF + 1.45, eavesY + 1.95);
  const lights: Win[] = [{s, w: w - 0.4, y: [y0 + 0.22, y1 - 0.14], o: {depth: 0.1, edge: 0.07, frame: C.cream, barCol: C.sash, cols: gable ? 3 : 2, bars: [(y1 - y0 - 0.36) * 0.55]}}];
  if (!gable) { stripDormer(b, {f: FF.f, len: FF.len}, {t0, t1, y0, y1, out, depth, wall: C.board, cap: C.board, cheek: C.mint, lights}); return; }
  stripDormer(b, {f: FF.f, len: FF.len}, {t0, t1, y0, y1, out, depth, wall: C.board, cap: C.mint, cheek: C.mint, lights});
  // the pediment: a mint-boarded triangle over the front, cream bargeboards, a pantile saddle back into the roof
  const h = 1.35, half = w / 2 + 0.15, oF = out + 0.02, oB = out - depth;
  poly(b, FF.f, s, y1 + 0.12, [[-half + 0.1, 0], [half - 0.1, 0], [0, h - 0.08]], depth, C.mint, oB);
  for (const sg of [-1, 1] as const) {
    const pts: [number, number][] = [[sg * (half + 0.05), -0.05], [0, h + 0.05], [0, h + 0.22], [sg * (half + 0.05), 0.12]];
    poly(b, FF.f, s, y1 + 0.12, sg < 0 ? pts.slice().reverse() : pts, 0.08, C.cream, oF);
    // the saddle: one slope from the bargeboard back to the roof
    const ya = y1 + 0.12, ex = s + sg * (half + 0.1);
    addPolys(b, FF.f, [{pts: sg < 0
      ? [[ex, ya + 0.04, oF + 0.05], [ex, ya + 0.04, oB], [s, ya + h + 0.1, oB], [s, ya + h + 0.1, oF + 0.05]]
      : [[s, ya + h + 0.1, oF + 0.05], [s, ya + h + 0.1, oB], [ex, ya + 0.04, oB], [ex, ya + 0.04, oF + 0.05]]}], C.tile);
  }
}

/** A stack over a wide ground window (three lights between narrow side lights, set in by the front): a cream shelf, then on the
 * three-storey houses a canted brick oriel through both upper storeys with cream-framed lights; on the two-storey return (K2) a
 * first-floor oriel under the eaves. */
function bayStack(b: BuildingTools, FF: FR, s: number, tall: boolean) {
  const f: Frame = {origin: [FF.f.origin[0] + FF.f.tangent[0] * s, FF.f.origin[1] + FF.f.tangent[1] * s], tangent: FF.f.tangent, n: FF.f.n};
  const colours = {wall: C.brick as string, trim: C.cream as string, glass: C.glass as string, frame: C.cream as string};
  // the canted ground bay (w08-102, w06-33): a brick plinth, three cream-framed lights to the shelf, the side lights turned
  const gy: [number, number] = tall ? [K_ROWS[0][0], 3.0] : [GROUND[0], 3.0];
  cantedBayOn(b, f, {plan: {t: 0, base: 2.5, front: 1.7, out: 0.4}, body: [0, 3.1],
    windows: [{y0: gy[0], y1: gy[1], cols: 3, rows: 2, rowWeights: [0.72, 0.28], margin: 0.1, sideCols: 1, out: 0.02}], colours});
  // the cream shelf over it carries the oriel
  slab(b, FF.f, s, 3.1, 2.9, 0.35, 0.6, C.cream, -0.05);
  const body: [number, number] = tall ? [3.5, 9.45] : [3.5, 6.3];
  cantedBayOn(b, f, {plan: {t: 0, base: 2.5, front: 1.7, out: 0.45}, body,
    windows: (tall ? K_ROWS.slice(1) : [[4.25, 6.1] as [number, number]]).map(([y0, y1]) => ({y0, y1, cols: 2, rows: 1, margin: 0.12, sideCols: 1, out: 0.02})),
    bands: tall ? [{y: 6.45, h: 0.12, d: 0.04, colour: C.cream}, {y: 9.45, h: 0.12, d: 0.06, colour: C.cream}] : [{y: 6.3, h: 0.12, d: 0.06, colour: C.cream}],
    colours});
}

/** The corner box oriel on the first floor (Koekoeksplein corners): cream boarded, on a cream shelf; its lights only over the
 * front's own length (the part turning the corner stays boarded: lights there stand past the wall, audit:glb opening-outside). */
function cornerOriel(b: BuildingTools, FF: FR, len: number, s0: number, s1: number) {
  const w = s1 - s0, f: Frame = {origin: [FF.f.origin[0] + FF.f.tangent[0] * (s0 + w / 2), FF.f.origin[1] + FF.f.tangent[1] * (s0 + w / 2)], tangent: FF.f.tangent, n: FF.f.n};
  cantedBayOn(b, f, {plan: {t: 0, base: w, front: w, out: 0.5}, body: [3.5, 6.45],
    bands: [{y: 3.15, h: 0.35, d: 0.12, colour: C.cream}, {y: 6.45, h: 0.12, d: 0.06, colour: C.cream}],
    colours: {wall: C.board, trim: C.board, glass: C.glass, frame: C.cream}});
  const g0 = Math.max(s0, 0) + 0.15, g1 = Math.min(s1, len) - 0.15, gw = g1 - g0;
  if (gw < 0.8) return;
  const fr: Frame = {origin: [FF.f.origin[0] + FF.f.n[0] * 0.5, FF.f.origin[1] + FF.f.n[1] * 0.5], tangent: FF.f.tangent, n: FF.f.n};
  timberWindow(b, fr, (g0 + g1) / 2, 4.15, gw, 2.1, {cols: Math.max(2, Math.round(gw / 1.0)), rows: 1, frame: C.cream, glass: C.glass, sill: null, out: 0.02});
}

/**
 * The three-storey corner houses (Wielewaalstraat 9 and Kievitstraat 48; their BAG panden run on into the two-storey rows):
 * the plan of each, in the frame of its long front — from `s0` along the line a-b to its end (+1 m), and up to `depth` behind it.
 * Read off the 3DBAG wall tops (9.8-9.9 m against the rows' 6.7 m): w06 from 7.8 m with the whole w09, w01 from 45.4 m with w02 to 8.5 m.
 */
const CORNERS: {a: P2; b: P2; s0: number; depth: number}[] = [
  {a: [41.63, 8.98], b: [50.5, -4.87], s0: 7.4, depth: 9.6},
  {a: [42.5, -9.82], b: [-4.82, -40.16], s0: 45.2, depth: 8.8},
];
function inCorner(x: number, z: number): boolean {
  return CORNERS.some(({a, b, s0, depth}) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-u[1], u[0]];
    const s = (x - a[0]) * u[0] + (z - a[1]) * u[1], d = -((x - a[0]) * n[0] + (z - a[1]) * n[1]);
    return s >= s0 && s <= L + 1 && d >= -1.5 && d <= depth;
  });
}
function segDist(x: number, z: number, a: P2, c: P2): number {
  const dx = c[0] - a[0], dz = c[1] - a[1], L2 = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2));
  return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz);
}
/**
 * The two-storey rows' roof as 3DBAG measures it away from the dormers (leliman-koekoeksplein probe across w01, w02, w03, w04):
 * a 45 deg street slope from the 6.7-6.9 m eaves to a 10.2 m ridge 3.5 m in, then a deck falling to 9.4 m over the court.
 * 3DBAG draws every dormer and gabled dormer as a lump of 0.3-2 m walls and shards on that slope (brick boxes from the street);
 * every corner above this profile is brought down onto it, and a wall left with no height goes. The dormers are drawn by hand.
 * The corner houses' roofs (oriel tops, dormer and chimney shards over the 9.8 m eaves) become one hipped roof (mansardShell,
 * 45 deg to a 13.4 m deck; 3DBAG's ridge is 14.1 m). The new roof's pieces take the first corner pand's index.
 */
function clampLumps<S extends {type: string; rings: number[][][]}>(surfs: S[], pands: number[]): {surfaces: S[]; pands: number[]} {
  const lines = LAYOUTS.map(L => [L.a, L.b] as [P2, P2]);
  const profile = (x: number, z: number) => {
    const d = Math.min(...lines.map(([a, c]) => segDist(x, z, a, c)));
    return d <= 3.5 ? 6.95 + d : Math.max(9.5, 10.45 - (d - 3.5));
  };
  const out: S[] = [], po: number[] = [];
  // the corner houses: 3DBAG's oriel tops, dormer and chimney shards over the 9.8 m eaves give way to one hipped roof
  const centre = (sf: S) => { const r = sf.rings[0]; return [r.reduce((t, p) => t + p[0], 0) / r.length, r.reduce((t, p) => t + p[2], 0) / r.length]; };
  const corner = surfs.map(sf => { const [x, z] = centre(sf); return inCorner(x, z); });
  const ci = surfs.map((_, i) => i).filter(i => corner[i]);
  const hip = mansardShell(ci.map(i => surfs[i]) as never, ci.map(i => pands[i]), {eaves: 9.8, top: 13.4, depth: 3.6, keepBelow: 1.2});
  hip.surfaces.forEach((sf, k) => { out.push(sf as unknown as S); po.push(hip.pands[k] < 0 ? pands[ci[0]] : hip.pands[k]); });
  surfs.forEach((sf, i) => {
    if (corner[i]) return;
    const rings = sf.rings.map(r => r.map(p => [p[0], Math.min(p[1], Math.max(profile(p[0], p[2]), p[1] < 0.5 ? p[1] : 0)), p[2]]));
    if (sf.type === 'WallSurface') { const ys = rings[0].map(p => p[1]); if (Math.max(...ys) - Math.min(...ys) < 0.05) return; }
    out.push({...sf, rings}); po.push(pands[i]);
  });
  return {surfaces: out, pands: po};
}

/**
 * The gabled dormer of the three-storey corner houses, which 3DBAG draws as a gable in the front wall over the 9.8 m eaves
 * (w09-33, w01-33): three cream-framed lights low in the gable, the boarded top in mint, cream bargeboards. On the gable's plane.
 */
function gableDress(b: BuildingTools, FF: FR, src: Shell, M: Made) {
  for (const sf of src.surfaces) {
    if (sf.type !== 'WallSurface') continue;
    const r = sf.rings[0], foot = r.filter(p => p[1] < 0.4);
    if (foot.length < 2) continue;
    const off = foot.map(p => (p[0] - M.L.a[0]) * M.F.n[0] + (p[2] - M.L.a[1]) * M.F.n[1]);
    if (off.some(o => Math.abs(o) > 1.2)) continue;
    const ss = r.map(p => (p[0] - M.L.a[0]) * M.u[0] + (p[2] - M.L.a[1]) * M.u[1]), top = Math.max(...r.map(p => p[1]));
    const s0 = Math.min(...ss), s1 = Math.max(...ss), apex = ss[r.findIndex(p => p[1] === top)];
    const base = Math.min(...r.filter(p => p[1] > 2).map(p => p[1]));
    if (base < 8.5 || top - base < 2 || s1 - s0 < 2) continue;
    const o = off.reduce((a, v) => a + v, 0) / off.length + 0.02, f: Frame = {origin: [M.L.a[0] + M.F.n[0] * o, M.L.a[1] + M.F.n[1] * o], tangent: M.u, n: M.F.n};
    const h = top - base, hl = apex - s0, hr = s1 - apex;
    // the lights: a cream frame with three lights over dark glass, 0.25 m over the eaves to 1.35 m
    const y0 = base + 0.25, y1 = base + 1.35, w = Math.min(hl, hr) * 2 * (1 - (y1 - base) / h) - 0.2;
    if (w > 0.8) {
      slab(b, f, apex, y0, w, y1 - y0, 0.03, C.glass, 0);
      for (const k of [0, 1, 2, 3]) slab(b, f, apex - w / 2 + 0.04 + k * (w - 0.08) / 3, y0, 0.08, y1 - y0, 0.07, C.cream, 0);
      for (const y of [y0, y1 - 0.08]) slab(b, f, apex, y, w, 0.08, 0.07, C.cream, 0);
    }
    // the boarded top: mint from over the lights to the apex
    const yb = y1 + 0.1, k = (top - yb) / h;
    if (k > 0.1) poly(b, f, apex, yb, [[-hl * k, 0], [hr * k, 0], [0, top - yb]], 0.03, C.mint, 0);
    for (const sg of [-1, 1] as const) {
      const half = sg < 0 ? hl : hr, pts: [number, number][] = [[sg * (half + 0.15), -0.15 * h / half], [0, h + 0.04], [0, h + 0.26], [sg * (half + 0.15), 0.07 - 0.15 * h / half]];
      poly(b, f, apex, base, sg < 0 ? pts : pts.slice().reverse(), 0.1, C.cream, 0.02);
    }
  }
}

function build(b: BuildingTools, raw0: Src) {
  const cl = clampLumps(raw0.surfaces as {type: string; rings: number[][][]}[], raw0.surfacePand);
  const dd = dropDoubledWalls(cl.surfaces, cl.pands);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never])), pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const src: Shell = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};
  const made = LAYOUTS.map(makeFront);
  const court = () => ({bands: [[99, C.brick]] as [number, Col][], rows: [GROUND, FIRST, [7.05, 8.7] as [number, number]].map(y => ({y, pitch: 2.7, w: 1.3, o: SASH(y[1] - y[0], {cols: 2})}))});
  for (const M of made) clearSeams(M, piecesOf(src, M));
  const tops = new Map<Made, (s: number) => number>(made.map(M => [M, eavesOf(src, M)]));
  const pieces = new Map(made.map(M => [M, piecesOf(src, M)]));
  for (const M of made) {
    const top = tops.get(M)!;
    const prev = M.F.extra;
    M.F.extra = (bb, FF) => {
      prev?.(bb, FF);
      // the darker soldier course over each ground-floor opening
      for (const [p0, p1] of M.shelves) { const t0 = Math.max(p0, 0.05), t1 = Math.min(p1, M.len - 0.05); slab(bb, FF.f, (t0 + t1) / 2, 3.1, t1 - t0, 0.3, 0.45, C.cream); }
      soldier(bb, FF, M, pieces.get(M)!);
      eaves(bb, FF, M, top);
      for (const d of M.dormers) dormer(bb, src, FF, d.s, d.gable, top(d.s));
      for (const k of M.bays) bayStack(bb, FF, k.s, k.tall);
      for (const c of M.corner) cornerOriel(bb, FF, M.len, c.s0, c.s1);
      gableDress(bb, FF, src, M);
    };
  }
  buildHandBlock(b, {
    src, fronts: made.map(m => m.F), wall: C.brick, roof: C.tile, ledge: C.brick, setbackAbove: 99, setbackColour: C.brick,
    gridDefaults: {depth: 0.2, edge: 0.08, frame: C.cream},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flat),
    // walls standing on the roofs: the rows' are clamped away but for step slivers (brick); over the corner houses' 9.8 m eaves
    // they are the gabled dormers' cheeks and boarding (mint)
    shellWallFor: s => { const y = Math.min(...s.rings[0].map(p => p[1])); return y > 10.5 ? C.mint : y > 6.0 ? C.brick : undefined; },
    zoned: w => (w.yt - w.yb > 8 && w.len > 2.4 && w.yb < 1 ? court() : null),
    runGrid: {endClear: 0.5},
    plain: w => w.yt - w.yb < 2.6 || w.len < 1.8,
  });
  // the dormer fronts are faces drawn in the fronts' extras, after the kit flushed its own
  flushFaces(b);
}

export const LELIMAN_KOEKOEK_IDS = ['leliman-koekoeksplein'] as const;
export const buildLelimanKoekoek = (_id: string) => (_w: number, _d: number, b: BuildingTools) => build(b, source as unknown as Src);
