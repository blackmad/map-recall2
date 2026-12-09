import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './prinsengracht-592-598-weteringstraat-2-12-footprints.json';
import {
  bayRow,
  C,
  defaultWeteringZone,
  DOOR,
  drawAwningAt,
  drawCorniceAt,
  drawGableTrimAt,
  drawPortalAt,
  drawStoopAt,
  frontOutFn,
  houseSeg,
  norm2,
  orientFronts,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  SASH,
  SHOP,
  shopSeg,
  withSink,
  type MultiPandSrc,
} from './ah03-nw-kit';

/**
 * Prinsengracht 592-598 & Weteringstraat 2-12 (11 pands):
 * Curved charcoal #596-598 canal corner with classic stone portal beside pale-plinthed #592-594,
 * Weteringstraat 2-12 workshop/townhouse row, Eerste Weteringdwarsstraat 47 awning corner, and
 * Grill's Hofje 2-storey inner courtyard almshouse terrace.
 */
export function buildPrinsengracht592598Weteringstraat212(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // North canal front along Prinsengracht (#596-598 -> #592-594, E to W)
  const fPrinsen: Front = {
    tag: 'w04-13',
    a: [13.10, -7.10],
    b: [-1.20, -10.40],
    n: norm2(-(-10.40 - -7.10), -1.20 - 13.10),
    ownEdge: true,
    segs: [
      // #596-598 (p1, s 0..8.14, yt=14.81)
      shopSeg(0, 8.14, [[3.25, C.stone], [99, C.charcoal]], [R1, R2, R3], {
        nBays: 3, doorIdx: 1, shopCols: 3, winW: 1.05,
      }),
      // #592-594 (p0, s 8.14..10.63 yt=6.25, 10.63..14.66 yt=12.66/st=9.45)
      houseSeg(8.14, 10.63, [[3.20, C.stone], [99, C.brick]], [R1], {
        nBays: 1, doorIdx: 0, groundY: [1.00, 2.95], doorY: [0.25, 2.95], winW: 0.90,
      }),
      houseSeg(10.63, 14.66, [[3.20, C.stone], [99, C.brick]], [R1, [7.20, 8.95]], {
        nBays: 2, doorIdx: 0, groundY: [1.00, 3.05], doorY: [0.25, 3.05], winW: 0.95,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fPrinsen);
      withSink(0.24, () => {
        drawPortalAt(tools, F, 4.07, 0.25, 3.40, 1.55, C.stone, fl(4.07));
        drawCorniceAt(tools, F, 0.25, 7.95, 14.00, 14.65, C.stone, 4, undefined, fl(4.07));
        drawCorniceAt(tools, F, 10.80, 14.45, 9.05, 9.45, C.stone, 3, undefined, fl(12.6));
        drawGableTrimAt(tools, F, 12.60, 9.50, 3.60, 12.55, C.stone, false, fl(12.60));
      });
    },
  };

  // East front along Weteringstraat (#12 -> #10 -> #8 -> #6 -> #4 -> #2 -> #596-598, S to N)
  const fWeteringEast: Front = {
    tag: 'w02-103',
    a: [4.03, 37.69],
    b: [14.20, -6.80],
    n: norm2(-(-6.80 - 37.69), 14.20 - 4.03),
    ownEdge: true,
    segs: [
      // #12 (p9, s 0..7.26, yt=15.87/st=11.70)
      shopSeg(0, 7.26, [[3.20, C.charcoal], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 1, shopCols: 3, winW: 1.00,
      }),
      // #10 (p6, s 7.26..13.02, yt=11.32)
      shopSeg(7.26, 13.02, [[3.20, C.charcoal], [99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 0, shopCols: 3, winW: 0.95,
      }),
      // #8 (p5, s 13.02..17.37, yt=10.94..12.99)
      houseSeg(13.20, 14.75, [[1.05, C.charcoal], [99, C.brick]], [R1, R2], {
        nBays: 1, doorIdx: 0, groundY: [1.05, 3.15], doorY: [0.30, 3.15], winW: 0.90,
      }),
      houseSeg(15.65, 17.37, [[1.05, C.charcoal], [99, C.brick]], [R1, R2], {
        nBays: 1, doorIdx: 0, groundY: [1.05, 3.15], doorY: [0.30, 3.15], winW: 0.90,
      }),
      // #6 (p4, s 17.37..21.51, yt=9.82)
      houseSeg(17.37, 21.51, [[1.05, C.plinth], [99, C.brick]], [R1, [7.20, 8.95]], {
        nBays: 2, doorIdx: 0, groundY: [1.05, 3.15], doorY: [0.30, 3.15], winW: 0.95,
      }),
      // #4 (p3, s 21.51..25.70, st=7.50)
      houseSeg(21.51, 25.70, [[1.05, C.plinth], [99, C.brick]], [[4.15, 6.45]], {
        nBays: 2, doorIdx: 1, groundY: [1.05, 3.15], doorY: [0.30, 3.15], winW: 0.95,
      }),
      // #2 (p2, s 25.70..33.68, yt=12.17)
      shopSeg(25.70, 33.68, [[3.25, C.stone], [99, C.brick]], [R1, R2], {
        nBays: 4, doorIdx: 1, shopCols: 4, winW: 1.05,
      }),
      // #596-598 east wing (p1, s 33.68..45.71, yt=14.85)
      houseSeg(33.68, 45.71, [[1.05, C.charcoal], [99, C.charcoal]], [R1, R2, R3], {
        nBays: 5, doorIdx: 2, groundY: [1.15, 3.25], doorY: [0.95, 3.25], winW: 1.02,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fWeteringEast);
      withSink(0.24, () => {
        drawCorniceAt(tools, F, 0.25, 7.05, 11.15, 11.65, C.stone, 3, undefined, fl(3.6));
        drawCorniceAt(tools, F, 7.45, 12.80, 10.65, 11.20, C.stone, 3, undefined, fl(10.1));
        drawCorniceAt(tools, F, 17.55, 21.30, 9.20, 9.72, C.stone, 3, undefined, fl(19.4));
        drawGableTrimAt(tools, F, 23.60, 7.50, 3.60, 10.60, C.stone, false, fl(23.60));
        drawCorniceAt(tools, F, 25.90, 33.45, 11.45, 12.05, C.stone, 4, undefined, fl(29.7));
        drawStoopAt(tools, F, 39.70, 1.75, 0.95, 0.85, true, fl(39.70));
        drawCorniceAt(tools, F, 33.90, 45.45, 14.00, 14.65, C.stone, 5, undefined, fl(39.7));
      });
    },
  };

  // West flank on #592 (N to S)
  const fWeteringWest: Front = {
    tag: 'w05-283',
    a: [-2.30, -10.60],
    b: [-7.90, 14.00],
    n: norm2(-(14.00 - -10.60), -7.90 - (-2.30)),
    ownEdge: true,
    segs: [
      houseSeg(0, 10.70, [[3.20, C.stone], [99, C.brick]], [R1, [7.15, 8.95]], {
        nBays: 4, doorIdx: 1, groundY: [1.00, 3.05], doorY: [0.25, 3.05], winW: 0.95,
      }),
      {
        s: [10.70, 15.85],
        bands: [[99, C.brick]],
        wins: [{s: 13.00, w: 1.25, y: [0.95, 2.75], o: {...SASH(2)}}],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fWeteringWest);
      withSink(0.24, () => {
        drawCorniceAt(tools, F, 0.25, 10.50, 9.40, 9.90, C.stone, 4, undefined, fl(5.3));
      });
    },
  };

  // South courtyard corner at Eerste Weteringdwarsstraat 47 & Weteringstraat 12 (W to E)
  const fEersteSouth: Front = {
    tag: 'w03-192',
    a: [-8.57, 35.01],
    b: [4.03, 37.69],
    n: norm2(-(37.69 - 35.01), 4.03 - (-8.57)),
    ownEdge: true,
    segs: [
      shopSeg(0, 3.96, [[3.10, C.charcoal], [99, C.brick]], [R1, [7.15, 8.95]], {
        nBays: 2, doorIdx: 0, shopCols: 2, winW: 0.92,
      }),
      shopSeg(3.96, 12.88, [[3.10, C.charcoal], [99, C.brick]], [R1, [7.25, 9.15]], {
        nBays: 4, doorIdx: 2, shopCols: 3, winW: 1.00,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fEersteSouth);
      withSink(0.24, () => {
        drawAwningAt(tools, F, 8.40, 3.15, 3.25, 0.85, C.frame, fl(8.40));
        drawCorniceAt(tools, F, 4.15, 12.65, 11.00, 11.55, C.stone, 4, undefined, fl(8.4));
      });
    },
  };

  // Grill's Hofje inner 2-storey almshouse row (p7, W to E, yt=6.38)
  const fHofjeSouth: Front = {
    tag: 'w01-193',
    a: [-39.50, 15.80],
    b: [-9.90, 22.60],
    n: norm2(-(22.60 - 15.80), -9.90 - (-39.50)),
    ownEdge: true,
    segs: [
      {
        s: [4.82, 30.37],
        bands: [[0.85, C.plinth], [99, C.brick]],
        wins: [
          {s: 11.20, w: 0.90, y: [0.25, 2.55], o: DOOR(C.dark, true)},
          {s: 17.60, w: 0.90, y: [0.25, 2.55], o: DOOR(C.dark, true)},
          {s: 24.00, w: 0.90, y: [0.25, 2.55], o: DOOR(C.dark, true)},
          ...bayRow(5.25, 30.00, 8, [[0.85, 2.75], [3.45, 5.20]], {margin: 0.35, winW: 0.92, skip: [11.20, 17.60, 24.00]}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fHofjeSouth);
      withSink(0.24, () => {
        drawCorniceAt(tools, F, 5.05, 30.15, 5.60, 6.02, C.stone, 8, undefined, fl(17.6));
      });
    },
  };

  // West wing of inner hofje row (p8, W to E, yt=6.36)
  const fHofjeWest: Front = {
    tag: 'w01-193',
    a: [-39.54, 10.05],
    b: [-33.42, 11.48],
    n: norm2(-(11.48 - 10.05), -33.42 - (-39.54)),
    ownEdge: true,
    segs: [
      {
        s: [0, 6.29],
        bands: [[0.85, C.plinth], [99, C.brick]],
        wins: [
          {s: 3.15, w: 0.90, y: [0.25, 2.55], o: DOOR(C.dark, true)},
          ...bayRow(0.35, 5.95, 2, [[3.45, 5.20]], {margin: 0.35, winW: 0.92}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fHofjeWest);
      withSink(0.24, () => {
        drawCorniceAt(tools, F, 0.25, 6.05, 5.60, 6.02, C.stone, 2, undefined, fl(3.1));
      });
    },
  };

  void SHOP;

  const {isPlain, zoneForWall} = defaultWeteringZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fPrinsen, fWeteringEast, fWeteringWest, fEersteSouth, fHofjeSouth, fHofjeWest]),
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
