import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './vijzelgracht-2-eerste-weteringdwarsstraat-55-107-footprints.json';
import {
  bayRow,
  C,
  defaultWeteringZone,
  DOOR,
  drawCorniceAt,
  drawDormerAt,
  drawGableTrimAt,
  drawPortalAt,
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
  slab,
  withSink,
  type MultiPandSrc,
} from './ah03-nw-kit';

/**
 * Vijzelgracht 2 (Walenweeshuis, 1671, Rijksmonument 6181) & Eerste Weteringdwarsstraat 55-107 (7 pands):
 * Monumental pale-stone 3-storey Walenweeshuis palace along Vijzelgracht and Weteringcircuit with
 * sandstone central entrance portal and slate dormers, curved dark-brick Prinsengracht wing,
 * long Eerste Weteringdwarsstraat 55-107 terrace featuring the sandstone courtyard gate and #63-65
 * modern stair-tower block, plus rear courtyard pavilion (0363100012175907).
 */
export function buildVijzelgracht2EersteWeteringdwarsstraat55107(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // East classical palace facade along Vijzelgracht (p0, S to N)
  const fVijzelE: Front = {
    tag: 'w03-103',
    a: [2.50, 27.70],
    b: [12.10, -15.50],
    n: norm2(-(-15.50 - 27.70), 12.10 - 2.50),
    ownEdge: true,
    segs: [
      houseSeg(0, 6.20, [[0.95, C.plinth], [99, C.stone]], [R1, R2, [10.45, 12.25]], {
        nBays: 2, doorIdx: 0, groundY: [1.00, 3.25], doorY: [0.30, 3.25], winW: 1.05,
      }),
      houseSeg(7.88, 25.95, [[0.95, C.plinth], [99, C.stone]], [R1, R2, [10.45, 12.25]], {
        nBays: 7, doorIdx: 3, groundY: [1.00, 3.25], doorY: [0.25, 3.45], winW: 1.05,
      }),
      houseSeg(27.30, 31.56, [[0.95, C.plinth], [99, C.stone]], [R1, R2, [10.45, 12.25]], {
        nBays: 2, doorIdx: 0, groundY: [1.00, 3.25], doorY: [0.30, 3.25], winW: 0.95,
      }),
      houseSeg(32.92, 37.03, [[0.95, C.plinth], [99, C.stone]], [R1, R2, [10.45, 12.25]], {
        nBays: 2, doorIdx: 1, groundY: [1.00, 3.25], doorY: [0.30, 3.25], winW: 0.95,
      }),
      houseSeg(38.71, 44.25, [[0.95, C.plinth], [99, C.stone]], [R1, R2, [10.45, 12.25]], {
        nBays: 2, doorIdx: 0, groundY: [1.00, 3.25], doorY: [0.30, 3.25], winW: 0.95,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fVijzelE);
      withSink(0.24, () => {
        drawCorniceAt(tools, F, 0.25, 6.00, 14.10, 14.75, C.stone, 3, undefined, fl(3.1));
        drawPortalAt(tools, F, 16.92, 0.25, 3.95, 2.25, C.stone, fl(16.92));
        drawCorniceAt(tools, F, 8.10, 25.75, 14.10, 14.75, C.stone, 8, undefined, fl(16.92));
        drawDormerAt(tools, F, 12.50, 15.10, 1.35, 1.35, 0.95, C.stone, C.flatRoof, fl(12.50) - 0.55);
        drawDormerAt(tools, F, 21.30, 15.10, 1.35, 1.35, 0.95, C.stone, C.flatRoof, fl(21.30) - 0.55);
        drawCorniceAt(tools, F, 27.50, 31.35, 14.10, 14.75, C.stone, 2, undefined, fl(29.4));
        drawCorniceAt(tools, F, 33.10, 36.85, 14.10, 14.75, C.stone, 2, undefined, fl(35.0));
        drawCorniceAt(tools, F, 38.90, 44.05, 14.10, 14.75, C.stone, 3, undefined, fl(41.5));
      });
    },
  };

  // South Weteringcircuit facade of Walenweeshuis (p0, W to E)
  const fVijzelSE: Front = {
    tag: 'w09-100',
    a: [-13.40, 24.30],
    b: [2.50, 27.70],
    n: norm2(-(27.70 - 24.30), 2.50 - (-13.40)),
    ownEdge: true,
    segs: [
      houseSeg(0, 15.38, [[0.95, C.plinth], [99, C.stone]], [R1, R2, [10.45, 12.25]], {
        nBays: 5, doorIdx: 2, groundY: [1.00, 3.25], doorY: [0.25, 3.45], winW: 1.05,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fVijzelSE);
      withSink(0.24, () => {
        drawPortalAt(tools, F, 7.69, 0.25, 3.85, 2.05, C.stone, fl(7.69));
        drawCorniceAt(tools, F, 0.25, 15.15, 13.75, 14.40, C.stone, 6, undefined, fl(7.69));
      });
    },
  };

  // North Prinsengracht curved wing of Walenweeshuis (p0, E to W)
  const fPrinsenN: Front = {
    tag: 'w02-13',
    a: [11.40, -16.60],
    b: [-31.50, -26.60],
    n: norm2(-(-26.60 - -16.60), -31.50 - 11.40),
    ownEdge: true,
    segs: [
      houseSeg(0, 15.99, [[0.95, C.plinth], [99, C.stone]], [R1, R2, [10.45, 12.25]], {
        nBays: 5, doorIdx: 2, groundY: [1.00, 3.25], doorY: [0.30, 3.25], winW: 1.05,
      }),
      shopSeg(16.35, 44.01, [[3.25, C.charcoal], [99, C.brick]], [[4.35, 6.75]], {
        nBays: 9, doorIdx: 2, shopCols: 4, winW: 1.05,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fPrinsenN);
      withSink(0.24, () => {
        drawCorniceAt(tools, F, 0.25, 15.75, 14.05, 14.70, C.stone, 5, undefined, fl(8.0));
        drawCorniceAt(tools, F, 16.55, 43.80, 8.35, 8.90, C.stone, 8, undefined, fl(30.0));
      });
    },
  };

  // Long south front along Eerste Weteringdwarsstraat 55-107 (W to E)
  const fEersteS: Front = {
    tag: 'w01-193',
    a: [-127.70, -1.90],
    b: [-13.40, 24.30],
    n: norm2(-(24.30 - -1.90), -13.40 - (-127.70)),
    ownEdge: true,
    segs: [
      // #55 (p6, s 0..2.54, yt=13.05, st=8.94)
      houseSeg(0, 2.54, [[1.05, C.plinth], [99, C.brick]], [R1, [7.05, 8.55]], {
        nBays: 1, doorIdx: 0, groundY: [1.05, 3.15], doorY: [0.30, 3.15], winW: 0.90,
      }),
      // #57-59 (p5, s 4.19..8.42, yt=10.61..12.46)
      houseSeg(4.19, 8.42, [[1.05, C.plinth], [99, C.brick]], [R1, [7.05, 8.85]], {
        nBays: 2, doorIdx: 1, groundY: [1.05, 3.15], doorY: [0.30, 3.15], winW: 0.90,
      }),
      // #63-65 modern brick apartment wing with glazed stair towers (p4, s 8.42..35.40, yt=11.20)
      {
        s: [8.42, 35.40],
        bands: [[1.05, C.plinth], [99, C.brick]],
        wins: [
          {s: 16.40, w: 2.30, y: [0.30, 3.10], o: SHOP(2, C.dark)},
          {s: 16.40, w: 2.30, y: [3.95, 6.75], o: SHOP(2, C.dark)},
          {s: 16.40, w: 2.30, y: [7.35, 9.85], o: SHOP(2, C.dark)},
          {s: 27.55, w: 2.30, y: [0.30, 3.10], o: SHOP(2, C.dark)},
          {s: 27.55, w: 2.30, y: [3.95, 6.75], o: SHOP(2, C.dark)},
          {s: 27.55, w: 2.30, y: [7.35, 9.85], o: SHOP(2, C.dark)},
          ...bayRow(8.85, 34.95, 8, [[1.05, 3.10], [4.15, 6.55], [7.35, 9.55]], {
            margin: 0.45, winW: 1.15, skip: [16.40, 27.55],
          }),
        ],
      },
      // #75-77 (p3, s 35.40..50.58, yt=8.17)
      houseSeg(35.40, 50.58, [[0.95, C.plinth], [99, C.brick]], [[4.10, 6.25]], {
        nBays: 5, doorIdx: [1, 3], groundY: [1.00, 3.05], doorY: [0.25, 3.05], winW: 1.00,
      }),
      // #83-85 projecting corner bays (p1, s 50.67..55.36 & 83.77..87.96, yt=7.06)
      houseSeg(50.67, 55.36, [[0.95, C.plinth], [99, C.brick]], [[4.05, 5.95]], {
        nBays: 2, doorIdx: 0, groundY: [1.00, 2.95], doorY: [0.25, 2.95], winW: 0.95,
      }),
      houseSeg(83.77, 87.96, [[0.95, C.plinth], [99, C.brick]], [[4.05, 5.95]], {
        nBays: 2, doorIdx: 1, groundY: [1.00, 2.95], doorY: [0.25, 2.95], winW: 0.95,
      }),
      // Historic Walenweeshuis brown-brick courtyard wing + sandstone courtyard gate (p0, s 88.33..116.19, yt=6.75..7.05)
      {
        s: [88.33, 116.19],
        bands: [[0.95, C.plinth], [99, C.brick]],
        wins: [
          {s: 101.50, w: 1.95, y: [0.20, 3.25], o: DOOR(C.dark, true)},
          ...bayRow(88.85, 115.65, 8, [[1.05, 3.05], [3.95, 5.85]], {
            margin: 0.45, winW: 1.00, skip: [101.50],
          }),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fEersteS);
      withSink(0.24, () => {
        drawGableTrimAt(tools, F, 2.10, 8.95, 3.80, 12.95, C.stone, false, fl(2.10));
        drawGableTrimAt(tools, F, 6.40, 10.60, 3.80, 12.35, C.stone, false, fl(6.40));
        drawCorniceAt(tools, F, 8.65, 35.15, 10.50, 11.05, C.stone, 8, undefined, fl(21.9));
        drawCorniceAt(tools, F, 35.60, 50.35, 7.45, 7.95, C.stone, 5, undefined, fl(43.0));
        // Sculpted sandstone courtyard portal on Eerste Wds (#83-107)
        drawPortalAt(tools, F, 101.50, 0.25, 3.75, 2.75, C.stone, fl(101.50));
        slab(tools, F.f, 101.50, 3.85, 3.05, 0.48, 0.24, C.stone, fl(101.50));
        drawCorniceAt(tools, F, 88.55, 115.95, 6.10, 6.55, C.stone, 8, undefined, fl(101.5));
      });
    },
  };

  // Recessed courtyard garden wing of #83-85 (p1, W to E)
  const fEersteCourtyard: Front = {
    tag: 'w05-193',
    a: [-70.90, -1.10],
    b: [-52.60, 3.10],
    n: norm2(-(3.10 - -1.10), -52.60 - (-70.90)),
    ownEdge: true,
    segs: [
      houseSeg(0, 18.78, [[0.95, C.plinth], [99, C.brick]], [[4.05, 5.95]], {
        nBays: 6, doorIdx: 2, groundY: [1.00, 2.95], doorY: [0.25, 2.95], winW: 0.95,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fEersteCourtyard);
      withSink(0.24, () => {
        drawCorniceAt(tools, F, 0.25, 18.50, 6.35, 6.80, C.stone, 5, undefined, fl(9.4));
      });
    },
  };

  // West end flank on #55 (p6, N to S)
  const fWestEnd: Front = {
    tag: 'w06-283',
    a: [-123.20, -13.80],
    b: [-127.70, -1.90],
    n: norm2(-(-1.90 - -13.80), -127.70 - (-123.20)),
    ownEdge: true,
    segs: [
      houseSeg(0, 3.38, [[0.95, C.plinth], [99, C.brick]], [[3.95, 5.45]], {
        nBays: 1, doorIdx: 0, groundY: [1.00, 2.95], doorY: [0.25, 2.95], winW: 0.90,
      }),
      houseSeg(3.79, 12.78, [[0.95, C.plinth], [99, C.brick]], [[4.15, 6.45]], {
        nBays: 4, doorIdx: 1, groundY: [1.00, 3.05], doorY: [0.25, 3.05], winW: 0.95,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fWestEnd);
      withSink(0.24, () => {
        drawCorniceAt(tools, F, 4.00, 12.55, 8.20, 8.75, C.stone, 4, undefined, fl(8.2));
      });
    },
  };

  const {isPlain, zoneForWall} = defaultWeteringZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fVijzelE, fVijzelSE, fPrinsenN, fEersteS, fEersteCourtyard, fWestEnd]),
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
