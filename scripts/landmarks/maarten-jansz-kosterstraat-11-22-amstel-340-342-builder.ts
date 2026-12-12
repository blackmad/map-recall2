import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import {slab} from './nearbar-kit';
import source from './maarten-jansz-kosterstraat-11-22-amstel-340-342-footprints.json';
import {
  bayRow,
  C,
  defaultFrederikspleinZone,
  DOOR,
  drawBalconyAt,
  drawCorniceAt,
  drawDormerAt,
  drawGableTrimAt,
  drawOrielAt,
  drawPilastersAt,
  drawPortalAt,
  drawStoopAt,
  frontOutFn,
  houseSeg,
  norm2,
  orientFronts,
  prepareFrederikspleinShell,
  R1,
  R2,
  R3,
  RG_STOOP,
  SASH,
  SHOP,
  type MultiPandSrc,
} from './ah08-east-kit';

/**
 * Maarten Jansz. Kosterstraat 11-22 & Amstel 340-342 (9 BAG pands):
 * - #11-#17 (1725-1827, RM 3678-3683): cream-plastered #11, brown-brick #12-#16 with raised stoops & sandstone gable trims,
 *   and charcoal #17 with white cornice
 * - #18 (1905, Turngebouw "De Hoop"): red-brick gymnasium with sandstone quoined central pavilion, bowed 1st-floor oriel,
 *   2nd-floor balcony, scroll gable & left fascia sign
 * - #21-#22 & Amstel 340-342 (1935): brown-brick interwar garage & apartment complex with twin pointed Amstel gables.
 */
export function buildMaartenJanszKosterstraat1122Amstel340342(_w: number, _d: number, b: BuildingTools) {
  const src = prepareFrederikspleinShell(source as unknown as MultiPandSrc, true);

  const fKoster: Front = {
    tag: 'w05-163',
    a: [0.14, 8.00],
    b: [79.90, -17.46],
    n: norm2(0.3041, 0.9526),
    ownEdge: true,
    segs: [
      // #11 (p0, s 0..5.09, step=12.15): cream plastered
      houseSeg(0.00, 5.09, [[1.15, C.plinth], [99, C.stone]], [R1, R2, [9.85, 11.25]], {
        nBays: 3, doorIdx: 0, groundY: RG_STOOP, doorY: [1.15, 3.65], winW: 0.92,
      }),
      // #12 (p1, s 5.09..10.15, step=9.20): brown brick
      houseSeg(5.09, 10.15, [[1.15, C.plinth], [99, C.brick]], [R1, [7.25, 8.85]], {
        nBays: 3, doorIdx: 2, groundY: RG_STOOP, doorY: [1.15, 3.65], winW: 0.92,
      }),
      // #13 (p2, s 10.15..15.32, step=8.97): brown brick
      houseSeg(10.15, 15.32, [[1.15, C.plinth], [99, C.brick]], [R1, [7.25, 8.75]], {
        nBays: 3, doorIdx: 0, groundY: RG_STOOP, doorY: [1.15, 3.65], winW: 0.92,
      }),
      // #14-#15 (p3, s 15.32..25.50, step=9.35): twin brown brick
      houseSeg(15.32, 20.58, [[1.15, C.plinth], [99, C.brick]], [R1, [7.25, 8.95]], {
        nBays: 3, doorIdx: 2, groundY: RG_STOOP, doorY: [1.15, 3.65], winW: 0.92,
      }),
      {s: [20.58, 21.53], bands: [[99, C.brick]], wins: []},
      houseSeg(21.53, 25.50, [[1.15, C.plinth], [99, C.brick]], [R1, [7.25, 8.95]], {
        nBays: 2, doorIdx: 0, groundY: RG_STOOP, doorY: [1.15, 3.65], winW: 0.95,
      }),
      // #16 (p4, s 25.50..30.63, yt=12.00)
      houseSeg(25.50, 30.63, [[1.15, C.plinth], [99, C.brick]], [R1, R2, [9.85, 11.25]], {
        nBays: 3, doorIdx: 2, groundY: RG_STOOP, doorY: [1.15, 3.65], winW: 0.92,
      }),
      // #17 (p5, s 30.63..35.75, yt=13.52): charcoal
      houseSeg(30.63, 35.75, [[1.15, C.plinth], [99, C.charcoal]], [R1, R2, [10.05, 11.85]], {
        nBays: 3, doorIdx: 0, groundY: RG_STOOP, doorY: [1.15, 3.65], winW: 0.92,
      }),
      // #18 Turngebouw "De Hoop" (p6, s 35.75..48.03)
      {
        s: [35.75, 39.77],
        bands: [[0.85, C.plinth], [99, C.red]],
        wins: [
          {s: 37.35, w: 2.05, y: [0.20, 2.85], o: DOOR(C.walnut)},
          {s: 37.75, w: 1.35, y: [4.15, 6.75], o: SASH(2, C.dark)},
          {s: 37.75, w: 1.35, y: [7.45, 9.65], o: SASH(2, C.dark)},
        ],
      },
      {
        s: [39.77, 43.92],
        bands: [[3.35, C.stone], [99, C.red]],
        wins: [
          {s: 41.20, w: 1.05, y: [0.75, 2.75], o: SASH(2, C.frame)},
          {s: 42.85, w: 1.05, y: [0.75, 2.75], o: SASH(2, C.frame)},
          {s: 42.02, w: 2.05, y: [7.45, 9.55], o: DOOR(C.dark)},
          {s: 42.02, w: 1.25, y: [10.85, 12.25], o: SASH(2, C.dark)},
        ],
      },
      {
        s: [43.92, 48.03],
        bands: [[0.85, C.plinth], [99, C.red]],
        wins: [
          {s: 45.95, w: 2.35, y: [0.20, 2.85], o: DOOR(C.dark)},
          {s: 45.95, w: 1.45, y: [4.15, 6.75], o: SASH(2, C.dark)},
          {s: 45.95, w: 1.45, y: [7.45, 9.65], o: SASH(2, C.dark)},
        ],
      },
      // #21-#22 & Amstel 340 south flank (p7-p8, s 48.03..83.73, yt=12.25..13.79)
      {
        s: [48.03, 83.73],
        bands: [[3.65, C.plinth], [99, C.brick]],
        wins: [
          {s: 55.5, w: 3.10, y: [0.20, 3.15], o: SHOP(3, C.dark)},
          {s: 63.5, w: 3.10, y: [0.20, 3.15], o: SHOP(3, C.dark)},
          {s: 71.5, w: 3.10, y: [0.20, 3.15], o: SHOP(3, C.dark)},
          {s: 78.8, w: 2.85, y: [0.20, 3.15], o: SHOP(3, C.dark)},
          ...bayRow(48.8, 82.8, 12, [R1, R2, [10.05, 11.65]], {winW: 1.45, sashO: SASH(2, C.dark)}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fKoster);
      drawStoopAt(tools, F, 1.05, 1.65, 1.10, 1.05, true, fl(1.05));
      drawCorniceAt(tools, F, 0.15, 5.00, 11.45, 12.05, C.stone, 4, undefined, fl(2.55));
      drawStoopAt(tools, F, 10.15, 2.85, 1.10, 1.05, true, fl(10.15));
      drawGableTrimAt(tools, F, 7.62, 9.25, 3.30, 13.15, C.stone, true, fl(7.62));
      drawGableTrimAt(tools, F, 12.73, 9.05, 3.30, 13.05, C.stone, true, fl(12.73));
      drawStoopAt(tools, F, 20.40, 2.45, 1.10, 1.05, true, fl(20.40));
      drawGableTrimAt(tools, F, 17.95, 9.35, 3.30, 13.35, C.stone, true, fl(17.95));
      drawGableTrimAt(tools, F, 23.50, 9.45, 3.00, 13.05, C.stone, true, fl(23.50));
      drawStoopAt(tools, F, 30.63, 2.85, 1.10, 1.05, true, fl(30.63));
      drawPortalAt(tools, F, 29.75, 1.15, 3.75, 1.15, C.stone, fl(29.75));
      drawPortalAt(tools, F, 31.50, 1.15, 3.75, 1.15, C.stone, fl(31.50));
      drawCorniceAt(tools, F, 25.60, 30.55, 11.40, 11.95, C.stone, 3, undefined, fl(28.05));
      drawCorniceAt(tools, F, 30.75, 35.65, 12.85, 13.45, C.stone, 4, undefined, fl(33.20));
      // Turngebouw "De Hoop" (#18): sign, pilasters, bowed oriel, balcony, scroll gable & dormers
      const off18 = fl(42.02);
      slab(tools, F.f, 37.35, 2.95, 2.35, 0.45, 0.24, C.walnut, fl(37.35) - 0.04);
      slab(tools, F.f, 37.35, 3.05, 2.15, 0.25, 0.26, 'gold', fl(37.35) - 0.04);
      drawPilastersAt(tools, F, [40.15, 43.88], 3.35, 10.65, 0.48, C.stone, off18, 0.20);
      drawOrielAt(tools, F, 42.02, 3.65, 7.25, 2.65, 0.92, C.stone, C.dark, off18);
      drawBalconyAt(tools, F, 42.02, 7.30, 2.65, 0.95, C.stone, C.dark, off18);
      drawGableTrimAt(tools, F, 42.02, 10.65, 3.65, 13.15, C.stone, false, off18);
      drawDormerAt(tools, F, 37.75, 10.75, 1.35, 1.25, 0.85, C.stone, C.flatRoof, fl(37.75) - 0.35);
      drawDormerAt(tools, F, 45.95, 10.75, 1.35, 1.25, 0.85, C.stone, C.flatRoof, fl(45.95) - 0.35);
      drawCorniceAt(tools, F, 48.20, 83.55, 11.75, 12.22, C.plinth, 0, undefined, fl(65.0));
    },
  };

  const fAmstel: Front = {
    tag: 'w04-74',
    a: [80.03, -17.06],
    b: [76.44, -29.33],
    n: norm2(0.9599, -0.2805),
    ownEdge: true,
    segs: [
      // #342 (south half, s 0..6.42) & #340 (north half, s 6.42..12.79)
      {
        s: [0.00, 6.42],
        bands: [[3.15, C.plinth], [3.95, C.charcoal], [99, C.brick]],
        wins: [
          {s: 2.35, w: 3.65, y: [0.18, 3.05], o: SHOP(3, C.dark)},
          {s: 5.25, w: 0.95, y: [0.18, 2.95], o: DOOR(C.dark)},
          ...bayRow(0.30, 6.15, 3, [R1, R2, R3], {winW: 1.15, sashO: SASH(2, C.dark)}),
          {s: 3.20, w: 2.10, y: [12.95, 14.45], o: SASH(2, C.dark)},
          {s: 3.20, w: 0.85, y: [15.45, 16.55], o: SASH(1, C.dark)},
        ],
      },
      {
        s: [6.42, 12.79],
        bands: [[3.15, C.plinth], [3.95, C.charcoal], [99, C.brick]],
        wins: [
          {s: 7.35, w: 0.95, y: [0.18, 2.95], o: DOOR(C.dark)},
          {s: 10.35, w: 3.65, y: [0.18, 3.05], o: SHOP(3, C.dark)},
          ...bayRow(6.65, 12.50, 3, [R1, R2, R3], {winW: 1.15, sashO: SASH(2, C.dark)}),
          {s: 9.60, w: 2.10, y: [12.95, 14.45], o: SASH(2, C.dark)},
          {s: 9.60, w: 0.85, y: [15.45, 16.55], o: SASH(1, C.dark)},
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fAmstel);
      slab(tools, F.f, 3.20, 18.25, 0.16, 0.16, 0.95, C.walnut, fl(3.20) - 0.04);
      slab(tools, F.f, 9.60, 18.25, 0.16, 0.16, 0.95, C.walnut, fl(9.60) - 0.04);
    },
  };

  const {isPlain, zoneForWall} = defaultFrederikspleinZone(src, {
    extraPlain: w =>
      (w.n[0] < -0.85 && w.cx < 1 && w.cz > 3 && w.cz < 8) || // west seam with M.J. Kosterstraat 10
      (w.n[1] < -0.85 && w.cz < -24 && w.cx > 38), // north seam with achtergracht & amstel-320-338
  });

  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fKoster, fAmstel]),
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 13.9,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
