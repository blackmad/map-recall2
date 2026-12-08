import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './beulingstraat-2-14-herengracht-397-401-footprints.json';
import {
  bayRow,
  C,
  defaultCanalZone,
  drawCorniceAt,
  drawGableTrimAt,
  drawJulietRailAt,
  drawPortalAt,
  drawStoopAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  R4,
  RIBBON,
  SASH,
  SHOP,
  type MultiPandSrc,
} from './ag01-east-kit';

/**
 * Beulingstraat 2-14, Herengracht 397-401 & Singel 426-428 (9 pands):
 * Herengracht 397-401 charcoal canal houses with stoops turning into Beulingstraat 2-14
 * (#8-#14 stone-framed warehouse shopfronts & #2-#6 brick/charcoal row), Singel 428 1970
 * concrete-frame modern canal house, and Singel 426 pale ochre Beulingsloot flank.
 */
export function buildBeulingstraat214Herengracht397401(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fBeul: Front = {
    tag: 'w01-150',
    a: [-26.36, 30.08],
    b: [39.66, -8.04],
    n: norm2(0.5000, 0.8660),
    ownEdge: true,
    segs: [
      // Herengracht 401 Beulingstraat corner (p2, s 0..11.77, yt=17.69..18.75)
      {
        s: [0, 11.77],
        bands: [[1.75, C.plinth], [99, C.charcoal]],
        wins: bayRow(0, 11.77, 4, [[1.95, 4.15], R1, R2, R3], {doorIdx: 1, margin: 0.75, winW: 1.15}),
      },
      // Beulingstraat 8-14 (p3, s 12.03..33.70, st=10.40, yt=11.08): stone shopfront framing
      {
        s: [12.03, 33.70],
        bands: [[3.55, C.stone], [99, C.brick]],
        wins: [
          ...bayRow(12.03, 33.70, 5, [[0.30, 2.95]], {doorIdx: [0, 4], margin: 0.75, winW: 2.35, sashO: SHOP(3)}),
          ...bayRow(12.03, 33.70, 5, [[4.15, 6.55], [7.35, 9.65]], {margin: 0.75, winW: 2.05, sashCols: 3}),
        ],
      },
      // #6 (p4, s 33.70..40.27, yt=15.56)
      {
        s: [33.70, 40.27],
        bands: [[1.65, C.plinth], [99, C.brick]],
        wins: bayRow(33.70, 40.27, 3, [[1.85, 4.05], R1, R2, R3], {doorIdx: 0, margin: 0.55, winW: 1.00}),
      },
      // #4 (p5, s 40.97..55.73, yt=12.62..16.83)
      {
        s: [40.97, 55.73],
        bands: [[1.65, C.plinth], [99, C.brick]],
        wins: bayRow(40.97, 55.73, 5, [[1.85, 4.05], R1, R2, R3], {doorIdx: 2, margin: 0.75, winW: 1.10}),
      },
      // #2 / Singel corner (p7, s 55.73..76.23, yt=13.86)
      {
        s: [55.73, 76.23],
        bands: [[1.65, C.plinth], [99, C.charcoal]],
        wins: bayRow(55.73, 76.23, 7, [[1.85, 4.05], R1, R2, R3], {doorIdx: 3, margin: 0.85, winW: 1.15}),
      },
    ],
    extra: (tools, F) => {
      const fb = frontOutFn(src, fBeul);
      drawCorniceAt(tools, F, 6.45, 11.40, 17.85, 18.45, C.frame, 3, undefined, fb(8.90));
      for (const sx of [16.5, 22.8, 29.1]) drawJulietRailAt(tools, F, sx, 7.35, 1.95, C.charcoal, fb(sx));
      drawCorniceAt(tools, F, 12.20, 33.50, 10.25, 10.90, C.stone, 8, undefined, fb(22.86));
      drawCorniceAt(tools, F, 33.90, 40.05, 14.70, 15.35, C.frame, 3, undefined, fb(36.98));
      drawGableTrimAt(tools, F, 51.72, 14.24, 3.40, 16.65, C.stone, true, fb(51.72));
      drawCorniceAt(tools, F, 56.10, 75.70, 12.60, 13.20, C.frame, 8, undefined, fb(65.98));
    },
  };

  const fHer: Front = {
    tag: 'w03-272',
    a: [-25.50, 0.69],
    b: [-26.59, 28.57],
    n: norm2(-0.9990, -0.0390),
    ownEdge: true,
    segs: [
      // #397 (p0, s 0..7.23, st=10.15, yt=12.86)
      {
        s: [0, 7.23],
        bands: [[1.65, C.plinth], [99, C.brick]],
        wins: bayRow(0, 7.23, 3, [[1.85, 4.05], R1, R2], {doorIdx: 0, margin: 0.55, winW: 1.00}),
      },
      // #399 (p1, s 7.23..14.98, yt=17.80..19.96)
      {
        s: [7.23, 14.98],
        bands: [[1.75, C.plinth], [99, C.charcoal]],
        wins: bayRow(7.23, 14.98, 3, [[1.95, 4.15], [4.95, 7.25], [8.05, 10.15], [10.95, 12.75]], {doorIdx: 0, margin: 0.65, winW: 1.15}),
      },
      // #401 (p2, s 14.98..27.91, yt=18.94)
      {
        s: [14.98, 27.91],
        bands: [[1.75, C.plinth], [99, C.charcoal]],
        wins: bayRow(14.98, 27.91, 4, [[1.95, 4.15], [4.95, 7.25], [8.05, 10.15], [10.95, 12.75]], {doorIdx: 1, margin: 0.85, winW: 1.25}),
      },
    ],
    extra: (tools, F) => {
      const fh = frontOutFn(src, fHer);
      drawStoopAt(tools, F, 1.35, 1.65, 1.50, 1.35, true, fh(1.35));
      drawGableTrimAt(tools, F, 1.51, 10.15, 2.80, 12.65, C.stone, true, fh(1.51));
      drawStoopAt(tools, F, 8.60, 1.85, 1.60, 1.45, true, fh(8.60));
      drawPortalAt(tools, F, 8.60, 1.75, 4.25, 1.60, C.frame, fh(8.60));
      drawCorniceAt(tools, F, 7.50, 14.70, 16.85, 17.45, C.frame, 4, undefined, fh(11.10));
      drawStoopAt(tools, F, 19.65, 2.00, 1.65, 1.50, true, fh(19.65));
      drawCorniceAt(tools, F, 16.25, 27.50, 17.95, 18.55, C.frame, 6, undefined, fh(21.44));
    },
  };

  const fSingel: Front = {
    tag: 'w04-50',
    a: [39.52, -8.05],
    b: [23.53, -27.14],
    n: norm2(0.7660, -0.6420),
    ownEdge: true,
    segs: [
      // Beulingstraat 2 / Singel 430 (p7, s 0..11.76, st=13.86..16.71, yt=18.80)
      {
        s: [0, 11.76],
        bands: [[1.75, C.plinth], [99, C.charcoal]],
        wins: bayRow(0, 11.76, 4, [[1.95, 4.15], [4.95, 7.25], [8.05, 10.15], [10.95, 12.75]], {doorIdx: 2, margin: 0.70, winW: 1.15}),
      },
      // Singel 428 (p6, s 12.33..18.47, yt=16.82..19.57): 1970 modern concrete-frame grachtenpand
      {
        s: [12.33, 18.47],
        bands: [[99, C.stone]],
        wins: [
          ...bayRow(12.33, 18.47, 3, [[0.35, 3.35], [4.15, 7.15], [7.95, 10.65], [11.45, 13.85]], {margin: 0.35, winW: 1.45, sashO: RIBBON(2, 1)}),
        ],
      },
      // Singel 426 (p8, s 18.45..24.91, st=13.70, yt=16.66)
      {
        s: [18.45, 24.91],
        bands: [[3.45, C.plinth], [99, C.tile]],
        wins: bayRow(18.45, 24.91, 3, [[0.45, 2.95], R1, R2, R3], {doorIdx: 1, margin: 0.55, winW: 1.00}),
      },
    ],
    extra: (tools, F) => {
      const fs = frontOutFn(src, fSingel);
      drawStoopAt(tools, F, 7.15, 1.85, 1.60, 1.45, true, fs(7.15));
      drawGableTrimAt(tools, F, 3.09, 15.00, 2.20, 18.30, C.stone, false, fs(3.09) + 0.04);
      drawCorniceAt(tools, F, 7.75, 11.50, 16.85, 17.45, C.frame, 2, undefined, fs(9.60));
      // Singel 428 concrete floor spandrel bands
      for (const yB of [3.55, 7.35, 10.85, 14.05]) slab(tools, F.f, 15.40, yB, 5.95, 0.28, 0.16, C.plinth, fs(15.40) - 0.04);
      drawCorniceAt(tools, F, 18.55, 24.80, 13.05, 13.65, C.frame, 3, undefined, fs(21.68));
    },
  };

  // Singel 426 north Beulingsloot flank (w05-334, pale ochre/cream plaster)
  const fBeulingsloot: Front = {
    tag: 'w05-334',
    a: [23.78, -26.27],
    b: [8.27, -19.46],
    n: norm2(-0.4480, -0.8940),
    ownEdge: true,
    segs: [
      {
        s: [0, 16.91],
        bands: [[3.25, C.plinth], [99, C.tile]],
        wins: bayRow(0, 16.91, 4, [[0.45, 2.85], R1, R2, R3], {doorIdx: 0, margin: 0.95, winW: 1.15}),
      },
    ],
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fBeul, fHer, fSingel, fBeulingsloot],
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
