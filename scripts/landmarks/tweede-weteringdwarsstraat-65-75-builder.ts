import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './tweede-weteringdwarsstraat-65-75-footprints.json';
import {
  bayRow,
  C,
  defaultWeteringZone,
  DOOR,
  drawCorniceAt,
  drawSpeklagenAt,
  frontOutFn,
  houseSeg,
  norm2,
  orientFronts,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  SASH,
  withSink,
  type MultiPandSrc,
} from './ah03-nw-kit';

/**
 * Tweede Weteringdwarsstraat 65-75 (8 pands):
 * 4-storey 19th-c. #65-65A townhouses with west alley flank, 2-storey #67 and #71A-D cottages with
 * stepped ground bays, taller #69-69A, and the curved 3-storey brown-brick #75 corner block.
 */
export function buildTweedeWeteringdwarsstraat6575(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // South street front along Tweede Weteringdwarsstraat (#65 -> #75, W to E)
  const fTweede: Front = {
    tag: 'w02-192',
    a: [-3.77, 7.75],
    b: [33.00, 15.09],
    n: norm2(-(15.09 - 7.75), 33.00 - (-3.77)),
    ownEdge: true,
    segs: [
      // #65 (p0, s 0..4.11, yt=10.80)
      houseSeg(0, 4.11, [[1.05, C.charcoal], [99, C.brick]], [R1, R2], {
        nBays: 2, doorIdx: 0, groundY: [1.05, 3.15], doorY: [0.25, 3.15], winW: 0.88,
      }),
      // #65A (p1, s 4.11..8.23, yt=13.60)
      houseSeg(4.11, 8.23, [[1.05, C.charcoal], [99, C.brick]], [R1, R2, R3], {
        nBays: 2, doorIdx: 1, groundY: [1.05, 3.15], doorY: [0.25, 3.15], winW: 0.88,
      }),
      // #67 (p2, s 8.23..16.39, yt=8.19, low ground proj 13.94..16.38)
      houseSeg(8.23, 13.24, [[0.95, C.plinth], [99, C.brick]], [R1], {
        nBays: 2, doorIdx: 1, groundY: [0.95, 3.05], doorY: [0.25, 3.05], winW: 0.95,
      }),
      {
        s: [13.24, 16.39],
        bands: [[0.95, C.plinth], [99, C.brick]],
        wins: [
          {s: 14.80, w: 1.05, y: [2.15, 3.65], o: {...SASH(2)}},
          ...bayRow(13.45, 16.15, 2, [[4.25, 6.25]], {margin: 0.28, winW: 0.88}),
        ],
      },
      // #69 (p3, s 16.39..20.50, yt=11.39/13.63)
      houseSeg(16.39, 20.50, [[1.05, C.charcoal], [99, C.brick]], [R1, R2], {
        nBays: 2, doorIdx: 0, groundY: [1.05, 3.15], doorY: [0.25, 3.15], winW: 0.88,
      }),
      // #69A (p4, s 20.50..24.61, yt=11.59/13.65)
      houseSeg(20.50, 24.61, [[1.05, C.charcoal], [99, C.brick]], [R1, R2], {
        nBays: 2, doorIdx: 1, groundY: [1.05, 3.15], doorY: [0.25, 3.15], winW: 0.88,
      }),
      // #71A-B (p5, s 24.61..27.10 yt=8.42, proj 27.10..28.60 yt=6.78)
      houseSeg(24.61, 27.10, [[0.95, C.plinth], [99, C.brick]], [R1], {
        nBays: 1, doorIdx: 0, groundY: [0.95, 3.05], doorY: [0.25, 3.05], winW: 0.90,
      }),
      {
        s: [27.10, 30.24],
        bands: [[0.95, C.plinth], [99, C.brick]],
        wins: [
          {s: 27.85, w: 0.85, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 29.40, w: 0.85, y: [0.25, 2.85], o: DOOR(C.dark)},
          ...bayRow(27.25, 30.10, 2, [[3.85, 5.75]], {margin: 0.25, winW: 0.82}),
        ],
      },
      // #71C-D (p6, s 30.24..32.62, yt=8.21)
      houseSeg(30.24, 32.62, [[0.95, C.plinth], [99, C.brick]], [R1], {
        nBays: 1, doorIdx: 0, groundY: [0.95, 3.05], doorY: [0.25, 3.05], winW: 0.90,
      }),
      // #75 curved corner (p7, s 32.62..37.50, yt=9.67)
      {
        s: [32.62, 37.50],
        bands: [[0.90, C.plinth], [99, C.brick]],
        wins: [
          {s: 33.75, w: 1.05, y: [0.75, 3.15], o: {...SASH(2)}},
          {s: 35.95, w: 1.55, y: [0.25, 3.15], o: DOOR(C.dark, true)},
          ...bayRow(32.85, 37.25, 2, [[3.95, 6.25], [7.25, 8.45]], {margin: 0.35, winW: 1.05}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fTweede);
      withSink(0.24, () => {
        drawSpeklagenAt(tools, F, 0.25, 8.05, [3.35, 6.55], C.stone, fl(4.1));
        drawCorniceAt(tools, F, 0.20, 3.95, 10.15, 10.68, C.stone, 2, undefined, fl(2.05));
        drawCorniceAt(tools, F, 4.25, 8.05, 12.80, 13.40, C.stone, 2, undefined, fl(6.15));
        drawCorniceAt(tools, F, 8.40, 13.10, 7.55, 8.10, C.stone, 3, undefined, fl(10.75));
        drawSpeklagenAt(tools, F, 16.55, 24.45, [3.35, 6.55], C.stone, fl(20.5));
        drawCorniceAt(tools, F, 16.55, 24.45, 10.85, 11.40, C.stone, 4, undefined, fl(20.5));
        drawCorniceAt(tools, F, 24.80, 26.95, 7.75, 8.30, C.stone, 2, undefined, fl(25.85));
        drawCorniceAt(tools, F, 30.40, 32.45, 7.55, 8.10, C.stone, 2, undefined, fl(31.4));
        drawCorniceAt(tools, F, 32.80, 37.30, 8.95, 9.52, C.stone, 3, undefined, fl(35.0));
      });
    },
  };

  // West alley flank on #65 (N to S)
  const fWest: Front = {
    tag: 'w01-282',
    a: [-1.37, -3.28],
    b: [-3.53, 6.63],
    n: norm2(-(6.63 - -3.28), -3.53 - (-1.37)),
    ownEdge: true,
    segs: [
      houseSeg(0, 10.15, [[1.05, C.charcoal], [99, C.brick]], [R1, R2, R3], {
        nBays: 4, doorIdx: 1, groundY: [1.05, 3.15], doorY: [0.25, 3.15], winW: 0.95,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fWest);
      withSink(0.24, () => {
        drawSpeklagenAt(tools, F, 0.30, 9.85, [3.35, 6.55], C.stone, fl(5.0));
        drawCorniceAt(tools, F, 0.25, 9.90, 12.90, 13.50, C.stone, 4, undefined, fl(5.0));
      });
    },
  };

  // East curved return on #75 (S to N)
  const fEast: Front = {
    tag: 'w02-192',
    a: [34.89, 14.32],
    b: [36.29, 7.88],
    n: norm2(-(7.88 - 14.32), 36.29 - 34.89),
    ownEdge: true,
    segs: [
      houseSeg(0, 6.59, [[0.95, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 1, groundY: [0.95, 3.15], doorY: [0.25, 3.15], winW: 0.95,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fEast);
      withSink(0.24, () => {
        drawCorniceAt(tools, F, 0.25, 6.35, 11.45, 12.05, C.stone, 3, undefined, fl(3.3));
      });
    },
  };

  const {isPlain, zoneForWall} = defaultWeteringZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fTweede, fWest, fEast]),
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
