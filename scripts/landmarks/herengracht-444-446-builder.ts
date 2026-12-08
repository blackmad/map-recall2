import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './herengracht-444-446-footprints.json';
import {
  bayRow,
  C,
  defaultCanalZone,
  drawBalconyAt,
  drawCorniceAt,
  drawPortalAt,
  drawStoopAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  type MultiPandSrc,
} from './ag04-north-kit';

/**
 * Herengracht 444-446 (1 pand):
 * Grand 1669 dark charcoal double mansion over rusticated stone souterrain,
 * with double-flight stoop, iron balustrade, sandstone columned entrance portico,
 * projecting balcony, and deep console cornice.
 */
export function buildHerengracht444446(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fHer: Front = {
    tag: 'w01-43',
    a: [17.37, -3.36],
    b: [-2.59, -22.12],
    n: norm2(0.6848, -0.7287),
    ownEdge: true,
    segs: [
      // #446 (s 0..15.94)
      {
        s: [0, 15.94],
        bands: [[2.95, C.plinth], [99, C.charcoal]],
        wins: bayRow(0, 15.94, 5, [[0.55, 2.25], [3.55, 7.15], [8.05, 11.05], [11.95, 13.75]], {doorIdx: 2, margin: 0.70, winW: 1.20}),
      },
      // #444 (s 16.24..27.39)
      {
        s: [16.24, 27.39],
        bands: [[2.95, C.plinth], [99, C.charcoal]],
        wins: bayRow(16.24, 27.39, 3, [[0.55, 2.25], [3.55, 7.15], [8.05, 11.05], [11.95, 13.75]], {doorIdx: 0, margin: 0.65, winW: 1.25}),
      },
    ],
    extra: (tools, F) => {
      const off = frontOutFn(src, fHer);
      // #446 double-flight stoop, columned portico, projecting balcony & deep cornice
      drawStoopAt(tools, F, 7.97, 5.4, 1.65, 2.10, true, off(7.97));
      drawPortalAt(tools, F, 7.97, 2.95, 7.55, 3.60, C.stone, off(7.97));
      drawBalconyAt(tools, F, 7.97, 7.65, 3.70, 1.25, C.stone, C.dark, off(7.97));
      drawCorniceAt(tools, F, 0.1, 15.85, 14.5, 15.4, C.stone, 8, undefined, off(7.97));
      // #444 stoop & cornice
      drawStoopAt(tools, F, 18.2, 2.2, 1.45, 1.55, true, off(18.2));
      drawCorniceAt(tools, F, 16.3, 27.3, 14.8, 15.7, C.stone, 6, undefined, off(21.8));
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.charcoal);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fHer],
    wall: C.charcoal,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 17.5,
    setbackColour: C.stone,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.flatRoof : C.plinth),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
