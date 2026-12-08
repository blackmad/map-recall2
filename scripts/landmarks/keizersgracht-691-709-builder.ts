import type {BuildingTools} from './cultural-builders';
import {getSink, roofHeightAt, setSink, slab} from './nearbar-kit';
import {type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, mergeGableHalves, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import source from './keizersgracht-691-709-footprints.json';

/**
 * Keizersgracht 691-709 canal row (8 panden, 5 Rijksmonumenten RM 2418-2423
 * anchored at BAG 0363100012178677).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/keizersgracht-691-709-brief.md:
 *  - Canal front (w06-164 / w07-163 extended across all 8 panden, s 2.72..64.81):
 *     * #691 (pand 0, s 2.72..10.31): 3-bay brown-brick house with stone souterrain, stoop & white cornice;
 *     * #693 (pand 1, s 10.31..17.75): tall red-brown brick house with stone souterrain & white cornice;
 *     * #695-697 (pand 2, s 17.75..31.52): broad double-width brown-brick mansion with grey stone souterrain,
 *       double stoop, circular-transom portal & deep console cornice;
 *     * #699 (pand 3, s 31.69..38.47): 3-bay brown-brick neck gable with stone stoop, twin oval bullseyes & hoist beam;
 *     * #701 (pand 4, s 38.47..44.57): 3-bay brown-brick house with white cornice;
 *     * #703 (pand 5, s 44.57..49.32): dark charcoal 3-bay house with white console cornice & gabled dormer;
 *     * #705-709 (pands 6-7, s 49.32..64.81): cream-white plastered corner complex with horizontal banding,
 *       wide arched ground shopfronts & curved oculus gable.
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

const RG: [number, number] = [1.55, 4.35];
const R1: [number, number] = [5.15, 7.95];
const R2: [number, number] = [8.65, 11.05];
const R3: [number, number] = [11.75, 13.55];

const SASH = (cols = 2): OpenOpts => ({depth: 0.16, edge: 0.08, bar: 0.05, frame: C.frame, cols, bars: [1.05]});
const DOOR = (back: Col = C.walnut): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.15], back});
const SHOP = (cols = 3): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, cols, bars: [2.15]});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };

export function buildKeizersgracht691709(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const dd = dropDoubledWalls(raw0.surfaces, raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.55 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const src: Src = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};

  const fCanal: Front = {
    tag: 'w06-164',
    a: [-5.0, 8.5],
    b: [58.0, -10.5],
    n: norm2(0.285, 0.959),
    ownEdge: true,
    segs: [
      // #691 (pand 0, s 2.72..10.31)
      {
        s: [2.72, 10.31],
        bands: [[1.45, C.plinth], [99, C.brick]],
        wins: [
          {s: 4.10, w: 1.25, y: [1.65, 4.45], o: SASH(2)},
          {s: 6.45, w: 1.25, y: [1.65, 4.45], o: SASH(2)},
          {s: 8.85, w: 1.25, y: [1.65, 4.55], o: DOOR(C.dark)},
          {s: 4.10, w: 1.15, y: [0.20, 1.15], o: SASH(2)},
          {s: 6.45, w: 1.15, y: [0.20, 1.15], o: SASH(2)},
          ...[4.10, 6.45, 8.85].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.20, y, o: SASH(2)}))),
        ],
      },
      // #693 (pand 1, s 10.31..17.75)
      {
        s: [10.31, 17.75],
        bands: [[1.45, C.plinth], [99, C.red]],
        wins: [
          {s: 11.75, w: 1.25, y: [1.65, 4.55], o: DOOR(C.dark)},
          {s: 14.05, w: 1.25, y: RG, o: SASH(2)},
          {s: 16.35, w: 1.25, y: RG, o: SASH(2)},
          {s: 14.05, w: 1.15, y: [0.20, 1.15], o: SASH(2)},
          {s: 16.35, w: 1.15, y: [0.20, 1.15], o: SASH(2)},
          ...[11.75, 14.05, 16.35].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.20, y, o: SASH(2)}))),
        ],
      },
      // #695-697 double mansion (pand 2, s 17.75..31.52)
      {
        s: [17.75, 31.52],
        bands: [[1.55, C.plinth], [99, C.brick]],
        wins: [
          {s: 19.65, w: 1.25, y: [1.75, 4.55], o: SASH(2)},
          {s: 22.05, w: 1.25, y: [1.75, 4.55], o: SASH(2)},
          {s: 24.45, w: 1.35, y: [1.80, 4.75], o: DOOR(C.dark)},
          {s: 27.65, w: 1.30, y: [1.75, 4.55], o: SASH(2)},
          {s: 30.15, w: 1.30, y: [1.75, 4.55], o: SASH(2)},
          ...[19.65, 22.05, 27.65, 30.15].map(s => ({s, w: 1.20, y: [0.20, 1.20] as [number, number], o: SASH(2)})),
          {s: 24.45, w: 1.25, y: [0.20, 1.25], o: DOOR(C.dark)},
          ...[19.65, 22.05, 24.45, 27.65, 30.15].flatMap(s =>
            [[5.35, 8.15], [8.85, 11.25], [11.95, 13.75], [14.45, 15.85]].map(y => ({s, w: 1.20, y: y as [number, number], o: SASH(2)})),
          ),
        ],
      },
      // #699 neck gable with oval bullseyes (pand 3, s 31.69..38.47)
      {
        s: [31.69, 38.47],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 32.85, w: 1.10, y: RG, o: SASH(2)},
          {s: 35.05, w: 1.10, y: RG, o: SASH(2)},
          {s: 37.25, w: 1.10, y: [1.65, 4.45], o: DOOR(C.dark)},
          {s: 32.85, w: 1.00, y: [0.15, 1.05], o: SASH(2)},
          {s: 35.05, w: 1.00, y: [0.15, 1.05], o: SASH(2)},
          ...[32.85, 35.05, 37.25].flatMap(s => [R1, R2].map(y => ({s, w: 1.05, y, o: SASH(2)}))),
          {s: 35.05, w: 1.25, y: [11.75, 13.55], o: SASH(2)},
          {s: 35.05, w: 0.90, y: [14.35, 15.65], o: SASH(2)},
        ],
      },
      // #701 (pand 4, s 38.47..44.57)
      {
        s: [38.47, 44.57],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 39.65, w: 1.05, y: RG, o: SASH(2)},
          {s: 41.50, w: 1.05, y: RG, o: SASH(2)},
          {s: 43.35, w: 1.05, y: [1.55, 4.35], o: DOOR(C.dark)},
          ...[39.65, 41.50, 43.35].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.02, y, o: SASH(2)}))),
        ],
      },
      // #703 dark charcoal 3-bay house (pand 5, s 44.57..49.32)
      {
        s: [44.57, 49.32],
        bands: [[1.20, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 45.50, w: 1.00, y: [1.45, 4.15], o: DOOR(C.dark)},
          {s: 46.95, w: 1.00, y: RG, o: SASH(2)},
          {s: 48.40, w: 1.00, y: RG, o: SASH(2)},
          ...[45.50, 46.95, 48.40].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.98, y, o: SASH(2)}))),
        ],
      },
      // #705-709 cream-white plastered corner complex (pands 6-7, s 49.32..64.81)
      {
        s: [49.32, 64.81],
        bands: [[1.15, C.plinth], [99, C.stone]],
        wins: [
          {s: 51.05, w: 1.35, y: [0.65, 3.65], o: DOOR(C.walnut)},
          {s: 54.65, w: 3.10, y: [0.65, 3.65], o: SHOP(3)},
          {s: 59.45, w: 3.10, y: [0.65, 3.65], o: SHOP(3)},
          {s: 63.15, w: 1.45, y: [0.65, 3.65], o: DOOR(C.dark)},
          ...[50.6, 52.8, 55.2, 57.6, 60.0, 62.6].flatMap(s =>
            [[4.85, 7.65], [8.35, 10.65], [11.35, 13.45], [14.15, 16.05]].map(y => ({s, w: 1.25, y: y as [number, number], o: SASH(2)})),
          ),
        ],
      },
    ],
    extra: (tools, F) => {
      // #691 & #693 stone stoops + cornices
      slab(tools, F.f, 8.85, 0, 1.55, 1.45, 1.30, C.plinth, -0.22);
      longBand(tools, F, 2.72, 17.75, 14.30, 15.10, 0.32, C.stone);
      // #695-697 double stoop, portal & deep console cornice
      slab(tools, F.f, 24.45, 0, 3.20, 1.65, 1.55, C.plinth, -0.26);
      slab(tools, F.f, 24.45, 1.65, 3.25, 0.16, 1.60, C.stone, -0.26);
      slab(tools, F.f, 24.45, 4.75, 1.85, 0.45, 0.30, C.stone, -0.20);
      longBand(tools, F, 17.75, 31.52, 16.50, 17.45, 0.34, C.stone);
      // #699 stoop, sandstone neck gable scrolls, oval bullseye reliefs & hoist beam
      slab(tools, F.f, 37.25, 0, 1.55, 1.45, 1.30, C.plinth, -0.22);
      slab(tools, F.f, 33.15, 11.75, 0.90, 0.90, 0.22, C.stone, -0.16);
      slab(tools, F.f, 36.95, 11.75, 0.90, 0.90, 0.22, C.stone, -0.16);
      slab(tools, F.f, 33.65, 13.75, 0.55, 2.25, 0.24, C.stone, -0.18);
      slab(tools, F.f, 36.45, 13.75, 0.55, 2.25, 0.24, C.stone, -0.18);
      slab(tools, F.f, 35.05, 16.40, 2.05, 0.50, 0.26, C.stone, -0.18);
      slab(tools, F.f, 35.05, 15.80, 0.16, 0.16, 0.90, C.walnut, -0.18);
      // #701 & #703 white cornices + #703 dormer
      longBand(tools, F, 38.47, 44.57, 14.30, 15.05, 0.30, C.stone);
      longBand(tools, F, 44.57, 49.32, 14.10, 14.90, 0.30, C.stone);
      // #705-709 horizontal green/brick banding & curved oculus gable
      for (const yb of [4.3, 7.9, 10.9]) slab(tools, F.f, 51.70, yb, 4.65, 0.18, 0.20, C.plinth, 0.22);
      for (const yb of [4.3, 7.9, 10.9, 13.7, 16.4]) slab(tools, F.f, 59.40, yb, 10.60, 0.18, 0.20, C.plinth, 0.32);
      slab(tools, F.f, 59.40, 17.10, 3.20, 2.20, 0.28, C.stone, 0.32);
    },
  };

  // West alley wall of #691 (w01-253, s 0..28.89)
  const fWest: Front = {
    tag: 'w01-253',
    a: [3.89, -24.17],
    b: [12.28, 3.48],
    n: norm2(-0.9569, 0.2904),
    ownEdge: true,
    segs: [{
      s: [0, 28.89],
      bands: [[1.20, C.plinth], [99, C.brick]],
      wins: [
        ...[4.0, 9.0, 14.0, 19.0, 24.0].flatMap(s => [R1, R2].map(y => ({s, w: 1.05, y, o: SASH(2)}))),
      ],
    }],
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.len < 2.2 || w.yt - w.yb < 3.0 ||
    [0.5, 1.2].some(d => roofHeightAt(src.surfaces as never, w.cx + w.n[0] * d, w.cz + w.n[1] * d) !== null);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: R1, pitch: 2.8, w: 1.10, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 11.6) rows.push({y: R2, pitch: 2.8, w: 1.05, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  const sink0 = getSink();
  setSink(0.35, true);
  try {
    buildHandBlock(b, {
      src: src as never,
      fronts: [fCanal, fWest],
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
