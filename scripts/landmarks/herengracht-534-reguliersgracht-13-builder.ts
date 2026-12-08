import type {BuildingTools} from './cultural-builders';
import {getSink, roofHeightAt, setSink, slab} from './nearbar-kit';
import {type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, mergeGableHalves, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import source from './herengracht-534-reguliersgracht-13-footprints.json';

/**
 * Herengracht 534-538 & Reguliersgracht 1-13 corner ensemble (9 panden, 8 Rijksmonumenten
 * including De Zon & De Maan warehouses RM 4881/4882/4883 anchored at BAG 0363100012178770).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/herengracht-534-reguliersgracht-13-brief.md:
 *  - w01-268 (Reguliersgracht 1-9, s -2.41..22.97):
 *     * #1 (pand 0, s -2.41..0.19): Ponte Arcari white timber corner shopfront & brick upper;
 *     * #5 (pand 4, s 0.19..5.37): 3-bay brown-brick house with sandstone bell gable;
 *     * #5b (pand 5, s 5.37..10.30): brown-brick house with wide tripartite central windows & puntgevel;
 *     * #7 (pand 6, s 10.30..16.68): 3-bay brown-brick house with white doorway surround & deep cornice;
 *     * #9 (pand 7, s 16.68..22.97): 3-bay brown-brick house with grey stone souterrain & white lintels.
 *  - w02-268 (Reguliersgracht 11-13, pand 8, s 0.25..12.86):
 *     * Twin 1685 warehouses De Zon & De Maan with grey stone arched portals, 4 tiers of bold red
 *       loft shutters flanking arched central loading bays, and twin white-capped spout gables.
 *  - w06-344 (Herengracht 536-538, 9.32 m) & w03-252 (Herengracht 534 corner return, 10.09 m).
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
const R3: [number, number] = [10.45, 11.95];

const SASH = (cols = 2): OpenOpts => ({depth: 0.16, edge: 0.08, bar: 0.05, frame: C.frame, cols, bars: [1.05]});
const DOOR = (back: Col = C.walnut): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.15], back});
const SHOP = (cols = 3): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, cols, bars: [2.15]});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };

export function buildHerengracht534Reguliersgracht13(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const dd = dropDoubledWalls(raw0.surfaces, raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.55 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const src: Src = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};

  const fRegNorth: Front = {
    tag: 'w01-268',
    a: [-1.67, 1.34],
    b: [-0.73, 24.04],
    n: norm2(-0.9991, 0.0414),
    ownEdge: true,
    segs: [
      // #1 Ponte Arcari corner (pand 0, s -2.41..0.19)
      {
        s: [-2.41, 0.19],
        bands: [[3.75, C.stone], [99, C.brick]],
        wins: [
          {s: -1.10, w: 1.85, y: [0.65, 3.25], o: SHOP(3)},
          {s: -1.10, w: 1.50, y: [4.50, 6.80], o: SASH(2)},
          {s: -1.10, w: 1.50, y: [7.55, 9.65], o: SASH(2)},
        ],
      },
      // #5 3-bay brown brick with sandstone bell gable (pand 4, s 0.19..5.37)
      {
        s: [0.19, 5.37],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 1.15, w: 0.90, y: RG, o: SASH(2)},
          {s: 2.65, w: 0.95, y: RG, o: SASH(2)},
          {s: 4.35, w: 0.90, y: [1.35, 3.90], o: DOOR(C.dark)},
          ...[1.15, 2.65, 4.35].flatMap(s => [R1, R2].map(y => ({s, w: 0.90, y, o: SASH(2)}))),
          {s: 2.65, w: 0.90, y: [10.45, 11.75], o: SASH(2)},
        ],
      },
      // #5b wide tripartite central windows & pointed gable (pand 5, s 5.37..10.30)
      {
        s: [5.37, 10.30],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 6.25, w: 0.90, y: [1.35, 3.90], o: DOOR(C.dark)},
          {s: 8.35, w: 1.75, y: [1.45, 3.70], o: SASH(3)},
          ...[4.55, 7.65, 10.45].map(y => ({s: 8.05, w: 1.80, y: [y, y + 2.20] as [number, number], o: SASH(3)})),
        ],
      },
      // #7 3-bay brown brick with white doorway surround & deep cornice (pand 6, s 10.30..16.68)
      {
        s: [10.30, 16.68],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 11.45, w: 1.00, y: [1.35, 3.95], o: DOOR(C.dark)},
          {s: 13.45, w: 1.05, y: RG, o: SASH(2)},
          {s: 15.45, w: 1.05, y: RG, o: SASH(2)},
          ...[11.45, 13.45, 15.45].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.00, y, o: SASH(2)}))),
        ],
      },
      // #9 3-bay brown brick with grey stone souterrain & white lintels (pand 7, s 16.68..22.97)
      {
        s: [16.68, 22.97],
        bands: [[1.40, C.plinth], [99, C.brick]],
        wins: [
          {s: 17.85, w: 1.05, y: [1.55, 4.15], o: SASH(2)},
          {s: 19.75, w: 1.05, y: [1.55, 4.15], o: SASH(2)},
          {s: 21.75, w: 1.05, y: [1.55, 4.20], o: DOOR(C.dark)},
          {s: 17.85, w: 1.00, y: [0.20, 1.05], o: SASH(2)},
          {s: 19.75, w: 1.00, y: [0.20, 1.05], o: SASH(2)},
          ...[17.85, 19.75, 21.75].flatMap(s => [R1, R2].map(y => ({s, w: 1.02, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      // #5 sandstone bell gable scrolls
      slab(tools, F.f, 1.35, 12.60, 0.50, 1.45, 0.24, C.stone, -0.16);
      slab(tools, F.f, 4.00, 12.60, 0.50, 1.45, 0.24, C.stone, -0.16);
      slab(tools, F.f, 2.65, 14.05, 1.65, 0.45, 0.24, C.stone, -0.16);
      // #7 white doorway surround, deep white cornice & dormer
      slab(tools, F.f, 11.45, 3.95, 1.40, 0.35, 0.28, C.stone, -0.18);
      longBand(tools, F, 10.30, 16.68, 12.15, 12.90, 0.30, C.stone);
      // #9 grey stone stoop & white crowning cornice
      slab(tools, F.f, 21.75, 0, 1.60, 1.45, 1.30, C.plinth, -0.22);
      longBand(tools, F, 16.68, 22.97, 11.65, 12.40, 0.30, C.stone);
    },
  };

  // De Zon & De Maan twin 1685 warehouses (pand 8, w02-268, s 0.25..12.86)
  const fWarehouses: Front = {
    tag: 'w02-268',
    a: [-0.66, 24.04],
    b: [-0.14, 36.62],
    n: norm2(-0.9991, 0.0413),
    ownEdge: true,
    segs: [
      {
        s: [0.25, 12.86],
        bands: [[0.85, C.plinth], [99, C.brick]],
        wins: [
          // Ground floor portals & flanking windows (#11 De Zon s ~2.6, #13 De Maan s ~9.8)
          {s: 1.00, w: 0.75, y: [1.10, 2.55], o: SASH(2)},
          {s: 2.65, w: 1.55, y: [0.20, 3.15], o: DOOR(C.dark)},
          {s: 4.30, w: 0.75, y: [1.10, 2.55], o: SASH(2)},
          {s: 7.75, w: 0.70, y: [0.40, 2.55], o: DOOR(C.dark)},
          {s: 9.75, w: 1.65, y: [0.20, 3.15], o: DOOR(C.dark)},
          {s: 11.80, w: 0.75, y: [1.10, 2.55], o: SASH(2)},
          // 4 tiers of central loading bays + small flanking openings
          ...[3.85, 6.65, 9.45, 12.25].flatMap(y => [
            {s: 2.65, w: 1.25, y: [y, y + 2.05] as [number, number], o: SASH(2)},
            {s: 9.75, w: 1.25, y: [y, y + 2.05] as [number, number], o: SASH(2)},
            {s: 0.95, w: 0.55, y: [y + 0.55, y + 1.55] as [number, number], o: SASH(1)},
            {s: 4.45, w: 0.55, y: [y + 0.55, y + 1.55] as [number, number], o: SASH(1)},
            {s: 7.75, w: 0.55, y: [y + 0.55, y + 1.55] as [number, number], o: SASH(1)},
            {s: 11.75, w: 0.55, y: [y + 0.55, y + 1.55] as [number, number], o: SASH(1)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      // Bold red arched loft shutters flanking each loading bay on De Zon (2.65) & De Maan (9.75)
      for (const sc of [2.65, 9.75]) {
        slab(tools, F.f, sc, 3.15, 2.15, 0.35, 0.24, C.plinth, -0.02);
        for (const ySh of [3.85, 6.65, 9.45, 12.25]) {
          slab(tools, F.f, sc - 0.98, ySh, 0.44, 2.05, 0.16, C.red, 0.02);
          slab(tools, F.f, sc + 0.98, ySh, 0.44, 2.05, 0.16, C.red, 0.02);
        }
        // White spout-gable cap & hoist beam
        slab(tools, F.f, sc, 15.85, 1.35, 0.45, 0.28, C.stone, -0.02);
        slab(tools, F.f, sc, 15.25, 0.16, 0.16, 0.85, C.walnut, -0.02);
      }
    },
  };

  // Herengracht 534 west corner return (w03-252, s 0..10.09)
  const fHerenWest: Front = {
    tag: 'w03-252',
    a: [1.39, -8.43],
    b: [4.53, 1.16],
    n: norm2(-0.9504, 0.3112),
    ownEdge: true,
    segs: [{
      s: [0, 10.09],
      bands: [[1.35, C.plinth], [99, C.brick]],
      wins: [
        ...[1.6, 4.2, 6.6].map(s => ({s, w: 1.15, y: [1.55, 3.60] as [number, number], o: SASH(2)})),
        {s: 8.65, w: 1.05, y: [1.45, 3.85], o: DOOR(C.dark)},
        ...[2.0, 4.6, 8.2].flatMap(s => [R1, R2].map(y => ({s, w: 1.25, y, o: SASH(2)}))),
      ],
    }],
  };

  // Herengracht 536-538 north canal front (w06-344, s 0..9.32)
  const fHerenNorth: Front = {
    tag: 'w06-344',
    a: [10.34, -11.04],
    b: [1.39, -8.43],
    n: norm2(-0.28, -0.96),
    ownEdge: true,
    segs: [
      // #538 brown brick with white wooden bay (s 0..5.0)
      {
        s: [0, 5.0],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 1.10, w: 1.00, y: RG, o: SASH(2)},
          {s: 2.55, w: 1.05, y: RG, o: SASH(2)},
          {s: 4.10, w: 0.95, y: [1.35, 3.90], o: DOOR(C.dark)},
          ...[1.10, 2.55, 4.10].flatMap(s =>
            [R1, R2, R3].filter(y => !(s === 2.55 && y === R1)).map(y => ({s, w: 0.95, y, o: SASH(2)})),
          ),
        ],
      },
      // #536 dark charcoal brick with console cornice & scrolled dormer (s 5.0..9.32)
      {
        s: [5.0, 9.32],
        bands: [[3.85, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 6.15, w: 1.00, y: [1.35, 3.70], o: DOOR(C.dark)},
          {s: 7.95, w: 1.15, y: [1.35, 3.70], o: SASH(2)},
          ...[6.15, 7.95].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.10, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      // #538 white projecting 1st-floor bay window & cornice
      slab(tools, F.f, 2.55, 4.45, 1.85, 2.65, 0.70, C.stone, -0.10);
      longBand(tools, F, 0, 5.0, 12.40, 13.10, 0.30, C.stone);
      // #536 white console cornice & scrolled dormer
      longBand(tools, F, 5.0, 9.32, 12.10, 12.90, 0.30, C.stone);
      slab(tools, F.f, 7.10, 12.90, 1.85, 1.65, 0.45, C.stone, -0.16);
    },
  };

  // #1 Ponte Arcari north front (w05-358, s 0..9.61)
  const fReg1North: Front = {
    tag: 'w05-358',
    a: [7.94, 1.07],
    b: [-1.67, 1.34],
    n: norm2(-0.0281, -0.9996),
    ownEdge: true,
    segs: [
      {
        s: [0, 6.2],
        bands: [[1.15, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 1.6, w: 1.05, y: [1.35, 3.95], o: DOOR(C.dark)},
          {s: 4.1, w: 1.10, y: [1.35, 3.95], o: SASH(2)},
          ...[1.6, 4.1].flatMap(s => [R1, R2].map(y => ({s, w: 1.05, y, o: SASH(2)}))),
        ],
      },
      {
        s: [6.2, 9.61],
        bands: [[3.85, C.stone], [99, C.brick]],
        wins: [
          {s: 7.9, w: 2.30, y: [0.55, 3.25], o: SHOP(4)},
          {s: 7.2, w: 0.90, y: R1, o: SASH(2)},
          {s: 8.6, w: 0.90, y: R1, o: SASH(2)},
          {s: 7.2, w: 0.90, y: R2, o: SASH(2)},
          {s: 8.6, w: 0.90, y: R2, o: SASH(2)},
        ],
      },
    ],
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.len < 2.2 || w.yt - w.yb < 3.0 ||
    [0.5, 1.2].some(d => roofHeightAt(src.surfaces as never, w.cx + w.n[0] * d, w.cz + w.n[1] * d) !== null);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: R1, pitch: 2.8, w: 1.05, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.8, w: 1.00, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  const sink0 = getSink();
  setSink(0.35, true);
  try {
    buildHandBlock(b, {
      src: src as never,
      fronts: [fRegNorth, fWarehouses, fHerenWest, fHerenNorth, fReg1North],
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
