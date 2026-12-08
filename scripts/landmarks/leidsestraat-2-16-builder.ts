import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './leidsestraat-2-16-footprints.json';
import {
  bayRow,
  C,
  defaultCanalZone,
  drawCorniceAt,
  drawGableTrimAt,
  drawOrielAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  R4,
  RIBBON,
  SASH,
  shopBay,
  type MultiPandSrc,
} from './ag01-east-kit';

/**
 * Leidsestraat 2-16 & Herengracht 424 (7 pands):
 * #16-#14 brown brick facades over retail shopfronts, #12 charcoal facade with projecting white
 * oriel, #8-#10 & #6 charcoal/brick commercial row, #4 curved red-brown brick with 3-part sashes,
 * and #2 / Herengracht 424 cream stone corner building over dark charcoal shopfront fascia.
 */
export function buildLeidsestraat216(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fLeid: Front = {
    tag: 'w03-141',
    a: [-7.84, 18.20],
    b: [22.59, -4.69],
    n: norm2(0.6010, 0.7990),
    ownEdge: true,
    segs: [
      // #16 (p0, s 0..4.24, st=9.09, yt=12.57)
      {
        s: [0, 4.24],
        bands: [[3.55, C.plinth], [99, C.brick]],
        wins: shopBay(0, 4.24, [R1, R2], {nUpper: 2, shopY: [0.20, 3.00], shopCols: 2, margin: 0.45, winW: 1.00}),
      },
      // #14 (p1, s 4.58..8.43, yt=11.84)
      {
        s: [4.58, 8.43],
        bands: [[3.55, C.charcoal], [99, C.brick]],
        wins: shopBay(4.58, 8.43, [R1, R2, R3], {nUpper: 2, shopY: [0.20, 3.00], shopCols: 2, margin: 0.42, winW: 0.92}),
      },
      // #12 (p2, s 8.43..12.64, yt=11.57): charcoal with oriel
      {
        s: [8.43, 12.64],
        bands: [[3.55, C.charcoal], [99, C.charcoal]],
        wins: shopBay(8.43, 12.64, [R1, R2, R3], {nUpper: 2, shopY: [0.20, 3.00], shopCols: 2, margin: 0.45, winW: 1.00}),
      },
      // #8-#10 (p3, s 12.64..21.01, yt=11.97)
      {
        s: [12.64, 21.01],
        bands: [[3.55, C.charcoal], [99, C.brick]],
        wins: [
          ...shopBay(12.64, 16.86, [R1, R2, R3], {nUpper: 2, shopY: [0.20, 3.00], shopCols: 2, margin: 0.45, winW: 1.00}),
          ...shopBay(16.86, 21.01, [R1, R2, R3], {nUpper: 2, shopY: [0.20, 3.00], shopCols: 2, margin: 0.45, winW: 1.00}),
        ],
      },
      // #6 (p4, s 21.01..25.21, yt=13.04)
      {
        s: [21.01, 25.21],
        bands: [[3.65, C.charcoal], [99, C.charcoal]],
        wins: shopBay(21.01, 25.21, [R1, R2, R3], {nUpper: 2, shopY: [0.20, 3.10], shopCols: 2, margin: 0.45, winW: 1.00}),
      },
      // #4 (p5, s 25.21..31.55, yt=17.84): curved red-brown brick with wide 3-part sashes
      {
        s: [25.21, 31.55],
        bands: [[3.65, C.charcoal], [99, C.red]],
        wins: shopBay(25.21, 31.55, [[4.45, 7.25], [8.15, 10.65], [11.55, 13.75], [14.55, 16.25]], {
          nUpper: 3, shopY: [0.20, 3.15], shopCols: 3, margin: 0.55, winW: 1.25, upperOpts: SASH(3),
        }),
      },
      // #2 (p6, s 31.55..38.09, yt=19.07): cream stone corner building
      {
        s: [31.55, 38.09],
        bands: [[3.75, C.charcoal], [99, C.stone]],
        wins: shopBay(31.55, 38.09, [[4.55, 7.15], [8.05, 10.45], [11.35, 13.55], [14.45, 16.35]], {
          nUpper: 2, shopY: [0.20, 3.20], shopCols: 3, margin: 0.65, winW: 1.65, upperOpts: RIBBON(3, 1),
        }),
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fLeid);
      drawGableTrimAt(tools, F, 2.12, 9.09, 3.60, 12.35, C.stone, true, fl(2.12));
      drawCorniceAt(tools, F, 4.65, 8.35, 11.15, 11.75, C.frame, 2, undefined, fl(6.50));
      drawOrielAt(tools, F, 10.53, 4.05, 7.05, 2.00, 0.70, C.frame, C.frame, fl(10.53));
      drawCorniceAt(tools, F, 8.50, 12.55, 10.90, 11.50, C.frame, 2, undefined, fl(10.53));
      drawCorniceAt(tools, F, 12.70, 20.92, 11.30, 11.90, C.frame, 4, undefined, fl(16.82));
      drawCorniceAt(tools, F, 21.10, 25.12, 12.35, 12.95, C.frame, 2, undefined, fl(23.11));
      drawCorniceAt(tools, F, 25.28, 31.48, 17.05, 17.75, C.stone, 4, undefined, fl(28.38));
      drawCorniceAt(tools, F, 31.65, 38.00, 17.55, 18.45, C.stone, 4, undefined, fl(34.82));
    },
  };

  // #2 / Herengracht 424 canal corner flank (w02-52)
  const fHer: Front = {
    tag: 'w02-52',
    a: [22.66, -6.84],
    b: [14.31, -14.57],
    n: norm2(0.6790, -0.7340),
    ownEdge: true,
    segs: [
      {
        s: [0, 11.38],
        bands: [[3.75, C.charcoal], [99, C.stone]],
        wins: shopBay(0, 11.38, [[4.55, 7.15], [8.05, 10.45], [11.35, 13.55], [14.45, 16.35]], {
          nUpper: 3, shopY: [0.20, 3.20], shopCols: 4, margin: 0.75, winW: 1.85, upperOpts: RIBBON(3, 1),
        }),
      },
    ],
    extra: (tools, F) => {
      drawCorniceAt(tools, F, 0.10, 11.28, 17.55, 18.45, C.stone, 5);
    },
  };

  // #16 west flank (w01-233)
  const fWest: Front = {
    tag: 'w01-233',
    a: [-16.71, 6.41],
    b: [-7.77, 18.30],
    n: norm2(-0.7990, 0.6010),
    ownEdge: true,
    segs: [
      {
        s: [0, 4.15],
        bands: [[3.65, C.charcoal]],
        wins: [{s: 2.07, w: 2.45, y: [0.25, 3.00], o: SASH(2)}],
      },
      {
        s: [4.15, 14.89],
        bands: [[3.65, C.plinth], [99, C.brick]],
        wins: bayRow(4.15, 14.89, 3, [[0.35, 3.00], R1, R2], {margin: 0.85, winW: 1.10}),
      },
    ],
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fLeid, fHer, fWest],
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
