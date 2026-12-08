import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './prinsengracht-731-757-footprints.json';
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
  prepareEnsembleShell,
  type MultiPandSrc,
} from './ag04-north-kit';

/**
 * Prinsengracht 731-757 (9 pands):
 * Grand 1655-1880 canal row in warm brown & dark charcoal brick over grey stone souterrains,
 * with raised stone stoops, iron railings, neck-gable sandstone crests, and hoist beams.
 */
export function buildPrinsengracht731757(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fCanal: Front = {
    tag: 'w01-227',
    a: [-7.26, 4.18],
    b: [46.28, 64.75],
    n: norm2(-0.7492, 0.6623),
    ownEdge: true,
    segs: [
      // #731 (s 0..5.61)
      {
        s: [0, 5.61],
        bands: [[2.40, C.plinth], [99, C.brick]],
        wins: bayRow(0, 5.21, 3, [[0.55, 2.00], [3.10, 6.00], [6.80, 9.25], [10.05, 11.95]], {doorIdx: 0, margin: 0.40, winW: 0.95}),
      },
      // #733-#735 (s 5.61..18.87)
      {
        s: [5.61, 18.87],
        bands: [[2.40, C.plinth], [99, C.brick]],
        wins: [
          ...bayRow(5.61, 11.51, 3, [[0.55, 2.00], [3.10, 6.00], [6.80, 9.25], [10.00, 11.45]], {doorIdx: 2, margin: 0.45, winW: 1.00}),
          ...bayRow(14.00, 18.87, 2, [[0.55, 2.00], [3.10, 5.95], [6.75, 9.20], [9.95, 11.35]], {doorIdx: 0, margin: 0.45, winW: 1.05}),
        ],
      },
      // #737 (s 18.87..25.41)
      {
        s: [18.87, 25.41],
        bands: [[2.40, C.plinth], [99, C.charcoal]],
        wins: bayRow(18.87, 24.58, 3, [[0.55, 2.00], [3.10, 6.00], [6.80, 9.25], [10.00, 11.85]], {doorIdx: 0, margin: 0.45, winW: 1.05}),
      },
      // #739-#741 (pieces 25.41..26.96, gap fill 26.96..27.81, & 27.81..36.96)
      {
        s: [25.41, 26.96],
        bands: [[2.45, C.plinth], [99, C.brick]],
        wins: bayRow(25.41, 26.96, 1, [[3.15, 6.05], [6.85, 9.45], [10.20, 12.60], [13.35, 15.25]], {margin: 0.30, winW: 0.85}),
      },
      {
        s: [26.96, 27.81],
        bands: [[2.45, C.plinth], [99, C.brick]],
        wins: [],
      },
      {
        s: [27.81, 36.96],
        bands: [[2.45, C.plinth], [99, C.brick]],
        wins: bayRow(27.81, 32.68, 2, [[0.55, 2.05], [3.15, 6.05], [6.85, 9.45], [10.20, 12.60], [13.35, 15.25]], {doorIdx: 0, margin: 0.45, winW: 1.15}),
      },
      // #743-#745 (s 36.96..49.58)
      {
        s: [36.96, 49.58],
        bands: [[2.40, C.plinth], [99, C.brick]],
        wins: [
          ...bayRow(36.96, 41.77, 2, [[0.55, 2.00], [3.10, 6.00], [6.80, 9.25], [10.00, 12.00]], {doorIdx: 0, margin: 0.40, winW: 1.05}),
          ...bayRow(42.67, 49.58, 3, [[0.55, 2.00], [3.10, 6.00], [6.80, 9.25], [10.00, 12.25]], {doorIdx: 1, margin: 0.45, winW: 1.10}),
        ],
      },
      // #749 (s 49.58..64.55)
      {
        s: [49.58, 64.55],
        bands: [[2.40, C.plinth], [99, C.red]],
        wins: [
          ...bayRow(49.58, 52.12, 1, [[0.55, 2.00], [3.10, 5.95], [6.75, 9.20], [9.95, 11.55]], {doorIdx: 0, margin: 0.40, winW: 1.00}),
          ...bayRow(55.08, 58.80, 2, [[0.55, 2.00], [3.10, 5.95], [6.75, 9.20], [9.95, 11.85]], {margin: 0.35, winW: 0.95}),
          ...bayRow(60.07, 64.55, 2, [[0.55, 2.00], [3.10, 5.95], [6.75, 9.20], [9.95, 11.45]], {doorIdx: 1, margin: 0.40, winW: 1.00}),
        ],
      },
      // #753-#755 (s 64.55..74.57)
      {
        s: [64.55, 74.57],
        bands: [[2.40, C.plinth], [99, C.red]],
        wins: [
          ...bayRow(64.55, 69.53, 3, [[0.55, 2.00], [3.10, 5.95], [6.75, 9.20], [9.95, 11.35]], {doorIdx: 0, margin: 0.40, winW: 0.95}),
          ...bayRow(69.53, 72.19, 1, [[0.55, 2.00], [3.10, 5.95], [6.75, 9.20], [9.95, 11.65]], {margin: 0.40, winW: 1.00}),
        ],
      },
      // #757 (s 74.57..80.84)
      {
        s: [74.57, 80.84],
        bands: [[2.40, C.plinth], [99, C.brick]],
        wins: bayRow(74.57, 80.84, 3, [[0.55, 2.00], [3.10, 5.85], [6.35, 7.65]], {doorIdx: 0, margin: 0.45, winW: 1.05}),
      },
    ],
    extra: (tools, F) => {
      const off = frontOutFn(src, fCanal);
      drawStoopAt(tools, F, 10.2, 2.0, 1.30, 1.35, true, off(10.2));
      drawGableTrimAt(tools, F, 8.6, 11.8, 3.8, 15.8, C.stone, true, off(8.6));
      drawStoopAt(tools, F, 20.0, 1.9, 1.25, 1.35, true, off(20.0));
      drawGableTrimAt(tools, F, 21.7, 12.4, 3.6, 15.5, C.stone, true, off(21.7));
      drawCorniceAt(tools, F, 27.85, 32.60, 17.5, 18.2, C.stone, 3, 30.2, off(30.2));
      drawStoopAt(tools, F, 38.2, 2.0, 1.30, 1.40, true, off(38.2));
      drawPortalAt(tools, F, 38.2, 2.40, 5.50, 1.40, C.stone, off(38.2));
      drawGableTrimAt(tools, F, 45.5, 13.4, 4.2, 18.0, C.stone, true, off(45.5));
      drawStoopAt(tools, F, 50.8, 1.9, 1.25, 1.35, true, off(50.8));
      drawGableTrimAt(tools, F, 57.0, 12.1, 3.8, 15.3, C.stone, true, off(57.0));
      drawGableTrimAt(tools, F, 67.0, 11.7, 3.8, 15.3, C.stone, true, off(67.0));
      drawCorniceAt(tools, F, 74.65, 80.75, 7.8, 8.4, C.stone, 4, undefined, off(77.7) - 0.35);
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.brick);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fCanal],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 17.5,
    setbackColour: C.stone,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
