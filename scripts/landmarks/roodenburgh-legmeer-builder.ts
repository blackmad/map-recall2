import type {BuildingTools} from './cultural-builders';
import {ledgeStrip, slab} from './nearbar-kit';
import {addPolys, flushFaces, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {boxBand, buildHandBlock, chevronOutline, pointedArc, roofSlope, stripDormer, type Front, type P2, type Win} from './hand-block-kit';
import type {Shell} from './harmoniehof-builder';
import {roofAt} from './harmoniehof-flats-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import {dropDoubledWalls} from './leliman-tugela-builder';
import westSource from './roodenburgh-legmeerstraat-west-footprints.json';
import oostSource from './roodenburgh-legmeerstraat-oost-footprints.json';

/**
 * J.R. Roodenburgh's 1931-32 housing either side of the Legmeerstraat (Hoofddorppleinbuurt; ordekaart object 10024, orde 1;
 * gemeentelijk monument 222006; 50 BAG panden, one per house number). Two C-shaped halves, each one model on the whole
 * complex's frame (block-complex-prepare --complex --surface-pand --party=shell --foot-to-ground):
 *  - roodenburgh-legmeerstraat-west: Legmeerstraat 2-40 with the heads Theophile de Bockstraat 13-15 and Weissenbruchstraat
 *    8-14 (25 panden);
 *  - roodenburgh-legmeerstraat-oost: Legmeerstraat 1-37 with the heads Theophile de Bockstraat 5-9 and Legmeerplein 1-5
 *    (25 panden).
 * Read off the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of scripts/landmarks/roodenburgh-legmeerstraat-*-brief.md,
 * extra crops of the stretches the briefs left out (2025_10_01_07_20_50_00194, _00213, _00238, _00150, _00222, _00183) and the
 * register text (222006), heights on the direct crops (40-50 px/m):
 *  - the Legmeerstraat between the corner pieces: three storeys of red-brown brick under a pantile mansard, cut into identical
 *    12.5 m bays by a portiek on every second party line: a pointed brick arch on canted jambs, stone blocks at the feet,
 *    wooden doors inside; over it a brick pilaster strip the full height of the front to a moulded white cap; per bay and
 *    upper storey six windows, the inner four French doors behind black steel rails on white slabs, the outer two behind
 *    brick-parapet balconies flanking the strip; four ground windows between grey stone bands; a white cornice at 10.95 m,
 *    the mansard's steep foot over it with a long low white dormer per bay;
 *  - the corner pieces (east flush, west standing 4 m proud of the set-back west front): a risalit with a wide window, a
 *    canopied loggia and a pantile saddle roof square to the street; a three-storey wing under a broad white eaves; a
 *    four-storey corner tower; one balcony slab over the ground storey along them (steel rail on the north, brick parapet on
 *    the south); grey stone bands across the ground storey;
 *  - the heads on the side streets: four storeys under a broad white eaves with small boxed dormers, the corner tower's gable
 *    with a wide window per storey and the six-sided attic light, shop windows on the Legmeerplein and Weissenbruchstraat.
 * The court sides (no panorama reaches the gardens) take the kit's inferred grid.
 */
const C = {brick: 'brick', sash: 'frame', white: 'concrete', stone: 'stone', door: 'green', rail: 'bronze', eaves: 'pink',
  flat: 'slate', tile: 'ochre', shop: 'blue', glass: 'glass', dark: 'dark'} as const satisfies Record<string, Col>;
type Src = Shell & {complexRings: number[][][]; complexBagIds: string[]; bagId: string; extraBagIds: string[]};
type Surf = {type: string; rings: number[][][]};
type Part = 'west' | 'oost';
type V3 = [number, number, number];

/** Storey rows over the pavement (m): ground windows, the first and second floors' doors and windows, the third floor. */
const Y = {g: [0.95, 2.9] as [number, number], d1: [3.45, 6.15] as [number, number], w1: [4.4, 6.15] as [number, number],
  d2: [6.9, 9.3] as [number, number], w2: [7.45, 9.3] as [number, number], w3: [10.45, 12.2] as [number, number]};
const FLOOR1 = 3.4, FLOOR2 = 6.85, CORNICE = 10.95, WIN_W = 1.3;
const WIN = (o: Partial<OpenOpts> = {}): OpenOpts => ({depth: 0.16, edge: 0.07, bar: 0.05, frame: C.sash, ...o});
/** double casement under a top light, the transom 0.55 m under the head */
const CASE = (h: number, cols = 2) => WIN({cols, bars: [h - 0.55]});

type Zone = {k: 'trav' | 'wing' | 'tower' | 'ris' | 'gable' | 'hwing'; s0: number; s1: number;
  /** trav: portiek centres; the others: window columns */ at?: number[];
  /** door columns; shop windows in the ground storey */ doors?: number[]; shops?: boolean;
  /** the balcony over the ground storey: steel rail or brick parapet */ balc?: 'rail' | 'brick'};
type Line = {tag: string; a: P2; b: P2; zones: Zone[]};

const seq = (s0: number, n: number, p: number) => Array.from({length: n}, (_, k) => +(s0 + k * p).toFixed(2));
/** n columns filling [s0, s1] at about `pitch`, `edge` from each end. */
const fill = (s0: number, s1: number, pitch: number, edge = 1.0) => { const n = Math.max(1, Math.round((s1 - s0 - 2 * edge) / pitch) + 1), p = n > 1 ? (s1 - s0 - 2 * edge) / (n - 1) : 0; return seq(s0 + edge, n, p); };

/** East: the Legmeerstraat front (faces W; a the Theophile de Bockstraat end, s = z + 71.04), zones from 3DBAG's wall pieces,
 * portieken on every second party line; the two heads (columns on the oost-tdb / oost-plein crops, 50 px/m). */
const OOST: Line[] = [
  {tag: 'o-leg', a: [8.09, -71.04], b: [9.77, 70.66], zones: [
    {k: 'tower', s0: 0, s1: 7.16, at: [1.4, 3.3, 5.2], balc: 'rail'},
    {k: 'wing', s0: 7.16, s1: 20.94, at: [8.9, 10.8, 12.75, 16.65, 18.55], doors: [14.7], balc: 'rail'},
    {k: 'ris', s0: 20.94, s1: 24.81, balc: 'rail'},
    {k: 'trav', s0: 24.81, s1: 116.76, at: [27.07, 39.57, 52.07, 64.59, 77.51, 90.22, 102.79, 114.58]},
    {k: 'ris', s0: 116.76, s1: 121.57, balc: 'brick'},
    {k: 'wing', s0: 121.57, s1: 134.88, at: [123.4, 125.3, 127.25, 131.15, 133.05], doors: [129.2], balc: 'brick'},
    {k: 'tower', s0: 134.88, s1: 141.71, at: [136.4, 138.3, 140.2], balc: 'brick'},
  ]},
  // Theophile de Bockstraat 5-9 (faces N; a the east end): eight columns, the tower's gable at the corner
  {tag: 'o-tdb', a: [33.6, -71.12], b: [8.09, -71.04], zones: [
    {k: 'hwing', s0: 0, s1: 19.9, at: seq(1.7, 8, 2.36), doors: [13.5], balc: 'rail'},
    {k: 'gable', s0: 19.9, s1: 25.51, balc: 'rail'},
  ]},
  // Legmeerplein 1-5 (faces S; a the Legmeerstraat corner): the tower's gable, then six columns over shops
  {tag: 'o-plein', a: [9.77, 70.66], b: [29.3, 71.28], zones: [
    {k: 'gable', s0: 0, s1: 5.0, balc: 'brick'},
    {k: 'hwing', s0: 5.0, s1: 19.54, at: seq(7.3, 6, 2.14), shops: true, balc: 'brick'},
  ]},
];
/** West: the set-back middle front (faces E; a the Weissenbruchstraat end, s = 45.94 - z), the corner pieces 4 m proud, the
 * heads (Weissenbruchstraat columns on the west-weis crop). */
const WEST: Line[] = [
  {tag: 'w-leg', a: [-9.57, 45.94], b: [-10.63, -46.37], zones: [
    {k: 'trav', s0: 0, s1: 92.32, at: [2.47, 14.96, 27.44, 39.93, 52.41, 64.89, 77.38, 89.86]},
  ]},
  {tag: 'w-south', a: [-5.23, 70.34], b: [-5.51, 45.89], zones: [
    {k: 'tower', s0: 0, s1: 7.28, at: [1.5, 3.5, 5.5], balc: 'brick'},
    {k: 'wing', s0: 7.28, s1: 20.36, at: [9.0, 10.95, 12.9, 16.8, 18.75], doors: [14.85], balc: 'brick'},
    {k: 'ris', s0: 20.36, s1: 24.45, balc: 'brick'},
  ]},
  {tag: 'w-north', a: [-6.62, -46.41], b: [-6.83, -70.99], zones: [
    {k: 'ris', s0: 0, s1: 4.54, balc: 'rail'},
    {k: 'wing', s0: 4.54, s1: 17.08, at: [6.1, 8.05, 10.0, 13.9, 15.85], doors: [11.95], balc: 'rail'},
    {k: 'tower', s0: 17.08, s1: 24.58, at: [18.9, 20.85, 22.8], balc: 'rail'},
  ]},
  // Theophile de Bockstraat 13-15 (faces N; a the Legmeerstraat corner)
  {tag: 'w-tdb', a: [-6.88, -71.0], b: [-27.44, -70.91], zones: [
    {k: 'gable', s0: 0, s1: 5.6, balc: 'rail'},
    {k: 'hwing', s0: 5.6, s1: 20.56, at: fill(5.6, 20.56, 2.1, 1.25), balc: 'rail'},
  ]},
  // Weissenbruchstraat 8-14 (faces S; a the west end): nine columns over shops, the tower's gable at the corner
  {tag: 'w-weis', a: [-30.29, 70.42], b: [-5.23, 70.34], zones: [
    {k: 'hwing', s0: 0, s1: 19.4, at: seq(1.4, 9, 2.07), shops: true, balc: 'brick'},
    {k: 'gable', s0: 19.4, s1: 25.06, balc: 'brick'},
  ]},
];
const LINES: Record<Part, Line[]> = {west: WEST, oost: OOST};

const normalOf = (a: P2, b: P2): P2 => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; };
const lenOf = (l: {a: P2; b: P2}) => Math.hypot(l.b[0] - l.a[0], l.b[1] - l.a[1]);
const unitOf = (l: {a: P2; b: P2}): P2 => { const L = lenOf(l); return [(l.b[0] - l.a[0]) / L, (l.b[1] - l.a[1]) / L]; };

type Piece = {s0: number; s1: number; top: number; off: number};
/** The shell wall pieces standing on a line (within `tol` of its plane, foot on the ground): extent along it, top, offset. */
function piecesOn(l: {a: P2; b: P2}, surfaces: Surf[], tol = 0.6): Piece[] {
  const n = normalOf(l.a, l.b), u = unitOf(l), L = lenOf(l), pcs: Piece[] = [];
  for (const sf of surfaces) {
    if (sf.type !== 'WallSurface') continue;
    const r = sf.rings[0], os = r.map(p => (p[0] - l.a[0]) * n[0] + (p[2] - l.a[1]) * n[1]);
    if (os.some(o => Math.abs(o) > tol)) continue;
    const ss = r.map(p => (p[0] - l.a[0]) * u[0] + (p[2] - l.a[1]) * u[1]), s0 = Math.max(-0.3, Math.min(...ss)), s1 = Math.min(L + 0.3, Math.max(...ss));
    if (s1 - s0 < 0.3 || Math.min(...r.map(p => p[1])) > 2) continue;
    // a stepped piece (gable) counts to its lower top, its eaves
    const ys = r.map(p => p[1]).sort((x, y) => y - x), top = r.length > 4 ? ys[2] : ys[0];
    pcs.push({s0, s1, top, off: os.reduce((x, y) => x + y, 0) / os.length});
  }
  return pcs;
}
const covering = (pcs: Piece[], s: number) => pcs.filter(p => s >= p.s0 - 0.05 && s <= p.s1 + 0.05);
const eavesAt = (pcs: Piece[], s: number) => Math.max(0, ...covering(pcs, s).map(p => p.top));
const offAt = (pcs: Piece[], s: number) => { const c = covering(pcs, s).sort((x, y) => y.top - x.top)[0]; return c ? c.off : 0; };
const onLine = (F: FR, l: {a: P2}): FR => ({len: F.len, f: {...F.f, origin: [l.a[0], l.a[1]]}});
const shifted = (F: FR, o: number): FR => ({len: F.len, f: {...F.f, origin: [F.f.origin[0] + F.f.n[0] * o, F.f.origin[1] + F.f.n[1] * o]}});
const ptAt = (F: FR, s: number, o = 0): P2 => [F.f.origin[0] + F.f.tangent[0] * s + F.f.n[0] * o, F.f.origin[1] + F.f.tangent[1] * s + F.f.n[1] * o];
/** a quad seen from both sides (small parts whose winding is not worth working out) */
const both = (b: BuildingTools, F: FR, q: V3[], c: Col) => addPolys(b, F.f, [{pts: q}, {pts: [...q].reverse()}], c);

/** The six columns of a travee bay: offsets from the bay's middle, the inner two pairs French doors, the outer pair behind the
 * brick-parapet balconies by the strips. */
const BAY = [0.95, 2.85, 4.7];
function travWins(z: Zone): Win[] {
  const out: Win[] = [], at = z.at!;
  for (let i = 0; i + 1 < at.length; i++) {
    const m = (at[i] + at[i + 1]) / 2;
    for (const e of [-1, 1]) for (const [j, d] of BAY.entries()) {
      const s = m + e * d, french = j < 2;
      out.push({s, w: WIN_W, y: french ? Y.d1 : Y.w1, o: CASE((french ? Y.d1 : Y.w1)[1] - (french ? Y.d1 : Y.w1)[0])});
      out.push({s, w: WIN_W, y: french ? Y.d2 : Y.w2, o: CASE((french ? Y.d2 : Y.w2)[1] - (french ? Y.d2 : Y.w2)[0])});
      if (french) out.push({s, w: 1.25, y: Y.g, o: CASE(Y.g[1] - Y.g[0])});
    }
  }
  // the portieken: a deep pointed-arch opening onto the wooden doors under a rowlock ring
  for (const p of at) out.push({s: p, w: PORTIEK.w, y: PORTIEK.y, o: {depth: 1.1, edge: 0, back: C.dark, reveal: C.brick},
    head: {spring: PORTIEK.spring, ring: {th: PORTIEK.ring, out: 0.06, c: C.brick}}});
  return out;
}
function zoneWins(z: Zone, top: number): Win[] {
  const out: Win[] = [], m = (z.s0 + z.s1) / 2, cols = z.at ?? [];
  switch (z.k) {
    case 'trav': return travWins(z);
    case 'tower': case 'wing': case 'hwing': {
      const four = z.k !== 'wing' && top > 13;
      for (const s of cols) {
        // the first floor opens onto the balcony over the ground storey: doors
        const r1 = z.balc ? Y.d1 : Y.w1;
        out.push({s, w: WIN_W, y: r1, o: CASE(r1[1] - r1[0])});
        out.push({s, w: WIN_W, y: Y.w2, o: CASE(Y.w2[1] - Y.w2[0])});
        if (four) out.push({s, w: WIN_W, y: Y.w3, o: CASE(Y.w3[1] - Y.w3[0])});
        if (z.shops || (z.doors ?? []).some(d => Math.abs(d - s) < 1.0)) continue;
        out.push({s, w: 1.25, y: Y.g, o: CASE(Y.g[1] - Y.g[0])});
      }
      for (const d of z.doors ?? []) out.push({s: d, w: 1.5, y: [0.25, 2.55], o: {depth: 0.3, edge: 0.07, frame: C.sash, cols: 2, bars: [2.0], back: C.door}});
      if (z.shops) for (let i = 0; i + 1 < cols.length; i += 2) {
        const c = (cols[i] + cols[i + 1]) / 2;
        out.push({s: c, w: 3.0, y: [0.3, 2.75], o: {depth: 0.2, edge: 0.09, frame: C.shop, cols: 3, bars: [2.15], back: C.glass}});
      }
      return out;
    }
    case 'ris': {
      out.push({s: m, w: 2.6, y: Y.g, o: CASE(Y.g[1] - Y.g[0], 3)});
      // the first-floor loggia under its canopy, the wide window over it, the gable's small recessed balcony
      out.push({s: m, w: Math.min(2.8, z.s1 - z.s0 - 0.8), y: [FLOOR1 + 0.05, 5.5], o: {depth: 0.9, edge: 0, back: C.glass, reveal: C.brick}});
      out.push({s: m, w: Math.min(3.0, z.s1 - z.s0 - 0.9), y: Y.w2, o: CASE(Y.w2[1] - Y.w2[0], 3)});
      if (top > 12.9) out.push({s: m, w: 1.9, y: [11.0, 12.5], o: {depth: 0.7, edge: 0.06, frame: C.sash, cols: 2, back: C.glass, reveal: C.brick}});
      return out;
    }
    case 'gable': {
      const w = Math.min(3.4, z.s1 - z.s0 - 1.2);
      out.push({s: m, w: 2.4, y: Y.g, o: CASE(Y.g[1] - Y.g[0], 3)});
      out.push({s: m, w: Math.min(2.8, z.s1 - z.s0 - 0.8), y: [FLOOR1 + 0.05, 5.5], o: {depth: 0.9, edge: 0, back: C.glass, reveal: C.brick}});
      out.push({s: m, w, y: [8.0, 9.7], o: CASE(1.7, 3)});
      out.push({s: m, w, y: [11.4, 13.1], o: CASE(1.7, 3)});
      return out;
    }
  }
}

/** A run of steel rail `out` in front of the wall: top and bottom rails, bars every 0.12 m. */
function rail(b: BuildingTools, F: FR, s0: number, s1: number, y: number, out: number, h = 1.0) {
  ledgeStrip(b, F.f, (s0 + s1) / 2, y + h - 0.05, s1 - s0, 0.05, 0.05, C.rail, out);
  ledgeStrip(b, F.f, (s0 + s1) / 2, y + 0.06, s1 - s0, 0.04, 0.04, C.rail, out);
  const n = Math.max(2, Math.round((s1 - s0) / 0.12));
  for (let k = 0; k <= n; k++) ledgeStrip(b, F.f, s0 + (s1 - s0) * k / n, y + 0.1, 0.025, h - 0.15, 0.025, C.rail, out + 0.01);
}
/** The French balcony: a white slab under the doors and a steel rail in front of them. */
function french(b: BuildingTools, F: FR, s: number, floor: number) {
  slab(b, F.f, s, floor - 0.22, 1.75, 0.22, 0.34, C.white, 0);
  rail(b, F, s - 0.82, s + 0.82, floor, 0.27);
}
/** A brick-parapet balcony `d` out on a white slab, a white coping on the parapet. */
function parapetBalcony(b: BuildingTools, F: FR, s0: number, s1: number, floor: number, d = 0.7) {
  slab(b, F.f, (s0 + s1) / 2, floor - 0.2, s1 - s0 + 0.1, 0.2, d + 0.05, C.white, 0);
  slab(b, F.f, (s0 + s1) / 2, floor, s1 - s0, 1.05, 0.2, C.brick, d - 0.2);
  for (const e of [s0 + 0.1, s1 - 0.1]) slab(b, F.f, e, floor, 0.2, 1.05, d - 0.2, C.brick, 0);
  slab(b, F.f, (s0 + s1) / 2, floor + 1.05, s1 - s0 + 0.04, 0.07, d + 0.03, C.white, -0.01);
}
/** Grey stone bands across a ground-storey stretch, broken at the openings. */
function stoneBands(b: BuildingTools, F: FR, s0: number, s1: number, holes: [number, number][], ys: number[], h = 0.17, off?: (s: number) => number) {
  const hs = holes.filter(([a, c]) => c > s0 && a < s1).sort((x, y) => x[0] - y[0]), runs: [number, number][] = [];
  let at = s0;
  for (const [a, c] of hs) { if (a - at > 0.15) runs.push([at, a]); at = Math.max(at, c); }
  if (s1 - at > 0.15) runs.push([at, s1]);
  // each run on the plane of the wall piece under its middle (3DBAG's pieces stand a few cm apart along a line)
  for (const [a, c] of runs) for (const y of ys) ledgeStrip(b, (off ? shifted(F, off((a + c) / 2)) : F).f, (a + c) / 2, y, c - a, h, 0.05, C.stone, 0);
}
/** The portiek's pointed arch (the register's portieken met geknikte dagkanten; crop w01-269 of the oost brief: 2.5 m wide,
 * springing ~1.0 m over the step, apex ~2.6 m): the kit's pointed head with a rowlock ring, cut 1.1 m deep onto the doors. */
const PORTIEK = {w: 2.5, y: [0.12, 2.75] as [number, number], spring: 1.1, ring: 0.24};
/** The portiek's trim on the wall: the grey stone dashes radiating from the ring (one over the apex, one on each haunch),
 * striped stone blocks at the jamb feet, the wooden doors at the back. */
function portiek(b: BuildingTools, F: FR, p: number) {
  const hw = PORTIEK.w / 2, {left} = pointedArc(PORTIEK.w, PORTIEK.spring, PORTIEK.y[1], 6, PORTIEK.ring);
  const h = PORTIEK.y[1] - PORTIEK.spring, c = (h * h - hw * hw) / (2 * hw);
  const dash = (x: number, y: number, ux: number, uy: number, len = 0.55, hwd = 0.05, d = 0.05) => {
    const nx = -uy * hwd, ny = ux * hwd, q: V3[] = [[x - nx, y - ny, d], [x + ux * len - nx, y + uy * len - ny, d], [x + ux * len + nx, y + uy * len + ny, d], [x + nx, y + ny, d]];
    both(b, F, q, C.stone);
  };
  dash(p, left[6][1], 0, 1, 0.55, 0.05, 0.15);
  for (const e of [-1, 1]) {
    const [x, y] = left[3], L = Math.hypot(x - c, y - PORTIEK.spring);
    dash(p + e * x, y, e * (x - c) / L, (y - PORTIEK.spring) / L);
    slab(b, F.f, p + e * (hw + 0.22), 0, 0.45, 0.42, 0.3, C.stone, 0);
    slab(b, F.f, p + e * (hw + 0.22), 0.42, 0.38, 0.14, 0.18, C.stone, 0);
  }
  // the wooden doors at the back of the portiek
  slab(b, F.f, p, 0.15, 1.7, 2.25, 0.04, C.door, -1.09);
}
/** The six-sided attic light of a head gable: a white frame ring 0.1 m out round a dark light set 0.08 m behind its face. */
function hexLight(b: BuildingTools, F: FR, s: number, y: number) {
  const outer = chevronOutline(0.72, 1.15, 0.36), inner = chevronOutline(0.5, 0.88, 0.25), n = outer.length;
  for (let i = 0; i < n; i++) {
    const a = outer[i], c = outer[(i + 1) % n], ai = inner[i], ci = inner[(i + 1) % n];
    both(b, F, [[s + a[0], y + a[1], 0.1], [s + c[0], y + c[1], 0.1], [s + ci[0], y + ci[1], 0.1], [s + ai[0], y + ai[1], 0.1]], C.white);
    both(b, F, [[s + a[0], y + a[1], 0], [s + c[0], y + c[1], 0], [s + c[0], y + c[1], 0.1], [s + a[0], y + a[1], 0.1]], C.white);
    both(b, F, [[s + ai[0], y + ai[1], 0.1], [s + ci[0], y + ci[1], 0.1], [s + ci[0], y + ci[1], 0.02], [s + ai[0], y + ai[1], 0.02]], C.white);
  }
  addPolys(b, F.f, [{pts: inner.map(([x, h]) => [s + x, y + h, 0.02]) as V3[]}], C.glass);
}

function zoneExtra(b: BuildingTools, F: FR, z: Zone, pcs: Piece[], src: Shell) {
  const m = (z.s0 + z.s1) / 2, top = eavesAt(pcs, m), G = shifted(F, offAt(pcs, m));
  const wins = zoneWins(z, top), ground = wins.filter(w => w.y[0] < 1.5).map(w => [w.s - w.w / 2 - 0.1, w.s + w.w / 2 + 0.1] as [number, number]);
  if (z.k === 'trav') {
    const at = z.at!;
    for (const p of at) {
      const H = shifted(F, offAt(pcs, p));
      portiek(b, H, p);
      // the pilaster strip over the portiek and its moulded white cap under the cornice
      slab(b, H.f, p, 3.0, 1.1, 9.95 - 3.0, 0.12, C.brick, 0);
      slab(b, H.f, p, 9.95, 1.6, 0.22, 0.2, C.white, 0);
      slab(b, H.f, p, 10.17, 1.1, CORNICE - 10.2, 0.14, C.brick, 0);
    }
    for (let i = 0; i + 1 < at.length; i++) {
      const mm = (at[i] + at[i + 1]) / 2, H = shifted(F, offAt(pcs, mm));
      for (const e of [-1, 1]) {
        for (const d of BAY.slice(0, 2)) for (const fl of [FLOOR1 + 0.05, FLOOR2 + 0.05]) french(b, H, mm + e * d, fl);
        const a = mm + e * 3.8, c = mm + e * 5.65;
        for (const fl of [FLOOR1, FLOOR2]) parapetBalcony(b, H, Math.min(a, c), Math.max(a, c), fl);
      }
      stoneBands(b, F, at[i] + 1.7, at[i + 1] - 1.7, ground, [1.05, 1.95], 0.17, s => offAt(pcs, s));
      // the long low dormer in the mansard's foot
      stripDormer(b, H, {t0: mm - 4.9, t1: mm + 4.9, y0: CORNICE + 0.3, y1: 11.95, out: 0.24, depth: 0.3, wall: C.white, cap: C.white,
        lights: seq(mm - 3.92, 5, 1.96).map(s => ({s, w: 0.95, y: [11.35, 11.82] as [number, number], o: WIN({cols: 3, depth: 0.08, edge: 0.05})}))});
    }
    boxBand(b, G, Math.max(0, z.s0 + 0.02), Math.min(F.len, z.s1 - 0.02), CORNICE, CORNICE + 0.27, 0.3, C.eaves);
    // the grey stone plinth under the ground windows, broken at the portieken
    stoneBands(b, F, z.s0 + 0.05, z.s1 - 0.05, at.map(p => [p - 1.75, p + 1.75] as [number, number]), [0], 0.5, s => offAt(pcs, s));
    return;
  }
  // the corner pieces and heads: broad white eaves, the loggia canopies, the gable light, the balcony over the ground storey
  if (z.k !== 'ris' && z.k !== 'gable') boxBand(b, G, z.s0 + 0.02, z.s1 - 0.02, top - 0.45, top + 0.02, z.k === 'wing' ? 0.9 : 1.2, C.eaves);
  else {
    slab(b, G.f, m, 5.5, Math.min(3.6, z.s1 - z.s0 - 0.2), 0.16, 0.75, C.white, 0);
    const crest = Math.max(0, ...pcs.filter(p => p.s1 > z.s0 + 0.3 && p.s0 < z.s1 - 0.3).map(p => p.top));
    if (z.k === 'gable') {
      const apex = Math.max(...src.surfaces.filter(s => s.type === 'WallSurface').flatMap(s => s.rings[0].filter(q => {
        const o = (q[0] - G.f.origin[0]) * G.f.n[0] + (q[2] - G.f.origin[1]) * G.f.n[1], t = (q[0] - G.f.origin[0]) * G.f.tangent[0] + (q[2] - G.f.origin[1]) * G.f.tangent[1];
        return Math.abs(o) < 0.6 && t > z.s0 - 0.3 && t < z.s1 + 0.3;
      }).map(q => q[1])));
      if (apex > crest + 2.5) hexLight(b, G, m, Math.min(apex - 2.6, 16.0));
    }
  }
  if (z.balc) {
    const d = 1.25, s0 = z.s0 + 0.03, s1 = z.s1 - 0.03;
    slab(b, G.f, (s0 + s1) / 2, FLOOR1 - 0.25, s1 - s0, 0.25, d, C.white, 0);
    if (z.balc === 'rail') rail(b, G, s0 + 0.05, s1 - 0.05, FLOOR1, d - 0.08);
    else {
      slab(b, G.f, (s0 + s1) / 2, FLOOR1, s1 - s0, 0.8, 0.2, C.brick, d - 0.2);
      slab(b, G.f, (s0 + s1) / 2, FLOOR1 + 0.8, s1 - s0, 0.06, 0.24, C.white, d - 0.22);
    }
  }
  stoneBands(b, F, z.s0 + 0.05, z.s1 - 0.05, ground, [0.55, 1.05, 1.55, 2.05, 2.55], 0.2, s => offAt(pcs, s));
  // the heads' boxed dormers on the roof behind the eaves, over every other column
  if (z.k === 'hwing') for (const [i, s] of (z.at ?? []).entries()) {
    if (i % 2 === 0) continue;
    const back = 2.0, [x, zz] = ptAt(G, s, -back), y = roofAt(src, x, zz);
    if (!Number.isFinite(y) || y < top + 0.3) continue;
    stripDormer(b, G, {t0: s - 0.8, t1: s + 0.8, y0: y - 0.3, y1: y + 1.05, out: -back + 0.45, depth: 1.3, wall: C.white, cap: C.eaves,
      lights: [{s, w: 1.2, y: [y + 0.15, y + 0.85], o: WIN({cols: 2, depth: 0.1})}]});
  }
}

function makeFront(line: Line, surfaces: Surf[], src: Shell): Front {
  const pcs = piecesOn(line, surfaces);
  const segs = line.zones.map(z => ({s: [z.s0, z.s1] as [number, number], wins: zoneWins(z, eavesAt(pcs, (z.s0 + z.s1) / 2)),
    bands: (z.k === 'trav' ? [[CORNICE + 0.27, C.brick], [99, C.tile]] : [[99, C.brick]]) as [number, Col][]}));
  return {tag: line.tag, a: line.a, b: line.b, n: normalOf(line.a, line.b), ownEdge: true, segs,
    extra: (bb, F0) => { const F = onLine(F0, line); for (const z of line.zones) zoneExtra(bb, F, z, pcs, src); }};
}

function build(b: BuildingTools, raw: Src, part: Part) {
  const dd = dropDoubledWalls(raw.surfaces as Surf[], raw.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const split = feet.map(f => splitSteppedWalls([f as never])), pandOf = split.flatMap((l, i) => l.map(() => dd.pands[i]));
  const src: Shell = {...raw, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};
  const fronts: Front[] = LINES[part].map(l => makeFront(l, src.surfaces as Surf[], src));
  buildHandBlock(b, {
    src, fronts, wall: C.brick, roof: C.flat, ledge: C.white, setbackAbove: 99, setbackColour: C.brick,
    storey: 3.45, firstSill: 4.35, gridWin: 1.2,
    gridDefaults: {depth: 0.16, edge: 0.06, frame: C.sash},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flat),
    // short pieces, step walls between roof shards and the low court annexes stay plain
    plain: w => w.len < 2.2 || w.yb > 2 || w.yt < 5,
  });
  // the dormer fronts are faces the fronts' extras opened after the kit's flush
  flushFaces(b);
}

export const ROODENBURGH_IDS = ['roodenburgh-legmeerstraat-west', 'roodenburgh-legmeerstraat-oost'] as const;
const SOURCES: Record<(typeof ROODENBURGH_IDS)[number], [unknown, Part]> = {
  'roodenburgh-legmeerstraat-west': [westSource, 'west'], 'roodenburgh-legmeerstraat-oost': [oostSource, 'oost'],
};
export const buildRoodenburgh = (id: string) => (_w: number, _d: number, b: BuildingTools) => {
  const [s, p] = SOURCES[id as (typeof ROODENBURGH_IDS)[number]];
  build(b, s as Src, p);
};
