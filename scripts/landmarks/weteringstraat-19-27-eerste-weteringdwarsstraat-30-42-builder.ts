import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './weteringstraat-19-27-eerste-weteringdwarsstraat-30-42-footprints.json';
import {
  bayRow,
  C,
  defaultWeteringZone,
  DOOR,
  drawBalconyAt,
  drawCorniceAt,
  drawStoopAt,
  frontOutFn,
  houseSeg,
  norm2,
  orientFronts,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  RIBBON,
  SASH,
  SHOP,
  shopSeg,
  slab,
  withSink,
  type MultiPandSrc,
} from './ah03-nw-kit';

/**
 * Weteringstraat 19-27, Eerste Weteringdwarsstraat 30-42 & Tweede Weteringdwarsstraat 33-39 (12 pands):
 * Weteringstraat 19-25 weaver cottages & #27 charcoal corner, Eerste Weteringdwarsstraat 30-32 stoops,
 * #34-36 1900s brick blocks with iron balconies, #38-42 low workshop front, and Tweede Weteringdwarsstraat
 * 33-39 townhouses & #39 weaver cottage.
 */
export function buildWeteringstraat1927EersteWeteringdwarsstraat3042(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // West front along Weteringstraat (#19 -> #21 -> #23-25 -> #27, N to S)
  const fWetering: Front = {
    tag: 'w02-283',
    a: [0.00, -6.21],
    b: [-7.93, 29.11],
    n: norm2(-0.976, -0.219),
    ownEdge: true,
    segs: [
      // Weteringstraat 19 (p0, s 0..5.26, yt=7.92)
      houseSeg(0, 5.26, [[1.10, C.plinth], [99, C.brick]], [R1], {
        nBays: 2, doorIdx: 0, groundY: [1.15, 3.25], doorY: [0.95, 3.25], winW: 0.92,
      }),
      // Weteringstraat 21 (p1, s 5.26..17.95, yt=10.95)
      shopSeg(5.26, 17.95, [[3.25, C.charcoal], [99, C.brick]], [R1, R2], {
        nBays: 4, doorIdx: 1, shopCols: 3, winW: 1.05,
      }),
      // Weteringstraat 23-25 (p2, s 17.95..26.55, yt=8.22)
      houseSeg(17.95, 26.55, [[1.10, C.plinth], [99, C.brick]], [R1], {
        nBays: 4, doorIdx: [1, 2], groundY: [1.05, 3.20], doorY: [0.30, 3.20], winW: 0.95,
      }),
      // Weteringstraat 27 (p3, s 26.55..36.20, yt=8.14)
      houseSeg(26.55, 36.20, [[1.05, C.plinth], [99, C.charcoal]], [R1], {
        nBays: 4, doorIdx: 0, groundY: [0.95, 3.15], doorY: [0.25, 3.15], winW: 1.00,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fWetering);
      withSink(0.24, () => {
        drawStoopAt(tools, F, 1.35, 1.35, 0.95, 0.85, true, fl(1.35));
        drawCorniceAt(tools, F, 0.25, 5.05, 7.35, 7.85, C.stone, 3, undefined, fl(2.60));
        drawCorniceAt(tools, F, 5.45, 17.75, 10.25, 10.85, C.stone, 5, undefined, fl(11.60));
        drawCorniceAt(tools, F, 18.15, 26.35, 7.60, 8.15, C.stone, 4, undefined, fl(22.25));
        drawCorniceAt(tools, F, 26.75, 35.95, 7.55, 8.10, C.stone, 4, undefined, fl(31.35));
      });
    },
  };

  // North front along Eerste Weteringdwarsstraat (#42-38 -> #36 -> #34 -> #32 -> #30 -> #19 return, E to W)
  const fEerste: Front = {
    tag: 'w03-12',
    a: [54.63, 6.53],
    b: [0.20, -6.29],
    n: norm2(0.223, -0.975),
    ownEdge: true,
    segs: [
      // Eerste Weteringdwarsstraat 38-42 (p8, s 0..16.53, st=8.06)
      {
        s: [0, 16.53],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 3.80, w: 4.50, y: [0.25, 2.55], o: SHOP(4, C.dark)},
          {s: 8.60, w: 2.20, y: [2.65, 3.15], o: RIBBON(4, 1)},
          {s: 12.60, w: 4.50, y: [0.25, 2.55], o: SHOP(4, C.dark)},
          ...bayRow(0.55, 16.00, 6, [R1], {margin: 0.45, winW: 1.05}),
        ],
      },
      // Eerste Weteringdwarsstraat 36 (p7, s 16.53..24.75, yt=12.73..14.83)
      houseSeg(16.53, 24.75, [[3.25, C.charcoal], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 1, groundY: [0.65, 2.95], doorY: [0.20, 2.95], winW: 1.15,
      }),
      // Eerste Weteringdwarsstraat 34 (p6, s 24.75..32.95, yt=13.08)
      houseSeg(24.75, 32.95, [[3.25, C.charcoal], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 1, groundY: [0.65, 2.95], doorY: [0.20, 2.95], winW: 1.15,
      }),
      // Eerste Weteringdwarsstraat 32 (p5, s 32.95..41.15, yt=8.39)
      houseSeg(32.95, 41.15, [[1.05, C.plinth], [99, C.brick]], [R1], {
        nBays: 4, doorIdx: [1, 2], groundY: [1.00, 3.15], doorY: [0.30, 3.15], winW: 0.95,
      }),
      // Eerste Weteringdwarsstraat 30 (p4, s 41.15..49.55, st=7.95)
      houseSeg(41.15, 49.55, [[1.05, C.plinth], [99, C.brick]], [R1], {
        nBays: 4, doorIdx: [1, 2], groundY: [1.15, 3.25], doorY: [0.95, 3.25], winW: 0.95,
      }),
      // Weteringstraat 19 return (p0, s 49.55..55.92, yt=7.96)
      houseSeg(49.55, 55.92, [[1.05, C.plinth], [99, C.brick]], [R1], {
        nBays: 3, doorIdx: 0, groundY: [1.05, 3.15], doorY: [0.30, 3.15], winW: 0.95,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fEerste);
      withSink(0.24, () => {
        drawCorniceAt(tools, F, 0.25, 16.30, 7.50, 8.02, C.stone, 5, undefined, fl(8.25));
        drawBalconyAt(tools, F, 20.65, 3.85, 2.25, 0.72, C.stone, C.charcoal, fl(20.65));
        drawBalconyAt(tools, F, 28.85, 3.85, 2.25, 0.72, C.stone, C.charcoal, fl(28.85));
        drawCorniceAt(tools, F, 16.75, 24.55, 12.10, 12.68, C.stone, 4, 20.65, fl(20.65));
        drawCorniceAt(tools, F, 24.95, 32.75, 12.40, 13.00, C.stone, 4, 28.85, fl(28.85));
        drawStoopAt(tools, F, 45.35, 2.40, 0.95, 0.90, true, fl(45.35));
        drawCorniceAt(tools, F, 33.15, 49.35, 7.65, 8.18, C.stone, 6, undefined, fl(41.25));
        drawCorniceAt(tools, F, 49.75, 55.70, 7.35, 7.88, C.stone, 3, undefined, fl(52.70));
      });
    },
  };

  // South front along Tweede Weteringdwarsstraat (#33 -> #35 -> #37 -> #39, W to E)
  const fTweede: Front = {
    tag: 'w01-191',
    a: [-8.00, 30.11],
    b: [23.17, 36.04],
    n: norm2(-(36.04 - 30.11), 23.17 - (-8.00)),
    ownEdge: true,
    segs: [
      // Tweede Weteringdwarsstraat 33 (p3, s 0..6.83, st=7.75)
      houseSeg(0, 6.83, [[1.05, C.plinth], [99, C.charcoal]], [R1], {
        nBays: 3, doorIdx: 2, groundY: [0.95, 3.15], doorY: [0.30, 3.15], winW: 0.95,
      }),
      // Tweede Weteringdwarsstraat 35 (p9, s 6.83..15.10, yt=12.55)
      houseSeg(6.83, 15.10, [[1.15, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: [0, 2], groundY: [1.20, 3.45], doorY: [0.95, 3.45], winW: 1.05,
      }),
      // Tweede Weteringdwarsstraat 37 (p10, s 15.10..23.50, yt=14.33)
      houseSeg(15.10, 23.50, [[1.15, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 1, groundY: [1.20, 3.45], doorY: [0.95, 3.45], winW: 1.05,
      }),
      // Tweede Weteringdwarsstraat 39 (p11, s 23.50..31.73, yt=7.85)
      houseSeg(23.50, 31.73, [[1.05, C.plinth], [99, C.brick]], [R1], {
        nBays: 3, doorIdx: 0, groundY: [1.15, 3.25], doorY: [0.95, 3.25], winW: 1.00,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fTweede);
      withSink(0.24, () => {
        drawCorniceAt(tools, F, 0.25, 6.60, 7.20, 7.72, C.stone, 3, undefined, fl(3.40));
        drawStoopAt(tools, F, 8.25, 1.40, 0.95, 0.85, true, fl(8.25));
        drawStoopAt(tools, F, 13.70, 1.40, 0.95, 0.85, true, fl(13.70));
        slab(tools, F.f, 10.95, 3.70, 7.80, 0.22, 0.14, C.stone, fl(10.95) - 0.06);
        drawCorniceAt(tools, F, 7.05, 14.90, 11.90, 12.50, C.stone, 4, 10.95, fl(10.95));
        drawStoopAt(tools, F, 19.30, 1.75, 0.95, 0.85, true, fl(19.30));
        drawCorniceAt(tools, F, 15.30, 23.30, 13.60, 14.25, C.stone, 4, 19.30, fl(19.30));
        drawStoopAt(tools, F, 24.90, 1.40, 0.95, 0.85, true, fl(24.90));
        drawCorniceAt(tools, F, 23.70, 31.50, 7.25, 7.80, C.stone, 4, undefined, fl(27.60));
      });
    },
  };

  const {isPlain, zoneForWall} = defaultWeteringZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fWetering, fEerste, fTweede]),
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
