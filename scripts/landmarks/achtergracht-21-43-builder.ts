import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './achtergracht-21-43-footprints.json';
import {
  bayRow,
  C,
  defaultCanalZone,
  DOOR,
  drawAwningAt,
  drawCorniceAt,
  drawGableTrimAt,
  drawOrielAt,
  drawPortalAt,
  drawStoopAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  SASH,
  SHOP,
  shopBay,
  type MultiPandSrc,
} from './ag01-east-kit';

/**
 * Achtergracht 21-43 + Utrechtsedwarsstraat 142-146 (11 pands):
 * - #21-#25 (p0-p2, RM 137-139, 1730): trio of matching 18th-c. brown-brick houses with raised stoops, portals & sandstone neck gables
 * - #27-#29 (p3-p4, RM 141): brown brick with white cornices, stoop & hoist (plus #27 Utrechtsedwarsstraat 142-146 double-garage wrap)
 * - #31 (p5, RM 142): dark charcoal narrow 3-bay house with sandstone neck gable & stoop
 * - #33 (p6, G201002): brown brick with 1st-floor projecting box oriel & pointed gable
 * - #35 (p7): brown brick over cream shop/garage with white cornice
 * - #39-#41 (p8-p9): twin cream-white plastered triangular gables with ochre sun awnings on #41
 * - #43 (p10): low 1831 brown-brick 3-bay house.
 */
export function buildAchtergracht2143(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);
  const RG_ST: [number, number] = [0.40, 2.85];
  const RG_STOOP: [number, number] = [1.25, 3.65];

  const fAchter: Front = {
    tag: 'w03-163',
    a: [2.06, 12.27],
    b: [50.66, -2.97],
    n: norm2(0.2993, 0.9542),
    ownEdge: true,
    segs: [
      // #21 (p0, s 0..4.54, step=10.13, yt=13.82)
      {
        s: [0, 4.54],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: bayRow(0, 4.54, 3, [RG_STOOP, R1, R2], {doorIdx: 2, yGroundDoor: [1.20, 3.65], winW: 0.85}),
      },
      // #23 (p1, s 4.54..9.10, step=10.12, yt=13.89)
      {
        s: [4.54, 9.10],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: bayRow(4.54, 9.10, 3, [RG_STOOP, R1, R2], {doorIdx: 0, yGroundDoor: [1.20, 3.65], winW: 0.85}),
      },
      // #25 (p2, s 9.10..13.67, step=10.12, yt=13.86)
      {
        s: [9.10, 13.67],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: bayRow(9.10, 13.67, 3, [RG_STOOP, R1, R2], {doorIdx: 2, yGroundDoor: [1.20, 3.65], winW: 0.85}),
      },
      // #27 (p3, s 13.67..18.39, yt=10.46/12.96)
      {
        s: [13.67, 18.39],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: bayRow(13.67, 18.39, 3, [RG_STOOP, R1, R2], {doorIdx: 0, yGroundDoor: [1.20, 3.65], winW: 0.85}),
      },
      // #29 (p4, s 18.39..22.52, step=12.04, yt=13.72)
      {
        s: [18.39, 22.52],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: bayRow(18.39, 22.52, 3, [RG_STOOP, R1, R2, [9.95, 11.45]], {doorIdx: 2, yGroundDoor: [1.20, 3.65], winW: 0.80}),
      },
      // #31 (p5, s 22.52..27.80, step=9.50, yt=12.79): RM 142 charcoal
      {
        s: [22.52, 27.80],
        bands: [[1.20, C.plinth], [99, C.charcoal]],
        wins: bayRow(23.60, 27.80, 3, [RG_STOOP, R1, [7.25, 9.05]], {doorIdx: 0, yGroundDoor: [1.20, 3.65], winW: 0.82}),
      },
      // #33 (p6, s 27.80..32.48, step=11.32, yt=15.52): G201002 1st-fl box oriel & pointed gable
      {
        s: [27.80, 32.48],
        bands: [[1.10, C.plinth], [99, C.brick]],
        wins: [
          ...bayRow(27.80, 32.48, 2, [RG_ST, R2, [9.65, 11.05]], {doorIdx: 1, yGroundDoor: [0.20, 2.75], winW: 1.15}),
          {s: 31.30, w: 1.05, y: R1, o: SASH(2)},
          {s: 30.14, w: 0.85, y: [11.95, 13.45], o: SASH(2)},
        ],
      },
      // #35 (p7, s 32.48..38.97, yt=10.61/12.29)
      {
        s: [32.48, 38.97],
        bands: [[3.05, C.stone], [99, C.brick]],
        wins: [
          {s: 34.10, w: 2.35, y: [0.20, 2.75], o: SHOP(2)},
          {s: 37.85, w: 1.10, y: [0.20, 2.75], o: DOOR(C.walnut)},
          ...bayRow(32.48, 35.60, 2, [R1, R2], {winW: 0.90}),
          ...bayRow(36.80, 38.97, 1, [R1, R2], {winW: 1.05}),
        ],
      },
      // #39 (p8, s 38.97..42.76, step=8.06, yt=11.84): white plastered gable
      {
        s: [38.97, 42.76],
        bands: [[99, C.stone]],
        wins: bayRow(38.97, 42.76, 2, [RG_ST, R1, [6.45, 7.85]], {doorIdx: 1, yGroundDoor: [0.15, 2.65], winW: 1.05}),
      },
      // #41 (p9, s 42.76..46.54, step=8.11, yt=11.76): white plastered gable + ochre awnings
      {
        s: [42.76, 46.54],
        bands: [[99, C.stone]],
        wins: bayRow(42.76, 46.54, 2, [RG_ST, R1, [6.45, 7.85]], {doorIdx: 0, yGroundDoor: [0.15, 2.65], winW: 1.05}),
      },
      // #43 (p10, s 46.54..50.94, yt=9.01)
      {
        s: [46.54, 50.94],
        bands: [[99, C.brick]],
        wins: bayRow(46.85, 50.94, 3, [RG_ST, R1], {doorIdx: 2, yGroundDoor: [0.15, 2.65], winW: 0.85}),
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fAchter);
      drawStoopAt(tools, F, 3.60, 1.75, 1.15, 1.25, true, fl(3.60));
      drawPortalAt(tools, F, 3.60, 1.20, 3.85, 1.25, C.stone, fl(3.60));
      drawGableTrimAt(tools, F, 2.27, 10.20, 3.40, 13.70, C.stone, true, fl(2.27));
      drawStoopAt(tools, F, 5.50, 1.75, 1.15, 1.25, true, fl(5.50));
      drawPortalAt(tools, F, 5.50, 1.20, 3.85, 1.25, C.stone, fl(5.50));
      drawGableTrimAt(tools, F, 6.82, 10.20, 3.40, 13.75, C.stone, true, fl(6.82));
      drawStoopAt(tools, F, 12.60, 1.75, 1.15, 1.25, true, fl(12.60));
      drawPortalAt(tools, F, 12.60, 1.20, 3.85, 1.25, C.stone, fl(12.60));
      drawGableTrimAt(tools, F, 11.38, 10.20, 3.40, 13.75, C.stone, true, fl(11.38));
      drawCorniceAt(tools, F, 14.65, 18.30, 12.15, 12.85, C.stone, 4, 16.48, fl(16.48));
      drawStoopAt(tools, F, 21.50, 1.75, 1.15, 1.25, true, fl(21.50));
      drawCorniceAt(tools, F, 18.45, 22.45, 12.00, 12.70, C.stone, 3, 20.45, fl(20.45));
      drawStoopAt(tools, F, 24.45, 1.75, 1.15, 1.25, true, fl(24.45));
      drawPortalAt(tools, F, 24.45, 1.20, 3.85, 1.25, C.stone, fl(24.45));
      drawGableTrimAt(tools, F, 25.60, 9.55, 3.40, 12.65, C.stone, true, fl(25.60));
      drawOrielAt(tools, F, 29.40, 3.55, 6.20, 2.05, 0.72, C.stone, C.frame, fl(29.40));
      drawGableTrimAt(tools, F, 30.14, 11.35, 4.10, 15.25, C.stone, false, fl(30.14));
      drawCorniceAt(tools, F, 35.75, 38.90, 11.45, 12.15, C.stone, 3, 37.35, fl(37.35));
      drawGableTrimAt(tools, F, 40.86, 8.10, 3.20, 11.65, C.stone, true, fl(40.86));
      drawAwningAt(tools, F, 44.65, 3.35, 3.10, 0.72, C.walnut, fl(44.65));
      drawAwningAt(tools, F, 44.65, 6.82, 3.10, 0.72, C.walnut, fl(44.65));
      drawGableTrimAt(tools, F, 44.65, 8.15, 3.20, 11.60, C.stone, true, fl(44.65));
      drawCorniceAt(tools, F, 46.90, 50.85, 8.35, 8.95, C.stone, 0, undefined, fl(48.90));
    },
  };

  // Utrechtsedwarsstraat 142-146 north front of Achtergracht 27 (Cluster 14)
  const fDwarsGap: Front = {
    tag: 'w05-343',
    a: [6.78, -33.88],
    b: [-3.38, -30.77],
    n: norm2(-0.2930, -0.9561),
    ownEdge: true,
    segs: [
      {
        s: [0, 4.21],
        bands: [[3.15, C.stone], [99, C.brick]],
        wins: shopBay(0, 4.21, [R1, [7.15, 9.15]], {nUpper: 2, shopY: [0.20, 2.75], shopCols: 2, winW: 1.05}),
      },
      {
        s: [4.21, 10.63],
        bands: [[99, C.brick]],
        wins: [
          {s: 6.45, w: 3.10, y: [0.15, 2.75], o: DOOR(C.charcoal)},
          {s: 9.25, w: 0.90, y: [0.15, 2.75], o: DOOR(C.charcoal)},
          ...bayRow(4.21, 10.63, 3, [R1, [7.15, 9.15]], {winW: 1.05}),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCorniceAt(tools, F, 0.15, 4.15, 10.10, 10.85, C.stone, 0);
      drawCorniceAt(tools, F, 4.30, 10.55, 10.15, 10.90, C.stone, 5, 7.42);
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fAchter, fDwarsGap],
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
