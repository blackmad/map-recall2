import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './amstel-172-178-footprints.json';
import {
  C,
  defaultCanalZone,
  DOOR,
  drawCorniceAt,
  drawGableTrimAt,
  drawPilastersAt,
  drawPortalAt,
  drawSpeklagenAt,
  drawStoopAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  safeBayRow,
  SHOP,
  type MultiPandSrc,
} from './ag03-north-kit';

/**
 * Amstel 172-178 & Wagenstraat 2 (3 pands):
 * Double-wide 1665 Amstel 172-174 red-brick mansion with classical stone portico & pilasters,
 * restored curved bell-gable Amstel 176, and dark shopfront corner Amstel 178 / Wagenstraat 2.
 */
export function buildAmstel172178(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fAmstel: Front = {
    tag: 'w02-30',
    a: [5.42, -5.32],
    b: [-8.35, -13.31],
    n: norm2(0.5019, -0.8649),
    ownEdge: true,
    segs: [
      // Amstel 176 (171372, s=0..5.98, step=8.98, yt=12.58): warm brown brick bell gable
      {
        s: [0, 5.98],
        bands: [[3.15, C.charcoal], [99, C.brick]],
        wins: [
          {s: 1.50, w: 1.35, y: [0.30, 2.85], o: DOOR(C.dark)},
          {s: 4.10, w: 2.30, y: [0.25, 2.85], o: SHOP(2)},
          ...safeBayRow(0.06, 5.98, 3, [R1, R2], 8.90, {margin: 0.45, winW: 0.90, sashCols: 2}),
        ],
      },
      // Amstel 172-174 (171373, s=5.98..15.92, step=8.55..9.13, yt=13.60): double red brick portico house
      {
        s: [5.98, 15.92],
        bands: [[3.25, C.stone], [99, C.red]],
        wins: [
          {s: 8.40, w: 1.45, y: [0.40, 2.95], o: DOOR(C.dark)},
          {s: 12.60, w: 4.20, y: [0.25, 2.95], o: SHOP(3)},
          ...safeBayRow(5.98, 15.92, 5, [R1, R2], 8.95, {margin: 0.65, winW: 1.00, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fa = frontOutFn(src, fAmstel);
      drawGableTrimAt(tools, F, 3.00, 9.00, 4.20, 12.45, C.stone, true, fa(3.00));
      drawStoopAt(tools, F, 8.40, 1.75, 0.85, 1.35, true, fa(8.40));
      drawPortalAt(tools, F, 8.40, 0.25, 3.10, 1.65, C.stone, fa(8.40));
      drawPilastersAt(tools, F, [6.25, 10.70, 15.65], 3.25, 9.10, 0.26, C.stone, fa(10.8));
      drawSpeklagenAt(tools, F, 6.05, 15.80, [4.0, 6.9, 8.8], C.stone, fa(10.8));
      drawCorniceAt(tools, F, 6.05, 15.85, 8.65, 9.15, C.stone, 5, undefined, fa(10.8));
      drawGableTrimAt(tools, F, 10.95, 9.20, 6.00, 13.45, C.stone, true, fa(10.95));
    },
  };

  const fAmstel178: Front = {
    tag: 'w07-29',
    a: [11.39, -2.05],
    b: [5.56, -5.31],
    n: norm2(0.4881, -0.8728),
    ownEdge: true,
    segs: [
      {
        s: [0, 6.68],
        bands: [[3.15, C.charcoal], [99, C.stone]],
        wins: [
          {s: 3.34, w: 4.50, y: [0.25, 2.85], o: SHOP(4, C.dark)},
          ...safeBayRow(0.08, 6.68, 3, [R1, R2], 7.45, {margin: 0.45, winW: 0.90, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const f8 = frontOutFn(src, fAmstel178);
      drawGableTrimAt(tools, F, 3.34, 7.60, 4.20, 11.80, C.stone, true, f8(3.34));
    },
  };

  const fWagenstraat: Front = {
    tag: 'w01-109',
    a: [5.83, 14.38],
    b: [11.39, -2.05],
    n: norm2(0.9472, 0.3205),
    ownEdge: true,
    segs: [
      {
        s: [0, 17.35],
        bands: [[3.15, C.charcoal], [99, C.brick]],
        wins: [
          {s: 4.30, w: 6.20, y: [0.25, 2.85], o: SHOP(5, C.dark)},
          {s: 12.80, w: 6.20, y: [0.25, 2.85], o: SHOP(5, C.dark)},
          ...safeBayRow(0, 17.10, 6, [R1], 7.40, {margin: 0.70, winW: 1.00, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fw = frontOutFn(src, fWagenstraat);
      drawCorniceAt(tools, F, 0.15, 17.00, 6.90, 7.40, C.stone, 6, undefined, fw(8.55));
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.brick);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fAmstel, fAmstel178, fWagenstraat],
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
