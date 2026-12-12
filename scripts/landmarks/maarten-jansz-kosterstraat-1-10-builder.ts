import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './maarten-jansz-kosterstraat-1-10-footprints.json';
import {
  bayRow,
  C,
  defaultFrederikspleinZone,
  DOOR,
  drawBalconyAt,
  drawCorniceAt,
  drawJulietRailAt,
  drawStoopAt,
  frontOutFn,
  houseSeg,
  norm2,
  orientFronts,
  prepareFrederikspleinShell,
  R1,
  R2,
  RG_ST,
  SASH,
  SHOP,
  type MultiPandSrc,
} from './ah08-east-kit';

/**
 * Maarten Jansz. Kosterstraat 1-10 (8 BAG pands):
 * - West return (#1-#7): historic brown brick #2, contemporary dark-brick #3A-#4 with slate plinth & Juliet rails,
 *   and red-brick #5A corner with projecting glass balconies
 * - South street front (#7, #9, #10): low #7 and twin 1837-1842 charcoal-brick Rijksmonumenten #9-#10 (RM 3676-3677)
 *   with white plinths, raised stone stoops, white door surrounds & eaves cornices.
 */
export function buildMaartenJanszKosterstraat110(_w: number, _d: number, b: BuildingTools) {
  const src = prepareFrederikspleinShell(source as unknown as MultiPandSrc, true);

  const fWest: Front = {
    tag: 'w04-257',
    a: [-4.36, -0.01],
    b: [3.30, 31.60],
    n: norm2(-0.9719, 0.2355),
    ownEdge: true,
    segs: [
      {s: [0.00, 4.18], bands: [[99, C.brick]], wins: []},
      // #2 (p1, s 4.18..8.44, step=8.81)
      houseSeg(4.18, 8.44, [[2.95, C.stone], [99, C.brick]], [R1, [7.05, 8.45]], {
        nBays: 2, doorIdx: 0, groundY: RG_ST, doorY: [0.20, 2.75], winW: 1.15,
      }),
      // #3A (p2, s 8.44..12.77, yt=10.16): contemporary dark brick + slate base
      {
        s: [8.44, 12.77],
        bands: [[3.05, C.flatRoof], [99, C.brick]],
        wins: bayRow(8.55, 12.65, 2, [[0.35, 2.65], [3.75, 6.25], [7.05, 9.35]], {winW: 1.25, sashO: SASH(2)}),
      },
      // #4 (p3, s 12.77..21.01, yt=10.29): contemporary brick + slate base + Juliet rails
      {
        s: [12.77, 21.01],
        bands: [[3.05, C.flatRoof], [99, C.brick]],
        wins: [
          ...bayRow(12.90, 16.95, 2, [[0.35, 2.65], [3.75, 6.25], [7.05, 9.35]], {winW: 1.25, sashO: SASH(2)}),
          ...bayRow(17.10, 20.90, 2, [[0.35, 2.55], [4.25, 6.15], [7.55, 9.25]], {
            doorIdx: 1, yGroundDoor: [0.15, 2.65], winW: 1.15, sashO: SASH(2),
          }),
        ],
      },
      // #5A (p4, s 21.34..25.54, yt=11.51): red brick + stone ground + projecting balconies
      {
        s: [21.34, 25.54],
        bands: [[3.35, C.stone], [99, C.red]],
        wins: [
          {s: 22.45, w: 1.15, y: [0.20, 2.85], o: DOOR(C.dark)},
          {s: 24.30, w: 1.65, y: [0.30, 2.85], o: SHOP(2, C.dark)},
          {s: 23.44, w: 2.35, y: [4.15, 6.65], o: SHOP(2, C.dark)},
          {s: 23.44, w: 2.35, y: [7.65, 10.15], o: SHOP(2, C.dark)},
        ],
      },
      // #7 west return (p5, s 25.66..32.52, step=6.37)
      houseSeg(25.66, 32.52, [[1.05, C.stone], [99, C.brick]], [[3.95, 5.85]], {
        nBays: 3, doorIdx: 1, groundY: [1.10, 2.95], doorY: [0.25, 2.95], winW: 1.05,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fWest);
      drawCorniceAt(tools, F, 4.25, 8.35, 8.25, 8.70, C.stone, 0, undefined, fl(6.3));
      for (const sx of [13.90, 15.90]) {
        drawJulietRailAt(tools, F, sx, 3.75, 1.30, C.charcoal, fl(sx));
        drawJulietRailAt(tools, F, sx, 7.05, 1.30, C.charcoal, fl(sx));
      }
      drawBalconyAt(tools, F, 23.44, 4.05, 2.55, 0.90, C.stone, C.charcoal, fl(23.44));
      drawBalconyAt(tools, F, 23.44, 7.55, 2.55, 0.90, C.stone, C.charcoal, fl(23.44));
      drawCorniceAt(tools, F, 25.75, 32.40, 5.95, 6.32, C.stone, 0, undefined, fl(29.0));
    },
  };

  const fSouth: Front = {
    tag: 'w09-165',
    a: [3.05, 31.62],
    b: [21.67, 25.96],
    n: norm2(0.2910, 0.9567),
    ownEdge: true,
    segs: [
      // #7 south (p5, s 0..9.97, step=6.37 / yt=9.03)
      houseSeg(0.00, 9.97, [[1.05, C.stone], [99, C.brick]], [[3.85, 5.85]], {
        nBays: 4, doorIdx: 2, groundY: [1.10, 2.95], doorY: [0.25, 2.95], winW: 1.05,
      }),
      // #9 (p6, s 9.97..14.99, yt=7.07): RM 3676 charcoal 3-bay
      houseSeg(9.97, 14.99, [[0.95, C.stone], [99, C.charcoal]], [[3.85, 6.05]], {
        nBays: 3, doorIdx: 2, groundY: [0.95, 3.15], doorY: [0.75, 3.15], winW: 1.00,
      }),
      // #10 (p7, s 14.99..19.46, yt=7.07): RM 3677 charcoal 3-bay
      houseSeg(14.99, 19.46, [[0.95, C.stone], [99, C.charcoal]], [[3.85, 6.05]], {
        nBays: 3, doorIdx: 0, groundY: [0.95, 3.15], doorY: [0.75, 3.15], winW: 1.00,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fSouth);
      drawStoopAt(tools, F, 14.99, 2.85, 0.72, 0.95, true, fl(14.99));
      drawCorniceAt(tools, F, 10.05, 19.38, 6.55, 7.00, C.stone, 0, undefined, fl(14.7));
    },
  };

  const {isPlain, zoneForWall} = defaultFrederikspleinZone(src, {
    extraPlain: w =>
      (w.n[1] < -0.85 && w.cz < 0 && w.cx < 5) || // north seam with achtergracht-2-38-amstel-316
      (w.n[0] > 0.85 && w.cx > 19 && w.cz > 21), // east seam with M.J. Kosterstraat 11
  });

  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fWest, fSouth]),
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 11.6,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
