import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './herengracht-419-429-footprints.json';
import {
  bayRow,
  C,
  defaultCanalZone,
  DOOR,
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
  SASH,
  SHOP,
  type MultiPandSrc,
} from './ag01-east-kit';

/**
 * Herengracht 419-429 (6 pands):
 * #419 brown brick house flanking the north alley, #421 1665 coach house with white-framed
 * carriage doors & transom grid, #423 portal house, and #425-#429 tall 4-storey brick mansions
 * over grey stone souterrains with stoops and white cornices.
 */
export function buildHerengracht419429(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fHer: Front = {
    tag: 'w02-224',
    a: [-17.25, -4.51],
    b: [8.58, 20.00],
    n: norm2(-0.6880, 0.7250),
    ownEdge: true,
    segs: [
      // #419 (p0, s 0..4.98, yt=14.99)
      {
        s: [0, 4.98],
        bands: [[1.65, C.plinth], [99, C.brick]],
        wins: bayRow(0, 4.98, 2, [[1.85, 4.05], R1, R2, R3], {doorIdx: 1, margin: 0.60, winW: 1.05}),
      },
      // #421 (p1, s 5.01..9.11, st=11.22, yt=14.37): coach house with white timber carriage frame
      {
        s: [5.01, 9.11],
        bands: [[3.85, C.stone], [99, C.brick]],
        wins: [
          {s: 6.45, w: 2.15, y: [0.20, 2.55], o: SHOP(2, C.dark)},
          {s: 6.45, w: 2.15, y: [2.75, 3.60], o: SASH(4)},
          {s: 8.35, w: 0.90, y: [0.20, 2.55], o: DOOR(C.dark)},
          {s: 8.35, w: 0.90, y: [2.75, 3.60], o: SASH(2)},
          ...bayRow(5.01, 9.11, 2, [R1, R2], {margin: 0.50, winW: 1.00}),
        ],
      },
      // #423 (p2, s 9.11..12.58, st=12.66, yt=16.08)
      {
        s: [9.11, 12.58],
        bands: [[1.65, C.plinth], [99, C.brick]],
        wins: bayRow(9.11, 12.58, 2, [[1.85, 4.05], R1, R2, R3], {doorIdx: 0, margin: 0.35, winW: 0.85}),
      },
      // #425 (p3, s 15.43..24.22, yt=15.38)
      {
        s: [15.43, 24.22],
        bands: [[1.85, C.plinth], [99, C.brick]],
        wins: bayRow(15.43, 24.22, 3, [[2.05, 4.35], R1, R2, [10.45, 12.35]], {doorIdx: 0, margin: 0.85, winW: 1.25}),
      },
      // #427 (p4, s 25.58..30.60, st=14.66, yt=19.05)
      {
        s: [25.58, 30.60],
        bands: [[1.85, C.plinth], [99, C.brick]],
        wins: bayRow(25.58, 30.60, 3, [[2.05, 4.35], [5.15, 7.45], [8.25, 10.35], [11.15, 13.05]], {doorIdx: 2, margin: 0.45, winW: 0.92}),
      },
      // #429 (p5, s 30.60..35.63, st=14.54, yt=19.15)
      {
        s: [30.60, 35.63],
        bands: [[1.85, C.plinth], [99, C.brick]],
        wins: bayRow(30.60, 35.63, 3, [[2.05, 4.35], [5.15, 7.45], [8.25, 10.35], [11.15, 13.05]], {doorIdx: 2, margin: 0.45, winW: 0.92}),
      },
    ],
    extra: (tools, F) => {
      const fh = frontOutFn(src, fHer);
      drawStoopAt(tools, F, 3.60, 1.55, 1.50, 1.25, true, fh(3.60));
      drawCorniceAt(tools, F, 0.10, 4.90, 14.15, 14.85, C.frame, 3, undefined, fh(2.49));
      drawCorniceAt(tools, F, 5.08, 9.05, 10.55, 11.15, C.frame, 0, undefined, fh(7.06));
      drawPortalAt(tools, F, 9.95, 0.25, 3.95, 1.45, C.frame, fh(9.95));
      drawGableTrimAt(tools, F, 10.85, 12.66, 3.10, 15.85, C.stone, true, fh(10.85));

      drawStoopAt(tools, F, 17.05, 1.85, 1.75, 1.45, true, fh(17.05));
      drawCorniceAt(tools, F, 15.50, 24.15, 14.55, 15.25, C.frame, 5, undefined, fh(19.82));

      drawStoopAt(tools, F, 29.65, 1.75, 1.75, 1.45, true, fh(29.65));
      drawGableTrimAt(tools, F, 28.09, 14.66, 4.20, 18.85, C.stone, true, fh(28.09));

      drawStoopAt(tools, F, 34.70, 1.75, 1.75, 1.45, true, fh(34.70));
      drawGableTrimAt(tools, F, 33.11, 14.54, 4.20, 18.95, C.stone, true, fh(33.11));
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fHer],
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
