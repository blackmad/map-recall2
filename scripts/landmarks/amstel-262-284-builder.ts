import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, mergeGableHalves, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import source from './amstel-262-284-footprints.json';

/**
 * Amstel 262-284 quay ensemble (11 contiguous panden between Kerkstraat and Prinsengracht,
 * 5 Rijksmonumenten RM 248, 249, 250, 251, 252 + 2 Gemeentelijke monumenten 205004, 205005,
 * anchored at BAG 0363100012182619).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/amstel-262-284-brief.md:
 *  - Amstel East quay front (w01-73 extended across all 11 panden, 61.4 m, South to North):
 *     * #284 (s 0..5.64, RM 252): charcoal-brick corner mansion with white timber pui, 2-bay upper
 *       sashes, deep white cornice & hoist beam;
 *     * #282 (s 5.64..9.86, GM 205005): brown-brick 2-bay house with white timber pui & stoop;
 *     * #280 (s 9.86..15.68): red-brick 3-bay house with cream sandstone voussoir arches & keystones,
 *       pale shopfront, bracketed cornice & pedimented hoist dormer;
 *     * #278 (s 15.68..20.83, GM 205004): brown-brick 3-bay house with twin doors, 3 attic frieze
 *       windows and bracketed cornice;
 *     * #276 (s 20.83..25.83, RM 251) & #274 (s 25.83..31.07, RM 250): paired tall 4-storey
 *       charcoal & red-brick townhouses with grey stone plinths and tall bracketed cornices;
 *     * #272 (s 31.07..36.67): warm tan-brown brick 4-storey house with white timber pui;
 *     * #270 (s 36.67..43.34): white stuccoed 4-storey building with vertical window bays;
 *     * #268 (s 43.34..49.60, RM 249): dark brown brick 2-bay house with stone stoop & halsgevel;
 *     * #264-266 (s 49.60..57.88): tan 4-storey house with slate-blue loft shutters beside warm
 *       brown 3-storey house with stone stoop and sandstone halsgevel;
 *     * #262 (s 57.88..61.39, RM 248): charcoal-brick corner house with white cornice & hoist beam.
 *  - Prinsengracht South corner flank of #284 (w04-163, 10.5 m): charcoal brick, stone stoop,
 *    two stacked white-scrolled oeil-de-boeuf oval windows and steep slate hipped roof.
 *  - Kerkstraat North flank of #262 (w10-344, 8.7 m): charcoal brick above grey plinth.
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

const SASH = (cols = 2, bars: number[] = [1.05]): OpenOpts => ({depth: 0.16, edge: 0.08, bar: 0.05, frame: C.frame, cols, bars});
const DOOR = (back: Col = C.walnut): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.15], back});
const SHOP = (cols = 3): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, cols, bars: [2.15]});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };

export function buildAmstel262284(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const dd = dropDoubledWalls(raw0.surfaces, raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.55 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const src: Src = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};

  // Amstel East quay front (#284 South .. #262 North, len 61.39 m)
  const fAmstel: Front = {
    tag: 'w01-73',
    a: [21.18, 57.24],
    b: [3.55, -1.56],
    n: norm2(0.9578, -0.2872),
    ownEdge: true,
    segs: [
      // #284 (pand 10, s 0..5.64, yt=11.71)
      {
        s: [0, 5.64],
        bands: [[3.75, C.stone], [99, C.charcoal]],
        wins: [
          {s: 0.90, w: 0.95, y: [0.30, 3.25], o: DOOR(C.dark)},
          {s: 2.55, w: 1.45, y: [0.40, 3.25], o: SHOP(2)},
          {s: 4.50, w: 1.45, y: [0.40, 3.25], o: SHOP(2)},
          ...[1.75, 4.10].flatMap(s =>
            [[4.45, 6.85], [7.55, 9.45]].map(y => ({s, w: 1.25, y: y as [number, number], o: SASH(2)})),
          ),
        ],
      },
      // #282 (pand 9, s 5.64..9.86, yt=13.78, step 13.16)
      {
        s: [5.64, 9.86],
        bands: [[3.75, C.stone], [99, C.brick]],
        wins: [
          {s: 6.50, w: 0.95, y: [0.25, 3.15], o: DOOR(C.dark)},
          {s: 8.45, w: 1.85, y: [0.35, 3.15], o: SHOP(3)},
          ...[6.75, 8.85].flatMap(s =>
            [[4.50, 6.70], [7.35, 9.30], [10.00, 11.55]].map(y => ({s, w: 1.15, y: y as [number, number], o: SASH(2)})),
          ),
        ],
      },
      // #280 (pand 8, s 9.86..15.68, yt=14.85)
      {
        s: [9.86, 15.68],
        bands: [[3.85, C.stone], [99, C.red]],
        wins: [
          {s: 10.68, w: 0.90, y: [0.25, 3.25], o: DOOR(C.dark)},
          ...[12.10, 13.50, 14.90].map(s => ({s, w: 1.00, y: [0.40, 3.25] as [number, number], o: SHOP(2)})),
          ...[10.80, 12.75, 14.70].flatMap(s =>
            [[4.55, 6.95], [7.65, 9.85], [10.55, 12.35]].map(y => ({s, w: 1.15, y: y as [number, number], o: SASH(2)})),
          ),
        ],
      },
      // #278 (pand 7, s 15.68..20.83, yt=14.97)
      {
        s: [15.68, 20.83],
        bands: [[2.95, C.stone], [12.40, C.brick], [13.70, C.stone], [99, C.brick]],
        wins: [
          {s: 16.45, w: 0.85, y: [0.20, 2.55], o: DOOR(C.dark)},
          {s: 17.55, w: 0.85, y: [0.20, 2.55], o: DOOR(C.dark)},
          {s: 19.45, w: 1.95, y: [0.25, 2.55], o: SHOP(3)},
          ...[16.65, 18.25, 19.90].flatMap(s => [
            {s, w: 1.10, y: [3.55, 6.10] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [6.80, 9.15] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [9.85, 11.85] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [12.55, 13.50] as [number, number], o: SASH(2, [])},
          ]),
        ],
      },
      // #276 (pand 6, s 20.83..25.83, yt=15.60)
      {
        s: [20.83, 25.83],
        bands: [[3.15, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 21.85, w: 1.05, y: [0.35, 2.75], o: SASH(2)},
          {s: 23.35, w: 1.05, y: [0.35, 2.75], o: SASH(2)},
          {s: 24.85, w: 1.00, y: [0.25, 2.75], o: DOOR(C.dark)},
          ...[21.85, 23.35, 24.85].flatMap(s => [
            ...([[3.80, 6.95], [7.65, 10.25], [10.95, 12.50]] as [number, number][]).map(y => ({s, w: 1.05, y, o: SASH(2)})),
            {s, w: 1.05, y: [13.10, 14.25] as [number, number], o: SASH(2, [])},
          ]),
        ],
      },
      // #274 (pand 5, s 25.83..31.07, yt=15.26)
      {
        s: [25.83, 31.07],
        bands: [[3.15, C.plinth], [99, C.red]],
        wins: [
          {s: 26.65, w: 1.00, y: [0.25, 2.75], o: DOOR(C.dark)},
          {s: 28.40, w: 1.05, y: [0.35, 2.75], o: SASH(2)},
          {s: 30.10, w: 1.05, y: [0.35, 2.75], o: SASH(2)},
          ...[26.65, 28.40, 30.10].flatMap(s => [
            ...([[3.75, 6.85], [7.55, 10.05], [10.80, 12.40]] as [number, number][]).map(y => ({s, w: 1.05, y, o: SASH(2)})),
            {s, w: 1.05, y: [13.05, 14.15] as [number, number], o: SASH(2, [])},
          ]),
        ],
      },
      // #272 (pand 4, s 31.07..36.67, yt=15.31)
      {
        s: [31.07, 36.67],
        bands: [[3.85, C.stone], [99, C.brick]],
        wins: [
          {s: 32.15, w: 1.10, y: [0.35, 3.25], o: SASH(2)},
          {s: 33.90, w: 1.10, y: [0.35, 3.25], o: SASH(2)},
          {s: 35.65, w: 1.00, y: [0.25, 3.25], o: DOOR(C.dark)},
          ...[32.15, 33.90, 35.65].flatMap(s =>
            [[4.55, 7.25], [7.95, 10.30], [10.95, 12.45]].map(y => ({s, w: 1.05, y: y as [number, number], o: SASH(2)})),
          ),
        ],
      },
      // #270 white stuccoed facade (pand 3, s 36.67..43.34, yt=13.51/16.42)
      {
        s: [36.67, 43.34],
        bands: [[99, C.stone]],
        wins: [
          ...[37.90, 40.30, 42.70].map(s => ({s, w: 1.45, y: [0.30, 3.25] as [number, number], o: SHOP(2)})),
          ...[37.90, 40.30].flatMap(s =>
            [[3.85, 6.85], [7.55, 10.35], [11.00, 12.85]].map(y => ({s, w: 1.45, y: y as [number, number], o: SASH(2)})),
          ),
        ],
      },
      // #268 (pand 2, s 43.34..49.60; main front 44.73..49.60 stepTop=9.86)
      {
        s: [43.34, 49.60],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 45.75, w: 1.10, y: [1.45, 3.95], o: SASH(2)},
          {s: 47.25, w: 1.10, y: [1.45, 3.95], o: SASH(2)},
          {s: 48.75, w: 0.95, y: [1.45, 3.95], o: DOOR(C.dark)},
          {s: 46.50, w: 1.65, y: [0.20, 0.95], o: SASH(2)},
          ...[45.75, 47.25, 48.75].flatMap(s =>
            [[4.55, 6.85], [7.45, 9.35]].map(y => ({s, w: 1.02, y: y as [number, number], o: SASH(2)})),
          ),
        ],
      },
      // #266 (pand 1 right, s 49.60..53.67, stepTop=12.71)
      {
        s: [49.60, 53.75],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 50.85, w: 1.55, y: [0.35, 2.85], o: SHOP(2)},
          {s: 52.75, w: 0.95, y: [0.25, 2.85], o: DOOR(C.dark)},
          ...[50.85, 52.75].flatMap(s =>
            [[3.85, 6.15], [6.75, 8.85], [9.45, 11.15]].map(y => ({s, w: 1.05, y: y as [number, number], o: SASH(2)})),
          ),
          {s: 51.75, w: 1.10, y: [11.45, 12.45], o: SASH(2)},
        ],
      },
      // #264 (pand 1 left, s 53.75..57.88, stepTop=7.87)
      {
        s: [53.75, 57.88],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 54.75, w: 0.95, y: [1.35, 3.65], o: DOOR(C.dark)},
          {s: 56.75, w: 1.35, y: [1.35, 3.65], o: SASH(2)},
          {s: 56.75, w: 1.15, y: [0.15, 0.95], o: SASH(2)},
          ...[54.75, 56.75].flatMap(s =>
            [[4.15, 5.75], [6.25, 7.60]].map(y => ({s, w: 1.05, y: y as [number, number], o: SASH(2)})),
          ),
        ],
      },
      // #262 (pand 0, s 57.88..61.39; w#5 stepTop=7.87, w#2 yt=10.38)
      {
        s: [57.88, 61.39],
        bands: [[1.25, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 58.60, w: 0.85, y: [1.40, 3.55], o: SASH(2)},
          {s: 60.35, w: 1.00, y: [1.40, 3.55], o: SASH(2)},
          {s: 58.60, w: 0.85, y: [4.25, 6.05], o: SASH(2)},
          {s: 58.60, w: 0.85, y: [6.45, 7.60], o: SASH(2)},
          {s: 60.35, w: 1.00, y: [4.25, 6.25], o: SASH(2)},
          {s: 60.35, w: 1.00, y: [6.85, 8.75], o: SASH(2)},
        ],
      },
    ],
    extra: (tools, F) => {
      // #284 white crowning cornice & hoist dormer
      longBand(tools, F, 0, 5.64, 10.85, 11.65, 0.42, C.stone);
      slab(tools, F.f, 2.82, 11.45, 0.16, 0.16, 0.95, C.walnut, -0.05);
      // #282 bracketed white cornice & hoist beam
      longBand(tools, F, 5.64, 9.86, 12.40, 13.25, 0.42, C.stone);
      slab(tools, F.f, 7.75, 12.90, 0.16, 0.16, 0.95, C.walnut, -0.05);
      // #280 cream sandstone voussoir arches & keystones + bracketed cornice + pedimented hoist dormer
      for (const s of [10.80, 12.75, 14.70]) {
        for (const y of [7.00, 9.90, 12.40]) {
          slab(tools, F.f, s, y, 1.30, 0.28, 0.24, C.stone, 0.02);
          slab(tools, F.f, s, y + 0.04, 0.22, 0.34, 0.28, C.stone, 0.02);
        }
      }
      longBand(tools, F, 9.86, 15.68, 13.65, 14.65, 0.42, C.stone);
      slab(tools, F.f, 12.75, 14.65, 2.20, 1.45, 0.36, C.stone, 0.02);
      slab(tools, F.f, 12.75, 15.60, 0.16, 0.16, 1.05, C.walnut, 0.02);
      // #278 bracketed cornice
      longBand(tools, F, 15.68, 20.83, 13.85, 14.80, 0.42, C.stone);
      // #276 & #274 bold tall white bracketed cornices & hoist beams
      longBand(tools, F, 20.83, 25.83, 14.55, 15.55, 0.42, C.stone);
      slab(tools, F.f, 23.35, 14.85, 0.18, 0.18, 1.05, C.walnut, -0.10);
      longBand(tools, F, 25.83, 31.07, 14.40, 15.25, 0.42, C.stone);
      slab(tools, F.f, 28.40, 14.65, 0.18, 0.18, 1.05, C.walnut, -0.10);
      // #272 white cornice & hoist beam
      longBand(tools, F, 31.07, 36.67, 13.85, 14.80, 0.42, C.stone);
      slab(tools, F.f, 33.90, 14.20, 0.16, 0.16, 0.95, C.walnut, -0.10);
      // #268 stone stoop + white-scrolled halsgevel + loft window slab + hoist beam
      slab(tools, F.f, 48.75, 0, 1.55, 1.15, 1.15, C.plinth, -0.22);
      slab(tools, F.f, 46.10, 9.85, 0.45, 2.95, 0.34, C.stone, -0.05);
      slab(tools, F.f, 48.20, 9.85, 0.45, 2.95, 0.34, C.stone, -0.05);
      slab(tools, F.f, 47.15, 13.30, 1.85, 0.55, 0.34, C.stone, -0.05);
      slab(tools, F.f, 47.15, 10.65, 0.95, 1.45, 0.24, C.charcoal, -0.02);
      slab(tools, F.f, 47.15, 14.05, 0.16, 0.16, 0.95, C.walnut, -0.05);
      // #266 slate-blue shutters flanking upper loft window + cornice
      slab(tools, F.f, 50.85, 11.45, 0.52, 1.05, 0.28, C.charcoal, -0.02);
      slab(tools, F.f, 52.65, 11.45, 0.52, 1.05, 0.28, C.charcoal, -0.02);
      longBand(tools, F, 49.60, 53.75, 12.30, 12.75, 0.42, C.stone);
      // #264 stone stoop + sandstone halsgevel scrolls, loft window slab & hoist beam
      slab(tools, F.f, 54.75, 0, 1.65, 1.15, 1.25, C.plinth, -0.22);
      slab(tools, F.f, 54.65, 7.90, 0.45, 2.95, 0.34, C.stone, -0.02);
      slab(tools, F.f, 56.85, 7.90, 0.45, 2.95, 0.34, C.stone, -0.02);
      slab(tools, F.f, 55.75, 11.80, 1.85, 0.55, 0.34, C.stone, -0.02);
      slab(tools, F.f, 55.75, 8.85, 0.95, 1.45, 0.24, C.charcoal, 0.00);
      slab(tools, F.f, 55.75, 12.50, 0.16, 0.16, 0.95, C.walnut, -0.02);
      // #262 white cornice & hoist beam
      longBand(tools, F, 57.88, 61.39, 9.75, 10.35, 0.42, C.stone);
      slab(tools, F.f, 59.60, 10.05, 0.16, 0.16, 0.95, C.walnut, -0.02);
    },
  };

  // Prinsengracht South corner flank of #284 (w04-163, 10.47 m, stepTop=11.74)
  const fPrinsenSouth: Front = {
    tag: 'w04-163',
    a: [10.76, 60.38],
    b: [20.78, 57.36],
    n: norm2(0.2884, 0.9575),
    ownEdge: true,
    segs: [{
      s: [0, 10.47],
      bands: [[1.05, C.plinth], [99, C.charcoal]],
      wins: [
        ...[1.25, 3.60].map(s => ({s, w: 1.15, y: [0.20, 1.00] as [number, number], o: SASH(2)})),
        ...[1.25, 3.60].map(s => ({s, w: 1.25, y: [1.45, 3.65] as [number, number], o: SASH(2)})),
        ...[1.25, 3.60].map(s => ({s, w: 1.25, y: [4.45, 6.75] as [number, number], o: SASH(2)})),
        ...[1.25, 3.60].map(s => ({s, w: 1.20, y: [7.55, 9.45] as [number, number], o: SASH(2)})),
        {s: 5.95, w: 0.95, y: [1.35, 3.85], o: DOOR(C.dark)},
        {s: 9.45, w: 1.10, y: [1.35, 3.55], o: SASH(2)},
      ],
    }],
    extra: (tools, F) => {
      // Stone stoop + two stacked white-scrolled oeil-de-boeuf oval windows + deep white cornice
      slab(tools, F.f, 5.95, 0, 1.85, 1.15, 1.15, C.plinth, -0.22);
      for (const yo of [5.55, 8.55]) {
        slab(tools, F.f, 5.95, yo, 0.85, 1.05, 0.16, C.stone, -0.10);
        slab(tools, F.f, 5.95, yo + 0.18, 0.48, 0.68, 0.18, C.dark, -0.06);
      }
      longBand(tools, F, 0, 10.47, 10.85, 11.74, 0.30, C.stone);
    },
  };

  // Kerkstraat North corner flank of #262 (w10-344, 8.70 m)
  const fKerkNorth: Front = {
    tag: 'w10-344',
    a: [2.39, -2.19],
    b: [-5.94, 0.34],
    n: norm2(-0.2906, -0.9568),
    ownEdge: true,
    segs: [{
      s: [0, 8.70],
      bands: [[1.15, C.plinth], [99, C.charcoal]],
      wins: [
        {s: 1.65, w: 1.45, y: [0.35, 1.10], o: SASH(2)},
        {s: 4.35, w: 1.45, y: [0.35, 1.10], o: SASH(2)},
        {s: 6.95, w: 0.95, y: [0.25, 2.75], o: DOOR(C.dark)},
        ...[1.65, 4.35].flatMap(s =>
          [[2.45, 4.65], [5.45, 7.35]].map(y => ({s, w: 1.20, y: y as [number, number], o: SASH(2)})),
        ),
      ],
    }],
    extra: (tools, F) => {
      longBand(tools, F, 0, 8.70, 8.20, 8.91, 0.26, C.stone);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.len < 2.2 || w.yt - w.yb < 3.0 || w.n[0] > -0.75;

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: [4.25, 6.45], pitch: 2.8, w: 1.10, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 9.8) rows.push({y: [7.25, 9.25], pitch: 2.8, w: 1.05, o: {...SASH(2), depth: 0.16}});
    if (w.yt > 12.8) rows.push({y: [10.05, 11.75], pitch: 2.8, w: 1.05, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fAmstel, fPrinsenSouth, fKerkNorth],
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
