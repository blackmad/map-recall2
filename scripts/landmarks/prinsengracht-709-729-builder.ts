import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './prinsengracht-709-729-footprints.json';
import {
  bayRow,
  C,
  canalBays,
  defaultCanalZone,
  drawCorniceAt,
  drawPortalAt,
  drawStoopAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  R4,
  R5,
  SASH,
  type MultiPandSrc,
} from './ag04-north-kit';

/**
 * Prinsengracht 709-729 (9 pands):
 * #709-#711 tall 1923 red-brown brick block, #715-#719 brick & charcoal canal houses with stoops,
 * #721-#727 paired dark charcoal & warm brown brick houses over stone souterrains with stoops & dormers,
 * #729 brown brick 3-bay cornice mansion.
 */
export function buildPrinsengracht709729(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fCanal: Front = {
    tag: 'w02-228',
    a: [-9.56, -1.10],
    b: [39.98, 52.65],
    n: norm2(-0.7353, 0.6778),
    ownEdge: true,
    segs: [
      // #709-#711 (s 0..17.65): tall 1923 red-brown brick over stone souterrain
      {
        s: [0, 17.65],
        bands: [[2.45, C.plinth], [99, C.red]],
        wins: [
          ...bayRow(0, 5.59, 2, [[0.55, 2.05], [3.15, 6.25], [7.10, 9.85], [10.65, 13.15], [13.90, 16.05]], {doorIdx: 1, margin: 0.40, winW: 1.05}),
          ...bayRow(7.03, 17.65, 4, [[0.55, 2.05], [3.15, 6.25], [7.10, 9.85], [10.65, 13.15], [13.90, 16.05], [16.85, 18.85]], {doorIdx: 1, margin: 0.50, winW: 1.15}),
        ],
      },
      // #713 infill (s 17.65..25.30)
      {
        s: [17.65, 25.30],
        bands: [[2.45, C.plinth], [99, C.brick]],
        wins: [],
      },
      // #715-#717 (s 25.30..37.45)
      {
        s: [25.30, 37.45],
        bands: [[2.40, C.plinth], [99, C.brick]],
        wins: canalBays(25.30, 37.45, 2.4, [[0.55, 2.05], [3.15, 6.05], [6.85, 9.35], [10.10, 11.95]], {doorIdx: 2, winW: 1.10}),
      },
      // #719 (s 37.45..43.81)
      {
        s: [37.45, 43.81],
        bands: [[2.40, C.plinth], [99, C.charcoal]],
        wins: bayRow(37.45, 43.06, 2, [[0.55, 2.00], [3.10, 5.75], [6.55, 8.75]], {doorIdx: 0, margin: 0.40, winW: 1.05}),
      },
      // #721 (s 43.81..50.17)
      {
        s: [43.81, 50.17],
        bands: [[2.45, C.plinth], [99, C.brick]],
        wins: bayRow(43.81, 50.17, 3, [[0.55, 2.05], [3.15, 6.05], [6.85, 9.35], [10.10, 11.50]], {doorIdx: 2, margin: 0.45, winW: 1.05}),
      },
      // #723 (s 50.17..56.40)
      {
        s: [50.17, 56.40],
        bands: [[2.45, C.plinth], [99, C.charcoal]],
        wins: bayRow(50.17, 56.40, 3, [[0.55, 2.05], [3.15, 6.05], [6.85, 9.25], [9.95, 11.25]], {doorIdx: 2, margin: 0.45, winW: 1.05}),
      },
      // #725 (s 56.40..62.75)
      {
        s: [56.40, 62.75],
        bands: [[2.45, C.plinth], [99, C.charcoal]],
        wins: bayRow(56.40, 62.75, 3, [[0.55, 2.05], [3.15, 6.05], [6.85, 9.25], [9.95, 11.15]], {doorIdx: 2, margin: 0.45, winW: 1.05}),
      },
      // #727 (s 62.75..69.06)
      {
        s: [62.75, 69.06],
        bands: [[2.45, C.plinth], [99, C.brick]],
        wins: bayRow(62.75, 69.06, 3, [[0.55, 2.05], [3.15, 6.05], [6.85, 9.25], [9.95, 11.05]], {doorIdx: 0, margin: 0.45, winW: 1.05}),
      },
      // #729 (s 69.06..73.09: 69.06..71.43 low deck + 71.43..73.09 main house)
      {
        s: [69.06, 71.43],
        bands: [[2.45, C.plinth], [99, C.brick]],
        wins: bayRow(69.06, 71.43, 1, [[0.55, 2.05]], {doorIdx: 0, margin: 0.35, winW: 0.90}),
      },
      {
        s: [71.43, 74.35],
        bands: [[2.45, C.plinth], [99, C.brick]],
        wins: bayRow(71.43, 73.09, 1, [[0.55, 2.05], [3.15, 5.95], [6.75, 9.15], [9.85, 11.75]], {margin: 0.35, winW: 0.85}),
      },
    ],
    extra: (tools, F) => {
      const off = frontOutFn(src, fCanal);
      drawStoopAt(tools, F, 11.0, 2.1, 1.30, 1.35, true, off(11.0));
      drawCorniceAt(tools, F, 0.1, 17.55, 19.3, 20.0, C.stone, 8, undefined, off(8.8));
      drawStoopAt(tools, F, 31.38, 1.8, 1.25, 1.30, true, off(31.38));
      drawCorniceAt(tools, F, 25.4, 37.35, 12.1, 12.65, C.stone, 5, undefined, off(31.4));
      drawCorniceAt(tools, F, 37.55, 42.95, 9.2, 9.75, C.stone, 3, undefined, off(40.2));
      // #721-#727 stoops, portals, cornices & rooftop dormers
      drawStoopAt(tools, F, 48.9, 1.95, 1.30, 1.35, true, off(48.9));
      drawPortalAt(tools, F, 48.9, 2.40, 5.50, 1.35, C.stone, off(48.9));
      drawCorniceAt(tools, F, 43.9, 50.05, 12.2, 12.8, C.stone, 4, 47.0, off(47.0));
      drawStoopAt(tools, F, 55.1, 1.95, 1.30, 1.35, true, off(55.1));
      drawPortalAt(tools, F, 55.1, 2.40, 5.50, 1.35, C.stone, off(55.1));
      drawCorniceAt(tools, F, 50.25, 56.3, 11.4, 12.0, C.stone, 4, 53.3, off(53.3));
      slab(tools, F.f, 53.3, 12.0, 1.45, 1.25, 0.70, C.stone, off(53.3) - 0.35);
      drawStoopAt(tools, F, 61.5, 1.95, 1.30, 1.35, true, off(61.5));
      drawPortalAt(tools, F, 61.5, 2.40, 5.50, 1.35, C.stone, off(61.5));
      drawCorniceAt(tools, F, 56.5, 62.65, 11.4, 12.0, C.stone, 4, 59.5, off(59.5));
      slab(tools, F.f, 59.5, 12.0, 1.45, 1.25, 0.70, C.stone, off(59.5) - 0.35);
      drawCorniceAt(tools, F, 62.85, 68.95, 11.1, 11.7, C.stone, 4, 65.9, off(65.9));
      drawCorniceAt(tools, F, 69.15, 73.0, 14.1, 14.8, C.stone, 3, undefined, off(71.0));
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.brick);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fCanal],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 19.5,
    setbackColour: C.stone,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
