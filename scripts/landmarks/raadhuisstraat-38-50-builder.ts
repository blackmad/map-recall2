import type {BuildingTools} from './cultural-builders';
import {archSlab, letters, poly, slab} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, retailBay, longBand, roofSlope, stripDormer, type Front, type P2, type Win, type Zone} from './hand-block-kit';
/** An open retail bay from s0 to s1 (live retail, 2D sweep 2026-12-17): one void per shop opening; stone piers, sills and
 *  doors stay. */
const shopBay = (s0: number, s1: number, top: number): Win => retailBay((s0 + s1) / 2, s1 - s0, [0.1, top]);
import {cornice} from './canal-front-kit';
import {clipSlab, houseShells, isParty, type HouseShell} from './canal-ensemble-kit';
import {frontOnLine} from './herengracht-174-184-builder';
import source from './raadhuisstraat-38-50-footprints.json';

/**
 * Raadhuisstraat 38-50 (4 BAG panden; anchored at BAG 0363100012169579, nos. 46-50), the north side of the Raadhuisstraat
 * between the Herengracht corner block (herengracht-174-184) and the Keizersgracht (monument ensembles pilot, lane
 * mon-herengracht-178-20261209). Order checked against BAG, west to east: 46-50 (pand 0), 44 (1), 42 (2), 38-40 (3).
 *
 * Fronts read off rectified Gemeente Amsterdam panoramas (CC BY 4.0, December 2024, leaf-off, 9-14 m across the street):
 * b_20241216_0911_Track30_Sphere_00016 (46-50), _00018 (44), _00019 (42), Track31_Sphere_00069 and Track30_Sphere_00026
 * (38-40); heights checked against a metre grid drawn on the model in the camera-matched review sheet. s runs from each
 * front's west end.
 *  - 46-50, 't Binnenhuis (Kropholler and Staal 1906-07, rijksmonument 518375): brown brick, narrow corner bays with
 *    arched side doors, two pointed brick gables with stone copings over narrow-wide-narrow light groups, a five-light
 *    centre under a parapet with the tile tableau 'T BINNENHUIS, three round-arched shop openings, stone sills;
 *  - 44 (Caron, gemeentelijk monument 203046): weathered light stone, a shop, a wide bow erker over the first and second
 *    floors with a balcony on top, a loggia storey, French windows under the cornice;
 *  - 42 (Duncker 1910, gemeentelijk monument 203045): light render, a modern shop, side bays of hooded sashes, a round
 *    centre erker over two storeys with a curved iron balcony on top, corner finials over the cornice;
 *  - 38-40 (Ouendag, 1930s, gemeentelijk monument 203044): dark brown brick over a stone ground floor of shops, two
 *    storeys of white sashes, a white gutter eaves under a tiled saddle with dormers, a taller west travee with a white
 *    triangular erker; east of it the low shop in the garden wall of Herengracht 182.
 * Roofs: one per house from its BAG lot (`houseShells`) for 46-50, 44 and 42; 38-40 keeps its 3DBAG saddle, hip and the
 * flat garden-wall shop, a clean three-part roof that matches the photo (the one-saddle shell would roof the garden shop).
 */
const C = {
  brick: 'brick',
  stone: 'stone',
  r44: 'ochre',
  r42: 'copper',
  dbrick: 'greyBrick',
  base: 'concrete',
  frame: 'frame',
  dark: 'dark',
  iron: 'bronze',
  tableau: 'green',
  letter: 'gold',
  tile: 'pink',
  flatRoof: 'slate',
  door: 'red',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};
const line = (a: P2, b: P2): {a: P2; b: P2; n: P2} => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return {a, b, n: [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]}; };
const SASH = (cols = 2, rows = 2, frame: Col = C.frame): OpenOpts => ({depth: 0.18, edge: 0.07, bar: 0.045, frame, cols, rows});
const SHOP = (cols = 3): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.dark, cols, back: 'glass'});
const DOOR = (back: Col = C.dark): OpenOpts => ({depth: 0.26, edge: 0.07, bar: 0.05, frame: C.frame, back});
const cells = (ss: number[], w: number, ys: [number, number][], o: OpenOpts): Win[] => ys.flatMap(y => ss.map(s => ({s, w, y, o})));
const arched = (s: number, w: number, y: [number, number], o: OpenOpts, spring: number): Win => ({s, w, y, o, head: {spring, segmental: true}});

/** a projecting bay (erker) drawn as a box `d` out with framed lights on its face, a corbel below and a cap on top */
function bay(b: BuildingTools, F: FR, s: number, w: number, d: number, y0: number, y1: number, col: Col, lights: {s: number; w: number; y: [number, number]}[]) {
  for (let k = 0; k < 3; k++) slab(b, F.f, s, y0 - 0.45 + k * 0.15, w - (2 - k) * 0.3, 0.15, d - (2 - k) * 0.15, col, 0);
  slab(b, F.f, s, y0, w, y1 - y0, d, col, 0);
  for (const l of lights) {
    slab(b, F.f, l.s, l.y[0] + 0.02, l.w - 0.04, l.y[1] - l.y[0] - 0.04, 0.04, C.dark, d);
    for (const k of [-1, 1]) slab(b, F.f, l.s + k * (l.w / 2 - 0.035), l.y[0], 0.07, l.y[1] - l.y[0], 0.08, C.frame, d);
    for (const y of [l.y[0], l.y[0] + (l.y[1] - l.y[0]) * 0.7, l.y[1] - 0.07]) slab(b, F.f, l.s, y, l.w, 0.07, 0.08, C.frame, d);
    slab(b, F.f, l.s, l.y[0] - 0.1, l.w + 0.1, 0.1, 0.1, col, d);
  }
  slab(b, F.f, s, y1, w + 0.15, 0.2, d + 0.1, col, -0.05);
}
/** a bar railing in front of the wall (or a bay's top): rail, bottom bar and balusters */
function railing(b: BuildingTools, F: FR, s0: number, s1: number, y: number, h: number, out: number) {
  slab(b, F.f, (s0 + s1) / 2, y + h - 0.05, s1 - s0, 0.05, 0.05, C.iron, out);
  slab(b, F.f, (s0 + s1) / 2, y, s1 - s0, 0.05, 0.05, C.iron, out);
  for (let s = s0 + 0.04; s < s1; s += 0.14) slab(b, F.f, s, y, 0.025, h, 0.025, C.iron, out + 0.01);
}
/** a pointed brick gable on the front above the parapet line, stone copings up both slopes, a pinnacle */
function pointedGable(b: BuildingTools, F: FR, g0: number, g1: number, y0: number, apex: number, col: Col, cope: Col) {
  const gx = (g0 + g1) / 2;
  poly(b, F.f, 0, 0, [[g0, y0], [g1, y0], [gx + 0.2, apex], [gx - 0.2, apex]], 0.45, col, -0.45);
  for (const [a, c] of [[[g0, y0], [gx, apex]], [[g1, y0], [gx, apex]]] as [P2, P2][]) {
    const ang = Math.atan2(c[1] - a[1], c[0] - a[0]), nx = -Math.sin(ang) * 0.22, ny = Math.cos(ang) * 0.22;
    const sg = Math.sign(nx || 1) * 0; void sg;
    poly(b, F.f, 0, 0, [[a[0], a[1]], [c[0], c[1]], [c[0] + nx, c[1] + Math.abs(ny)], [a[0] + nx, a[1] + Math.abs(ny)]], 0.55, cope, -0.5);
  }
  slab(b, F.f, gx, apex, 0.35, 0.45, 0.45, cope, -0.45);
}

export function buildRaadhuisstraat3850(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.45 ? [p[0], 0, p[2]] : p)))}));
  const P: P2[] = [[-13.76, 0.34], [2.92, 10.99], [7.73, 15.5], [12.92, 20.37], [26.47, 32.98], [38.43, 43.12]];
  // fronts snapped onto the measured lines, rounded as houseShells rounds; each house's street line runs through its own
  // rounded front corners, so the kit's front clip (1e-4 m) does not nick a front a few tenths of a millimetre off its line
  const r3 = (v: number) => Math.round(v * 1000) / 1000;
  const rings = raw0.nativeRings.map((r, i) => (i < 3 ? frontOnLine(r, P[i], P[i + 1], 0.6).map(p => [r3(p[0]), r3(p[1])]) : r));
  const near = (r: number[][], q: P2): P2 => { const p = r.reduce((m, x) => (Math.hypot(x[0] - q[0], x[1] - q[1]) < Math.hypot(m[0] - q[0], m[1] - q[1]) ? x : m)); return [p[0], p[1]]; };
  const st = (i: number, j = i, k = i + 1) => line(near(rings[j], P[i]), near(rings[j], P[k]));
  // 38-40 is one BAG pand of three roofs (3DBAG and the photo agree): the taller west travee, the long saddle, and east of
  // it the one-storey shop in Herengracht 182's garden wall. Its lot is cut across the front into three houses (lots 3, 5,
  // 6 here) so each gets its own houseShell; their walls and roofs are booked back to pand 3.
  const ua: P2 = [(P[4][0] - P[3][0]) / Math.hypot(P[4][0] - P[3][0], P[4][1] - P[3][1]), (P[4][1] - P[3][1]) / Math.hypot(P[4][0] - P[3][0], P[4][1] - P[3][1])];
  const sA = (q: P2) => (q[0] - P[3][0]) * ua[0] + (q[1] - P[3][1]) * ua[1];
  const r3840 = raw0.nativeRings[3].map(p => [p[0], p[1]] as [number, number]);
  const piece = (lo: number, hi: number) => clipSlab(r3840, sA, lo, hi)[0][0].map(p => [p[0], p[1]]);
  const travee = frontOnLine(piece(-1, 3.1), P[3], P[4], 0.3).map(p => [r3(p[0]), r3(p[1])]);
  const long = frontOnLine(piece(3.1, 22.5), P[3], P[4], 0.3).map(p => [r3(p[0]), r3(p[1])]);
  const low = piece(22.5, 40);
  rings[3] = travee; rings[5] = long; rings[6] = low;
  rings[4] = [];
  const PT: P2 = [P[3][0] + ua[0] * 3.1, P[3][1] + ua[1] * 3.1], PL: P2 = [P[3][0] + ua[0] * 22.5, P[3][1] + ua[1] * 22.5];
  const HOUSES: Record<number, HouseShell> = {
    0: {depth: 15, eaves: 17.8, ridge: 22.4, run: 4.6, rear: 20.0, street: st(0)},
    1: {depth: 18, eaves: 19.1, ridge: 19.7, run: 1, rear: 19.7, street: st(1)},
    2: {depth: 11.5, eaves: 19.2, ridge: 19.2, run: 0.5, rear: 15.2, street: st(2)},
    3: {depth: 7.4, eaves: 12.3, ridge: 15.6, run: 3.7, rear: 3.0, street: line(near(travee, P[3]), near(travee, PT))},
    5: {depth: 7.4, eaves: 11.0, ridge: 14.9, run: 3.7, rear: 3.0, street: line(near(long, PT), near(long, PL))},
    6: {depth: 30, eaves: 4.6, ridge: 4.65, run: 0.2, rear: 4.6, street: line(P[4], P[5])},
  };
  const shells0 = houseShells(feet, raw0.surfacePand, rings, line(P[0], P[1]), HOUSES);
  const shells = {...shells0, pands: shells0.pands.map(k => (k > 3 ? 3 : k))};
  const party = isParty(shells.party);
  const src: Src = {...raw0, surfacePand: shells.pands, surfaces: shells.surfaces};

  // ---- 46-50, 't Binnenhuis --------------------------------------------------------------------------------------------
  const ROWS: [number, number][] = [[6.1, 7.8], [9.6, 11.3], [13.0, 14.6]];
  const NARROW = SASH(1, 2), WIDE = SASH(2, 2);
  const f4650: Front = {
    tag: 'r4650', ...line(P[0], P[1]), ownEdge: true,
    segs: [{s: [0, 19.79], bands: [[99, C.brick]], wins: [
      ...cells([1.2, 18.5], 0.85, ROWS, NARROW),
      ...cells([1.2, 18.5], 0.5, [[4.1, 4.7]], SASH(1, 1)),
      arched(1.15, 1.2, [0.05, 2.9], DOOR(), 2.35), arched(18.45, 1.2, [0.05, 2.9], DOOR(), 2.35),
      ...cells([4.4, 15.3, 8.6, 9.85, 11.1], 0.95, ROWS, WIDE),
      ...cells([3.4, 5.4, 14.3, 16.3, 7.6, 12.1], 0.45, ROWS, NARROW),
      ...cells([4.4, 15.3], 0.85, [[16.3, 17.3]], SASH(2, 1)),
      arched(4.5, 2.2, [0.05, 5.0], SHOP(3), 3.95), arched(9.85, 4.9, [0.05, 5.4], SHOP(5), 3.6), arched(15.15, 2.3, [0.05, 5.0], SHOP(3), 3.9),
    ]}],
    extra: (t, F) => {
      // stone sills under each light group and lintels over them
      for (const [a, c] of [[2.95, 5.85], [7.15, 12.55], [13.85, 16.75], [0.65, 1.75], [17.95, 19.05]]) for (const y of ROWS) {
        slab(t, F.f, (a + c) / 2, y[0] - 0.14, c - a + 0.1, 0.14, 0.12, C.stone, 0);
        slab(t, F.f, (a + c) / 2, y[1], c - a, 0.18, 0.06, C.stone, 0);
      }
      longBand(t, F, 0, 19.79, 0, 0.45, 0.06, C.stone);
      for (const s of [6.3, 13.4]) slab(t, F.f, s, 0.3, 0.12, 17.4, 0.12, C.dark, 0);
      pointedGable(t, F, 2.0, 6.8, 17.8, 21.5, C.brick, C.stone);
      pointedGable(t, F, 12.8, 17.6, 17.8, 21.5, C.brick, C.stone);
      slab(t, F.f, 9.7, 16.5, 5.9, 0.75, 0.04, C.tableau, 0);
      letters(t, F.f, 'T BINNENHUIS', 9.7, 16.62, 0.04, 0.07, 0.04, C.letter, 0.085);
      slab(t, F.f, 9.7, 17.6, 6.3, 0.2, 0.12, C.stone, 0);
      for (const s of [1.2, 18.5]) slab(t, F.f, s, 17.6, 1.6, 0.2, 0.12, C.stone, 0);
    },
  };

  // ---- 44 -----------------------------------------------------------------------------------------------------------------
  const C44 = [1.4, 3.3, 5.1];
  const f44: Front = {
    tag: 'r44', ...line(P[1], P[2]), ownEdge: true,
    segs: [{s: [0, 6.59], bands: [[99, C.r44]], wins: [
      shopBay(0.3, 6.3, 3.5),
      ...cells(C44, 1.25, [[4.9, 7.0]], SASH(2, 2)),
      ...cells(C44, 1.2, [[12.8, 14.6]], SASH(2, 2)),
      ...cells(C44, 1.1, [[15.2, 17.9]], {...SASH(2, 3), depth: 0.22}),
    ]}],
    extra: (t, F) => {
      slab(t, F.f, 3.3, 3.55, 6.4, 0.75, 0.08, C.dark, 0);
      longBand(t, F, 0, 6.59, 4.35, 4.65, 0.12, C.r44);
      bay(t, F, 3.3, 5.3, 0.6, 7.5, 12.0, C.r44, C44.map(s => ({s, w: 1.3, y: [8.3, 11.2] as [number, number]})));
      railing(t, F, 0.7, 5.9, 12.2, 0.75, 0.62);
      railing(t, F, 2.75, 3.85, 8.0, 0.6, 0.62);
      for (const s of C44) railing(t, F, s - 0.6, s + 0.6, 15.2, 0.85, 0.05);
      for (const s of [2.35, 4.2]) slab(t, F.f, s, 12.2, 0.3, 6.4, 0.12, C.r44, 0);
      cornice(t, F.f, 0, 6.59, 18.6, {h: 0.5, proj: 0.4, col: C.r44});
    },
  };

  // ---- 42 -----------------------------------------------------------------------------------------------------------------
  const f42: Front = {
    tag: 'r42', ...line(P[2], P[3]), ownEdge: true,
    segs: [{s: [0, 7.12], bands: [[99, C.r42]], wins: [
      shopBay(0.4, 6.4, 5.2),
      ...cells([1.0, 6.1], 0.85, [[6.3, 7.5], [9.1, 11.0], [12.4, 14.3], [15.8, 17.6]], SASH(2, 3)),
      ...cells([2.75, 3.55, 4.35], 0.7, [[6.3, 7.6]], SASH(1, 2)),
      {s: 3.55, w: 1.8, y: [16.2, 17.7], o: SASH(3, 2)},
    ]}],
    extra: (t, F) => {
      slab(t, F.f, 3.55, 5.35, 7.12, 0.65, 0.15, C.dark, 0);
      for (const s of [1.0, 6.1]) for (const y of [7.5, 11.0, 14.3, 17.6]) archSlab(t, F.f, s, y + 0.05, 1.1, 0.25, 0.08, C.r42, 0);
      for (const s of [1.0, 6.1]) slab(t, F.f, s, 8.2, 1.2, 0.2, 0.35, C.stone, 0);
      archSlab(t, F.f, 3.55, 7.7, 2.6, 0.4, 0.1, C.r42, 0);
      bay(t, F, 3.55, 2.6, 0.55, 8.4, 14.9, C.r42, [2.75, 3.55, 4.35].flatMap(s => [{s, w: 0.65, y: [9.1, 11.2] as [number, number]}, {s, w: 0.65, y: [12.4, 14.4] as [number, number]}]));
      railing(t, F, 2.25, 4.85, 15.1, 0.85, 0.57);
      archSlab(t, F.f, 3.55, 17.75, 2.2, 0.35, 0.1, C.r42, 0);
      cornice(t, F.f, 0, 7.12, 18.7, {h: 0.5, proj: 0.4, col: C.r42});
      for (const s of [0.8, 6.3]) poly(t, F.f, s, 19.2, [[-0.25, 0], [0.25, 0], [0.18, 0.5], [0.08, 0.9], [-0.08, 0.9], [-0.18, 0.5]], 0.3, C.r42, -0.35);
    },
  };

  // ---- 38-40 --------------------------------------------------------------------------------------------------------------
  const COLS = [4.7, 6.7, 8.7, 10.6, 12.6, 14.6, 16.6], R1: [number, number] = [4.6, 6.8], R2: [number, number] = [8.0, 9.6];
  const base: [number, Col][] = [[4.4, C.base], [99, C.dbrick]];
  const f3840a: Front = {
    tag: 'r3840a', ...line(P[3], P[4]), ownEdge: true,
    segs: [{s: [0, 18.51], bands: base, wins: [
      {s: 1.25, w: 1.3, y: [0.05, 3.0], o: DOOR(C.door)},
      ...cells(COLS, 1.15, [R1], SASH(2, 3)), ...cells(COLS, 1.15, [R2], SASH(2, 2)),
      shopBay(3.5, 7.7, 3.0), shopBay(8.9, 13.4, 3.0),
      {s: 15.1, w: 1.5, y: [0.05, 3.0], o: DOOR('glass')}, shopBay(17.0, 18.4, 3.0),
    ]}],
    extra: (t, F) => {
      for (const y of [[4.7, 6.7], [7.4, 9.6]] as [number, number][]) bay(t, F, 1.4, 1.4, 0.5, y[0], y[1], C.r42, [{s: 1.4, w: 1.0, y: [y[0] + 0.2, y[1] - 0.25]}]);
      longBand(t, F, 3.0, 18.51, 10.85, 11.05, 0.35, C.r42);
      for (const s of COLS) slab(t, F.f, s, R1[0] - 0.12, 1.3, 0.12, 0.1, C.base, 0);
      for (const s of [5.2, 10.6, 16.0]) stripDormer(t, F, {t0: s - 0.5, t1: s + 0.5, y0: 11.3, y1: 12.1, out: -0.7, depth: 1.0, wall: C.r42, cap: C.r42,
        lights: [{s, w: 0.6, y: [11.45, 11.95], o: SASH(2, 1)}]});
    },
  };
  const f3840b: Front = {
    tag: 'r3840b', ...line(P[4], P[5]), ownEdge: true,
    segs: [
      {s: [0, 3.6], bands: base, wins: [...cells([0.65, 2.15], 1.0, [R1], SASH(2, 3)), ...cells([0.65, 2.15], 1.0, [R2], SASH(2, 2)), shopBay(0.2, 2.6, 3.0)]},
      {s: [3.6, 15.68], bands: [[99, C.base]], wins: [shopBay(4.6, 9.0, 3.3), shopBay(11.2, 15.0, 3.0)]},
    ],
    extra: (t, F) => { longBand(t, F, 3.6, 15.68, 3.9, 4.15, 0.15, C.base); },
  };

  const inside = (r: number[][], p: P2) => {
    let c = false;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const [xi, zi] = r[i], [xj, zj] = r[j];
      if ((zi > p[1]) !== (zj > p[1]) && p[0] < (xj - xi) * (p[1] - zi) / (zj - zi) + xi) c = !c;
    }
    return c;
  };
  const WALL: Record<number, Col> = {0: C.brick, 1: C.r44, 2: C.r42, 3: C.dbrick};
  const lotAt = (x: number, z: number) => raw0.nativeRings.findIndex(r => inside(r, [x, z]));
  const wallAt = (w: {n: P2; cx: number; cz: number}): Col => WALL[lotAt(w.cx - w.n[0] * 0.3, w.cz - w.n[1] * 0.3)] ?? C.brick;
  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) => party(w) || w.len < 3.4 || w.yt - w.yb < 3.4;
  // the backs face courts behind the block: a sash per storey
  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows = ([[2.2, 4.2], [5.4, 7.4], [8.6, 10.4], [11.8, 13.6], [15.0, 16.8]] as [number, number][]).filter(y => y[1] < w.yt - 0.6);
    return {bands: [[99, wallAt(w)]], rows: rows.map(y => ({y, pitch: 2.6, w: 1.1, o: {...SASH(2, 2), depth: 0.15}}))};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [f4650, f44, f42, f3840a, f3840b],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    wallFor: wallAt,
    plain: isPlain,
  });
}
