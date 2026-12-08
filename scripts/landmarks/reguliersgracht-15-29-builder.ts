import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, mergeGableHalves, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import source from './reguliersgracht-15-29-footprints.json';

/**
 * Reguliersgracht 15-29 canal row (7 contiguous panden, 5 Rijksmonumenten RM 4884-4888
 * anchored at BAG 0363100012178756).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/reguliersgracht-15-29-brief.md:
 *  - w01-268 extended across all 7 panden (Reguliersgracht E-side quay, s 0..38.0):
 *     * #15 (pand 0, s 0.08..4.98): 3-bay brown-brick neck/spout gable with oval fanlight & stoop;
 *     * #17 (pand 1, s 4.98..10.14): 3-bay brown-brick house with stone plinth & white cornice;
 *     * #19 (pand 2, s 10.14..14.88): 3-bay brown-brick neck/spout gable;
 *     * #21 (pand 3, s 15.20..20.26): 3-bay brown-brick stepped/neck gable with stone stoop;
 *     * #25 (pand 4, s 20.26..29.31): 5-bay brown-brick house with broad white multipane shopfront,
 *       right door with diamond transom, deep white cornice & twin dormers;
 *     * #27 (pand 5, s 29.31..33.41): red-brown brick house with twin stone-keyed arched portals & upper arches;
 *     * #29 (pand 6, s 33.40..37.84): cream-white plastered 2-bay corner facade with dark sashes & grey plinth.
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

const RG: [number, number] = [1.35, 3.85];
const R1: [number, number] = [4.55, 7.05];
const R2: [number, number] = [7.75, 9.95];
const R3: [number, number] = [10.65, 12.25];

const SASH = (cols = 2): OpenOpts => ({depth: 0.16, edge: 0.08, bar: 0.05, frame: C.frame, cols, bars: [1.05]});
const DOOR = (back: Col = C.walnut): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.15], back});
const SHOP = (cols = 3): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, cols, bars: [2.15]});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };

export function buildReguliersgracht1529(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const dd = dropDoubledWalls(raw0.surfaces, raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.55 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const src: Src = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};

  const fCanal: Front = {
    tag: 'w01-268',
    a: [-4.80, -2.10],
    b: [-3.30, 36.0],
    n: norm2(-0.9992, 0.0397),
    ownEdge: true,
    segs: [
      // #15 (pand 0, s 0.08..4.98)
      {
        s: [0.08, 4.98],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 1.05, w: 0.95, y: RG, o: SASH(2)},
          {s: 2.50, w: 0.95, y: RG, o: SASH(2)},
          {s: 4.00, w: 0.95, y: [1.35, 3.95], o: DOOR(C.dark)},
          ...[1.05, 2.50, 4.00].flatMap(s => [R1, R2].map(y => ({s, w: 0.92, y, o: SASH(2)}))),
          {s: 2.50, w: 1.05, y: [10.45, 11.75], o: SASH(2)},
        ],
      },
      // #17 (pand 1, s 4.98..10.14)
      {
        s: [4.98, 10.14],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 5.95, w: 1.05, y: [1.35, 3.95], o: DOOR(C.dark)},
          {s: 7.55, w: 1.05, y: RG, o: SASH(2)},
          {s: 9.15, w: 1.05, y: RG, o: SASH(2)},
          ...[5.95, 7.55, 9.15].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.00, y, o: SASH(2)}))),
        ],
      },
      // #19 (pand 2, s 10.14..14.88)
      {
        s: [10.14, 14.88],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 11.05, w: 0.95, y: RG, o: SASH(2)},
          {s: 12.50, w: 0.95, y: RG, o: SASH(2)},
          {s: 14.00, w: 0.95, y: [1.35, 3.95], o: DOOR(C.dark)},
          ...[11.05, 12.50, 14.00].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.92, y, o: SASH(2)}))),
        ],
      },
      // #21 (pand 3, s 15.20..20.26)
      {
        s: [15.20, 20.26],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 16.20, w: 0.95, y: RG, o: SASH(2)},
          {s: 17.70, w: 0.95, y: RG, o: SASH(2)},
          {s: 19.25, w: 0.95, y: [1.45, 4.10], o: DOOR(C.dark)},
          ...[16.20, 17.70, 19.25].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.92, y, o: SASH(2)}))),
        ],
      },
      // #25 wide 5-bay house with multipane white shopfront (pand 4, s 20.26..29.31)
      {
        s: [20.26, 29.31],
        bands: [[1.10, C.plinth], [99, C.brick]],
        wins: [
          {s: 23.70, w: 5.50, y: [1.20, 3.65], o: SHOP(4)},
          {s: 28.05, w: 1.05, y: [1.25, 3.75], o: DOOR(C.dark)},
          ...[21.3, 22.9, 24.6, 26.3, 28.0].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.05, y, o: SASH(2)}))),
        ],
      },
      // #27 red-brown brick with twin arched portals (pand 5, s 29.31..33.41)
      {
        s: [29.31, 33.41],
        bands: [[1.10, C.plinth], [99, C.red]],
        wins: [
          {s: 30.35, w: 1.25, y: [0.35, 3.25], o: DOOR(C.dark)},
          {s: 32.35, w: 1.25, y: [0.35, 3.25], o: DOOR(C.walnut)},
          {s: 31.35, w: 2.35, y: [4.55, 7.05], o: SASH(3)},
          {s: 31.35, w: 2.35, y: [7.75, 9.95], o: SASH(3)},
          {s: 31.35, w: 1.35, y: [10.65, 12.15], o: SASH(2)},
        ],
      },
      // #29 cream-white plastered corner house (pand 6, s 33.40..37.84)
      {
        s: [33.40, 37.84],
        bands: [[1.15, C.plinth], [99, C.stone]],
        wins: [
          {s: 34.45, w: 1.05, y: [0.45, 3.10], o: DOOR(C.dark)},
          {s: 36.45, w: 1.05, y: [1.25, 3.45], o: SASH(2)},
          ...[34.45, 36.45].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.00, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      // #15 stoop & neck-gable white crest
      slab(tools, F.f, 4.00, 0, 1.45, 1.30, 1.20, C.plinth, -0.22);
      slab(tools, F.f, 2.50, 14.30, 1.85, 0.45, 0.24, C.stone, -0.02);
      // #17 white cornice
      longBand(tools, F, 4.98, 10.14, 12.60, 13.30, 0.28, C.stone);
      // #21 stoop & white spout/neck gable scrolls
      slab(tools, F.f, 19.25, 0, 1.55, 1.40, 1.30, C.plinth, -0.22);
      slab(tools, F.f, 17.70, 13.60, 2.20, 0.50, 0.24, C.stone, -0.02);
      // #25 white shopfront cornice + deep crowning cornice + twin dormers
      longBand(tools, F, 20.26, 29.31, 3.65, 4.05, 0.24, C.stone);
      longBand(tools, F, 20.26, 29.31, 12.60, 13.40, 0.30, C.stone);
      slab(tools, F.f, 22.90, 13.40, 1.45, 1.35, 0.40, C.stone, -0.18);
      slab(tools, F.f, 26.30, 13.40, 1.45, 1.35, 0.40, C.stone, -0.18);
      // #27 stone voussoir keys & brick dentil frieze
      longBand(tools, F, 29.31, 33.41, 4.05, 4.30, 0.20, C.stone);
      longBand(tools, F, 29.31, 33.41, 12.40, 13.00, 0.24, C.stone);
      // #29 white crowning cornice
      longBand(tools, F, 33.40, 37.84, 12.80, 13.50, 0.28, C.stone);
    },
  };

  // North alley return beside De Maan (w02-358, s 0..22.50)
  const fNorth: Front = {
    tag: 'w02-358',
    a: [18.22, 6.95],
    b: [-4.26, 7.80],
    n: norm2(-0.0378, -0.9993),
    ownEdge: true,
    segs: [{
      s: [0, 22.50],
      bands: [[1.20, C.plinth], [99, C.brick]],
      wins: [
        ...[2.5, 6.5, 10.5, 14.5, 18.5].map(s => ({s, w: 1.15, y: RG, o: SASH(2)})),
        ...[2.5, 6.5, 10.5, 14.5, 18.5].flatMap(s => [R1, R2].map(y => ({s, w: 1.10, y, o: SASH(2)}))),
      ],
    }],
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
    fronts: [fCanal, fNorth],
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
