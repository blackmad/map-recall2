import type {BuildingTools} from './cultural-builders';
import {poly, roofHeightAt, slab, type Frame} from './nearbar-kit';
import {type Col, type FR, type OpenOpts, flushFaces, resetFaces} from './modern-front-kit';
import {buildHandBlock, longBand, mergeGableHalves, roofSlope, stripDormer, type Front, type P2, type Win, type Zone} from './hand-block-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import source from './bloemgracht-20-36-footprints.json';

/**
 * Bloemgracht 20-36 & Nieuwe Leliestraat 93-95 waterfront row (Centrum / Jordaan; 5 contiguous BAG panden anchored at
 * Rijksmonument 563 / BAG 0363100012169905).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of scripts/landmarks/bloemgracht-20-36-brief.md:
 *  - Canal front w02-160 (Bloemgracht 20-36, 17.18 m, facing S 160°): three contiguous 4-storey 1875 canal houses of
 *    dark brown-purple brick (#6e5147), each 3 window bays wide (9 bays total):
 *     * Left house (0..5.73 m): cream entrance arch + dark double door, black timber shopfront, cream cornice fascia;
 *     * Middle house (5.73..11.45 m): smooth ivory timber storefront with wide transom glass + right entrance doors,
 *       yellow-stone lintel bands and a raised brick pointed central gable (13.6..17.6 m) with sandstone raking coping,
 *       pointed attic lancet window and recessed yellow-stone frieze plaques;
 *     * Right house (11.45..17.18 m): smooth warm limestone-grey base (#a4a199) with arched double doorway + 2 windows,
 *       alternating sandstone corner quoins up the east pier;
 *     * Across upper 3 storeys: tall 2-pane white-framed sash windows capped by cream sandstone keystones, iron wall
 *       anchors, terracotta roof slopes on left/right flanked by pitched sandstone dormers and brick corner chimneys.
 *  - Nieuwe Leliestraat rear w01-340 (17.29 m): warm buff-sand brick (#8f857a) over grey concrete beam & tiled piers;
 *  - Nieuwe Leliestraat 93-95 w03-340 (5.51 m): red-brown brick (#7e5344) with recessed brown door & wide casement.
 */
const C = {
  brick: 'brick',
  sandBrick: 'sandstone',
  redBrick: 'red',
  cream: 'stone',
  limestone: 'concrete',
  frame: 'frame',
  dark: 'dark',
  door: 'bronze',
  tile: 'ochre',
  flat: 'slate',
  glass: 'glass',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const R1: [number, number] = [4.05, 6.50];
const R2: [number, number] = [7.15, 9.45];
const R3: [number, number] = [10.10, 12.15];
const RG: [number, number] = [0.45, 3.05];
const D_G: [number, number] = [0.05, 3.10];

const SASH4 = (h: number): OpenOpts => ({
  depth: 0.18,
  edge: 0.08,
  bar: 0.05,
  frame: C.frame,
  cols: 2,
  bars: [h * 0.42],
});

const DOOR = (): OpenOpts => ({
  depth: 0.25,
  edge: 0.08,
  bar: 0.06,
  frame: C.frame,
  bars: [2.25],
  back: C.door,
});

const norm2 = (x: number, z: number): P2 => {
  const L = Math.hypot(x, z) || 1;
  return [x / L, z / L];
};

export function buildBloemgracht2036(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const dd = dropDoubledWalls(raw0.surfaces, raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const src: Src = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};

  // Canal front w02-160 (17.18 m, 9 bays across 3 contiguous houses)
  const bayXs = [1.10, 2.75, 4.45, 6.85, 8.60, 10.25, 12.60, 14.30, 15.90];
  const upperWins: Win[] = bayXs.flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.12, y, o: SASH4(y[1] - y[0])})));
  const groundWins: Win[] = [
    // Left house: door bay + black shopfront
    {s: 1.10, w: 1.15, y: D_G, o: DOOR()},
    {s: 3.60, w: 2.95, y: RG, o: {depth: 0.22, edge: 0.08, frame: C.dark, cols: 3, bars: [2.05]}},
    // Center house: ivory storefront + right door pair
    {s: 7.45, w: 2.65, y: RG, o: {depth: 0.22, edge: 0.08, frame: C.cream, cols: 3, bars: [1.85]}},
    {s: 10.15, w: 1.25, y: D_G, o: DOOR()},
    // Right house: limestone base door + 2 tall windows
    {s: 12.60, w: 1.25, y: D_G, o: DOOR()},
    {s: 14.30, w: 1.12, y: RG, o: SASH4(RG[1] - RG[0])},
    {s: 15.90, w: 1.12, y: RG, o: SASH4(RG[1] - RG[0])},
  ];
  const allW02Wins = [...groundWins, ...upperWins];

  const frontW02: Front = {
    tag: 'w02-160',
    a: [-8.77, 13.13],
    b: [7.41, 7.35],
    n: norm2(0.3364, 0.9417),
    ownEdge: true,
    segs: [
      {s: [0, 5.73], bands: [[3.55, C.cream], [99, C.brick]], wins: allW02Wins.filter(w => w.s < 5.73)},
      {s: [5.73, 11.45], bands: [[3.55, C.cream], [99, C.brick]], wins: allW02Wins.filter(w => w.s >= 5.73 && w.s < 11.45)},
      {s: [11.45, 17.18], bands: [[3.55, C.limestone], [99, C.brick]], wins: allW02Wins.filter(w => w.s >= 11.45)},
    ],
    extra: (tools, F) => {
      const f = F.f;
      // Continuous ground cornice fascia at y ~ 3.55 m
      longBand(tools, F, 0, 17.18, 3.44, 3.64, 0.12, C.cream);
      // Alternating sandstone corner quoins along right edge (s ~ 16.92 m)
      for (let y = 3.8; y <= 12.5; y += 0.65) {
        slab(tools, f, 16.96, y, 0.42, 0.32, 0.06, C.cream, 0.02);
      }
      // Cream sandstone keystones & stone sills across upper 3 storeys
      for (const s of bayXs) for (const y of [R1, R2, R3]) {
        slab(tools, f, s, y[1] + 0.08, 0.22, 0.26, 0.06, C.cream, 0.02);
        slab(tools, f, s, y[0] - 0.08, 1.24, 0.08, 0.10, C.cream, 0.02);
      }
      // Subtle iron wall anchors & frieze plaques below eaves (y = 12.7..13.2)
      longBand(tools, F, 0, 5.73, 13.05, 13.38, 0.36, C.cream);
      longBand(tools, F, 11.45, 17.18, 13.05, 13.38, 0.36, C.cream);
      for (const s of [6.9, 10.2]) slab(tools, f, s, 12.65, 1.2, 0.36, 0.06, C.cream, 0.02);
    },
  };

  // Nieuwe Leliestraat rear w01-340 (17.29 m): buff-sand brick over concrete lintel & tiled base
  const w01Xs = [2.0, 4.7, 7.6, 10.3, 13.1, 15.6];
  const frontW01: Front = {
    tag: 'w01-340',
    a: [-0.20, -13.96],
    b: [-16.45, -8.06],
    n: norm2(-0.3413, -0.9400),
    ownEdge: true,
    segs: [{
      s: [0, 17.29],
      bands: [[3.45, C.limestone], [99, C.sandBrick]],
      wins: [
        {s: 2.0, w: 1.15, y: D_G, o: DOOR()},
        {s: 5.5, w: 2.2, y: RG, o: {depth: 0.18, edge: 0.08, frame: C.frame, cols: 2}},
        {s: 9.6, w: 1.15, y: D_G, o: DOOR()},
        {s: 14.2, w: 2.2, y: RG, o: {depth: 0.18, edge: 0.08, frame: C.frame, cols: 2}},
        ...w01Xs.flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.85, y, o: {depth: 0.16, edge: 0.07, frame: C.frame, cols: 2}}))),
      ],
    }],
    extra: (tools, F) => longBand(tools, F, 0, 17.29, 3.30, 3.55, 0.14, C.limestone),
  };

  // Nieuwe Leliestraat 93-95 w03-340 (5.51 m): warm red-brown brick with recessed brown door & wide shopfront
  const frontW03: Front = {
    tag: 'w03-340',
    a: [-17.06, -9.29],
    b: [-22.25, -7.44],
    n: norm2(-0.3358, -0.9419),
    ownEdge: true,
    segs: [{
      s: [0, 5.51],
      bands: [[99, C.redBrick]],
      wins: [
        {s: 1.35, w: 1.05, y: D_G, o: DOOR()},
        {s: 3.85, w: 2.15, y: RG, o: {depth: 0.20, edge: 0.08, frame: C.frame, cols: 2, bars: [1.85]}},
        ...[R1, R2].map(y => ({s: 3.1, w: 2.25, y, o: {depth: 0.18, edge: 0.08, frame: C.frame, cols: 2}})),
      ],
    }],
  };

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (w.len < 2.6 || w.yt - w.yb < 3.0) return null;
    const baseWall: Col = w.cz < -3 ? C.sandBrick : C.brick;
    return {
      bands: [[99, baseWall]],
      rows: [R1, R2, ...(w.yt > 12.5 ? [R3] : [])].map(y => ({y, pitch: 2.8, w: 1.15, o: SASH4(y[1] - y[0])})),
    };
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [frontW02, frontW01, frontW03],
    wall: C.brick,
    roof: C.tile,
    ledge: C.cream,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => {
      const mY = Math.max(...s.rings[0].map(p => p[1]));
      return roofSlope(s) > 12 ? (mY < 16 ? C.tile : C.flat) : C.flat;
    },
    shellWallFor: s => (Math.min(...s.rings[0].map(p => p[2])) < -4 ? C.sandBrick : undefined),
    zoned: zoneForWall,
    plain: w => w.len < 1.5 || w.yt - w.yb < 2.5,
  });

  // Post-pass: center canal gable crown (+0.10 m ahead of 3DBAG roof slope), roof dormers & chimneys
  resetFaces();
  const f: Frame = {origin: frontW02.a, tangent: norm2(frontW02.b[0] - frontW02.a[0], frontW02.b[1] - frontW02.a[1]), n: frontW02.n};
  const F: FR = {f, len: 17.18};
  poly(b, f, 8.60, 13.0, [[-2.85, 0], [2.85, 0], [0, 4.85]], 0.34, C.brick, -0.22);
  poly(b, f, 8.60, 12.95, [[-2.92, 0], [0, 4.95], [0, 5.15], [-2.98, 0.15]], 0.38, C.cream, -0.22);
  poly(b, f, 8.60, 12.95, [[0, 4.95], [2.92, 0], [2.98, 0.15], [0, 5.15]], 0.38, C.cream, -0.22);
  slab(b, f, 8.60, 13.75, 0.92, 1.55, 0.05, C.glass, 0.14);
  for (const side of [-1, 1]) slab(b, f, 8.60 + side * 0.46, 13.75, 0.08, 1.58, 0.08, C.frame, 0.15);
  slab(b, f, 8.60, 13.75, 0.98, 0.08, 0.08, C.frame, 0.15);

  for (const sD of [2.75, 14.30]) {
    const yF = roofHeightAt(src.surfaces as never, f.origin[0] + f.tangent[0] * sD - f.n[0] * 0.8, f.origin[1] + f.tangent[1] * sD - f.n[1] * 0.8);
    if (yF !== null) {
      stripDormer(b, F, {
        t0: sD - 0.72,
        t1: sD + 0.72,
        y0: Math.max(13.2, yF - 0.1),
        y1: Math.max(14.7, yF + 1.4),
        out: -0.7,
        depth: 1.5,
        wall: C.cream,
        cap: C.brick,
        lights: [{s: sD, w: 0.95, y: [Math.max(13.45, yF + 0.15), Math.max(14.5, yF + 1.15)], o: {depth: 0.1, edge: 0.06, frame: C.frame, cols: 2}}],
      });
    }
  }
  for (const sCh of [5.5, 16.8]) slab(b, f, sCh, 13.3, 0.65, 3.2, 0.65, C.brick, -0.45);
  flushFaces(b);
}
