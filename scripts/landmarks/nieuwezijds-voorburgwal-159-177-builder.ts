import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, mergeGableHalves, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import source from './nieuwezijds-voorburgwal-159-177-footprints.json';

/**
 * Nieuwezijds Voorburgwal 159-177 monument row behind the Royal Palace (5 contiguous panden, all 5
 * Rijksmonumenten anchored at BAG 0363100012167521).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/nieuwezijds-voorburgwal-159-177-brief.md:
 *  - Main W Nieuwezijds Voorburgwal front (w01-267 + w04-267, 40 m):
 *     * North neck gable house (#159) with white Tabak stucco shopfront & loft X-shutters;
 *     * MIU dark charcoal granite shop plinth supporting three warm brown brick townhouses
 *       with white gable plaque, oval-medallion frieze cornice and deep console cornice;
 *     * South charcoal brick townhouse with curved dark entry canopy and souterrain.
 *  - North lane shops w03-342 (Mama Ducks + China Massage), East Spuistraat sandstone portal w02-72,
 *    South lane canted timber erker wing w07-163.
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

const R1: [number, number] = [4.05, 6.75];
const R2: [number, number] = [7.45, 9.75];
const R3: [number, number] = [10.45, 12.25];
const RG: [number, number] = [0.75, 3.15];
const DG: [number, number] = [0.35, 3.25];

const SASH = (cols = 2): OpenOpts => ({depth: 0.16, edge: 0.08, bar: 0.05, frame: C.frame, cols, bars: [1.05]});
const DOOR = (back: Col = C.walnut): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.15], back});
const SHOP = (cols = 3): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, cols, bars: [2.15]});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };

export function buildNieuwezijdsVoorburgwal159177(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const dd = dropDoubledWalls(raw0.surfaces, raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const src: Src = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};

  // Split Nieuwezijds Voorburgwal into 3 coplanar steps (f=11.2 / f=9.8 / f=8.7) so slabs never hover
  const fNZV_N: Front = {
    tag: 'w01-267',
    a: [-10.14, -20.50],
    b: [-10.97, -3.90],
    n: norm2(-1.00, -0.05),
    ownEdge: true,
    segs: [
      {
        s: [0, 10.2],
        bands: [[3.55, C.stone], [99, C.brick]],
        wins: [
          {s: 2.3, w: 2.10, y: [0.40, 3.15], o: SHOP(3)},
          {s: 4.1, w: 1.05, y: DG, o: DOOR(C.dark)},
          {s: 7.4, w: 2.10, y: DG, o: SHOP(3)},
          ...[1.3, 2.7, 4.1, 6.7, 8.9].flatMap(s => [R1, R2].map(y => ({s, w: 0.95, y, o: SASH(2)}))),
          ...[6.7, 8.9].map(s => ({s, w: 0.95, y: R3, o: SASH(2)})),
        ],
      },
      {
        s: [10.86, 16.52],
        bands: [[3.55, C.charcoal], [99, C.brick]],
        wins: [
          ...[11.8, 13.6, 15.4].map(s => ({s, w: 1.15, y: DG, o: DOOR(C.dark)})),
          ...[11.8, 13.6, 15.4].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.15, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      slab(tools, F.f, 2.50, 10.60, 2.90, 2.85, 0.45, C.stone, -0.25);
      slab(tools, F.f, 2.50, 10.90, 1.15, 1.55, 0.12, C.charcoal, 0.19);
      slab(tools, F.f, 1.65, 10.90, 0.55, 1.55, 0.14, C.red, 0.19);
      slab(tools, F.f, 3.35, 10.90, 0.55, 1.55, 0.14, C.red, 0.19);
      slab(tools, F.f, 2.50, 13.45, 0.16, 0.16, 1.05, C.walnut, -0.20);
      slab(tools, F.f, 13.60, 6.95, 2.15, 0.72, 0.40, C.stone, -0.25);
      slab(tools, F.f, 13.70, 12.60, 5.60, 1.30, 0.52, C.stone, -0.25);
    },
  };

  const fNZV_M: Front = {
    tag: 'w01-267',
    a: [-9.55, -3.70],
    b: [-10.18, 8.85],
    n: norm2(-1.00, -0.05),
    ownEdge: true,
    segs: [
      {
        s: [0, 6.03],
        bands: [[3.55, C.charcoal], [99, C.brick]],
        wins: [
          ...[1.2, 3.8].map(s => ({s, w: 1.40, y: DG, o: DOOR(C.dark)})),
          ...[1.2, 3.8].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.30, y, o: SASH(2)}))),
        ],
      },
      {
        s: [6.25, 12.05],
        bands: [[3.55, C.charcoal], [99, C.brick]],
        wins: [
          {s: 7.6, w: 1.35, y: DG, o: DOOR(C.dark)},
          ...[9.3, 10.9].map(s => ({s, w: 1.15, y: RG, o: SASH(2)})),
          ...[7.6, 9.3, 10.9].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.15, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      slab(tools, F.f, 3.00, 15.65, 6.00, 1.25, 0.52, C.stone, -0.25);
      slab(tools, F.f, 9.15, 14.70, 5.75, 1.10, 0.50, C.stone, -0.25);
    },
  };

  const fNZV_S: Front = {
    tag: 'w04-267',
    a: [-9.15, 9.25],
    b: [-9.70, 20.00],
    n: norm2(-1.00, -0.05),
    ownEdge: true,
    segs: [{
      s: [0, 10.75],
      bands: [[1.10, C.stone], [99, C.charcoal]],
      wins: [
        {s: 1.4, w: 1.45, y: [1.10, 3.45], o: DOOR(C.dark)},
        {s: 3.8, w: 1.25, y: [1.10, 3.45], o: SASH(2)},
        {s: 8.2, w: 1.45, y: [1.10, 3.45], o: SASH(2)},
        ...[1.4, 3.8, 8.2].flatMap(s => [R1, R2].map(y => ({s, w: 1.25, y, o: SASH(2)}))),
      ],
    }],
    extra: (tools, F) => {
      slab(tools, F.f, 1.4, 3.25, 2.35, 0.65, 1.05, C.charcoal, -0.25);
      slab(tools, F.f, 1.4, 0, 2.30, 0.95, 1.25, C.plinth, -0.25);
    },
  };

  // North cross-lane shops w03-342 (Mama Ducks brown fascia + China Massage cream stone)
  const fNorth: Front = {
    tag: 'w03-342',
    a: [20.80, -35.70],
    b: [8.10, -31.70],
    n: norm2(-0.31, -0.95),
    ownEdge: true,
    segs: [
      {
        s: [0, 7.6],
        bands: [[3.55, C.brick], [99, C.charcoal]],
        wins: [
          {s: 3.5, w: 3.20, y: [0.35, 2.75], o: SHOP(3)},
          ...[2.0, 4.1, 6.1].flatMap(s => [R1, R2].map(y => ({s, w: 1.05, y, o: SASH(2)}))),
        ],
      },
      {
        s: [7.6, 13.3],
        bands: [[3.35, C.stone], [99, C.charcoal]],
        wins: [
          {s: 10.4, w: 3.10, y: [0.35, 2.85], o: SHOP(3)},
          ...[9.1, 11.7].flatMap(s => [R1, R2].map(y => ({s, w: 1.10, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => longBand(tools, F, 0.3, 7.3, 2.85, 3.55, 0.26, C.brick),
  };

  // South lane wing with timber erker bay w07-163
  const fSouth: Front = {
    tag: 'w07-163',
    a: [-9.00, 19.60],
    b: [-0.80, 17.10],
    n: norm2(0.29, 0.96),
    ownEdge: true,
    segs: [{
      s: [0, 8.60],
      bands: [[3.40, C.stone], [99, C.red]],
      wins: [
        {s: 2.3, w: 1.65, y: DG, o: DOOR(C.walnut)},
        {s: 5.5, w: 2.40, y: [0.40, 3.05], o: SHOP(3)},
        ...[2.0, 4.3].map(s => ({s, w: 1.15, y: R1, o: SASH(2)})),
        ...[2.0, 4.3, 6.6].map(s => ({s, w: 1.15, y: R2, o: SASH(2)})),
      ],
    }],
    extra: (tools, F) => {
      // Projecting walnut-timber box erker + dark balcony railing at s=6.1
      slab(tools, F.f, 6.1, 3.70, 2.55, 3.05, 0.72, C.walnut, 0);
      slab(tools, F.f, 6.1, 4.10, 1.95, 2.25, 0.12, C.charcoal, 0.71);
      slab(tools, F.f, 6.1, 6.75, 2.65, 0.80, 0.76, C.charcoal, 0);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.len < 3.4 || w.yt - w.yb < 3.4 || (Math.abs(w.cx) < 12 && Math.abs(w.cz) < 12);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    // East Spuistraat sandstone facade w02-72
    const isEastSand = w.n[0] > 0.7;
    const rows: Zone['rows'] = [{y: R1, pitch: 2.8, w: 1.25, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.8, w: 1.15, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, isEastSand ? C.stone : C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fNZV_N, fNZV_M, fNZV_S, fNorth, fSouth],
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
