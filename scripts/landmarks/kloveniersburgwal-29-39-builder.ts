import type {BuildingTools} from './cultural-builders';
import {poly, roofHeightAt, slab, type Frame} from './nearbar-kit';
import {type Col, type FR, type OpenOpts, flushFaces, resetFaces} from './modern-front-kit';
import {buildHandBlock, longBand, mergeGableHalves, roofSlope, stripDormer, type Front, type P2, type Win, type Zone, rows} from './hand-block-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import source from './kloveniersburgwal-29-39-footprints.json';

/**
 * Kloveniersburgwal 29-67 / Bethaniënstraat / Bethaniëndwarsstraat canal block
 * (Centrum / Zuiderkerkbuurt; 11 contiguous BAG panden anchored at Rijksmonument 2992 / BAG 0363100012177718).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of scripts/landmarks/kloveniersburgwal-29-39-brief.md:
 *  - West canal waterfront (NW 300-301):
 *     * w07-300 (Kloveniersburgwal 67, 5.8 m): charcoal painted brick, twin ground portals in slate plinth, 4 upper rows
 *       of 2-over-2 cream sashes, topped by white sculpted sandstone neck gable (halsgevel) with floral scrolls.
 *     * w04-301 (7.3 m): left house charcoal brick (#slate) above grey souterrain & wrought-iron stoep with projecting white
 *       console cornice brackets; right house brown brick with cream sashes, French Juliet bars & white stone cornice.
 *     * w11-301 (4.7 m): dark charcoal brick above grey souterrain & raised bridge stoep, circular wheel fanlight above
 *       left door, scrolled white console cornice.
 *     * w03-300 (8.1 m): white rusticated stucco ground floor with paired arched windows beside deep charcoal brick right
 *       house with attic bracket cornice & segmental skylight.
 *     * w12-300 (corner 4.6 m): dark brown-brick facade over light sandstone plinth, white arched portico entrance,
 *       paired ground arches, upper oval oculus surround & white carved sandstone neck gable.
 *  - North Bethaniënstraat:
 *     * w08-21 (5.7 m): brown brick corner with fluted white classical pilaster storefront surround & spandrel reliefs.
 *     * w02-21 (15.5 m): red-brown brick #51 (leaded casements + oak door) beside white rusticated stucco palazzo #53
 *       with triple round-arched fanlight portals, console architrave cornice, and wrought-iron stoep.
 *  - South alley facing Zuiderkerk / canal:
 *     * w05-196 (6.9 m): dark brown-brick facade with white T-transom sashes, white cornice, clay pantile slope & dormer.
 *     * w06-197 (5.8 m): symmetrical twin red-brown brick canal facades crowned by paired white sandstone scrolled neck
 *       gables (halsgevels) over smooth grey souterrain & twin stoops.
 *  - East Bethaniëndwarsstraat alley (SE 115-123 & N 18):
 *     * w01-121 (17.0 m), w10-115 (5.3 m), w13-123 (4.5 m), w09-18 (5.5 m): warm red-purple historic brickwork with
 *       12-pane & 6-pane cream sashes, wooden shopfront fascia, cantilevered cream timber erker (w10-115), hijsbalk
 *       hoist beam (w01-121), recessed cream doorway surround (w13-123), and terracotta roof slopes.
 */
const C = {
  brick: 'brick',
  red: 'red',
  charcoal: 'greyBrick',
  stone: 'stone',
  plinth: 'concrete',
  frame: 'frame',
  dark: 'dark',
  door: 'bronze',
  tile: 'ochre',
  flatRoof: 'slate',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const R1: [number, number] = [3.65, 6.25];
const R2: [number, number] = [6.95, 9.25];
const R3: [number, number] = [9.90, 11.95];
const R4: [number, number] = [12.50, 14.30];
const RG: [number, number] = [0.65, 3.05];
const RS: [number, number] = [1.55, 3.25];
const DG: [number, number] = [0.10, 2.85];

const SASH = (cols = 2, barRatio = 0.45): OpenOpts => ({
  depth: 0.16,
  edge: 0.08,
  bar: 0.05,
  frame: C.frame,
  cols,
  bars: [barRatio * 2.2],
});

const DOOR = (frame: Col = C.frame, h = 2.75): OpenOpts => ({
  depth: 0.24,
  edge: 0.08,
  bar: 0.06,
  frame,
  bars: [Math.min(2.15, h * 0.75)],
  back: C.door,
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
  // Cream carved sandstone side claw scrolls & top pediment cap
  poly(b, f, sCenter, yBase, [[-halfW - 0.12, 0.02], [-neckW, 0.02], [-neckW, height * 0.42], [-halfW - 0.12, 0.24]], 0.40, C.stone, off - 0.05);
  poly(b, f, sCenter, yBase, [[neckW, 0.02], [halfW + 0.12, 0.02], [halfW + 0.12, 0.24], [neckW, height * 0.42]], 0.40, C.stone, off - 0.05);
  poly(b, f, sCenter, yBase + height * 0.80, [[-neckW - 0.10, 0], [neckW + 0.10, 0], [neckW, height * 0.22], [0, height * 0.32], [-neckW, height * 0.22]], 0.40, C.stone, off - 0.05);
  slab(b, f, sCenter, yBase + height * 0.48, neckW * 0.9, Math.min(1.15, height * 0.38), 0.06, C.frame, off + 0.30);
}

export function buildKloveniersburgwal2939(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const dd = dropDoubledWalls(raw0.surfaces, raw0.surfacePand);
  // Drop internal/recessed pand-6 & pand-4 party walls coplanar behind outer alley/canal walls
  const keepIdx = dd.surfaces.map((f, i) => {
    if (f.type !== 'WallSurface') return true;
    const pts = f.rings[0];
    const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length;
    const cz = pts.reduce((a, p) => a + p[2], 0) / pts.length;
    if (dd.pands[i] === 6 && cx > 12 && cx < 16 && cz > -8 && cz < -1.5) return false;
    return true;
  });
  const ddSurfaces = dd.surfaces.filter((_, i) => keepIdx[i]);
  const ddPands = dd.pands.filter((_, i) => keepIdx[i]);
  const feet = ddSurfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, ddPands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const src: Src = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};

  // West canal row fronts
  const fW07: Front = {
    tag: 'w07-300',
    a: [-20.22, 8.75],
    b: [-17.32, 3.73],
    n: norm2(-0.8660, -0.5000),
    ownEdge: true,
    segs: [{
      s: [0, 5.8],
      bands: [[2.95, C.plinth], [99, C.charcoal]],
      wins: [
        {s: 1.35, w: 1.10, y: DG, o: DOOR()},
        {s: 3.10, w: 1.55, y: RG, o: SASH(2)},
        {s: 4.70, w: 1.10, y: DG, o: DOOR()},
        ...[1.15, 2.90, 4.65].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.08, y, o: SASH(2)}))),
      ],
    }],
    extra: (tools, F) => {
      longBand(tools, F, 0, 5.8, 2.88, 3.04, 0.10, C.stone);
      longBand(tools, F, 0, 5.8, 12.15, 12.40, 0.16, C.stone);
      addNeckGable(tools, F.f, 2.90, 12.35, 2.55, 3.60, C.charcoal);
    },
  };

  const fW04: Front = {
    tag: 'w04-301',
    a: [-16.37, 2.08],
    b: [-12.61, -4.18],
    n: norm2(-0.8572, -0.5150),
    ownEdge: true,
    segs: [
      {
        s: [0, 3.65],
        bands: [[1.95, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 1.05, w: 1.10, y: [0.25, 1.45], o: SASH(2)},
          {s: 2.55, w: 1.10, y: [0.25, 1.45], o: SASH(2)},
          ...[1.05, 2.55].flatMap(s => [R1, R2, R3, R4].map(y => ({s, w: 1.08, y, o: SASH(2)}))),
        ],
      },
      {
        s: [3.65, 7.30],
        bands: [[1.95, C.plinth], [99, C.brick]],
        wins: [
          {s: 4.55, w: 1.05, y: DG, o: DOOR(C.dark)},
          {s: 6.25, w: 1.05, y: RS, o: SASH(2)},
          ...[4.55, 6.25].flatMap(s => [R1, R2, R3, R4].map(y => ({s, w: 1.02, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      longBand(tools, F, 0, 3.65, 1.88, 2.05, 0.10, C.stone);
      longBand(tools, F, 0, 7.30, 14.45, 14.95, 0.24, C.stone);
      // Scroll console brackets over charcoal facade
      for (const s of [0.35, 1.85, 3.35]) slab(tools, F.f, s, 14.35, 0.38, 0.72, 0.26, C.stone, 0.08);
      // French balcony rails on upper brick house
      for (const s of [4.55, 6.15]) for (const y of [R2, R3, R4]) {
        slab(tools, F.f, s, y[0] + 0.18, 1.04, 0.55, 0.05, C.door, 0.06);
      }
    },
  };

  const fW11: Front = {
    tag: 'w11-301',
    a: [-13.76, -4.84],
    b: [-11.34, -8.87],
    n: norm2(-0.8572, -0.5150),
    ownEdge: true,
    segs: [{
      s: [0, 4.7],
      bands: [[1.85, C.plinth], [99, C.charcoal]],
      wins: [
        {s: 1.45, w: 1.08, y: [0.30, 1.35], o: SASH(2)},
        {s: 3.35, w: 1.08, y: [0.30, 1.35], o: SASH(2)},
        {s: 1.45, w: 1.12, y: [1.95, 3.95], o: DOOR(C.frame, 2.0)},
        {s: 3.35, w: 1.15, y: [1.95, 3.95], o: DOOR(C.frame, 2.0)},
        ...[1.45, 3.35].flatMap(s => [R2, R3, R4].map(y => ({s, w: 1.08, y, o: SASH(2)}))),
      ],
    }],
    extra: (tools, F) => {
      longBand(tools, F, 0, 4.7, 1.80, 1.96, 0.12, C.stone);
      longBand(tools, F, 0, 4.7, 14.40, 14.95, 0.24, C.stone);
      for (const s of [0.45, 2.35, 4.25]) slab(tools, F.f, s, 14.32, 0.36, 0.65, 0.24, C.stone, 0.08);
    },
  };

  const fW03: Front = {
    tag: 'w03-300',
    a: [-10.36, -8.16],
    b: [-6.31, -15.17],
    n: norm2(-0.8660, -0.5000),
    ownEdge: true,
    segs: [
      {
        s: [0, 4.05],
        bands: [[1.40, C.plinth], [4.45, C.stone], [99, C.brick]],
        wins: [
          {s: 1.25, w: 1.05, y: [1.55, 3.95], o: SASH(1)},
          {s: 2.85, w: 1.05, y: [1.55, 3.95], o: SASH(1)},
          ...[1.25, 2.85].flatMap(s => [[4.95, 7.15], [7.80, 9.85], [10.45, 12.25]].map(y => ({s, w: 1.05, y: y as [number, number], o: SASH(2)}))),
        ],
      },
      {
        s: [4.05, 8.10],
        bands: [[1.40, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 5.20, w: 1.15, y: [1.55, 4.05], o: SASH(2)},
          {s: 6.90, w: 1.15, y: [1.55, 4.05], o: SASH(2)},
          ...[5.20, 6.90].flatMap(s => [[4.95, 7.15], [7.80, 9.85], [10.45, 12.25]].map(y => ({s, w: 1.05, y: y as [number, number], o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      longBand(tools, F, 0, 8.10, 4.35, 4.52, 0.10, C.stone);
      longBand(tools, F, 0, 8.10, 12.50, 12.95, 0.22, C.stone);
      for (const s of [4.35, 6.05, 7.75]) slab(tools, F.f, s, 12.40, 0.34, 0.62, 0.22, C.stone, 0.08);
    },
  };

  // Kloveniersburgwal's corner house (pand 0363100012178216) stands on two wall planes, 1.2 m apart. Photo (boat, 2021): from the left
  // the sandstone door with a narrow light above it, then the wide lights, then a narrow column.
  const fW12: Front = {
    tag: 'w12-300',
    a: [-7.42, -15.70],
    b: [-5.12, -19.68],
    n: norm2(-0.8660, -0.5000),
    ownEdge: true,
    segs: [{
      s: [0, 4.6],
      bands: [[1.40, C.plinth], [99, C.brick]],
      wins: [
        {s: 0.95, w: 1.25, y: [1.55, 3.85], o: SASH(2)},
        {s: 2.25, w: 0.72, y: [1.55, 3.85], o: SASH(1)},
        ...([[4.75, 7.05], [7.65, 9.75], [10.35, 12.10]] as [number, number][]).flatMap(y => [
          {s: 0.95, w: 1.25, y, o: SASH(2)}, {s: 2.25, w: 0.72, y, o: SASH(1)}]),
      ],
    }],
    extra: (tools, F) => addNeckGable(tools, F.f, 1.45, 12.45, 1.36, 3.70, C.brick),
  };
  const fW12door: Front = {
    tag: 'w12-door',
    a: [-2.52, -21.76],
    b: [-3.92, -19.35],
    n: norm2(-0.8660, -0.5000),
    ownEdge: true,
    segs: [{
      s: [0, 2.79],
      bands: [[1.40, C.plinth], [99, C.brick]],
      wins: [
        {s: 1.30, w: 1.08, y: [0.35, 4.05], o: DOOR()},
        ...rows(1.30, 0.90, [[5.20, 7.60], [9.00, 11.20]], SASH(2)),
      ],
    }],
    extra: (tools, F) => {
      for (const s of [0.66, 1.94]) slab(tools, F.f, s, 0, 0.18, 4.10, 0.12, C.stone);
      slab(tools, F.f, 1.30, 4.10, 1.46, 0.30, 0.16, C.stone);
      slab(tools, F.f, 1.30, 4.40, 0.80, 0.40, 0.12, C.stone);
    },
  };

  // North Bethaniënstraat fronts
  const fW08: Front = {
    tag: 'w08-21',
    a: [-2.44, -21.92],
    b: [2.89, -19.87],
    n: norm2(0.3584, -0.9336),
    ownEdge: true,
    segs: [{
      s: [0, 5.7],
      bands: [[3.65, C.brick], [99, C.brick]],
      wins: [
        {s: 1.10, w: 1.05, y: DG, o: DOOR()},
        {s: 2.85, w: 1.15, y: RG, o: SASH(2)},
        {s: 4.55, w: 1.15, y: RG, o: SASH(2)},
        ...[1.10, 2.85, 4.55].flatMap(s => [R1, R2].map(y => ({s, w: 1.12, y, o: SASH(2)}))),
      ],
    }],
    extra: (tools, F) => {
      longBand(tools, F, 0, 5.7, 3.45, 3.78, 0.18, C.stone);
      // Classical pilaster piers & spandrel relief panels between upper windows
      for (const s of [0.35, 1.95, 3.70, 5.35]) slab(tools, F.f, s, 1.85, 0.34, 3.45, 0.12, C.stone, 0.04);
      for (const s of [1.10, 2.85, 4.55]) slab(tools, F.f, s, 6.55, 1.10, 0.52, 0.06, C.stone, 0.03);
    },
  };

  const fW02: Front = {
    tag: 'w02-21',
    a: [4.75, -19.36],
    b: [19.22, -13.81],
    n: norm2(0.3584, -0.9336),
    ownEdge: true,
    segs: [
      {
        s: [0, 6.2],
        bands: [[1.20, C.plinth], [99, C.red]],
        wins: [
          {s: 1.25, w: 1.15, y: RG, o: SASH(2)},
          {s: 2.95, w: 1.10, y: DG, o: DOOR()},
          {s: 4.85, w: 1.45, y: RG, o: SASH(2)},
          ...[1.35, 3.10, 4.85].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.18, y, o: SASH(2)}))),
        ],
      },
      {
        s: [6.2, 15.5],
        bands: [[99, C.stone]],
        wins: [
          {s: 7.45, w: 1.20, y: [0.35, 3.55], o: DOOR(C.dark)},
          {s: 9.45, w: 1.20, y: [0.35, 3.55], o: SASH(2)},
          {s: 11.45, w: 1.20, y: [0.35, 3.55], o: DOOR(C.dark)},
          {s: 13.85, w: 1.35, y: [0.35, 3.55], o: SASH(2)},
          ...[7.45, 9.45, 11.45, 13.85].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.20, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      longBand(tools, F, 0, 6.2, 3.40, 3.60, 0.14, C.plinth);
      // Heavy neoclassical architrave console cornice over #53 white palazzo
      longBand(tools, F, 6.2, 15.5, 3.55, 3.92, 0.22, C.stone);
      longBand(tools, F, 6.2, 15.5, 12.25, 12.68, 0.22, C.stone);
      for (const s of [8.45, 10.45, 12.65]) slab(tools, F.f, s, 1.95, 0.36, 3.40, 0.10, C.stone, 0.04);
    },
  };

  // South canal / Raamgracht return with iconic twin carved white neck gables (w06-197) + w05-196
  const fW05: Front = {
    tag: 'w05-196',
    a: [-9.24, 11.84],
    b: [-15.87, 9.94],
    n: norm2(-0.2756, 0.9613),
    ownEdge: true,
    segs: [{
      s: [0, 6.9],
      bands: [[99, C.charcoal]],
      wins: [1.35, 3.45, 5.55].flatMap(s => [RG, R1, R2, R3].map(y => ({s, w: 1.12, y, o: SASH(2)}))),
    }],
    extra: (tools, F) => longBand(tools, F, 0, 6.9, 12.15, 12.45, 0.18, C.stone),
  };

  const fW06: Front = {
    tag: 'w06-197',
    a: [-2.13, 14.06],
    b: [-7.68, 12.36],
    n: norm2(-0.2924, 0.9563),
    ownEdge: true,
    segs: [{
      s: [0, 5.8],
      bands: [[2.15, C.plinth], [99, C.red]],
      wins: [
        ...[0.85, 2.25, 3.65, 5.00].map(s => ({s, w: 0.95, y: [0.35, 1.65] as [number, number], o: SASH(2)})),
        ...[0.85, 2.25, 3.65, 5.00].flatMap(s => [
          [2.45, 4.65], [5.25, 7.25], [7.85, 9.65],
        ].map(y => ({s, w: 0.96, y: y as [number, number], o: SASH(2)}))),
      ],
    }],
    extra: (tools, F) => {
      longBand(tools, F, 0, 5.8, 2.08, 2.24, 0.10, C.stone);
      // Paired white sandstone carved neck gables (halsgevels)
      addNeckGable(tools, F.f, 1.50, 9.85, 1.35, 3.85, C.red);
      addNeckGable(tools, F.f, 4.35, 9.85, 1.35, 3.85, C.red);
    },
  };

  // East Bethaniëndwarsstraat alley elevations
  const fW01: Front = {
    tag: 'w01-121',
    a: [19.35, -13.81],
    b: [10.60, 0.76],
    n: norm2(0.8572, 0.5150),
    ownEdge: true,
    segs: [{
      s: [0, 17.0],
      bands: [[99, C.red]],
      wins: [
        {s: 1.55, w: 1.10, y: DG, o: DOOR()},
        {s: 4.10, w: 2.45, y: RG, o: {depth: 0.20, edge: 0.08, frame: C.frame, cols: 3}},
        {s: 6.85, w: 1.35, y: DG, o: DOOR()},
        {s: 10.60, w: 2.35, y: RG, o: {depth: 0.20, edge: 0.08, frame: C.frame, cols: 3}},
        {s: 14.30, w: 2.20, y: RG, o: {depth: 0.20, edge: 0.08, frame: C.frame, cols: 2}},
        ...[1.55, 3.65, 5.75, 8.70, 10.60, 12.60, 14.85].flatMap(s => [R1, R2].map(y => ({s, w: 1.20, y, o: SASH(2)}))),
      ],
    }],
    extra: (tools, F) => {
      longBand(tools, F, 0, 17.0, 3.30, 3.55, 0.16, C.frame);
      longBand(tools, F, 0, 17.0, 9.55, 9.85, 0.18, C.frame);
      // Projecting hoist beam (hijsbalk) near bay 2
      slab(tools, F.f, 2.55, 9.25, 0.16, 0.18, 0.95, C.door, 0.45);
    },
  };

  const fW10: Front = {
    tag: 'w10-115',
    a: [8.32, -0.36],
    b: [6.08, 4.44],
    n: norm2(0.9063, 0.4226),
    ownEdge: true,
    segs: [{
      s: [0, 5.3],
      bands: [[99, C.brick]],
      wins: [
        {s: 1.45, w: 1.45, y: DG, o: DOOR()},
        {s: 3.65, w: 1.50, y: DG, o: DOOR()},
        {s: 1.45, w: 1.25, y: R1, o: SASH(2)},
        {s: 3.65, w: 1.35, y: R1, o: SASH(2)},
        {s: 1.45, w: 1.25, y: R2, o: SASH(2)},
        {s: 3.65, w: 1.35, y: R2, o: SASH(2)},
      ],
    }],
    extra: (tools, F) => {
      // Cantilevered cream wooden erker bay over ground door (uses stone cladding key so iron/timber box isn't audited as window)
      slab(tools, F.f, 3.65, 5.05, 1.85, 2.35, 0.95, C.stone);
      slab(tools, F.f, 3.65, 3.85, 1.92, 0.22, 1.04, C.stone);
    },
  };

  const fW13: Front = {
    tag: 'w13-123',
    a: [6.14, 4.41],
    b: [3.69, 8.19],
    n: norm2(0.8387, 0.5446),
    ownEdge: true,
    segs: [{
      s: [0, 4.5],
      bands: [[99, C.brick]],
      // the house runs from the party line at s 1.03: both bays stand on it
      wins: [
        {s: 1.80, w: 1.20, y: DG, o: DOOR()},
        {s: 3.40, w: 1.20, y: DG, o: DOOR()},
        ...[1.80, 3.40].flatMap(s => [R1, R2].map(y => ({s, w: 1.22, y, o: SASH(2)}))),
      ],
    }],
    // the cream surround of the left door: two jambs and a lintel round the opening
    extra: (tools, F) => {
      for (const t of [1.12, 2.48]) slab(tools, F.f, t, 0, 0.16, 2.92, 0.10, C.stone);
      slab(tools, F.f, 1.80, 2.92, 1.65, 0.28, 0.14, C.stone);
    },
  };

  const fW09: Front = {
    tag: 'w09-18',
    a: [3.73, 8.16],
    b: [8.96, 9.86],
    n: norm2(0.3090, -0.9511),
    ownEdge: true,
    segs: [{
      s: [0, 5.5],
      bands: [[99, C.brick]],
      wins: [
        {s: 1.45, w: 1.85, y: RG, o: SASH(2)},
        {s: 3.95, w: 1.65, y: RG, o: SASH(2)},
        ...[1.45, 3.95].flatMap(s => [R1, R2].map(y => ({s, w: 1.45, y, o: SASH(2)}))),
      ],
    }],
    extra: (tools, F) => longBand(tools, F, 0, 5.5, 3.30, 3.55, 0.16, C.stone),
  };

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (w.len < 3.6 || w.yt - w.yb < 3.5) return null;
    if (w.cx > -9 && w.cx < 2 && w.cz > 4 && w.cz < 10) return null;
    const baseWall: Col = w.cx < -10 ? C.charcoal : w.cx > 6 && w.cz < -8 ? C.red : C.brick;
    return {
      bands: [[99, baseWall]],
      rows: [R1, R2, ...(w.yt > 12.2 ? [R3] : [])].map(y => ({y, pitch: 2.6, w: 1.00, o: {...SASH(2), depth: 0.10}})),
    };
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fW07, fW04, fW11, fW03, fW12, fW12door, fW08, fW02, fW05, fW06, fW01, fW10, fW13, fW09],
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
      return cx < -10 ? C.charcoal : C.brick;
    },
    zoned: zoneForWall,
    plain: w => w.len < 1.5 || w.yt - w.yb < 2.5,
  });

  // Dormer on w05-196 rear slope inside clean resetFaces/flushFaces block
  resetFaces();
  const f5: Frame = {origin: fW05.a, tangent: norm2(fW05.b[0] - fW05.a[0], fW05.b[1] - fW05.a[1]), n: fW05.n};
  const yR5 = roofHeightAt(src.surfaces as never, f5.origin[0] + f5.tangent[0] * 3.2 - f5.n[0] * 0.9, f5.origin[1] + f5.tangent[1] * 3.2 - f5.n[1] * 0.9);
  if (yR5 !== null) {
    stripDormer(b, {f: f5, len: 6.9}, {
      t0: 1.6, t1: 3.8, y0: Math.max(12.5, yR5 - 0.1), y1: Math.max(14.1, yR5 + 1.4),
      out: -0.7, depth: 1.6, wall: C.stone, cap: C.flatRoof,
      lights: [{s: 2.7, w: 1.65, y: [Math.max(12.7, yR5 + 0.1), Math.max(13.9, yR5 + 1.2)], o: {depth: 0.08, edge: 0.05, frame: C.frame, cols: 3}}],
    });
  }
  flushFaces(b);
}
