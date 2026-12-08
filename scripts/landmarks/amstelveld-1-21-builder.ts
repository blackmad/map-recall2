import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, mergeGableHalves, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import source from './amstelveld-1-21-footprints.json';

/**
 * Amstelveld 1-21 square-front ensemble (10 contiguous panden, RM 270, 271, 272, 273 + GM
 * 202001, 202002, 202003 anchored at BAG 0363100012178607).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/amstelveld-1-21-brief.md:
 *  - Amstelveld West front (w01-254, 59.7 m, N -> S):
 *     * #1-3 (s 0.6..11.3, GM 202001): grand cream Neo-Renaissance corner block over grey plinth
 *       and red-and-cream rusticated ground floor, 1st-floor balustrade gallery & bracket cornice;
 *     * #7 (s 11.2..17.9, RM 270): brown-brick 3-bay house with dark charcoal pui & hoist beam;
 *     * #9 (s 17.5..23.8, GM 202002): red-brick Flemish Neo-Renaissance stepped gable over grey
 *       sandstone ground arches with cream horizontal sandstone bands;
 *     * #11-15 (s 23.8..41.6, GM 202003): brown-brick 2-3 bay canal houses, #13 with central door
 *       and small 1st-floor balcony;
 *     * #17 (s 41.6..47.6, RM 271): charcoal-brick 3-bay house with white timber pui;
 *     * #19-21 (s 47.6..59.6, RM 272, 273): charcoal-brick Cafe Marcella corner with red-and-white
 *       cafe awning wrapping onto Prinsengracht 1047A.
 *  - Kerkstraat 330 North return (w03-343, 11.7 m) & Prinsengracht 1047A South return (w02-164, 8.1 m).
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
const DOOR = (back: Col = C.walnut, barY = 1.95): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: barY > 0 ? [barY] : [], back});
const SHOP = (cols = 3, barY = 1.95): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, cols, bars: barY > 0 ? [barY] : []});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };

export function buildAmstelveld121(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const dd = dropDoubledWalls(raw0.surfaces, raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.55 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const src: Src = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never, 0.02) as never};

  const fWest: Front = {
    tag: 'w01-254',
    a: [-3.70, -0.10],
    b: [13.44, 57.04],
    n: norm2(-0.9578, 0.2873),
    ownEdge: true,
    segs: [
      // #1-3 Neo-Renaissance cream corner block (p0 s 0.58..5.81, p1 s 5.81..11.33)
      {
        s: [0, 5.81],
        bands: [[1.25, C.plinth], [99, C.stone]],
        wins: [
          ...[1.50, 3.25].map(s => ({s, w: 1.05, y: [1.35, 4.05] as [number, number], o: SASH(2)})),
          {s: 4.95, w: 1.05, y: [0.35, 4.05], o: DOOR(C.dark)},
          ...[1.50, 3.25, 4.95].flatMap(s => [
            {s, w: 1.05, y: [5.05, 8.35] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [9.15, 11.95] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [13.10, 15.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        s: [5.81, 11.33],
        bands: [[1.25, C.plinth], [99, C.stone]],
        wins: [
          {s: 6.75, w: 1.05, y: [0.35, 4.05], o: DOOR(C.dark)},
          ...[8.55, 10.25].map(s => ({s, w: 1.05, y: [1.35, 4.05] as [number, number], o: SASH(2)})),
          ...[6.75, 8.55, 10.25].flatMap(s => [
            {s, w: 1.05, y: [5.05, 8.35] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [9.15, 11.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #7 brown brick (p2, s 11.33..17.89, yt=14.35; wall joints at 12.94, 17.18)
      {
        s: [11.33, 17.89],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 12.15, w: 0.90, y: [0.25, 2.75], o: DOOR(C.dark)},
          {s: 15.10, w: 1.95, y: [0.25, 2.75], o: SHOP(3)},
          ...[12.15, 14.40, 16.25].flatMap(s => [
            {s, w: 1.00, y: [3.85, 6.45] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [7.25, 9.55] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [10.35, 12.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #9 Flemish Neo-Renaissance red brick stepped gable (p3, s 17.89..23.83)
      {
        s: [17.89, 23.83],
        bands: [[3.75, C.plinth], [99, C.red]],
        wins: [
          {s: 18.60, w: 1.05, y: [0.35, 3.15], o: DOOR(C.dark)},
          {s: 20.30, w: 1.15, y: [0.40, 3.15], o: SASH(2)},
          {s: 22.85, w: 1.05, y: [0.40, 3.15], o: SASH(2)},
          ...[18.60, 20.30, 22.85].flatMap(s => [
            {s, w: 1.05, y: [4.25, 6.95] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.75, 10.15] as [number, number], o: SASH(2)},
          ]),
          ...[18.60, 20.30].map(s => ({s, w: 1.05, y: [11.05, 13.15] as [number, number], o: SASH(2)})),
        ],
      },
      // #11 (p4, s 23.83..29.78, yt=11.12)
      {
        s: [23.83, 29.78],
        bands: [[1.10, C.plinth], [99, C.brick]],
        wins: [
          {s: 25.00, w: 0.95, y: [0.30, 2.95], o: DOOR(C.dark)},
          {s: 26.85, w: 1.05, y: [0.45, 2.95], o: SASH(2)},
          {s: 28.65, w: 1.05, y: [0.45, 2.95], o: SASH(2)},
          ...[25.00, 26.85, 28.65].flatMap(s => [
            {s, w: 1.05, y: [3.75, 6.25] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [6.95, 9.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #13 (p5, s 29.78..35.73; joints at 32.43..32.72, 34.79)
      {
        s: [29.78, 35.73],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 31.00, w: 1.15, y: [0.45, 2.95], o: SASH(2)},
          {s: 33.75, w: 1.15, y: [0.30, 2.95], o: DOOR(C.dark)},
          ...[31.00, 33.75].flatMap(s => [
            {s, w: 1.10, y: [3.85, 6.35] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [7.10, 9.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #15 (p6, s 35.73..41.63; split at 38.63..38.83)
      {
        s: [35.73, 41.63],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 37.20, w: 1.00, y: [0.30, 2.95], o: DOOR(C.dark)},
          {s: 40.20, w: 1.15, y: [0.45, 2.95], o: SASH(2)},
          ...[37.20, 40.20].flatMap(s => [
            {s, w: 1.10, y: [3.85, 6.35] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [7.10, 9.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #17 charcoal brick + white ground pui (p7, s 41.63..47.58, yt=12.85)
      {
        s: [41.63, 47.58],
        bands: [[3.25, C.stone], [99, C.charcoal]],
        wins: [
          {s: 42.85, w: 0.95, y: [0.25, 2.75], o: DOOR(C.dark)},
          {s: 45.45, w: 1.95, y: [0.25, 2.75], o: SHOP(3)},
          ...[42.85, 44.65, 46.45].flatMap(s => [
            {s, w: 1.05, y: [3.85, 6.35] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.15, 9.45] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [10.15, 11.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #19 Cafe Marcella corner (p8 s 47.58..53.55)
      {
        s: [47.58, 53.55],
        bands: [[99, C.charcoal]],
        wins: [
          {s: 48.95, w: 1.00, y: [0.25, 2.65], o: DOOR(C.dark)},
          {s: 51.45, w: 1.85, y: [0.25, 2.65], o: SHOP(3)},
          ...[48.95, 50.65, 52.35].flatMap(s => [
            {s, w: 1.00, y: [3.85, 6.15] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [6.85, 8.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      const box = (s0: number, s1: number, y0: number, y1: number, backD: number, frontD: number, col: Col) =>
        slab(tools, F.f, (s0 + s1) / 2, y0, s1 - s0, y1 - y0, frontD - backD, col, backD);
      // #1-3 (wall at rel d ~ -0.25): red horizontal rustication stripes between windows & balustrade gallery + cornices
      for (const yr of [1.45, 2.05, 2.65, 3.25, 3.85]) {
        for (const [a, c] of [[0.58, 0.90], [2.10, 2.65], [3.85, 4.35], [5.55, 6.15], [7.35, 7.95], [9.15, 9.65], [10.85, 11.25]] as const) {
          box(a, c, yr, yr + 0.16, -0.45, -0.14, C.red);
        }
      }
      box(0.58, 11.25, 4.40, 4.95, -0.45, 0.15, C.stone);
      box(0.58, 5.75, 15.85, 16.45, -0.45, 0.08, C.stone);
      box(5.85, 11.25, 12.65, 13.25, -0.45, 0.08, C.stone);
      // #7 white cornice & hoist beam (rel d ~ -0.18)
      box(11.40, 17.80, 13.35, 13.95, -0.35, 0.12, C.stone);
      slab(tools, F.f, 14.40, 13.70, 0.16, 0.16, 1.35, C.walnut, -0.35);
      // #9 sandstone bands & stepped gable (rel d ~ -0.10)
      for (const ys of [3.75, 7.20, 10.40]) box(17.95, 23.75, ys, ys + 0.22, -0.25, 0.15, C.stone);
      box(22.15, 23.60, 11.15, 14.05, -0.25, 0.12, C.red);
      box(22.05, 23.70, 14.05, 14.45, -0.25, 0.18, C.stone);
      // #11-15 cornices & #13 balcony (rel d ~ 0..+0.15)
      box(23.90, 29.70, 10.35, 10.95, -0.15, 0.28, C.stone);
      box(29.85, 35.65, 9.85, 10.45, -0.10, 0.35, C.stone);
      box(33.10, 34.40, 3.65, 4.45, -0.10, 0.65, C.charcoal);
      box(35.80, 38.55, 9.75, 10.25, -0.48, -0.05, C.stone);
      box(38.90, 41.55, 9.75, 10.25, -0.05, 0.45, C.stone);
      // #17-19 cornices & Cafe Marcella red-white awning (rel d ~ +0.20..+0.42)
      box(41.70, 47.50, 12.15, 12.75, 0.05, 0.55, C.stone);
      box(47.65, 53.45, 10.20, 10.75, 0.10, 0.62, C.stone);
      box(47.90, 53.50, 2.95, 3.45, 0.15, 1.35, C.red);
      box(47.90, 53.50, 2.82, 2.95, 0.15, 1.38, C.stone);
    },
  };

  // #21 (p9, s 53.88..58.93 on exact own plane so z=55 normal matches zero drift)
  const fWest21: Front = {
    tag: 'w01-254',
    a: [11.40, 51.62],
    b: [12.73, 56.50],
    n: norm2(-4.88, 1.33),
    ownEdge: true,
    segs: [{
      s: [0, 5.05],
      bands: [[99, C.charcoal]],
      wins: [
        {s: 1.35, w: 1.55, y: [0.25, 2.65], o: SHOP(2)},
        {s: 3.70, w: 1.55, y: [0.25, 2.65], o: SHOP(2)},
        ...[1.35, 3.70].flatMap(s => [
          {s, w: 1.15, y: [3.85, 6.15] as [number, number], o: SASH(2)},
          {s, w: 1.15, y: [6.85, 8.95] as [number, number], o: SASH(2)},
          {s, w: 1.10, y: [9.75, 11.55] as [number, number], o: SASH(2)},
        ]),
      ],
    }],
    extra: (tools, F) => {
      slab(tools, F.f, 2.52, 2.95, 4.90, 0.50, 1.10, C.red, -0.15);
      slab(tools, F.f, 2.52, 2.82, 4.90, 0.14, 1.12, C.stone, -0.15);
      slab(tools, F.f, 2.52, 11.95, 4.90, 0.60, 0.35, C.stone, -0.15);
    },
  };

  // North Kerkstraat 330 flank of #1 (11.68 m)
  const fNorth: Front = {
    tag: 'w03-343',
    a: [8.37, -4.57],
    b: [-2.86, -1.36],
    n: norm2(-0.2749, -0.9615),
    ownEdge: true,
    segs: [{
      s: [0, 11.68],
      bands: [[1.25, C.plinth], [99, C.stone]],
      wins: [
        ...[1.95, 4.45, 7.05, 9.75].flatMap(s => [
          {s, w: 1.05, y: [1.35, 4.05] as [number, number], o: SASH(2)},
          {s, w: 1.05, y: [5.05, 8.35] as [number, number], o: SASH(2)},
          {s, w: 1.05, y: [9.15, 11.95] as [number, number], o: SASH(2)},
          {s, w: 1.00, y: [13.10, 15.25] as [number, number], o: SASH(2)},
        ]),
      ],
    }],
    extra: (tools, F) => {
      for (const yr of [1.45, 2.05, 2.65, 3.25, 3.85]) {
        for (const [a, c] of [[0.30, 1.25], [2.65, 3.75], [5.15, 6.35], [7.75, 9.05], [10.45, 11.35]] as const) {
          slab(tools, F.f, (a + c) / 2, yr, c - a, 0.16, 0.25, C.red, -0.15);
        }
      }
      slab(tools, F.f, 5.84, 4.40, 11.40, 0.55, 0.45, C.stone, -0.15);
      slab(tools, F.f, 5.84, 15.85, 11.40, 0.60, 0.35, C.stone, -0.15);
    },
  };

  // South Prinsengracht 1047A flank of #21 (8.05 m)
  const fSouth: Front = {
    tag: 'w02-164',
    a: [13.19, 57.01],
    b: [20.93, 54.79],
    n: norm2(0.2759, 0.9612),
    ownEdge: true,
    segs: [{
      s: [0, 8.05],
      bands: [[99, C.charcoal]],
      wins: [
        {s: 1.65, w: 1.55, y: [0.25, 2.65], o: SHOP(2)},
        {s: 4.10, w: 1.55, y: [0.25, 2.65], o: SHOP(2)},
        {s: 6.45, w: 1.00, y: [0.25, 2.65], o: DOOR(C.walnut)},
        ...[1.65, 4.10, 6.45].flatMap(s => [
          {s, w: 1.05, y: [3.85, 6.15] as [number, number], o: SASH(2)},
          {s, w: 1.05, y: [6.85, 8.95] as [number, number], o: SASH(2)},
          {s, w: 1.00, y: [9.75, 11.55] as [number, number], o: SASH(2)},
        ]),
      ],
    }],
    extra: (tools, F) => {
      slab(tools, F.f, 3.80, 2.95, 7.20, 0.50, 1.10, C.red, -0.15);
      slab(tools, F.f, 3.80, 2.82, 7.20, 0.14, 1.12, C.stone, -0.15);
      slab(tools, F.f, 4.02, 12.15, 7.80, 0.55, 0.38, C.stone, -0.15);
    },
  };

  // Rear / inner-court walls face +x (+n[0] > 0.7)
  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.len < 3.6 || w.yt - w.yb < 3.0 || w.n[0] < 0.75;

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: [3.85, 6.15], pitch: 2.8, w: 1.05, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 9.2) rows.push({y: [6.95, 9.05], pitch: 2.8, w: 1.00, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fWest, fWest21, fNorth, fSouth],
    wall: C.brick,
    wallFor: w => (w.cx < 4 && w.cz < 12 ? C.stone : w.cz > 50 ? C.charcoal : C.brick),
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 11.0,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
