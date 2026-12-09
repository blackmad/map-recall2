import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './frederiksplein-10-32-footprints.json';
import {
  bayRow,
  C,
  defaultCanalZone,
  drawBalconyAt,
  drawCorniceAt,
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
  shopBay,
  type MultiPandSrc,
} from './ag01-east-kit';

/**
 * Frederiksplein 10-32 (11 pands):
 * Grand 19th-c. & historic north frontage of Frederiksplein: #32 modern brick/glass commercial corner,
 * #30-#28 stucco/charcoal houses, #26 tall red-brick with stone speklagen & portal, #24 arched arcade
 * with curved stone erker, #22 brick, #20 curved ochre/stone corner with timber shopfront & erker,
 * #16-18 red-brick mansion with balconies, #14 dark charcoal over grey souterrain, #12 4-bay cream
 * stucco mansion with tall multi-pane sashes, and #10 red-brick house over stone base.
 */
export function buildFrederiksplein1032(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShellCustom(source as unknown as MultiPandSrc, {levelGround: true, snapTol: false});

  // Frederiksplein 32 -> 10 (W -> E)
  const fFred: Front = {
    tag: 'w01-162',
    a: [-34.54, 20.35],
    b: [39.09, -2.88],
    n: norm2(23.23, 73.63),
    ownEdge: true,
    segs: [
      // #32 (8442, s 0..8.95, yt=14.95)
      {
        s: [0, 8.95],
        bands: [[3.25, C.charcoal], [99, C.red]],
        wins: shopBay(0, 8.95, [R1, R2, [10.15, 11.95]], {nUpper: 4, shopY: [0.20, 2.95], shopCols: 4}),
      },
      // #30 (8440, s 8.95..13.25, yt=12.28)
      {
        s: [8.95, 13.25],
        bands: [[3.25, C.stone], [99, C.charcoal]],
        wins: bayRow(8.95, 13.25, 2, [[0.35, 2.85], R1, R2], {doorIdx: 0, margin: 0.45, winW: 1.00}),
      },
      // #28 (3805, s 13.25..19.73, yt=12.68..14.06)
      {
        s: [13.25, 19.73],
        bands: [[3.25, C.stone], [99, C.stone]],
        wins: shopBay(13.25, 19.73, [R1, R2, [10.15, 11.85]], {nUpper: 3, sideDoorS: 14.05, shopY: [0.25, 2.95], shopCols: 3}),
      },
      // #26 (8441, s 19.73..31.01, yt=13.04..16.39): red brick + speklagen
      {
        s: [19.73, 31.01],
        bands: [[1.35, C.plinth], [99, C.red]],
        wins: bayRow(19.73, 31.01, 4, [[1.55, 3.85], R1, R2, [10.25, 12.10]], {doorIdx: 1, margin: 0.65, winW: 1.25}),
      },
      // #24 (8436, s 31.01..35.80, yt=16.53): stone arcade + curved erker
      {
        s: [31.01, 35.80],
        bands: [[3.65, C.stone], [99, C.charcoal]],
        wins: bayRow(31.01, 35.80, 2, [[0.35, 3.15], [10.30, 12.15]], {doorIdx: 0, margin: 0.45, winW: 1.15}),
      },
      // #22 (8438, s 35.80..40.06, yt=15.09)
      {
        s: [35.80, 40.06],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: shopBay(35.80, 40.06, [R1, R2, [10.25, 12.00]], {nUpper: 2, sideDoorS: 39.25, shopY: [0.25, 2.95], shopCols: 2}),
      },
      // #20 (8430, s 40.06..44.68, yt=12.16): curved stone/ochre corner with dark wooden shopfront + 1st-floor erker at 42.37
      {
        s: [40.06, 44.68],
        bands: [[3.45, C.walnut], [99, C.stone]],
        wins: [
          ...shopBay(40.06, 44.68, [R2], {nUpper: 3, shopY: [0.25, 3.10], shopCols: 3}),
          {s: 40.78, w: 0.78, y: R1, o: SASH(1)},
          {s: 43.96, w: 0.78, y: R1, o: SASH(1)},
        ],
      },
      // #16-18 (8431, s 44.68..57.70, yt=16.03): red brick + stone pilasters + balconies
      {
        s: [44.68, 57.70],
        bands: [[3.45, C.stone], [99, C.red]],
        wins: shopBay(44.68, 57.70, [R1, R2, [10.30, 12.20]], {nUpper: 5, sideDoorS: 51.20, shopY: [0.25, 3.05], shopCols: 4}),
      },
      // #14 (8432, s 57.70..63.21, yt=13.02): dark charcoal over grey souterrain
      {
        s: [57.70, 63.21],
        bands: [[1.55, C.plinth], [99, C.charcoal]],
        wins: bayRow(57.70, 63.21, 3, [[1.75, 4.05], R1, R2], {doorIdx: 0, margin: 0.50, winW: 1.05}),
      },
      // #12 (8433, s 63.21..71.29, yt=17.45): 4-bay cream stucco mansion
      {
        s: [63.21, 71.29],
        bands: [[1.45, C.plinth], [99, C.stone]],
        wins: bayRow(63.21, 71.29, 4, [[1.65, 4.25], [5.15, 7.65], [8.55, 10.95], [11.85, 13.75]], {doorIdx: 0, margin: 0.55, winW: 1.15}),
      },
      // #10 (8439, s 71.29..77.15, yt=12.85..13.33): red brick over stone base
      {
        s: [71.29, 77.15],
        bands: [[3.25, C.stone], [99, C.red]],
        wins: bayRow(71.29, 77.15, 2, [[0.35, 2.85], R1, R2], {doorIdx: 1, margin: 0.55, winW: 1.15}),
      },
    ],
    extra: (tools, F) => {
      const ff = frontOutFn(src, fFred);
      drawCorniceAt(tools, F, 0.20, 8.85, 14.15, 14.80, C.stone, 0, undefined, ff(4.5));
      drawCorniceAt(tools, F, 9.05, 13.15, 11.55, 12.15, C.stone, 2, undefined, ff(11.1));
      drawCorniceAt(tools, F, 13.35, 19.65, 12.00, 12.60, C.stone, 4, undefined, ff(16.5));
      // #26 speklagen & carved portal
      drawSpeklagenAt(tools, F, 19.85, 30.90, [4.10, 7.05, 10.05], C.stone, ff(25.3));
      drawPortalAt(tools, F, 24.00, 1.45, 4.05, 1.55, C.stone, ff(24.00));
      drawCorniceAt(tools, F, 19.85, 30.90, 12.40, 13.00, C.stone, 5, undefined, ff(25.3));
      // #24 curved stone erker
      drawOrielAt(tools, F, 33.40, 3.85, 9.65, 2.25, 0.72, C.stone, C.flatRoof, ff(33.40));
      drawCorniceAt(tools, F, 31.10, 35.70, 15.65, 16.35, C.stone, 3, undefined, ff(33.4));
      drawCorniceAt(tools, F, 35.90, 39.95, 14.30, 14.95, C.stone, 2, undefined, ff(37.9));
      // #20 white erker + cornice
      drawOrielAt(tools, F, 42.37, 3.90, 7.00, 2.15, 0.68, C.stone, C.flatRoof, ff(42.37));
      drawCorniceAt(tools, F, 40.15, 44.58, 11.45, 12.05, C.stone, 3, undefined, ff(42.37));
      // #16-18 balconies + portal + cornice
      drawBalconyAt(tools, F, 48.00, 3.85, 3.20, 0.75, C.stone, C.charcoal, ff(48.00));
      drawBalconyAt(tools, F, 54.40, 3.85, 3.20, 0.75, C.stone, C.charcoal, ff(54.40));
      drawPortalAt(tools, F, 51.20, 0.25, 3.45, 1.55, C.stone, ff(51.20));
      drawCorniceAt(tools, F, 44.78, 57.60, 15.15, 15.85, C.stone, 6, undefined, ff(51.2));
      drawStoopAt(tools, F, 58.65, 1.45, 1.45, 1.15, true, ff(58.65));
      drawCorniceAt(tools, F, 57.80, 63.10, 12.30, 12.90, C.stone, 3, undefined, ff(60.4));
      // #12 relief lintels, stoop, cornice
      drawStoopAt(tools, F, 64.35, 1.65, 1.35, 1.25, true, ff(64.35));
      for (const yL of [4.45, 7.85, 11.15]) slab(tools, F.f, 67.25, yL, 7.20, 0.22, 0.16, C.stone, ff(67.25) - 0.06);
      drawCorniceAt(tools, F, 63.30, 71.20, 16.55, 17.30, C.stone, 5, undefined, ff(67.25));
      drawCorniceAt(tools, F, 71.40, 77.05, 12.15, 12.75, C.stone, 2, undefined, ff(74.2));
    },
  };

  // Party walls against Falckstraat 53 west (w.n[0] < -0.8 && w.cx < -31) and Frederiksplein 8 east (w.n[0] > 0.8 && w.cx > 36)
  const {isPlain, zoneForWall} = defaultCanalZone(
    src,
    w => (w.n[0] < -0.8 && w.cx < -31) || (w.n[0] > 0.8 && w.cx > 36),
  );

  buildHandBlock(b, {
    src: src as never,
    fronts: [fFred],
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
