import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './herengracht-396-422-footprints.json';
import {
  bayRow,
  C,
  defaultCanalZone,
  drawAwningAt,
  drawBalconyAt,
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
  R4,
  type MultiPandSrc,
} from './ag01-east-kit';

/**
 * Herengracht 396-422 (12 pands):
 * Grand canal-front row running north from Leidsestraat: #422 charcoal mansion, #414-#420 warm
 * brick canal houses with double-flight stoops, #412 monumental 1664 sandstone ashlar double
 * mansion with portico balcony, #404-#408 charcoal/stone/brick houses with canopy hood & stoops,
 * and #396-#402 sandstone-based red/brown brick houses turning onto Leidsegracht.
 */
export function buildHerengracht396422(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // Shifted +0.48 m along normal so p0 (#396, +1.25 m proud) stays within frontOf's 1.2 m tolerance
  const fCanal: Front = {
    tag: 'w01-43',
    a: [46.03, 26.11],
    b: [-25.73, -41.51],
    n: norm2(0.6860, -0.7280),
    ownEdge: true,
    segs: [
      // #422 (p11, s 0..7.55, yt=18.49)
      {
        s: [0, 7.55],
        bands: [[2.15, C.plinth], [99, C.charcoal]],
        wins: bayRow(0, 7.55, 3, [[2.35, 4.55], [5.25, 7.55], [8.35, 10.45], [11.25, 13.05]], {doorIdx: 0, margin: 0.65, winW: 1.15}),
      },
      // #420 (p10, s 7.55..15.51, yt=19.47)
      {
        s: [7.55, 15.51],
        bands: [[2.25, C.stone], [99, C.brick]],
        wins: bayRow(7.55, 15.51, 3, [[2.45, 4.65], [5.35, 7.65], [8.45, 10.55], [11.35, 13.15]], {doorIdx: 2, margin: 0.70, winW: 1.15}),
      },
      // #418 (p9, s 15.51..22.95, yt=20.30)
      {
        s: [15.51, 22.95],
        bands: [[2.25, C.plinth], [99, C.brick]],
        wins: bayRow(15.51, 22.95, 3, [[2.45, 4.65], [5.35, 7.65], [8.45, 10.55], [11.35, 13.15]], {doorIdx: 1, margin: 0.65, winW: 1.15}),
      },
      // #416 (p8, s 22.95..30.44, st=13.22, yt=19.70)
      {
        s: [22.95, 30.44],
        bands: [[2.25, C.stone], [99, C.brick]],
        wins: bayRow(22.95, 30.44, 3, [[2.45, 4.65], [5.35, 7.65], [8.45, 10.55], [11.35, 12.95]], {doorIdx: [0, 1], margin: 0.65, winW: 1.15}),
      },
      // #414 (p7, s 30.44..38.14, yt=20.16)
      {
        s: [30.44, 38.14],
        bands: [[2.15, C.plinth], [99, C.brick]],
        wins: bayRow(30.44, 38.14, 3, [[2.35, 4.65], [5.35, 7.65], [8.45, 10.55], [11.35, 13.15]], {doorIdx: 0, margin: 0.70, winW: 1.20}),
      },
      // #412 (p6, s 38.14..60.16, yt=16.01..18.00): monumental 1664 sandstone ashlar double mansion
      {
        s: [38.14, 60.16],
        bands: [[3.55, C.stone], [99, C.stone]],
        wins: [
          ...bayRow(38.14, 60.16, 7, [[0.85, 2.95], [4.15, 6.75], [7.65, 10.05], [10.95, 12.95]], {doorIdx: 3, margin: 1.05, winW: 1.30}),
        ],
      },
      // #408 (p5, s 60.39..66.52, st=12.57, yt=15.14)
      {
        s: [60.39, 66.52],
        bands: [[2.15, C.plinth], [99, C.brick]],
        wins: bayRow(60.39, 66.52, 3, [[2.35, 4.45], R1, R2, [10.25, 11.95]], {doorIdx: 2, margin: 0.55, winW: 1.00}),
      },
      // #406 (p4, s 66.52..72.80, st=14.57, yt=17.29): cream stone facade with canopy hood
      {
        s: [66.52, 72.80],
        bands: [[2.15, C.stone], [99, C.stone]],
        wins: bayRow(66.52, 72.80, 3, [[2.35, 4.55], [5.35, 7.55], [8.35, 10.45], [11.25, 13.15]], {doorIdx: 0, margin: 0.55, winW: 1.05}),
      },
      // #404 (p3, s 72.80..78.48, yt=15.87): dark charcoal facade
      {
        s: [72.80, 78.48],
        bands: [[2.15, C.plinth], [99, C.charcoal]],
        wins: bayRow(72.80, 78.48, 3, [[2.35, 4.55], [5.35, 7.55], [8.35, 10.45], [11.25, 13.05]], {doorIdx: 2, margin: 0.55, winW: 1.00}),
      },
      // #402 (p2, s 78.48..84.18, st=12.57, yt=17.40)
      {
        s: [78.48, 84.18],
        bands: [[2.15, C.plinth], [99, C.brick]],
        wins: bayRow(78.48, 84.18, 3, [[2.35, 4.55], [5.35, 7.55], [8.35, 10.45], [11.15, 12.35]], {doorIdx: 0, margin: 0.55, winW: 1.00}),
      },
      // #400 (p1, s 84.18..89.98, yt=17.03): sandstone lower + warm red brick upper
      {
        s: [84.18, 89.98],
        bands: [[3.65, C.stone], [99, C.red]],
        wins: bayRow(84.18, 89.98, 3, [[0.85, 2.95], [4.35, 6.75], [7.55, 9.75], [10.55, 12.55], [13.35, 15.05]], {doorIdx: 1, margin: 0.55, winW: 1.05}),
      },
      // #396 (p0, s 89.96..98.58, st=11.73, yt=16.09)
      {
        s: [89.96, 98.58],
        bands: [[2.05, C.plinth], [99, C.brick]],
        wins: bayRow(89.96, 98.58, 3, [[2.25, 4.45], [5.15, 7.35], [8.15, 10.15]], {doorIdx: 2, margin: 0.75, winW: 1.15}),
      },
    ],
    extra: (tools, F) => {
      const fh = frontOutFn(src, fCanal);
      drawStoopAt(tools, F, 1.35, 1.85, 2.00, 1.50, true, fh(1.35));
      drawCorniceAt(tools, F, 0.15, 6.65, 16.95, 17.55, C.stone, 4, undefined, fh(3.40));

      drawStoopAt(tools, F, 14.05, 1.85, 2.05, 1.50, true, fh(14.05));
      drawGableTrimAt(tools, F, 11.55, 16.50, 2.50, 19.15, C.stone, true, fh(11.55));

      drawStoopAt(tools, F, 19.23, 2.00, 2.05, 1.55, true, fh(19.23));
      drawCorniceAt(tools, F, 15.60, 22.85, 19.35, 20.10, C.frame, 4, undefined, fh(19.23));

      drawStoopAt(tools, F, 25.55, 2.85, 2.05, 1.65, true, fh(25.55));
      drawGableTrimAt(tools, F, 26.70, 13.22, 5.20, 19.45, C.stone, true, fh(26.70));

      drawStoopAt(tools, F, 31.85, 1.85, 2.00, 1.50, true, fh(31.85));
      drawCorniceAt(tools, F, 31.40, 36.45, 18.35, 19.00, C.frame, 4, undefined, fh(34.0));

      // #412 monumental sandstone double mansion stoop, portico & balcony
      drawStoopAt(tools, F, 49.15, 4.40, 2.05, 2.00, true, fh(49.15));
      drawPortalAt(tools, F, 49.15, 2.15, 6.20, 3.10, C.stone, fh(49.15));
      drawBalconyAt(tools, F, 49.15, 6.30, 3.20, 1.05, C.stone, C.dark, fh(49.15));
      drawCorniceAt(tools, F, 38.25, 60.05, 15.05, 15.95, C.stone, 9, undefined, fh(49.15));

      drawStoopAt(tools, F, 65.15, 1.75, 1.95, 1.45, true, fh(65.15));
      drawGableTrimAt(tools, F, 63.45, 12.57, 4.50, 15.00, C.stone, true, fh(63.45));

      drawStoopAt(tools, F, 67.85, 1.95, 1.95, 1.50, true, fh(67.85));
      drawAwningAt(tools, F, 67.85, 4.75, 1.95, 0.90, C.stone, fh(67.85));
      drawCorniceAt(tools, F, 66.60, 72.70, 16.45, 17.20, C.stone, 4, undefined, fh(69.66));

      drawStoopAt(tools, F, 77.25, 1.85, 1.95, 1.45, true, fh(77.25));
      drawCorniceAt(tools, F, 72.90, 78.40, 15.05, 15.75, C.frame, 4, undefined, fh(75.64));

      drawStoopAt(tools, F, 79.75, 1.75, 1.95, 1.45, true, fh(79.75));
      drawGableTrimAt(tools, F, 81.33, 12.57, 4.40, 17.15, C.stone, true, fh(81.33));

      drawStoopAt(tools, F, 87.08, 1.85, 1.90, 1.45, true, fh(87.08));
      drawCorniceAt(tools, F, 84.35, 86.65, 15.70, 16.25, C.frame, 2, undefined, fh(85.5));
      drawCorniceAt(tools, F, 87.65, 89.80, 15.70, 16.25, C.frame, 2, undefined, fh(88.7));

      drawStoopAt(tools, F, 96.45, 1.85, 1.85, 1.45, true, fh(96.45));
      drawGableTrimAt(tools, F, 94.27, 11.73, 4.80, 15.90, C.stone, true, fh(94.27));
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fCanal],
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
