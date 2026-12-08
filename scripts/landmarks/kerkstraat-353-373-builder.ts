import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, mergeGableHalves, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import source from './kerkstraat-353-373-footprints.json';

/**
 * Kerkstraat 353-373 street row (10 contiguous panden, anchored at BAG 0363100012178574).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/kerkstraat-353-373-brief.md:
 *  - w01-163 extended across all 10 panden (s 2.14..61.57):
 *     * #353-#355 (pands 0-1, s 2.14..16.93): plastered/light brick wide street buildings with dark
 *       ground garage/shop portals & white cornice;
 *     * #357-#363 (pands 2-5, s 16.93..40.90): cream-white plastered facades with wide ground shop/carriage
 *       bays, multipane sashes & stepped gables;
 *     * #365 (pand 6, s 40.90..46.71): cream-plastered / light-brick 3-bay house;
 *     * #367 (pand 7, s 46.71..50.34, RM 2877): 1938 dark charcoal 3-bay house with white-trimmed windows
 *       and sharp puntgevel above dark timber shopfront;
 *     * #369 (pand 8, s 50.34..54.03): brown-brick 2-bay house with neck gable;
 *     * #371-373 (pand 9, s 54.03..61.57): brown-brick 2-bay facades with white sandstone lintels & red-tiled roof.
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

const RG: [number, number] = [1.20, 3.60];
const R1: [number, number] = [4.45, 6.85];
const R2: [number, number] = [7.55, 9.65];
const R3: [number, number] = [10.45, 12.15];

const SASH = (cols = 2): OpenOpts => ({depth: 0.16, edge: 0.08, bar: 0.05, frame: C.frame, cols, bars: [1.05]});
const DOOR = (back: Col = C.walnut): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.15], back});
const SHOP = (cols = 3): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, cols, bars: [2.15]});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };

export function buildKerkstraat353373(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const dd = dropDoubledWalls(raw0.surfaces, raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.55 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const src: Src = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};

  const fKerkstraat: Front = {
    tag: 'w01-163',
    a: [-3.0, 10.5],
    b: [56.16, -7.56],
    n: norm2(0.292, 0.9564),
    ownEdge: true,
    segs: [
      // #353-#355 (pands 0-1, s 2.14..16.93)
      {
        s: [2.14, 16.93],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 4.5, w: 2.35, y: [0.40, 3.25], o: SHOP(3)},
          {s: 8.6, w: 2.35, y: [0.40, 3.25], o: SHOP(3)},
          {s: 12.8, w: 1.15, y: [0.40, 3.30], o: DOOR(C.dark)},
          {s: 15.2, w: 1.55, y: [0.40, 3.25], o: SASH(2)},
          ...[3.8, 6.2, 8.6, 11.0, 13.4, 15.6].flatMap(s => [R1, R2].map(y => ({s, w: 1.10, y, o: SASH(2)}))),
        ],
      },
      // #357-#363 cream-white plastered facades (pands 2-5, s 16.93..40.90)
      {
        s: [16.93, 40.90],
        bands: [[1.15, C.plinth], [99, C.stone]],
        wins: [
          {s: 19.3, w: 2.25, y: [0.40, 3.25], o: SHOP(3)},
          {s: 23.6, w: 2.25, y: [0.40, 3.25], o: SHOP(3)},
          {s: 28.5, w: 1.25, y: [0.40, 3.25], o: DOOR(C.dark)},
          {s: 30.5, w: 1.25, y: RG, o: SASH(2)},
          {s: 34.5, w: 2.55, y: [0.40, 3.25], o: SHOP(3)},
          {s: 38.5, w: 2.35, y: [0.40, 3.25], o: SHOP(3)},
          ...[18.4, 20.8, 23.2, 25.8, 28.5, 30.5, 33.4, 36.0, 38.5].flatMap(s =>
            [R1, R2, R3].map(y => ({s, w: 1.10, y, o: SASH(2)})),
          ),
        ],
      },
      // #365 cream-white / light brick (pand 6, s 40.90..46.71)
      {
        s: [40.90, 46.71],
        bands: [[1.15, C.plinth], [99, C.stone]],
        wins: [
          {s: 42.3, w: 1.05, y: [0.45, 3.30], o: DOOR(C.dark)},
          {s: 44.5, w: 1.95, y: [0.45, 3.25], o: SHOP(3)},
          ...[42.1, 43.9, 45.6].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.00, y, o: SASH(2)}))),
        ],
      },
      // #367 dark charcoal 3-bay puntgevel (pand 7, s 46.71..50.34)
      {
        s: [46.71, 50.34],
        bands: [[3.75, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 48.50, w: 2.65, y: [0.40, 3.25], o: SHOP(3)},
          ...[47.45, 48.55, 49.65].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.78, y, o: SASH(2)}))),
          {s: 48.55, w: 0.90, y: [12.90, 14.30], o: SASH(2)},
        ],
      },
      // #369 brown-brick 2-bay neck gable (pand 8, s 50.34..54.03)
      {
        s: [50.34, 54.03],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 51.30, w: 0.95, y: RG, o: DOOR(C.dark)},
          {s: 52.95, w: 1.05, y: RG, o: SASH(2)},
          ...[51.30, 52.95].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.95, y, o: SASH(2)}))),
        ],
      },
      // #371-373 brown-brick with white lintels (pand 9, s 54.03..61.57)
      {
        s: [54.03, 61.57],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 55.25, w: 1.05, y: RG, o: DOOR(C.dark)},
          {s: 57.15, w: 1.15, y: RG, o: SASH(2)},
          {s: 59.85, w: 1.55, y: RG, o: SASH(2)},
          ...[55.25, 57.15, 59.85].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.05, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      longBand(tools, F, 2.14, 16.93, 11.40, 12.15, 0.28, C.stone);
      longBand(tools, F, 16.93, 40.90, 3.70, 4.10, 0.24, C.stone);
      longBand(tools, F, 16.93, 46.71, 12.40, 13.15, 0.30, C.stone);
      slab(tools, F.f, 52.15, 13.10, 1.85, 0.45, 0.24, C.stone, -0.16);
      longBand(tools, F, 54.03, 61.57, 11.90, 12.60, 0.28, C.stone);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.len < 2.2 || w.yt - w.yb < 3.0;

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: R1, pitch: 2.8, w: 1.05, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.8, w: 1.00, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fKerkstraat],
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
