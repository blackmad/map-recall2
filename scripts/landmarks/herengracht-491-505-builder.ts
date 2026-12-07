import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, mergeGableHalves, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import source from './herengracht-491-505-footprints.json';

/**
 * Herengracht 491-505 Golden Bend quartet (4 monumental canal mansions anchored at
 * Rijksmonument 1663 / BAG 0363100012168481).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of scripts/landmarks/herengracht-491-505-brief.md:
 *  - South Herengracht quay w01-193 (37.1 m along straight S 193° line):
 *     * #491 (s 0..14.70): monumental 5-bay dark-brown brick facade over smooth grey stone basement, sculpted central
 *       sandstone portal above wide stair steps, and bracketed projecting white balustrade cornice;
 *     * #495-497 (s 14.70..22.79): crisp white neoclassical 3-bay townhouse behind sandstone forecourt dwarf wall,
 *       dark stone ground cladding under huge tall 16-pane white sashes;
 *     * #499 (s 22.79..29.52): sculpted Louis-XV pale grey sandstone ashlar facade;
 *     * #501-505 (s 29.52..36.94): dark charcoal-brown brick mansion with heavy white entablature cornice.
 *  - West side alley w03-283 (12.55 m): warm brown brick above rusticated grey sandstone base.
 */
const C = {
  brick: 'brick',
  red: 'red',
  charcoal: 'greyBrick',
  stone: 'stone',
  plinth: 'concrete',
  frame: 'frame',
  dark: 'dark',
  bronze: 'bronze',
  tile: 'ochre',
  flatRoof: 'slate',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const R1: [number, number] = [3.95, 7.80];
const R2: [number, number] = [8.55, 11.45];
const R3: [number, number] = [12.15, 14.40];
const R4: [number, number] = [15.05, 17.05];
const RG: [number, number] = [0.75, 3.05];
const DG: [number, number] = [0.15, 3.15];

const SASH = (cols = 2): OpenOpts => ({depth: 0.16, edge: 0.08, bar: 0.05, frame: C.frame, cols, bars: [1.1]});
const DOOR = (back: Col = C.bronze, h = 3.00): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [Math.min(2.2, h * 0.72)], back});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };

export function buildHerengracht491505(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const dd = dropDoubledWalls(raw0.surfaces, raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const src: Src = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};

  const fW01: Front = {
    tag: 'w01-193',
    a: [-25.26, 11.10],
    b: [10.75, 19.33],
    n: norm2(-0.2229, 0.9748),
    ownEdge: true,
    segs: [
      {
        s: [0, 14.70],
        bands: [[3.45, C.plinth], [99, C.brick]],
        wins: [
          {s: 2.0, w: 1.40, y: RG, o: SASH(2)},
          {s: 4.5, w: 1.40, y: RG, o: SASH(2)},
          {s: 7.35, w: 1.75, y: DG, o: DOOR(C.bronze)},
          {s: 10.2, w: 1.40, y: RG, o: SASH(2)},
          {s: 12.7, w: 1.40, y: RG, o: SASH(2)},
          ...[2.0, 4.5, 7.35, 10.2, 12.7].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.35, y, o: SASH(2)}))),
        ],
      },
      {
        s: [14.70, 22.79],
        bands: [[3.45, C.plinth], [99, C.stone]],
        wins: [
          {s: 16.5, w: 1.35, y: DG, o: DOOR(C.dark)},
          {s: 18.8, w: 1.55, y: RG, o: SASH(3)},
          {s: 21.1, w: 1.55, y: RG, o: SASH(3)},
          ...[16.4, 18.8, 21.1].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.48, y, o: SASH(3)}))),
        ],
      },
      {
        s: [22.79, 29.52],
        bands: [[99, C.plinth]],
        wins: [
          {s: 24.4, w: 1.30, y: DG, o: DOOR(C.dark)},
          {s: 27.6, w: 1.45, y: RG, o: SASH(2)},
          ...[24.6, 27.6].flatMap(s => [R1, R2, R3, R4].map(y => ({s, w: 1.35, y, o: SASH(2)}))),
        ],
      },
      {
        s: [29.52, 36.94],
        bands: [[3.35, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 31.3, w: 1.25, y: DG, o: DOOR(C.dark)},
          {s: 33.8, w: 1.40, y: RG, o: SASH(2)},
          ...[31.3, 33.8].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.25, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      // Heavy white Baroque bracketed cornice across #491 and #495-497
      longBand(tools, F, 0, 14.70, 15.65, 16.55, 0.36, C.stone);
      longBand(tools, F, 14.70, 22.79, 17.50, 18.30, 0.30, C.stone);
      longBand(tools, F, 22.79, 36.94, 15.80, 16.25, 0.20, C.stone);
      // Forecourt dwarf wall & sculpted entry surround on #495-497 and #491
      slab(tools, F.f, 18.75, 0.65, 7.6, 1.30, 0.90, C.stone, 0);
      slab(tools, F.f, 7.35, 3.60, 2.35, 0.45, 0.25, C.stone, 0);
    },
  };

  // West wing w03-283 (12.55 m): brown brick over ashlar stone base
  const fW03: Front = {
    tag: 'w03-283',
    a: [-21.58, -5.57],
    b: [-24.41, 6.65],
    n: norm2(-0.9742, -0.2257),
    ownEdge: true,
    segs: [{
      s: [0, 12.55],
      bands: [[3.45, C.plinth], [99, C.brick]],
      wins: [
        ...[2.2, 5.4, 8.6, 11.0].map(s => ({s, w: 1.30, y: RG, o: {depth: 0.16, edge: 0.06, frame: C.dark, cols: 2}})),
        ...[2.2, 5.4, 8.6, 11.0].flatMap(s => [R1, R2].map(y => ({s, w: 1.25, y, o: SASH(2)}))),
      ],
    }],
    extra: (tools, F) => longBand(tools, F, 0, 12.55, 3.35, 3.58, 0.10, C.stone),
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.len < 3.6 || w.yt - w.yb < 3.4 || (w.cx > -12 && w.cx < 8 && w.cz > -6 && w.cz < 12);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows = [R1, ...(w.yt > 11.8 ? [R2] : []), ...(w.yt > 14.8 ? [R3] : [])];
    return {
      bands: [[99, C.brick]],
      rows: rows.map(y => ({y, pitch: 2.8, w: 1.15, o: {...SASH(2), depth: 0.10}})),
    };
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fW01, fW03],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.flatRoof : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
