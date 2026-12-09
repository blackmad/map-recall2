import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './groenburgwal-1-23-raamgracht-58-74-footprints.json';
import {
  C,
  defaultCanalZone,
  DOOR,
  drawArchPortalAt,
  drawCorniceAt,
  drawGableTrimAt,
  drawJulietRailAt,
  drawShopfrontBaseAt,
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
 * Groenburgwal 1-23 & Raamgracht 58-74 (12 panden):
 * White-stuccoed Raamgracht 58-74 corner with arched carriage portals & oculus,
 * tall 1973 slate-grey Groenburgwal 7-11 block with arched stone entries & Juliet balconies,
 * and Groenburgwal 17-23 historic red/brown brick spout gables over white shopfronts.
 */
export function buildGroenburgwal123Raamgracht5874(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // NW Groenburgwal quay (w03-301 + w06-299, 68.26 m)
  const fGroen: Front = {
    tag: 'w03-301',
    a: [1.51, -13.90],
    b: [-33.41, 44.76],
    n: norm2(-0.8593, -0.5115),
    ownEdge: true,
    segs: [
      // #1-5 (p2, p1, p0, s=0..16.76): pale stucco corner over dark plinth
      {
        s: [0, 5.5],
        bands: [[3.05, C.charcoal], [99, C.stone]],
        wins: [
          {s: 2.6, w: 1.35, y: [0.25, 2.75], o: DOOR(C.dark)},
          ...safeBayRow(0.2, 5.3, 2, [R1], 7.80, {margin: 0.40, winW: 0.95, sashCols: 2}),
        ],
      },
      {
        s: [5.5, 11.0],
        bands: [[0.55, C.plinth], [99, C.stone]],
        wins: [
          {s: 7.5, w: 1.05, y: [0.25, 2.75], o: DOOR(C.dark)},
          ...safeBayRow(5.5, 11.0, 2, [R1, R2], 10.45, {margin: 0.45, winW: 0.95, sashCols: 2}),
        ],
      },
      {
        s: [11.0, 16.76],
        bands: [[0.55, C.plinth], [99, C.stone]],
        wins: [
          {s: 12.2, w: 0.95, y: [0.25, 2.75], o: DOOR(C.dark)},
          {s: 14.5, w: 1.85, y: [0.35, 2.85], o: SHOP(2)},
          ...safeBayRow(11.0, 16.76, 3, [R1, R2], 12.50, {margin: 0.45, winW: 0.95, sashCols: 2}),
        ],
      },
      // #7-11 (p6, p7, s=16.76..40.18, yt=19.9): 1973 slate-grey 6-storey block
      {
        s: [16.76, 40.18],
        bands: [[0.70, C.stone], [99, C.plinth]],
        wins: [
          {s: 20.0, w: 2.30, y: [0.20, 2.95], o: DOOR(C.red)},
          {s: 25.0, w: 2.30, y: [0.20, 2.95], o: DOOR(C.red)},
          {s: 31.2, w: 2.30, y: [0.20, 2.95], o: DOOR(C.red)},
          {s: 37.2, w: 2.30, y: [0.20, 2.95], o: DOOR(C.red)},
          ...[20.0, 25.0, 31.2, 37.2].map(s => ({s, w: 3.40, y: [3.80, 5.75] as [number, number], o: RIBBON(4, 1)})),
          ...safeBayRow(17.0, 40.0, 8, [[7.00, 9.15], [10.00, 12.10], [12.90, 15.00], [15.80, 17.85]], 19.75, {margin: 0.60, winW: 1.25, sashCols: 2}),
        ],
      },
      // #13-15 (p8, s=40.18..45.66, yt=13.0..15.3): cream stone townhouse
      {
        s: [40.18, 45.66],
        bands: [[0.65, C.plinth], [99, C.stone]],
        wins: [
          {s: 42.9, w: 1.50, y: [0.20, 2.85], o: DOOR(C.dark)},
          {s: 41.2, w: 0.90, y: RG, o: SASH(2)},
          {s: 44.6, w: 0.90, y: RG, o: SASH(2)},
          ...safeBayRow(40.18, 45.66, 2, [R1, R2, R3], 12.95, {margin: 0.55, winW: 1.10, sashCols: 2}),
        ],
      },
      // #17-19 (p9, s=45.66..57.34, stepTop=7.64..9.41): brown brick over charcoal shopfront
      {
        s: [45.66, 57.34],
        bands: [[3.15, C.charcoal], [99, C.brick]],
        wins: [
          {s: 47.2, w: 1.00, y: [0.20, 2.80], o: DOOR(C.dark)},
          {s: 50.6, w: 2.90, y: [0.25, 2.85], o: SHOP(3)},
          {s: 55.0, w: 2.60, y: [0.25, 2.85], o: SHOP(3)},
          ...safeBayRow(45.66, 57.34, 5, [R1], 7.55, {margin: 0.50, winW: 0.95, sashCols: 2}),
        ],
      },
      // #21 (p10, s=57.34..62.74, stepTop=8.95..10.99): red-brown brick spout gable
      {
        s: [57.34, 62.74],
        bands: [[3.20, C.stone], [99, C.red]],
        wins: [
          {s: 58.3, w: 0.90, y: [0.20, 2.80], o: DOOR(C.dark)},
          {s: 60.8, w: 2.60, y: [0.25, 2.85], o: SHOP(3)},
          ...safeBayRow(57.34, 62.74, 3, [R1, R2], 8.90, {margin: 0.45, winW: 0.90, sashCols: 2}),
        ],
      },
      // #23 (p11, s=62.74..68.26, yt=12.85): brown brick corner house
      {
        s: [62.74, 68.26],
        bands: [[3.20, C.stone], [99, C.brick]],
        wins: [
          {s: 63.7, w: 0.90, y: [0.20, 2.80], o: DOOR(C.dark)},
          {s: 66.2, w: 2.60, y: [0.25, 2.85], o: SHOP(3)},
          ...safeBayRow(62.74, 68.26, 3, [R1, R2, R3], 12.70, {margin: 0.45, winW: 0.90, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fo = frontOutFn(src, fGroen);
      // Stone arch portals and Juliet balcony rails on Groenburgwal 7-11
      for (const sp of [20.0, 25.0, 31.2, 37.2]) {
        drawArchPortalAt(tools, F, sp, 0.10, 3.30, 2.80, C.stone, fo(sp));
      }
      for (const sp of [18.5, 21.4, 24.3, 27.2, 30.1, 33.0, 35.9, 38.8]) {
        drawJulietRailAt(tools, F, sp, 7.05, 1.30, C.charcoal, fo(sp));
        drawJulietRailAt(tools, F, sp, 10.05, 1.30, C.charcoal, fo(sp));
      }
      drawCorniceAt(tools, F, 40.25, 45.55, 12.55, 13.00, C.stone, 3, undefined, fo(42.9));
      drawShopfrontBaseAt(tools, F, 45.75, 57.25, 3.20, C.stone, fo(51.5));
      drawShopfrontBaseAt(tools, F, 57.40, 62.65, 3.25, C.stone, fo(60.0));
      drawGableTrimAt(tools, F, 60.04, 8.95, 3.40, 12.35, C.stone, false, fo(60.04));
      drawShopfrontBaseAt(tools, F, 62.80, 68.18, 3.25, C.stone, fo(65.5));
      drawCorniceAt(tools, F, 62.80, 68.18, 12.30, 12.75, C.stone, 4, 65.5, fo(65.5));
    },
  };

  // N Raamgracht quay (w02-18, 30.39 m)
  const fRaam: Front = {
    tag: 'w02-18',
    a: [30.26, -5.01],
    b: [1.51, -14.89],
    n: norm2(0.3250, -0.9457),
    ownEdge: true,
    segs: [
      // #60-74 (p4, s=0..8.55, stepTop=13.31..18.27): white stuccoed 4-storey warehouse gable
      {
        s: [0, 8.55],
        bands: [[0.60, C.plinth], [99, C.stone]],
        wins: [
          {s: 4.25, w: 2.10, y: [0.20, 2.95], o: DOOR(C.red)},
          ...safeBayRow(0.3, 8.2, 3, [R1, R2, R3], 12.50, {margin: 0.45, winW: 1.05, sashCols: 2}),
        ],
      },
      // #58 (p3, s=8.55..19.39, yt=12.64): white stuccoed former factory with arched red portal
      {
        s: [8.55, 19.39],
        bands: [[0.65, C.plinth], [99, C.stone]],
        wins: [
          {s: 13.95, w: 2.50, y: [0.20, 3.00], o: DOOR(C.red)},
          {s: 10.35, w: 1.15, y: RG, o: SASH(2)},
          {s: 17.55, w: 1.15, y: RG, o: SASH(2)},
          ...safeBayRow(8.65, 19.25, 4, [R1, R2, R3], 12.40, {margin: 0.55, winW: 1.10, sashCols: 2}),
        ],
      },
      // Groenburgwal 1 corner (p2, s=19.39..30.39, stepTop=7.53): white stucco over dark timber shop base
      {
        s: [19.39, 30.39],
        bands: [[0.55, C.charcoal], [99, C.stone]],
        wins: [
          {s: 23.80, w: 1.00, y: [0.20, 2.85], o: DOOR(C.dark)},
          {s: 21.50, w: 2.10, y: [0.35, 2.85], o: SHOP(2)},
          {s: 21.10, w: 1.15, y: R1, o: SASH(3)},
          {s: 23.20, w: 1.15, y: R1, o: SASH(3)},
          {s: 28.60, w: 1.00, y: R1, o: SASH(2)},
        ],
      },
    ],
    extra: (tools, F) => {
      const fr = frontOutFn(src, fRaam);
      drawArchPortalAt(tools, F, 4.25, 0.10, 3.25, 2.60, C.stone, fr(4.25));
      drawArchPortalAt(tools, F, 13.95, 0.10, 3.30, 3.00, C.stone, fr(13.95));
      drawCorniceAt(tools, F, 8.65, 19.30, 12.10, 12.55, C.stone, 0, undefined, fr(13.95));
      // Round oculus detail on #1 wall
      slab(tools, F.f, 25.80, 5.15, 0.72, 0.72, 0.14, C.charcoal, fr(25.80) - 0.04);
      drawCorniceAt(tools, F, 19.45, 30.30, 7.10, 7.50, C.stone, 0, undefined, fr(24.9));
    },
  };

  // SE Verversstraat street front (w01-125, 66.41 m)
  const fVervers: Front = {
    tag: 'w01-125',
    a: [-7.17, 50.28],
    b: [30.68, -4.29],
    n: norm2(0.8217, 0.5700),
    ownEdge: true,
    segs: [
      {
        s: [0, 14.12],
        bands: [[99, C.brick]],
        wins: safeBayRow(0.3, 13.8, 4, [RG, R1], 8.20, {margin: 0.45, winW: 0.95, sashCols: 2}),
      },
      {
        s: [14.12, 20.06],
        bands: [[99, C.stone]],
        wins: safeBayRow(14.3, 19.9, 2, [RG, R1], 8.60, {margin: 0.45, winW: 0.95, sashCols: 2}),
      },
      {
        s: [33.33, 48.53],
        bands: [[3.25, C.brick], [99, C.stone]],
        wins: [
          {s: 40.5, w: 2.20, y: [0.20, 2.95], o: DOOR(C.red)},
          ...safeBayRow(33.5, 48.3, 5, [R1, R2, R3], 12.40, {margin: 0.55, winW: 1.15, sashCols: 2}),
        ],
      },
      {
        s: [48.53, 66.41],
        bands: [[0.55, C.plinth], [99, C.stone]],
        wins: [
          {s: 54.0, w: 1.40, y: [0.20, 2.85], o: DOOR(C.dark)},
          {s: 61.5, w: 1.40, y: [0.20, 2.85], o: DOOR(C.dark)},
          ...safeBayRow(48.7, 66.2, 6, [RG, R1, R2], 12.40, {margin: 0.55, winW: 1.05, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fv = frontOutFn(src, fVervers);
      drawArchPortalAt(tools, F, 40.5, 0.10, 3.25, 2.70, C.stone, fv(40.5));
      drawCorniceAt(tools, F, 48.6, 66.3, 12.05, 12.50, C.stone, 0, undefined, fv(57.0));
    },
  };

  // SW Groenburgwal 23 side alley (w04-209, 19.68 m)
  const fGroen23South: Front = {
    tag: 'w04-209',
    a: [-33.23, 45.19],
    b: [-16.23, 55.11],
    n: norm2(-0.5044, 0.8635),
    ownEdge: true,
    segs: [
      {
        s: [0, 19.68],
        bands: [[0.55, C.plinth], [99, C.brick]],
        wins: [
          {s: 2.5, w: 0.95, y: [0.20, 2.75], o: DOOR(C.dark)},
          ...safeBayRow(4.2, 10.0, 2, [RG, R1, R2], 12.55, {margin: 0.40, winW: 0.90, sashCols: 2}),
          ...safeBayRow(13.6, 19.4, 2, [RG, R1], 8.20, {margin: 0.40, winW: 0.85, sashCols: 2}),
        ],
      },
    ],
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.stone);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fGroen, fRaam, fVervers, fGroen23South],
    wall: C.stone,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 99,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.flatRoof : C.plinth),
    zoned: zoneForWall,
    plain: isPlain,
  });
  // Bridge penthouse underside junction at u=0.25 & u=0.75 of the 15.58 m roof edge
  b.add(new T.BoxGeometry(0.70, 0.08, 0.70), C.flatRoof, -9.79, 19.88, 12.26, 0);
  b.add(new T.BoxGeometry(0.70, 0.05, 0.70), C.flatRoof, -3.14, 19.75, 16.32, 0);
}
