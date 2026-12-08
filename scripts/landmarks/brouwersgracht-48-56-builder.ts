import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, mergeGableHalves, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import source from './brouwersgracht-48-56-footprints.json';

/**
 * Brouwersgracht 46-56 & Binnen Vissersstraat / Binnen Wieringerstraat ensemble (8 contiguous
 * panden, 6 Rijksmonumenten anchored at RM 759 / BAG 0363100012175131).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/brouwersgracht-48-56-brief.md:
 *  - Brouwersgracht S canal front (w05-201 + w01-201, 30.6 m):
 *     * #56 (w05-201, s 0..6.9): tall 4-storey dark brown brick corner house with continuous white
 *       timber pui, 3-bay sashes and sculpted neck gable;
 *     * #54 (w01-201, s 0..5.4): 3-bay warm brown brick house with white timber shopfront & halsgevel;
 *     * #52 & #50 (s 5.4..13.8): twin 2-bay brick halsgevels with white shopfronts and hoist beams;
 *     * #48 (s 13.8..18.7): red-brown brick house with souterrain, raised doorway & carved sandstone
 *       dolphin halsgevel (RM 759);
 *     * #46 (s 18.7..23.6): charcoal-brick 3-storey corner house with white shopfront, tripartite
 *       attic window frieze and scrolled sandstone klokgevel (RM 758).
 *  - Side streets: Binnen Wieringerstraat w04-300 (white rusticated plinth) & w06-301 (#25 grey
 *    rusticated ashlar under pale plaster upper); Binnen Vissersstraat w03-119 (mezzanine pui) & w02-35.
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

const R1: [number, number] = [3.85, 6.15];
const R2: [number, number] = [6.75, 8.75];
const R3: [number, number] = [9.35, 10.95];
const RG: [number, number] = [0.65, 3.05];
const DG: [number, number] = [0.25, 3.10];

const SASH = (cols = 2): OpenOpts => ({depth: 0.16, edge: 0.08, bar: 0.05, frame: C.frame, cols, bars: [1.05]});
const DOOR = (back: Col = C.walnut): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.15], back});
const SHOP = (cols = 3): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, cols, bars: [2.15]});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };

/** Drop tiny < 6 cm collinear vertical bumps on 3DBAG gable halves so mergeGableHalves joins them. */
function cleanTinyWallSteps(surfaces: Surface[]): Surface[] {
  return surfaces.map(s => {
    if (s.type !== 'WallSurface' || s.rings.length !== 1 || s.rings[0].length !== 5) return s;
    const r = s.rings[0];
    const kept = r.filter((p, i) => {
      const prev = r[(i + r.length - 1) % r.length];
      return Math.hypot(p[0] - prev[0], p[2] - prev[2]) > 0.05 || Math.abs(p[1] - prev[1]) > 0.08;
    });
    return kept.length === 4 ? {...s, rings: [kept]} : s;
  });
}

export function buildBrouwersgracht4856(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const dd = dropDoubledWalls(raw0.surfaces, raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.55 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(cleanTinyWallSteps(feet) as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const src: Src = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};

  // Brouwersgracht #54-46 (w01-201, s 0..23.73)
  const fCanalMain: Front = {
    tag: 'w01-201',
    a: [-16.84, -1.18],
    b: [5.36, 7.21],
    n: norm2(-0.3535, 0.9354),
    ownEdge: true,
    segs: [
      // #54 (pand 7, s -0.07..5.39; splits at 1.21 and 4.19)
      {
        s: [-0.2, 5.39],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 0.60, w: 0.95, y: DG, o: SHOP(2)},
          {s: 2.69, w: 1.05, y: DG, o: DOOR(C.dark)},
          {s: 4.78, w: 0.95, y: DG, o: SHOP(2)},
          ...[0.60, 2.69, 4.78].flatMap(s =>
            [[3.90, 6.20], [6.75, 8.75], [9.35, 10.90]].map(y => ({s, w: 0.95, y: y as [number, number], o: SASH(2)})),
          ),
        ],
      },
      // #52 (pand 5, s 5.39..9.68)
      {
        s: [5.39, 9.68],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 6.55, w: 1.45, y: DG, o: SHOP(3)},
          {s: 8.55, w: 1.15, y: DG, o: DOOR(C.dark)},
          ...[6.55, 8.55].flatMap(s =>
            [[3.85, 5.95], [6.65, 8.45]].map(y => ({s, w: 1.10, y: y as [number, number], o: SASH(2)})),
          ),
          {s: 7.55, w: 1.90, y: [8.95, 10.15], o: SASH(2)},
        ],
      },
      // #50 (pand 3, s 9.68..13.79)
      {
        s: [9.68, 13.79],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 10.75, w: 1.35, y: DG, o: SHOP(2)},
          {s: 12.75, w: 1.35, y: DG, o: SHOP(2)},
          ...[10.75, 12.75].flatMap(s =>
            [[3.75, 6.05], [6.60, 8.65], [9.15, 10.45]].map(y => ({s, w: 1.05, y: y as [number, number], o: SASH(2)})),
          ),
        ],
      },
      // #48 (pand 0, s 13.79..18.70)
      {
        s: [13.79, 18.70],
        bands: [[1.15, C.plinth], [99, C.red]],
        wins: [
          {s: 15.05, w: 1.25, y: [1.05, 3.85], o: DOOR(C.dark)},
          {s: 17.45, w: 1.35, y: [1.30, 3.85], o: SASH(2)},
          {s: 17.45, w: 1.20, y: [0.20, 0.95], o: SASH(2)},
          ...[15.05, 17.45].flatMap(s =>
            [[4.55, 6.75], [7.35, 9.25]].map(y => ({s, w: 1.20, y: y as [number, number], o: SASH(2)})),
          ),
        ],
      },
      // #46 corner (pand 1, s 18.70..23.60; splits at 19.12 and 21.66)
      {
        s: [18.70, 23.70],
        bands: [[3.15, C.stone], [99, C.charcoal]],
        wins: [
          {s: 20.35, w: 1.45, y: DG, o: SHOP(2)},
          {s: 22.65, w: 1.15, y: DG, o: DOOR(C.dark)},
          {s: 20.35, w: 1.25, y: [3.65, 5.75], o: SASH(2)},
          {s: 22.65, w: 1.25, y: [3.65, 5.75], o: SASH(2)},
          {s: 20.00, w: 1.00, y: [6.35, 7.65], o: SASH(1)},
          {s: 21.05, w: 0.70, y: [6.35, 7.65], o: SASH(1)},
          {s: 22.65, w: 1.10, y: [6.35, 7.65], o: SASH(1)},
        ],
      },
    ],
    extra: (tools, F) => {
      // White shopfront lintels across #54, #52, #50, #46
      longBand(tools, F, 0.0, 13.79, 3.05, 3.40, 0.16, C.stone);
      longBand(tools, F, 18.70, 23.60, 2.95, 3.25, 0.16, C.stone);
      // #48 raised stone stoop + carved sandstone gable scrolls & pediment
      slab(tools, F.f, 15.05, 0, 1.80, 0.95, 1.05, C.plinth, -0.22);
      // Halsgevel white sandstone volute scrolls & arched pediments on #54, #52, #50, #48, #46
      const gables: [number, number, number, number][] = [
        [2.69, 12.15, 2.85, 14.85], // #54
        [7.55, 10.45, 2.65, 13.85], // #52
        [11.75, 10.10, 2.55, 14.10], // #50
        [16.25, 9.15, 3.20, 13.75], // #48
        [21.15, 9.15, 3.10, 12.60], // #46
      ];
      for (const [sg, yBase, wg, yPeak] of gables) {
        slab(tools, F.f, sg - wg * 0.48, yBase, 0.55, (yPeak - yBase) * 0.55, 0.36, C.stone, -0.12);
        slab(tools, F.f, sg + wg * 0.48, yBase, 0.55, (yPeak - yBase) * 0.55, 0.36, C.stone, -0.12);
        slab(tools, F.f, sg, yPeak - 0.55, 1.85, 0.65, 0.38, C.stone, -0.12);
        slab(tools, F.f, sg, yBase + 0.65, 0.90, 1.25, 0.22, C.charcoal, -0.02);
        slab(tools, F.f, sg, yPeak + 0.15, 0.16, 0.16, 0.95, C.walnut, -0.12);
      }
      // #52 gable stone plaquette
      slab(tools, F.f, 7.55, 3.55, 0.70, 0.55, 0.14, C.stone, -0.06);
    },
  };

  // Brouwersgracht #56 corner house (w05-201, pand 6, splits at 0.77, 2.17, 4.92)
  const fCanalWest: Front = {
    tag: 'w05-201',
    a: [-23.43, -3.78],
    b: [-16.98, -1.29],
    n: norm2(-0.3601, 0.9329),
    ownEdge: true,
    segs: [{
      s: [0, 6.91],
      bands: [[3.25, C.stone], [99, C.brick]],
      wins: [
        {s: 1.47, w: 1.05, y: DG, o: SHOP(2)},
        {s: 2.95, w: 1.05, y: DG, o: DOOR(C.dark)},
        {s: 4.15, w: 1.05, y: DG, o: SHOP(2)},
        {s: 5.85, w: 1.25, y: DG, o: SHOP(2)},
        ...[1.47, 3.55, 5.85].flatMap(s =>
          [[3.80, 5.95], [6.60, 8.65], [9.25, 11.15], [11.75, 13.30]].map(y => ({s, w: 1.02, y: y as [number, number], o: SASH(2)})),
        ),
      ],
    }],
    extra: (tools, F) => {
      longBand(tools, F, 0.0, 6.91, 3.05, 3.40, 0.18, C.stone);
      slab(tools, F.f, 3.55, 13.85, 6.80, 0.55, 0.28, C.stone, -0.16);
      slab(tools, F.f, 2.35, 14.15, 0.55, 1.85, 0.24, C.stone, -0.16);
      slab(tools, F.f, 4.75, 14.15, 0.55, 1.85, 0.24, C.stone, -0.16);
      slab(tools, F.f, 3.55, 16.10, 1.90, 0.55, 0.24, C.stone, -0.16);
    },
  };

  // Binnen Wieringerstraat side of #56 (w04-300, splits at 4.30; yt=10.72 on 0.3..4.3, 14.65 on 4.3..8.52)
  const fWieringerS: Front = {
    tag: 'w04-300',
    a: [-19.23, -11.1],
    b: [-23.43, -3.78],
    n: norm2(-0.8674, -0.4977),
    ownEdge: true,
    segs: [{
      s: [0, 8.55],
      bands: [[3.40, C.stone], [99, C.brick]],
      wins: [
        {s: 1.35, w: 1.25, y: DG, o: SHOP(2)},
        {s: 3.15, w: 1.25, y: DG, o: SHOP(2)},
        {s: 5.45, w: 1.30, y: DG, o: SHOP(2)},
        {s: 7.35, w: 1.20, y: DG, o: DOOR(C.dark)},
        ...[1.35, 3.15, 5.45, 7.35].flatMap(s =>
          [[4.00, 6.45], [7.15, 9.45]].map(y => ({s, w: 1.15, y: y as [number, number], o: SASH(2)})),
        ),
      ],
    }],
    extra: (tools, F) => {
      longBand(tools, F, 0.30, 8.50, 3.15, 3.55, 0.18, C.stone);
      slab(tools, F.f, 7.35, 3.15, 1.90, 0.65, 0.36, C.stone, -0.18);
      slab(tools, F.f, 2.30, 10.20, 4.00, 0.60, 0.32, C.stone, -0.18);
      slab(tools, F.f, 6.40, 13.70, 4.20, 0.70, 0.36, C.stone, -0.18);
    },
  };

  // Binnen Wieringerstraat 25 (w06-301, pand 4, s 0.29..5.85, yt=13.88)
  const fWieringer25: Front = {
    tag: 'w06-301',
    a: [-13.18, -19.74],
    b: [-16, -14.97],
    n: norm2(-0.8608, -0.5089),
    ownEdge: true,
    segs: [{
      s: [0, 5.85],
      bands: [[3.65, C.plinth], [99, C.stone]],
      wins: [
        {s: 1.45, w: 1.35, y: DG, o: DOOR(C.dark)},
        {s: 4.05, w: 2.25, y: [0.70, 3.10], o: SHOP(2)},
        ...[1.25, 3.05, 4.85].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.05, y, o: SASH(2)}))),
      ],
    }],
    extra: (tools, F) => {
      longBand(tools, F, 0.29, 5.85, 3.45, 3.78, 0.18, C.plinth);
      longBand(tools, F, 0.29, 5.85, 12.90, 13.65, 0.28, C.stone);
    },
  };

  // Binnen Vissersstraat SE wall (w03-119, pand 1 s 1.57..5.28 + pand 2 s 5.96..9.31)
  const fVissersSE: Front = {
    tag: 'w03-119',
    a: [8.19, 2],
    b: [12.81, -6.43],
    n: norm2(0.8769, 0.4806),
    ownEdge: true,
    segs: [
      {
        s: [1.4, 5.3],
        bands: [[99, C.charcoal]],
        wins: [
          {s: 2.55, w: 1.25, y: [0.55, 3.25], o: SASH(2)},
          {s: 2.55, w: 1.25, y: R1, o: SASH(2)},
          {s: 4.25, w: 1.05, y: R1, o: SASH(2)},
          ...[2.55, 4.25].map(s => ({s, w: 1.05, y: R2, o: SASH(2)})),
        ],
      },
      {
        s: [5.3, 9.4],
        bands: [[3.55, C.stone], [99, C.brick]],
        wins: [
          {s: 6.75, w: 1.05, y: DG, o: DOOR(C.dark)},
          {s: 8.25, w: 1.50, y: DG, o: SHOP(3)},
          ...[6.75, 8.25].flatMap(s => [R1, R2].map(y => ({s, w: 1.05, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      longBand(tools, F, 5.95, 9.30, 3.35, 3.68, 0.22, C.stone);
    },
  };

  // Binnen Vissersstraat NE wall (w02-35, pand 2 s 0.23..5.64 + 6.24..10.80 + pand 4 s 10.80..13.88)
  const fVissersNE: Front = {
    tag: 'w02-35',
    a: [12.81, -6.43],
    b: [1.36, -14.3],
    n: norm2(0.5664, -0.8241),
    ownEdge: true,
    segs: [
      {
        s: [0, 5.70],
        bands: [[99, C.brick]],
        wins: [
          ...[1.3, 2.95, 4.6].map(s => ({s, w: 1.05, y: [0.60, 3.05] as [number, number], o: SASH(2)})),
          ...[1.3, 2.95, 4.6].flatMap(s => [R1, [6.70, 8.45] as [number, number]].map(y => ({s, w: 1.05, y, o: SASH(2)}))),
        ],
      },
      {
        s: [6.2, 14.0],
        bands: [[99, C.brick]],
        wins: [
          ...[7.4, 9.5, 12.3].map(s => ({s, w: 1.25, y: [0.65, 3.05] as [number, number], o: SASH(2)})),
          ...[7.4, 9.5, 12.3].map(s => ({s, w: 1.15, y: [3.65, 5.05] as [number, number], o: SASH(2)})),
        ],
      },
    ],
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.len < 2.2 || w.yt - w.yb < 3.0;

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: R1, pitch: 2.8, w: 1.05, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 9.8) rows.push({y: R2, pitch: 2.8, w: 1.00, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fCanalMain, fCanalWest, fWieringerS, fWieringer25, fVissersSE, fVissersNE],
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
