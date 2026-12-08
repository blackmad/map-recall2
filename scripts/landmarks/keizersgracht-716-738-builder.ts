import type {BuildingTools} from './cultural-builders';
import {roofHeightAt, slab} from './nearbar-kit';
import {type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, mergeGableHalves, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import source from './keizersgracht-716-738-footprints.json';

/**
 * Keizersgracht 716-738 canal row (10 contiguous Rijksmonumenten RM 2716-2725
 * anchored at BAG 0363100012171050).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/keizersgracht-716-738-brief.md (extended across all 10 panden, 68.7 m):
 *  - #738 (pand 9, s 0..5.87): brown-brick 3-bay house with grey stone souterrain & modillion cornice;
 *  - #736 (pand 8, s 5.87..11.24): cream-white plastered 2-bay house with stone plinth & modillion cornice;
 *  - #730-734 (pand 7, s 11.24..29.81): grand grey-sandstone 5-bay patrician palace with double stoop,
 *    pedimented portal with circular fanlight, and deep modillion cornice;
 *  - #728 (pand 6, s 29.80..37.25): dark charcoal 3-bay house with grey ashlar plinth & white cornice;
 *  - #726 (pand 5, s 37.25..42.84): brown-brick 3-bay house with stone plinth;
 *  - #724 (pand 4, s 42.84..48.45): red-brown 3-bay house with deep white console cornice;
 *  - #722 (pand 3, s 48.45..54.04): tall dark charcoal 3-bay house with deep white console cornice;
 *  - #720 (pand 2, s 54.04..59.62): grey-brown 3-bay house with attic frieze & white cornice;
 *  - #718 (pand 1, s 59.88..64.51): warm brown 3-bay house with circular-framed arched dormer;
 *  - #716 (pand 0, s 64.50..68.74): dark charcoal 3-bay corner house with broad white timber shopfront,
 *    sandstone halsgevel and red loft shutters.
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

const RG: [number, number] = [1.40, 4.10];
const R1: [number, number] = [4.90, 7.60];
const R2: [number, number] = [8.35, 10.65];
const R3: [number, number] = [11.35, 13.05];

const SASH = (cols = 2): OpenOpts => ({depth: 0.16, edge: 0.08, bar: 0.05, frame: C.frame, cols, bars: [1.05]});
const DOOR = (back: Col = C.walnut): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.15], back});
const SHOP = (cols = 3): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, cols, bars: [2.15]});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };

export function buildKeizersgracht716738(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const dd = dropDoubledWalls(raw0.surfaces, raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.55 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const src: Src = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};

  const fCanal: Front = {
    tag: 'w01-343',
    a: [64.06, -23.42],
    b: [-2.0, -3.65],
    n: norm2(-0.2855, -0.9584),
    ownEdge: true,
    segs: [
      // #738 brown brick 3-bay house (pand 9, s 0..5.87)
      {
        s: [0, 5.87],
        bands: [[1.45, C.plinth], [99, C.brick]],
        wins: [
          {s: 1.05, w: 1.15, y: [1.80, 4.70], o: SASH(2)},
          {s: 2.95, w: 1.15, y: [1.80, 4.70], o: SASH(2)},
          {s: 4.85, w: 1.15, y: [1.80, 4.70], o: SASH(2)},
          {s: 1.05, w: 1.00, y: [0.15, 1.15], o: SASH(2)},
          {s: 2.95, w: 1.00, y: [0.15, 1.15], o: SASH(2)},
          {s: 4.85, w: 1.05, y: [0.15, 1.25], o: DOOR(C.dark)},
          ...[1.05, 2.95, 4.85].flatMap(s =>
            [[5.55, 8.25], [9.05, 11.45], [12.15, 13.75]].map(y => ({s, w: 1.10, y: y as [number, number], o: SASH(2)})),
          ),
        ],
      },
      // #736 cream-white plastered 2-bay house (pand 8, s 5.87..11.24)
      {
        s: [5.87, 11.24],
        bands: [[1.45, C.plinth], [99, C.stone]],
        wins: [
          {s: 7.40, w: 1.25, y: [1.80, 4.70], o: SASH(2)},
          {s: 9.65, w: 1.25, y: [1.80, 4.70], o: SASH(2)},
          {s: 7.40, w: 1.05, y: [0.15, 1.25], o: DOOR(C.dark)},
          {s: 9.65, w: 1.15, y: [0.15, 1.15], o: SASH(2)},
          ...[7.40, 9.65].flatMap(s =>
            [[5.55, 8.25], [9.05, 11.45], [12.15, 13.75]].map(y => ({s, w: 1.20, y: y as [number, number], o: SASH(2)})),
          ),
        ],
      },
      // #730-734 grand sandstone patrician double palace (pand 7, s 11.24..29.81)
      {
        s: [11.24, 29.81],
        bands: [[1.55, C.plinth], [99, C.stone]],
        wins: [
          {s: 13.45, w: 1.35, y: [1.90, 4.80], o: SASH(2)},
          {s: 16.55, w: 1.35, y: [1.90, 4.80], o: SASH(2)},
          {s: 19.65, w: 1.35, y: [1.95, 5.15], o: DOOR(C.dark)},
          {s: 22.85, w: 1.35, y: [1.90, 4.80], o: SASH(2)},
          {s: 26.25, w: 1.35, y: [1.90, 4.80], o: SASH(2)},
          ...[13.45, 16.55, 22.85, 26.25].map(s => ({s, w: 1.25, y: [0.20, 1.25] as [number, number], o: SASH(2)})),
          {s: 19.65, w: 1.25, y: [0.20, 1.30], o: DOOR(C.dark)},
          ...[13.45, 16.55, 19.65, 22.85, 26.25].flatMap(s =>
            [[5.65, 8.45], [9.25, 11.75], [12.45, 13.95]].map(y => ({s, w: 1.30, y: y as [number, number], o: SASH(2)})),
          ),
        ],
      },
      // #728 dark charcoal 3-bay house with grey stone plinth (pand 6, s 29.80..37.25)
      {
        s: [29.80, 37.25],
        bands: [[1.55, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 31.15, w: 1.15, y: [1.75, 4.45], o: SASH(2)},
          {s: 33.15, w: 1.15, y: [1.75, 4.45], o: SASH(2)},
          {s: 35.15, w: 1.15, y: [1.75, 4.45], o: SASH(2)},
          {s: 31.15, w: 1.05, y: [0.15, 1.25], o: DOOR(C.stone)},
          ...[33.15, 35.15].map(s => ({s, w: 1.05, y: [0.15, 1.15] as [number, number], o: SASH(2)})),
          ...[31.15, 33.15, 35.15].flatMap(s =>
            [[5.25, 7.95], [8.65, 10.65]].map(y => ({s, w: 1.10, y: y as [number, number], o: SASH(2)})),
          ),
        ],
      },
      // #726 brown-brick 3-bay house (pand 5, s 37.25..42.84)
      {
        s: [37.25, 42.84],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 38.30, w: 1.15, y: RG, o: SASH(2)},
          {s: 40.05, w: 1.15, y: RG, o: SASH(2)},
          {s: 41.80, w: 1.15, y: RG, o: DOOR(C.dark)},
          ...[38.30, 40.05, 41.80].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.10, y, o: SASH(2)}))),
        ],
      },
      // #724 red-brown 3-bay house (pand 4, s 42.84..48.45)
      {
        s: [42.84, 48.45],
        bands: [[1.35, C.plinth], [99, C.red]],
        wins: [
          {s: 43.90, w: 1.15, y: [1.45, 4.15], o: DOOR(C.dark)},
          {s: 45.65, w: 1.15, y: RG, o: SASH(2)},
          {s: 47.40, w: 1.15, y: RG, o: SASH(2)},
          ...[43.90, 45.65, 47.40].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.10, y, o: SASH(2)}))),
        ],
      },
      // #722 tall dark charcoal 3-bay house (pand 3, s 48.45..54.04)
      {
        s: [48.45, 54.04],
        bands: [[1.35, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 49.50, w: 1.15, y: [1.45, 4.15], o: DOOR(C.dark)},
          {s: 51.25, w: 1.15, y: RG, o: SASH(2)},
          {s: 53.00, w: 1.15, y: RG, o: SASH(2)},
          ...[49.50, 51.25, 53.00].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.10, y, o: SASH(2)}))),
          ...[49.50, 51.25, 53.00].map(s => ({s, w: 1.05, y: [13.75, 15.25] as [number, number], o: SASH(2)})),
        ],
      },
      // #720 grey-brown 3-bay house (pand 2, s 54.04..59.62)
      {
        s: [54.04, 59.62],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 55.10, w: 1.15, y: RG, o: SASH(2)},
          {s: 56.85, w: 1.15, y: RG, o: SASH(2)},
          {s: 58.60, w: 1.15, y: [1.45, 4.15], o: DOOR(C.dark)},
          ...[55.10, 56.85, 58.60].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.10, y, o: SASH(2)}))),
        ],
      },
      // #718 brown-brick 3-bay house (pand 1, s 59.88..64.51)
      {
        s: [59.88, 64.51],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          {s: 60.75, w: 0.95, y: [1.35, 4.00], o: DOOR(C.dark)},
          {s: 62.20, w: 0.95, y: RG, o: SASH(2)},
          {s: 63.65, w: 0.95, y: RG, o: SASH(2)},
          ...[60.75, 62.20, 63.65].flatMap(s => [R1, R2].map(y => ({s, w: 0.92, y, o: SASH(2)}))),
        ],
      },
      // #716 dark charcoal corner house with white timber shopfront & red loft shutters (pand 0, s 64.50..68.74)
      {
        s: [64.50, 68.74],
        bands: [[3.85, C.stone], [99, C.charcoal]],
        wins: [
          {s: 66.45, w: 2.85, y: [0.40, 3.35], o: SHOP(4)},
          {s: 65.70, w: 1.00, y: R1, o: SASH(2)},
          {s: 67.45, w: 1.00, y: R1, o: SASH(2)},
          {s: 66.55, w: 1.25, y: R2, o: SASH(2)},
        ],
      },
    ],
    extra: (tools, F) => {
      // #738 & #736 modillion cornices
      longBand(tools, F, 0, 11.24, 15.10, 16.20, 0.34, C.stone);
      // #730-734 grand double stoop, pedimented portal & deep modillion cornice
      slab(tools, F.f, 19.65, 0, 4.20, 1.75, 1.65, C.plinth, -0.26);
      slab(tools, F.f, 19.65, 1.75, 4.25, 0.16, 1.70, C.stone, -0.26);
      slab(tools, F.f, 19.65, 5.20, 2.25, 0.55, 0.34, C.stone, -0.20);
      longBand(tools, F, 11.24, 29.81, 14.80, 15.90, 0.36, C.stone);
      // #728 white string course & deep cornice
      longBand(tools, F, 29.80, 37.25, 4.55, 4.80, 0.18, C.stone);
      longBand(tools, F, 29.80, 37.25, 11.50, 12.35, 0.32, C.stone);
      // #724, #722, #720, #718 deep white console cornices
      longBand(tools, F, 42.84, 48.45, 14.10, 14.95, 0.32, C.stone);
      longBand(tools, F, 48.45, 54.04, 15.95, 16.95, 0.36, C.stone);
      longBand(tools, F, 54.04, 59.62, 13.70, 14.55, 0.32, C.stone);
      longBand(tools, F, 59.88, 64.51, 11.30, 12.00, 0.28, C.stone);
      // #716 sandstone halsgevel crest & red loft shutters
      slab(tools, F.f, 65.50, 8.35, 0.45, 2.15, 0.22, C.red, -0.16);
      slab(tools, F.f, 67.60, 8.35, 0.45, 2.15, 0.22, C.red, -0.16);
      slab(tools, F.f, 66.55, 11.20, 2.15, 0.55, 0.26, C.stone, -0.16);
    },
  };

  // West alley return of #726 (w02-254, s 0..28.0)
  const fAlley: Front = {
    tag: 'w02-254',
    a: [23.29, -11.21],
    b: [31.15, 15.66],
    n: norm2(-0.9598, 0.2808),
    ownEdge: true,
    segs: [{
      s: [0, 28.0],
      bands: [[1.20, C.plinth], [99, C.brick]],
      wins: [
        ...[3.5, 7.5, 11.5, 15.5, 19.5, 23.5].map(s => ({s, w: 1.05, y: R1, o: SASH(2)})),
        ...[3.5, 7.5, 11.5, 15.5, 19.5, 23.5].map(s => ({s, w: 1.05, y: R2, o: SASH(2)})),
      ],
    }],
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.len < 2.2 || w.yt - w.yb < 3.0 ||
    [0.5, 1.2].some(d => roofHeightAt(src.surfaces as never, w.cx + w.n[0] * d, w.cz + w.n[1] * d) !== null);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: R1, pitch: 2.8, w: 1.10, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 10.5) rows.push({y: R2, pitch: 2.8, w: 1.05, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fCanal, fAlley],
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
