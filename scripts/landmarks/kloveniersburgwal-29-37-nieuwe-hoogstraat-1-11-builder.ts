import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './kloveniersburgwal-29-37-nieuwe-hoogstraat-1-11-footprints.json';
import {
  bayRow,
  C,
  defaultZuiderkerkZone,
  DOOR,
  drawBalconyAt,
  drawCorniceAt,
  drawPilastersAt,
  drawPortalAt,
  drawSpeklagenAt,
  drawStoopAt,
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
 * Kloveniersburgwal 29-37 & Nieuwe Hoogstraat 1-11 (9 pands):
 * - Kloveniersburgwal 29 (1662 Rijksmonument 2976): grand 17th-c. canal house with carved sandstone
 *   door portal, stoop, festoon reliefs (`w06-302`), and fluted sandstone pilasters along the north
 *   flank (`w07-26`).
 * - Kloveniersburgwal 31-37 brown brick canal houses & #37 / Nieuwe Hoogstraat 1 corner shopfront.
 * - Nieuwe Hoogstraat 1-11 mix of pilastered stone shopfronts and 1980s grey-brick red-framed
 *   apartment bays with projecting balconies (`w01-116`, `w03-112`).
 */
export function buildKloveniersburgwal2937NieuweHoogstraat111(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // West Kloveniersburgwal canal front (#37 South -> #29 North)
  const fKlov: Front = {
    tag: 'w06-302',
    a: [-19.64, 14.36],
    b: [-6.16, -8.28],
    n: norm2(-0.8591, -0.5117),
    ownEdge: true,
    segs: [
      // #37 corner (2578: s 0..4.24, y=19.4)
      shopSeg(0.10, 4.24, [[3.55, C.charcoal], [99, C.brick]], [R1, R2, R3], {
        nBays: 2, doorIdx: 1, shopCols: 2, shopBack: C.dark, winW: 0.90,
      }),
      // #35-#31 (2507 + 2510 + 1675: s 4.26..18.09, y=11.5..16.9)
      houseSeg(4.26, 9.31, [[1.35, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 2, doorIdx: 0, groundY: [1.15, 3.60], doorY: [0.30, 3.60], winW: 0.95,
      }),
      houseSeg(9.31, 18.09, [[1.35, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 4, doorIdx: 2, groundY: [1.15, 3.55], doorY: [0.30, 3.55], winW: 0.95,
      }),
      // #29 (2333: s 18.09..26.35, y=19.1..19.3): 1662 facade with basement plinth, tall cross-windows & portal
      {
        s: [18.09, 26.35],
        bands: [[1.65, C.stone], [99, C.brick]],
        wins: [
          {s: 24.80, w: 1.50, y: [0.55, 3.85], o: DOOR(C.dark)},
          {s: 19.80, w: 1.45, y: [1.75, 4.85], o: SASH(2)},
          {s: 22.30, w: 1.45, y: [1.75, 4.85], o: SASH(2)},
          ...bayRow(18.55, 25.90, 3, [[5.70, 8.15], [9.00, 11.15], [12.00, 13.75]], {margin: 0.50, winW: 1.20}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fKlov);
      drawPortalAt(tools, F, 24.80, 0.55, 3.95, 1.85, C.stone, fl(24.80));
      drawStoopAt(tools, F, 24.80, 1.15, 1.15, 1.05, true, fl(24.80));
      drawSpeklagenAt(tools, F, 18.30, 26.15, [5.20, 8.55], C.stone, fl(22.0));
      drawCorniceAt(tools, F, 18.25, 26.20, 14.10, 15.05, C.stone, 5, undefined, fl(22.0));
      drawCorniceAt(tools, F, 9.65, 17.75, 7.80, 8.35, C.stone, 4, undefined, fl(13.5));
    },
  };

  // Kloveniersburgwal 29 NE stone-pilastered alley flank (w07-26)
  const fKlov29N: Front = {
    tag: 'w07-26',
    a: [-5.87, -8.39],
    b: [15.01, 2.64],
    n: norm2(0.4673, -0.8841),
    ownEdge: true,
    segs: [{
      s: [0.10, 23.60],
      bands: [[4.10, C.plinth], [99, C.stone]],
      wins: bayRow(0.75, 22.95, 7, [[1.35, 3.60], [5.15, 7.80], [8.65, 10.95]], {margin: 0.65, winW: 1.15}),
    }],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fKlov29N);
      drawPilastersAt(tools, F, [1.2, 4.4, 7.6, 10.8, 14.0, 17.2, 20.4, 23.1], 4.10, 11.40, 0.42, C.stone, fl(12.0), 0.16);
      drawCorniceAt(tools, F, 0.25, 23.45, 11.40, 12.30, C.stone, 8, undefined, fl(12.0));
    },
  };

  // South Nieuwe Hoogstraat streetfront (#11 East -> #1 West)
  const fSouth: Front = {
    tag: 'w01-116',
    a: [14.16, 31.24],
    b: [-18.74, 17.02],
    n: norm2(-0.3966, 0.9180),
    ownEdge: true,
    segs: [
      // #11-#9 (2330 + 2329: s 0..12.93, y=15.5): 1980s grey brick + red window frames & balconies
      {
        s: [0.10, 12.93],
        bands: [[3.55, C.plinth], [99, C.plinth]],
        wins: [
          {s: 3.20, w: 3.40, y: [0.20, 2.95], o: SHOP(3, C.dark)},
          {s: 9.60, w: 3.40, y: [0.20, 2.95], o: SHOP(3, C.dark)},
          ...bayRow(0.55, 12.50, 4, [R1, R2, R3], {margin: 0.45, winW: 1.25, frame: C.red}),
        ],
      },
      // #7-#5 (2511 + 2509: s 13.65..24.86, y=13.2..15.9): dark & stone shopfronts + brick
      shopSeg(13.65, 18.83, [[3.55, C.stone], [99, C.brick]], [R1, R2], {
        nBays: 2, doorIdx: 1, shopCols: 2, shopBack: C.dark, winW: 0.95,
      }),
      shopSeg(18.83, 24.86, [[3.55, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, shopCols: 2, shopBack: C.red, winW: 0.95,
      }),
      // #3-#1 corner (2578: s 25.32..31.68 & 32.33..35.84, y=14.1..19.4): black shopfront + brick upper
      shopSeg(25.35, 31.60, [[3.55, C.charcoal], [99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 2, shopCols: 2, shopBack: C.dark, winW: 0.95,
      }),
      houseSeg(32.40, 35.75, [[3.55, C.charcoal], [99, C.brick]], [R1, R2], {
        nBays: 2, doorIdx: 0, groundY: [0.85, 3.05], doorY: [0.25, 3.05], winW: 0.90,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fSouth);
      drawBalconyAt(tools, F, 3.20, 4.10, 3.10, 0.85, C.stone, C.dark, fl(3.2));
      drawBalconyAt(tools, F, 9.60, 7.20, 3.10, 0.85, C.stone, C.dark, fl(9.6));
      drawCorniceAt(tools, F, 13.80, 24.70, 10.40, 11.05, C.stone, 4, undefined, fl(19.0));
      drawCorniceAt(tools, F, 25.50, 31.50, 10.40, 11.05, C.stone, 3, undefined, fl(28.5));
    },
  };

  // East Zandstraat/alley wing (w03-112: 2511 grey brick + red-framed windows)
  const fEast: Front = {
    tag: 'w03-112',
    a: [9.27, 8.38],
    b: [2.11, 26.11],
    n: norm2(0.9273, 0.3743),
    ownEdge: true,
    segs: [{
      s: [7.08, 19.10],
      bands: [[3.55, C.plinth], [99, C.plinth]],
      wins: [
        {s: 12.50, w: 3.40, y: [0.20, 2.95], o: SHOP(3, C.dark)},
        ...bayRow(7.50, 18.70, 4, [R1, R2], {margin: 0.45, winW: 1.15, frame: C.red}),
      ],
    }],
  };

  // North courtyard face (bear 26)
  const fNorthCourt: Front = {
    tag: 'w07-26',
    a: [-9.72, -0.86],
    b: [9.27, 8.38],
    n: norm2(0.4376, -0.8992),
    ownEdge: true,
    segs: [{
      s: [8.74, 21.10],
      bands: [[1.10, C.plinth], [99, C.brick]],
      wins: bayRow(9.10, 20.60, 4, [RG, R1, R2], {margin: 0.55, winW: 0.95}),
    }],
  };

  const {isPlain, zoneForWall} = defaultZuiderkerkZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fKlov, fKlov29N, fSouth, fEast, fNorthCourt]),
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
