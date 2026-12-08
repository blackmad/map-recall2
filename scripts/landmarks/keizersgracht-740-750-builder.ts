import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, mergeGableHalves, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import source from './keizersgracht-740-750-footprints.json';

/**
 * Keizersgracht 740-750 canal row (6 contiguous Rijksmonumenten RM 2726-2731
 * anchored at BAG 0363100012178684).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/keizersgracht-740-750-brief.md (extended across all 6 panden, s 6.69..41.24):
 *  - #750 (pand 5, s 6.69..11.64): dark charcoal 3-bay house with carved grey ashlar plinth & window surrounds;
 *  - #748 (pand 4, s 11.64..17.98): warm brown-brick 3-bay house with grey stone souterrain & tall console cornice;
 *  - #746 (pand 3, s 17.98..25.15): tall 5-storey dark charcoal house with grey ashlar plinth & 1st-floor surrounds;
 *  - #744 (pand 2, s 25.15..30.46): brown-brick 3-bay house with carved sandstone portal, double stoop & cornice;
 *  - #742 (pand 1, s 30.46..35.84): dark charcoal 3-bay house with stone stoop & white cornice;
 *  - #740 (pand 0, s 35.84..41.24): red-brown brick 3-bay house with stone stoop & white cornice.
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

const RG: [number, number] = [1.55, 4.45];
const R1: [number, number] = [5.25, 8.05];
const R2: [number, number] = [8.75, 11.15];
const R3: [number, number] = [11.85, 13.65];

const SASH = (cols = 2): OpenOpts => ({depth: 0.16, edge: 0.08, bar: 0.05, frame: C.frame, cols, bars: [1.05]});
const DOOR = (back: Col = C.walnut): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.15], back});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };

export function buildKeizersgracht740750(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const dd = dropDoubledWalls(raw0.surfaces, raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.55 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const src: Src = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};

  const fCanal: Front = {
    tag: 'w03-344',
    a: [33.5, -24.0],
    b: [-6.0, -12.0],
    n: norm2(-0.285, -0.959),
    ownEdge: true,
    segs: [
      // #750 dark charcoal 3-bay house (pand 5, s 6.69..11.64)
      {
        s: [6.69, 11.64],
        bands: [[1.65, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 7.75, w: 1.05, y: [1.80, 4.65], o: SASH(2)},
          {s: 9.15, w: 1.05, y: [1.80, 4.65], o: SASH(2)},
          {s: 10.60, w: 1.05, y: [1.80, 4.65], o: SASH(2)},
          {s: 7.75, w: 0.95, y: [0.15, 1.35], o: DOOR(C.dark)},
          {s: 9.15, w: 0.95, y: [0.15, 1.25], o: {...SASH(2), bars: [0.55]}},
          {s: 10.60, w: 0.95, y: [0.15, 1.35], o: DOOR(C.dark)},
          ...[7.75, 9.15, 10.60].flatMap(s =>
            [[5.35, 8.15], [8.85, 11.25], [11.95, 13.75], [14.45, 15.85]].map(y => ({s, w: 1.00, y: y as [number, number], o: SASH(2)})),
          ),
        ],
      },
      // #748 warm brown-brick 3-bay house (pand 4, s 11.64..17.98)
      {
        s: [11.64, 17.98],
        bands: [[1.65, C.plinth], [99, C.brick]],
        wins: [
          {s: 12.85, w: 1.15, y: [1.80, 4.65], o: SASH(2)},
          {s: 14.80, w: 1.15, y: [1.80, 4.65], o: SASH(2)},
          {s: 16.75, w: 1.15, y: [1.80, 4.65], o: SASH(2)},
          {s: 12.85, w: 1.05, y: [0.15, 1.35], o: DOOR(C.dark)},
          ...[14.80, 16.75].map(s => ({s, w: 1.05, y: [0.15, 1.25] as [number, number], o: {...SASH(2), bars: [0.55]}})),
          ...[12.85, 14.80, 16.75].flatMap(s =>
            [[5.35, 8.15], [8.85, 11.25], [11.95, 13.75], [14.45, 15.95]].map(y => ({s, w: 1.10, y: y as [number, number], o: SASH(2)})),
          ),
        ],
      },
      // #746 tall 5-storey dark charcoal house (pand 3, s 17.98..25.15)
      {
        s: [17.98, 25.15],
        bands: [[1.75, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 19.35, w: 1.30, y: [1.95, 4.85], o: SASH(2)},
          {s: 21.55, w: 1.30, y: [1.95, 4.85], o: SASH(2)},
          {s: 23.75, w: 1.30, y: [1.95, 4.85], o: SASH(2)},
          {s: 19.35, w: 1.15, y: [0.15, 1.40], o: DOOR(C.dark)},
          {s: 21.55, w: 1.15, y: [0.15, 1.30], o: {...SASH(2), bars: [0.55]}},
          {s: 23.75, w: 1.15, y: [0.15, 1.40], o: DOOR(C.dark)},
          ...[19.35, 21.55, 23.75].flatMap(s =>
            [[5.55, 8.45], [9.15, 11.65], [12.35, 14.45], [15.15, 17.05], [17.75, 19.35]].map(y => ({s, w: 1.20, y: y as [number, number], o: SASH(2)})),
          ),
        ],
      },
      // #744 brown-brick 3-bay house with carved sandstone portal (pand 2, s 25.15..30.46)
      {
        s: [25.15, 30.46],
        bands: [[1.55, C.plinth], [99, C.brick]],
        wins: [
          {s: 26.25, w: 1.15, y: [1.75, 4.65], o: DOOR(C.dark)},
          {s: 27.85, w: 1.15, y: RG, o: SASH(2)},
          {s: 29.45, w: 1.15, y: RG, o: SASH(2)},
          ...[26.25, 27.85, 29.45].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.10, y, o: SASH(2)}))),
          ...[26.25, 27.85, 29.45].map(s => ({s, w: 1.05, y: [14.35, 15.85] as [number, number], o: SASH(2)})),
        ],
      },
      // #742 dark charcoal 3-bay house (pand 1, s 30.46..35.84)
      {
        s: [30.46, 35.84],
        bands: [[1.45, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 31.55, w: 1.15, y: RG, o: SASH(2)},
          {s: 33.15, w: 1.15, y: RG, o: SASH(2)},
          {s: 34.75, w: 1.15, y: [1.65, 4.55], o: DOOR(C.dark)},
          ...[31.55, 33.15, 34.75].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.10, y, o: SASH(2)}))),
        ],
      },
      // #740 red-brown 3-bay house (pand 0, s 35.84..41.24)
      {
        s: [35.84, 41.24],
        bands: [[1.45, C.plinth], [99, C.red]],
        wins: [
          {s: 36.95, w: 1.15, y: [1.65, 4.55], o: DOOR(C.dark)},
          {s: 38.55, w: 1.15, y: RG, o: SASH(2)},
          {s: 40.15, w: 1.15, y: RG, o: SASH(2)},
          ...[36.95, 38.55, 40.15].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.10, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      // #748 & #746 cornices
      longBand(tools, F, 11.64, 17.98, 16.50, 17.50, 0.34, C.stone);
      // #744 carved sandstone portal, double stone stoop & carved console cornice
      slab(tools, F.f, 26.25, 0, 1.95, 1.65, 1.45, C.plinth, -0.24);
      slab(tools, F.f, 26.25, 1.65, 2.00, 0.16, 1.50, C.stone, -0.24);
      slab(tools, F.f, 26.25, 4.65, 1.65, 0.45, 0.30, C.stone, -0.20);
      longBand(tools, F, 25.15, 30.46, 16.30, 17.40, 0.36, C.stone);
      // #742 & #740 stone stoops & deep white cornices
      slab(tools, F.f, 35.85, 0, 2.60, 1.55, 1.40, C.plinth, -0.24);
      longBand(tools, F, 30.46, 41.24, 14.60, 15.60, 0.34, C.stone);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.len < 2.2 || w.yt - w.yb < 3.0;

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: R1, pitch: 2.8, w: 1.10, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 10.5) rows.push({y: R2, pitch: 2.8, w: 1.05, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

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
}
