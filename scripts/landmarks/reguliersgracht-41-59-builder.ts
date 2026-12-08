import type {BuildingTools} from './cultural-builders';
import {getSink, roofHeightAt, setSink, slab} from './nearbar-kit';
import {type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, mergeGableHalves, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import source from './reguliersgracht-41-59-footprints.json';

/**
 * Reguliersgracht 41-59 canal row (9 contiguous panden, 5 Rijksmonumenten RM 4893-4897
 * anchored at BAG 0363100012178589).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/reguliersgracht-41-59-brief.md (extended across all 9 panden, 50.0 m):
 *  - #41 (pand 0, s 0.23..6.07): dark charcoal 3-bay house with white timber shopfront & bell gable;
 *  - #43 (pand 1, s 6.37..12.27): dark charcoal 3-bay house with deep white cornice & central dormer;
 *  - #45 (pand 2, s 12.27..15.45): warm brown-brick 2-bay house with tall pointed gable (puntgevel);
 *  - #47 (pand 3, s 15.45..18.60): dark charcoal 2-bay house with white shopfront & gabled dormer;
 *  - #49 (pand 4, s 18.60..24.86): tall 5-storey red-brown brick Neo-Renaissance house with projecting
 *    white wooden 1st-floor bay/balcony, ground dark wood doorway, and tall stepped gable top;
 *  - #51-#59 (pands 5..8, s 24.97..50.02): warm brown-brick canal row with stone stoops, diamond-transom
 *    doorways (#55, #57-59) and deep white cornices.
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

const RG: [number, number] = [1.30, 3.75];
const R1: [number, number] = [4.55, 7.05];
const R2: [number, number] = [7.75, 9.85];
const R3: [number, number] = [10.45, 12.05];

const SASH = (cols = 2): OpenOpts => ({depth: 0.16, edge: 0.08, bar: 0.05, frame: C.frame, cols, bars: [1.05]});
const DOOR = (back: Col = C.walnut): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.15], back});
const SHOP = (cols = 3): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, cols, bars: [2.15]});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };

export function buildReguliersgracht4159(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const dd = dropDoubledWalls(raw0.surfaces, raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.55 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const src: Src = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};

  const fCanal: Front = {
    tag: 'w01-268',
    a: [-2.42, -3.57],
    b: [-0.50, 47.0],
    n: norm2(-0.9991, 0.0417),
    ownEdge: true,
    segs: [
      // #41 dark charcoal 3-bay house with white timber shopfront & bell gable (pand 0, s 0.23..6.07)
      {
        s: [0.23, 6.07],
        bands: [[3.75, C.stone], [99, C.charcoal]],
        wins: [
          {s: 1.25, w: 0.95, y: [0.40, 3.25], o: DOOR(C.dark)},
          {s: 2.95, w: 0.95, y: [0.40, 3.25], o: DOOR(C.dark)},
          {s: 4.85, w: 1.75, y: [0.45, 3.25], o: SHOP(3)},
          ...[1.35, 3.15, 4.95].flatMap(s => [R1, R2].map(y => ({s, w: 1.05, y, o: SASH(2)}))),
          {s: 3.15, w: 1.05, y: [10.45, 11.75], o: SASH(2)},
        ],
      },
      // #43 dark charcoal 3-bay house with white cornice & dormer (pand 1, s 6.37..12.27)
      {
        s: [6.37, 12.27],
        bands: [[1.15, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 7.45, w: 1.00, y: [1.35, 3.90], o: DOOR(C.dark)},
          {s: 9.35, w: 1.05, y: RG, o: SASH(2)},
          {s: 11.20, w: 1.05, y: RG, o: SASH(2)},
          ...[7.45, 9.35, 11.20].flatMap(s => [R1, R2].map(y => ({s, w: 1.00, y, o: SASH(2)}))),
        ],
      },
      // #45 warm brown-brick 2-bay puntgevel (pand 2, s 12.27..15.45)
      {
        s: [12.27, 15.45],
        bands: [[1.10, C.plinth], [99, C.brick]],
        wins: [
          {s: 13.85, w: 2.35, y: [0.40, 3.25], o: SHOP(3)},
          {s: 13.10, w: 0.95, y: R1, o: SASH(2)},
          {s: 14.60, w: 0.95, y: R1, o: SASH(2)},
          {s: 13.10, w: 0.95, y: R2, o: SASH(2)},
          {s: 14.60, w: 0.95, y: R2, o: SASH(2)},
          {s: 13.10, w: 0.95, y: R3, o: SASH(2)},
          {s: 14.60, w: 0.95, y: R3, o: SASH(2)},
          {s: 13.85, w: 0.95, y: [12.80, 14.20], o: SASH(2)},
        ],
      },
      // #47 dark charcoal 2-bay house with white shopfront (pand 3, s 15.45..18.60)
      {
        s: [15.45, 18.60],
        bands: [[3.65, C.stone], [99, C.charcoal]],
        wins: [
          {s: 16.50, w: 1.15, y: [0.40, 3.25], o: DOOR(C.red)},
          {s: 17.85, w: 0.85, y: [0.40, 3.25], o: DOOR(C.dark)},
          {s: 16.30, w: 0.95, y: R1, o: SASH(2)},
          {s: 17.75, w: 0.95, y: R1, o: SASH(2)},
          {s: 16.30, w: 0.95, y: R2, o: SASH(2)},
          {s: 17.75, w: 0.95, y: R2, o: SASH(2)},
        ],
      },
      // #49 tall 5-storey red-brown Neo-Renaissance house with 1st-floor wooden bay (pand 4, s 18.60..24.86)
      {
        s: [18.60, 24.86],
        bands: [[1.15, C.plinth], [99, C.red]],
        wins: [
          {s: 20.00, w: 1.65, y: [0.25, 3.35], o: DOOR(C.walnut)},
          {s: 23.15, w: 2.15, y: [1.10, 3.45], o: SASH(2)},
          {s: 20.00, w: 1.15, y: R1, o: SASH(2)},
          {s: 20.00, w: 1.15, y: R2, o: SASH(2)},
          {s: 23.15, w: 2.25, y: [7.75, 10.15], o: SASH(3)},
          {s: 20.00, w: 1.15, y: [10.85, 13.05], o: SASH(2)},
          {s: 22.35, w: 1.05, y: [10.85, 13.05], o: SASH(2)},
          {s: 24.05, w: 1.05, y: [10.85, 13.05], o: SASH(2)},
          {s: 20.00, w: 1.15, y: [13.75, 15.85], o: SASH(2)},
          {s: 22.35, w: 1.05, y: [13.75, 15.85], o: SASH(2)},
          {s: 24.05, w: 1.05, y: [13.75, 15.85], o: SASH(2)},
          {s: 20.00, w: 1.10, y: [17.35, 19.35], o: SASH(2)},
        ],
      },
      // #51 brown-brick 3-bay house with white cornice & stone stoop (pand 5, s 24.97..31.15)
      {
        s: [24.97, 31.15],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          {s: 26.15, w: 1.05, y: RG, o: SASH(2)},
          {s: 28.05, w: 1.05, y: RG, o: SASH(2)},
          {s: 29.95, w: 1.05, y: [1.35, 4.00], o: DOOR(C.dark)},
          ...[26.15, 28.05, 29.95].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.02, y, o: SASH(2)}))),
        ],
      },
      // #53-#55 brown-brick 3-bay house with white cornice (pand 6, s 31.15..37.60)
      {
        s: [31.15, 37.60],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          {s: 32.55, w: 1.05, y: [1.35, 4.00], o: DOOR(C.dark)},
          {s: 34.40, w: 1.05, y: RG, o: SASH(2)},
          {s: 36.25, w: 1.05, y: RG, o: SASH(2)},
          ...[32.55, 34.40, 36.25].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.02, y, o: SASH(2)}))),
        ],
      },
      // #55 low brown-brick 3-bay house with white shopfront/doorways (pand 7, s 37.60..43.75)
      {
        s: [37.60, 43.75],
        bands: [[1.10, C.plinth], [99, C.brick]],
        wins: [
          {s: 38.80, w: 1.15, y: [1.20, 3.65], o: DOOR(C.dark)},
          {s: 40.70, w: 1.25, y: [1.20, 3.65], o: SASH(2)},
          {s: 42.60, w: 1.15, y: [1.20, 3.65], o: DOOR(C.dark)},
          ...[38.80, 40.70, 42.60].flatMap(s => [R1, R2].map(y => ({s, w: 1.05, y, o: SASH(2)}))),
        ],
      },
      // #57-59 brown-brick 3-bay house with wide white ground pui (pand 8, s 43.75..50.02)
      {
        s: [43.75, 50.02],
        bands: [[3.75, C.stone], [99, C.brick]],
        wins: [
          {s: 45.10, w: 1.15, y: [0.40, 3.30], o: DOOR(C.dark)},
          {s: 47.65, w: 2.95, y: [0.45, 3.25], o: SHOP(4)},
          ...[45.10, 46.90, 48.75].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.05, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      // #41 white bell gable crest & #43 white cornice + dormer
      slab(tools, F.f, 3.15, 11.45, 1.85, 0.50, 0.24, C.stone, -0.02);
      longBand(tools, F, 6.37, 12.27, 9.95, 10.65, 0.28, C.stone);
      // #49 projecting white wooden 1st-floor bay/balcony + deep cornice
      slab(tools, F.f, 23.15, 4.35, 2.25, 2.95, 0.72, C.stone, -0.10);
      slab(tools, F.f, 23.15, 7.35, 2.35, 0.85, 0.75, C.stone, -0.10);
      slab(tools, F.f, 21.73, 16.20, 5.76, 0.60, 0.30, C.stone, 0);
      // #51-#59 stoops & white crowning cornices
      slab(tools, F.f, 29.95, 0, 1.50, 1.35, 1.25, C.plinth, -0.22);
      slab(tools, F.f, 32.55, 0, 1.50, 1.35, 1.25, C.plinth, -0.22);
      slab(tools, F.f, 28.06, 12.35, 5.70, 0.70, 0.30, C.stone, 0);
      slab(tools, F.f, 34.37, 12.35, 5.95, 0.70, 0.30, C.stone, 0);
      longBand(tools, F, 43.75, 50.02, 12.40, 13.15, 0.30, C.stone);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.len < 2.2 || w.yt - w.yb < 3.0 ||
    [0.5, 1.2].some(d => roofHeightAt(src.surfaces as never, w.cx + w.n[0] * d, w.cz + w.n[1] * d) !== null);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: R1, pitch: 2.8, w: 1.05, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.8, w: 1.00, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  const sink0 = getSink();
  setSink(0.35, true);
  try {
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
  } finally {
    setSink(sink0);
  }
}
