import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './leidsegracht-17-27-footprints.json';
import {
  bayRow,
  C,
  defaultCanalZone,
  DOOR,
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
  SASH,
  SHOP,
  type MultiPandSrc,
} from './ag01-east-kit';

/**
 * Leidsegracht 17-27 (6 pands):
 * #17 tall 5-storey brick house, #19 brown brick house with left stoop & twin mansard dormers,
 * #21 dark charcoal painted facade with white console cornice & Juliet rails, #23-#25 brick houses,
 * and #27 corner house with white-framed carriage doors on the Keizersgracht flank.
 */
export function buildLeidsegracht1727(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fCanal: Front = {
    tag: 'w02-330',
    a: [13.88, -14.56],
    b: [-19.98, 4.89],
    n: norm2(-0.4980, -0.8670),
    ownEdge: true,
    segs: [
      // #17 (p0, s 0..6.24, yt=19.61)
      {
        s: [0, 6.24],
        bands: [[1.65, C.plinth], [99, C.brick]],
        wins: bayRow(0, 6.24, 3, [[1.90, 4.10], R1, R2, R3, R4], {doorIdx: 0, margin: 0.55, winW: 1.00}),
      },
      // #19 (p1, s 6.24..12.59, st=13.53, yt=15.39)
      {
        s: [6.24, 12.59],
        bands: [[1.75, C.plinth], [99, C.brick]],
        wins: [
          ...bayRow(6.24, 12.59, 3, [[1.95, 4.15], R1, R2, [10.25, 11.75]], {doorIdx: 0, margin: 0.55, winW: 1.00}),
        ],
      },
      // #21 (p2, s 12.59..19.00, st=11.06, yt=14.50): dark charcoal facade
      {
        s: [12.59, 19.00],
        bands: [[1.65, C.plinth], [99, C.charcoal]],
        wins: bayRow(12.59, 19.00, 3, [[1.85, 4.00], R1, R2, [10.00, 11.00]], {doorIdx: 2, margin: 0.55, winW: 1.00}),
      },
      // #23 (p3, s 19.00..25.15, st=8.93, yt=13.54)
      {
        s: [19.00, 25.15],
        bands: [[1.55, C.plinth], [99, C.brick]],
        wins: bayRow(19.00, 25.15, 3, [[1.80, 3.95], R1, R2], {doorIdx: 0, margin: 0.55, winW: 1.00}),
      },
      // #25 (p4, s 25.15..31.07, yt=5.75..11.07)
      {
        s: [25.15, 31.07],
        bands: [[1.50, C.plinth], [99, C.brick]],
        wins: [
          ...bayRow(25.15, 31.07, 3, [[1.80, 3.95]], {doorIdx: 1, margin: 0.55, winW: 1.00}),
          ...bayRow(25.15, 27.00, 1, [R1], {margin: 0.35, winW: 0.90}),
        ],
      },
      // #27 (p5, s 31.47..39.05, st=11.00, yt=15.87)
      {
        s: [31.47, 39.05],
        bands: [[1.65, C.plinth], [99, C.brick]],
        wins: bayRow(31.47, 39.05, 3, [[1.85, 4.00], R1, R2], {doorIdx: 2, margin: 0.75, winW: 1.05}),
      },
    ],
    extra: (tools, F) => {
      const fh = frontOutFn(src, fCanal);
      drawStoopAt(tools, F, 1.25, 1.65, 1.55, 1.35, true, fh(1.25));
      drawCorniceAt(tools, F, 0.10, 6.15, 18.70, 19.45, C.frame, 4, 3.12, fh(3.12));

      drawStoopAt(tools, F, 7.50, 1.85, 1.60, 1.45, true, fh(7.50));
      drawPortalAt(tools, F, 7.50, 1.70, 4.15, 1.65, C.frame, fh(7.50));
      drawCorniceAt(tools, F, 6.30, 12.50, 12.40, 12.95, C.frame, 0, undefined, fh(9.4));

      drawStoopAt(tools, F, 17.75, 1.80, 1.50, 1.40, true, fh(17.75));
      drawPortalAt(tools, F, 17.75, 1.60, 4.00, 1.55, C.frame, fh(17.75));
      for (const sx of [13.85, 15.80, 17.75]) drawJulietRailAt(tools, F, sx, 10.00, 1.00, C.frame, fh(sx));
      drawCorniceAt(tools, F, 12.65, 18.92, 10.05, 10.55, C.frame, 5, undefined, fh(15.80));

      drawStoopAt(tools, F, 20.25, 1.55, 1.40, 1.25, true, fh(20.25));
      drawGableTrimAt(tools, F, 22.07, 8.93, 4.20, 13.35, C.stone, true, fh(22.07));
      drawGableTrimAt(tools, F, 35.26, 11.00, 4.80, 15.65, C.stone, true, fh(35.26));
    },
  };

  // #27 Keizersgracht-side coach house flank (w01-240)
  const fCoach: Front = {
    tag: 'w01-240',
    a: [-19.66, 5.39],
    b: [-13.63, 10.95],
    n: norm2(-0.6785, 0.7346),
    ownEdge: true,
    segs: [
      {
        s: [0, 8.20],
        bands: [[3.55, C.stone], [99, C.brick]],
        wins: [
          {s: 2.95, w: 3.40, y: [0.20, 3.15], o: SHOP(2, C.dark)},
          {s: 6.45, w: 1.35, y: [0.20, 2.35], o: DOOR(C.dark)},
          {s: 6.45, w: 1.35, y: [2.50, 3.25], o: SASH(3)},
          ...bayRow(0, 8.20, 3, [[4.25, 6.55]], {margin: 0.75, winW: 1.15}),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCorniceAt(tools, F, 0.10, 8.10, 3.45, 3.80, C.frame, 0);
      drawCorniceAt(tools, F, 0.10, 8.10, 7.75, 8.25, C.frame, 0);
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fCanal, fCoach],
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
