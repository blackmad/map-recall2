import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './frederiksplein-2-8-utrechtsestraat-124-140-footprints.json';
import {
  bayRow,
  C,
  defaultCanalZone,
  drawAwningAt,
  drawBalconyAt,
  drawCorniceAt,
  drawGableTrimAt,
  drawOrielAt,
  drawStoopAt,
  frontOutFn,
  norm2,
  prepareEnsembleShellCustom,
  R1,
  R2,
  R3,
  RG,
  SASH,
  shopBay,
  type MultiPandSrc,
} from './ag01-east-kit';

/**
 * Frederiksplein 2-8 & Utrechtsestraat 124-140 (11 pands):
 * Frederiksplein 6-8 brick corner with stoop, #4 charcoal with red awning, #2/Utrechtsestraat 140
 * curved white stuccoed commercial corner with projecting 1st-floor erker; turning north up
 * Utrechtsestraat 124-138 shopping street row with timber shopfronts, arched portals and gables.
 */
export function buildFrederiksplein28Utrechtsestraat124140(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShellCustom(source as unknown as MultiPandSrc, {levelGround: true, snapTol: false});

  // Frederiksplein 8 -> Utrechtsestraat 140 (W -> E)
  const fFred: Front = {
    tag: 'w01-163',
    a: [-13.66, 24.76],
    b: [16.88, 15.31],
    n: norm2(0.2966, 0.9550),
    ownEdge: true,
    segs: [
      // Frederiksplein 6-8 (8434, s 0..11.77, st=13.99, yt=16.61)
      {
        s: [0, 11.77],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: bayRow(0, 11.77, 4, [[0.35, 2.95], R1, R2, [10.25, 12.10]], {doorIdx: 1, margin: 0.65, winW: 1.25}),
      },
      // Frederiksplein 4 (1773, s 11.77..17.12, yt=13.02)
      {
        s: [11.77, 17.12],
        bands: [[3.25, C.charcoal], [99, C.charcoal]],
        wins: shopBay(11.77, 17.12, [R1, R2], {nUpper: 2, sideDoorS: 16.30, shopY: [0.25, 2.95], shopCols: 2}),
      },
      // Frederiksplein 2 & Utrechtsestraat 140 (1783 + 2335, s 17.12..31.97, yt=11.41..11.93): curved erker at s=24.55
      {
        s: [17.12, 31.97],
        bands: [[3.45, C.charcoal], [99, C.stone]],
        wins: [
          ...shopBay(17.12, 31.97, [R2], {nUpper: 5, shopY: [0.25, 3.05], shopCols: 5, winW: 1.25}),
          {s: 18.60, w: 1.25, y: R1, o: SASH(2)},
          {s: 21.45, w: 1.25, y: R1, o: SASH(2)},
          {s: 27.65, w: 1.25, y: R1, o: SASH(2)},
          {s: 30.50, w: 1.25, y: R1, o: SASH(2)},
        ],
      },
    ],
    extra: (tools, F) => {
      const ff = frontOutFn(src, fFred);
      drawStoopAt(tools, F, 3.80, 1.85, 1.25, 1.20, true, ff(3.80));
      drawCorniceAt(tools, F, 0.15, 11.65, 13.25, 13.90, C.stone, 5, undefined, ff(5.8));
      drawAwningAt(tools, F, 14.40, 2.95, 4.80, 0.90, C.red, ff(14.40));
      drawCorniceAt(tools, F, 11.85, 17.05, 12.25, 12.90, C.stone, 2, undefined, ff(14.4));
      // #2/140 curved erker + balcony + cornice
      drawOrielAt(tools, F, 24.55, 3.90, 7.05, 2.85, 0.72, C.stone, C.flatRoof, ff(24.55));
      drawBalconyAt(tools, F, 24.55, 7.15, 2.95, 0.75, C.stone, C.charcoal, ff(24.55));
      drawCorniceAt(tools, F, 17.20, 31.85, 11.15, 11.80, C.stone, 6, undefined, ff(24.55));
    },
  };

  // Utrechtsestraat 140 -> 124 (S -> N)
  const fUtrecht: Front = {
    tag: 'w04-76',
    a: [16.88, 15.31],
    b: [6.93, -27.72],
    n: norm2(0.9737, -0.2280),
    ownEdge: true,
    segs: [
      // #140 (2335, s 0..6.45, yt=12.35)
      {
        s: [0, 6.45],
        bands: [[3.45, C.charcoal], [99, C.stone]],
        wins: shopBay(0, 6.45, [R1, R2], {nUpper: 3, shopY: [0.25, 3.05], shopCols: 3}),
      },
      // #136-138 (1781, s 6.45..16.78, yt=14.51..17.25)
      {
        s: [6.45, 16.78],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: shopBay(6.45, 16.78, [R1, R2, R3], {nUpper: 4, sideDoorS: 11.60, shopY: [0.25, 3.05], shopCols: 4}),
      },
      // #134 (1780, s 16.78..20.36, yt=19.06): red brick with walnut shopfront
      {
        s: [16.78, 20.36],
        bands: [[3.45, C.walnut], [99, C.red]],
        wins: shopBay(16.78, 20.36, [R1, R2, R3], {nUpper: 2, shopY: [0.25, 3.05], shopCols: 2}),
      },
      // #132 (1769, s 20.36..25.29, yt=15.14): charcoal with arched shop & erker
      {
        s: [20.36, 25.29],
        bands: [[3.45, C.charcoal], [99, C.charcoal]],
        wins: shopBay(20.36, 25.29, [R1, R2, R3], {nUpper: 2, sideDoorS: 21.15, shopY: [0.25, 3.05], shopCols: 2}),
      },
      // #130 (1771, s 25.29..29.63, st=10.32, yt=14.17)
      {
        s: [25.29, 29.63],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: shopBay(25.29, 29.63, [R1, R2], {nUpper: 2, sideDoorS: 28.85, shopY: [0.25, 3.00], shopCols: 2}),
      },
      // #128 (1772, s 29.63..33.82, st=9.93, yt=13.93)
      {
        s: [29.63, 33.82],
        bands: [[3.35, C.charcoal], [99, C.red]],
        wins: shopBay(29.63, 33.82, [R1, R2], {nUpper: 2, sideDoorS: 30.40, shopY: [0.25, 3.00], shopCols: 2}),
      },
      // #126 (1778, s 33.82..38.19, st=12.17, yt=16.60)
      {
        s: [33.82, 38.19],
        bands: [[3.35, C.stone], [99, C.charcoal]],
        wins: shopBay(33.82, 38.19, [R1, R2, [10.15, 11.75]], {nUpper: 2, sideDoorS: 37.40, shopY: [0.25, 3.00], shopCols: 2}),
      },
      // #124 (1777, s 38.19..44.16, yt=16.13)
      {
        s: [38.19, 44.16],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: shopBay(38.19, 44.16, [R1, R2, R3], {nUpper: 3, sideDoorS: 39.00, shopY: [0.25, 3.00], shopCols: 3}),
      },
    ],
    extra: (tools, F) => {
      const fu = frontOutFn(src, fUtrecht);
      drawCorniceAt(tools, F, 0.10, 6.35, 11.55, 12.20, C.stone, 3, undefined, fu(3.2));
      drawCorniceAt(tools, F, 6.55, 16.65, 13.75, 14.40, C.stone, 5, undefined, fu(11.6));
      drawCorniceAt(tools, F, 16.85, 20.25, 15.65, 16.35, C.stone, 2, undefined, fu(18.5));
      drawOrielAt(tools, F, 22.82, 3.90, 9.55, 1.85, 0.65, C.stone, C.flatRoof, fu(22.82));
      drawCorniceAt(tools, F, 20.45, 25.20, 14.40, 15.05, C.stone, 2, undefined, fu(22.82));
      drawGableTrimAt(tools, F, 27.46, 10.32, 3.40, 14.05, C.stone, true, fu(27.46));
      drawGableTrimAt(tools, F, 31.72, 9.93, 3.40, 13.80, C.stone, true, fu(31.72));
      drawCorniceAt(tools, F, 33.90, 38.10, 11.55, 12.10, C.stone, 2, undefined, fu(36.0));
      drawCorniceAt(tools, F, 38.30, 44.05, 15.20, 15.90, C.stone, 3, undefined, fu(41.2));
    },
  };

  // Party walls against Frederiksplein 10 west (w.n[0] < -0.8 && w.cx < -13 && w.cz > 15) and Utrechtsedwarsstraat 68 / Utrechtsestraat 122 north (w.n[1] < -0.8 && w.cz < -26)
  const {isPlain, zoneForWall} = defaultCanalZone(
    src,
    w => (w.n[0] < -0.8 && w.cx < -13 && w.cz > 15) || (w.n[1] < -0.8 && w.cz < -26),
  );

  buildHandBlock(b, {
    src: src as never,
    fronts: [fFred, fUtrecht],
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
