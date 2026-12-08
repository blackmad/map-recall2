import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './beulingstraat-13-27-herengracht-403-409-footprints.json';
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
  prepareEnsembleShellCustom,
  R1,
  R2,
  R3,
  RIBBON,
  SASH,
  SHOP,
  type MultiPandSrc,
} from './ag01-east-kit';

/**
 * Beulingstraat 13-27 & Herengracht 403-409 (11 pands):
 * #13-#27 narrow Beulingstraat houses (#23 1963 infill, #25-#27 gables) wrapping around
 * Herengracht 403 curved dark-brick corner into #405-#409 canal houses with raised stone stoops
 * and #409 rusticated sandstone ground storey on the south alley flank.
 */
export function buildBeulingstraat1327Herengracht403409(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShellCustom(source as unknown as MultiPandSrc, {levelGround: true, snapTol: false});

  const fBeul: Front = {
    tag: 'w01-330',
    a: [17.38, -19.03],
    b: [-21.79, 3.54],
    n: norm2(-0.4990, -0.8660),
    ownEdge: true,
    segs: [
      // Beulingstraat 13 (p8, s 0..4.14, st=6.89, yt=10.56)
      {
        s: [0, 4.14],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: bayRow(0, 4.14, 2, [[0.35, 2.85], [3.65, 5.85]], {doorIdx: 0, margin: 0.42, winW: 0.90}),
      },
      // #15 (p7, s 4.41..9.07, st=9.41, yt=13.98)
      {
        s: [4.41, 9.07],
        bands: [[1.35, C.plinth], [99, C.charcoal]],
        wins: bayRow(4.41, 9.07, 2, [[1.55, 3.75], R1, [7.25, 9.05]], {doorIdx: 1, margin: 0.50, winW: 1.00}),
      },
      // #17 (p6, s 9.07..12.89, st=8.80, yt=13.07)
      {
        s: [9.07, 12.89],
        bands: [[3.25, C.plinth], [99, C.brick]],
        wins: bayRow(9.07, 12.89, 2, [[0.35, 2.75], R1, [7.15, 8.55]], {doorIdx: 0, margin: 0.40, winW: 0.88}),
      },
      // #19 (p5, s 13.45..18.55, st=9.68, yt=11.81)
      {
        s: [13.45, 18.55],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: bayRow(13.45, 18.55, 3, [[0.35, 2.75], R1, [7.15, 9.05]], {doorIdx: 1, margin: 0.45, winW: 0.92}),
      },
      // #21 (p4, s 18.55..26.80, yt=11.55)
      {
        s: [18.55, 26.80],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: bayRow(18.55, 26.80, 4, [[0.35, 2.85], R1, R2], {doorIdx: 2, margin: 0.55, winW: 1.05}),
      },
      // #23 (p9, s 26.80..32.60, yt=10.95): 1963 infill
      {
        s: [26.80, 32.60],
        bands: [[3.15, C.charcoal], [99, C.stone]],
        wins: bayRow(26.80, 32.60, 2, [[0.35, 2.75], [3.65, 5.85], [6.75, 8.95]], {doorIdx: 0, margin: 0.55, winW: 1.55, sashO: RIBBON(2, 1)}),
      },
      // #25 (p10, s 32.88..38.51, st=10.15, yt=15.40)
      {
        s: [32.88, 38.51],
        bands: [[1.45, C.plinth], [99, C.brick]],
        wins: bayRow(32.88, 38.51, 3, [[1.65, 3.85], R1, R2], {doorIdx: 0, margin: 0.50, winW: 1.00}),
      },
      // #27 / Herengracht 403 flank (p2, s 38.51..45.23, st=12.31, yt=16.87)
      {
        s: [38.51, 45.23],
        bands: [[1.55, C.plinth], [99, C.charcoal]],
        wins: [
          ...bayRow(38.51, 45.23, 3, [[1.75, 3.95], R1, R2], {doorIdx: 2, margin: 0.55, winW: 1.05}),
          ...bayRow(38.51, 44.30, 3, [[10.15, 11.75]], {margin: 0.45, winW: 1.00}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fb = frontOutFn(src, fBeul);
      drawGableTrimAt(tools, F, 2.07, 6.89, 3.60, 10.35, C.stone, true, fb(2.07));
      drawGableTrimAt(tools, F, 6.74, 9.41, 3.90, 13.75, C.stone, true, fb(6.74));
      drawGableTrimAt(tools, F, 10.98, 8.80, 3.40, 12.85, C.stone, true, fb(10.98));
      drawCorniceAt(tools, F, 18.65, 26.70, 10.45, 10.95, C.frame, 4, undefined, fb(22.67));
      drawCorniceAt(tools, F, 26.90, 32.50, 10.30, 10.85, C.frame, 0, undefined, fb(29.70));
      drawGableTrimAt(tools, F, 35.69, 10.15, 4.40, 15.15, C.stone, true, fb(35.69));
      drawStoopAt(tools, F, 43.45, 1.65, 1.45, 1.25, true, fb(43.45));
      drawCorniceAt(tools, F, 38.60, 44.30, 11.75, 12.25, C.frame, 4, undefined, fb(41.45));
    },
  };

  const fHer: Front = {
    tag: 'w03-224',
    a: [-21.82, 3.67],
    b: [-6.42, 18.28],
    n: norm2(-0.6880, 0.7250),
    ownEdge: true,
    segs: [
      // #403 curved corner (p2, s 0..6.42, yt=12.52)
      {
        s: [0, 6.42],
        bands: [[1.65, C.plinth], [99, C.charcoal]],
        wins: bayRow(0, 6.42, 3, [[1.85, 4.05], R1, R2, [10.05, 11.75]], {doorIdx: 1, margin: 0.50, winW: 1.05}),
      },
      // #405 (p1, s 9.05..12.88, yt=12.90)
      {
        s: [9.05, 12.88],
        bands: [[1.65, C.plinth], [99, C.charcoal]],
        wins: bayRow(9.05, 12.88, 2, [[1.85, 4.05], R1, R2, [10.15, 11.85]], {doorIdx: 0, margin: 0.42, winW: 0.92}),
      },
      // #407 (p0, s 12.88..17.92, st=11.98, yt=16.16)
      {
        s: [12.88, 17.92],
        bands: [[1.65, C.plinth], [99, C.charcoal]],
        wins: bayRow(12.88, 17.92, 3, [[1.85, 4.05], R1, R2, [10.15, 11.65]], {doorIdx: 0, margin: 0.45, winW: 0.92}),
      },
      // #409 (p3, s 18.08..21.24, yt=11.41)
      {
        s: [18.08, 21.24],
        bands: [[3.55, C.stone], [99, C.brick]],
        wins: bayRow(18.08, 21.24, 2, [[0.35, 2.85], R1, [7.25, 9.55]], {doorIdx: 1, margin: 0.35, winW: 0.85}),
      },
    ],
    extra: (tools, F) => {
      const fh = frontOutFn(src, fHer);
      drawStoopAt(tools, F, 3.21, 1.85, 1.55, 1.40, true, fh(3.21));
      drawPortalAt(tools, F, 3.21, 1.65, 4.05, 1.55, C.frame, fh(3.21));
      drawCorniceAt(tools, F, 0.25, 2.00, 11.55, 12.05, C.frame, 2, undefined, fh(1.12));
      drawCorniceAt(tools, F, 2.15, 4.10, 11.55, 12.05, C.frame, 2, undefined, fh(3.12));
      drawCorniceAt(tools, F, 4.25, 5.95, 11.55, 12.05, C.frame, 2, undefined, fh(5.10));
      drawStoopAt(tools, F, 11.10, 2.40, 1.55, 1.50, true, fh(11.10));
      drawCorniceAt(tools, F, 9.12, 12.80, 12.10, 12.75, C.frame, 3, undefined, fh(10.96));
      drawPortalAt(tools, F, 13.85, 1.65, 4.05, 1.45, C.frame, fh(13.85));
      drawGableTrimAt(tools, F, 15.40, 11.98, 4.20, 15.95, C.stone, true, fh(15.40));
      drawCorniceAt(tools, F, 19.35, 21.15, 10.70, 11.20, C.frame, 2, undefined, fh(20.25));
    },
  };

  // #409 south flank along alley (w04-121, rusticated stone base + brick upper)
  const fFlank: Front = {
    tag: 'w04-121',
    a: [-6.50, 18.37],
    b: [-0.61, 10.23],
    n: norm2(0.8107, 0.5854),
    ownEdge: true,
    segs: [
      {
        s: [0, 10.05],
        bands: [[3.55, C.stone], [99, C.brick]],
        wins: bayRow(0, 10.05, 3, [[0.35, 2.85], R1, [7.25, 9.55]], {doorIdx: 2, margin: 0.75, winW: 1.25}),
      },
    ],
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fBeul, fHer, fFlank],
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
