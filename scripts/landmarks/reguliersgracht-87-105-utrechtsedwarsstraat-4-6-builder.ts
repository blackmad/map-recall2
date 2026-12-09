import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './reguliersgracht-87-105-utrechtsedwarsstraat-4-6-footprints.json';
import {
  bayRow,
  C,
  defaultCanalZone,
  drawCorniceAt,
  drawGableTrimAt,
  drawJulietRailAt,
  drawStoopAt,
  frontOutFn,
  norm2,
  prepareEnsembleShellCustom,
  R1,
  R2,
  RG,
  shopBay,
  type MultiPandSrc,
} from './ag01-east-kit';

/**
 * Reguliersgracht 87-105 & Utrechtsedwarsstraat 4-6 (12 pands):
 * Curved canal corner #87-#89 with white double shopfront, #91 & #97 dark charcoal canal houses,
 * #93-#95 & #99-#105 historic brick houses with stoops and gables, and Utrechtsedwarsstraat 4-6.
 */
export function buildReguliersgracht87105Utrechtsedwarsstraat46(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShellCustom(source as unknown as MultiPandSrc, {levelGround: true, snapTol: false});

  // Reguliersgracht 87 -> 105 (N -> S)
  const fReguliers: Front = {
    tag: 'w01-268',
    a: [-8.08, -17.77],
    b: [-6.51, 22.63],
    n: norm2(-0.9992, 0.0388),
    ownEdge: true,
    segs: [
      // #87 (7813, s 0..4.46, st=10.05, yt=13.17)
      {
        s: [0, 4.46],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: shopBay(0, 4.46, [R1, R2], {nUpper: 2, shopY: [0.25, 2.95], shopCols: 2}),
      },
      // #89 (7833, s 4.46..8.65, st=10.51, yt=11.59)
      {
        s: [4.46, 8.65],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: shopBay(4.46, 8.65, [R1, R2], {nUpper: 2, sideDoorS: 7.75, shopY: [0.25, 2.95], shopCols: 2}),
      },
      // #91 (8556, s 8.65..12.88, st=9.59, yt=13.35)
      {
        s: [8.65, 12.88],
        bands: [[99, C.charcoal]],
        wins: bayRow(8.65, 12.88, 2, [RG, R1, R2], {doorIdx: 1, margin: 0.45, winW: 1.05}),
      },
      // #93 (8555, s 12.88..17.14, st=10.17, yt=13.69)
      {
        s: [12.88, 17.14],
        bands: [[1.35, C.plinth], [99, C.red]],
        wins: bayRow(12.88, 17.14, 2, [[1.55, 3.80], R1, R2], {doorIdx: 0, margin: 0.45, winW: 1.00}),
      },
      // #95 (7837, s 17.14..21.44, st=10.17, yt=12.43)
      {
        s: [17.14, 21.44],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: bayRow(17.14, 21.44, 2, [[1.55, 3.80], R1, R2], {doorIdx: 1, margin: 0.45, winW: 1.00}),
      },
      // #97 (7836, s 21.44..25.17, yt=12.14)
      {
        s: [21.44, 25.17],
        bands: [[99, C.charcoal]],
        wins: bayRow(21.44, 25.17, 2, [RG, R1, R2], {doorIdx: 0, margin: 0.42, winW: 0.95}),
      },
      // #99 (7835, s 25.17..28.94, yt=12.03..14.18)
      {
        s: [25.17, 28.94],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: bayRow(25.17, 28.94, 2, [[1.55, 3.80], R1, R2], {doorIdx: 1, margin: 0.42, winW: 0.95}),
      },
      // #101 (7834, s 28.94..32.78, yt=13.53)
      {
        s: [28.94, 32.78],
        bands: [[1.35, C.plinth], [99, C.red]],
        wins: bayRow(28.94, 32.78, 2, [[1.55, 3.80], R1, R2], {doorIdx: 0, margin: 0.42, winW: 0.95}),
      },
      // #103 (7851, s 32.78..36.62, yt=13.73)
      {
        s: [32.78, 36.62],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: bayRow(32.78, 36.62, 2, [[1.55, 3.80], R1, R2], {doorIdx: 1, margin: 0.42, winW: 0.95}),
      },
      // #105 (7850, s 36.62..40.64, yt=13.03)
      {
        s: [36.62, 40.64],
        bands: [[99, C.charcoal]],
        wins: bayRow(36.62, 40.64, 2, [RG, R1, R2], {doorIdx: 0, margin: 0.45, winW: 1.00}),
      },
    ],
    extra: (tools, F) => {
      const fr = frontOutFn(src, fReguliers);
      drawCorniceAt(tools, F, 0.15, 8.55, 10.10, 10.65, C.stone, 5, undefined, fr(4.3));
      drawCorniceAt(tools, F, 8.75, 12.80, 9.25, 9.80, C.stone, 3, undefined, fr(10.7));
      drawStoopAt(tools, F, 13.85, 1.45, 1.35, 1.15, true, fr(13.85));
      drawGableTrimAt(tools, F, 15.01, 10.17, 3.60, 13.45, C.stone, true, fr(15.01));
      drawStoopAt(tools, F, 20.35, 1.45, 1.35, 1.15, true, fr(20.35));
      drawGableTrimAt(tools, F, 19.29, 10.17, 3.60, 12.30, C.stone, false, fr(19.29));
      drawCorniceAt(tools, F, 21.55, 25.10, 11.45, 12.00, C.stone, 2, undefined, fr(23.3));
      drawStoopAt(tools, F, 27.95, 1.45, 1.35, 1.15, true, fr(27.95));
      drawCorniceAt(tools, F, 25.25, 28.85, 11.40, 11.95, C.stone, 2, undefined, fr(27.0));
      drawStoopAt(tools, F, 29.95, 1.45, 1.35, 1.15, true, fr(29.95));
      drawCorniceAt(tools, F, 29.00, 32.70, 12.80, 13.40, C.stone, 2, undefined, fr(30.8));
      drawStoopAt(tools, F, 35.60, 1.45, 1.35, 1.15, true, fr(35.60));
      drawCorniceAt(tools, F, 32.85, 36.55, 12.95, 13.55, C.stone, 2, 34.7, fr(34.7));
      drawJulietRailAt(tools, F, 39.50, 4.45, 1.00, C.charcoal, fr(39.50));
      drawCorniceAt(tools, F, 36.70, 40.55, 12.30, 12.90, C.stone, 2, undefined, fr(38.6));
    },
  };

  // Utrechtsedwarsstraat 6 -> 4 & Reguliersgracht 87 north flank (E -> W)
  const fUtrDw: Front = {
    tag: 'w02-344',
    a: [8.85, -22.66],
    b: [-8.08, -17.77],
    n: norm2(-0.2775, -0.9607),
    ownEdge: true,
    segs: [
      // #6 (3760, s 0..4.30, yt=13.8..16.6)
      {
        s: [0, 4.30],
        bands: [[99, C.brick]],
        wins: bayRow(0, 4.30, 2, [RG, R1, R2, [10.30, 11.95]], {doorIdx: 1, margin: 0.45, winW: 1.00}),
      },
      // #4 (7845, s 4.30..11.76, yt=10.45..12.03)
      {
        s: [4.30, 11.76],
        bands: [[99, C.charcoal]],
        wins: bayRow(4.30, 11.76, 3, [RG, R1], {doorIdx: 0, margin: 0.65, winW: 1.15}),
      },
      // #87 flank (7813, s 11.76..17.46, yt=10.16)
      {
        s: [11.76, 17.46],
        bands: [[99, C.red]],
        wins: bayRow(11.76, 17.46, 3, [RG, R1], {doorIdx: 1, margin: 0.50, winW: 1.05}),
      },
    ],
    extra: (tools, F) => {
      const fu = frontOutFn(src, fUtrDw);
      drawCorniceAt(tools, F, 0.15, 4.20, 13.00, 13.60, C.stone, 2, undefined, fu(2.15));
      drawCorniceAt(tools, F, 4.40, 11.65, 9.65, 10.20, C.stone, 3, undefined, fu(8.0));
      drawCorniceAt(tools, F, 11.85, 17.35, 9.60, 10.10, C.stone, 3, undefined, fu(14.6));
    },
  };

  // Party walls against Falckstraat 1 south (w.n[1] > 0.8 && w.cz > 20) and Falckstraat 37 east (w.n[0] > 0.8 && w.cx > 8)
  const {isPlain, zoneForWall} = defaultCanalZone(
    src,
    w => (w.n[1] > 0.8 && w.cz > 20) || (w.n[0] > 0.8 && w.cx > 8),
  );

  buildHandBlock(b, {
    src: src as never,
    fronts: [fReguliers, fUtrDw],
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
