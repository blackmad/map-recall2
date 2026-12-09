import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './tweede-weteringdwarsstraat-40-60-footprints.json';
import {
  bayRow,
  C,
  defaultWeteringZone,
  DOOR,
  drawCorniceAt,
  drawJulietRailAt,
  frontOutFn,
  houseSeg,
  norm2,
  orientFronts,
  prepareWeteringShell,
  R1,
  R2,
  RG_ST,
  RIBBON,
  SASH,
  SHOP,
  shopSeg,
  type MultiPandSrc,
} from './ah03-sw-kit';

/**
 * Tweede Weteringdwarsstraat 40-60 (9 pands):
 * - #40-44 (1929): tall brown-brick apartment/workshop block with grey stone plinth, double oak doors & multi-pane ribbons
 * - #46-48, #56-58 (1929): brown-brick townhouses with dark ground garage portals & Juliet balcony rails
 * - #50-52 (1762): historic 18th-c. brown-brick houses tucked between the 1929 infill
 * - #60 (1979): Rijksmonument brown-brick corner house with shopfront and east alley flank.
 */
export function buildTweedeWeteringdwarsstraat4060(_w: number, _d: number, b: BuildingTools) {
  const src = prepareWeteringShell(source as unknown as MultiPandSrc, true);

  // Entire north street front along Tweede Weteringdwarsstraat (#60 East -> #40 West)
  const fTweede: Front = {
    tag: 'w01-11',
    a: [33.58, 0.98],
    b: [-30.55, -12.05],
    n: norm2(0.1991, -0.9800),
    ownEdge: true,
    segs: [
      // #60 (175072, s 0..8.25, yt=8.65..10.90)
      houseSeg(0.00, 8.25, [[1.05, C.plinth], [99, C.brick]], [[3.95, 6.25]], {
        nBays: 3, doorIdx: 0, groundY: RG_ST, doorY: [0.20, 2.85], winW: 1.05,
      }),
      // #58 (167512, s 8.25..16.43, yt=13.19)
      {
        s: [8.25, 16.43],
        bands: [[3.15, C.charcoal], [99, C.brick]],
        wins: [
          {s: 10.15, w: 2.05, y: [0.15, 2.75], o: SHOP(2, C.dark)},
          {s: 12.60, w: 1.00, y: [0.20, 2.75], o: DOOR(C.dark)},
          {s: 14.80, w: 1.95, y: [0.15, 2.75], o: SHOP(2, C.dark)},
          ...bayRow(8.55, 16.15, 3, [R1, R2, [10.05, 11.75]], {margin: 0.45, winW: 1.15, sashO: RIBBON(2, 1)}),
        ],
      },
      // #56 (168281, s 16.43..24.51, yt=13.53)
      {
        s: [16.43, 24.51],
        bands: [[3.15, C.charcoal], [99, C.brick]],
        wins: [
          {s: 18.40, w: 2.05, y: [0.15, 2.75], o: SHOP(2, C.dark)},
          {s: 20.60, w: 1.00, y: [0.20, 2.75], o: DOOR(C.dark)},
          {s: 22.80, w: 1.95, y: [0.15, 2.75], o: SHOP(2, C.dark)},
          ...bayRow(16.75, 24.20, 3, [R1, R2, [10.05, 11.75]], {margin: 0.45, winW: 1.15, sashO: RIBBON(2, 1)}),
        ],
      },
      // #52 (168280, s 24.51..29.45, yt=8.58..10.62)
      houseSeg(24.51, 29.45, [[1.05, C.plinth], [99, C.brick]], [[3.95, 6.25]], {
        nBays: 2, doorIdx: 1, groundY: RG_ST, doorY: [0.20, 2.85], winW: 1.00,
      }),
      // #50 (168282, s 29.45..32.71, yt=8.83..10.62)
      houseSeg(29.45, 32.71, [[1.05, C.plinth], [99, C.brick]], [[3.95, 6.25]], {
        nBays: 2, doorIdx: 0, groundY: RG_ST, doorY: [0.20, 2.85], winW: 0.90,
      }),
      // #46-48 (168278, s 32.71..46.38, yt=12.60..12.83)
      {
        s: [32.71, 46.38],
        bands: [[3.15, C.charcoal], [99, C.brick]],
        wins: [
          {s: 34.80, w: 2.15, y: [0.15, 2.75], o: SHOP(2, C.dark)},
          {s: 37.50, w: 1.05, y: [0.20, 2.75], o: DOOR(C.dark)},
          {s: 40.30, w: 2.15, y: [0.15, 2.75], o: SHOP(2, C.dark)},
          {s: 43.90, w: 1.85, y: [0.25, 2.75], o: SHOP(2, C.dark)},
          ...bayRow(33.10, 46.00, 5, [R1, R2, [10.05, 11.75]], {margin: 0.45, winW: 1.25, sashO: RIBBON(2, 1)}),
        ],
      },
      // #44 (165004, s 46.38..51.86, yt=13.11)
      {
        s: [46.38, 51.86],
        bands: [[3.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 49.12, w: 1.95, y: [0.20, 2.85], o: DOOR(C.walnut)},
          {s: 49.12, w: 2.10, y: [4.25, 6.45], o: RIBBON(3, 1)},
          {s: 49.12, w: 1.85, y: [7.25, 9.25], o: RIBBON(3, 1)},
          {s: 49.12, w: 2.10, y: [10.15, 11.65], o: RIBBON(3, 1)},
        ],
      },
      // #42 (171987, s 51.86..57.39, yt=12.89)
      houseSeg(51.86, 57.39, [[3.25, C.plinth], [99, C.brick]], [R1, R2, [10.05, 11.75]], {
        nBays: 2, doorIdx: 0, groundY: RG_ST, doorY: [0.20, 2.85], winW: 1.15,
      }),
      // #40 (172039, s 57.39..65.44, yt=13.34)
      houseSeg(57.39, 65.44, [[3.25, C.plinth], [99, C.brick]], [R1, R2, [10.05, 11.75]], {
        nBays: 3, doorIdx: 2, groundY: RG_ST, doorY: [0.20, 2.85], winW: 1.10,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fTweede);
      // Juliet rails on #46-58
      for (const sx of [10.2, 12.4, 14.6, 18.5, 20.5, 22.5, 34.8, 37.5, 40.3, 43.2]) {
        drawJulietRailAt(tools, F, sx, 4.30, 1.35, C.charcoal, fl(sx));
      }
      drawCorniceAt(tools, F, 8.35, 24.40, 12.25, 12.75, C.stone, 6, undefined, fl(16.4));
      drawCorniceAt(tools, F, 32.85, 46.25, 12.10, 12.70, C.stone, 5, undefined, fl(39.5));
      drawCorniceAt(tools, F, 51.95, 65.30, 12.40, 13.10, C.stone, 5, undefined, fl(58.5));
    },
  };

  // East flank of #60 (w02-101)
  const fEast60: Front = {
    tag: 'w02-101',
    a: [31.40, 12.00],
    b: [33.56, 1.04],
    n: norm2(0.9810, 0.1938),
    ownEdge: true,
    segs: [
      shopSeg(0.00, 5.17, [[3.15, C.charcoal], [99, C.brick]], [[3.95, 6.25]], {
        nUpper: 2, sideDoorS: 1.15, shopY: [0.25, 2.75], shopCols: 2, winW: 1.05,
      }),
      houseSeg(5.17, 11.17, [[1.05, C.plinth], [99, C.brick]], [[3.95, 6.25], [7.15, 9.25]], {
        nBays: 3, doorIdx: 1, groundY: RG_ST, doorY: [0.20, 2.85], winW: 1.00,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fEast60);
      drawCorniceAt(tools, F, 0.10, 5.05, 7.50, 8.05, C.stone, 2, undefined, fl(2.5));
    },
  };

  const {isPlain, zoneForWall} = defaultWeteringZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fTweede, fEast60]),
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 11.5,
    setbackColour: C.stone,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
