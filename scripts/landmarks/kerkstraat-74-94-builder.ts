import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './kerkstraat-74-94-footprints.json';
import {
  bayRow,
  C,
  defaultCanalZone,
  DOOR,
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
  RG,
  RIBBON,
  SASH,
  SHOP,
  type MultiPandSrc,
} from './ag04-north-kit';

/**
 * Kerkstraat 74-94 (8 pands):
 * #90-#94 1980 tan brick apartment block with stacked central loggia balconies,
 * #88 brown brick bell gable with classical portal, #84-#86 1990 residential block,
 * #82 bell gable & stoop, #78 white-stuccoed 3-bay mansion over pillared ground shopfront.
 */
export function buildKerkstraat7494(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fKerk: Front = {
    tag: 'w02-46',
    a: [37.58, 31.34],
    b: [2.32, -4.57],
    n: norm2(0.7135, -0.7006),
    ownEdge: true,
    segs: [
      // #90-#94 (s 0..12.58)
      {
        s: [0, 12.58],
        bands: [[3.25, C.red], [99, C.stone]],
        wins: [
          {s: 2.20, w: 2.15, y: [0.20, 2.75], o: DOOR(C.dark)},
          {s: 6.30, w: 2.45, y: [0.20, 2.75], o: DOOR(C.dark)},
          {s: 10.40, w: 1.45, y: [0.20, 2.75], o: DOOR(C.dark)},
          ...[1.65, 3.35, 9.25, 11.05].flatMap(s => [
            {s, w: 1.05, y: R1, o: SASH(1)},
            {s, w: 1.05, y: R2, o: SASH(1)},
            {s, w: 1.00, y: R3, o: SASH(1)},
          ]),
          ...[R1, R2, R3].map(y => ({s: 6.30, w: 3.15, y, o: RIBBON(3, 1)})),
        ],
      },
      // #88 (s 12.58..18.40)
      {
        s: [12.58, 18.40],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 13.75, w: 1.00, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 16.05, w: 1.35, y: RG, o: SASH(2)},
          ...[14.25, 16.55].flatMap(s => [
            {s, w: 1.15, y: R1, o: SASH(2)},
            {s, w: 1.15, y: R2, o: SASH(2)},
            {s, w: 1.05, y: R3, o: SASH(2)},
          ]),
        ],
      },
      // #84-#86 (s 18.40..29.33)
      {
        s: [18.40, 29.33],
        bands: [[3.25, C.brick], [99, C.brick]],
        wins: bayRow(18.40, 29.33, 4, [RG, R1, R2, R3], {doorIdx: [1, 2], margin: 0.65, winW: 1.15}),
      },
      // #82 (s 29.33..32.68)
      {
        s: [29.33, 32.68],
        bands: [[3.15, C.stone], [99, C.brick]],
        wins: bayRow(29.33, 32.68, 2, [RG, R1, [7.20, 8.35]], {doorIdx: 0, margin: 0.35, winW: 0.90}),
      },
      // #80 (s 33.47..37.64)
      {
        s: [33.47, 37.64],
        bands: [[3.15, C.charcoal], [99, C.charcoal]],
        wins: bayRow(33.47, 37.64, 2, [RG, R1, R2], {doorIdx: 1, margin: 0.38, winW: 0.95}),
      },
      // #78 (s 37.64..43.87)
      {
        s: [37.64, 43.87],
        bands: [[3.45, C.stone], [99, C.stone]],
        wins: [
          {s: 38.75, w: 0.95, y: [0.35, 2.95], o: DOOR(C.dark)},
          {s: 41.35, w: 2.85, y: [0.45, 2.95], o: SHOP(3)},
          ...bayRow(37.64, 43.87, 3, [R1, R2, R3], {margin: 0.45, winW: 1.10}),
        ],
      },
      // #76 (s 43.87..47.14)
      {
        s: [43.87, 47.14],
        bands: [[3.15, C.stone], [99, C.brick]],
        wins: bayRow(43.87, 47.14, 2, [RG, R1, R2], {doorIdx: 0, margin: 0.35, winW: 0.88}),
      },
      // #74 (s 47.14..50.33)
      {
        s: [47.14, 50.33],
        bands: [[3.15, C.charcoal], [99, C.charcoal]],
        wins: bayRow(47.14, 50.33, 2, [RG, R1, R2], {doorIdx: 1, margin: 0.35, winW: 0.88}),
      },
    ],
    extra: (tools, F) => {
      const off = frontOutFn(src, fKerk);
      // #90-#94 stacked central balcony rails & concrete parapet
      for (const yB of [3.75, 6.85, 9.85]) drawBalconyAt(tools, F, 6.30, yB, 3.55, 0.55, C.stone, C.dark, off(6.3));
      drawCorniceAt(tools, F, 0.1, 12.5, 13.7, 14.3, C.stone, 0, undefined, off(6.3));
      // #88 portal + bell gable
      drawPortalAt(tools, F, 13.75, 0.15, 3.05, 1.45, C.stone, off(13.75));
      drawGableTrimAt(tools, F, 15.35, 12.8, 3.5, 16.3, C.stone, true, off(15.35));
      // #84-#86 cornice
      drawCorniceAt(tools, F, 18.5, 29.2, 12.4, 13.0, C.stone, 5, undefined, off(23.8));
      // #82 stoop + bell gable
      drawStoopAt(tools, F, 30.15, 1.45, 0.70, 0.90, true, off(30.15));
      drawGableTrimAt(tools, F, 31.0, 8.5, 2.8, 11.0, C.stone, true, off(31.0));
      // #80 cornice
      drawCorniceAt(tools, F, 33.55, 37.55, 9.6, 10.1, C.stone, 3, undefined, off(35.5));
      // #78 pillared ground cornice + grand upper cornice
      slab(tools, F.f, 40.75, 3.35, 6.0, 0.28, 0.32, C.stone, off(40.75) - 0.08);
      drawCorniceAt(tools, F, 37.75, 43.75, 13.5, 14.3, C.stone, 5, undefined, off(40.75));
      // #76 & #74 cornices
      drawCorniceAt(tools, F, 43.95, 47.05, 9.2, 9.7, C.stone, 2, undefined, off(45.5));
      drawCorniceAt(tools, F, 47.22, 50.25, 9.3, 9.8, C.stone, 2, undefined, off(48.7));
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.brick);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fKerk],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 15.0,
    setbackColour: C.stone,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
