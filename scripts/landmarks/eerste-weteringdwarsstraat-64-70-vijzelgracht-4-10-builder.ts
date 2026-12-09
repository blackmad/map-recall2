import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './eerste-weteringdwarsstraat-64-70-vijzelgracht-4-10-footprints.json';
import {
  bayRow,
  C,
  defaultWeteringZone,
  DOOR,
  drawCanopyAt,
  drawCorniceAt,
  drawDormerAt,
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
  shopSeg,
  withSink,
  type MultiPandSrc,
} from './ah03-nw-kit';

/**
 * Eerste Weteringdwarsstraat 64-70 & Vijzelgracht 4-10 (9 pands):
 * Curved 1881 brown-brick apartment block #64-68A on both Eerste and Tweede Weteringdwarsstraat,
 * lower historic townhouses #70 and Vijzelgracht 4-8 with projecting entrance porch, and the tall
 * Vijzelgracht 10C corner block.
 */
export function buildEersteWeteringdwarsstraat6470Vijzelgracht410(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // North front along Eerste Weteringdwarsstraat (Vijzelgracht 4 -> #70 -> #68A -> #64, E to W)
  const fEerste: Front = {
    tag: 'w01-13',
    a: [36.41, 2.08],
    b: [-1.86, -6.55],
    n: norm2(-(-6.55 - 2.08), -1.86 - 36.41),
    ownEdge: true,
    segs: [
      // Vijzelgracht 4 return (p5, s 0..7.96, yt=8.42 on 0..4.05 and 6.86 on 4.06..7.96)
      houseSeg(0, 4.05, [[0.95, C.plinth], [99, C.brick]], [R1], {
        nBays: 2, doorIdx: 0, groundY: [0.95, 3.05], doorY: [0.25, 3.05], winW: 0.90,
      }),
      {
        s: [4.05, 7.96],
        bands: [[0.95, C.plinth], [99, C.brick]],
        wins: [
          {s: 6.00, w: 1.05, y: [0.95, 2.95], o: {...SASH(2)}},
          ...bayRow(4.25, 7.75, 2, [[3.85, 5.85]], {margin: 0.30, winW: 0.85}),
        ],
      },
      // Eerste Weteringdwarsstraat 70 (p4, s 7.96..13.40, yt=8.44)
      houseSeg(7.96, 13.40, [[1.05, C.plinth], [99, C.brick]], [R1], {
        nBays: 2, doorIdx: 1, groundY: [1.00, 3.15], doorY: [0.25, 3.15], winW: 1.00,
      }),
      // #68A (p3, s 13.40..19.97, yt=9.74)
      houseSeg(13.40, 19.97, [[1.05, C.plinth], [99, C.brick]], [R1, [6.85, 8.75]], {
        nBays: 3, doorIdx: 1, groundY: [0.90, 3.15], doorY: [0.20, 3.15], winW: 1.05,
      }),
      // #68 (p2, s 19.97..26.25, yt=9.86)
      houseSeg(19.97, 26.25, [[1.05, C.plinth], [99, C.brick]], [R1, [6.85, 8.75]], {
        nBays: 3, doorIdx: 1, groundY: [0.90, 3.15], doorY: [0.20, 3.15], winW: 1.05,
      }),
      // #66 (p1, s 26.25..32.81, yt=9.76)
      houseSeg(26.25, 32.81, [[1.05, C.plinth], [99, C.brick]], [R1, [6.85, 8.75]], {
        nBays: 3, doorIdx: 1, groundY: [0.90, 3.15], doorY: [0.20, 3.15], winW: 1.05,
      }),
      // #64 (p0, s 32.81..39.23, yt=9.83)
      houseSeg(32.81, 39.23, [[1.05, C.plinth], [99, C.brick]], [R1, [6.85, 8.75]], {
        nBays: 3, doorIdx: 0, groundY: [0.90, 3.15], doorY: [0.20, 3.15], winW: 1.05,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fEerste);
      withSink(0.24, () => {
        drawCorniceAt(tools, F, 0.25, 3.90, 7.75, 8.30, C.stone, 3, undefined, fl(2.0));
        drawCorniceAt(tools, F, 8.15, 13.20, 7.75, 8.30, C.stone, 3, undefined, fl(10.6));
        for (const [s0, s1] of [[13.60, 19.80], [20.15, 26.05], [26.45, 32.60], [33.00, 39.00]] as const) {
          const mid = (s0 + s1) / 2;
          drawCorniceAt(tools, F, s0, s1, 9.15, 9.68, C.stone, 4, undefined, fl(mid));
          drawDormerAt(tools, F, mid, 9.95, 1.35, 1.35, 0.95, C.stone, C.flatRoof, fl(mid) - 0.55);
        }
      });
    },
  };

  // East front along Vijzelgracht (#10C -> #8 -> #6 -> #4, S to N)
  const fVijzel: Front = {
    tag: 'w03-102',
    a: [29.99, 31.90],
    b: [36.72, 5.64],
    n: norm2(-(5.64 - 31.90), 36.72 - 29.99),
    ownEdge: true,
    segs: [
      // Vijzelgracht 10C (p8, s 0..6.14, yt=17.59/14.36)
      shopSeg(0, 6.14, [[3.30, C.charcoal], [99, C.brick]], [R1, R2, R3], {
        nBays: 2, doorIdx: 1, shopCols: 2, winW: 1.05,
      }),
      // Vijzelgracht 8 (p7, s 6.14..14.31, yt=8.40)
      houseSeg(6.14, 14.31, [[1.10, C.charcoal], [99, C.brick]], [R1], {
        nBays: 3, doorIdx: 0, groundY: [1.05, 3.25], doorY: [0.30, 3.25], winW: 1.05,
      }),
      // Vijzelgracht 6 (p6, s 14.31..22.31, yt=8.35) with projecting porch
      houseSeg(14.31, 22.31, [[1.10, C.charcoal], [99, C.brick]], [R1], {
        nBays: 3, doorIdx: 2, groundY: [1.05, 3.25], doorY: [0.30, 3.25], winW: 1.05,
      }),
      // Vijzelgracht 4 (p5, s 22.31..27.11, yt=7.10)
      {
        s: [22.31, 27.11],
        bands: [[1.05, C.charcoal], [99, C.brick]],
        wins: [
          {s: 23.45, w: 0.95, y: [0.25, 2.95], o: DOOR(C.dark)},
          {s: 25.55, w: 1.05, y: [1.05, 3.15], o: {...SASH(3)}},
          ...bayRow(22.65, 26.85, 2, [[3.85, 6.00]], {margin: 0.35, winW: 0.95, sashCols: 3}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fVijzel);
      withSink(0.24, () => {
        drawCorniceAt(tools, F, 0.25, 3.45, 13.10, 13.70, C.stone, 3, undefined, fl(1.8));
        drawCorniceAt(tools, F, 6.35, 11.75, 7.65, 8.20, C.stone, 3, undefined, fl(9.0));
        drawCanopyAt(tools, F, 19.65, 3.05, 1.85, 1.05, C.frame, C.stone, fl(19.65));
        drawCorniceAt(tools, F, 14.55, 22.10, 7.65, 8.20, C.stone, 4, undefined, fl(18.3));
        drawCorniceAt(tools, F, 22.50, 26.90, 6.50, 7.00, C.stone, 3, undefined, fl(24.7));
      });
    },
  };

  // South front along Tweede Weteringdwarsstraat opposite #65-75 (#64-68A, W to E)
  const fSouth64: Front = {
    tag: 'w02-193',
    a: [-4.39, 5.07],
    b: [19.50, 10.65],
    n: norm2(-(10.65 - 5.07), 19.50 - (-4.39)),
    ownEdge: true,
    segs: [
      houseSeg(0, 6.42, [[1.05, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, groundY: [0.95, 3.15], doorY: [0.25, 3.15], winW: 0.92,
      }),
      houseSeg(6.42, 12.83, [[1.05, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, groundY: [0.95, 3.15], doorY: [0.25, 3.15], winW: 0.92,
      }),
      houseSeg(12.83, 19.25, [[1.05, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, groundY: [0.95, 3.15], doorY: [0.25, 3.15], winW: 0.92,
      }),
      houseSeg(19.25, 24.53, [[1.05, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 2, doorIdx: 0, groundY: [0.95, 3.15], doorY: [0.25, 3.15], winW: 0.95,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fSouth64);
      withSink(0.24, () => {
        drawSpeklagenAt(tools, F, 0.30, 24.20, [3.35, 6.55], C.stone, fl(12.2));
        drawCorniceAt(tools, F, 0.25, 24.25, 11.80, 12.35, C.stone, 8, undefined, fl(12.2));
      });
    },
  };

  // Vijzelgracht 10C south wing facing Tweede Weteringdwarsstraat (W to E)
  const fSouth10C: Front = {
    tag: 'w02-193',
    a: [14.88, 30.71],
    b: [29.58, 33.78],
    n: norm2(-(33.78 - 30.71), 29.58 - 14.88),
    ownEdge: true,
    segs: [
      shopSeg(0, 15.02, [[3.25, C.charcoal], [99, C.brick]], [R1, R2, R3], {
        nBays: 5, doorIdx: 1, shopCols: 4, winW: 1.05,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fSouth10C);
      withSink(0.24, () => {
        drawCorniceAt(tools, F, 0.25, 14.75, 12.60, 13.20, C.stone, 5, undefined, fl(7.5));
      });
    },
  };

  // West end wall on #64 facing Eerste/Tweede Weteringdwarsstraat passage (N to S)
  const fWest: Front = {
    tag: 'w01-13',
    a: [-2.04, -5.72],
    b: [-4.39, 5.07],
    n: norm2(-(5.07 - -5.72), -4.39 - (-2.04)),
    ownEdge: true,
    segs: [
      houseSeg(0, 3.93, [[1.05, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 2, doorIdx: 0, groundY: [1.00, 3.15], doorY: [0.25, 3.15], winW: 0.90,
      }),
      houseSeg(3.93, 11.04, [[1.05, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 1, groundY: [1.00, 3.15], doorY: [0.25, 3.15], winW: 0.95,
      }),
    ],
  };

  const {isPlain, zoneForWall} = defaultWeteringZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fEerste, fVijzel, fSouth64, fSouth10C, fWest]),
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
