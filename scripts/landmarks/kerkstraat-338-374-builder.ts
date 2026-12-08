import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, mergeGableHalves, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import source from './kerkstraat-338-374-footprints.json';

/**
 * Kerkstraat 338-374 street ensemble (11 contiguous panden, RM 2942, 2943, 2944 + GM 200553,
 * 211012 anchored at BAG 0363100012178612).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/kerkstraat-338-374-brief.md:
 *  - Kerkstraat South front (w01-344, 82.4 m, E -> W):
 *     * #374 (s 0..13.86, RM 2944): low historic brown-brick workshop/house with white timber pui
 *       and set-back tiled upper storey;
 *     * #366 (s 13.86..17.90): tall red-brown brick Neo-Renaissance house with cream stone bands
 *       and mansard dormer;
 *     * #364 (s 17.90..22.91, RM 2943): 3-bay brown-brick house with white timber pui & pediment;
 *     * #362 (s 23.01..27.25): 2-bay brown-brick house with dark ground pui, cornice & dormer;
 *     * #360, #354-356, #348-352 (s 27.25..56.54): cream-stuccoed 1980s apartment blocks over
 *       dark slate-charcoal plinths with projecting curved glass stairwell bays, Juliet balconies
 *       and exposed timber roof pergola beams;
 *     * #346 (s 56.68..60.90): low 2-storey white-plastered house over dark plinth;
 *     * #342-344 (s 60.89..73.50, GM 200553): red-brown brick Neo-Renaissance mansion with canted
 *       2-storey bay windows, arched upper lights, oculus and stepped gable;
 *     * #340 & #338 (s 73.50..82.40, GM 211012, RM 2942): dark brown-brick historic corner houses
 *       with white timber puien and steep tiled gables.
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

export function buildKerkstraat338374(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const dd = dropDoubledWalls(raw0.surfaces, raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.55 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const src: Src = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};

  const fKerk: Front = {
    tag: 'w01-344',
    a: [76.21, -25.16],
    b: [-2.99, -2.42],
    n: norm2(-0.2761, -0.9611),
    ownEdge: true,
    segs: [
      // #374 (pand 10, s 0..13.86; w#221 step=5.32, w#230-231 step=5.02, w#232 yt=8.92)
      {
        s: [0, 13.86],
        bands: [[2.95, C.stone], [99, C.brick]],
        wins: [
          ...[1.35, 3.65, 6.25, 8.75, 11.45, 13.15].map(s => ({s, w: 1.35, y: [0.25, 2.75] as [number, number], o: SHOP(2)})),
          ...[1.35, 3.65, 6.25, 8.75].map(s => ({s, w: 1.25, y: [3.45, 4.95] as [number, number], o: SASH(2, [])})),
        ],
      },
      // #366 Neo-Renaissance red brick (pand 9, s 13.86..17.90, step=11.37)
      {
        s: [13.86, 17.90],
        bands: [[1.15, C.plinth], [99, C.red]],
        wins: [
          {s: 15.35, w: 0.95, y: [0.30, 2.75], o: DOOR(C.dark)},
          {s: 16.65, w: 1.00, y: [0.35, 2.75], o: SASH(2)},
          ...[15.35, 16.65].flatMap(s => [
            {s, w: 1.00, y: [3.65, 6.35] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [7.05, 9.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #364 (pand 8, s 17.90..22.91, step=6.65)
      {
        s: [17.90, 22.91],
        bands: [[2.95, C.stone], [99, C.brick]],
        wins: [
          {s: 18.85, w: 0.90, y: [0.20, 2.65], o: DOOR(C.dark)},
          {s: 20.65, w: 1.25, y: [0.25, 2.65], o: SHOP(2)},
          {s: 22.05, w: 0.90, y: [0.20, 2.65], o: DOOR(C.dark)},
          ...[18.85, 20.45, 22.05].map(s => ({s, w: 1.05, y: [3.55, 5.95] as [number, number], o: SASH(2)})),
        ],
      },
      // #362 (pand 7, s 23.01..27.25, step=10.04)
      {
        s: [22.91, 27.25],
        bands: [[3.05, C.charcoal], [99, C.brick]],
        wins: [
          {s: 24.10, w: 1.05, y: [0.25, 2.65], o: DOOR(C.dark)},
          {s: 26.05, w: 1.25, y: [0.25, 2.65], o: SHOP(2)},
          ...[24.10, 26.05].flatMap(s => [
            {s, w: 1.05, y: [3.65, 6.05] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [6.75, 8.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #348-360 modern cream apartment blocks (pands 6, 5, 4, s 27.25..56.54, yt=11.41)
      {
        s: [27.25, 56.54],
        bands: [[2.65, C.charcoal], [99, C.stone]],
        wins: [
          ...[29.0, 31.5, 34.0, 37.5, 40.0, 42.5, 46.5, 48.5, 51.0, 54.5].flatMap((s, k) => [
            {s, w: k % 3 === 1 ? 1.55 : 1.15, y: [0.25, 2.40] as [number, number], o: k % 3 === 1 ? DOOR(C.dark, 1.85) : SHOP(2, 1.85)},
            {s, w: 1.35, y: [3.05, 5.15] as [number, number], o: SASH(2)},
            {s, w: 1.35, y: [5.85, 7.85] as [number, number], o: SASH(2)},
            {s, w: 1.35, y: [8.55, 10.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #346 (pand 3, s 56.54..60.90, yt=7.66)
      {
        s: [56.54, 60.90],
        bands: [[2.65, C.charcoal], [99, C.stone]],
        wins: [
          {s: 57.65, w: 1.15, y: [0.25, 2.40], o: DOOR(C.dark, 1.85)},
          {s: 59.65, w: 1.45, y: [0.30, 2.40], o: SHOP(2, 1.85)},
          ...[57.65, 59.65].map(s => ({s, w: 1.15, y: [3.65, 6.25] as [number, number], o: SASH(2)})),
        ],
      },
      // #342-344 Neo-Renaissance red brick mansion (pand 2, s 60.90..73.50; w#74/26 step=13.44, w#31 yt=13.66)
      {
        s: [60.90, 73.50],
        bands: [[1.15, C.plinth], [99, C.red]],
        wins: [
          {s: 62.20, w: 1.00, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 64.90, w: 1.55, y: [0.40, 2.85], o: SASH(2)},
          {s: 68.10, w: 1.55, y: [0.40, 2.85], o: SASH(2)},
          {s: 71.40, w: 1.55, y: [0.40, 2.85], o: SASH(2)},
          ...[62.20, 64.90, 68.10, 71.40].flatMap(s => [
            {s, w: 1.35, y: [3.65, 6.45] as [number, number], o: SASH(2)},
            {s, w: 1.35, y: [7.25, 9.75] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [10.45, 12.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #340 & #338 historic corner (pands 1, 0, s 73.50..82.40, step=4.92)
      {
        s: [73.50, 82.40],
        bands: [[2.95, C.stone], [99, C.brick]],
        wins: [
          {s: 74.60, w: 0.95, y: [0.20, 2.75], o: DOOR(C.dark)},
          {s: 76.50, w: 1.55, y: [0.25, 2.75], o: SHOP(2)},
          {s: 79.10, w: 1.55, y: [0.25, 2.75], o: SHOP(2)},
          {s: 81.30, w: 0.95, y: [0.20, 2.75], o: DOOR(C.dark)},
          ...[74.60, 76.50, 79.10, 81.30].map(s => ({s, w: 1.05, y: [3.35, 4.75] as [number, number], o: SASH(2, [])})),
        ],
      },
    ],
    extra: (tools, F) => {
      const bandBox = (s0: number, s1: number, y0: number, y1: number, dFront: number, col: Col) =>
        slab(tools, F.f, (s0 + s1) / 2, y0, s1 - s0, y1 - y0, dFront + 0.20, col, -0.20);
      // #366 stone bands & cornice
      for (const yc of [3.20, 6.60, 9.85]) bandBox(13.92, 17.85, yc, yc + 0.22, 0.55, C.stone);
      bandBox(13.92, 17.85, 10.65, 11.28, 0.65, C.stone);
      // #364 & #362 cornices
      bandBox(17.96, 22.85, 6.15, 6.58, 0.55, C.stone);
      bandBox(23.06, 27.20, 9.35, 9.95, 0.55, C.stone);
      // #348-360 projecting curved glass stairwell bays & pergola beams
      for (const st of [31.5, 40.0, 48.5]) {
        slab(tools, F.f, st - 0.95, 2.65, 0.28, 8.65, 0.70, C.stone, -0.20);
        slab(tools, F.f, st + 0.95, 2.65, 0.28, 8.65, 0.70, C.stone, -0.20);
        slab(tools, F.f, st, 11.46, 1.85, 0.32, 0.85, C.walnut, -0.15);
      }
      bandBox(27.30, 56.50, 10.90, 11.30, 0.45, C.stone);
      // #342-344 Neo-Renaissance stone bands & projecting canted bay piers
      for (const yc of [3.20, 6.75, 10.05]) bandBox(60.96, 73.44, yc, yc + 0.24, 0.35, C.stone);
      for (const sb of [63.55, 66.25, 69.75, 72.95]) {
        slab(tools, F.f, sb, 3.45, 0.40, 6.50, 0.45, C.stone, -0.20);
      }
      bandBox(60.96, 73.44, 12.95, 13.55, 0.45, C.stone);
      // #340 & #338 gable hoist beams
      slab(tools, F.f, 75.60, 9.05, 0.16, 0.16, 1.45, C.walnut, -0.45);
      slab(tools, F.f, 80.15, 10.45, 0.16, 0.16, 1.45, C.walnut, -0.45);
    },
  };

  // #338 West corner return (5.95 m)
  const fWest: Front = {
    tag: 'w02-252',
    a: [-3.09, -2.20],
    b: [-1.39, 3.51],
    n: norm2(-0.9582, 0.2860),
    ownEdge: true,
    segs: [{
      s: [0, 5.95],
      bands: [[2.95, C.stone], [99, C.brick]],
      wins: [
        {s: 1.65, w: 1.45, y: [0.25, 2.75], o: SHOP(2)},
        {s: 4.35, w: 1.45, y: [0.25, 2.75], o: SHOP(2)},
        ...[1.65, 4.35].map(s => ({s, w: 1.15, y: [3.85, 6.15] as [number, number], o: SASH(2)})),
      ],
    }],
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.len < 3.6 || w.yt - w.yb < 3.0 || w.n[1] < 0.75;

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: [3.85, 6.05], pitch: 2.8, w: 1.05, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 9.0) rows.push({y: [6.75, 8.75], pitch: 2.8, w: 1.00, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fKerk, fWest],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 5.0,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
