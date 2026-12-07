import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, mergeGableHalves, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import source from './nieuwe-herengracht-93-143-footprints.json';

/**
 * Nieuwe Herengracht 93-143 canal palace row (Valkenburg; 7 contiguous panden anchored at
 * Rijksmonument 1935/1936 / BAG 0363100012170554).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of scripts/landmarks/nieuwe-herengracht-93-143-brief.md:
 *  - Main SE Nieuwe Herengracht quay (w05-133 + w01-133, 67.9 m straight line):
 *     * Charcoal townhouse (s 0..8.1): black painted brick over smooth grey stone souterrain, heavy white cornice;
 *     * Twin brown brick cornice houses (s 8.1..23.1): warm brown brick over ashlar plinth + console cornice;
 *     * Beaux-Arts grey ashlar mansion (s 28.4..38.5): sculpted sandstone portal + double walnut doors over raised
 *       stoep staircase + dark bracket lanterns + tall sashes + deep console cornice;
 *     * Red brick Speklagen narrow house (s 38.5..46.0): red brick banded with crisp sandstone courses;
 *     * Brown brick trio with projecting white timber box erker (s 46.0..67.9).
 *  - SW Jonas Daniël Meijerplein side w03-224: white ground storefront under brown brick + first-floor balcony.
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

const R1: [number, number] = [3.75, 7.15];
const R2: [number, number] = [7.85, 10.45];
const R3: [number, number] = [11.15, 13.05];
const RG: [number, number] = [0.70, 2.95];
const DG: [number, number] = [0.15, 3.10];

const SASH = (cols = 2): OpenOpts => ({depth: 0.16, edge: 0.08, bar: 0.05, frame: C.frame, cols, bars: [1.05]});
const DOOR = (back: Col = C.walnut, h = 2.95): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [Math.min(2.2, h * 0.72)], back});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };

export function buildNieuweHerengracht93143(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const dd = dropDoubledWalls(raw0.surfaces, raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const src: Src = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};

  const fCanal: Front = {
    tag: 'w01-133',
    a: [-17.83, 38.24],
    b: [28.60, -11.26],
    n: norm2(0.729, 0.685),
    ownEdge: true,
    segs: [
      {
        s: [0, 8.11],
        bands: [[3.25, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 2.0, w: 1.25, y: RG, o: SASH(2)},
          {s: 4.1, w: 1.25, y: RG, o: SASH(2)},
          {s: 6.4, w: 1.35, y: DG, o: DOOR(C.dark)},
          ...[2.0, 4.2, 6.4].flatMap(s => [R1, R2].map(y => ({s, w: 1.22, y, o: SASH(2)}))),
        ],
      },
      {
        s: [8.11, 23.08],
        bands: [[3.35, C.plinth], [99, C.brick]],
        wins: [
          ...[10.0, 12.6, 17.5, 20.6].map(s => ({s, w: 1.35, y: RG, o: SASH(2)})),
          {s: 15.2, w: 1.50, y: DG, o: DOOR(C.dark)},
          ...[10.0, 12.6, 15.2, 17.8, 20.6].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.28, y, o: SASH(2)}))),
        ],
      },
      {
        s: [23.08, 28.44],
        bands: [[99, C.brick]],
        wins: [25.7].flatMap(s => [RG, R1, R2].map(y => ({s, w: 1.35, y, o: SASH(2)}))),
      },
      {
        s: [28.44, 38.53],
        bands: [[99, C.plinth]],
        wins: [
          {s: 30.6, w: 1.55, y: RG, o: SASH(2)},
          {s: 33.48, w: 1.85, y: DG, o: DOOR(C.walnut)},
          {s: 36.4, w: 1.55, y: RG, o: SASH(2)},
          ...[30.6, 33.48, 36.4].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.48, y, o: SASH(2)}))),
        ],
      },
      {
        s: [38.53, 45.99],
        bands: [[3.25, C.plinth], [99, C.red]],
        wins: [
          {s: 40.3, w: 1.15, y: DG, o: DOOR(C.dark)},
          {s: 42.3, w: 1.25, y: RG, o: SASH(2)},
          {s: 44.3, w: 1.25, y: RG, o: SASH(2)},
          ...[40.3, 42.3, 44.3].flatMap(s => [R1, R2].map(y => ({s, w: 1.08, y, o: SASH(2)}))),
        ],
      },
      {
        s: [45.99, 67.87],
        bands: [[3.25, C.plinth], [99, C.brick]],
        wins: [
          ...[48.2, 51.0, 56.2, 62.0].map(s => ({s, w: 1.35, y: RG, o: SASH(2)})),
          {s: 53.6, w: 1.45, y: DG, o: DOOR(C.walnut)},
          {s: 59.0, w: 1.45, y: DG, o: DOOR(C.dark)},
          ...[48.2, 51.0, 53.6, 56.2, 59.0, 62.2, 65.5].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.22, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      longBand(tools, F, 8.11, 23.08, 14.30, 14.95, 0.28, C.stone);
      longBand(tools, F, 28.44, 38.53, 17.50, 18.55, 0.35, C.stone);
      // Speklagen sandstone courses on #103-105
      for (const y of [4.8, 7.6, 10.3]) longBand(tools, F, 38.53, 45.99, y, y + 0.16, 0.06, C.stone);
      // Beaux-Arts portal entablature & raised front landing
      slab(tools, F.f, 33.48, 3.65, 2.70, 0.55, 0.35, C.stone, 0);
      slab(tools, F.f, 33.48, 0.55, 3.60, 1.10, 0.90, C.plinth, 0);
      // White box bay (erker) on northern brick house
      slab(tools, F.f, 59.0, 5.20, 4.40, 2.65, 0.90, C.stone, 0);
    },
  };

  // SW Waterlooplein / Meijerplein wing w03-224
  const fSW: Front = {
    tag: 'w03-224',
    a: [-38.24, 18.86],
    b: [-32.20, 24.59],
    n: norm2(-0.689, 0.725),
    ownEdge: true,
    segs: [{
      s: [0, 8.32],
      bands: [[3.45, C.stone], [99, C.brick]],
      wins: [
        {s: 2.8, w: 2.60, y: RG, o: {depth: 0.22, edge: 0.08, frame: C.dark, cols: 3}},
        {s: 6.2, w: 1.95, y: RG, o: {depth: 0.20, edge: 0.08, frame: C.frame, cols: 2}},
        ...[2.4, 5.8].flatMap(s => [R1, R2].map(y => ({s, w: 1.55, y, o: SASH(2)}))),
      ],
    }],
    extra: (tools, F) => longBand(tools, F, 0, 8.32, 3.35, 3.65, 0.35, C.stone),
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.len < 3.6 || w.yt - w.yb < 3.4 || (w.cx > -18 && w.cx < 14 && w.cz > -16 && w.cz < 20) || (w.cx > 8 && w.cz > -22 && w.cz < -3);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows = [R1, ...(w.yt > 10.8 ? [R2] : []), ...(w.yt > 13.4 ? [R3] : [])];
    return {
      bands: [[99, C.brick]],
      rows: rows.map(y => ({y, pitch: 2.8, w: 1.12, o: {...SASH(2), depth: 0.16}})),
    };
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fCanal, fSW],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    roofFor: s => {
      const mY = Math.max(...s.rings[0].map(p => p[1]));
      return roofSlope(s) > 12 ? (mY < 18.0 ? C.tile : C.flatRoof) : C.flatRoof;
    },
    zoned: zoneForWall,
    plain: isPlain,
  });
}
