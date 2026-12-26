import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import {addPolys, flushFaces, pipe, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, roofSlope, stripDormer, type Front, type P2, type Win} from './hand-block-kit';
import {houseShells} from './canal-ensemble-kit';
import source from './prins-hendrikkade-159-161-footprints.json';
import {slimSash} from './canal-monument-row-kit';

/**
 * Prins Hendrikkade 159-161 (monument ensembles, lane mon-ph-voc-20261209): the quay row west of 162, BAG panden
 * 0 = 0363100012571678 (Prins Hendrikkade 159A-F / Peperstraat 1, rijksmonument 518429), 1 = 0363100012186000 (160A-K,
 * rijksmonument 4189), 2 = 0363100012181289 (161A-D, rijksmonument 4190).
 *
 * Laid out on metre grids from rectified Gemeente Amsterdam panoramas (CC BY 4.0): the quay front from the leaf-off
 * b_20250108_1041_Track08_Sphere_00216 (2025-01-08, 15.5 m off) and TMX7316010203-002546_pano_0002_002511 (2022-04-26, for
 * 160's right-hand column behind the tree); the Peperstraat side from b_20250108_1041_Track11_Sphere_00149 / _00151 (the
 * quay half, 24-32 m off across the open corner) and b_20250108_1041_Track14_Sphere_00014 / _00016 (the far half, from
 * inside the street). The quay front's t runs from 161's east corner, the Peperstraat side's from the quay corner.
 *  - 161 (0..12.7, RCE "gevel (derde kwart XVIII) met pui en lijst eerste helft XIX"): a grey rusticated stone pui to 4.7 m
 *    with two doors under transoms and two windows, four bays of tall dark-framed windows under flat segmental heads on two
 *    storeys, white-framed top windows, a white attic band with four low frieze lights and the cornice at 17.9;
 *  - 160 (12.7..25.3, RCE "dubbel huis ... onder rechte lijst (plm 1800); gesneden deuromlijsting"): a grey basement with four
 *    low windows and the stoop, the door case with pilasters, fanlight and cornice on the axis, tall white-framed ground-floor
 *    windows either side, three columns of white-framed windows on three storeys, a plain white frieze and cornice at 17.8;
 *  - 159 (25.3..31.7, the Gebr. van Gendt's 1902-03 shipping office for the Stoomvaart Maatschappij Nederland, register
 *    518429): a natural-stone ground storey with the arched portal, two windows over it and a pair of windows either side,
 *    the cordon, a three-light stone-mullioned window with transom lights on each of two storeys, the stepped three-light
 *    gable window, the hoist beam and the truncated gable stone under a point gable with copings, the round rainwater hoppers.
 *    Peperstraat side (29 m): the point gable at the quay corner (four coupled ground windows, a two-light on each storey, the
 *    three-light gable window), the wide erker on seven consoles (one storey, seven lights, a short tiled lean-to; two
 *    three-light windows over it), the two-storey erker with its bell gable between brick piers, the plain zone with two
 *    three-light windows a storey, the door and small windows below, the stone frieze, the eaves and four dormers.
 * Roofs: one per house (`houseShells`); 159's saddle runs back along the Peperstraat (its quay gable is the saddle's end), with
 * the cross gable on the Peperstraat corner drawn here. 160 and 161 in grey, 159 in red pantiles (register: rode pannen).
 * Not drawn: the window grilles, the Holland West-Afrika Lijn lettering stones (illegible at gallery scale), lamps, trees.
 */
const C = {
  b161: 'brick',
  b160: 'red',
  b159: 'pink',
  pui: 'concrete',
  base: 'blue',
  sand: 'ochre',
  stone: 'stone',
  frame: 'frame',
  dark: 'dark',
  slate: 'slate',
  tile: 'copper',
  grey: 'greyBrick',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const SASH = (cols = 2, rows = 2, frame: Col = C.frame, edge = 0.08): OpenOpts => ({depth: 0.17, edge, bar: 0.05, frame, cols, rows, ...slimSash(cols, rows)});
const DOOR = (transom?: number, cols = 2): OpenOpts => ({depth: 0.26, edge: 0.08, bar: 0.06, frame: C.frame, cols, bars: transom === undefined ? [] : [transom], back: C.dark});
const cells = (cols: number[], w: number, ys: [number, number][], o: OpenOpts, head?: number): Win[] =>
  ys.flatMap(y => cols.map(s => ({s, w, y, o, ...(head ? {head: {spring: y[1] - head, seg: 6, segmental: true}} : {})})));

/** a light drawn on a gable above the kit's rebuilt wall: dark glass in a frame, with mullions */
function gableLight(b: BuildingTools, F: FR, s: number, w: number, y0: number, y1: number, mull = 0, out = 0, frame: Col = C.frame) {
  const e = 0.08;
  slab(b, F.f, s, y0 + e, w - 2 * e, y1 - y0 - 2 * e, 0.04, C.dark, out);
  for (const t of [s - w / 2 + e / 2, s + w / 2 - e / 2]) slab(b, F.f, t, y0, e, y1 - y0, 0.1, frame, out);
  for (const y of [y0, y1 - e]) slab(b, F.f, s, y, w - 2 * e, e, 0.1, frame, out);
  for (let k = 1; k <= mull; k++) slab(b, F.f, s - w / 2 + (w * k) / (mull + 1), y0 + e, 0.06, y1 - y0 - 2 * e, 0.1, frame, out);
}
/** a coping strip along a gable edge from a to c (t, y), `th` thick, standing `d` out from `out` */
function coping(b: BuildingTools, F: FR, a: P2, c: P2, c0: Col, th = 0.22, d = 0.25, out = 0) {
  const dx = c[0] - a[0], dy = c[1] - a[1], l = Math.hypot(dx, dy), nx = (-dy / l) * th, ny = (dx / l) * th;
  const s = dx > 0 ? 1 : -1;
  const pts: [number, number][] = [[a[0], a[1]], [c[0], c[1]], [c[0] + s * nx, c[1] + s * ny], [a[0] + s * nx, a[1] + s * ny]];
  poly(b, F.f, 0, 0, dx > 0 ? pts : pts.slice().reverse(), d, c0, out);
}
/** the stone surround, mullions and transom of a window of `n` lights with transom lights over them */
function mullioned(b: BuildingTools, F: FR, t0: number, t1: number, y0: number, ym: number, y1: number, n: number) {
  const w = (t1 - t0) / n;
  for (const y of [[y0 - 0.12, 0.12], [y1, 0.14], [ym - 0.05, 0.1]] as [number, number][]) slab(b, F.f, (t0 + t1) / 2, y[0], t1 - t0 + 0.24, y[1], 0.08, C.sand, 0);
  for (let k = 0; k <= n; k++) slab(b, F.f, t0 + k * w, y0, k === 0 || k === n ? 0.24 : 0.16, y1 - y0, 0.08, C.sand, 0);
}

export function buildPrinsHendrikkade159161(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const A: P2 = [36.2, -1.98], LQ = Math.hypot(27.67, 15.55), U: P2 = [-27.67 / LQ, -15.55 / LQ], N: P2 = [-U[1], U[0]];
  const AP: P2 = [8.53, -17.53], LP = Math.hypot(19.28, 21.66), UP: P2 = [-19.28 / LP, 21.66 / LP], NP: P2 = [-UP[1], UP[0]];
  const roofs = houseShells(feet, raw0.surfacePand, raw0.nativeRings, {a: A, n: N}, {
    0: {street: {a: AP, n: NP}, depth: 6.4, eaves: 15.3, ridge: 18.3, run: 3.2, rear: 17.4},
    1: {depth: 10, eaves: 17.3, ridge: 19.4, run: 4.5, backEaves: 13, rear: 14},
    2: {depth: 16.5, eaves: 17.5, ridge: 18.5, run: 2.5, rear: 5},
  });
  const src: Src = {...raw0, surfacePand: roofs.pands, surfaces: roofs.surfaces};

  const k161 = [1.75, 4.65, 7.6, 10.5], k160 = [15.6, 19.2, 22.95];
  const fQuay: Front = {
    tag: 'w03-29',
    a: A,
    b: [A[0] + U[0] * LQ, A[1] + U[1] * LQ],
    n: N,
    ownEdge: true,
    segs: [
      { // 161: grey stone pui, four bays, white attic band with frieze lights
        s: [0, 12.7],
        bands: [[4.7, C.pui], [15.8, C.b161], [99, C.stone]],
        wins: [
          {s: 1.95, w: 1.5, y: [0.25, 3.5], o: DOOR(2.45)},
          {s: 10.7, w: 1.6, y: [0.25, 3.5], o: DOOR(2.55)},
          ...cells([4.8, 7.8], 1.6, [[1.2, 3.5]], SASH(2, 2, C.dark)),
          ...cells(k161, 1.6, [[4.95, 8.7], [9.6, 12.9]], SASH(2, 3, C.dark), 0.2),
          ...cells(k161, 1.55, [[13.3, 15.4]], SASH(2, 2), 0.15),
          ...cells(k161, 1.2, [[16.3, 16.75]], SASH(3, 1, C.dark, 0.06)),
        ],
      },
      { // 160: grey basement, stoop and door case on the axis, three columns of white-framed windows
        s: [12.7, 25.3],
        bands: [[1.8, C.base], [15.6, C.b160], [99, C.stone]],
        wins: [
          ...cells([14.2, 16.4, 22.0, 24.2], 1.15, [[0.3, 1.4]], SASH(2, 1, C.dark)),
          ...cells([15.6, 22.95], 2.0, [[1.95, 6.7]], SASH(2, 4, C.frame, 0.14)),
          {s: 19.3, w: 1.7, y: [1.85, 4.35], o: DOOR()},
          {s: 19.3, w: 1.7, y: [4.55, 6.4], o: SASH(4, 3)},
          ...cells(k160, 1.6, [[7.4, 9.8], [10.2, 12.1], [12.8, 14.8]], SASH(2, 2, C.frame, 0.13)),
        ],
      },
      { // 159: the shipping office's quay gable
        s: [25.3, LQ],
        bands: [[4.6, C.sand], [99, C.b159]],
        wins: [
          ...cells([26.3, 26.95, 29.75, 30.4], 0.5, [[2.3, 3.5]], SASH(1, 2)),
          ...cells([27.95, 28.75], 0.5, [[2.65, 3.5]], SASH(1, 2)),
          {s: 28.35, w: 1.1, y: [0.1, 2.4], o: DOOR(undefined, 2), head: {spring: 2.15, seg: 6, segmental: true}},
          ...cells([27.17, 28.35, 29.53], 1.0, [[5.06, 6.69], [9.4, 11.05]], SASH(2, 2)),
          ...cells([27.17, 28.35, 29.53], 1.0, [[6.79, 8.2], [11.15, 12.65]], SASH(3, 2)),
        ],
      },
    ],
    extra: (t, F) => {
      // 161: pui cornice, attic band foot, cornice
      longBand(t, F, 0, 12.7, 4.45, 4.75, 0.18, C.pui);
      longBand(t, F, 0, 12.7, 15.7, 15.85, 0.1, C.stone);
      longBand(t, F, 0, 12.7, 17.4, 17.95, 0.45, C.stone);
      // 160: stoop, door case (pilasters, cornice), frieze cornice
      slab(t, F.f, 19.3, 0, 3.2, 1.85, 1.6, C.base, 0);
      for (const s of [18.25, 20.35]) slab(t, F.f, s, 1.85, 0.34, 4.75, 0.2, C.stone, 0);
      slab(t, F.f, 19.3, 6.6, 3.3, 0.4, 0.3, C.stone, 0);
      longBand(t, F, 12.7, 25.3, 17.3, 17.85, 0.45, C.stone);
      // 159: cordon, mullioned windows, gable window, hoist beam, gable stone, copings, hoppers and downpipes
      longBand(t, F, 25.3, LQ, 4.45, 4.7, 0.15, C.sand);
      mullioned(t, F, 26.6, 30.1, 5.06, 6.74, 8.2, 3);
      mullioned(t, F, 26.6, 30.1, 9.4, 11.1, 12.65, 3);
      gableLight(t, F, 28.5, 1.2, 14.0, 16.0, 1);
      for (const s of [27.55, 29.45]) gableLight(t, F, s, 0.45, 14.0, 15.4);
      slab(t, F.f, 28.5, 13.85, 2.4, 0.15, 0.12, C.sand, 0);
      slab(t, F.f, 28.5, 16.0, 1.5, 0.18, 0.15, C.sand, 0);
      slab(t, F.f, 28.54, 16.4, 0.25, 0.3, 0.9, C.dark, 0);
      poly(t, F.f, 28.54, 16.95, [[-0.65, 0], [0.65, 0], [0.22, 1.05], [-0.22, 1.05]], 0.15, C.sand, 0.02);
      coping(t, F, [25.3, 15.3], [28.54, 18.3], C.sand);
      coping(t, F, [LQ, 15.3], [28.54, 18.3], C.sand);
      for (const s of [25.6, LQ - 0.3]) {
        slab(t, F.f, s, 14.45, 0.55, 0.6, 0.45, C.sand, 0);
        pipe(t, F, s, 4.7, 14.45, C.dark);
      }
    },
  };

  // Peperstraat side of 159
  const e1 = 5.8, e2 = 14.2, e3 = 19.8;
  const fPep: Front = {
    tag: 'w02-298',
    a: AP,
    b: [AP[0] + UP[0] * LP, AP[1] + UP[1] * LP],
    n: NP,
    ownEdge: true,
    segs: [{
      s: [0, LP],
      bands: [[4.6, C.sand], [99, C.b159]],
      wins: [
        // the point-gable bay at the quay corner
        ...cells([1.85, 2.55, 3.25, 3.95], 0.5, [[1.2, 3.3]], SASH(1, 3)),
        ...cells([2.95], 2.1, [[5.0, 7.9]], {...SASH(2, 1), bars: [2.0]}),
        ...cells([2.95], 2.1, [[9.6, 12.4]], {...SASH(2, 1), bars: [1.9]}),
        // under and over the low erker
        ...cells([6.9], 1.0, [[1.2, 3.3]], SASH(1, 3)),
        ...cells([9.2], 0.8, [[1.2, 3.3]], SASH(1, 3)),
        ...cells([11.35], 0.7, [[1.2, 3.3]], SASH(1, 3)),
        ...cells([8.05, 12.65], 3.5, [[9.8, 12.5]], {...SASH(3, 1), bars: [1.6]}),
        // the plain zone
        ...cells([20.75], 0.9, [[1.7, 3.8]], SASH(1, 3)),
        ...cells([22.9], 0.8, [[1.7, 3.8]], SASH(1, 3)),
        {s: 24.75, w: 0.75, y: [0.3, 2.2], o: DOOR(undefined, 1)},
        {s: 26.35, w: 2.5, y: [2.7, 4.0], o: SASH(3, 1)},
        {s: 26.4, w: 0.8, y: [0.5, 2.0], o: SASH(1, 2)},
        ...cells([21.4, 26.05], 2.4, [[5.7, 8.5]], {...SASH(3, 1), bars: [1.8]}),
        ...cells([21.4, 26.05], 2.4, [[9.9, 12.8]], {...SASH(3, 1), bars: [1.9]}),
      ],
    }],
    extra: (t, F) => {
      // the cross gable at the quay corner: its wall, copings, window and the two roof planes back to the main ridge
      poly(t, F.f, 0, 15.25, [[0, 0], [5.6, 0], [2.85, 2.95]], 0.35, C.b159, -0.35);
      coping(t, F, [0, 15.3], [2.85, 18.25], C.sand, 0.22, 0.3, -0.25);
      coping(t, F, [5.6, 15.3], [2.85, 18.25], C.sand, 0.22, 0.3, -0.25);
      gableLight(t, F, 2.85, 2.1, 14.0, 15.4, 2);
      addPolys(t, F.f, [{pts: [[0, 15.38, 0.05], [2.85, 18.28, 0.05], [2.85, 18.28, -3.0], [0, 15.38, -3.0]]}], C.tile);
      addPolys(t, F.f, [{pts: [[2.85, 18.28, 0.05], [5.6, 15.38, 0.05], [5.6, 15.38, -3.0], [2.85, 18.28, -3.0]]}], C.tile);
      // the low erker on seven consoles: seven lights, the eaves and the short tiled lean-to
      stripDormer(t, F, {t0: e1, t1: e2, y0: 4.65, y1: 8.55, out: 0.6, depth: 0.62, wall: C.sand, cap: C.sand,
        lights: Array.from({length: 7}, (_, k) => ({s: e1 + ((e2 - e1) / 7) * (k + 0.5), w: 0.95, y: [5.1, 8.1] as [number, number], o: {...SASH(2, 2), bars: [2.05]}}))});
      for (let k = 0; k < 7; k++) slab(t, F.f, e1 + 0.2 + ((e2 - e1 - 0.4) / 6) * k, 3.95, 0.24, 0.7, 0.55, C.sand, 0);
      addPolys(t, F.f, [{pts: [[e1 - 0.08, 8.67, 0.72], [e2 + 0.08, 8.67, 0.72], [e2 + 0.08, 9.35, -0.02], [e1 - 0.08, 9.35, -0.02]]}], C.tile);
      // the two-storey erker: a three-light a storey, the lean-to, the bell gable between brick piers with stone caps
      stripDormer(t, F, {t0: e2 + 0.1, t1: e3 - 0.1, y0: 4.65, y1: 13.4, out: 0.6, depth: 0.62, wall: C.b159, cap: C.sand,
        lights: [{s: 16.9, w: 3.2, y: [5.6, 8.4], o: {...SASH(3, 1), bars: [1.8]}}, {s: 16.9, w: 3.2, y: [9.8, 12.6], o: {...SASH(3, 1), bars: [1.8]}}]});
      for (let k = 0; k < 5; k++) slab(t, F.f, e2 + 0.3 + ((e3 - e2 - 0.6) / 4) * k, 3.95, 0.24, 0.7, 0.55, C.sand, 0);
      addPolys(t, F.f, [{pts: [[e2 + 0.5, 13.52, 0.72], [e3 - 0.5, 13.52, 0.72], [e3 - 0.5, 14.0, 0.2], [e2 + 0.5, 14.0, 0.2]]}], C.tile);
      poly(t, F.f, 17.0, 13.9, [[-1.75, 0], [1.75, 0], [1.75, 1.4], [1.4, 2.2], [1.0, 3.3], [0.55, 4.1], [0, 4.4], [-0.55, 4.1], [-1.0, 3.3], [-1.4, 2.2], [-1.75, 1.4]], 1.3, C.b159, -0.9);
      gableLight(t, F, 17.0, 0.8, 15.0, 16.3, 0, 0.4);
      for (const s of [e2 + 0.3, e3 - 0.3]) { slab(t, F.f, s, 13.4, 0.5, 3.6, 1.02, C.b159, -0.3); slab(t, F.f, s, 17.0, 0.6, 0.22, 1.05, C.sand, -0.35); }
      // stone friezes, the eaves
      longBand(t, F, e1, e2, 13.2, 14.0, 0.08, C.sand);
      longBand(t, F, e3, LP, 13.8, 14.4, 0.08, C.sand);
      longBand(t, F, e1, e2, 14.95, 15.3, 0.5, C.sand);
      longBand(t, F, e3, LP, 14.95, 15.3, 0.5, C.sand);
      // the four dormers (register: vier dakkapellen met dubbele zesruits draairamen)
      for (const s of [8.15, 12.7, 21.4, 26.05]) {
        stripDormer(t, F, {t0: s - 1.0, t1: s + 1.0, y0: 15.3, y1: 16.65, out: -0.35, depth: 1.4, wall: C.stone, cap: C.tile,
          lights: [{s: s - 0.45, w: 0.75, y: [15.5, 16.45], o: SASH(2, 3)}, {s: s + 0.45, w: 0.75, y: [15.5, 16.45], o: SASH(2, 3)}]});
      }
      flushFaces(t);
    },
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fQuay, fPep],
    wall: C.b160,
    roof: C.slate,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.b160,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    wallFor: w => {
      const t = (w.cx - A[0]) * U[0] + (w.cz - A[1]) * U[1];
      return t < 12.7 ? C.b161 : t < 25.0 ? C.b160 : C.b159;
    },
    roofFor: s => {
      const r = s.rings[0], cx = r.reduce((m, p) => m + p[0], 0) / r.length, cz = r.reduce((m, p) => m + p[2], 0) / r.length;
      const t = (cx - A[0]) * U[0] + (cz - A[1]) * U[1];
      return roofSlope(s) > 12 ? (t > 25.3 ? C.tile : C.grey) : C.slate;
    },
    plain: () => true,
  });
}
