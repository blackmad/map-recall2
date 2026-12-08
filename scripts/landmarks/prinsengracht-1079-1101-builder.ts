import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, mergeGableHalves, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import source from './prinsengracht-1079-1101-footprints.json';

/**
 * Prinsengracht 1079-1101 canal ensemble (11 contiguous panden, 10 Rijksmonumenten RM 4475,
 * 4476, 4477, 4478, 4479, 4480, 4481 Schwartze-huis, 4482, 4483, 4484, 4485 anchored at
 * BAG 0363100012182939).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/prinsengracht-1079-1101-brief.md:
 *  - Prinsengracht North canal front (w01-164 extended across all 11 panden, 63.7 m, W -> E):
 *     * #1079-#1081 (s 0..13.55, RM 4477, 4475): brown-brick 3-bay canal houses with stone stoops
 *       and sandstone-trimmed halsgevels;
 *     * #1083-#1091 (s 13.55..35.39, RM 4476, 4478, 4481 Schwartze-huis): quartet of matching
 *       brown-brick halsgevels with paired white sculpted sandstone festoon medallions flanking
 *       loft windows, arched pediments, white-pilastered stoops and hoist beams;
 *     * #1093-#1095 (s 35.39..44.78, RM 4482, 4483): warm brown-brick 3-bay canal houses with
 *       grey stone plinths, stoops and white cornices;
 *     * #1097 (s 44.78..51.10): tall red-brown brick Neo-Renaissance house with horizontal cream
 *       sandstone courses, rusticated souterrain and deep white bracketed cornice;
 *     * #1099 (s 51.10..57.41, RM 4484): white-plastered 3-bay bell gable with red door & dark
 *       sash windows;
 *     * #1101 (s 57.41..63.71, RM 4485): brown-brick 3-bay townhouse with white cornice & stoop.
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
const DOOR = (back: Col = C.walnut, bars: number[] = [2.15]): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars, back});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };

export function buildPrinsengracht10791101(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const dd = dropDoubledWalls(raw0.surfaces, raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.55 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const src: Src = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};

  const R1: [number, number] = [4.55, 7.05];
  const R2: [number, number] = [7.75, 9.75];

  const fCanal: Front = {
    tag: 'w01-164',
    a: [-0.18, 11.51],
    b: [60.99, -6.31],
    n: norm2(0.2797, 0.9601),
    ownEdge: true,
    segs: [
      // #1079 (pand 0, s 0..7.26; w#26 step=11.96, w#18 yt=14.29, w#19 yt=12.28)
      {
        s: [0, 7.26],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 1.35, w: 1.15, y: [1.45, 4.00], o: SASH(2)},
          {s: 3.65, w: 1.15, y: [1.45, 4.00], o: SASH(2)},
          {s: 6.15, w: 1.00, y: [1.45, 4.00], o: DOOR(C.dark)},
          {s: 1.35, w: 1.05, y: [0.20, 0.95], o: SASH(2, [])},
          {s: 3.65, w: 1.05, y: [0.20, 0.95], o: SASH(2, [])},
          ...[1.35, 3.65, 6.15].flatMap(s => [R1, R2].map(y => ({s, w: 1.05, y, o: SASH(2)}))),
          {s: 4.05, w: 1.05, y: [10.45, 11.75], o: SASH(2, [])},
        ],
      },
      // #1081 (pand 1, s 7.26..13.55; w#44 s=7.26..10.22 step=2.72, w#45 0..2.73, w#42 2.74..9.96)
      {
        s: [7.26, 13.55],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 8.45, w: 0.95, y: [1.35, 2.60], o: DOOR(C.dark, [])},
          {s: 11.45, w: 1.10, y: [0.20, 0.95], o: SASH(2, [])},
          {s: 12.65, w: 1.10, y: [0.20, 0.95], o: SASH(2, [])},
          ...[11.45, 12.65].flatMap(s => [
            {s, w: 1.05, y: [2.85, 4.15] as [number, number], o: SASH(2, [])},
            {s, w: 1.05, y: [4.65, 6.95] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.65, 9.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #1083 (pand 2, s 13.55..17.74, yt=14.86)
      {
        s: [13.55, 17.74],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 14.35, w: 0.95, y: [1.45, 3.95], o: SASH(2)},
          {s: 15.65, w: 0.95, y: [1.45, 3.95], o: SASH(2)},
          {s: 16.95, w: 0.90, y: [1.45, 3.95], o: DOOR(C.dark)},
          {s: 14.95, w: 1.35, y: [0.20, 0.95], o: SASH(2, [])},
          ...[14.35, 15.65, 16.95].flatMap(s => [
            {s, w: 0.92, y: R1, o: SASH(2)},
            {s, w: 0.92, y: R2, o: SASH(2)},
          ]),
          {s: 15.65, w: 1.05, y: [10.45, 11.95], o: SASH(2)},
        ],
      },
      // #1085 (pand 3, s 17.74..21.87, step=11.76)
      {
        s: [17.74, 21.87],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 18.55, w: 0.90, y: [1.45, 3.95], o: DOOR(C.dark)},
          {s: 19.85, w: 0.95, y: [1.45, 3.95], o: SASH(2)},
          {s: 21.15, w: 0.95, y: [1.45, 3.95], o: SASH(2)},
          {s: 20.45, w: 1.35, y: [0.20, 0.95], o: SASH(2, [])},
          ...[18.55, 19.85, 21.15].flatMap(s => [R1, R2].map(y => ({s, w: 0.92, y, o: SASH(2)}))),
          {s: 19.85, w: 1.05, y: [10.35, 11.65], o: SASH(2, [])},
        ],
      },
      // #1087-#1089 (pand 4, s 21.87..30.73, twin halsgevels)
      {
        s: [21.87, 30.73],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: [
          // #1087 (21.87..26.03)
          {s: 23.65, w: 0.95, y: [1.45, 3.95], o: SASH(2)},
          {s: 25.05, w: 0.90, y: [1.45, 3.95], o: DOOR(C.dark)},
          {s: 23.65, w: 1.15, y: [0.20, 0.95], o: SASH(2, [])},
          ...[23.65, 25.05].flatMap(s => [R1, R2].map(y => ({s, w: 0.95, y, o: SASH(2)}))),
          {s: 24.35, w: 1.05, y: [10.35, 11.85], o: SASH(2)},
          // #1089 (26.03..30.73)
          {s: 26.95, w: 0.90, y: [1.45, 3.95], o: DOOR(C.dark)},
          {s: 28.45, w: 0.95, y: [1.45, 3.95], o: SASH(2)},
          {s: 29.85, w: 0.95, y: [1.45, 3.95], o: SASH(2)},
          {s: 29.15, w: 1.35, y: [0.20, 0.95], o: SASH(2, [])},
          ...[26.95, 28.45, 29.85].flatMap(s => [R1, R2].map(y => ({s, w: 0.95, y, o: SASH(2)}))),
          {s: 28.45, w: 1.05, y: [10.35, 11.85], o: SASH(2)},
        ],
      },
      // #1091 Schwartze-huis (pand 5, s 30.73..35.39, yt=14.68)
      {
        s: [30.73, 35.39],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 31.65, w: 0.90, y: [1.45, 3.95], o: DOOR(C.dark)},
          {s: 33.15, w: 0.95, y: [1.45, 3.95], o: SASH(2)},
          {s: 34.55, w: 0.95, y: [1.45, 3.95], o: SASH(2)},
          {s: 33.85, w: 1.35, y: [0.20, 0.95], o: SASH(2, [])},
          ...[31.65, 33.15, 34.55].flatMap(s => [R1, R2].map(y => ({s, w: 0.95, y, o: SASH(2)}))),
          {s: 33.15, w: 1.05, y: [10.35, 11.85], o: SASH(2)},
        ],
      },
      // #1093 (pand 6, s 35.39..40.12; w#208 0..5.71)
      {
        s: [35.39, 40.12],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 36.25, w: 0.90, y: [1.45, 3.95], o: DOOR(C.dark)},
          {s: 37.85, w: 0.95, y: [1.45, 3.95], o: SASH(2)},
          {s: 39.25, w: 0.95, y: [1.45, 3.95], o: SASH(2)},
          {s: 38.55, w: 1.35, y: [0.20, 0.95], o: SASH(2, [])},
        ],
      },
      // #1095 (pand 7, s 40.12..44.78; w#242 step=5.71, w#228 yt=14.55)
      {
        s: [40.12, 44.78],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 41.05, w: 0.95, y: [1.45, 3.95], o: SASH(2)},
          {s: 43.75, w: 1.00, y: [1.45, 3.95], o: DOOR(C.dark)},
          {s: 41.05, w: 0.95, y: [0.20, 0.95], o: SASH(2, [])},
          ...[R1, R2, [10.35, 11.95] as [number, number]].map(y => ({s: 43.75, w: 1.00, y, o: SASH(2)})),
        ],
      },
      // #1097 Neo-Renaissance red brick with horizontal stone bands (pand 8, s 44.78..51.10, step=14.55)
      {
        s: [44.78, 51.10],
        bands: [[1.65, C.plinth], [99, C.red]],
        wins: [
          {s: 45.95, w: 1.10, y: [1.85, 4.35], o: SASH(2)},
          {s: 47.95, w: 1.10, y: [1.85, 4.35], o: SASH(2)},
          {s: 49.95, w: 1.05, y: [1.85, 4.35], o: DOOR(C.dark)},
          {s: 46.95, w: 1.65, y: [0.25, 1.25], o: SASH(2, [])},
          ...[45.95, 47.95, 49.95].flatMap(s => [
            {s, w: 1.10, y: [5.05, 7.65] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [8.35, 10.65] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [11.35, 13.05] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #1099 white-plastered bell gable (pand 9, s 51.10..57.41, step=14.37)
      {
        s: [51.10, 57.41],
        bands: [[1.25, C.plinth], [99, C.stone]],
        wins: [
          {s: 52.15, w: 1.00, y: [1.45, 4.05], o: DOOR(C.red)},
          {s: 54.25, w: 1.10, y: [1.45, 4.05], o: SASH(2)},
          {s: 56.35, w: 1.10, y: [1.45, 4.05], o: SASH(2)},
          {s: 55.30, w: 1.55, y: [0.20, 0.95], o: SASH(2, [])},
          ...[52.15, 54.25, 56.35].flatMap(s => [
            {s, w: 1.10, y: [4.75, 7.35] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [8.05, 10.25] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [10.95, 12.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #1101 (pand 10, s 57.41..63.71, yt=14.62)
      {
        s: [57.41, 63.71],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 58.55, w: 1.10, y: [1.45, 4.00], o: SASH(2)},
          {s: 60.55, w: 1.10, y: [1.45, 4.00], o: SASH(2)},
          {s: 62.65, w: 1.00, y: [1.45, 4.00], o: DOOR(C.dark)},
          {s: 59.55, w: 1.55, y: [0.20, 0.95], o: SASH(2, [])},
          ...[58.55, 60.55, 62.65].flatMap(s => [
            {s, w: 1.05, y: [4.65, 7.15] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.85, 10.05] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [10.75, 12.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      const bandBox = (s0: number, s1: number, y0: number, y1: number, dFront: number, col: Col) =>
        slab(tools, F.f, (s0 + s1) / 2, y0, s1 - s0, y1 - y0, dFront + 0.35, col, -0.35);
      // Canal stone stoops across the row (#1079..#1101)
      for (const ss of [6.15, 8.45, 16.95, 18.55, 25.05, 26.95, 31.65, 36.25, 43.75, 49.95, 52.15, 62.65]) {
        slab(tools, F.f, ss, 0, 1.50, 1.25, 1.45, C.plinth, -0.35);
      }
      // Quartet of sculpted halsgevels (#1083, #1085, #1087, #1089, #1091) with paired festoon medallions & arched pediments
      for (const [sg, yb] of [[15.65, 12.20], [19.85, 11.80], [24.35, 12.20], [28.45, 12.20], [33.15, 12.20]] as const) {
        slab(tools, F.f, sg - 1.15, yb - 1.15, 0.55, 0.75, 0.65, C.stone, -0.35);
        slab(tools, F.f, sg + 1.15, yb - 1.15, 0.55, 0.75, 0.65, C.stone, -0.35);
        slab(tools, F.f, sg - 0.95, yb, 0.42, 2.55, 0.65, C.stone, -0.35);
        slab(tools, F.f, sg + 0.95, yb, 0.42, 2.55, 0.65, C.stone, -0.35);
        slab(tools, F.f, sg, yb + 2.65, 1.95, 0.55, 0.70, C.stone, -0.35);
        slab(tools, F.f, sg, yb + 2.35, 0.16, 0.16, 1.40, C.walnut, -0.35);
      }
      // #1097 horizontal cream sandstone courses & deep bracketed cornice
      for (const yc of [4.65, 7.95, 10.95, 13.30]) {
        bandBox(44.78, 51.10, yc, yc + 0.24, 0.24, C.stone);
      }
      bandBox(44.78, 51.10, 13.70, 14.55, 0.42, C.stone);
      slab(tools, F.f, 47.95, 14.20, 0.18, 0.18, 1.40, C.walnut, -0.35);
      // #1099 white bell gable crest & hoist beam
      slab(tools, F.f, 54.25, 13.85, 2.25, 1.85, 0.65, C.stone, -0.35);
      slab(tools, F.f, 54.25, 15.15, 0.16, 0.16, 1.40, C.walnut, -0.35);
      // #1101 white crowning cornice & hoist beam
      bandBox(57.41, 63.71, 13.55, 14.55, 0.35, C.stone);
      slab(tools, F.f, 60.55, 14.15, 0.16, 0.16, 1.30, C.walnut, -0.35);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.len < 3.6 || w.yt - w.yb < 3.0 || w.n[1] > -0.75;

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: [4.55, 6.75], pitch: 2.8, w: 1.05, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 10.0) rows.push({y: [7.55, 9.45], pitch: 2.8, w: 1.00, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fCanal],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
