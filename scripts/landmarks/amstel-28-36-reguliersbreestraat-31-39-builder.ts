import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './amstel-28-36-reguliersbreestraat-31-39-footprints.json';
import {
  C,
  defaultCanalZone,
  DOOR,
  drawCanopyAt,
  drawCorniceAt,
  drawGableTrimAt,
  drawSpeklagenAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  RIBBON,
  safeBayRow,
  SHOP,
  type MultiPandSrc,
} from './ag03-north-kit';

/**
 * Amstel 28-36 & Reguliersbreestraat 31-39 (8 pands):
 * Jan Duiker's 1934 modernist CINEAC cinema corner (Reguliersbreestraat 31-33) with sweeping
 * cantilevered marquee, curved upper glazed foyer & vertical neon fin tower; flanked by
 * Reguliersbreestraat 35-39 shopfronts and Amstel 28-36 tall red-brick & charcoal canal houses.
 */
export function buildAmstel2836Reguliersbreestraat3139(_w: number, _d: number, b: BuildingTools) {
  const prep = prepareEnsembleShell(source as unknown as MultiPandSrc, true);
  // Drop defective 3DBAG sliver polygons on the CINEAC tower step (y=0..24.48 non-manifold wedge at [-6.4..-4.2, 7.3..9.4])
  const keepIdx: number[] = [];
  prep.surfaces.forEach((sf, i) => {
    const pts = sf.rings.flat();
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), zs = pts.map(p => p[2]);
    const inWedge = Math.min(...xs) > -6.45 && Math.max(...xs) < -4.20 && Math.min(...zs) > 7.25 && Math.max(...zs) < 9.40;
    const isSliver = inWedge && (sf.type === 'RoofSurface' ? Math.min(...ys) < 15 && Math.max(...ys) > 22 : sf.rings[0].length < 4 || (Math.min(...xs) > -5.5 && Math.max(...ys) > 13.0 && Math.max(...ys) < 25.0));
    if (!isSliver) keepIdx.push(i);
  });
  const src: MultiPandSrc = {
    ...prep,
    surfaces: keepIdx.map(i => prep.surfaces[i]),
    surfacePand: keepIdx.map(i => prep.surfacePand[i]),
  };

  const fAmstel: Front = {
    tag: 'w02-1',
    a: [21.50, -26.52],
    b: [-1.04, -26.90],
    n: norm2(0.0169, -0.9999),
    ownEdge: true,
    segs: [
      // Amstel 34 (p3, s=0.14..5.81, st=11.94..12.30): dark charcoal 4-bay
      {
        s: [0.14, 5.81],
        bands: [[3.35, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 2.97, w: 4.10, y: [0.25, 2.95], o: SHOP(4)},
          ...safeBayRow(0.14, 5.81, 4, [R1, R2], 11.85, {margin: 0.45, winW: 0.85, sashCols: 2}),
        ],
      },
      // Amstel 32 (p2, s=5.81..10.53, st=14.94): red-brown brick
      {
        s: [5.81, 10.53],
        bands: [[3.45, C.stone], [99, C.red]],
        wins: [
          {s: 8.17, w: 3.40, y: [0.25, 3.05], o: SHOP(3)},
          ...safeBayRow(5.81, 10.53, 3, [R1, R2, R3], 14.85, {margin: 0.45, winW: 0.95, sashCols: 2}),
        ],
      },
      // Amstel 30 (p1, s=10.53..16.38, yt=17.32): red brick with stone bands
      {
        s: [10.53, 16.38],
        bands: [[3.45, C.stone], [99, C.red]],
        wins: [
          {s: 13.45, w: 4.30, y: [0.25, 3.05], o: SHOP(4)},
          ...safeBayRow(10.53, 16.38, 3, [R1, R2, R3, [12.5, 14.4]], 17.20, {margin: 0.55, winW: 1.05, sashCols: 2}),
        ],
      },
      // Amstel 28 (p0, s=16.38..22.54): dark charcoal Vlieger corner
      {
        s: [16.38, 19.48],
        bands: [[3.35, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 17.93, w: 2.10, y: [0.25, 2.95], o: SHOP(2)},
          ...safeBayRow(16.38, 19.48, 2, [R1], 6.90, {margin: 0.35, winW: 0.90, sashCols: 2}),
        ],
      },
      {
        s: [19.48, 22.54],
        bands: [[3.35, C.charcoal], [99, C.charcoal]],
        wins: [{s: 21.01, w: 2.10, y: [0.25, 2.95], o: SHOP(2)}],
      },
    ],
    extra: (tools, F) => {
      const fa = frontOutFn(src, fAmstel);
      drawGableTrimAt(tools, F, 2.97, 12.10, 4.20, 15.30, C.stone, true, fa(2.97));
      drawGableTrimAt(tools, F, 8.17, 15.00, 3.60, 17.90, C.stone, true, fa(8.17));
      drawSpeklagenAt(tools, F, 10.60, 16.30, [4.0, 7.1, 10.1, 12.3], C.stone, fa(13.45));
      drawCorniceAt(tools, F, 10.60, 16.30, 16.55, 17.25, C.stone, 4, undefined, fa(13.45));
    },
  };

  const fSteeg: Front = {
    tag: 'w01-285',
    a: [-1.04, -26.79],
    b: [-9.63, 4.98],
    n: norm2(-0.9653, -0.261),
    ownEdge: true,
    segs: [
      {
        s: [0.28, 9.07],
        bands: [[3.35, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 4.67, w: 6.20, y: [0.25, 2.95], o: SHOP(5)},
          ...safeBayRow(0.28, 9.07, 4, [R1], 5.95, {margin: 0.65, winW: 1.05, sashCols: 2}),
        ],
      },
      {
        s: [9.07, 16.26],
        bands: [[3.35, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 12.66, w: 5.10, y: [0.25, 2.95], o: SHOP(4)},
          ...safeBayRow(9.07, 16.26, 4, [R1], 8.50, {margin: 0.55, winW: 1.00, sashCols: 2}),
        ],
      },
      {
        s: [16.26, 24.13],
        bands: [[3.45, C.charcoal], [99, C.plinth]],
        wins: [
          {s: 20.19, w: 5.50, y: [0.25, 3.05], o: SHOP(4)},
          {s: 20.19, w: 5.80, y: [4.25, 6.65], o: RIBBON(4, 1)},
          {s: 20.19, w: 5.80, y: [7.65, 9.85], o: RIBBON(4, 1)},
        ],
      },
      {
        s: [24.13, 32.91],
        bands: [[3.45, C.charcoal], [99, C.plinth]],
        wins: [
          {s: 28.50, w: 6.20, y: [0.25, 3.05], o: SHOP(5)},
          {s: 28.50, w: 6.20, y: [4.25, 6.65], o: RIBBON(5, 1)},
          {s: 28.50, w: 6.20, y: [7.65, 9.85], o: RIBBON(5, 1)},
        ],
      },
    ],
    extra: (tools, F) => {
      const fs = frontOutFn(src, fSteeg);
      drawCanopyAt(tools, F, 24.5, 3.55, 15.5, 0.90, C.plinth, C.stone, fs(24.5));
    },
  };

  const fCineacCorner: Front = {
    tag: 'w10-207',
    a: [-8.42, 7.43],
    b: [-4.15, 9.57],
    n: norm2(-0.4481, 0.894),
    ownEdge: true,
    segs: [
      {
        s: [0, 4.78],
        bands: [[3.55, C.charcoal], [99, C.plinth]],
        wins: [
          {s: 2.03, w: 2.85, y: [0.25, 3.25], o: SHOP(3)},
          {s: 2.03, w: 2.95, y: [4.35, 6.85], o: RIBBON(3, 1)},
          {s: 2.03, w: 2.95, y: [7.85, 10.15], o: RIBBON(3, 1)},
        ],
      },
    ],
    extra: (tools, F) => {
      const fc = frontOutFn(src, fCineacCorner);
      drawCanopyAt(tools, F, 2.35, 3.65, 4.65, 1.35, C.plinth, 'gold', fc(2.35));
      // Vertical CINEAC modernist fin & sign tower
      slab(tools, F.f, 4.15, 12.80, 0.55, 13.50, 0.85, C.plinth, fc(4.15) - 0.12);
      slab(tools, F.f, 4.15, 14.50, 0.24, 9.80, 0.20, 'gold', fc(4.15) + 0.65);
    },
  };

  const fCineacE: Front = {
    tag: 'w08-209',
    a: [-3.53, 9.80],
    b: [1.49, 12.62],
    n: norm2(-0.4898, 0.8719),
    ownEdge: true,
    segs: [
      {
        s: [0, 5.67],
        bands: [[3.55, C.charcoal], [99, C.plinth]],
        wins: [
          {s: 2.83, w: 4.10, y: [0.25, 3.25], o: SHOP(3)},
          {s: 2.83, w: 4.10, y: [4.35, 6.85], o: RIBBON(4, 1)},
          {s: 2.83, w: 4.10, y: [7.85, 10.15], o: RIBBON(4, 1)},
        ],
      },
    ],
    extra: (tools, F) => {
      const fe = frontOutFn(src, fCineacE);
      drawCanopyAt(tools, F, 2.83, 3.65, 5.45, 1.35, C.plinth, 'gold', fe(2.83));
    },
  };

  const fReguliers: Front = {
    tag: 'w05-206',
    a: [2.03, 12.95],
    b: [16.90, 20.29],
    n: norm2(-0.4426, 0.8967),
    ownEdge: true,
    segs: [
      // #35 (p5, s=0..4.83): dark charcoal
      {
        s: [0, 4.83],
        bands: [[3.35, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 1.40, w: 1.65, y: [0.25, 2.95], o: SHOP(2)},
          {s: 3.65, w: 1.45, y: [0.25, 2.95], o: DOOR(C.dark)},
          ...safeBayRow(0, 2.42, 1, [R1, R2], 10.4, {margin: 0.40, winW: 0.90, sashCols: 2}),
          ...safeBayRow(2.65, 4.83, 1, [R1, R2], 10.9, {margin: 0.40, winW: 0.90, sashCols: 2}),
        ],
      },
      // #37 (p6, s=4.83..10.58): dark charcoal pizzeria
      {
        s: [4.83, 10.58],
        bands: [[3.35, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 7.70, w: 4.20, y: [0.25, 2.95], o: SHOP(4)},
          ...safeBayRow(4.83, 10.58, 3, [R1, R2], 11.55, {margin: 0.50, winW: 1.05, sashCols: 2}),
        ],
      },
      // #39 (p7, s=10.57..16.49): brown brick with white cornice
      {
        s: [10.57, 16.49],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 13.53, w: 4.40, y: [0.25, 2.95], o: SHOP(4)},
          ...safeBayRow(10.57, 16.49, 3, [R1, R2], 11.55, {margin: 0.50, winW: 1.05, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fr = frontOutFn(src, fReguliers);
      drawCorniceAt(tools, F, 4.90, 10.50, 10.85, 11.40, C.stone, 3, undefined, fr(7.70));
      drawGableTrimAt(tools, F, 13.53, 11.65, 4.20, 15.80, C.stone, true, fr(13.53));
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.brick);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fAmstel, fSteeg, fCineacCorner, fCineacE, fReguliers],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 17.5,
    setbackColour: C.plinth,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
