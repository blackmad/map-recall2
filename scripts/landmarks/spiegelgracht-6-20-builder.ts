import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, mergeGableHalves, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import source from './spiegelgracht-6-20-footprints.json';

/**
 * Spiegelgracht 6-20 canal ensemble (7 contiguous panden anchored at Rijksmonument 5466 /
 * BAG 0363100012170880).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/spiegelgracht-6-20-brief.md:
 *  - Spiegelgracht ESE waterfront (w03-120 + w02-120 + w01-120, 37.1 m):
 *     * South brick townhouses + Art-Elier 12 white-framed 3-bay glazed shopfront;
 *     * Center Dols & Co Interiors dark fascia shopfront sign over crisp white ground pilasters and brick upper;
 *     * Black-brick stepped-gable corner house #6 (Tribal Design) with 3-storey canted bay window & white gable steps;
 *     * North brown brick & white corner wing.
 *  - NE side lane w06-29: Bouwcon dark portal entrance frame under charcoal and brown brick corner wall.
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

const R1: [number, number] = [3.95, 6.65];
const R2: [number, number] = [7.35, 9.55];
const R3: [number, number] = [10.25, 12.05];
const RG: [number, number] = [0.65, 3.05];
const DG: [number, number] = [0.25, 3.10];

const SASH = (cols = 2): OpenOpts => ({depth: 0.16, edge: 0.08, bar: 0.05, frame: C.frame, cols, bars: [1.05]});
const DOOR = (back: Col = C.walnut): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.15], back});
const SHOP = (cols = 3): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, cols, bars: [2.15]});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };

export function buildSpiegelgracht620(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const dd = dropDoubledWalls(raw0.surfaces, raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const src: Src = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};

  const fCanal: Front = {
    tag: 'w01-120',
    a: [-3.42, 18.27],
    b: [15.10, -13.99],
    n: norm2(0.87, 0.50),
    ownEdge: true,
    segs: [
      // South Spiegelgracht #18-20 (s 0..7.39, stepTop 9.4..10.5)
      {
        s: [0, 7.39],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 1.5, w: 1.65, y: DG, o: SHOP(2)},
          {s: 6.1, w: 1.60, y: DG, o: SHOP(2)},
          ...[1.5, 6.1].flatMap(s => [[3.85, 6.35], [7.00, 8.90]].map(y => ({s, w: 1.25, y: y as [number, number], o: SASH(2)}))),
        ],
      },
      // Center Dols & Co Interiors + Art-Elier 12 (s 7.53..20.07)
      {
        s: [7.53, 15.53],
        bands: [[3.30, C.stone], [99, C.brick]],
        wins: [
          {s: 9.0, w: 2.10, y: [0.35, 2.85], o: SHOP(2)},
          {s: 11.4, w: 1.15, y: [0.35, 2.85], o: DOOR(C.dark)},
          {s: 13.8, w: 2.10, y: [0.35, 2.85], o: SHOP(2)},
          ...[9.0, 11.4, 13.8].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.25, y, o: SASH(2)}))),
        ],
      },
      {
        s: [15.55, 19.20],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: [
          {s: 17.35, w: 2.80, y: [0.35, 3.05], o: SHOP(3)},
          ...[16.45, 18.25].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.05, y, o: SASH(2)}))),
        ],
      },
      // Black-brick stepped-gable corner house #6 Tribal Design (s 20.13..26.62, stepTop 14.3)
      {
        s: [20.13, 26.62],
        bands: [[99, C.charcoal]],
        wins: [
          {s: 21.15, w: 0.95, y: [0.40, 2.80], o: DOOR(C.dark)},
          {s: 23.60, w: 2.55, y: [0.40, 2.80], o: SHOP(3)},
          ...[21.15, 25.60].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.90, y, o: SASH(1)}))),
          {s: 23.35, w: 2.10, y: R3, o: SASH(3)},
        ],
      },
      // North brown-brick & white end bay (s 26.62..32.88 & 32.88..37.14)
      {
        s: [26.62, 32.88],
        bands: [[99, C.brick]],
        wins: [
          ...[28.0, 29.9, 31.7].map(s => ({s, w: 1.20, y: RG, o: SASH(2)})),
          ...[28.0, 29.9, 31.7].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.12, y, o: SASH(2)}))),
        ],
      },
      {
        s: [32.88, 37.14],
        bands: [[99, C.stone]],
        wins: [
          ...[34.1, 35.9].map(s => ({s, w: 1.20, y: RG, o: SASH(2)})),
          ...[34.1, 35.9].flatMap(s => [R1, R2].map(y => ({s, w: 1.12, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      // Dols & Co Interiors dark sign fascia + cornice moldings
      longBand(tools, F, 7.65, 15.40, 2.95, 3.55, 0.24, C.charcoal);
      longBand(tools, F, 15.55, 19.20, 3.30, 3.58, 0.20, C.stone);
      longBand(tools, F, 7.53, 19.20, 14.10, 14.85, 0.26, C.stone);
      // Tribal Design dark fascia + projecting canted bay frame + white gable coping steps above 14.3..18.5
      longBand(tools, F, 21.8, 25.5, 2.90, 3.45, 0.24, C.charcoal);
      slab(tools, F.f, 23.35, 3.55, 2.65, 6.20, 0.38, C.charcoal, 0);
      for (const yTr of [3.55, 6.65, 9.65]) slab(tools, F.f, 23.35, yTr, 2.80, 0.25, 0.44, C.stone, 0);
      // Stepped white coping crest on top of stepped black gable
      for (const [sw, sy, wC] of [[23.35, 17.7, 2.6], [23.35, 16.5, 4.4], [23.35, 15.2, 5.8]] as const) {
        slab(tools, F.f, sw, sy, wC, 0.35, 0.16, C.stone, 0);
      }
    },
  };

  const fSW: Front = {
    tag: 'w05-225',
    a: [-9.80, 4.30],
    b: [0.20, 11.80],
    n: norm2(-0.60, 0.80),
    ownEdge: true,
    segs: [{
      s: [0, 12.50],
      bands: [[3.35, C.stone], [99, C.brick]],
      wins: [
        ...[2.2, 5.5, 8.8].map(s => ({s, w: 1.45, y: RG, o: SASH(2)})),
        ...[2.2, 5.5, 8.8].flatMap(s => [R1, R2].map(y => ({s, w: 1.35, y, o: SASH(2)}))),
      ],
    }],
  };

  const fNE: Front = {
    tag: 'w06-29',
    a: [12.90, -10.30],
    b: [4.80, -14.70],
    n: norm2(0.48, -0.87),
    ownEdge: true,
    segs: [{
      s: [0, 9.21],
      bands: [[3.40, C.brick], [99, C.charcoal]],
      wins: [
        {s: 2.2, w: 1.50, y: DG, o: DOOR(C.dark)},
        {s: 6.0, w: 1.35, y: RG, o: SASH(2)},
        ...[2.2, 6.0].map(s => ({s, w: 1.30, y: R1, o: SASH(2)})),
      ],
    }],
    extra: (tools, F) => {
      // Bouwcon projecting dark portal canopy box (y 0..3.6)
      slab(tools, F.f, 2.20, 3.10, 2.40, 0.55, 0.75, C.charcoal, 0);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.len < 3.4 || w.yt - w.yb < 3.4;

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: R1, pitch: 2.8, w: 1.15, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.8, w: 1.10, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fCanal, fSW, fNE],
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
