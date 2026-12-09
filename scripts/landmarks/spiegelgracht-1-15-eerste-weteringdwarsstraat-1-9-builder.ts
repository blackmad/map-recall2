import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './spiegelgracht-1-15-eerste-weteringdwarsstraat-1-9-footprints.json';
import {
  bayRow,
  C,
  defaultWeteringZone,
  DOOR,
  drawAwningAt,
  drawCorniceAt,
  drawDormerAt,
  drawGablePeakAt,
  drawGableTrimAt,
  drawOrielAt,
  drawPilastersAt,
  drawShuttersAt,
  frontOutFn,
  norm2,
  orientFronts,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  safeBayRow,
  SASH,
  SHOP,
  shopSeg,
  slab,
  withSink,
  type MultiPandSrc,
} from './ah03-nw-kit';

/**
 * Spiegelgracht 1-15, Prinsengracht 568-570 & Eerste Weteringdwarsstraat 1-9 (11 pands):
 * Prinsengracht 568 Cafe Heuvel & #570 corner, Spiegelgracht 1-15 antique-quarter shopfronts
 * including #11 neck gable and #13 loom-house with red-white hourglass hoist shutters,
 * #15 corner gable, and Eerste Weteringdwarsstraat 1-9 weaver/carriage gables.
 */
export function buildSpiegelgracht115EersteWeteringdwarsstraat19(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // West canal front along Spiegelgracht (#1 -> #3 -> #5 -> #7 -> #9 -> #11 -> #13 -> #15)
  const fSpiegel: Front = {
    tag: 'w01-299',
    a: [-2.34, -3.69],
    b: [-24.26, 35.88],
    n: norm2(-0.875, -0.484),
    ownEdge: true,
    segs: [
      // Spiegelgracht 1 (Cafe Heuvel flank, s 0..7.00, yt=15.55..17.36)
      shopSeg(0, 7.00, [[3.35, C.charcoal], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, shopCols: 3, winW: 1.05,
      }),
      // Spiegelgracht 3 (s 7.00..14.03, step=10.54)
      shopSeg(7.00, 14.03, [[3.35, C.charcoal], [99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 0, shopCols: 3, winW: 1.05, upperOpts: {...SASH(2), frame: C.dark},
      }),
      // Spiegelgracht 5 (s 14.03..19.60, yt=9.38)
      shopSeg(14.03, 19.60, [[3.30, C.charcoal], [99, C.brick]], [R1, R2], {
        nBays: 2, doorIdx: 1, shopCols: 2, winW: 1.05,
      }),
      // Spiegelgracht 7 (s 19.60..23.75, step=12.60)
      shopSeg(19.60, 23.75, [[3.30, C.stone], [99, C.brick]], [R1, R2, R3], {
        nBays: 2, doorIdx: 0, shopCols: 2, winW: 0.90,
      }),
      // Spiegelgracht 9 (s 23.75..28.00, step=7.22..8.99)
      shopSeg(23.75, 28.00, [[3.25, C.stone], [99, C.brick]], [R1], {
        nBays: 2, doorIdx: 1, shopCols: 2, winW: 0.90,
      }),
      // Spiegelgracht 11 (s 28.00..31.70, step=8.44..9.21, neck gable)
      shopSeg(28.00, 31.70, [[3.35, C.red], [99, C.brick]], [R1], {
        nBays: 2, doorIdx: 1, shopCols: 2, winW: 0.85,
      }),
      // Spiegelgracht 13 (s 31.70..38.00, yt=10.32): historic loom/warehouse with central hoist bay
      {
        s: [31.70, 38.00],
        bands: [[3.20, C.brick], [99, C.brick]],
        wins: [
          {s: 32.55, w: 0.88, y: [0.25, 2.75], o: DOOR(C.dark)},
          {s: 34.85, w: 1.85, y: [0.25, 2.85], o: SHOP(2, C.dark)},
          {s: 37.15, w: 0.88, y: [0.55, 2.65], o: SASH(2)},
          ...[32.55, 37.15].flatMap(s => [
            {s, w: 0.82, y: R1, o: SASH(2)},
            {s, w: 0.82, y: R2, o: SASH(2)},
          ]),
          {s: 34.85, w: 1.55, y: R1, o: DOOR(C.dark)},
          {s: 34.85, w: 1.55, y: R2, o: DOOR(C.dark)},
        ],
      },
      // Spiegelgracht 15 west front (s 38.00..45.23, split around the 0.74 m entrance recess at s=41.6)
      {
        s: [38.00, 45.23],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: [
          {s: 39.75, w: 1.50, y: [0.35, 2.95], o: SHOP(2, C.dark)},
          {s: 43.30, w: 1.50, y: [0.35, 2.95], o: SHOP(2, C.dark)},
          ...[39.75, 43.30].flatMap(s => [
            {s, w: 1.15, y: R1, o: SASH(2)},
            {s, w: 1.15, y: R2, o: SASH(2)},
            {s, w: 1.05, y: R3, o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fSpiegel);
      withSink(0.24, () => {
        drawAwningAt(tools, F, 3.50, 3.10, 6.20, 0.80, C.copper, fl(3.50));
        drawCorniceAt(tools, F, 0.25, 6.75, 14.35, 14.95, C.stone, 4, undefined, fl(3.50));
        drawCorniceAt(tools, F, 7.20, 13.80, 10.05, 10.50, C.stone, 3, undefined, fl(10.50));
        drawCorniceAt(tools, F, 14.20, 19.40, 8.80, 9.32, C.stone, 3, undefined, fl(16.80));
        drawGableTrimAt(tools, F, 29.85, 8.60, 3.40, 10.75, C.stone, true, fl(29.85));
        drawShuttersAt(tools, F, 34.85, [R1, R2], 1.55, C.red, C.frame, fl(34.85));
        drawCorniceAt(tools, F, 38.20, 45.00, 13.85, 14.45, C.stone, 4, undefined, fl(41.50));
      });
    },
  };

  // North Prinsengracht canal front (#570 Van Onschatbare Waarde -> #568 Cafe Heuvel)
  const fPrins: Front = {
    tag: 'w05-13',
    a: [10.27, -2.02],
    b: [-0.64, -4.50],
    n: norm2(0.222, -0.975),
    ownEdge: true,
    segs: [
      // Prinsengracht 570 (s 0..6.42, yt=11.78..13.75)
      shopSeg(0, 6.42, [[3.45, C.walnut], [99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 1, shopCols: 2, winW: 1.05, upperOpts: {...SASH(2), frame: C.dark},
      }),
      // Prinsengracht 568 Cafe Heuvel (s 6.42..11.18, yt=15.63..17.26)
      shopSeg(6.42, 11.18, [[3.45, C.charcoal], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, shopCols: 2, winW: 0.90,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fPrins);
      withSink(0.24, () => {
        slab(tools, F.f, 3.20, 3.25, 5.80, 0.35, 0.22, C.walnut, fl(3.20) - 0.06);
        drawDormerAt(tools, F, 1.85, 10.65, 1.85, 1.55, 0.95, C.stone, C.flatRoof, fl(1.85));
        drawAwningAt(tools, F, 8.80, 3.25, 4.30, 0.85, C.copper, fl(8.80));
        drawCorniceAt(tools, F, 6.60, 10.95, 14.40, 15.05, C.stone, 3, 8.80, fl(8.80));
      });
    },
  };

  // South street front along Eerste Weteringdwarsstraat (#15 return -> #1 -> #3-5-7 -> #9)
  const fWds: Front = {
    tag: 'w02-193',
    a: [-22.73, 37.30],
    b: [12.12, 45.59],
    n: norm2(-0.226, 0.974),
    ownEdge: true,
    segs: [
      // Spiegelgracht 15 return on Eerste Wds (s 0..6.50 split around 0.77 m recess at s=2.7)
      {
        s: [0, 6.50],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: [
          {s: 1.25, w: 1.45, y: [0.35, 2.95], o: SHOP(2, C.dark)},
          {s: 4.30, w: 1.45, y: [0.35, 2.95], o: SHOP(2, C.dark)},
          ...[1.25, 4.30].flatMap(s => [
            {s, w: 1.15, y: R1, o: SASH(2)},
            {s, w: 1.15, y: R2, o: SASH(2)},
          ]),
        ],
      },
      {
        s: [6.50, 9.80],
        bands: [[3.45, C.brick], [99, C.brick]],
        wins: [
          {s: 7.35, w: 0.88, y: [0.25, 3.15], o: DOOR(C.walnut)},
          {s: 8.95, w: 0.88, y: [0.25, 3.15], o: DOOR(C.walnut)},
          ...safeBayRow(6.60, 9.70, 2, [R1, R2, R3], 13.8, {margin: 0.25, winW: 0.95}),
        ],
      },
      // Eerste Weteringdwarsstraat 1 (s 9.80..16.50, yt=10.10, oriel at s=12.60)
      {
        s: [9.80, 16.50],
        bands: [[3.20, C.stone], [99, C.plinth]],
        wins: [
          {s: 10.75, w: 0.90, y: [0.20, 2.75], o: DOOR(C.dark)},
          {s: 14.00, w: 3.40, y: [0.25, 2.85], o: SHOP(3, C.dark)},
          {s: 15.45, w: 1.05, y: R1, o: SASH(2)},
          {s: 15.45, w: 1.05, y: R2, o: SASH(2)},
        ],
      },
      // Eerste Weteringdwarsstraat 3-5-7 (s 16.50..29.60, step=7.18..9.80)
      {
        s: [16.50, 29.60],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 18.80, w: 3.10, y: [0.25, 2.95], o: SHOP(3, C.dark)},
          {s: 23.00, w: 3.30, y: [0.25, 2.95], o: SHOP(3, C.dark)},
          {s: 27.20, w: 3.30, y: [0.25, 2.95], o: SHOP(3, C.dark)},
          ...bayRow(16.80, 29.30, 6, [[3.85, 6.10], [6.80, 8.75]], {margin: 0.35, winW: 1.05}),
        ],
      },
      // Eerste Weteringdwarsstraat 9 (s 29.60..35.82, step=6.48, yt=11.34)
      {
        s: [29.60, 35.82],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 30.35, w: 0.80, y: [0.25, 2.95], o: DOOR(C.dark)},
          {s: 33.10, w: 3.20, y: [0.25, 2.95], o: SHOP(4, C.dark)},
          ...bayRow(29.85, 35.55, 3, [[3.80, 5.90]], {margin: 0.35, winW: 0.98}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fWds);
      withSink(0.24, () => {
        drawCorniceAt(tools, F, 0.25, 5.10, 9.85, 10.35, C.stone, 3, undefined, fl(2.60));
        slab(tools, F.f, 8.15, 11.45, 1.45, 0.26, 0.24, C.stone, fl(8.15) - 0.06);
        slab(tools, F.f, 8.15, 14.95, 0.16, 0.16, 0.85, C.walnut, fl(8.15) - 0.06);
        drawOrielAt(tools, F, 12.60, 3.60, 9.20, 2.40, 0.65, C.stone, C.frame, fl(12.60));
        drawPilastersAt(tools, F, [16.70, 20.90, 25.10, 29.40], 0.20, 3.20, 0.26, C.stone, fl(23.00), 0.14);
        slab(tools, F.f, 18.80, 10.10, 0.95, 1.25, 0.16, C.charcoal, fl(18.80) - 0.04);
        slab(tools, F.f, 18.80, 12.25, 0.16, 0.16, 0.90, C.walnut, fl(18.80) - 0.06);
        drawGableTrimAt(tools, F, 22.95, 9.45, 3.40, 12.25, C.stone, true, fl(22.95));
        drawGableTrimAt(tools, F, 27.15, 9.45, 3.40, 12.25, C.stone, true, fl(27.15));
        slab(tools, F.f, 32.70, 7.60, 0.95, 1.30, 0.16, C.charcoal, fl(32.70) - 0.04);
        slab(tools, F.f, 32.70, 10.80, 0.16, 0.16, 0.90, C.walnut, fl(32.70) - 0.06);
      });
    },
  };

  const {isPlain, zoneForWall} = defaultWeteringZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fSpiegel, fPrins, fWds]),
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
