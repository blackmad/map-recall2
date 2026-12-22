import type {BuildingTools} from './cultural-builders';
import {poly, slab, type Frame} from './nearbar-kit';
import {type Col, type FR, type OpenOpts, flushFaces, resetFaces} from './modern-front-kit';
import {buildHandBlock, longBand, mergeGableHalves, roofSlope, stripDormer, type Front, type P2, type Win, type Zone} from './hand-block-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import source from './bloemgracht-63-87-footprints.json';

/**
 * Bloemgracht 63-87 / Tweede & Eerste Rozendwarsstraat / Nieuwe Leliestraat block
 * (Centrum / Jordaan; 11 contiguous BAG panden anchored at Rijksmonument 519 / BAG 0363100012174017).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of scripts/landmarks/bloemgracht-63-87-brief.md:
 *  - Canal front w03-341 + w08-341 (Bloemgracht 63-87, 18.7 m + 9.2 m, facing NNW 341°):
 *     * Left canal house (w03 0..5.0 m): brown brick above white curved-fanlight shopfront, 6-pane cream sashes,
 *       topped by sculpted white sandstone neck gable (halsgevel);
 *     * Low 1628 shop (w03 5.0..10.4 m): charcoal-black brick ("BOX / Ao 1628"), crisp white storefront fascia,
 *       white signboard & 1628 tablet frieze, triangular gable dormer behind cornice;
 *     * Tall spout-gable warehouse (w03 10.4..16.5 m): deep red-brown brick, staggered shuttered loading bays +
 *       hoist beam (hijsbalk), tall brick spout gable (tuitgevel) with white stone coping;
 *     * Modern glass stair slot (w03 16.5..18.7 m & w04-250): recessed grey steel frame glazing slot;
 *     * East canal continuation w08-341 (9.2 m): three narrow houses — warm brick, dark charcoal 6-pane house, and
 *       tall terracotta-red brick corner house banded with horizontal sandstone speklagen & bracketed cornice.
 *  - West & south Jordaan fronts (w01-249, w02-250, w06-159, w11-159): warm purple-brown and charcoal canal brick over
 *    continuous white classical timber shopfront pilasters & fascias.
 *  - East street (w05-70, w07-69, w12-339): sandstone speklagen & crimson entrance doors (`w12-339`), cream lintels.
 */
const C = {
  brick: 'brick',
  red: 'red',
  charcoal: 'greyBrick',
  stone: 'stone',
  plinth: 'concrete',
  frame: 'frame',
  dark: 'dark',
  crimson: 'bronze',
  tile: 'ochre',
  flatRoof: 'slate',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const R1: [number, number] = [3.70, 6.20];
const R2: [number, number] = [6.90, 9.20];
const R3: [number, number] = [9.85, 11.90];
const R4: [number, number] = [12.45, 14.20];
const RG: [number, number] = [0.65, 3.05];
const DG: [number, number] = [0.10, 2.85];

const SASH = (cols = 2): OpenOpts => ({
  depth: 0.16,
  edge: 0.08,
  bar: 0.05,
  frame: C.frame,
  cols,
  bars: [0.95],
});

const DOOR = (back: Col = C.crimson, h = 2.75): OpenOpts => ({
  depth: 0.22,
  edge: 0.08,
  bar: 0.06,
  frame: C.frame,
  bars: [Math.min(2.15, h * 0.72)],
  back,
});

const norm2 = (x: number, z: number): P2 => {
  const L = Math.hypot(x, z) || 1;
  return [x / L, z / L];
};

function addNeckGable(b: BuildingTools, f: Frame, sCenter: number, yBase: number, halfW: number, height: number, brickCol: Col, off = -0.18) {
  const neckW = halfW * 0.48;
  poly(b, f, sCenter, yBase, [
    [-halfW, 0], [halfW, 0], [halfW, height * 0.22],
    [neckW, height * 0.28], [neckW, height * 0.85], [0, height],
    [-neckW, height * 0.85], [-neckW, height * 0.28], [-halfW, height * 0.22],
  ], 0.30, brickCol, off);
  poly(b, f, sCenter, yBase, [[-halfW - 0.10, 0.02], [-neckW, 0.02], [-neckW, height * 0.42], [-halfW - 0.10, 0.24]], 0.34, C.stone, off - 0.02);
  poly(b, f, sCenter, yBase, [[neckW, 0.02], [halfW + 0.10, 0.02], [halfW + 0.10, 0.24], [neckW, height * 0.42]], 0.34, C.stone, off - 0.02);
  poly(b, f, sCenter, yBase + height * 0.80, [[-neckW - 0.08, 0], [neckW + 0.08, 0], [neckW, height * 0.22], [0, height * 0.30], [-neckW, height * 0.22]], 0.34, C.stone, off - 0.02);
  slab(b, f, sCenter, yBase + height * 0.46, neckW * 0.88, Math.min(1.10, height * 0.36), 0.06, C.frame, off + 0.30);
}

function addSpoutGable(b: BuildingTools, f: Frame, sCenter: number, yBase: number, halfW: number, height: number, brickCol: Col, off = -0.18) {
  const spoutW = halfW * 0.36;
  poly(b, f, sCenter, yBase, [
    [-halfW, 0], [halfW, 0], [spoutW, height * 0.72], [spoutW, height * 0.94],
    [0, height], [-spoutW, height * 0.94], [-spoutW, height * 0.72],
  ], 0.30, brickCol, off);
  poly(b, f, sCenter, yBase, [[-halfW - 0.10, 0], [-spoutW, height * 0.72], [-spoutW, height * 0.79], [-halfW - 0.10, 0.08]], 0.34, C.stone, off - 0.02);
  poly(b, f, sCenter, yBase, [[spoutW, height * 0.72], [halfW + 0.10, 0], [halfW + 0.10, 0.08], [spoutW, height * 0.79]], 0.34, C.stone, off - 0.02);
  slab(b, f, sCenter, yBase + height * 0.28, spoutW * 1.4, 1.35, 0.06, C.frame, off + 0.30);
  slab(b, f, sCenter, yBase + height * 0.82, 0.16, 0.18, 0.95, C.crimson, off + 0.32);
}

export function buildBloemgracht6387(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const dd = dropDoubledWalls(raw0.surfaces, raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const src: Src = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};

  // Main Bloemgracht canal waterfront w03-341 (18.7 m)
  const fW03: Front = {
    tag: 'w03-341',
    a: [-21.47, -13.01],
    b: [-3.79, -19.10],
    n: norm2(-0.3256, -0.9455),
    ownEdge: true,
    segs: [
      {
        s: [0, 5.0],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: [
          {s: 1.05, w: 1.08, y: DG, o: DOOR(C.dark)},
          {s: 2.65, w: 1.45, y: RG, o: SASH(2)},
          {s: 4.15, w: 1.05, y: RG, o: SASH(1)},
          ...[1.05, 2.55, 4.05].flatMap(s => [R1, R2].map(y => ({s, w: 1.05, y, o: SASH(2)}))),
        ],
      },
      {
        s: [5.0, 10.4],
        bands: [[3.45, C.stone], [99, C.charcoal]],
        wins: [
          {s: 7.70, w: 3.60, y: RG, o: {depth: 0.24, edge: 0.08, frame: C.frame, cols: 3}},
          ...[6.10, 7.70, 9.30].map(s => ({s, w: 1.08, y: R1, o: SASH(2)})),
        ],
      },
      {
        s: [10.4, 16.5],
        bands: [[3.35, C.plinth], [99, C.red]],
        wins: [
          {s: 11.65, w: 1.05, y: DG, o: DOOR(C.dark)},
          {s: 13.55, w: 1.65, y: DG, o: DOOR(C.dark)},
          ...[11.65, 13.55, 15.35].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.08, y, o: SASH(2)}))),
        ],
      },
      {
        s: [16.5, 18.7],
        bands: [[99, C.plinth]],
        wins: [RG, R1, R2, R3].map(y => ({s: 17.60, w: 1.55, y, o: {depth: 0.16, edge: 0.07, frame: C.dark, cols: 2}})),
      },
    ],
    extra: (tools, F) => {
      longBand(tools, F, 0, 10.4, 3.35, 3.62, 0.16, C.stone);
      longBand(tools, F, 5.0, 10.4, 7.20, 7.65, 0.16, C.stone);
      // 1628 gable plaque
      slab(tools, F.f, 7.70, 6.75, 1.35, 0.42, 0.06, C.stone, 0.05);
      // Sandstone scrolled neck gable (left) and red-brick spout gable (tall warehouse)
      addNeckGable(tools, F.f, 2.55, 9.65, 2.15, 3.70, C.brick);
      addSpoutGable(tools, F.f, 13.55, 12.25, 2.65, 4.40, C.red);
    },
  };

  // East canal continuation w08-341 (9.2 m): three narrow houses
  const fW08: Front = {
    tag: 'w08-341',
    a: [-3.89, -19.31],
    b: [4.81, -22.31],
    n: norm2(-0.3256, -0.9455),
    ownEdge: true,
    segs: [
      {
        s: [0, 3.6],
        bands: [[3.40, C.stone], [99, C.brick]],
        wins: [
          {s: 1.25, w: 1.05, y: DG, o: DOOR()},
          {s: 2.65, w: 1.15, y: RG, o: SASH(2)},
          ...[1.15, 2.55].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.00, y, o: SASH(2)}))),
        ],
      },
      {
        s: [3.6, 6.5],
        bands: [[2.10, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 4.95, w: 1.10, y: DG, o: DOOR(C.dark)},
          ...[4.45, 5.75].flatMap(s => [R1, R2, R3, R4].map(y => ({s, w: 0.92, y, o: SASH(2)}))),
        ],
      },
      {
        s: [6.5, 9.2],
        bands: [[3.35, C.plinth], [99, C.red]],
        wins: [
          {s: 7.85, w: 1.35, y: DG, o: DOOR()},
          ...[7.25, 8.45].flatMap(s => [R1, R2, R3, R4].map(y => ({s, w: 0.90, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      longBand(tools, F, 0, 9.2, 14.35, 14.75, 0.20, C.stone);
      // Horizontal sandstone speklagen courses across red-brick right house
      for (const y of [4.8, 7.9, 10.9, 13.4]) longBand(tools, F, 6.5, 9.2, y, y + 0.16, 0.05, C.stone);
    },
  };

  // West side street Tweede Rozendwarsstraat w01-249 (25.4 m)
  const fW01: Front = {
    tag: 'w01-249',
    a: [-12.97, 12.49],
    b: [-22.07, -11.22],
    n: norm2(-0.9336, 0.3584),
    ownEdge: true,
    segs: [
      {
        s: [0, 12.5],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: [
          ...[1.6, 4.4, 7.2, 10.4].map(s => ({s, w: 1.95, y: RG, o: {depth: 0.20, edge: 0.08, frame: C.frame, cols: 2}})),
          ...[1.6, 3.6, 5.6, 7.6, 9.6, 11.4].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.12, y, o: SASH(2)}))),
        ],
      },
      {
        s: [12.5, 25.4],
        bands: [[3.45, C.stone], [99, C.charcoal]],
        wins: [
          ...[14.2, 17.0, 19.8, 23.0].map(s => ({s, w: 1.95, y: RG, o: {depth: 0.20, edge: 0.08, frame: C.frame, cols: 2}})),
          ...[14.0, 16.0, 18.0, 20.0, 22.0, 24.0].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.12, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => longBand(tools, F, 0, 25.4, 3.32, 3.62, 0.16, C.stone),
  };

  // Southwest & south fronts (w02-250, w06-159, w11-159)
  const fW02: Front = {
    tag: 'w02-250',
    a: [21.37, 27.55],
    b: [13.95, 7.16],
    n: norm2(-0.9397, 0.3420),
    ownEdge: true,
    segs: [
      {
        s: [0, 10.5],
        bands: [[3.40, C.stone], [99, C.brick]],
        wins: [1.8, 4.2, 6.6, 9.0].flatMap(s => [RG, R1, R2].map(y => ({s, w: 1.35, y, o: SASH(2)}))),
      },
      {
        s: [10.5, 21.7],
        bands: [[3.40, C.stone], [99, C.charcoal]],
        wins: [12.2, 14.8, 17.4, 19.8].flatMap(s => [RG, R1, R2].map(y => ({s, w: 1.35, y, o: SASH(2)}))),
      },
    ],
    extra: (tools, F) => longBand(tools, F, 0, 21.7, 3.30, 3.55, 0.14, C.stone),
  };

  const fW06: Front = {
    tag: 'w06-159',
    a: [31.08, 23.79],
    b: [21.56, 27.44],
    n: norm2(0.3584, 0.9336),
    ownEdge: true,
    segs: [{
      s: [0, 10.2],
      bands: [[3.55, C.stone], [99, C.red]],
      wins: [
        {s: 1.6, w: 1.15, y: DG, o: DOOR()},
        {s: 4.5, w: 3.10, y: RG, o: {depth: 0.22, edge: 0.08, frame: C.frame, cols: 3}},
        {s: 8.2, w: 2.20, y: RG, o: {depth: 0.20, edge: 0.08, frame: C.frame, cols: 2}},
        ...[1.6, 3.8, 6.2, 8.4].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.25, y, o: SASH(2)}))),
      ],
    }],
    extra: (tools, F) => longBand(tools, F, 0, 10.2, 3.45, 3.72, 0.16, C.stone),
  };

  const fW11: Front = {
    tag: 'w11-159',
    a: [17.89, 28.76],
    b: [12.38, 30.87],
    n: norm2(0.3584, 0.9336),
    ownEdge: true,
    segs: [{
      s: [0, 5.9],
      bands: [[3.45, C.stone], [99, C.charcoal]],
      wins: [
        {s: 1.35, w: 1.15, y: DG, o: DOOR()},
        {s: 3.95, w: 2.45, y: RG, o: {depth: 0.20, edge: 0.08, frame: C.frame, cols: 3}},
        ...[1.55, 3.95].flatMap(s => [R1, R2].map(y => ({s, w: 1.35, y, o: SASH(2)}))),
      ],
    }],
    extra: (tools, F) => longBand(tools, F, 0, 5.9, 3.35, 3.60, 0.14, C.stone),
  };

  // East Eerste Rozendwarsstraat fronts (w05-70, w07-69, w10-70, w12-339)
  const fW05: Front = {
    tag: 'w05-70',
    a: [-3.78, -19.29],
    b: [1.35, -5.20],
    n: norm2(0.9397, -0.3420),
    ownEdge: true,
    segs: [
      {
        s: [0, 8.5],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 1.55, w: 1.10, y: DG, o: DOOR(C.dark)},
          {s: 4.15, w: 2.10, y: RG, o: {depth: 0.20, edge: 0.08, frame: C.crimson, cols: 2}},
          {s: 6.75, w: 1.55, y: DG, o: DOOR(C.crimson)},
          ...[1.65, 4.15, 6.75].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.25, y, o: SASH(2)}))),
        ],
      },
      {
        s: [8.5, 15.0],
        bands: [[1.15, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 10.2, w: 1.20, y: DG, o: DOOR(C.dark)},
          {s: 12.8, w: 1.95, y: RG, o: SASH(2)},
          ...[10.2, 12.8].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.25, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      longBand(tools, F, 0, 8.5, 3.25, 3.45, 0.14, C.stone);
      for (const y of [4.8, 7.8]) longBand(tools, F, 0, 8.5, y, y + 0.14, 0.04, C.stone);
    },
  };

  const fW07: Front = {
    tag: 'w07-69',
    a: [16.65, -3.99],
    b: [20.05, 4.88],
    n: norm2(0.9336, -0.3584),
    ownEdge: true,
    segs: [{
      s: [0, 9.5],
      bands: [[3.55, C.stone], [99, C.brick]],
      wins: [
        {s: 2.0, w: 2.20, y: RG, o: {depth: 0.20, edge: 0.08, frame: C.frame, cols: 2}},
        {s: 5.0, w: 1.25, y: DG, o: DOOR(C.dark)},
        {s: 7.7, w: 2.20, y: RG, o: {depth: 0.20, edge: 0.08, frame: C.frame, cols: 2}},
      ],
    }],
    extra: (tools, F) => longBand(tools, F, 0, 9.5, 3.45, 3.72, 0.16, C.stone),
  };

  const fW10: Front = {
    tag: 'w10-70',
    a: [2.28, 4.40],
    b: [4.61, 10.79],
    n: norm2(0.9397, -0.3420),
    ownEdge: true,
    segs: [{
      s: [0, 6.8],
      bands: [[3.35, C.stone], [99, C.brick]],
      wins: [
        {s: 2.2, w: 2.15, y: RG, o: {depth: 0.20, edge: 0.08, frame: C.dark, cols: 2}},
        {s: 5.0, w: 1.55, y: DG, o: DOOR(C.dark)},
        ...[2.2, 5.0].flatMap(s => [R1, R2].map(y => ({s, w: 1.25, y, o: SASH(2)}))),
      ],
    }],
    extra: (tools, F) => longBand(tools, F, 0, 6.8, 3.25, 3.50, 0.14, C.stone),
  };

  const fW12: Front = {
    tag: 'w12-339',
    a: [12.37, -2.30],
    b: [16.67, -3.95],
    n: norm2(-0.3584, -0.9336),
    ownEdge: true,
    segs: [{
      s: [0, 4.6],
      bands: [[99, C.brick]],
      wins: [
        {s: 1.55, w: 1.05, y: DG, o: DOOR(C.crimson)},
        {s: 3.10, w: 1.05, y: DG, o: DOOR(C.crimson)},
      ],
    }],
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.len < 4.0 || w.yt - w.yb < 3.5 || (w.cx > -16.5 && w.cx < 12 && w.cz > -10 && w.cz < 16);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const baseWall: Col = w.cx < -8 ? C.brick : C.red;
    // Bloemgracht 87's court side: its third row stood three quarters behind the next wall (openings gate)
    const courtSide = w.n[0] < -0.9 && w.cx > -3 && w.len > 9;
    return {
      bands: [[99, baseWall]],
      rows: [R1, R2, ...(w.yt > 12.2 && !courtSide ? [R3] : [])].map(y => ({y, pitch: 2.7, w: 1.00, o: {...SASH(2), depth: 0.10}})),
    };
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fW03, fW08, fW01, fW02, fW06, fW11, fW05, fW07, fW10, fW12],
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
    shellWallFor: s => {
      const xs = s.rings[0].map(p => p[0]);
      const cx = xs.reduce((a, v) => a + v, 0) / xs.length;
      return cx < -8 && cx > -16 ? C.charcoal : C.brick;
    },
    zoned: zoneForWall,
    plain: isPlain,
  });

  // Roof dormer over 1628 shop (s ~ 7.7 on w03-341; low pand 10 roof rises from 7.2 m eaves to 10.99 m)
  resetFaces();
  const f3: Frame = {origin: fW03.a, tangent: norm2(fW03.b[0] - fW03.a[0], fW03.b[1] - fW03.a[1]), n: fW03.n};
  stripDormer(b, {f: f3, len: 18.7}, {
    t0: 6.75, t1: 8.65, y0: 7.50, y1: 8.85,
    out: -0.55, depth: 1.45, wall: C.stone, cap: C.flatRoof,
    lights: [{s: 7.7, w: 1.20, y: [7.70, 8.65], o: {depth: 0.08, edge: 0.05, frame: C.frame, cols: 2}}],
  });
  flushFaces(b);
}
