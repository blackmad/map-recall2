import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './prinsengracht-774-798-footprints.json';
import {
  bayRow,
  C,
  defaultCanalZone,
  drawCorniceAt,
  drawGableTrimAt,
  drawJulietRailAt,
  drawOrielAt,
  drawPortalAt,
  drawSpeklagenAt,
  drawStoopAt,
  frontOutFn,
  norm2,
  prepareEnsembleShellCustom,
  R1,
  R2,
  R3,
  RG,
  SASH,
  type MultiPandSrc,
} from './ag01-east-kit';

/**
 * Prinsengracht 774-798 (11 pands):
 * Classic 70 m Prinsengracht canal row: #798-#796 cream stucco mansions, #794 rusticated stucco crest &
 * rear white erker + horse gable stone, #792 brick with Juliet ironwork, #790 stucco mansard,
 * #788 brick with stone speklagen, #784-786 brick with walnut portal, #782-#780, #776-#778 bell gables,
 * and #774 4-storey warehouse.
 */
export function buildPrinsengracht774798(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShellCustom(source as unknown as MultiPandSrc, {levelGround: true, snapTol: false});

  // Continuous Prinsengracht 798 -> 774 (E -> W)
  const fPrinsen: Front = {
    tag: 'w01-344',
    a: [32.88, -18.74],
    b: [-35.24, 0.77],
    n: norm2(-19.51, -68.12),
    ownEdge: true,
    segs: [
      // #798 (8598 east half, s 0..6.34, st=10.78, yt=15.07)
      {
        s: [0, 6.34],
        bands: [[99, C.stone]],
        wins: bayRow(0, 6.34, 3, [RG, R1, R2, [10.40, 11.95]], {doorIdx: 2, doorCol: C.walnut, margin: 0.45, winW: 1.05}),
      },
      // #796 (8598 west half, s 6.34..12.64, yt=12.82..13.24)
      {
        s: [6.34, 12.64],
        bands: [[1.65, C.charcoal], [99, C.stone]],
        wins: bayRow(6.34, 12.64, 3, [[1.85, 4.10], R1, R2], {margin: 0.48, winW: 1.02}),
      },
      // #794 (8603, s 12.64..18.92, yt=16.24)
      {
        s: [12.64, 18.92],
        bands: [[1.65, C.plinth], [99, C.stone]],
        wins: bayRow(12.64, 18.92, 3, [[1.85, 4.10], R1, R2], {doorIdx: 0, margin: 0.48, winW: 1.05}),
      },
      // #792 (8602, s 18.92..22.82, yt=13.84)
      {
        s: [18.92, 22.82],
        bands: [[99, C.brick]],
        wins: bayRow(18.92, 22.82, 2, [RG, R1, R2], {doorIdx: 0, doorCol: C.dark, margin: 0.40, winW: 0.90}),
      },
      // #790 (8601, s 22.82..27.66, yt=13.48)
      {
        s: [22.82, 27.66],
        bands: [[1.25, C.plinth], [99, C.stone]],
        wins: bayRow(22.82, 27.66, 3, [[1.45, 3.70], R1, [10.05, 11.20]], {doorIdx: 2, margin: 0.40, winW: 0.88}),
      },
      // #788 (8518, s 27.66..31.53, st=17.50, yt=18.05)
      {
        s: [27.66, 31.53],
        bands: [[1.35, C.plinth], [99, C.red]],
        wins: bayRow(27.66, 31.53, 2, [[1.55, 3.80], R1, R2, [10.20, 12.00]], {margin: 0.42, winW: 0.95}),
      },
      // #784-786 (8517, s 31.53..39.88, yt=16.97)
      {
        s: [31.53, 39.88],
        bands: [[1.50, C.charcoal], [99, C.brick]],
        wins: bayRow(31.53, 39.88, 4, [[1.70, 3.95], R1, R2, [10.20, 12.00]], {doorIdx: 3, doorCol: C.walnut, margin: 0.55, winW: 1.05}),
      },
      // #782 (8520, s 39.88..44.15, yt=15.54)
      {
        s: [39.88, 44.15],
        bands: [[1.35, C.plinth], [99, C.stone]],
        wins: bayRow(39.88, 44.15, 2, [[1.55, 3.80], R1, R2], {doorIdx: 0, margin: 0.42, winW: 0.95}),
      },
      // #780 (8519, s 44.15..50.42, st=10.56, yt=13.75)
      {
        s: [44.15, 50.42],
        bands: [[99, C.brick]],
        wins: bayRow(44.15, 50.42, 3, [RG, R1, R2], {doorIdx: 2, doorCol: C.dark, margin: 0.48, winW: 1.00}),
      },
      // #778 (8522, s 50.42..56.73, st=12.42, yt=14.81)
      {
        s: [50.42, 56.73],
        bands: [[1.45, C.plinth], [99, C.charcoal]],
        wins: bayRow(50.42, 56.73, 3, [[1.65, 3.90], R1, R2], {doorIdx: 0, margin: 0.48, winW: 1.02}),
      },
      // #776 (8523, s 56.73..62.99, st=12.48, yt=15.06)
      {
        s: [56.73, 62.99],
        bands: [[1.45, C.plinth], [99, C.red]],
        wins: bayRow(56.73, 62.99, 3, [[1.65, 3.90], R1, R2], {doorIdx: 2, margin: 0.48, winW: 1.02}),
      },
      // #774 (1006, s 62.99..70.86, yt=18.91)
      {
        s: [62.99, 70.86],
        bands: [[3.35, C.stone], [99, C.red]],
        wins: bayRow(62.99, 70.86, 4, [[0.35, 2.95], R1, R2, R3, [12.50, 14.30]], {doorIdx: 1, margin: 0.50, winW: 1.00}),
      },
    ],
    extra: (tools, F) => {
      const fp = frontOutFn(src, fPrinsen);
      drawCorniceAt(tools, F, 0.10, 6.25, 12.15, 12.80, C.stone, 3, undefined, fp(3.15));
      drawCorniceAt(tools, F, 6.40, 12.55, 11.75, 12.35, C.stone, 4, 9.50, fp(9.50));
      drawStoopAt(tools, F, 13.70, 1.85, 1.55, 1.35, true, fp(13.70));
      drawCorniceAt(tools, F, 12.70, 18.85, 12.40, 12.95, C.stone, 3, undefined, fp(15.78));
      drawGableTrimAt(tools, F, 15.78, 12.95, 3.80, 16.00, C.stone, false, fp(15.78));
      drawJulietRailAt(tools, F, 19.85, 4.45, 1.00, C.charcoal, fp(19.85));
      drawJulietRailAt(tools, F, 21.85, 4.45, 1.00, C.charcoal, fp(21.85));
      drawCorniceAt(tools, F, 19.00, 22.75, 12.05, 12.60, C.stone, 2, undefined, fp(20.87));
      drawStoopAt(tools, F, 26.65, 1.45, 1.25, 1.15, true, fp(26.65));
      drawCorniceAt(tools, F, 22.90, 27.60, 11.20, 11.75, C.stone, 3, undefined, fp(25.24));
      drawSpeklagenAt(tools, F, 27.75, 31.45, [4.10, 7.05, 9.85], C.stone, fp(29.60));
      drawCorniceAt(tools, F, 27.75, 31.45, 14.30, 14.95, C.stone, 3, 29.60, fp(29.60));
      drawPortalAt(tools, F, 38.75, 1.55, 4.10, 1.45, C.walnut, fp(38.75));
      drawCorniceAt(tools, F, 31.65, 39.80, 15.75, 16.45, C.stone, 5, undefined, fp(35.70));
      drawCorniceAt(tools, F, 39.95, 44.08, 14.45, 15.10, C.stone, 2, undefined, fp(42.0));
      drawCorniceAt(tools, F, 44.25, 50.35, 9.95, 10.50, C.stone, 3, undefined, fp(47.28));
      drawStoopAt(tools, F, 51.55, 1.65, 1.45, 1.25, true, fp(51.55));
      drawGableTrimAt(tools, F, 53.57, 12.42, 4.20, 14.65, C.stone, true, fp(53.57));
      drawStoopAt(tools, F, 61.85, 1.65, 1.45, 1.25, true, fp(61.85));
      drawGableTrimAt(tools, F, 59.86, 12.48, 4.20, 14.90, C.stone, true, fp(59.86));
      drawCorniceAt(tools, F, 63.10, 70.75, 17.55, 18.30, C.stone, 4, 66.92, fp(66.92));
    },
  };

  // Prinsengracht 794 south courtyard rear wall with white erker & horse gable stone (w06-162)
  const fCourt794: Front = {
    tag: 'w06-162',
    a: [19.85, 3.02],
    b: [26.00, 1.06],
    n: norm2(0.3037, 0.9528),
    ownEdge: true,
    segs: [
      {
        s: [0, 6.45],
        bands: [[3.25, C.stone], [99, C.red]],
        wins: bayRow(0, 6.45, 2, [[0.35, 2.85], R2], {margin: 0.65, winW: 1.55}),
      },
    ],
    extra: (tools, F) => {
      const fc = frontOutFn(src, fCourt794);
      drawOrielAt(tools, F, 1.85, 4.05, 6.95, 2.15, 0.72, C.stone, C.flatRoof, fc(1.85));
      slab(tools, F.f, 4.75, 5.20, 1.35, 0.72, 0.18, C.stone, fc(4.75) - 0.06); // 'In 't Zwarte Paart 1737' gable stone
    },
  };

  // Party walls against adjacent ensembles (#772 west and #800 east) + low sloping annex wall under RoofSurface 93
  const {isPlain, zoneForWall} = defaultCanalZone(
    src,
    w => (w.n[0] < -0.8 && w.cx < -31) || (w.n[0] > 0.8 && w.cx > 31) || (w.yt < 7.2 && Math.hypot(w.cx - -7.55, w.cz - 7.79) < 1.5),
  );

  buildHandBlock(b, {
    src: src as never,
    fronts: [fPrinsen, fCourt794],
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
