import type {BuildingTools} from './cultural-builders';
import {roofHeightAt, slab} from './nearbar-kit';
import {type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, mergeGableHalves, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import source from './reguliersgracht-61-67-kerkstraat-321-331-footprints.json';

/**
 * Reguliersgracht 61-67 & Kerkstraat 321-331 Amstelveld corner ensemble (9 panden,
 * 5 Rijksmonumenten RM 4898 & 2874-2876 anchored at BAG 0363100012178580).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/reguliersgracht-61-67-kerkstraat-321-331-brief.md:
 *  - w01-268 (Reguliersgracht 61-67, s 0.24..19.84):
 *     * #61 (pand 0, s 0.24..4.89): brown-brick 3-bay house with white ground pui & cornice;
 *     * #63 (pand 1, s 4.89..9.48): 1882 Neo-Renaissance red-brick house with white speklagen/quoins,
 *       carved timber 2nd-floor loggia/balcony & tall stepped gable;
 *     * #65-67 (pand 2, s 9.48..19.84): 1905 brown-brick corner building with white ground frames & cornice.
 *  - kerk-s (Kerkstraat 321-331 facing Amstelveld, s 0..35.48):
 *     * #67/#321 (pands 2-3, s 0.06..16.42): brown-brick facades with white ground shopfront/stoop;
 *     * #323 (pand 4, s 16.42..20.55): dark charcoal 3-bay house with white shopfront & cornice;
 *     * #325-#327 (pands 5-6, s 20.55..27.72): brown-brick 3-bay houses with paired diamond-transom doors;
 *     * #329-#331 (pands 7-8, s 27.72..35.48): 3-bay brown-brick houses with white ground frames & cornices.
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
const R2: [number, number] = [7.55, 9.55];

const SASH = (cols = 2): OpenOpts => ({depth: 0.16, edge: 0.08, bar: 0.05, frame: C.frame, cols, bars: [1.05]});
const DOOR = (back: Col = C.walnut): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.15], back});
const SHOP = (cols = 3): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, cols, bars: [2.15]});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };

export function buildReguliersgracht6167Kerkstraat321331(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const dd = dropDoubledWalls(raw0.surfaces, raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.55 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const src: Src = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};

  const fCanal: Front = {
    tag: 'w01-268',
    a: [-5.88, -2.62],
    b: [-5.13, 17.08],
    n: norm2(-0.9993, 0.038),
    ownEdge: true,
    segs: [
      // #61 brown-brick 3-bay house (pand 0, s 0.24..4.89)
      {
        s: [0.24, 4.89],
        bands: [[1.10, C.plinth], [99, C.brick]],
        wins: [
          {s: 1.15, w: 0.90, y: [1.20, 3.60], o: DOOR(C.dark)},
          {s: 2.55, w: 0.95, y: RG, o: SASH(2)},
          {s: 3.95, w: 0.95, y: RG, o: SASH(2)},
          ...[1.15, 2.55, 3.95].flatMap(s => [R1, R2].map(y => ({s, w: 0.90, y, o: SASH(2)}))),
        ],
      },
      // #63 Neo-Renaissance red-brick house with speklagen & 2nd-floor timber loggia (pand 1, s 4.89..9.48)
      {
        s: [4.89, 9.48],
        bands: [[1.20, C.plinth], [99, C.red]],
        wins: [
          {s: 5.95, w: 0.95, y: [1.35, 3.85], o: DOOR(C.walnut)},
          {s: 7.75, w: 1.55, y: [1.35, 3.85], o: SASH(2)},
          {s: 5.95, w: 0.95, y: R1, o: SASH(2)},
          {s: 7.75, w: 1.55, y: R1, o: SASH(2)},
          {s: 5.95, w: 0.95, y: R2, o: SASH(2)},
          {s: 7.15, w: 1.35, y: [10.45, 12.25], o: SASH(2)},
          {s: 7.15, w: 1.15, y: [13.15, 14.75], o: SASH(2)},
        ],
      },
      // #65-67 brown-brick corner building (pand 2, s 9.48..19.84)
      {
        s: [9.48, 19.84],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 11.45, w: 1.55, y: [1.30, 3.80], o: SASH(2)},
          {s: 13.65, w: 1.15, y: [1.30, 3.85], o: DOOR(C.dark)},
          {s: 16.05, w: 1.55, y: [1.30, 3.80], o: SASH(2)},
          {s: 18.25, w: 1.35, y: [1.30, 3.80], o: SASH(2)},
          ...[11.45, 13.65, 16.05, 18.25].flatMap(s => [R1, R2].map(y => ({s, w: 1.10, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      // #61 white cornice
      longBand(tools, F, 0.24, 4.89, 10.20, 10.85, 0.28, C.stone);
      // #63 white sandstone speklagen bands, carved timber loggia & stepped gable crest
      for (const yb of [2.5, 5.5, 8.2, 11.2]) longBand(tools, F, 4.95, 9.42, yb, yb + 0.18, 0.14, C.stone);
      slab(tools, F.f, 7.75, 7.45, 1.95, 2.25, 0.55, C.walnut, -0.10);
      slab(tools, F.f, 7.15, 15.20, 2.15, 0.65, 0.24, C.stone, -0.16);
      // #65-67 white cornice
      longBand(tools, F, 9.48, 19.84, 10.60, 11.40, 0.30, C.stone);
    },
  };

  // Kerkstraat 321-331 front facing Amstelveld (s 0..35.48)
  const fKerkstraat: Front = {
    tag: 'w03-162',
    a: [-5.13, 17.08],
    b: [29.0, 6.80],
    n: norm2(0.289, 0.957),
    ownEdge: true,
    segs: [
      // #67 / #321 corner & brown brick (pands 2-3, s 0..16.42)
      {
        s: [0, 16.42],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          {s: 2.05, w: 1.35, y: [1.30, 3.70], o: SASH(2)},
          {s: 5.50, w: 1.45, y: [1.30, 3.70], o: SASH(2)},
          {s: 7.45, w: 1.15, y: [1.30, 3.75], o: DOOR(C.dark)},
          {s: 10.25, w: 1.25, y: [1.30, 3.75], o: DOOR(C.dark)},
          {s: 12.65, w: 1.45, y: [1.30, 3.70], o: SASH(2)},
          {s: 15.05, w: 1.35, y: [1.30, 3.70], o: SASH(2)},
          ...[2.05, 5.50, 10.25, 12.65, 15.05].flatMap(s => [R1, R2].map(y => ({s, w: 1.10, y, o: SASH(2)}))),
        ],
      },
      // #323 dark charcoal 3-bay house with white ground shopfront (pand 4, s 16.42..20.55)
      {
        s: [16.42, 20.55],
        bands: [[3.75, C.stone], [99, C.charcoal]],
        wins: [
          {s: 18.45, w: 2.75, y: [0.40, 3.25], o: SHOP(4)},
          ...[17.20, 18.50, 19.75].flatMap(s => [R1, R2].map(y => ({s, w: 0.90, y, o: SASH(2)}))),
        ],
      },
      // #325-#327 brown-brick houses with paired diamond-transom doors (pands 5-6, s 20.55..27.72)
      {
        s: [20.55, 27.72],
        bands: [[3.75, C.stone], [99, C.brick]],
        wins: [
          {s: 21.85, w: 1.25, y: [0.45, 3.30], o: DOOR(C.dark)},
          {s: 23.35, w: 1.15, y: [0.45, 3.30], o: DOOR(C.dark)},
          {s: 25.75, w: 2.35, y: [0.45, 3.25], o: SHOP(3)},
          ...[21.55, 23.35, 25.15, 26.85].flatMap(s => [R1, R2].map(y => ({s, w: 1.00, y, o: SASH(2)}))),
        ],
      },
      // #329-#331 brown-brick houses (pands 7-8, s 27.72..35.48)
      {
        s: [27.72, 35.48],
        bands: [[3.75, C.stone], [99, C.brick]],
        wins: [
          {s: 29.55, w: 2.15, y: [0.45, 3.25], o: SHOP(3)},
          {s: 33.45, w: 2.25, y: [0.45, 3.25], o: SHOP(3)},
          ...[28.85, 30.65, 32.55, 34.45].flatMap(s => [R1, R2].map(y => ({s, w: 1.05, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      slab(tools, F.f, 10.25, 0, 1.85, 1.35, 1.25, C.plinth, -0.22);
      longBand(tools, F, 9.0, 16.42, 10.40, 11.10, 0.28, C.stone);
      longBand(tools, F, 16.42, 20.55, 10.20, 10.90, 0.28, C.stone);
      longBand(tools, F, 20.55, 35.48, 10.40, 11.15, 0.30, C.stone);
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

  buildHandBlock(b, {
    src: src as never,
    fronts: [fCanal, fKerkstraat],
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
