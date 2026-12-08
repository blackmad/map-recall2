import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, mergeGableHalves, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import source from './kerkstraat-386-412-footprints.json';

/**
 * Kerkstraat 386-412 street ensemble (9 contiguous panden, 4 Rijksmonumenten RM 2948, 2949,
 * 2950 + RM 396-400 anchored at BAG 0363100012172019).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/kerkstraat-386-412-brief.md:
 *  - Kerkstraat South front (w01-343, 65.2 m, E -> W):
 *     * #412 (s 0..4.10): red-brown brick Neo-Renaissance house with horizontal stone bands;
 *     * #410 & #408 (s 4.10..13.65, RM 2950): paired brown-brick houses with sandstone bell gables;
 *     * #406 (s 13.65..17.96, RM 2949): brown-brick 3-bay house with spout gable;
 *     * #404 (s 17.96..23.16): dark brown-brick house with tall 2-storey white timber pui;
 *     * #402 (s 23.16..27.30, RM 2948): charcoal-brick 2-bay bell gable with white shopfront;
 *     * #396-400 (s 27.30..36.07): narrow historic brick/white-plastered duo;
 *     * #390-394 & #386-388 (s 36.12..65.15): pale cream modernist apartment block over dark
 *       charcoal brick plinth with ribbon windows, projecting box bay erkers and set-back top.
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

export function buildKerkstraat386412(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.55 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, raw0.surfacePand);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const src: Src = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never, 0.02) as never};

  const fKerk: Front = {
    tag: 'w01-343',
    a: [53.69, -22.53],
    b: [-8.53, -3.17],
    n: norm2(-0.2970, -0.9549),
    ownEdge: true,
    segs: [
      // #412 (pand 8, s 0..4.10, step=13.18)
      {
        s: [0, 4.10],
        bands: [[1.15, C.plinth], [99, C.red]],
        wins: [
          {s: 1.15, w: 1.05, y: [0.30, 2.75], o: SASH(2)},
          {s: 2.95, w: 1.05, y: [0.30, 2.75], o: DOOR(C.dark)},
          ...[1.15, 2.95].flatMap(s => [
            {s, w: 1.05, y: [3.65, 6.15] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [6.85, 9.15] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [9.85, 11.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #410 (pand 7, s 4.10..9.41, step=13.18/13.82)
      {
        s: [4.10, 9.41],
        bands: [[3.15, C.charcoal], [99, C.brick]],
        wins: [
          {s: 5.95, w: 1.55, y: [0.20, 2.75], o: SHOP(2)},
          {s: 8.15, w: 0.95, y: [0.20, 2.75], o: DOOR(C.dark)},
          ...[5.95, 8.15].flatMap(s => [
            {s, w: 1.15, y: [3.85, 6.25] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [6.95, 9.15] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [9.85, 11.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #408 (pand 6, s 9.41..13.65, step=9.62)
      {
        s: [9.41, 13.65],
        bands: [[3.15, C.charcoal], [99, C.brick]],
        wins: [
          {s: 10.65, w: 0.90, y: [0.20, 2.75], o: DOOR(C.dark)},
          {s: 12.40, w: 1.45, y: [0.25, 2.75], o: SHOP(2)},
          ...[10.65, 12.55].flatMap(s => [
            {s, w: 1.00, y: [3.85, 6.25] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [6.95, 9.05] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #406 (pand 5, s 13.65..17.96, step=9.36)
      {
        s: [13.65, 17.96],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 14.70, w: 0.95, y: [0.35, 2.75], o: DOOR(C.dark)},
          {s: 15.80, w: 0.90, y: [0.45, 2.75], o: SASH(2)},
          {s: 16.95, w: 0.90, y: [0.45, 2.75], o: SASH(2)},
          ...[14.70, 15.80, 16.95].flatMap(s => [
            {s, w: 0.90, y: [3.65, 6.05] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [6.75, 8.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #404 tall 2-storey white pui (pand 4, s 17.96..23.16, step=9.10)
      {
        s: [17.96, 23.16],
        bands: [[5.95, C.stone], [99, C.brick]],
        wins: [
          {s: 19.10, w: 0.95, y: [0.20, 2.75], o: DOOR(C.dark)},
          {s: 21.15, w: 2.10, y: [0.25, 2.75], o: SHOP(3)},
          ...[19.10, 20.60, 22.10].map(s => ({s, w: 0.95, y: [3.25, 5.65] as [number, number], o: SASH(2)})),
          ...[19.35, 21.85].map(s => ({s, w: 1.15, y: [6.45, 8.65] as [number, number], o: SASH(2)})),
        ],
      },
      // #402 (pand 3, s 23.16..27.30, step=9.10)
      {
        s: [23.16, 27.30],
        bands: [[3.15, C.stone], [99, C.charcoal]],
        wins: [
          {s: 24.30, w: 1.15, y: [0.25, 2.75], o: SHOP(2)},
          {s: 26.20, w: 0.95, y: [0.20, 2.75], o: DOOR(C.dark)},
          ...[24.30, 26.20].flatMap(s => [
            {s, w: 1.10, y: [3.85, 6.15] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [6.75, 8.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #396-400 (pand 2, s 27.30..36.07; step=9.37..11.93)
      {
        s: [27.30, 36.07],
        bands: [[3.15, C.stone], [99, C.charcoal]],
        wins: [
          {s: 28.45, w: 1.15, y: [0.25, 2.75], o: SHOP(2)},
          {s: 30.25, w: 1.15, y: [0.25, 2.75], o: DOOR(C.dark)},
          {s: 33.85, w: 1.85, y: [0.25, 2.75], o: SHOP(3)},
          ...[28.45, 30.25].flatMap(s => [
            {s, w: 1.00, y: [3.85, 6.15] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [6.75, 8.75] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [9.45, 11.25] as [number, number], o: SASH(2)},
          ]),
          ...[32.85, 34.85].flatMap(s => [
            {s, w: 1.05, y: [3.85, 6.15] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [6.75, 8.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #386-394 modern cream apartment block (pands 1, 0, s 36.12..65.15, step=8.03)
      {
        s: [36.07, 65.15],
        bands: [[2.95, C.charcoal], [99, C.stone]],
        wins: [
          ...[37.8, 40.7, 43.3, 46.2, 49.0, 52.0, 55.0, 58.0, 61.0, 63.8].flatMap((s, k) => [
            {s, w: k % 3 === 1 ? 1.05 : 1.75, y: [0.35, 2.50] as [number, number], o: k % 3 === 1 ? DOOR(C.dark, 1.85) : SHOP(2, 1.85)},
            {s, w: 1.95, y: [3.35, 5.15] as [number, number], o: SASH(3)},
            {s, w: 1.95, y: [5.85, 7.65] as [number, number], o: SASH(3)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      const bandBox = (s0: number, s1: number, y0: number, y1: number, dFront: number, col: Col) =>
        slab(tools, F.f, (s0 + s1) / 2, y0, s1 - s0, y1 - y0, dFront + 0.45, col, -0.45);
      // #412 cream stone bands & stepped gable crest
      for (const yc of [3.35, 6.45, 9.45]) bandBox(0.05, 4.05, yc, yc + 0.22, 0.35, C.stone);
      // #410, #408 bell gables + #406, #404 spout gables + #402 bell gable
      for (const [sg, yb] of [[6.75, 13.80], [11.65, 9.75], [25.25, 9.15]] as const) {
        slab(tools, F.f, sg - 0.90, yb, 0.42, 2.40, 0.70, C.stone, -0.45);
        slab(tools, F.f, sg + 0.90, yb, 0.42, 2.40, 0.70, C.stone, -0.45);
        slab(tools, F.f, sg, yb + 2.45, 1.85, 0.50, 0.72, C.stone, -0.45);
        slab(tools, F.f, sg, yb + 2.15, 0.16, 0.16, 1.45, C.walnut, -0.45);
      }
      for (const [sg, yb] of [[15.80, 9.45], [20.60, 9.15]] as const) {
        slab(tools, F.f, sg, yb + 2.55, 0.16, 0.16, 1.45, C.walnut, -0.45);
      }
      // Modernist #386-394 projecting bay-window piers & eaves band
      for (const sp of [39.15, 41.90, 47.60, 50.50, 56.50, 59.50, 62.40]) {
        slab(tools, F.f, sp, 3.15, 0.36, 4.85, 0.95, C.stone, -0.45);
      }
      bandBox(36.15, 65.05, 7.80, 8.15, 0.55, C.stone);
    },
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
    fronts: [fKerk],
    wall: C.brick,
    wallFor: w => (w.yb > 8.5 && w.cx < 20 ? C.stone : C.brick),
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 8.5,
    setbackColour: C.stone,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => {
      const xs = s.rings[0].map(p => p[0]);
      const cx = xs.reduce((a, c) => a + c, 0) / xs.length;
      if (cx < 20) return C.flatRoof;
      return roofSlope(s) > 12 ? C.tile : C.flatRoof;
    },
    zoned: zoneForWall,
    plain: isPlain,
  });
}
