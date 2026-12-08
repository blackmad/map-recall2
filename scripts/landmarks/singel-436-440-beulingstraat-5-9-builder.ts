import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './singel-436-440-beulingstraat-5-9-footprints.json';
import {
  bayRow,
  C,
  defaultCanalZone,
  drawCorniceAt,
  drawGableTrimAt,
  drawPortalAt,
  drawStoopAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  RIBBON,
  SHOP,
  type MultiPandSrc,
} from './ag01-east-kit';

/**
 * Singel 436-440 & Beulingstraat 5-9 (5 pands):
 * Singel 436 curved charcoal canal house with high stoop & bell gable wrapping down Beulingstraat
 * past a concrete-frame infill bay into #5-#7 brick house & #9 charcoal shopfront house, plus
 * Singel 438-440 gables along the Singel canalfront.
 */
export function buildSingel436440Beulingstraat59(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fBeul: Front = {
    tag: 'w01-330',
    a: [5.48, -17.86],
    b: [-21.86, -2.08],
    n: norm2(-0.5000, -0.8660),
    ownEdge: true,
    segs: [
      // Singel 436 Beulingstraat wing (p0, s 0..8.11 modern stone/concrete infill + 8.11..17.89 dark charcoal)
      {
        s: [0, 8.11],
        bands: [[99, C.stone]],
        wins: bayRow(0, 8.11, 3, [[0.35, 3.15], [4.15, 6.75], [7.65, 9.95], [10.65, 12.45]], {margin: 0.45, winW: 1.55, sashO: RIBBON(2, 1)}),
      },
      {
        s: [8.11, 17.89],
        bands: [[1.65, C.plinth], [99, C.charcoal]],
        wins: bayRow(8.11, 17.89, 4, [[1.85, 4.05], R1, R2, [10.35, 12.15]], {doorIdx: 0, margin: 0.65, winW: 1.15}),
      },
      // Beulingstraat 5-7 (p3, s 18.39..26.82, yt=11.80..12.83)
      {
        s: [18.39, 26.82],
        bands: [[3.25, C.red], [99, C.red]],
        wins: bayRow(18.39, 26.82, 4, [[0.35, 2.85], R1, R2], {doorIdx: 1, margin: 0.55, winW: 1.00}),
      },
      // Beulingstraat 9 (p4, s 27.11..31.57, yt=10.01..12.25)
      {
        s: [27.11, 31.57],
        bands: [[3.45, C.stone], [99, C.charcoal]],
        wins: [
          {s: 28.45, w: 1.50, y: [0.25, 2.95], o: SHOP(2)},
          {s: 30.35, w: 1.00, y: [0.25, 2.95], o: SHOP(1, C.dark)},
          ...bayRow(27.11, 31.57, 2, [R1, R2], {margin: 0.50, winW: 1.05}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fb = frontOutFn(src, fBeul);
      drawStoopAt(tools, F, 9.50, 1.75, 1.55, 1.40, true, fb(9.50));
      drawCorniceAt(tools, F, 0.10, 8.05, 12.50, 13.15, C.plinth, 0, undefined, fb(4.05));
      drawGableTrimAt(tools, F, 13.00, 12.70, 5.20, 16.50, C.stone, true, fb(13.00));
      drawCorniceAt(tools, F, 18.45, 26.75, 11.15, 11.75, C.stone, 4, undefined, fb(22.60));
      drawCorniceAt(tools, F, 27.25, 31.40, 9.10, 9.60, C.frame, 2, undefined, fb(29.34));
    },
  };

  const fSingel: Front = {
    tag: 'w02-50',
    a: [19.27, -1.35],
    b: [5.40, -17.90],
    n: norm2(0.7660, -0.6420),
    ownEdge: true,
    segs: [
      // #440 (p2, s 0..4.31, st=10.68, yt=14.08)
      {
        s: [0, 4.31],
        bands: [[1.65, C.plinth], [99, C.brick]],
        wins: bayRow(0, 4.31, 2, [[1.85, 4.05], R1, R2], {doorIdx: 0, margin: 0.45, winW: 0.95}),
      },
      // #438 (p1, s 4.31..7.92, st=12.23, yt=15.75)
      {
        s: [4.31, 7.92],
        bands: [[1.65, C.plinth], [99, C.stone]],
        wins: bayRow(4.31, 7.92, 2, [[1.85, 4.05], R1, R2, [10.15, 11.75]], {doorIdx: 1, margin: 0.40, winW: 0.88}),
      },
      // #436 (p0, s 7.92..21.60, st=12.67..13.89, yt=18.08)
      {
        s: [7.92, 21.60],
        bands: [[1.75, C.plinth], [99, C.charcoal]],
        wins: bayRow(7.92, 21.60, 5, [[1.95, 4.25], [5.05, 7.35], [8.15, 10.25], [11.05, 12.65]], {doorIdx: 3, margin: 0.85, winW: 1.25}),
      },
    ],
    extra: (tools, F) => {
      const fs = frontOutFn(src, fSingel);
      drawGableTrimAt(tools, F, 2.15, 10.68, 3.60, 13.85, C.stone, true, fs(2.15));
      drawGableTrimAt(tools, F, 6.11, 12.23, 3.10, 15.55, C.stone, true, fs(6.11));
      drawStoopAt(tools, F, 16.95, 2.00, 1.70, 1.50, true, fs(16.95));
      drawPortalAt(tools, F, 16.95, 1.85, 4.45, 1.70, C.frame, fs(16.95));
      drawGableTrimAt(tools, F, 14.76, 13.30, 5.40, 17.85, C.stone, true, fs(14.76));
    },
  };

  // #9 Oude Spiegelstraat flank (w05-231)
  const fWest: Front = {
    tag: 'w05-231',
    a: [-21.82, -1.42],
    b: [-12.46, 13.13],
    n: norm2(-0.8410, 0.5410),
    ownEdge: true,
    segs: [
      {
        s: [0, 11.30],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: bayRow(0, 11.30, 3, [[0.35, 2.95], R1, R2], {doorIdx: 1, margin: 0.70, winW: 1.15}),
      },
      {
        s: [11.30, 13.15],
        bands: [[3.45, C.stone]],
        wins: [],
      },
      {
        s: [13.15, 17.30],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: bayRow(13.15, 17.30, 1, [[0.35, 2.95], R1], {margin: 0.65, winW: 1.10}),
      },
    ],
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fBeul, fSingel, fWest],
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
