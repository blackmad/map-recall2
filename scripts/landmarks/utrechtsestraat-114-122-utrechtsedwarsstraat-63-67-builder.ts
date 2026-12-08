import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './utrechtsestraat-114-122-utrechtsedwarsstraat-63-67-footprints.json';
import {
  bayRow,
  C,
  defaultCanalZone,
  drawAwningAt,
  drawCorniceAt,
  drawGableTrimAt,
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
 * Utrechtsestraat 114-122 & Utrechtsedwarsstraat 63-67 (8 pands):
 * Shopping street row (#114-#120) wrapping around #122 curved stone/brick corner shopfront
 * into residential/studio houses along Utrechtsedwarsstraat 63-67.
 */
export function buildUtrechtsestraat114122Utrechtsedwarsstraat6367(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShellCustom(source as unknown as MultiPandSrc, {levelGround: true, snapTol: false});

  // Utrechtsedwarsstraat 63 -> 67 & Utrechtsestraat 122 south flank (W -> E)
  const fUtrDw: Front = {
    tag: 'w01-163',
    a: [-12.80, 14.79],
    b: [16.41, 6.09],
    n: norm2(0.2855, 0.9584),
    ownEdge: true,
    segs: [
      // #63 (8511, s 0..4.87, st=8.31, yt=12.19)
      {
        s: [0, 4.87],
        bands: [[3.15, C.charcoal], [99, C.brick]],
        wins: bayRow(0, 4.87, 2, [[0.35, 2.85], R1], {doorIdx: 0, margin: 0.45, winW: 1.05}),
      },
      // #65 (8510, s 4.87..9.86, yt=11.92)
      {
        s: [4.87, 9.86],
        bands: [[3.15, C.stone], [99, C.red]],
        wins: bayRow(4.87, 9.86, 2, [[0.35, 2.85], R1, R2], {doorIdx: 1, margin: 0.45, winW: 1.05}),
      },
      // #67 (8515, s 9.86..14.73, yt=12.71)
      {
        s: [9.86, 14.73],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: shopBay(9.86, 14.73, [R1, R2], {nUpper: 2, sideDoorS: 10.65, shopY: [0.25, 2.95], shopCols: 2}),
      },
      // Utrechtsestraat 122 curved corner (1776, s 14.73..30.22, yt=10.62..12.92)
      {
        s: [14.73, 30.22],
        bands: [[3.35, C.stone], [99, C.stone]],
        wins: shopBay(14.73, 30.22, [R1, R2], {nUpper: 6, sideDoorS: 20.50, shopY: [0.25, 3.05], shopCols: 5, winW: 1.15}),
      },
    ],
    extra: (tools, F) => {
      const fu = frontOutFn(src, fUtrDw);
      drawGableTrimAt(tools, F, 2.43, 8.31, 3.80, 12.05, C.stone, true, fu(2.43));
      drawCorniceAt(tools, F, 4.95, 9.75, 11.20, 11.75, C.stone, 2, undefined, fu(7.35));
      drawCorniceAt(tools, F, 9.95, 14.65, 11.90, 12.50, C.stone, 2, undefined, fu(12.30));
      drawCorniceAt(tools, F, 14.85, 30.10, 10.10, 10.60, C.stone, 6, undefined, fu(22.5));
    },
  };

  // Utrechtsestraat 120 -> 114 (S -> N)
  const fUtrecht: Front = {
    tag: 'w02-77',
    a: [14.75, -0.49],
    b: [10.98, -16.31],
    n: norm2(0.9728, -0.2318),
    ownEdge: true,
    segs: [
      // #120 (1774, s 0..3.47, yt=13.48)
      {
        s: [0, 3.47],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: shopBay(0, 3.47, [R1, R2, [10.15, 11.75]], {nUpper: 2, shopY: [0.25, 2.95], shopCols: 2}),
      },
      // #118 (1775, s 3.47..7.68, st=9.68, yt=13.55)
      {
        s: [3.47, 7.68],
        bands: [[3.25, C.charcoal], [99, C.charcoal]],
        wins: shopBay(3.47, 7.68, [R1, R2], {nUpper: 2, sideDoorS: 4.25, shopY: [0.25, 2.95], shopCols: 2}),
      },
      // #116 (8600, s 7.68..11.88, st=9.30, yt=14.19)
      {
        s: [7.68, 11.88],
        bands: [[3.25, C.stone], [99, C.red]],
        wins: shopBay(7.68, 11.88, [R1, R2], {nUpper: 2, sideDoorS: 11.05, shopY: [0.25, 2.95], shopCols: 2}),
      },
      // #114 (8604, s 11.88..16.09, yt=9.96)
      {
        s: [11.88, 16.09],
        bands: [[3.25, C.charcoal], [99, C.charcoal]],
        wins: shopBay(11.88, 16.09, [R1, [7.20, 8.95]], {nUpper: 3, sideDoorS: 12.65, shopY: [0.25, 2.95], shopCols: 3}),
      },
    ],
    extra: (tools, F) => {
      const fut = frontOutFn(src, fUtrecht);
      drawCorniceAt(tools, F, 0.10, 3.40, 12.60, 13.25, C.stone, 2, undefined, fut(1.75));
      drawGableTrimAt(tools, F, 5.57, 9.68, 3.40, 13.35, C.stone, true, fut(5.57));
      drawGableTrimAt(tools, F, 9.78, 9.30, 3.40, 13.95, C.stone, true, fut(9.78));
      drawAwningAt(tools, F, 14.00, 2.95, 3.80, 0.85, C.charcoal, fut(14.00));
      drawCorniceAt(tools, F, 11.95, 16.00, 9.25, 9.85, C.stone, 3, undefined, fut(14.0));
    },
  };

  // Utrechtsestraat 122 east front (w03-76)
  const fUtrecht122: Front = {
    tag: 'w03-76',
    a: [16.41, 6.09],
    b: [14.82, -0.49],
    n: norm2(0.9720, -0.2349),
    ownEdge: true,
    segs: [
      {
        s: [0, 6.77],
        bands: [[3.35, C.stone], [99, C.stone]],
        wins: shopBay(0, 6.77, [R1, R2, [10.15, 11.75]], {nUpper: 3, sideDoorS: 5.95, shopY: [0.25, 3.05], shopCols: 3}),
      },
    ],
    extra: (tools, F) => {
      const fe = frontOutFn(src, fUtrecht122);
      drawCorniceAt(tools, F, 0.15, 6.65, 12.25, 12.85, C.stone, 3, undefined, fe(3.4));
    },
  };

  // Party walls against #112 north (w.n[1] < -0.8 && w.cz < -14) and #61 west (w.n[0] < -0.8 && w.cx < -13)
  const {isPlain, zoneForWall} = defaultCanalZone(
    src,
    w => (w.n[1] < -0.8 && w.cz < -14) || (w.n[0] < -0.8 && w.cx < -13),
  );

  buildHandBlock(b, {
    src: src as never,
    fronts: [fUtrDw, fUtrecht, fUtrecht122],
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
