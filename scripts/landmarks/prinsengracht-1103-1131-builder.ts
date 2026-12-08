import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, mergeGableHalves, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import source from './prinsengracht-1103-1131-footprints.json';

/**
 * Prinsengracht 1103-1131 canal ensemble (11 panden, 7 Rijksmonumenten RM 4486-4492 + GM 207047,
 * anchored at BAG 0363100012182456).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/prinsengracht-1103-1131-brief.md:
 *  - Prinsengracht North canal front (76.7 m, W -> E):
 *     * #1103 (s 0..6.31, GM 207047): Neo-Renaissance red-brown brick with horizontal cream
 *       stone rustication, stoop and 1st-floor erker balcony;
 *     * #1105 (s 6.31..12.70, RM 4486): charcoal-brick 3-bay house with grey ground plinth and
 *       gable featuring twin triangular white-framed attic lights;
 *     * #1107 (s 12.70..17.16, RM 4487): brown-brick 3-bay house with garage doors & bell gable;
 *     * #1109 (s 17.16..25.19): 2-storey white-plastered coachhouse with wide dark steel-grid
 *       carriage window, flanking doors, 4 frieze lights and deep white cornice;
 *     * #1111-#1113 (s 25.19..37.73, RM 4488): brown-brick spout/neck gable beside charcoal 3-bay house;
 *     * #1115 (s 37.73..41.99, RM 4489): brown-brick 3-bay house with white cornice;
 *     * #1117 (s 41.99..46.18, RM 4490): brown-brick house with projecting white timber box erker;
 *     * #1123 (s 46.18..57.53, RM 4492): brown-brick house with ornate 4-ring oval transom doorway
 *       beside vertical white-panelled modernist bay towers;
 *     * #1125 (s 57.53..67.80): brown-brick house with 2-storey projecting white timber box erker;
 *     * #1129-#1131 (s 67.80..76.69, RM 4491): brown-brick #1129 beside charcoal corner mansion #1131.
 */
const C = {
  brick: 'brick',
  red: 'red',
  charcoal: 'greyBrick',
  stone: 'stone',
  plinth: 'concrete',
  frame: 'frame',
  dark: 'dark',
  walnut: 'bronze',
  tile: 'ochre',
  flatRoof: 'slate',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const SASH = (cols = 2, bars: number[] = [1.05]): OpenOpts => ({depth: 0.16, edge: 0.08, bar: 0.05, frame: C.frame, cols, bars});
const DOOR = (back: Col = C.walnut): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.15], back});
const SHOP = (cols = 3): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, cols, bars: [2.15]});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };

export function buildPrinsengracht11031131(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const dd = dropDoubledWalls(raw0.surfaces, raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.55 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const src: Src = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};

  const fCanal: Front = {
    tag: 'w06-164',
    a: [-0.10, 11.90],
    b: [73.75, -8.79],
    n: norm2(0.2697, 0.9630),
    ownEdge: true,
    segs: [
      // #1103 (pand 0, s 0..6.31, yt=15.25)
      {
        s: [0, 6.31],
        bands: [[1.65, C.plinth], [99, C.red]],
        wins: [
          {s: 1.05, w: 1.05, y: [1.85, 4.35], o: DOOR(C.dark)},
          {s: 3.15, w: 1.15, y: [1.85, 4.35], o: SASH(2)},
          {s: 5.25, w: 1.15, y: [1.85, 4.35], o: SASH(2)},
          {s: 4.20, w: 1.55, y: [0.25, 1.25], o: SASH(2, [])},
          ...[1.05, 3.15, 5.25].flatMap(s => [
            {s, w: 1.10, y: [5.05, 7.65] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [8.35, 10.65] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [11.35, 13.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #1105 charcoal brick (pand 1, s 6.31..12.70, step=11.58)
      {
        s: [6.31, 12.70],
        bands: [[3.25, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 7.45, w: 1.00, y: [0.35, 2.85], o: DOOR(C.dark)},
          {s: 9.55, w: 1.25, y: [0.45, 2.85], o: SASH(2)},
          {s: 11.65, w: 1.25, y: [0.45, 2.85], o: SASH(2)},
          ...[7.45, 9.55, 11.65].flatMap(s => [
            {s, w: 1.15, y: [3.85, 6.25] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [6.85, 9.05] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [9.65, 11.25] as [number, number], o: SASH(2, [])},
          ]),
        ],
      },
      // #1107 brown brick (pand 2, s 12.70..17.16, step=10.32)
      {
        s: [12.70, 17.16],
        bands: [[2.95, C.plinth], [99, C.brick]],
        wins: [
          {s: 14.05, w: 1.65, y: [0.20, 2.65], o: DOOR(C.dark)},
          {s: 16.15, w: 0.90, y: [0.20, 2.65], o: DOOR(C.dark)},
          ...[13.65, 14.95, 16.25].flatMap(s => [
            {s, w: 0.92, y: [3.55, 5.95] as [number, number], o: SASH(2)},
            {s, w: 0.92, y: [6.65, 8.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #1109 white plastered coachhouse (pand 3, s 17.16..25.19, step=9.35)
      {
        s: [17.16, 25.19],
        bands: [[99, C.stone]],
        wins: [
          {s: 18.00, w: 0.95, y: [0.20, 3.15], o: DOOR(C.walnut)},
          {s: 21.15, w: 3.15, y: [0.25, 3.15], o: SHOP(3)},
          {s: 24.30, w: 0.95, y: [0.20, 3.15], o: DOOR(C.walnut)},
          ...[18.00, 19.95, 21.95, 23.95].flatMap(s => [
            {s, w: 1.05, y: [4.15, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.45, 8.35] as [number, number], o: SASH(2, [])},
          ]),
        ],
      },
      // #1111 brown brick neck gable (pand 4 left, s 25.19..31.30, step=8.51)
      {
        s: [25.19, 31.30],
        bands: [[3.15, C.stone], [99, C.brick]],
        wins: [
          {s: 26.15, w: 0.90, y: [0.20, 2.85], o: DOOR(C.dark)},
          {s: 28.20, w: 1.85, y: [0.30, 2.85], o: SHOP(3)},
          {s: 30.25, w: 0.90, y: [0.20, 2.85], o: DOOR(C.dark)},
          ...[26.15, 28.20, 30.25].map(s => ({s, w: 1.15, y: [3.85, 6.45] as [number, number], o: SASH(2)})),
          {s: 28.20, w: 1.15, y: [7.05, 8.25], o: SASH(2, [])},
        ],
      },
      // #1113 charcoal brick (pand 4 right, s 31.30..37.73; w#245 yt=9.32)
      {
        s: [31.30, 37.73],
        bands: [[1.25, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 32.35, w: 1.05, y: [1.45, 3.95], o: SASH(2)},
          {s: 34.45, w: 1.05, y: [1.45, 3.95], o: SASH(2)},
          {s: 36.65, w: 1.00, y: [1.45, 3.95], o: DOOR(C.dark)},
          {s: 34.45, w: 1.35, y: [0.20, 0.95], o: SASH(2, [])},
          ...[32.35, 34.45, 36.65].flatMap(s => [
            {s, w: 1.05, y: [4.55, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.35, 9.00] as [number, number], o: SASH(2)},
          ]),
          {s: 32.35, w: 0.95, y: [9.65, 11.25], o: SASH(2, [])},
          {s: 36.65, w: 0.95, y: [9.65, 11.25], o: SASH(2, [])},
        ],
      },
      // #1115 (pand 5, s 37.73..41.99, step=9.78)
      {
        s: [37.73, 41.99],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 38.75, w: 0.95, y: [1.45, 3.95], o: SASH(2)},
          {s: 40.85, w: 0.95, y: [1.45, 3.95], o: DOOR(C.dark)},
          ...[38.75, 40.85].flatMap(s => [
            {s, w: 0.95, y: [4.55, 6.85] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [7.55, 9.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #1117 with projecting white box erker (pand 6, s 41.99..46.18, step=9.70)
      {
        s: [41.99, 46.18],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 43.05, w: 1.15, y: [0.25, 2.85], o: SHOP(2)},
          {s: 45.15, w: 0.95, y: [0.20, 2.85], o: DOOR(C.dark)},
          ...[43.05, 45.15].flatMap(s => [
            {s, w: 1.10, y: [4.05, 6.65] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [7.35, 9.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #1123 townhouse & modernist wing (pand 7, s 46.18..57.53; w#385 step=9.94, w#397 yt=9.96, w#378 step=13.70)
      {
        s: [46.18, 57.53],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 47.05, w: 1.05, y: [1.45, 4.00], o: SASH(2)},
          {s: 48.65, w: 1.05, y: [1.45, 4.00], o: SASH(2)},
          {s: 50.65, w: 0.90, y: [1.45, 4.15], o: DOOR(C.dark)},
          {s: 47.85, w: 1.45, y: [0.20, 0.95], o: SASH(2, [])},
          ...[47.05, 48.65].flatMap(s => [
            {s, w: 1.05, y: [4.65, 6.95] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.65, 9.55] as [number, number], o: SASH(2)},
          ]),
          {s: 50.85, w: 0.90, y: [4.65, 6.95], o: SASH(2)},
          {s: 50.85, w: 0.90, y: [7.65, 9.65], o: SASH(2)},
          {s: 50.85, w: 0.90, y: [10.45, 12.15], o: SASH(2)},
          // Modernist right bays (51.39..57.53)
          ...[52.85, 55.35].flatMap(s => [
            {s, w: 1.55, y: [0.40, 2.85] as [number, number], o: SHOP(2)},
            {s, w: 1.55, y: [3.65, 6.45] as [number, number], o: SASH(2)},
            {s, w: 1.55, y: [7.25, 9.95] as [number, number], o: SASH(2)},
            {s, w: 1.55, y: [10.75, 13.05] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #1125 with 2-storey white box erker (pand 8, s 57.53..67.80, yt=14.04..14.25)
      {
        s: [57.53, 67.80],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 58.60, w: 1.00, y: [0.35, 3.05], o: DOOR(C.dark)},
          ...[60.85, 63.35, 65.85].map(s => ({s, w: 1.35, y: [0.55, 3.05] as [number, number], o: SASH(2)})),
          ...[58.60, 60.85, 63.35, 65.85].flatMap(s => [
            {s, w: 1.35, y: [3.85, 6.45] as [number, number], o: SASH(2)},
            {s, w: 1.35, y: [7.15, 9.55] as [number, number], o: SASH(2)},
            {s, w: 1.30, y: [10.35, 12.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #1129 (pand 9, s 67.80..72.32, yt=14.03)
      {
        s: [67.80, 72.32],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 68.85, w: 0.95, y: [1.45, 3.95], o: DOOR(C.dark)},
          {s: 70.95, w: 1.25, y: [1.45, 3.95], o: SASH(2)},
          {s: 70.95, w: 1.15, y: [0.20, 0.95], o: SASH(2, [])},
          ...[68.85, 70.95].flatMap(s => [
            {s, w: 1.10, y: [4.65, 7.15] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [7.85, 10.05] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [10.75, 12.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #1131 charcoal corner mansion (pand 10, s 72.32..76.69, yt=14.31)
      {
        s: [72.32, 76.69],
        bands: [[1.75, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 73.35, w: 1.15, y: [2.15, 4.95], o: SASH(2)},
          {s: 75.45, w: 1.05, y: [2.15, 4.95], o: DOOR(C.dark)},
          {s: 73.35, w: 1.10, y: [0.35, 1.35], o: SASH(2, [])},
          ...[73.35, 75.45].flatMap(s => [
            {s, w: 1.10, y: [5.65, 8.05] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [8.75, 10.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      const bandBox = (s0: number, s1: number, y0: number, y1: number, dFront: number, col: Col) =>
        slab(tools, F.f, (s0 + s1) / 2, y0, s1 - s0, y1 - y0, dFront + 0.40, col, -0.40);
      // #1103 stone bands + stoop + balcony erker
      slab(tools, F.f, 1.05, 0, 1.55, 1.35, 1.65, C.plinth, -0.40);
      for (const yc of [4.65, 7.95, 10.95]) bandBox(0.05, 6.26, yc, yc + 0.24, 0.48, C.stone);
      slab(tools, F.f, 3.15, 4.40, 2.45, 0.45, 1.25, C.stone, -0.40);
      slab(tools, F.f, 2.05, 4.85, 0.25, 0.85, 1.20, C.dark, -0.40);
      slab(tools, F.f, 4.25, 4.85, 0.25, 0.85, 1.20, C.dark, -0.40);
      bandBox(0.05, 6.26, 13.75, 14.65, 0.55, C.stone);
      // #1105 gable loft triangles & #1107 bell gable shutters
      slab(tools, F.f, 9.55, 11.75, 1.10, 1.55, 0.85, C.stone, -0.40);
      slab(tools, F.f, 14.95, 11.25, 1.45, 1.55, 0.85, C.charcoal, -0.40);
      // #1109 deep white coachhouse cornice
      bandBox(17.22, 25.13, 8.65, 9.35, 0.55, C.stone);
      // #1111 sandstone neck gable & #1113 stoop + cornice
      slab(tools, F.f, 28.20, 8.65, 1.45, 3.10, 0.80, C.stone, -0.40);
      slab(tools, F.f, 36.65, 0, 1.45, 1.15, 1.45, C.plinth, -0.40);
      // #1117 projecting white timber box erker framing around 1st-floor windows (s 42..46.2)
      slab(tools, F.f, 44.10, 3.65, 3.60, 0.30, 1.05, C.stone, -0.40);
      slab(tools, F.f, 44.10, 6.72, 3.60, 0.30, 1.05, C.stone, -0.40);
      for (const se of [42.30, 44.10, 45.90]) {
        slab(tools, F.f, se, 3.96, 0.32, 2.75, 1.00, C.stone, -0.40);
      }
      // #1123 stoop + 4-ring ornate white doorway surround + vertical white precast bay piers
      slab(tools, F.f, 50.55, 0, 1.75, 1.25, 1.65, C.plinth, -0.40);
      slab(tools, F.f, 50.55, 4.20, 1.55, 0.40, 0.65, C.stone, -0.40);
      for (const sb of [51.75, 53.95, 54.25, 56.45]) {
        slab(tools, F.f, sb, 3.45, 0.45, 9.85, 0.85, C.stone, -0.40);
      }
      for (const ysp of [3.05, 6.60, 10.10]) {
        bandBox(52.00, 53.70, ysp, ysp + 0.48, 0.35, C.stone);
        bandBox(54.50, 56.20, ysp, ysp + 0.48, 0.35, C.stone);
      }
      // #1125 2-storey projecting white timber box erker framing around windows (s 59.8..64.6)
      for (const yeb of [3.40, 6.55, 9.65]) {
        slab(tools, F.f, 62.10, yeb, 4.40, 0.30, 0.85, C.stone, -0.40);
      }
      for (const sep of [59.80, 62.10, 64.55]) {
        slab(tools, F.f, sep, 3.71, 0.35, 2.83, 0.80, C.stone, -0.40);
        slab(tools, F.f, sep, 6.86, 0.35, 2.78, 0.80, C.stone, -0.40);
      }
      // #1129 & #1131 stoops + white crowning cornice
      slab(tools, F.f, 68.85, 0, 1.55, 1.25, 1.50, C.plinth, -0.40);
      slab(tools, F.f, 75.45, 0, 1.65, 1.55, 1.60, C.plinth, -0.40);
      bandBox(72.36, 76.64, 13.05, 14.05, 0.35, C.stone);
    },
  };

  // #1131 Amstel corner flank (9.90 m)
  const fEast: Front = {
    tag: 'w02-east',
    a: [73.77, -9.02],
    b: [70.81, -18.46],
    n: norm2(0.9542, -0.2993),
    ownEdge: true,
    segs: [{
      s: [0, 9.90],
      bands: [[1.75, C.plinth], [99, C.charcoal]],
      wins: [
        ...[1.85, 4.55, 7.25].map(s => ({s, w: 1.15, y: [2.15, 4.95] as [number, number], o: SASH(2)})),
        ...[1.85, 4.55, 7.25].flatMap(s => [
          {s, w: 1.10, y: [5.65, 8.05] as [number, number], o: SASH(2)},
          {s, w: 1.10, y: [8.75, 10.65] as [number, number], o: SASH(2)},
        ]),
      ],
    }],
    extra: (tools, F) => {
      longBand(tools, F, 0, 9.90, 13.05, 14.05, 0.35, C.stone);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.len < 3.6 || w.yt - w.yb < 3.0 || w.n[1] > -0.75;

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: [4.25, 6.45], pitch: 2.8, w: 1.05, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 10.0) rows.push({y: [7.25, 9.15], pitch: 2.8, w: 1.00, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fCanal, fEast],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 9.2,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
