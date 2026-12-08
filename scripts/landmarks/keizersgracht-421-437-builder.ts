import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './keizersgracht-421-437-footprints.json';
import {
  bayRow,
  C,
  defaultCanalZone,
  DOOR,
  drawCorniceAt,
  drawGableTrimAt,
  drawOrielAt,
  drawPortalAt,
  drawStoopAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  R4,
  SASH,
  type MultiPandSrc,
} from './ag01-east-kit';

/**
 * Keizersgracht 421-437 (8 pands):
 * #421-#425 canal houses (#421 with NW projecting white oriel), #427 1976 infill with white pier
 * grid & attic, #431 tall 1665 dark charcoal mansion with white stringcourse & top arched lunettes,
 * #433 brick house, #435 cream stone rusticated lower facade, and #437 brick neck-gable house.
 */
export function buildKeizersgracht421437(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fCanal: Front = {
    tag: 'w02-224',
    a: [-22.28, -9.61],
    b: [13.69, 24.57],
    n: norm2(-0.6890, 0.7250),
    ownEdge: true,
    segs: [
      // #421 (p0, s 0..4.20, yt=13.82)
      {
        s: [0, 4.20],
        bands: [[1.60, C.plinth], [99, C.brick]],
        wins: bayRow(0, 4.20, 2, [[1.85, 3.95], R1, R2], {doorIdx: 0, margin: 0.45, winW: 0.95}),
      },
      // #423 (p1, s 4.52..7.05, yt=10.66)
      {
        s: [4.52, 7.05],
        bands: [[1.55, C.plinth], [99, C.brick]],
        wins: bayRow(4.52, 7.05, 1, [[1.85, 3.95], R1, R2], {margin: 0.55, winW: 1.00}),
      },
      // #425 (p2, s 8.22..11.39 low + 12.02..14.98 main, st=9.78, yt=13.35)
      {
        s: [8.22, 11.39],
        bands: [[1.50, C.plinth], [99, C.brick]],
        wins: [{s: 9.80, w: 1.05, y: [1.75, 3.85], o: DOOR(C.dark)}],
      },
      {
        s: [12.02, 14.98],
        bands: [[1.55, C.plinth], [99, C.brick]],
        wins: bayRow(12.02, 14.98, 2, [[1.85, 3.95], R1, R2], {margin: 0.35, winW: 0.85}),
      },
      // #427 (p3, s 14.98..22.34, yt=13.99)
      {
        s: [14.98, 22.34],
        bands: [[1.65, C.plinth], [6.45, C.stone], [11.80, C.brick], [99, C.stone]],
        wins: bayRow(14.98, 22.34, 3, [[1.85, 3.90], [4.15, 6.10], [6.95, 8.95], [9.65, 11.35], [12.25, 13.55]], {doorIdx: 0, margin: 0.65, winW: 1.15}),
      },
      // #431 (p4, s 22.34..29.76, st=12.69..15.46, yt=20.78)
      {
        s: [22.34, 29.76],
        bands: [[1.95, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 23.60, w: 1.05, y: [2.20, 4.35], o: DOOR(C.dark)},
          {s: 26.05, w: 1.15, y: [2.20, 4.45], o: SASH(2)},
          {s: 28.50, w: 1.15, y: [2.20, 4.45], o: SASH(2)},
          ...bayRow(22.34, 29.76, 3, [[5.45, 7.65], [8.35, 10.35], [10.95, 12.65]], {margin: 0.65, winW: 1.15}),
        ],
      },
      // #433 (p5, s 29.76..35.10, yt=15.95)
      {
        s: [29.76, 35.10],
        bands: [[1.75, C.plinth], [99, C.brick]],
        wins: bayRow(29.76, 35.10, 3, [[2.00, 4.15], [4.95, 7.15], [7.85, 9.85], [10.55, 12.25]], {doorIdx: 2, margin: 0.45, winW: 0.95}),
      },
      // #435 (p6, s 35.77..43.99, yt=17.80): cream rusticated stone lower + upper brick/stone
      {
        s: [35.77, 43.99],
        bands: [[1.85, C.plinth], [8.60, C.stone], [99, C.stone]],
        wins: bayRow(35.77, 43.99, 3, [[2.05, 4.35], [5.15, 7.55], [8.95, 11.15], [12.05, 13.85]], {doorIdx: 2, margin: 0.85, winW: 1.25}),
      },
      // #437 (p7, s 44.66..49.61, st=11.10, yt=15.60)
      {
        s: [44.66, 49.61],
        bands: [[1.85, C.plinth], [99, C.brick]],
        wins: bayRow(44.66, 49.61, 3, [[2.05, 4.35], [5.15, 7.35], [8.05, 9.95]], {doorIdx: 0, margin: 0.45, winW: 0.92}),
      },
    ],
    extra: (tools, F) => {
      const fh = frontOutFn(src, fCanal);
      drawStoopAt(tools, F, 1.15, 1.55, 1.45, 1.25, true, fh(1.15));
      drawCorniceAt(tools, F, 0.10, 4.10, 12.95, 13.65, C.frame, 0, undefined, fh(2.1));
      drawCorniceAt(tools, F, 5.58, 6.95, 9.60, 10.10, C.frame, 0, undefined, 0.08);
      drawGableTrimAt(tools, F, 13.50, 9.78, 2.75, 13.15, C.stone, true, fh(13.50));

      drawStoopAt(tools, F, 16.20, 1.85, 1.55, 1.40, true, fh(16.20));
      drawCorniceAt(tools, F, 15.05, 22.25, 11.45, 11.95, C.stone, 4, undefined, fh(18.6));
      drawCorniceAt(tools, F, 15.05, 22.25, 13.60, 14.00, C.stone, 0, undefined, fh(18.6));

      // #431 sandstone stoop, stringcourse, arched lunette hoods & neck gable
      drawStoopAt(tools, F, 23.60, 2.15, 1.85, 1.65, true, fh(23.60));
      slab(tools, F.f, 26.05, 4.75, 7.25, 0.36, 0.24, C.stone, fh(26.05) - 0.06);
      for (const sx of [23.60, 26.05, 28.50]) {
        slab(tools, F.f, sx, 12.68, 1.40, 0.34, 0.24, C.stone, fh(sx) - 0.06);
      }
      drawGableTrimAt(tools, F, 28.15, 15.46, 3.10, 20.50, C.stone, true, fh(28.15));

      drawStoopAt(tools, F, 33.85, 1.75, 1.60, 1.40, true, fh(33.85));
      drawCorniceAt(tools, F, 29.85, 35.00, 15.10, 15.85, C.frame, 3, undefined, fh(32.4));

      drawStoopAt(tools, F, 42.10, 2.15, 1.75, 1.55, true, fh(42.10));
      drawPortalAt(tools, F, 42.10, 1.85, 4.45, 1.85, C.stone, fh(42.10));
      drawCorniceAt(tools, F, 35.85, 43.90, 16.95, 17.75, C.stone, 5, undefined, fh(39.8));

      drawStoopAt(tools, F, 45.65, 1.75, 1.75, 1.45, true, fh(45.65));
      drawPortalAt(tools, F, 45.65, 1.85, 4.50, 1.55, C.frame, fh(45.65));
      drawGableTrimAt(tools, F, 47.13, 11.10, 4.20, 15.40, C.stone, true, fh(47.13));
    },
  };

  // #421 NW flank with projecting white box bay oriel (w03-314)
  const fFlank: Front = {
    tag: 'w03-314',
    a: [-15.10, -17.24],
    b: [-22.46, -9.43],
    n: norm2(-0.7280, -0.6860),
    ownEdge: true,
    segs: [
      {
        s: [0, 10.73],
        bands: [[1.60, C.plinth], [99, C.brick]],
        wins: [
          ...bayRow(0, 10.73, 4, [[1.85, 3.85]], {margin: 0.70, winW: 1.00}),
          ...bayRow(1.95, 6.50, 2, [R1, R2], {margin: 0.45, winW: 0.95}),
          ...bayRow(8.75, 10.73, 1, [R1, R2], {margin: 0.35, winW: 0.95}),
        ],
      },
    ],
    extra: (tools, F) => {
      drawOrielAt(tools, F, 7.60, 4.05, 6.95, 1.85, 0.55, C.stone, C.frame, -0.02);
      drawCorniceAt(tools, F, 2.05, 10.60, 12.95, 13.55, C.frame, 0, undefined, -0.02);
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fCanal, fFlank],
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
