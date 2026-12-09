import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './kloveniersburgwal-1-21-sint-antoniesbreestraat-2-14-footprints.json';
import {
  bayRow,
  C,
  defaultZuiderkerkZone,
  DOOR,
  drawAwningAt,
  drawCorniceAt,
  drawGablePeakAt,
  drawPilastersAt,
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
 * Kloveniersburgwal 1-21 & Sint Antoniesbreestraat 2-14 (13 pands):
 * - West Kloveniersburgwal canal stretch (#21-#1: brick & charcoal 19th-c. houses with arched
 *   keystones, white oak doorway #19 `w07-209`, and black-brick Vishandel TEL shopfront + dark
 *   awning at #7-#9 `w01-300` / `w08-293`).
 * - North Nieuwmarkt 1876 Oriental Co. landmark (`2587`, Rijksmonument 2968): rounded corners,
 *   red-and-cream Chinese shopfront fascia, pilasters, balustrade cornice & central pediment (`w04-22`).
 * - Sint Antoniesbreestraat 2-14 shopfronts and brick canal houses (`w03-209`, `w05-85`, `w06-95`).
 */
export function buildKloveniersburgwal121SintAntoniesbreestraat214(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // West Kloveniersburgwal canal front (#21 South -> #1 / Nieuwmarkt North)
  const fKlov: Front = {
    tag: 'w01-300',
    a: [-37.49, 36.68],
    b: [-10.09, -10.91],
    n: norm2(-0.8666, -0.4990),
    ownEdge: true,
    segs: [
      // #21-#19 (2776 + 1680: s 0..12.62, y=12.5..15.3): brick & #19 white shop/oak door
      houseSeg(0.10, 6.32, [[3.25, C.plinth], [99, C.red]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, groundY: [0.95, 3.25], doorY: [0.25, 3.25], winW: 0.95,
      }),
      shopSeg(6.32, 12.62, [[3.55, C.stone], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, shopCols: 2, shopBack: C.walnut, winW: 0.95,
      }),
      // #17-#15 (1679 + 2777: s 12.76..23.03, y=13.8..17.2)
      houseSeg(12.76, 23.03, [[1.25, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 4, doorIdx: 1, groundY: [1.05, 3.45], doorY: [0.25, 3.45], winW: 1.00,
      }),
      // #9-#7 Vishandel TEL (2584 + 2585: s 28.71..37.61, y=14.8..15.3): charcoal brick & stone arches
      shopSeg(28.71, 37.61, [[3.55, C.charcoal], [99, C.charcoal]], [R1, R2, R3], {
        nBays: 4, doorIdx: 0, shopCols: 3, shopBack: C.dark, winW: 1.00,
      }),
      // #5-#1 corner (2586 + 2587: s 37.61..54.92, y=15.2..15.5): charcoal + white keystone arches & corner shop
      shopSeg(37.61, 42.31, [[3.55, C.stone], [99, C.charcoal]], [R1, R2, R3], {
        nBays: 2, doorIdx: 0, shopCols: 2, shopBack: C.dark, winW: 0.95,
      }),
      shopSeg(42.31, 54.92, [[3.65, C.stone], [99, C.charcoal]], [R1, R2, R3], {
        nBays: 4, doorIdx: 1, shopCols: 3, shopBack: C.red, winW: 1.05,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fKlov);
      drawStoopAt(tools, F, 11.40, 0.85, 1.00, 0.90, true, fl(11.4));
      drawAwningAt(tools, F, 33.10, 3.30, 5.20, 1.45, C.flatRoof, fl(33.1));
      drawCorniceAt(tools, F, 0.45, 22.65, 12.15, 12.90, C.stone, 6, undefined, fl(11.5));
      drawCorniceAt(tools, F, 28.85, 54.75, 12.15, 12.95, C.stone, 8, undefined, fl(41.5));
    },
  };

  // East Nieuwmarkt 1876 Oriental Co. monumental facade (w04-22: RM 2968)
  const fNieuwmarkt: Front = {
    tag: 'w04-22',
    a: [7.01, -4.09],
    b: [5.80, 14.41],
    n: norm2(0.9979, 0.0651),
    ownEdge: true,
    segs: [{
      s: [0.10, 10.46],
      bands: [[3.65, C.stone], [99, C.brick]],
      wins: [
        {s: 5.25, w: 1.85, y: [0.20, 3.15], o: DOOR(C.red)},
        {s: 2.20, w: 2.40, y: [0.55, 3.15], o: SHOP(2, C.red)},
        {s: 8.30, w: 2.40, y: [0.55, 3.15], o: SHOP(2, C.red)},
        ...bayRow(0.60, 10.00, 5, [R1, R2, R3], {margin: 0.40, winW: 0.95, sashCols: 2}),
      ],
    }],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fNieuwmarkt);
      drawPilastersAt(tools, F, [3.70, 6.80], 3.65, 12.20, 0.34, C.stone, fl(5.25), 0.16);
      drawCorniceAt(tools, F, 0.25, 10.30, 12.20, 13.10, C.stone, 5, undefined, fl(5.25));
      drawGablePeakAt(tools, F, 5.25, 13.10, 4.20, 1.85, C.stone, fl(5.25));
    },
  };

  // South Sint Antoniesbreestraat / alley returns (w03-209: 2776)
  const fSouthA: Front = {
    tag: 'w03-209',
    a: [-17.91, 47.71],
    b: [-37.58, 36.63],
    n: norm2(-0.4907, 0.8713),
    ownEdge: true,
    segs: [
      shopSeg(0.15, 3.75, [[3.55, C.stone], [99, C.brick]], [R1, R2, R3], {
        nBays: 2, doorIdx: 0, shopCols: 2, shopBack: C.dark, winW: 0.90,
      }),
      {
        s: [7.15, 22.40],
        bands: [[1.10, C.plinth], [99, C.brick]],
        wins: bayRow(7.60, 22.00, 5, [RG, R1, R2], {margin: 0.55, winW: 1.00}),
      },
    ],
  };

  const fSouthB: Front = {
    tag: 'w05-85',
    a: [5.88, 34.69],
    b: [-26.01, 16.71],
    n: norm2(-0.4912, 0.8711),
    ownEdge: true,
    segs: [
      shopSeg(0.10, 14.04, [[3.55, C.charcoal], [99, C.brick]], [R1, R2, R3], {
        nBays: 5, doorIdx: 1, shopCols: 3, shopBack: C.dark, winW: 1.00,
      }),
      {
        s: [25.77, 36.55],
        bands: [[1.10, C.plinth], [99, C.brick]],
        wins: bayRow(26.15, 36.15, 4, [RG, R1, R2], {margin: 0.55, winW: 0.95}),
      },
    ],
  };

  // North courtyard / alley wing (1679 + 1680, split cleanly around s=10.94..12.01 gap)
  const fNorth: Front = {
    tag: 'w06-95',
    a: [-31.15, 25.79],
    b: [-12.94, 36.26],
    n: norm2(0.4984, -0.8670),
    ownEdge: true,
    segs: [
      {
        s: [0.15, 10.85],
        bands: [[1.10, C.plinth], [99, C.brick]],
        wins: bayRow(0.55, 10.45, 3, [RG, R1, R2], {margin: 0.55, winW: 0.95}),
      },
      {
        s: [12.10, 20.90],
        bands: [[1.10, C.plinth], [99, C.brick]],
        wins: bayRow(12.50, 20.50, 3, [RG, R1], {margin: 0.55, winW: 0.95}),
      },
    ],
  };

  // East curved courtyard/wall (w02-113)
  const fEastC: Front = {
    tag: 'w02-113',
    a: [1.99, 10.90],
    b: [-3.02, 22.90],
    n: norm2(0.9229, 0.3851),
    ownEdge: true,
    segs: [{
      s: [0.10, 6.40],
      bands: [[1.10, C.plinth], [99, C.stone]],
      wins: bayRow(0.45, 6.05, 2, [RG, R1], {margin: 0.45, winW: 1.05}),
    }],
  };

  const {isPlain, zoneForWall} = defaultZuiderkerkZone(src, {
    extraPlain: w => Math.hypot(w.cx - (-14.2), w.cz - 39.2) < 4.5,
  });
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fKlov, fNieuwmarkt, fSouthA, fSouthB, fNorth, fEastC]),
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
