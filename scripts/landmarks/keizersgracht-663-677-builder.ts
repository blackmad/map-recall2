import type {BuildingTools} from './cultural-builders';
import {getSink, roofHeightAt, setSink, slab} from './nearbar-kit';
import {type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, mergeGableHalves, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import source from './keizersgracht-663-677-footprints.json';

/**
 * Keizersgracht 663-677 & Reguliersgracht 31-39 corner ensemble (12 panden, 9 Rijksmonumenten
 * anchored at BAG 0363100012178670).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/keizersgracht-663-677-brief.md:
 *  - w01-163 (Keizersgracht N-side quay, 40.15 m):
 *     * s -0.29..6.81: Reguliersgracht 39 side return (brown brick, 2 bays);
 *     * s 6.81..10.05: #663 dark charcoal 2-bay house with curved white bell cornice & stone stoop;
 *     * s 10.05..14.95: #665 red-brown 3-bay house with white keystone lintels & console cornice;
 *     * s 14.95..19.81: #667 dark charcoal 2-bay house with stone plinth & deep console cornice;
 *     * s 19.80..25.00: #669 red-brown 2-bay house with white speklagen/quoins, window pediments & stepped dormer;
 *     * s 25.00..28.84: #671 brown-brick 3-bay halsgevel with white doorway surround & stoop;
 *     * s 28.84..39.89: #673, #675 (charcoal), #677 3-bay canal houses with shared stone stoops & deep cornices.
 *  - w02-268 (Reguliersgracht E-side quay, 25.16 m):
 *     * s 0.19..6.31: #31 dark brown-brick corner house with charcoal ground floor & red pantile roof;
 *     * s 6.31..12.82: #33 brown-brick 3-bay house with projecting white 1st-floor wooden bay/balcony;
 *     * s 12.82..17.94: #35 dark charcoal 3-bay house with white pui doorway surround & red door;
 *     * s 17.94..25.44: #37-#39 brown-brick neck/spout gable houses.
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
const R2: [number, number] = [7.75, 9.85];
const R3: [number, number] = [10.45, 11.85];

const SASH = (cols = 2): OpenOpts => ({depth: 0.16, edge: 0.08, bar: 0.05, frame: C.frame, cols, bars: [1.05]});
const DOOR = (back: Col = C.walnut): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.15], back});
const SHOP = (cols = 3): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, cols, bars: [2.15]});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };

export function buildKeizersgracht663677(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const dd = dropDoubledWalls(raw0.surfaces, raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.55 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const src: Src = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};

  const fKeizers: Front = {
    tag: 'w01-163',
    a: [-15.63, 18.63],
    b: [22.73, 6.76],
    n: norm2(0.2956, 0.9553),
    ownEdge: true,
    segs: [
      // Reguliersgracht 39 side return (pand 11, s -0.29..6.81, yt=9.34)
      {
        s: [-0.29, 6.81],
        bands: [[1.05, C.plinth], [99, C.brick]],
        wins: [
          {s: 1.50, w: 1.05, y: [1.30, 3.30], o: SASH(2)},
          {s: 4.50, w: 1.05, y: [1.30, 3.30], o: SASH(2)},
          {s: 1.50, w: 1.00, y: [4.25, 6.25], o: SASH(2)},
          {s: 4.50, w: 1.00, y: [4.25, 6.25], o: SASH(2)},
        ],
      },
      // #663 dark charcoal 2-bay bell cornice house (pand 7, s 6.81..10.05)
      {
        s: [6.81, 10.05],
        bands: [[1.15, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 7.75, w: 0.95, y: RG, o: SASH(2)},
          {s: 9.10, w: 0.95, y: RG, o: DOOR(C.dark)},
          ...[7.75, 9.10].flatMap(s => [R1, R2].map(y => ({s, w: 0.92, y, o: SASH(2)}))),
          {s: 8.42, w: 0.90, y: [10.00, 11.00], o: SASH(2)},
        ],
      },
      // #665 red-brown 3-bay house with white keystone lintels (pand 6, s 10.05..14.95)
      {
        s: [10.05, 14.95],
        bands: [[1.20, C.plinth], [99, C.red]],
        wins: [
          {s: 11.05, w: 1.00, y: [1.45, 4.10], o: DOOR(C.dark)},
          {s: 12.60, w: 1.05, y: [1.45, 4.00], o: SASH(2)},
          {s: 14.05, w: 1.05, y: [1.45, 4.00], o: SASH(2)},
          {s: 12.60, w: 1.00, y: [0.15, 0.95], o: SASH(2)},
          {s: 14.05, w: 1.00, y: [0.15, 0.95], o: SASH(2)},
          ...[11.05, 12.60, 14.05].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.00, y, o: SASH(2)}))),
        ],
      },
      // #667 dark charcoal 2-bay house (pand 5, s 14.95..19.81)
      {
        s: [14.95, 19.81],
        bands: [[1.20, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 16.35, w: 1.20, y: [1.45, 4.05], o: SASH(2)},
          {s: 18.45, w: 1.20, y: [1.45, 4.05], o: SASH(2)},
          {s: 16.35, w: 1.15, y: [0.15, 1.00], o: SASH(2)},
          {s: 18.45, w: 1.15, y: [0.15, 1.00], o: DOOR(C.dark)},
          ...[16.35, 18.45].flatMap(s => [R1, R2].map(y => ({s, w: 1.15, y, o: SASH(2)}))),
        ],
      },
      // #669 red-brown 2-bay house with white speklagen & pediments (pand 4, s 19.80..25.00)
      {
        s: [19.80, 25.00],
        bands: [[1.45, C.plinth], [99, C.red]],
        wins: [
          {s: 21.35, w: 1.20, y: [1.65, 4.25], o: SASH(2)},
          {s: 23.45, w: 1.20, y: [1.65, 4.25], o: SASH(2)},
          {s: 21.35, w: 1.15, y: [0.15, 1.15], o: SASH(2)},
          {s: 23.45, w: 1.15, y: [0.15, 1.15], o: DOOR(C.dark)},
          ...[21.35, 23.45].flatMap(s => [[4.95, 7.65], [8.35, 10.65], [11.35, 13.05]].map(y => ({s, w: 1.15, y: y as [number, number], o: SASH(2)}))),
        ],
      },
      // #671 brown-brick 3-bay halsgevel (pand 0, s 25.00..28.84)
      {
        s: [25.00, 28.84],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          {s: 25.75, w: 0.85, y: [1.45, 4.05], o: DOOR(C.dark)},
          {s: 26.95, w: 0.85, y: [1.45, 4.00], o: SASH(2)},
          {s: 28.10, w: 0.85, y: [1.45, 4.00], o: SASH(2)},
          ...[25.75, 26.95, 28.10].flatMap(s => [R1, R2].map(y => ({s, w: 0.82, y, o: SASH(2)}))),
        ],
      },
      // #673 brown brick (pand 1, s 28.84..32.41)
      {
        s: [28.84, 32.41],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          {s: 29.55, w: 0.82, y: RG, o: SASH(2)},
          {s: 30.65, w: 0.82, y: RG, o: SASH(2)},
          {s: 31.75, w: 0.82, y: [1.40, 4.05], o: DOOR(C.dark)},
          ...[29.55, 30.65, 31.75].flatMap(s => [R1, R2].map(y => ({s, w: 0.80, y, o: SASH(2)}))),
        ],
      },
      // #675 dark charcoal brick (pand 2, s 32.41..36.11)
      {
        s: [32.41, 36.11],
        bands: [[1.20, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 33.15, w: 0.85, y: [1.40, 4.05], o: DOOR(C.dark)},
          {s: 34.25, w: 0.85, y: RG, o: SASH(2)},
          {s: 35.40, w: 0.85, y: RG, o: SASH(2)},
          ...[33.15, 34.25, 35.40].flatMap(s => [R1, R2].map(y => ({s, w: 0.82, y, o: SASH(2)}))),
        ],
      },
      // #677 brown brick (pand 3, s 36.11..39.89)
      {
        s: [36.11, 39.89],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          {s: 36.85, w: 0.85, y: [1.40, 4.05], o: DOOR(C.dark)},
          {s: 38.00, w: 0.85, y: RG, o: SASH(2)},
          {s: 39.15, w: 0.85, y: RG, o: SASH(2)},
          ...[36.85, 38.00, 39.15].flatMap(s => [R1, R2].map(y => ({s, w: 0.82, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      // #663 curved white bell cornice & stone stoop
      slab(tools, F.f, 8.42, 9.60, 3.10, 0.45, 0.28, C.stone, -0.18);
      slab(tools, F.f, 9.10, 0, 1.40, 1.35, 1.25, C.plinth, -0.22);
      // #665 stone stoop, white doorway surround & console cornice
      slab(tools, F.f, 11.05, 0, 1.65, 1.40, 1.30, C.plinth, -0.22);
      slab(tools, F.f, 11.05, 4.10, 1.35, 0.35, 0.30, C.stone, -0.20);
      longBand(tools, F, 10.05, 14.95, 12.60, 13.40, 0.30, C.stone);
      // #667 white console cornice
      longBand(tools, F, 14.95, 19.81, 11.60, 12.40, 0.30, C.stone);
      // #669 white stone corner bands/speklagen, pediments, deep console cornice & stepped dormer
      for (const yBand of [2.5, 5.8, 9.0, 11.8]) longBand(tools, F, 19.85, 24.95, yBand, yBand + 0.22, 0.16, C.stone);
      for (const sp of [21.35, 23.45]) {
        slab(tools, F.f, sp, 7.75, 1.45, 0.35, 0.26, C.stone, -0.18);
        slab(tools, F.f, sp, 10.75, 1.45, 0.35, 0.26, C.stone, -0.18);
      }
      longBand(tools, F, 19.80, 25.00, 13.80, 14.70, 0.34, C.stone);
      slab(tools, F.f, 22.40, 14.70, 2.80, 1.70, 0.45, C.stone, -0.16);
      // #671-#677 stone stoops, white doorway surrounds & deep white console cornices
      slab(tools, F.f, 25.75, 0, 1.40, 1.35, 1.25, C.plinth, -0.22);
      slab(tools, F.f, 32.45, 0, 2.40, 1.35, 1.30, C.plinth, -0.22);
      slab(tools, F.f, 36.85, 0, 1.50, 1.35, 1.25, C.plinth, -0.22);
      longBand(tools, F, 28.84, 39.89, 11.75, 12.55, 0.32, C.stone);
    },
  };

  const fReguliers: Front = {
    tag: 'w02-268',
    a: [-16.42, -6.52],
    b: [-15.63, 18.63],
    n: norm2(-0.9995, 0.0314),
    ownEdge: true,
    segs: [
      // #31 corner house: charcoal ground floor, brown brick upper (pand 0, s 0.19..6.31)
      {
        s: [0.19, 6.31],
        bands: [[3.95, C.charcoal], [99, C.brick]],
        wins: [
          {s: 1.35, w: 1.05, y: [1.30, 3.60], o: SASH(2)},
          {s: 3.15, w: 1.05, y: [1.30, 3.60], o: SASH(2)},
          {s: 4.95, w: 1.15, y: [1.30, 3.80], o: DOOR(C.dark)},
          ...[1.35, 3.15, 4.95].flatMap(s => [R1, R2].map(y => ({s, w: 1.05, y, o: SASH(2)}))),
        ],
      },
      // #33 warm brown brick with projecting white 1st-floor wooden bay (pand 8, s 6.31..12.82)
      {
        s: [6.31, 12.82],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 7.45, w: 1.10, y: [1.35, 3.85], o: SASH(2)},
          {s: 9.55, w: 1.25, y: [1.35, 3.85], o: SASH(2)},
          {s: 11.65, w: 1.10, y: [1.35, 3.85], o: SASH(2)},
          ...[7.45, 9.55, 11.65].flatMap(s =>
            [R1, R2].filter(y => !(s === 9.55 && y === R1)).map(y => ({s, w: 1.10, y, o: SASH(2)})),
          ),
        ],
      },
      // #35 dark charcoal 3-bay house with white doorway surround & red door (pand 9, s 12.82..17.94)
      {
        s: [12.82, 17.94],
        bands: [[1.15, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 14.00, w: 1.40, y: [1.30, 3.85], o: SHOP(3)},
          {s: 15.80, w: 0.90, y: [1.30, 3.85], o: SASH(1)},
          {s: 17.10, w: 1.05, y: [1.30, 3.85], o: DOOR(C.red)},
          ...[13.85, 15.35, 16.90].flatMap(s => [R1, R2].map(y => ({s, w: 0.95, y, o: SASH(2)}))),
        ],
      },
      // #37 brown-brick 2-bay spout/neck gable (pand 10, s 17.94..21.34)
      {
        s: [17.94, 21.34],
        bands: [[1.10, C.plinth], [99, C.brick]],
        wins: [
          {s: 18.80, w: 0.85, y: [1.25, 3.70], o: DOOR(C.dark)},
          {s: 20.30, w: 1.15, y: [1.25, 3.70], o: SASH(2)},
          {s: 19.60, w: 1.75, y: [4.55, 6.95], o: SASH(3)},
          {s: 19.60, w: 1.75, y: [7.65, 9.65], o: SASH(3)},
        ],
      },
      // #39 brown-brick corner house with white ground pui (pand 11, s 21.34..25.44)
      {
        s: [21.34, 25.44],
        bands: [[3.85, C.stone], [99, C.brick]],
        wins: [
          {s: 23.35, w: 2.30, y: [0.40, 3.45], o: SHOP(4)},
          {s: 22.35, w: 1.05, y: [4.55, 6.85], o: SASH(2)},
          {s: 24.30, w: 1.05, y: [4.55, 6.85], o: SASH(2)},
          {s: 22.35, w: 1.00, y: [7.55, 9.55], o: SASH(2)},
          {s: 24.30, w: 1.00, y: [7.55, 9.55], o: SASH(2)},
        ],
      },
    ],
    extra: (tools, F) => {
      // #31 deep white crowning cornice
      longBand(tools, F, 0.19, 6.31, 11.40, 12.15, 0.30, C.stone);
      // #33 projecting white wooden bay window / balcony on 1st floor + white cornice
      slab(tools, F.f, 9.55, 4.35, 1.95, 2.95, 0.65, C.stone, 0.02);
      slab(tools, F.f, 9.55, 7.35, 2.05, 0.85, 0.68, C.stone, 0.02);
      slab(tools, F.f, 9.56, 11.70, 6.50, 0.75, 0.36, C.stone, 0.02);
      // #35 white doorway surround around red door + white neck gable crest
      slab(tools, F.f, 17.10, 1.30, 1.45, 2.75, 0.24, C.stone, 0.02);
      slab(tools, F.f, 15.38, 11.35, 5.10, 0.65, 0.36, C.stone, 0.02);
      slab(tools, F.f, 15.38, 12.10, 2.10, 1.10, 0.24, C.stone, 0.02);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.len < 2.2 || w.yt - w.yb < 3.0 ||
    [0.5, 1.2].some(d => roofHeightAt(src.surfaces as never, w.cx + w.n[0] * d, w.cz + w.n[1] * d) !== null);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: R1, pitch: 2.8, w: 1.10, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.8, w: 1.05, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  const sink0 = getSink();
  setSink(0.35, true);
  try {
    buildHandBlock(b, {
      src: src as never,
      fronts: [fKeizers, fReguliers],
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
