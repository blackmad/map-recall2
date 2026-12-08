import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './herengracht-433-437-singel-462-464-footprints.json';
import {
  bayRow,
  C,
  defaultCanalZone,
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
  RIBBON,
  SHOP,
  type MultiPandSrc,
} from './ag01-east-kit';

/**
 * Herengracht 433-437 & Singel 462-464 (4 pands):
 * #433 brown brick canal house with sandstone portal & Heisteeg side flank, #435-#437 curved
 * brown brick facade over sandstone ground arcade with projecting balcony portico, and Singel
 * 462-464 cream stone facades over dark retail/hotel ground fascia.
 */
export function buildHerengracht433437Singel462464(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fHer: Front = {
    tag: 'w01-224',
    a: [-35.87, 11.82],
    b: [-14.47, 32.13],
    n: norm2(-0.6880, 0.7250),
    ownEdge: true,
    segs: [
      // #433 (p0, s 0..16.55, yt=15.86)
      {
        s: [0, 16.55],
        bands: [[1.75, C.plinth], [99, C.brick]],
        wins: bayRow(0, 16.55, 5, [[1.95, 4.25], [5.05, 7.35], [8.15, 10.25], [11.05, 12.95]], {doorIdx: 2, margin: 0.95, winW: 1.35}),
      },
      // #435-#437 (p1, s 16.55..29.51, yt=20.27): stone ground arcade + brick upper
      {
        s: [16.55, 29.51],
        bands: [[3.85, C.stone], [99, C.brick]],
        wins: [
          ...bayRow(16.55, 29.51, 5, [[0.35, 3.25]], {doorIdx: 2, margin: 0.75, winW: 1.55, sashO: SHOP(2)}),
          ...bayRow(16.55, 29.51, 5, [[4.65, 7.25], [8.15, 10.55], [11.45, 13.55], [14.35, 16.25]], {margin: 0.75, winW: 1.35}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fh = frontOutFn(src, fHer);
      drawStoopAt(tools, F, 8.27, 2.60, 1.65, 1.75, true, fh(8.27));
      drawPortalAt(tools, F, 8.27, 1.75, 4.55, 2.25, C.stone, fh(8.27));
      drawCorniceAt(tools, F, 0.25, 4.00, 14.95, 15.65, C.frame, 2, undefined, fh(2.1));
      drawCorniceAt(tools, F, 5.25, 7.15, 14.95, 15.65, C.frame, 1, undefined, fh(6.2));
      drawCorniceAt(tools, F, 8.40, 12.25, 14.95, 15.65, C.frame, 2, undefined, fh(10.3));

      drawPortalAt(tools, F, 23.03, 0.25, 3.85, 2.40, C.stone, fh(23.03));
      drawBalconyAt(tools, F, 23.03, 3.95, 2.55, 0.90, C.stone, C.stone, fh(23.03));
      drawCorniceAt(tools, F, 16.65, 29.40, 19.35, 20.15, C.stone, 6, undefined, fh(23.03));
    },
  };

  const fSingel: Front = {
    tag: 'w06-50',
    a: [31.71, -16.30],
    b: [23.44, -26.19],
    n: norm2(0.7670, -0.6420),
    ownEdge: true,
    segs: [
      // #464 (p3, s 0..6.37, st=14.80, yt=18.01)
      {
        s: [0, 6.37],
        bands: [[3.75, C.stone], [99, C.stone]],
        wins: bayRow(0, 6.37, 3, [[0.35, 3.10], R1, R2, [10.35, 12.15]], {doorIdx: 1, margin: 0.50, winW: 1.05}),
      },
      // #462 (p2, s 6.37..12.89, st=14.84, yt=18.29): Supperhotel black ground fascia + stone upper
      {
        s: [6.37, 12.89],
        bands: [[3.75, C.charcoal], [99, C.stone]],
        wins: [
          {s: 9.63, w: 4.90, y: [0.20, 2.85], o: SHOP(4)},
          ...bayRow(6.37, 12.89, 3, [R1, R2, [10.35, 12.15]], {margin: 0.50, winW: 1.15, sashO: RIBBON(2, 1)}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fs = frontOutFn(src, fSingel);
      drawGableTrimAt(tools, F, 2.97, 14.80, 3.10, 17.85, C.stone, true, fs(2.97));
      drawGableTrimAt(tools, F, 9.60, 14.84, 3.80, 18.10, C.stone, true, fs(9.60));
    },
  };

  // Heisteeg NW flank (p0, w02-306, shifted -0.30 m along n so all stepped pieces stay within 1.2 m)
  const fHeisteeg: Front = {
    tag: 'w02-306',
    a: [-11.29, -13.52],
    b: [-36.50, 7.49],
    n: norm2(-0.6400, -0.7680),
    ownEdge: true,
    segs: [
      {
        s: [0, 32.84],
        bands: [[1.75, C.plinth], [99, C.brick]],
        wins: bayRow(0, 32.84, 8, [[1.95, 4.25], R1, R2, R3, R4], {doorIdx: 6, margin: 1.05, winW: 1.25}),
      },
    ],
    extra: (tools, F) => {
      const fh = frontOutFn(src, fHeisteeg);
      drawStoopAt(tools, F, 25.45, 1.65, 1.55, 1.35, true, fh(25.45));
    },
  };

  // Koningsplein SE flank (p1, w03-140)
  const fKonings: Front = {
    tag: 'w03-140',
    a: [-15.61, 30.84],
    b: [-4.74, 21.83],
    n: norm2(0.6380, 0.7700),
    ownEdge: true,
    segs: [
      {
        s: [0, 14.12],
        bands: [[3.65, C.stone], [99, C.tile]],
        wins: [
          {s: 4.80, w: 3.10, y: [0.20, 3.05], o: SHOP(2, C.walnut)},
          ...bayRow(0, 14.12, 4, [R1, R2, R3, R4], {margin: 0.75, winW: 1.20}),
        ],
      },
    ],
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fHer, fSingel, fHeisteeg, fKonings],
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
