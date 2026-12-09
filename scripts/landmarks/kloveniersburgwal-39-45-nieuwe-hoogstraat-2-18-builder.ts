import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './kloveniersburgwal-39-45-nieuwe-hoogstraat-2-18-footprints.json';
import {
  bayRow,
  C,
  defaultZuiderkerkZone,
  DOOR,
  drawBalconyAt,
  drawCorniceAt,
  drawOrielAt,
  drawSpeklagenAt,
  frontOutFn,
  houseSeg,
  norm2,
  orientFronts,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  RG,
  SASH,
  SHOP,
  shopSeg,
  type MultiPandSrc,
} from './af08-north-kit';

/**
 * Kloveniersburgwal 39-45 & Nieuwe Hoogstraat 2-18 (14 pands):
 * - Kloveniersburgwal 39-45 (1892 Neo-Renaissance corner winkel-woonhuis with corner oriel & #41-#45 brick canal houses)
 * - Nieuwe Hoogstraat 2-18 historic merchant shopfront strip (#2 blue timber, #4-6 gallery timber facade, #8-10 red-door & Stach shopfronts, #12-16 dark navy Mood Indigo shop + concrete 1980s corner with red bay windows at #18)
 * - Zanddwarsstraat / alley return (#26 dark charcoal shopfront + modern red-framed wing).
 */
export function buildKloveniersburgwal3945NieuweHoogstraat218(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // West Kloveniersburgwal canal front (#45 -> #39 corner)
  const fKlov: Front = {
    tag: 'w06-298',
    a: [-15.42, 17.99],
    b: [-3.71, -2.45],
    n: norm2(-0.8677, -0.4971),
    ownEdge: true,
    segs: [
      // #45 (1625: s 0..6.28, y=15.8..16.0)
      houseSeg(0.10, 6.28, [[3.30, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, groundY: [0.35, 3.05], doorY: [0.25, 3.05], winW: 0.92, sashCols: 2,
      }),
      // #43 (5016: s 6.31..12.71, y=17.1)
      shopSeg(6.31, 12.71, [[3.35, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, shopCols: 2, shopBack: C.dark, winW: 0.95,
      }),
      // #41 (5017: s 12.71..18.94, y=17.3)
      shopSeg(12.71, 18.94, [[3.35, C.stone], [99, C.red]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, shopCols: 2, shopBack: C.dark, winW: 0.95,
      }),
      // #39 corner (1637: s 18.95..22.60, y=16.8): 1892 blue timber corner shopfront & brick upper
      houseSeg(19.05, 22.60, [[3.65, C.flatRoof], [99, C.brick]], [R1, R2], {
        nBays: 2, doorIdx: 0, groundY: [0.85, 3.05], doorY: [0.20, 3.05], winW: 0.90,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fKlov);
      drawSpeklagenAt(tools, F, 12.85, 23.40, [4.00, 7.15, 9.95], C.stone, fl(18.0));
      drawCorniceAt(tools, F, 0.20, 12.60, 12.05, 12.80, C.stone, 4, undefined, fl(6.3));
      drawCorniceAt(tools, F, 12.85, 23.40, 12.15, 13.00, C.stone, 4, undefined, fl(18.0));
      drawOrielAt(tools, F, 23.15, 4.35, 9.75, 1.45, 0.70, C.stone, C.flatRoof, fl(23.15));
    },
  };

  // North Nieuwe Hoogstraat streetfront (#2 West -> #18 East)
  const fNHoog: Front = {
    tag: 'w05-22',
    a: [-2.37, -2.62],
    b: [47.14, 20.25],
    n: norm2(0.4193, -0.9079),
    ownEdge: true,
    segs: [
      // #2-#4 (1637: s 4.10..11.45, y=14.5..16.9): walnut gallery shopfront inside main straight wall
      {
        s: [4.10, 11.45],
        bands: [[3.65, C.walnut], [99, C.brick]],
        wins: [
          {s: 6.40, w: 1.05, y: [0.20, 2.95], o: DOOR(C.dark)},
          {s: 9.20, w: 3.10, y: [0.20, 2.95], o: SHOP(2, C.dark)},
          ...bayRow(4.40, 11.15, 3, [R1, R2, R3], {margin: 0.45, winW: 1.00}),
        ],
      },
      // #6 (2503: s 12.88..17.13, y=14.65): brown timber shop + brown brick
      houseSeg(13.00, 17.00, [[3.45, C.walnut], [99, C.brick]], [R1, R2], {
        nBays: 2, doorIdx: 0, groundY: [0.85, 3.05], doorY: [0.20, 3.05], winW: 0.85,
      }),
      // #8 (2325: s 17.25..21.35, y=14.65): white timber house/shop with upper windows
      {
        s: [17.25, 21.35],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: bayRow(17.55, 21.05, 2, [R1, R2], {margin: 0.45, winW: 0.90}),
      },
      // #10 (2324: s 21.49..26.80, y=16.21): black shopfront + brick upper
      shopSeg(21.49, 26.80, [[3.55, C.charcoal], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, shopCols: 2, shopBack: C.dark, winW: 0.90,
      }),
      // #12 (2323: s 26.83..31.59, y=13.78): dark brick + shopfront
      shopSeg(26.83, 31.59, [[3.45, C.stone], [99, C.red]], [R1, R2, R3], {
        nBays: 2, doorIdx: 1, shopCols: 2, shopBack: C.dark, winW: 0.92,
      }),
      // #14-#16 (2579: s 31.59..47.40, y=12.8..13.6): Mood Indigo navy shop + 1980s grey brick ribbon bays
      shopSeg(31.59, 38.80, [[3.55, C.charcoal], [99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 0, shopCols: 3, shopBack: C.dark, winW: 0.95,
      }),
      shopSeg(38.80, 47.40, [[3.55, C.plinth], [99, C.plinth]], [R1, R2], {
        nBays: 4, doorIdx: 3, shopCols: 3, shopBack: C.dark, winW: 1.05,
      }),
      // #18 corner (2320: s 47.40..54.53, y=13.4..14.9): red-framed curved shopfront & grey brick upper
      {
        s: [47.40, 54.53],
        bands: [[3.65, C.red], [99, C.plinth]],
        wins: [
          {s: 49.00, w: 1.15, y: [0.20, 2.95], o: DOOR(C.dark)},
          {s: 52.00, w: 3.10, y: [0.25, 2.95], o: SHOP(3, C.dark)},
          ...bayRow(47.80, 54.10, 3, [R1, R2], {margin: 0.45, winW: 1.10, frame: C.red}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fNHoog);
      drawSpeklagenAt(tools, F, 4.20, 11.30, [4.00, 7.15, 10.05], C.stone, fl(7.5));
      drawCorniceAt(tools, F, 4.20, 11.30, 11.40, 12.10, C.stone, 4, undefined, fl(7.5));
      drawCorniceAt(tools, F, 13.20, 16.95, 10.15, 10.80, C.stone, 2, undefined, fl(15.0));
      drawCorniceAt(tools, F, 32.00, 38.50, 11.85, 12.50, C.stone, 3, undefined, fl(35.0));
      drawBalconyAt(tools, F, 51.00, 4.10, 3.60, 0.90, C.red, C.dark, fl(51.0));
    },
  };

  // East Zanddwarsstraat flank (#18 return + #26)
  const fZandD: Front = {
    tag: 'w03-118',
    a: [48.15, 18.66],
    b: [35.57, 39.00],
    n: norm2(0.8503, 0.5262),
    ownEdge: true,
    segs: [
      // #18 side wing (2320: s 0..12.40, y=10.61): concrete brick + red ribbon balconies
      {
        s: [0.10, 12.40],
        bands: [[3.55, C.plinth], [99, C.plinth]],
        wins: [
          {s: 3.50, w: 3.20, y: [0.25, 2.95], o: SHOP(3, C.dark)},
          {s: 8.80, w: 3.20, y: [0.25, 2.95], o: SHOP(3, C.dark)},
          ...bayRow(0.50, 12.00, 4, [R1, R2], {margin: 0.45, winW: 1.15, frame: C.red}),
        ],
      },
      // 2579 + 1557 + 1558 (s 12.40..23.92, y=12.8..14.05): brick & dark charcoal #26 shopfront
      shopSeg(12.40, 23.92, [[3.55, C.charcoal], [99, C.brick]], [R1, R2], {
        nBays: 4, doorIdx: 1, shopCols: 2, shopBack: C.dark, winW: 0.95,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fZandD);
      drawBalconyAt(tools, F, 4.20, 4.10, 2.80, 0.85, C.stone, C.dark, fl(4.2));
      drawBalconyAt(tools, F, 9.20, 7.20, 2.80, 0.85, C.stone, C.dark, fl(9.2));
      drawCorniceAt(tools, F, 12.80, 23.55, 10.45, 11.10, C.stone, 4, undefined, fl(18.0));
    },
  };

  // South courtyard / alley wing (w01-202)
  const fSouth: Front = {
    tag: 'w01-202',
    a: [31.36, 44.80],
    b: [-16.48, 17.39],
    n: norm2(-0.4971, 0.8677),
    ownEdge: true,
    segs: [
      {
        s: [18.15, 25.49],
        bands: [[3.40, C.stone], [99, C.brick]],
        wins: bayRow(18.50, 25.10, 3, [RG, R1, R2], {margin: 0.45, winW: 0.95}),
      },
      {
        s: [25.49, 55.14],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: [
          {s: 43.20, w: 1.05, y: [0.20, 2.85], o: DOOR(C.dark)},
          {s: 46.80, w: 1.85, y: [0.20, 2.85], o: DOOR(C.dark)},
          ...bayRow(26.00, 54.50, 8, [R1, R2, R3], {margin: 0.65, winW: 1.05}),
        ],
      },
    ],
  };

  // Inner courtyard N wall (w01-202 courtyard)
  const fCourtN: Front = {
    tag: 'w01-202',
    a: [-12.30, 12.54],
    b: [28.79, 28.78],
    n: norm2(0.3676, -0.9300),
    ownEdge: true,
    segs: [
      {
        s: [0.20, 16.20],
        bands: [[1.10, C.plinth], [99, C.brick]],
        wins: bayRow(0.80, 15.60, 4, [RG, R1, R2], {margin: 0.65, winW: 0.95}),
      },
      {
        s: [20.60, 36.80],
        bands: [[1.10, C.plinth], [99, C.brick]],
        wins: bayRow(21.10, 36.20, 4, [RG, R1, R2], {margin: 0.65, winW: 0.95}),
      },
    ],
  };

  const {isPlain, zoneForWall} = defaultZuiderkerkZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fKlov, fNHoog, fZandD, fSouth, fCourtN]),
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
