import type {BuildingTools} from './cultural-builders';
import {getSink, roofHeightAt, setSink, slab} from './nearbar-kit';
import {type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, mergeGableHalves, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import source from './keizersgracht-752-764-footprints.json';

/**
 * Keizersgracht 752-764 canal row (7 contiguous panden, 6 Rijksmonumenten RM 2732-2737
 * anchored at BAG 0363100012178869).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/keizersgracht-752-764-brief.md (extended across all 7 panden, s 1.78..39.03):
 *  - #764 (pand 6, s 1.78..7.45): brown-brick 3-bay house with stone stoop & white cornice;
 *  - #762 (pand 5, s 7.45..13.12): dark charcoal 3-bay house with stone plinth & white doorway surround;
 *  - #760 (pand 4, s 13.12..16.57): red-brown 2-bay house with projecting 1st-floor dark bay on white brackets;
 *  - #758 (pand 3, s 16.57..21.68): brown-brick 3-bay house with white cornice;
 *  - #756 (pand 2, s 21.68..29.12): tall 5-storey brown-brick mansion with carved sandstone portal,
 *    circular transom, double stoop & carved sandstone console cornice;
 *  - #754 (pand 1, s 29.12..34.07): dark charcoal 3-bay house with stone stoop, white surround & cornice;
 *  - #752 (pand 0, s 34.06..39.03): warm brick 3-bay house with stone stoop & sandstone neck gable.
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

const RG: [number, number] = [1.45, 4.25];
const R1: [number, number] = [5.05, 7.75];
const R2: [number, number] = [8.45, 10.65];
const R3: [number, number] = [11.35, 13.05];

const SASH = (cols = 2): OpenOpts => ({depth: 0.16, edge: 0.08, bar: 0.05, frame: C.frame, cols, bars: [1.05]});
const DOOR = (back: Col = C.walnut): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.15], back});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };

export function buildKeizersgracht752764(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const dd = dropDoubledWalls(raw0.surfaces, raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.55 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const src: Src = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};

  const fCanal: Front = {
    tag: 'w03-343',
    a: [33.0, -15.5],
    b: [-5.0, -4.0],
    n: norm2(-0.2962, -0.9551),
    ownEdge: true,
    segs: [
      // #764 (pand 6, s 1.78..7.45)
      {
        s: [1.78, 7.45],
        bands: [[1.30, C.plinth], [99, C.brick]],
        wins: [
          {s: 2.85, w: 1.15, y: RG, o: SASH(2)},
          {s: 4.60, w: 1.15, y: RG, o: SASH(2)},
          {s: 6.35, w: 1.15, y: [1.55, 4.35], o: DOOR(C.dark)},
          ...[2.85, 4.60, 6.35].flatMap(s => [R1, R2].map(y => ({s, w: 1.10, y, o: SASH(2)}))),
        ],
      },
      // #762 (pand 5, s 7.45..13.12)
      {
        s: [7.45, 13.12],
        bands: [[1.30, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 8.55, w: 1.15, y: [1.55, 4.35], o: DOOR(C.dark)},
          {s: 10.30, w: 1.15, y: RG, o: SASH(2)},
          {s: 12.05, w: 1.15, y: RG, o: SASH(2)},
          ...[8.55, 10.30, 12.05].flatMap(s => [R1, R2].map(y => ({s, w: 1.10, y, o: SASH(2)}))),
        ],
      },
      // #760 red-brown 2-bay house with projecting 1st-floor bay (pand 4, s 13.12..16.57)
      {
        s: [13.12, 16.57],
        bands: [[1.35, C.plinth], [99, C.red]],
        wins: [
          {s: 14.05, w: 1.15, y: [1.55, 4.35], o: SASH(2)},
          {s: 15.65, w: 1.05, y: [1.55, 4.35], o: DOOR(C.dark)},
          ...[14.05, 15.65].flatMap(s =>
            [R1, R2, R3].filter(y => !(s === 14.05 && y === R1)).map(y => ({s, w: 1.05, y, o: SASH(2)})),
          ),
        ],
      },
      // #758 (pand 3, s 16.57..21.68)
      {
        s: [16.57, 21.68],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 17.55, w: 1.05, y: [1.55, 4.35], o: DOOR(C.dark)},
          {s: 19.15, w: 1.05, y: RG, o: SASH(2)},
          {s: 20.70, w: 1.05, y: RG, o: SASH(2)},
          ...[17.55, 19.15, 20.70].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.02, y, o: SASH(2)}))),
        ],
      },
      // #756 tall 5-storey carved sandstone-cornice mansion (pand 2, s 21.68..29.12)
      {
        s: [21.68, 29.12],
        bands: [[1.55, C.plinth], [99, C.brick]],
        wins: [
          {s: 23.15, w: 1.35, y: [1.75, 4.65], o: SASH(2)},
          {s: 25.40, w: 1.35, y: [1.75, 4.65], o: SASH(2)},
          {s: 27.65, w: 1.35, y: [1.75, 4.85], o: DOOR(C.dark)},
          {s: 23.15, w: 1.20, y: [0.15, 1.25], o: {...SASH(2), bars: [0.55]}},
          {s: 25.40, w: 1.20, y: [0.15, 1.25], o: {...SASH(2), bars: [0.55]}},
          ...[23.15, 25.40, 27.65].flatMap(s =>
            [[5.45, 8.25], [9.05, 11.45], [12.15, 14.15], [14.85, 16.55]].map(y => ({s, w: 1.25, y: y as [number, number], o: SASH(2)})),
          ),
        ],
      },
      // #754 dark charcoal 3-bay house (pand 1, s 29.12..34.07)
      {
        s: [29.12, 34.07],
        bands: [[1.35, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 30.15, w: 1.05, y: RG, o: SASH(2)},
          {s: 31.60, w: 1.05, y: RG, o: SASH(2)},
          {s: 33.05, w: 1.05, y: [1.55, 4.35], o: DOOR(C.dark)},
          ...[30.15, 31.60, 33.05].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.00, y, o: SASH(2)}))),
        ],
      },
      // #752 warm brick neck gable house (pand 0, s 34.06..39.03)
      {
        s: [34.06, 39.03],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 35.10, w: 1.05, y: RG, o: SASH(2)},
          {s: 36.55, w: 1.05, y: RG, o: SASH(2)},
          {s: 38.00, w: 1.05, y: [1.55, 4.35], o: DOOR(C.dark)},
          ...[35.10, 36.55, 38.00].flatMap(s => [R1, R2].map(y => ({s, w: 1.00, y, o: SASH(2)}))),
          {s: 36.55, w: 1.25, y: [11.35, 13.05], o: SASH(2)},
          {s: 36.55, w: 0.90, y: [13.75, 15.05], o: SASH(2)},
        ],
      },
    ],
    extra: (tools, F) => {
      // #764 & #762 stoops & cornices
      slab(tools, F.f, 7.45, 0, 2.45, 1.45, 1.35, C.plinth, -0.24);
      longBand(tools, F, 1.78, 13.12, 10.60, 11.40, 0.30, C.stone);
      // #760 projecting dark 1st-floor bay on white console brackets
      slab(tools, F.f, 14.05, 5.00, 1.55, 2.85, 0.65, C.charcoal, -0.10);
      slab(tools, F.f, 13.45, 4.35, 0.35, 0.65, 0.65, C.stone, -0.12);
      slab(tools, F.f, 14.65, 4.35, 0.35, 0.65, 0.65, C.stone, -0.12);
      slab(tools, F.f, 17.40, 12.60, 8.10, 0.80, 0.30, C.stone, 0);
      // #756 double stoop, carved sandstone portal & monumental carved console cornice
      slab(tools, F.f, 27.65, 0, 2.15, 1.70, 1.55, C.plinth, -0.26);
      slab(tools, F.f, 27.65, 1.70, 2.20, 0.16, 1.60, C.stone, -0.26);
      slab(tools, F.f, 27.65, 4.85, 1.75, 0.55, 0.32, C.stone, -0.20);
      slab(tools, F.f, 25.40, 17.10, 7.00, 1.30, 0.38, C.stone, 0);
      // #754 stoop & white cornice
      slab(tools, F.f, 33.05, 0, 1.55, 1.45, 1.30, C.plinth, -0.24);
      slab(tools, F.f, 31.60, 13.50, 4.50, 0.80, 0.32, C.stone, 0);
      // #752 stoop, sandstone neck gable scrolls & hoist beam
      slab(tools, F.f, 38.00, 0, 1.55, 1.45, 1.30, C.plinth, -0.24);
      slab(tools, F.f, 35.10, 12.90, 0.50, 2.20, 0.24, C.stone, -0.18);
      slab(tools, F.f, 38.00, 12.90, 0.50, 2.20, 0.24, C.stone, -0.18);
      slab(tools, F.f, 36.55, 15.20, 2.00, 0.55, 0.26, C.stone, -0.18);
      slab(tools, F.f, 36.55, 14.60, 0.16, 0.16, 0.85, C.walnut, -0.18);
    },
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
