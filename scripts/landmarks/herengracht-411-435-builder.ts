import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, mergeGableHalves, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import source from './herengracht-411-435-footprints.json';

/**
 * Herengracht 411-435 / Leidsegracht-Zuid block (4 contiguous monuments anchored at
 * Rijksmonument 518489 / BAG 0363100012171743).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of scripts/landmarks/herengracht-411-435-brief.md:
 *  - Main SW Herengracht quay w01-223 (22.4 m):
 *     * Left low brick gable (s 0..3.18): charcoal-brown brick;
 *     * Johannes. canal house (s 3.18..9.66): brown brick, forest-green projecting cafe canopy awning, tall cream sashes;
 *     * Center 1898 Dutch-Renaissance house (s 9.66..16.14): sculpted sandstone basement arches, red-brown brick with
 *       sandstone horizontal relief bands and tall 3-bay mullioned lancet transoms under stepped gable;
 *     * Right brown canal house (s 16.14..22.43): smooth pale stone souterrain base beneath warm brick & white sashes.
 *  - NW side streets w05-306, w02-322, w06-322: dark charcoal brick over white classical pilaster door surrounds (#17A, #19).
 */
const C = {
  brick: 'brick',
  red: 'red',
  charcoal: 'greyBrick',
  stone: 'stone',
  plinth: 'concrete',
  frame: 'frame',
  dark: 'dark',
  awning: 'bronze',
  tile: 'ochre',
  flatRoof: 'slate',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const R1: [number, number] = [3.65, 6.60];
const R2: [number, number] = [7.35, 9.95];
const R3: [number, number] = [10.65, 12.60];
const RG: [number, number] = [0.65, 2.95];
const DG: [number, number] = [0.10, 2.85];

const SASH = (cols = 2): OpenOpts => ({depth: 0.16, edge: 0.08, bar: 0.05, frame: C.frame, cols, bars: [0.95]});
const DOOR = (back: Col = C.dark, h = 2.75): OpenOpts => ({depth: 0.22, edge: 0.08, bar: 0.06, frame: C.frame, bars: [Math.min(2.15, h * 0.72)], back});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };

export function buildHerengracht411435(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const dd = dropDoubledWalls(raw0.surfaces, raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const src: Src = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};

  const fW01: Front = {
    tag: 'w01-223',
    a: [-16.33, 5.29],
    b: [0.10, 20.56],
    n: norm2(-0.6805, 0.7327),
    ownEdge: true,
    segs: [
      {
        s: [0, 3.18],
        bands: [[99, C.charcoal]],
        wins: [
          {s: 1.55, w: 1.25, y: RG, o: SASH(2)},
          ...[1.55].flatMap(s => [R1, R2].map(y => ({s, w: 1.15, y, o: SASH(2)}))),
        ],
      },
      {
        s: [3.18, 9.66],
        bands: [[3.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 4.9, w: 1.25, y: DG, o: DOOR(C.awning)},
          {s: 7.4, w: 2.10, y: RG, o: SASH(2)},
          ...[4.4, 6.4, 8.4].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.18, y, o: SASH(2)}))),
        ],
      },
      {
        s: [9.66, 16.14],
        bands: [[3.35, C.plinth], [99, C.red]],
        wins: [
          {s: 11.0, w: 1.25, y: RG, o: {depth: 0.20, edge: 0.08, frame: C.dark, cols: 2}},
          {s: 12.9, w: 1.45, y: RG, o: {depth: 0.20, edge: 0.08, frame: C.dark, cols: 2}},
          {s: 14.8, w: 1.15, y: DG, o: DOOR(C.dark)},
          ...[11.0, 12.9, 14.8].flatMap(s => [R1, R2].map(y => ({s, w: 1.28, y, o: SASH(2)}))),
        ],
      },
      {
        s: [16.14, 22.43],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 17.6, w: 1.35, y: RG, o: SASH(2)},
          {s: 19.6, w: 1.35, y: RG, o: SASH(2)},
          {s: 21.4, w: 1.10, y: DG, o: DOOR(C.dark)},
          ...[17.5, 19.5, 21.3].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.18, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      // Green restaurant awning on #415 (s 3.4..9.4, flush to wall back)
      slab(tools, F.f, 6.4, 3.38, 5.95, 0.72, 1.05, C.awning, 0);
      // Sandstone stringcourses across 1898 Dutch Renaissance front
      for (const y of [3.32, 6.85, 10.25]) longBand(tools, F, 9.66, 16.14, y, y + 0.18, 0.08, C.stone);
      // Sandstone souterrain cap on #419-421
      longBand(tools, F, 16.14, 22.43, 3.25, 3.48, 0.10, C.stone);
    },
  };

  // NW side elevation w02-322 / w06-322 (charcoal brick over white door surrounds)
  const fSide: Front = {
    tag: 'w05-306',
    a: [-10.42, -2.89],
    b: [-16.30, 5.26],
    n: norm2(-0.811, -0.585),
    ownEdge: true,
    segs: [{
      s: [0, 10.05],
      bands: [[3.35, C.stone], [99, C.charcoal]],
      wins: [
        {s: 2.2, w: 1.25, y: DG, o: DOOR(C.awning)},
        {s: 5.0, w: 2.15, y: RG, o: SASH(2)},
        {s: 8.2, w: 1.25, y: DG, o: DOOR(C.dark)},
        ...[2.1, 4.9, 7.9].map(s => ({s, w: 1.15, y: R1, o: SASH(2)})),
      ],
    }],
    extra: (tools, F) => longBand(tools, F, 0, 10.05, 3.25, 3.48, 0.12, C.stone),
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.len < 3.6 || w.yt - w.yb < 3.4 || (w.cx > -4 && w.cx < 16 && w.cz > -6 && w.cz < 10);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows = [R1, ...(w.yt > 10.2 ? [R2] : []), ...(w.yt > 13.0 ? [R3] : [])];
    return {
      bands: w.yt > 10.5 ? [[3.2, C.stone], [99, C.charcoal]] : [[99, C.brick]],
      rows: rows.map(y => ({y, pitch: 2.7, w: 1.08, o: {...SASH(2), depth: 0.10}})),
    };
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fW01, fSide],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    roofFor: s => {
      const mY = Math.max(...s.rings[0].map(p => p[1]));
      return roofSlope(s) > 12 ? (mY < 16.5 ? C.tile : C.flatRoof) : C.flatRoof;
    },
    zoned: zoneForWall,
    plain: isPlain,
  });
}
