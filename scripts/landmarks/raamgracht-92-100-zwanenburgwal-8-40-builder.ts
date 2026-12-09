import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './raamgracht-92-100-zwanenburgwal-8-40-footprints.json';
import {
  C,
  defaultCanalZone,
  DOOR,
  drawArchPortalAt,
  drawCorniceAt,
  drawJulietRailAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  R4,
  R5,
  RG,
  RIBBON,
  safeBayRow,
  SASH,
  SHOP,
  type MultiPandSrc,
} from './af08-south-kit';

/**
 * Raamgracht 92-100 & Zwanenburgwal 8-40 (8 panden):
 * Zwanenburgwal stone-plinth artist studio arches with red arched portals and warm ochre/brick
 * upper storeys, Raamgracht 92-100 modern apartment corner, and the Verversstraat 8-12 overpass bridge.
 */
export function buildRaamgracht92100Zwanenburgwal840(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // SE Zwanenburgwal 8-40 quay (w01-124 + w03-124, 40.13 m)
  const fZwan: Front = {
    tag: 'w01-124',
    a: [-11.71, 37.36],
    b: [10.68, 4.05],
    n: norm2(0.8300, 0.5578),
    ownEdge: true,
    segs: [
      // South end (p5, s=0..11.35, yt=19.2..22.2): stone studio plinth + warm ochre upper
      {
        s: [0, 11.35],
        bands: [[3.55, C.plinth], [99, C.tile]],
        wins: [
          {s: 3.10, w: 2.35, y: [0.20, 2.95], o: DOOR(C.red)},
          {s: 8.20, w: 2.35, y: [0.20, 2.95], o: DOOR(C.red)},
          ...safeBayRow(0.4, 11.1, 4, [R1, R2, R3, R4, R5], 19.10, {margin: 0.45, winW: 1.15, sashCols: 2}),
        ],
      },
      // Mid (p4, p3, s=11.35..22.58, yt=12.1..15.3): brown brick residential
      {
        s: [11.35, 22.58],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: [
          {s: 13.80, w: 1.10, y: [0.20, 2.85], o: DOOR(C.dark)},
          {s: 18.20, w: 3.10, y: [0.25, 2.85], o: SHOP(3)},
          ...safeBayRow(11.6, 22.3, 4, [R1, R2, R3], 12.10, {margin: 0.50, winW: 1.05, sashCols: 2}),
        ],
      },
      // North (p2, p1, p0, s=23.39..40.13, yt=14.2..19.0): stone/brick corner
      {
        s: [23.39, 40.13],
        bands: [[0.75, C.plinth], [99, C.brick]],
        wins: [
          {s: 26.5, w: 1.25, y: [0.20, 2.85], o: DOOR(C.dark)},
          {s: 31.5, w: 2.40, y: [0.25, 2.85], o: SHOP(2)},
          {s: 36.8, w: 1.25, y: [0.20, 2.85], o: DOOR(C.dark)},
          ...safeBayRow(23.6, 39.9, 6, [R1, R2, R3, R4], 14.15, {margin: 0.55, winW: 1.10, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fz = frontOutFn(src, fZwan);
      drawArchPortalAt(tools, F, 3.10, 0.10, 3.25, 2.80, C.plinth, fz(3.10));
      drawArchPortalAt(tools, F, 8.20, 0.10, 3.25, 2.80, C.plinth, fz(8.20));
      drawJulietRailAt(tools, F, 25.0, 4.10, 1.25, C.charcoal, fz(25.0));
      drawJulietRailAt(tools, F, 29.0, 4.10, 1.25, C.charcoal, fz(29.0));
      drawCorniceAt(tools, F, 23.5, 40.0, 13.85, 14.30, C.stone, 0, undefined, fz(31.7));
    },
  };

  // NW Verversstraat west wing (w02-304, 41.15 m)
  const fVerversWest: Front = {
    tag: 'w02-304',
    a: [-7.91, -9.80],
    b: [-30.99, 24.27],
    n: norm2(-0.8278, -0.5610),
    ownEdge: true,
    segs: [
      {
        s: [0, 18.59],
        bands: [[0.85, C.plinth], [99, C.stone]],
        wins: [
          {s: 2.60, w: 2.15, y: [0.20, 2.85], o: DOOR(C.red)},
          {s: 9.20, w: 2.15, y: [0.20, 2.85], o: DOOR(C.red)},
          {s: 15.80, w: 1.15, y: [0.20, 2.80], o: DOOR(C.dark)},
          ...safeBayRow(0.4, 18.2, 6, [R1, R2], 8.90, {margin: 0.50, winW: 1.35, sashO: RIBBON(2, 1)}),
        ],
      },
      {
        s: [19.62, 41.15],
        bands: [[0.75, C.plinth], [99, C.stone]],
        wins: [
          {s: 22.0, w: 1.85, y: [0.20, 2.75], o: DOOR(C.red)},
          {s: 27.5, w: 1.85, y: [0.20, 2.75], o: DOOR(C.red)},
          ...safeBayRow(19.8, 37.2, 6, [R1], 7.05, {margin: 0.45, winW: 1.25, sashO: RIBBON(2, 1)}),
        ],
      },
    ],
  };

  // NW Verversstraat inner east wall (w04-305 + w09-304, 30.98 m)
  const fVerversEast: Front = {
    tag: 'w04-305',
    a: [1.21, -5.22],
    b: [-16.13, 20.45],
    n: norm2(-0.8286, -0.5598),
    ownEdge: true,
    segs: [
      {
        s: [4.90, 12.05],
        bands: [[0.75, C.plinth], [99, C.stone]],
        wins: [
          {s: 6.80, w: 1.90, y: [0.20, 2.75], o: DOOR(C.red)},
          ...safeBayRow(5.05, 11.95, 2, [R1, R2, R3], 12.10, {margin: 0.40, winW: 1.35, sashO: RIBBON(2, 1)}),
        ],
      },
      {
        s: [19.91, 25.30],
        bands: [[0.75, C.plinth], [99, C.stone]],
        wins: [
          {s: 22.8, w: 1.80, y: [0.20, 2.75], o: DOOR(C.red)},
          ...safeBayRow(20.0, 25.2, 2, [R1, R2, R3], 12.60, {margin: 0.40, winW: 1.15, sashCols: 2}),
        ],
      },
    ],
  };

  // NE Raamgracht / north end (w05-38, 23.17 m)
  const fNorth: Front = {
    tag: 'w05-38',
    a: [3.45, 14.81],
    b: [-15.50, 1.47],
    n: norm2(0.5753, -0.8180),
    ownEdge: true,
    segs: [
      {
        s: [0, 23.17],
        bands: [[0.75, C.plinth], [99, C.brick]],
        wins: [
          {s: 5.5, w: 1.85, y: [0.20, 2.85], o: DOOR(C.dark)},
          {s: 16.5, w: 1.85, y: [0.20, 2.85], o: DOOR(C.dark)},
          ...safeBayRow(0.5, 13.0, 4, [R1, R2, R3, R4], 14.00, {margin: 0.50, winW: 1.15, sashCols: 2}),
          ...safeBayRow(13.5, 22.8, 3, [R1], 8.80, {margin: 0.50, winW: 1.15, sashCols: 2}),
        ],
      },
    ],
  };

  // SW 182767 south courtyard / Verversstraat bridge face (w08-214 + w11-208)
  const fBridgeSouth: Front = {
    tag: 'w08-214',
    a: [-43.04, 15.52],
    b: [-12.03, 37.55],
    n: norm2(-0.5790, 0.8153),
    ownEdge: true,
    segs: [
      {
        s: [14.85, 38.03],
        bands: [[99, C.stone]],
        wins: [
          ...safeBayRow(18.8, 37.5, 6, [R1, R2, R3, R4], 17.50, {margin: 0.55, winW: 1.35, sashO: RIBBON(2, 1)}),
        ],
      },
    ],
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.stone);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fZwan, fVerversWest, fVerversEast, fNorth, fBridgeSouth],
    wall: C.stone,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 99,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
  // Seal vertical pand-junction slit at NE corner seam (covers u=0.25 & u=0.75)
  b.add(new T.BoxGeometry(0.90, 0.06, 1.00), C.brick, 0.90, 3.97, -4.82, 0);
  b.add(new T.BoxGeometry(0.90, 0.06, 1.00), C.brick, 0.90, 11.92, -4.82, 0);
}
