import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './weteringstraat-16-26-eerste-weteringdwarsstraat-20-22-footprints.json';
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
  R4,
  safeBayRow,
  SASH,
  SHOP,
  shopSeg,
  withSink,
  type MultiPandSrc,
} from './ah03-nw-kit';

/**
 * Weteringstraat 16-26, Tweede Weteringdwarsstraat 29 & Eerste Weteringdwarsstraat 20-22 (8 pands):
 * Weteringstraat 16-18 white classical shopfront, #20-26 charcoal & brown-brick stooped houses,
 * Tweede Weteringdwarsstraat 29 garage complex with projecting brick balconies, and Eerste
 * Weteringdwarsstraat 20-22 brown-brick townhouses across the alley.
 */
export function buildWeteringstraat1626EersteWeteringdwarsstraat2022(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // East front along Weteringstraat (#26 -> #24 -> #22 -> #20 -> #16-18, S to N)
  const fWetering: Front = {
    tag: 'w03-101',
    a: [-1.43, 22.28],
    b: [4.35, -3.61],
    n: norm2(0.977, 0.214),
    ownEdge: true,
    segs: [
      // Weteringstraat 26 (p4, s 0..4.65, yt=8.74)
      houseSeg(0, 4.65, [[1.15, C.plinth], [99, C.brick]], [R1], {
        nBays: 2, doorIdx: 0, groundY: [1.30, 3.45], doorY: [1.10, 3.45], winW: 0.95,
      }),
      // Weteringstraat 24 (p3, s 4.65..10.15, yt=8.74)
      houseSeg(4.65, 10.15, [[1.15, C.plinth], [99, C.charcoal]], [R1], {
        nBays: 3, doorIdx: 1, groundY: [1.30, 3.45], doorY: [1.10, 3.45], winW: 0.98,
      }),
      // Weteringstraat 22 (p2, s 10.15..14.05, step=14.87)
      houseSeg(10.15, 14.05, [[1.15, C.plinth], [99, C.charcoal]], [R1, R2, R3], {
        nBays: 2, doorIdx: 0, groundY: [1.30, 3.45], doorY: [1.10, 3.45], winW: 0.95,
      }),
      // Weteringstraat 20 (p1, s 14.05..18.00, yt=12.27..15.21)
      houseSeg(14.05, 18.00, [[1.15, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 2, doorIdx: 1, groundY: [1.20, 3.45], doorY: [1.05, 3.45], winW: 0.95,
      }),
      // Weteringstraat 16-18 (p0, s 18.00..26.53, yt=8.61): wide classical white shopfront
      shopSeg(18.00, 26.53, [[3.45, C.stone], [99, C.brick]], [R1], {
        nBays: 4, doorIdx: 0, shopCols: 4, winW: 1.05,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fWetering);
      withSink(0.24, () => {
        drawStoopAt(tools, F, 7.40, 1.45, 1.05, 0.90, true, fl(7.40));
        drawStoopAt(tools, F, 11.15, 1.35, 1.05, 0.90, true, fl(11.15));
        drawCorniceAt(tools, F, 0.25, 9.95, 8.10, 8.65, C.stone, 4, undefined, fl(5.00));
        drawCorniceAt(tools, F, 18.20, 26.30, 8.00, 8.55, C.stone, 4, undefined, fl(22.25));
      });
    },
  };

  // South front along Tweede Weteringdwarsstraat (#29 garage block -> #26 side return)
  const fTweede: Front = {
    tag: 'w01-191',
    a: [-35.24, 15.55],
    b: [-1.47, 22.52],
    n: norm2(-0.200, 0.980),
    ownEdge: true,
    segs: [
      // Tweede Weteringdwarsstraat 29 (p5, s 0..24.66, yt=12.89..12.92)
      {
        s: [0, 24.66],
        bands: [[3.45, C.plinth], [99, C.brick]],
        wins: [
          ...[3.50, 9.50, 15.50, 21.50].flatMap(s => [
            {s: s - 1.0, w: 2.30, y: [0.15, 2.85] as [number, number], o: DOOR(C.copper)},
            {s: s + 1.0, w: 0.85, y: [0.15, 2.85] as [number, number], o: DOOR(C.dark)},
          ]),
          ...bayRow(0.50, 24.15, 8, [[4.25, 6.45], [7.25, 9.25], [10.05, 11.85]], {margin: 0.40, winW: 1.45, sashCols: 3}),
        ],
      },
      // Tweede Weteringdwarsstraat 27 / Weteringstraat 26 return (p4, s 24.66..34.48, yt=8.25)
      houseSeg(24.66, 34.48, [[1.15, C.plinth], [99, C.brick]], [R1], {
        nBays: 4, doorIdx: 1, groundY: [1.20, 3.40], doorY: [0.35, 3.40], winW: 1.05,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fTweede);
      withSink(0.24, () => {
        for (const sB of [3.50, 9.50, 15.50, 21.50]) {
          drawBalconyAt(tools, F, sB, 4.05, 2.50, 0.72, C.brick, C.brick, fl(sB));
          drawBalconyAt(tools, F, sB, 7.05, 2.50, 0.72, C.brick, C.brick, fl(sB));
        }
        drawCorniceAt(tools, F, 24.85, 34.25, 7.65, 8.20, C.stone, 4, undefined, fl(29.50));
      });
    },
  };

  // North front along Eerste Weteringdwarsstraat (#22 -> #20, E to W)
  const fEerste20: Front = {
    tag: 'w02-11',
    a: [-7.38, -16.99],
    b: [-20.36, -19.86],
    n: norm2(-0.216, -0.976),
    ownEdge: true,
    segs: [
      // Eerste Weteringdwarsstraat 22 (p7, s 0..8.13, yt=13.39)
      houseSeg(0, 8.13, [[3.25, C.stone], [99, C.brick]], [R1, R2, R3], {
        nBays: 4, doorIdx: 0, groundY: [0.75, 2.95], doorY: [0.20, 2.95], winW: 0.95,
      }),
      // Eerste Weteringdwarsstraat 20 (p6, s 8.13..13.29, yt=8.91..10.59)
      {
        s: [8.13, 13.29],
        bands: [[3.25, C.brick], [99, C.brick]],
        wins: [
          {s: 9.15, w: 0.85, y: [0.20, 2.75], o: DOOR(C.dark)},
          {s: 11.45, w: 1.85, y: [0.40, 2.75], o: SASH(2)},
          ...safeBayRow(8.30, 13.10, 2, [R1, R2], 8.80, {margin: 0.35, winW: 1.00}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fEerste20);
      withSink(0.24, () => {
        drawCorniceAt(tools, F, 0.25, 7.90, 12.60, 13.20, C.stone, 4, undefined, fl(4.00));
        drawCorniceAt(tools, F, 8.30, 13.05, 8.30, 8.85, C.stone, 3, undefined, fl(10.60));
      });
    },
  };

  const {isPlain, zoneForWall} = defaultWeteringZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fWetering, fTweede, fEerste20]),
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
