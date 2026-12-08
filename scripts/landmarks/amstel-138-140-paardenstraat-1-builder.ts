import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './amstel-138-140-paardenstraat-1-footprints.json';
import {
  C,
  defaultCanalZone,
  DOOR,
  drawCorniceAt,
  drawGableTrimAt,
  drawStoopAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  RG,
  safeBayRow,
  SHOP,
  type MultiPandSrc,
} from './ag03-north-kit';

/**
 * Amstel 138-140 & Paardenstraat 1 (3 pands):
 * Twin 1750/1757 dark charcoal bell-gabled canal houses over white-framed shopfronts
 * and dark carriage doors on Amstel 138-140, adjoining stuccoed Paardenstraat 1.
 */
export function buildAmstel138140Paardenstraat1(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fAmstel: Front = {
    tag: 'w02-6',
    a: [11.10, -11.80],
    b: [-2.91, -13.35],
    n: norm2(0.1092, -0.994),
    ownEdge: true,
    segs: [
      // Amstel 140 (177696, s=0..7.15, step=13.10, yt=18.14): dark charcoal + white shopfront
      {
        s: [0, 7.15],
        bands: [[3.35, C.stone], [99, C.charcoal]],
        wins: [
          {s: 3.65, w: 4.80, y: [0.25, 2.95], o: SHOP(4)},
          ...safeBayRow(0.15, 7.15, 3, [R1, R2], 12.95, {margin: 0.60, winW: 1.00, sashCols: 2}),
        ],
      },
      // Amstel 138 (177695, s=7.15..14.10, step=12.60, yt=18.45): dark charcoal + carriage door
      {
        s: [7.15, 14.10],
        bands: [[3.35, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 9.00, w: 1.65, y: [0.25, 2.95], o: DOOR(C.dark)},
          {s: 11.95, w: 2.80, y: [0.25, 2.95], o: SHOP(3)},
          ...safeBayRow(7.15, 14.09, 3, [R1, R2], 12.45, {margin: 0.60, winW: 1.00, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fa = frontOutFn(src, fAmstel);
      drawGableTrimAt(tools, F, 3.65, 13.10, 4.60, 18.00, C.stone, true, fa(3.65));
      drawGableTrimAt(tools, F, 10.62, 12.60, 4.60, 18.30, C.stone, true, fa(10.62));
    },
  };

  const fPaardenstraat: Front = {
    tag: 'w01-280',
    a: [-2.91, -13.35],
    b: [-5.60, 1.32],
    n: norm2(-0.9836, -0.1805),
    ownEdge: true,
    segs: [
      // Amstel 138 west flank (s=0..9.93, yt=12.34): dark charcoal brick
      {
        s: [0, 9.93],
        bands: [[3.25, C.stone], [99, C.charcoal]],
        wins: [
          {s: 5.20, w: 5.80, y: [0.25, 2.85], o: SHOP(4)},
          ...safeBayRow(0.47, 9.93, 4, [R1, R2], 12.10, {margin: 0.65, winW: 0.95, sashCols: 2}),
        ],
      },
      // Paardenstraat 1 (177694, s=9.93..14.90, yt=13.25): white-stuccoed stoop house
      {
        s: [9.93, 14.90],
        bands: [[3.25, C.plinth], [99, C.stone]],
        wins: [
          {s: 11.20, w: 1.35, y: [0.40, 2.90], o: DOOR(C.dark)},
          ...safeBayRow(12.20, 14.90, 2, [RG], 3.25, {margin: 0.30, winW: 0.80, sashCols: 2}),
          ...safeBayRow(9.93, 14.90, 3, [R1, R2], 12.80, {margin: 0.45, winW: 0.85, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fp = frontOutFn(src, fPaardenstraat);
      drawCorniceAt(tools, F, 0.45, 9.85, 11.75, 12.25, C.stone, 4, undefined, fp(5.20));
      drawStoopAt(tools, F, 11.20, 1.75, 0.80, 1.30, true, fp(11.20));
      drawCorniceAt(tools, F, 9.95, 14.80, 12.55, 13.15, C.stone, 3, undefined, fp(12.40));
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.charcoal);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fAmstel, fPaardenstraat],
    wall: C.charcoal,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
