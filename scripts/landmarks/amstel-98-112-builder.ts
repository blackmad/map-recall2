import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './amstel-98-112-footprints.json';
import {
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
  RG,
  safeBayRow,
  SHOP,
  type MultiPandSrc,
} from './ag03-north-kit';

/**
 * Amstel 98-112 & Bakkersstraat 10-12 (8 pands):
 * Historic early-18th-c. canal row with bell gables and classical stoops (#102-112),
 * dark charcoal pub corner (#104-106), and brown-brick Bakkersstraat flank.
 */
export function buildAmstel98112(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fAmstelEast: Front = {
    tag: 'w03-6',
    a: [32.37, -27.21],
    b: [16.58, -28.98],
    n: norm2(0.1114, -0.9938),
    ownEdge: true,
    segs: [
      // Amstel 112 (178947, s=0..5.73, step=9.75, yt=13.43): brown brick corner shopfront
      {
        s: [0, 5.73],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 2.86, w: 3.80, y: [0.25, 2.85], o: SHOP(3)},
          ...safeBayRow(0.14, 5.73, 3, [R1, R2], 9.65, {margin: 0.45, winW: 0.95, sashCols: 2}),
        ],
      },
      // Amstel 110 (178955, s=5.73..11.34, step=13.27, yt=18.72): tall red-brick bell gable & stoop
      {
        s: [5.73, 11.34],
        bands: [[3.35, C.plinth], [99, C.red]],
        wins: [
          {s: 7.15, w: 1.45, y: [0.40, 2.95], o: DOOR(C.dark)},
          ...safeBayRow(8.10, 11.34, 2, [RG], 3.35, {margin: 0.35, winW: 0.90, sashCols: 2}),
          ...safeBayRow(5.73, 11.34, 3, [R1, R2, R3], 13.15, {margin: 0.45, winW: 0.95, sashCols: 2}),
        ],
      },
      // Amstel 108 (178951, s=11.34..15.89, step=12.90, yt=17.34): warm brick 1725 canal house
      {
        s: [11.34, 15.89],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 12.60, w: 1.40, y: [0.40, 2.95], o: DOOR(C.dark)},
          ...safeBayRow(13.55, 15.89, 1, [RG], 3.35, {margin: 0.35, winW: 0.95, sashCols: 2}),
          ...safeBayRow(11.34, 15.89, 3, [R1, R2, R3], 12.80, {margin: 0.40, winW: 0.90, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fa = frontOutFn(src, fAmstelEast);
      drawGableTrimAt(tools, F, 2.86, 9.75, 3.80, 13.30, C.stone, true, fa(2.86));
      drawStoopAt(tools, F, 7.15, 1.75, 0.85, 1.35, true, fa(7.15));
      drawPortalAt(tools, F, 7.15, 0.25, 3.05, 1.55, C.stone, fa(7.15));
      drawGableTrimAt(tools, F, 8.53, 13.25, 4.40, 18.55, C.stone, true, fa(8.53));
      drawStoopAt(tools, F, 12.60, 1.75, 0.85, 1.35, true, fa(12.60));
      drawGableTrimAt(tools, F, 13.61, 12.85, 3.80, 17.20, C.stone, true, fa(13.61));
    },
  };

  const fAmstelMid: Front = {
    tag: 'w05-357',
    a: [16.58, -28.98],
    b: [6.36, -28.49],
    n: norm2(-0.0479, -0.9989),
    ownEdge: true,
    segs: [
      // Amstel 106 (178950, s=0..5.15, step=10.97, yt=15.34): dark charcoal 1905 gable
      {
        s: [0, 5.15],
        bands: [[3.25, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 1.55, w: 1.40, y: [0.40, 2.90], o: DOOR(C.dark)},
          ...safeBayRow(2.50, 5.09, 2, [RG], 3.25, {margin: 0.30, winW: 0.85, sashCols: 2}),
          ...safeBayRow(0.32, 5.09, 3, [R1, R2], 10.85, {margin: 0.40, winW: 0.90, sashCols: 2}),
        ],
      },
      // Amstel 104 (178954, s=5.15..10.23, step=12.20, yt=16.73): dark charcoal cafe corner
      {
        s: [5.15, 10.23],
        bands: [[3.35, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 7.69, w: 3.60, y: [0.25, 2.95], o: SHOP(3, C.dark)},
          ...safeBayRow(5.23, 10.23, 3, [R1, R2, R3], 12.10, {margin: 0.40, winW: 0.90, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fm = frontOutFn(src, fAmstelMid);
      drawStoopAt(tools, F, 1.55, 1.75, 0.80, 1.30, true, fm(1.55));
      drawGableTrimAt(tools, F, 2.70, 10.95, 3.90, 15.20, C.stone, true, fm(2.70));
      drawGableTrimAt(tools, F, 7.69, 12.15, 4.10, 16.60, C.stone, true, fm(7.69));
    },
  };

  const fAmstelWest: Front = {
    tag: 'w12-355',
    a: [6.22, -28.61],
    b: [1.18, -28.20],
    n: norm2(-0.0811, -0.9967),
    ownEdge: true,
    segs: [
      // Amstel 102 (178949, s=0..5.06, step=9.99/10.55, yt=14.07)
      {
        s: [0, 5.06],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 1.45, w: 1.40, y: [0.40, 2.90], o: DOOR(C.dark)},
          ...safeBayRow(2.35, 5.06, 2, [RG], 3.25, {margin: 0.30, winW: 0.80, sashCols: 2}),
          ...safeBayRow(0.21, 5.06, 3, [R1, R2], 9.90, {margin: 0.40, winW: 0.90, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fw = frontOutFn(src, fAmstelWest);
      drawStoopAt(tools, F, 1.45, 1.75, 0.80, 1.30, true, fw(1.45));
      drawGableTrimAt(tools, F, 2.60, 10.00, 3.80, 13.95, C.stone, true, fw(2.60));
    },
  };

  const fBakkersstraat: Front = {
    tag: 'w01-93',
    a: [30.90, -1.62],
    b: [32.37, -27.21],
    n: norm2(0.9984, 0.0573),
    ownEdge: true,
    segs: [
      {
        s: [0, 9.69],
        bands: [[3.15, C.charcoal], [99, C.brick]],
        wins: [
          {s: 4.84, w: 5.40, y: [0.25, 2.75], o: SHOP(4)},
          ...safeBayRow(0, 9.69, 4, [R1], 7.15, {margin: 0.65, winW: 0.95, sashCols: 2}),
        ],
      },
      {
        s: [9.69, 25.63],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 14.50, w: 4.50, y: [0.25, 2.85], o: SHOP(4)},
          {s: 21.50, w: 4.50, y: [0.25, 2.85], o: SHOP(4)},
          ...safeBayRow(9.69, 25.40, 6, [R1, R2], 9.70, {margin: 0.70, winW: 1.00, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fb = frontOutFn(src, fBakkersstraat);
      drawCorniceAt(tools, F, 9.75, 25.35, 9.25, 9.75, C.stone, 6, undefined, fb(17.5));
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.brick);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fAmstelEast, fAmstelMid, fAmstelWest, fBakkersstraat],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
