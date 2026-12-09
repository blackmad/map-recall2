import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './spiegelgracht-19-25-eerste-weteringdwarsstraat-2-16-footprints.json';
import {
  bayRow,
  C,
  defaultWeteringZone,
  DOOR,
  drawAwningAt,
  drawCanopyAt,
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
 * Spiegelgracht 19-25 & Eerste Weteringdwarsstraat 2-16 (7 pands):
 * Curved 1930 Eerste Weteringdwarsstraat 2-16 dark-framed workshop bays with horizontal white
 * transom ribbon, Spiegelgracht 19-25 antique & gallery shopfronts (#19 black, #21 walnut canopy,
 * #23-25 white REFLEX shopfront & striped awning), and Tweede Weteringdwarsstraat 3-21 terrace.
 */
export function buildSpiegelgracht1925EersteWeteringdwarsstraat216(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // West canal front NW curve along Spiegelgracht (#19 -> #21 -> #23-25, N to S)
  const fSpiegelNW: Front = {
    tag: 'w03-283',
    a: [-3.06, -5.45],
    b: [-17.09, 19.99],
    n: norm2(-(19.99 - -5.45), -17.09 - (-3.06)),
    ownEdge: true,
    segs: [
      // #19 Gallery Del... black/charcoal shopfront (p0, s 0..12.83, yt=14.67..17.07)
      shopSeg(0, 12.83, [[3.25, C.charcoal], [99, C.brick]], [R1, R2, R3], {
        nBays: 5, doorIdx: 0, shopCols: 4, winW: 1.05,
      }),
      // #21 walnut wood gallery shopfront + canopy (p1, s 12.83..21.01, yt=15.97..18.59)
      shopSeg(12.83, 15.80, [[3.25, C.walnut], [99, C.brick]], [R1, R2, R3], {
        nBays: 1, doorIdx: 0, shopCols: 2, winW: 1.00,
      }),
      shopSeg(16.35, 20.00, [[3.25, C.walnut], [99, C.brick]], [R1, R2, R3], {
        nBays: 2, doorIdx: 0, shopCols: 2, winW: 1.00,
      }),
      // #23-25 white stone REFLEX shopfront (p2, s 21.01..29.05, yt=11.96)
      shopSeg(21.01, 29.05, [[3.35, C.stone], [99, C.red]], [R1, R2], {
        nBays: 3, doorIdx: 0, shopCols: 3, winW: 1.05,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fSpiegelNW);
      withSink(0.24, () => {
        drawCorniceAt(tools, F, 0.25, 4.30, 14.00, 14.55, C.stone, 2, undefined, fl(2.2));
        drawCorniceAt(tools, F, 5.15, 10.85, 14.00, 14.55, C.stone, 3, undefined, fl(8.0));
        drawCanopyAt(tools, F, 16.92, 3.25, 6.10, 0.95, C.walnut, C.stone, fl(16.92));
        drawCorniceAt(tools, F, 13.00, 15.70, 15.10, 15.70, C.stone, 2, undefined, fl(14.3));
        drawCorniceAt(tools, F, 18.05, 19.90, 15.10, 15.70, C.stone, 2, undefined, fl(19.0));
        drawAwningAt(tools, F, 25.00, 3.30, 3.40, 0.85, C.red, fl(25.00));
        drawCorniceAt(tools, F, 22.10, 28.80, 11.25, 11.80, C.stone, 4, undefined, fl(25.5));
      });
    },
  };

  // West corner turning into Tweede Weteringdwarsstraat 3 (p3, N to S)
  const fSpiegelSW: Front = {
    tag: 'w05-283',
    a: [-12.19, 22.84],
    b: [-15.91, 32.84],
    n: norm2(-(32.84 - 22.84), -15.91 - (-12.19)),
    ownEdge: true,
    segs: [
      houseSeg(0, 4.72, [[1.05, C.plinth], [99, C.brick]], [R1], {
        nBays: 2, doorIdx: 0, groundY: [1.05, 3.15], doorY: [0.30, 3.15], winW: 0.95,
      }),
      houseSeg(4.72, 10.67, [[1.05, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 1, groundY: [1.05, 3.15], doorY: [0.30, 3.15], winW: 0.95,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fSpiegelSW);
      withSink(0.24, () => {
        drawStoopAt(tools, F, 7.70, 1.55, 0.75, 0.75, true, fl(7.70));
        drawAwningAt(tools, F, 7.70, 3.25, 1.85, 0.85, C.red, fl(7.70));
      });
    },
  };

  // North front along Eerste Weteringdwarsstraat 2-16 (p6, E to W)
  const fEersteN: Front = {
    tag: 'w01-13',
    a: [59.75, 9.35],
    b: [12.06, -2.98],
    n: norm2(-(-2.98 - 9.35), 12.06 - 59.75),
    ownEdge: true,
    segs: [
      {
        s: [0, 46.51],
        bands: [[3.65, C.charcoal], [99, C.red]],
        wins: [
          {s: 4.50, w: 6.20, y: [0.15, 2.70], o: SHOP(5, C.dark)},
          {s: 4.50, w: 6.20, y: [2.85, 3.45], o: RIBBON(5, 1)},
          {s: 12.60, w: 5.80, y: [0.15, 2.70], o: SHOP(5, C.dark)},
          {s: 12.60, w: 5.80, y: [2.85, 3.45], o: RIBBON(5, 1)},
          {s: 21.80, w: 6.40, y: [0.15, 2.70], o: SHOP(5, C.dark)},
          {s: 21.80, w: 6.40, y: [2.85, 3.45], o: RIBBON(5, 1)},
          {s: 31.20, w: 6.20, y: [0.15, 2.70], o: SHOP(5, C.dark)},
          {s: 31.20, w: 6.20, y: [2.85, 3.45], o: RIBBON(5, 1)},
          {s: 40.80, w: 6.40, y: [0.15, 2.70], o: SHOP(5, C.dark)},
          {s: 40.80, w: 6.40, y: [2.85, 3.45], o: RIBBON(5, 1)},
          ...bayRow(0.55, 45.95, 15, [R1], {margin: 0.45, winW: 1.55, sashCols: 3}),
        ],
      },
      houseSeg(46.51, 49.26, [[1.05, C.plinth], [99, C.brick]], [[4.15, 6.20]], {
        nBays: 1, doorIdx: 0, groundY: [1.05, 3.10], doorY: [0.25, 3.10], winW: 0.95,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fEersteN);
      withSink(0.24, () => {
        for (const [s0, s1] of [[0.3, 16.0], [16.6, 27.4], [27.9, 30.4], [30.8, 35.1], [35.5, 37.7], [38.1, 40.7], [41.1, 46.2]] as const) {
          const mid = (s0 + s1) / 2;
          slab(tools, F.f, mid, 3.65, s1 - s0, 0.24, 0.14, C.stone, fl(mid));
          drawCorniceAt(tools, F, s0, s1, 8.15, 8.65, C.stone, 0, undefined, fl(mid));
        }
      });
    },
  };

  // East flank along Weteringstraat (p6, S to N)
  const fWetering: Front = {
    tag: 'w06-101',
    a: [47.91, 45.44],
    b: [59.75, 9.35],
    n: norm2(-(9.35 - 45.44), 59.75 - 47.91),
    ownEdge: true,
    segs: [
      shopSeg(0, 11.69, [[3.20, C.charcoal], [99, C.brick]], [R1, R2, R3], {
        nBays: 4, doorIdx: 1, shopCols: 4, winW: 1.05,
      }),
      {
        s: [18.98, 26.76],
        bands: [[99, C.brick]],
        wins: [
          {s: 21.50, w: 1.35, y: [0.85, 3.05], o: {...SASH(2)}},
          {s: 25.00, w: 0.95, y: [0.25, 3.05], o: DOOR(C.dark)},
        ],
      },
      shopSeg(26.76, 38.00, [[3.20, C.charcoal], [99, C.brick]], [R1, R2], {
        nBays: 4, doorIdx: 1, shopCols: 4, winW: 1.05,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fWetering);
      withSink(0.24, () => {
        drawCorniceAt(tools, F, 3.15, 11.50, 15.30, 15.95, C.stone, 4, undefined, fl(7.3));
        drawCorniceAt(tools, F, 27.00, 37.80, 10.95, 11.50, C.stone, 4, undefined, fl(32.4));
      });
    },
  };

  // South front along Tweede Weteringdwarsstraat 3-21 (W to E)
  const fSouth: Front = {
    tag: 'w02-191',
    a: [-15.91, 32.84],
    b: [47.91, 45.44],
    n: norm2(-(45.44 - 32.84), 47.91 - (-15.91)),
    ownEdge: true,
    segs: [
      houseSeg(0, 10.36, [[1.05, C.plinth], [99, C.brick]], [R1], {
        nBays: 4, doorIdx: 1, groundY: [1.05, 3.15], doorY: [0.25, 3.15], winW: 0.95,
      }),
      houseSeg(10.36, 12.61, [[1.05, C.plinth], [99, C.brick]], [R1, [7.00, 8.20]], {
        nBays: 1, doorIdx: 0, groundY: [1.05, 3.15], doorY: [0.25, 3.15], winW: 0.92,
      }),
      houseSeg(12.61, 17.72, [[1.05, C.plinth], [99, C.brick]], [R1], {
        nBays: 2, doorIdx: 1, groundY: [1.05, 3.15], doorY: [0.25, 3.15], winW: 0.95,
      }),
      houseSeg(17.72, 21.19, [[1.05, C.plinth], [99, C.brick]], [R1, [7.00, 8.20]], {
        nBays: 2, doorIdx: 0, groundY: [1.05, 3.15], doorY: [0.25, 3.15], winW: 0.92,
      }),
      houseSeg(21.19, 34.84, [[1.05, C.plinth], [99, C.brick]], [R1], {
        nBays: 5, doorIdx: [1, 3], groundY: [1.05, 3.15], doorY: [0.25, 3.15], winW: 1.00,
      }),
      houseSeg(34.84, 37.45, [[1.05, C.plinth], [99, C.brick]], [R1, [7.00, 8.20]], {
        nBays: 1, doorIdx: 0, groundY: [1.05, 3.15], doorY: [0.25, 3.15], winW: 0.95,
      }),
      houseSeg(37.45, 40.88, [[1.05, C.plinth], [99, C.brick]], [R1], {
        nBays: 2, doorIdx: 0, groundY: [1.05, 3.15], doorY: [0.25, 3.15], winW: 0.95,
      }),
      houseSeg(40.88, 48.92, [[1.05, C.plinth], [99, C.brick]], [R1, [7.00, 8.35]], {
        nBays: 3, doorIdx: 1, groundY: [1.05, 3.15], doorY: [0.25, 3.15], winW: 1.00,
      }),
      houseSeg(48.92, 56.97, [[1.05, C.plinth], [99, C.brick]], [R1], {
        nBays: 3, doorIdx: 1, groundY: [1.05, 3.15], doorY: [0.25, 3.15], winW: 1.00,
      }),
      shopSeg(56.97, 65.06, [[3.20, C.charcoal], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 1, shopCols: 3, winW: 1.05,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fSouth);
      withSink(0.24, () => {
        for (const [s0, s1] of [[0.25, 15.90], [16.30, 40.65], [41.10, 43.00], [46.40, 56.75]] as const) {
          drawCorniceAt(tools, F, s0, s1, 8.05, 8.50, C.stone, 4, undefined, fl((s0 + s1) / 2));
        }
        drawCorniceAt(tools, F, 57.30, 60.05, 12.35, 12.95, C.stone, 2, undefined, fl(58.6));
        drawCorniceAt(tools, F, 62.15, 64.85, 12.35, 12.95, C.stone, 2, undefined, fl(63.5));
      });
    },
  };

  const {isPlain, zoneForWall} = defaultWeteringZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fSpiegelNW, fSpiegelSW, fEersteN, fWetering, fSouth]),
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
