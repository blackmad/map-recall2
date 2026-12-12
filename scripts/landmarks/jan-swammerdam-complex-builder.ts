import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {at, boxBand, buildHandBlock, type Front, type P2, type Src, type Win, type Zone} from './hand-block-kit';
import {sub, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {put, slab} from './nearbar-kit';
import source from './jan-swammerdam-complex-footprints.json';

/**
 * The 2011 complex on the Eerste Constantijn Huygensstraat (BAG pand 0363100012095320, 2011, 50 verblijfsobjecten): Hotel
 * Mosaic in the former Jan Swammerdam Instituut on the Jan Pieter Heijestraat side (OSM relation 2075291; feedback deaa0460
 * 2026-12-11 "custom model this building") and the Mentrum psychiatric centre at Eerste Constantijn Huygensstraat 38 (BAG
 * pand 0363100012239844 drawn inside the same 3DBAG shell; feedback 42b28c36 2026-12-11 "custom model this building"). One
 * BAG outline wraps both, so they are one model. No monument record. Massing is the 3DBAG LoD2.2 shell of pand 0363100012095320
 * (native east/south metres from its BAG ring's vertex average).
 * Read from rectified municipal panoramas (CC BY 4.0; artifacts/landmark-briefs/jan-swammerdam-complex, heights scaled to the
 * 3DBAG parapets):
 *  - w01-67, the Mentrum front (recording_2025-07-31_08-46-40_00898, 33 px/m): two red-brown brick blocks of five storeys
 *    on a white concrete podium with timber-framed shop glazing, windows white-framed with grey sun screens over the upper
 *    three-fifths, set in an alternating wide/narrow rhythm that swaps every storey; between them a glazed atrium set 2.1 m
 *    back, painted over its lower half with a large mural of lime, blue, purple and orange blobs.
 *  - w03-67, the Hotel Mosaic front (recording_2025-07-31_08-46-40_01096, 42 px/m): two dark grey-brown brick wings of five
 *    bays between deep piers on a purple-grey granite ground storey carrying beige hotel sign boards, three storeys of
 *    white-framed windows and a double-height open loggia storey at the top; between the wings a full-height glass atrium
 *    with a sculpture of glass shards hanging inside it.
 * INFERRED: the courtyard and back walls (w02-247, w04-247, w05-247 seen only obliquely or through trees) take the brick and
 * a plain window grid. Not modelled: the glass-shard sculpture inside the hotel atrium and the poster on the Mentrum podium.
 */
const src = source as unknown as Src;
const C = {
  brick: 'brick', hotel: 'greyBrick', granite: 'ochre', conc: 'stone', steel: 'concrete', curtain: 'canopyGlass', frame: 'frame',
  screen: 'dark', timber: 'bronze', letters: 'red', lime: 'green', blue: 'blue', purple: 'pink', orange: 'gold', pale: 'copper', roof: 'slate',
} as const satisfies Record<string, Col>;

// ---- w01-67, the Mentrum front (76.6 m crop line; the building is s 15.05-62.05): a = north end, the viewer's left --------
const SCREEN: OpenOpts = {depth: 0.14, edge: 0.06, frame: C.frame, back: C.screen};
const GLASS: OpenOpts = {depth: 0.14, edge: 0.06, frame: C.frame};
/** A Mentrum window from s0 to s1: a grey sun screen over the upper three-fifths, clear glass below. */
const screened = (s0: number, s1: number, y: [number, number]): Win[] => {
  const m = y[0] + (y[1] - y[0]) * 0.4;
  return [{s: (s0 + s1) / 2, w: s1 - s0, y: [m + 0.05, y[1]], o: SCREEN}, {s: (s0 + s1) / 2, w: s1 - s0, y: [y[0], m - 0.05], o: GLASS}];
};
const MROWS: [number, number][] = [[6.0, 8.05], [9.1, 11.2], [12.35, 14.4], [15.4, 17.45], [18.35, 20.4]];
/** The alternating rhythm: storeys 1, 3 and 5 take pattern A, 2 and 4 pattern B (s along the crop line). */
const LEFT_A: [number, number][] = [[15.3, 16.06], [17.4, 18.2], [18.4, 19.9], [21.3, 22.8], [23.1, 23.8]];
const LEFT_B: [number, number][] = [[15.3, 16.9], [18.4, 19.9], [20.2, 20.9], [22.0, 22.8], [23.1, 24.55]];
const RIGHT_A: [number, number][] = [[46.3, 48.2], [48.8, 50.7], [53.0, 53.7], [54.0, 55.5], [56.9, 58.4], [58.6, 59.3], [60.7, 61.4]];
const RIGHT_B: [number, number][] = [[46.3, 48.2], [48.8, 50.7], [52.2, 53.7], [54.0, 54.7], [55.85, 56.6], [56.9, 58.4], [59.95, 61.4]];
const TIMBER: OpenOpts = {depth: 0.25, edge: 0.08, bar: 0.08, frame: C.timber, bars: [3.3]};
const shopRun = (s0: number, s1: number, y: [number, number] = [0.3, 5.05]): Win =>
  ({s: (s0 + s1) / 2, w: s1 - s0, y, o: {...TIMBER, cols: Math.max(1, Math.round((s1 - s0) / 0.95))}});
const mentrumWins = (A: [number, number][], B: [number, number][]): Win[] =>
  MROWS.flatMap((y, k) => (k % 2 ? B : A).flatMap(([s0, s1]) => screened(s0, s1, y)));
const W01: Front = {
  tag: 'w01-67', a: [47, 64.89], b: [17.42, -5.79], n: [0.9224, -0.3861], ownEdge: true,
  segs: [
    {s: [0, 31.3], bands: [[6.0, C.conc], [99, C.brick]], wins: [
      shopRun(15.85, 22.75), shopRun(23.45, 24.95),
      ...mentrumWins(LEFT_A, LEFT_B),
      // the two tall narrow lights over the blank podium wall, clear glass on every storey
      ...MROWS.flatMap(y => [26.9, 29.2].map((s): Win => ({s: s + 0.37, w: 0.74, y, o: {...GLASS, bars: [1.0]}}))),
    ]},
    {s: [31.3, 45.0], bands: [[99, C.conc]], wins: [shopRun(31.6, 38.1), shopRun(38.5, 44.75)]},
    {s: [45.0, 76.6], bands: [[6.0, C.conc], [99, C.brick]], wins: [
      shopRun(46.35, 53.45), shopRun(54.05, 60.85),
      ...mentrumWins(RIGHT_A, RIGHT_B),
    ]},
  ],
  extra: (b, F) => {
    // the white concrete podium's fascia and its columns between the shop runs
    boxBand(b, F, 15.1, 31.25, 5.25, 6.0, 0.06, C.conc);
    boxBand(b, F, 45.05, 62.0, 5.25, 6.0, 0.06, C.conc);
    for (const [s0, s1] of [[22.75, 23.45], [53.45, 54.05], [60.85, 61.95]] as [number, number][]) boxBand(b, F, s0, s1, 0, 5.25, 0.06, C.conc);
  },
};

// ---- the Mentrum atrium, 2.1 m behind w01 (3DBAG wall 206), and its mural ------------------------------------------------
type Blob = {s: number; y: number; rx: number; ry: number; c: Col; layer: number};
/** The mural read from w01-67 (s along w01; y m): lime ground with blue, purple and orange blobs, two smaller figures above. */
const MURAL: Blob[] = [
  {s: 32.6, y: 8.0, rx: 1.0, ry: 1.5, c: C.blue, layer: 1}, {s: 38.6, y: 8.6, rx: 1.1, ry: 1.0, c: C.pale, layer: 1}, {s: 33.2, y: 10.2, rx: 0.9, ry: 0.6, c: C.pale, layer: 2}, {s: 34.0, y: 8.3, rx: 1.2, ry: 1.0, c: C.orange, layer: 2},
  {s: 35.2, y: 7.1, rx: 0.8, ry: 0.9, c: C.purple, layer: 3}, {s: 36.3, y: 9.6, rx: 1.2, ry: 0.9, c: C.blue, layer: 1},
  {s: 37.6, y: 6.8, rx: 0.9, ry: 0.7, c: C.purple, layer: 1}, {s: 39.8, y: 9.4, rx: 1.0, ry: 0.7, c: C.orange, layer: 2},
  {s: 41.2, y: 8.6, rx: 1.3, ry: 0.8, c: C.blue, layer: 1}, {s: 42.4, y: 9.9, rx: 0.8, ry: 1.3, c: C.purple, layer: 2},
  {s: 44.2, y: 7.3, rx: 0.8, ry: 1.2, c: C.blue, layer: 1}, {s: 39.6, y: 7.0, rx: 0.9, ry: 0.6, c: C.purple, layer: 2},
  {s: 42.6, y: 14.3, rx: 1.4, ry: 1.1, c: C.lime, layer: 0}, {s: 42.1, y: 14.5, rx: 0.45, ry: 0.35, c: C.purple, layer: 1},
  {s: 34.6, y: 12.9, rx: 0.6, ry: 0.4, c: C.lime, layer: 0},
];
/** The lime ground's wavy top edge (s along w01, y), left to right. */
const MURAL_TOP: P2[] = [[31.25, 10.6], [33, 11.5], [34.5, 11.0], [36, 11.9], [37.5, 10.8], [38.5, 11.6], [40, 11.9], [41.5, 11.2], [43, 11.8], [45.25, 10.9]];
const M_A: P2 = [33, 37.04], M_B: P2 = [28.07, 23.69];
const ML = Math.hypot(M_B[0] - M_A[0], M_B[1] - M_A[1]);
/** s along w01 where wall 206 starts. */
const M_S0 = ((M_A[0] - W01.a[0]) * (W01.b[0] - W01.a[0]) + (M_A[1] - W01.a[1]) * (W01.b[1] - W01.a[1])) / Math.hypot(W01.b[0] - W01.a[0], W01.b[1] - W01.a[1]);
/** A painted figure: the (t, y) outline as a solid from just inside the wall (its back sunk `sink`, each layer a little
 * deeper so no two backs are coplanar) to `o` (the points' third value) out, its front 1 cm thick there. Touching the wall it
 * joins the wall's part for the shell audit (a figure standing free in front of it read as stray far-outside geometry). */
function paint(b: BuildingTools, F: FR, pts: [number, number, number][], c: Col, sink = 0.005) {
  const shape = new T.Shape(pts.map(([t, y]) => new T.Vector2(t, y)));
  put(b, F.f, new T.ExtrudeGeometry(shape, {depth: pts[0][2] + 0.01 + sink, bevelEnabled: false}), 0, 0, -sink, c);
}
/** A glazed wall's mullions (`n` bays) and floor transoms, standing proud of the tinted wall face. */
function curtainGrid(b: BuildingTools, F: FR, t0: number, t1: number, y0: number, y1: number, n: number, floors: number[], mull = 0.04, floor = 0.22) {
  for (let k = 0; k <= n; k++) { const t = t0 + 0.05 + (t1 - t0 - 0.1) * k / n; boxBand(b, F, t - 0.05, t + 0.05, y0 + 0.02, y1 - 0.05, mull, C.steel); }
  for (const y of floors) boxBand(b, F, t0 + 0.05, t1 - 0.05, y - 0.15, y + 0.15, floor, C.steel);
}
const MURAL_FRONT: Front = {
  tag: 'w01-67', a: M_A, b: M_B, n: [-(M_B[1] - M_A[1]) / ML, (M_B[0] - M_A[0]) / ML], ownEdge: true,
  segs: [{s: [0, ML], bands: [[99, C.curtain]], wins: []}],
  extra: (b, F) => {
    curtainGrid(b, F, 0, ML, 5.7, 21.1, 10, [11.9, 14.6, 17.5]);
    for (let k = 0; k + 1 < MURAL_TOP.length; k++) {
      const [s0, y0] = MURAL_TOP[k], [s1, y1] = MURAL_TOP[k + 1], t0 = Math.max(0.05, s0 - M_S0), t1 = Math.min(ML - 0.05, s1 - M_S0);
      paint(b, F, [[t0, 5.8, 0.07], [t1, 5.8, 0.07], [t1, y1, 0.07], [t0, y0, 0.07]], C.lime);
    }
    for (const m of MURAL) {
      // 4 cm between layers so no two paints' faces sit within the audit's 3 cm band; the lime ground at 7 cm
      const o = 0.07 + 0.04 * (m.layer + 1);
      paint(b, F, Array.from({length: 14}, (_, k): [number, number, number] => {
        const a = (k / 14) * Math.PI * 2;
        return [Math.min(ML - 0.05, Math.max(0.05, m.s - M_S0 + m.rx * Math.cos(a))), m.y + m.ry * Math.sin(a), o];
      }), m.c, 0.01 + 0.005 * m.layer);
    }
  },
};

// ---- w03-67, the Hotel Mosaic front (47.5 m): a = north end, the viewer's left --------------------------------------------
const BAYS_L = [2.25, 5.3, 8.35, 11.4, 14.45], BAYS_R = [32.9, 35.95, 39.0, 42.1, 45.2];
const HROWS: [number, number][] = [[5.5, 6.7], [7.8, 10.2], [11.3, 13.7]];
const HWIN: OpenOpts = {depth: 0.32, edge: 0.07, frame: C.frame, cols: 2};
/** 0.42 m deep: 3DBAG's loggia floor (a roof at 14.76 m) starts 0.48 m behind the wing face. */
const LOGGIA: OpenOpts = {depth: 0.42, edge: 0.06, frame: C.frame, back: 'glass', bars: [1.1], cols: 1};
const GROUND: OpenOpts = {depth: 0.25, edge: 0.07, frame: C.screen, cols: 2, bars: [2.3]};
/** `across`: a bay straddling the joint between two 3DBAG wall pieces (s 5.77) is cut whole across it. */
const wing = (bays: number[]): Win[] => bays.flatMap(s => [
  {s, w: 1.6, y: [0.3, 3.4], o: GROUND, across: true},
  ...HROWS.map((y): Win => ({s, w: 1.6, y, o: HWIN, across: true})),
  {s, w: 1.85, y: [14.6, 20.2], o: LOGGIA, across: true},
]);
/** The atrium face (3DBAG walls 139/140) stands 0.6 m behind the hotel line. */
const ATRIUM_BACK = 0.599;
const W03: Front = {
  tag: 'w03-67', a: [17.43, -5.79], b: [-0.93, -49.63], n: [0.9224, -0.3862], ownEdge: true,
  segs: [
    {s: [0, 16.17], bands: [[5.2, C.granite], [99, C.hotel]], wins: wing(BAYS_L)},
    {s: [16.17, 30.95], bands: [[99, C.curtain]], wins: [
      {s: 19.85, w: 6.7, y: [0.2, 5.05], o: {depth: 0.3, edge: 0.08, frame: C.steel, cols: 5, bars: [3.0]}},
      {s: 27.0, w: 6.9, y: [0.2, 5.05], o: {depth: 0.3, edge: 0.08, frame: C.steel, cols: 5, bars: [3.0]}},
    ]},
    {s: [30.95, 47.53], bands: [[5.2, C.granite], [99, C.hotel]], wins: wing(BAYS_R)},
  ],
  extra: (b, F) => {
    // the extra frame stands on the front's mean plane; the atrium's grid goes on the atrium face itself
    const off = (F.f.origin[0] - W03.a[0]) * W03.n[0] + (F.f.origin[1] - W03.a[1]) * W03.n[1];
    curtainGrid(b, sub(F, 0, F.len, -ATRIUM_BACK - off), 16.2, 29.8, 5.6, 18.1, 10, [7.6, 11.0, 14.2, 17.4], 0.12, 0.25);
    // (the wall's own plane turns 0.25 deg off the hotel line, so the grid stands 12 cm proud to clear it everywhere)
    const P = sub(F, 0, F.len, -off);
    // the granite storey's head, the atrium's canopy and the boards of the hotel and its shops over the ground openings
    for (const [t0, t1] of [[0.05, 16.12], [31.0, 47.48]] as [number, number][]) boxBand(b, P, t0, t1, 5.05, 5.3, 0.08, C.granite);
    boxBand(b, P, 16.2, 30.9, 5.05, 5.55, 0.25, C.steel);
    // lettered on one board of each name (pixel letters cost 12 triangles a pixel; the rest of the boards stand plain)
    const boards: [number, string][] = [[2.25, ''], [5.3, ''], [8.35, ''], [11.4, 'MOSAIC'], [14.45, ''],
      [32.9, ''], [35.95, 'HOTEL'], [39.0, 'DOWNTOWN'], [42.1, ''], [45.2, '']];
    for (const [t, text] of boards) {
      slab(b, P.f, t, 3.55, 1.55, 1.2, 0.06, text || t > 30 ? C.conc : C.lime);
      if (!text) continue;
      const p = at(P, t, 0.08, 4.05);
      b.sign(text, p[0], p[1], p[2], 0.028, C.letters, 1.3, Math.atan2(P.f.n[0], P.f.n[1]));
    }
  },
};

/** Court and back walls: the hotel's or the Mentrum's brick (by side) and a plain grid of the storeys, one light per 3.6 m bay
 * (the model's 500 KB budget). */
function zone(g: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null {
  const hotelSide = g.cz < 5;
  // above the parapet, and the short facets of the stepped court (under 2.6 m, where a light would cross the next facet): blank
  if (g.yb > 20.5 || g.len < 2.6) return {bands: [[99, hotelSide ? C.hotel : C.brick]], rows: []};
  return {bands: [[99, hotelSide ? C.hotel : C.brick]], rows: MROWS.map(y => ({y, pitch: 3.6, w: 1.5, o: {depth: 0.14, edge: 0.06, frame: C.frame}}))};
}

/** The shell part of the hotel atrium above the rebuilt rectangle (wall 139's sloped top) is glass too. */
function atriumShell(s: {rings: number[][][]}): Col | undefined {
  const r = s.rings[0], cx = r.reduce((a, p) => a + p[0], 0) / r.length, cz = r.reduce((a, p) => a + p[2], 0) / r.length;
  const L = Math.hypot(W03.b[0] - W03.a[0], W03.b[1] - W03.a[1]);
  const t = ((cx - W03.a[0]) * (W03.b[0] - W03.a[0]) + (cz - W03.a[1]) * (W03.b[1] - W03.a[1])) / L;
  const d = (cx - W03.a[0]) * W03.n[0] + (cz - W03.a[1]) * W03.n[1];
  return t > 16.2 && t < 30 && Math.abs(d + ATRIUM_BACK) < 0.15 ? C.curtain : undefined;
}

export function buildJanSwammerdamComplex(_w: number, _d: number, b: BuildingTools) {
  buildHandBlock(b, {
    src, fronts: [MURAL_FRONT, W03, W01], wall: C.brick, roof: C.roof, ledge: C.conc, setbackAbove: 99,
    defaults: {edge: 0.06}, gridDefaults: {edge: 0.06},
    zoned: g => zone(g), shellWallFor: s => atriumShell(s),
  });
}
