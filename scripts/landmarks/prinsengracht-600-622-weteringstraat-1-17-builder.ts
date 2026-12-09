import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './prinsengracht-600-622-weteringstraat-1-17-footprints.json';
import {
  bayRow,
  C,
  defaultWeteringZone,
  DOOR,
  drawCorniceAt,
  drawGableTrimAt,
  drawOrielAt,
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
  SASH,
  SHOP,
  shopSeg,
  withSink,
  type MultiPandSrc,
} from './ah03-nw-kit';

/**
 * Prinsengracht 600-622 & Weteringstraat 1-17 (13 pands):
 * Tall 1920s Prinsengracht 612 brick wing with horizontal stone ground bands and projecting 1st-floor
 * erker bay, #600-610 canal houses (including 1888 monument #600 and white-painted #602), and
 * Weteringstraat 1-17 townhouses.
 */
export function buildPrinsengracht600622Weteringstraat117(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // North canal front along Prinsengracht (#612C -> #600, E to W)
  const fPrinsen: Front = {
    tag: 'w01-13',
    a: [51.60, 3.80],
    b: [-2.20, -8.90],
    n: norm2(-(-8.90 - 3.80), -2.20 - 51.60),
    ownEdge: true,
    segs: [
      // #612A-C east section (p6, s 0..8.64, yt=17.11)
      shopSeg(0, 8.64, [[3.25, C.stone], [99, C.red]], [R1, R2, R3, [12.75, 14.55]], {
        nBays: 3, doorIdx: 1, shopCols: 3, winW: 1.05,
      }),
      // #612A-C projecting brick center + erker (p6, s 9.08..20.64, yt=19.60..21.38)
      {
        s: [9.08, 20.64],
        bands: [[1.10, C.stone], [2.25, C.red], [3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 11.20, w: 1.25, y: [0.95, 2.95], o: {...SASH(2)}},
          {s: 14.40, w: 2.65, y: [0.25, 3.15], o: SHOP(2, C.dark)},
          {s: 18.20, w: 1.25, y: [0.95, 2.95], o: {...SASH(2)}},
          {s: 11.20, w: 1.15, y: [4.35, 6.75], o: {...SASH(2)}},
          {s: 18.20, w: 1.15, y: [4.35, 6.75], o: {...SASH(2)}},
          ...bayRow(9.45, 20.25, 4, [R2, R3, [12.85, 14.65]], {margin: 0.45, winW: 1.15}),
        ],
      },
      // #612A-C west section (p6, s 20.84..29.31, yt=17.12)
      shopSeg(20.84, 29.31, [[3.25, C.stone], [99, C.red]], [R1, R2, R3, [12.75, 14.55]], {
        nBays: 3, doorIdx: 1, shopCols: 3, winW: 1.05,
      }),
      // #610 (p5, s 29.37..33.57, st=8.94)
      houseSeg(29.37, 33.57, [[1.05, C.plinth], [99, C.brick]], [R1, [7.00, 8.45]], {
        nBays: 2, doorIdx: 0, groundY: [1.05, 3.15], doorY: [0.30, 3.15], winW: 0.92,
      }),
      // #608 (p4, s 33.57..37.79, st=12.38)
      houseSeg(33.57, 37.79, [[1.10, C.plinth], [99, C.charcoal]], [R1, R2, R3], {
        nBays: 2, doorIdx: 1, groundY: [1.10, 3.20], doorY: [0.95, 3.20], winW: 0.92,
      }),
      // #606 (p3, s 37.79..41.93, st=9.43)
      houseSeg(37.79, 41.93, [[1.05, C.plinth], [99, C.brick]], [R1, [7.00, 8.65]], {
        nBays: 2, doorIdx: 0, groundY: [1.05, 3.15], doorY: [0.30, 3.15], winW: 0.92,
      }),
      // #604 (p2, s 41.93..45.96, st=8.32)
      houseSeg(41.93, 45.96, [[1.05, C.plinth], [99, C.red]], [R1], {
        nBays: 2, doorIdx: 1, groundY: [1.05, 3.15], doorY: [0.30, 3.15], winW: 0.92,
      }),
      // #602 white-painted canal house (p1, s 45.96..49.96, yt=13.19)
      houseSeg(45.96, 49.96, [[1.10, C.plinth], [99, C.stone]], [R1, R2, R3], {
        nBays: 2, doorIdx: 0, groundY: [1.10, 3.20], doorY: [0.95, 3.20], winW: 0.95,
      }),
      // #600 1888 monument corner house (p0, s 49.96..55.22, yt=14.10)
      shopSeg(49.96, 55.22, [[3.25, C.charcoal], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 1, shopCols: 2, winW: 0.95,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fPrinsen);
      withSink(0.24, () => {
        drawCorniceAt(tools, F, 0.25, 8.45, 16.30, 16.90, C.stone, 4, undefined, fl(4.3));
        drawPortalAt(tools, F, 14.40, 0.25, 3.55, 3.10, C.stone, fl(14.40));
        drawOrielAt(tools, F, 14.40, 4.00, 7.20, 2.35, 0.72, C.stone, C.flatRoof, fl(14.40));
        drawCorniceAt(tools, F, 21.00, 29.10, 16.30, 16.90, C.stone, 4, undefined, fl(25.0));
        drawGableTrimAt(tools, F, 31.47, 8.95, 3.80, 12.70, C.stone, true, fl(31.47));
        drawStoopAt(tools, F, 36.70, 1.45, 0.95, 0.85, true, fl(36.70));
        drawGableTrimAt(tools, F, 35.68, 12.35, 3.80, 12.75, C.stone, false, fl(35.68));
        drawGableTrimAt(tools, F, 39.86, 9.40, 3.80, 10.65, C.stone, false, fl(39.86));
        drawGableTrimAt(tools, F, 43.95, 8.30, 3.70, 10.40, C.stone, true, fl(43.95));
        drawStoopAt(tools, F, 46.90, 1.45, 0.95, 0.85, true, fl(46.90));
        drawCorniceAt(tools, F, 46.15, 49.75, 12.40, 13.00, C.stone, 3, undefined, fl(47.9));
        drawCorniceAt(tools, F, 50.15, 55.00, 13.30, 13.95, C.stone, 3, undefined, fl(52.5));
      });
    },
  };

  // West street front along Weteringstraat (#1 -> #15, N to S)
  const fWeteringW: Front = {
    tag: 'w03-283',
    a: [-2.20, -8.90],
    b: [-12.00, 34.70],
    n: norm2(-(34.70 - -8.90), -12.00 - (-2.20)),
    ownEdge: true,
    segs: [
      // #1 Prinsengracht 600 return (p0, s 0..13.18, yt=12.02..14.28)
      houseSeg(0, 13.18, [[1.10, C.charcoal], [99, C.brick]], [R1, R2], {
        nBays: 5, doorIdx: 2, groundY: [1.05, 3.20], doorY: [0.30, 3.20], winW: 1.00,
      }),
      // #3 (p7, s 13.18..17.76, st=11.20)
      houseSeg(13.18, 17.76, [[1.05, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 2, doorIdx: 0, groundY: [1.05, 3.15], doorY: [0.30, 3.15], winW: 0.95,
      }),
      // #5 (p8, s 17.77..25.89, yt=8.65..8.75)
      houseSeg(17.77, 25.89, [[1.05, C.plinth], [99, C.brick]], [R1], {
        nBays: 3, doorIdx: 1, groundY: [1.05, 3.15], doorY: [0.30, 3.15], winW: 1.00,
      }),
      // #9 (p9, s 26.15..29.99, yt=9.54)
      houseSeg(26.15, 29.99, [[1.05, C.plinth], [99, C.red]], [R1, [7.00, 8.85]], {
        nBays: 2, doorIdx: 0, groundY: [1.05, 3.15], doorY: [0.30, 3.15], winW: 0.90,
      }),
      // #11 (p10, s 30.37..34.60, st=6.95/yt=8.50)
      houseSeg(30.37, 34.60, [[1.05, C.plinth], [99, C.brick]], [[4.15, 6.35]], {
        nBays: 2, doorIdx: 1, groundY: [1.05, 3.15], doorY: [0.30, 3.15], winW: 0.90,
      }),
      // #13 (p11, s 34.60..38.82, st=6.44)
      houseSeg(34.60, 38.82, [[1.05, C.plinth], [99, C.brick]], [[4.00, 5.95]], {
        nBays: 2, doorIdx: 0, groundY: [1.05, 3.15], doorY: [0.30, 3.15], winW: 0.90,
      }),
      // #15 (p12, s 38.82..44.74, yt=10.33)
      houseSeg(38.82, 44.74, [[1.05, C.plinth], [99, C.brick]], [R1, [7.15, 9.05]], {
        nBays: 3, doorIdx: 1, groundY: [1.05, 3.15], doorY: [0.30, 3.15], winW: 0.95,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fWeteringW);
      withSink(0.24, () => {
        drawCorniceAt(tools, F, 0.25, 11.80, 13.10, 13.70, C.stone, 4, undefined, fl(6.0));
        drawCorniceAt(tools, F, 13.35, 17.55, 10.55, 11.10, C.stone, 2, undefined, fl(15.5));
        drawCorniceAt(tools, F, 17.95, 25.65, 7.95, 8.50, C.stone, 4, undefined, fl(21.8));
        drawGableTrimAt(tools, F, 36.70, 6.45, 3.80, 10.05, C.stone, false, fl(36.70));
        drawCorniceAt(tools, F, 39.00, 44.50, 9.60, 10.15, C.stone, 3, undefined, fl(41.8));
      });
    },
  };

  // Courtyard east flank of #612A-C (p6, S to N)
  const fCourtyardE: Front = {
    tag: 'w02-193',
    a: [46.30, 27.00],
    b: [51.60, 3.80],
    n: norm2(-(3.80 - 27.00), 51.60 - 46.30),
    ownEdge: true,
    segs: [
      shopSeg(0, 23.80, [[3.20, C.stone], [99, C.red]], [R1, R2, R3], {
        nBays: 8, doorIdx: 3, shopCols: 4, winW: 1.10,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fCourtyardE);
      withSink(0.24, () => {
        drawSpeklagenAt(tools, F, 1.50, 23.50, [3.35, 6.65], C.stone, fl(12.0));
        drawCorniceAt(tools, F, 1.60, 23.50, 16.50, 17.10, C.stone, 6, undefined, fl(12.5));
      });
    },
  };

  const {isPlain, zoneForWall} = defaultWeteringZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fPrinsen, fWeteringW, fCourtyardE]),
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
