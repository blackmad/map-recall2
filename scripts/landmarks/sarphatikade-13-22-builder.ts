import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './sarphatikade-13-22-footprints.json';
import {
  bayRow,
  C,
  defaultFrederikspleinZone,
  DOOR,
  drawAwningAt,
  drawBalconyAt,
  drawCorniceAt,
  drawDormerRowAt,
  drawOrielAt,
  drawPilastersAt,
  drawPortalAt,
  drawWindowHoodsAt,
  frontOutFn,
  houseSeg,
  norm2,
  orientFronts,
  prepareFrederikspleinShell,
  R1,
  R2,
  SASH,
  SHOP,
  type MultiPandSrc,
} from './ah08-east-kit';

/**
 * Sarphatikade 13-22 (10 BAG pands, 1837-1880):
 * - #22 (p9): 2-storey brick carriage house & annex with dark panelled coach doors
 * - #13-#21 (p0-p8): stately Singelgracht row of brown-brick mansions on rusticated bluestone souterrains,
 *   featuring projecting white timber 1st-floor box oriels (#19, #21), striped awning (#19), wrought-iron
 *   balconies, sandstone entrance portals, window hoods, deep bracketed cornices & mansard hoist dormers.
 */
export function buildSarphatikade1322(_w: number, _d: number, b: BuildingTools) {
  const src = prepareFrederikspleinShell(source as unknown as MultiPandSrc, true);

  const fSarphati: Front = {
    tag: 'w01-163',
    a: [-69.84, 28.44],
    b: [4.16, 5.58],
    n: norm2(0.2952, 0.9554),
    ownEdge: true,
    segs: [
      // #22 (p9, s 0..16.69, yt=6.95)
      {
        s: [0.00, 16.69],
        bands: [[0.95, C.plinth], [99, C.brick]],
        wins: [
          {s: 3.1, w: 2.35, y: [0.15, 2.95], o: DOOR(C.dark)},
          {s: 7.4, w: 2.35, y: [0.15, 2.95], o: DOOR(C.dark)},
          ...bayRow(1.2, 15.8, 5, [[3.85, 5.85]], {winW: 1.15, sashO: SASH(2, C.dark)}),
        ],
      },
      // #21-#18 (s 18.93..43.50)
      houseSeg(18.93, 24.87, [[1.35, C.plinth], [99, C.brick]], [[4.55, 6.95], [7.85, 9.95], [11.25, 13.05]], {
        nBays: 3, doorIdx: 0, groundY: [1.55, 3.85], doorY: [0.35, 3.65], winW: 1.05,
        extraWins: [{s: 23.6, w: 1.15, y: [0.25, 1.10], o: SASH(2, C.dark)}],
      }),
      houseSeg(25.34, 31.47, [[1.35, C.plinth], [99, C.brick]], [[4.55, 6.95], [7.85, 9.95], [11.25, 13.05]], {
        nBays: 3, doorIdx: 2, groundY: [1.55, 3.85], doorY: [0.35, 3.65], winW: 1.05,
      }),
      houseSeg(31.84, 37.47, [[1.35, C.plinth], [99, C.brick]], [[4.55, 6.95], [7.85, 9.95], [11.25, 13.05]], {
        nBays: 3, doorIdx: 2, groundY: [1.55, 3.85], doorY: [0.35, 3.65], winW: 1.05,
      }),
      houseSeg(37.47, 43.50, [[1.35, C.plinth], [99, C.brick]], [[4.55, 6.95], [7.85, 9.95], [11.25, 13.05]], {
        nBays: 3, doorIdx: 0, groundY: [1.55, 3.85], doorY: [0.35, 3.65], winW: 1.05,
      }),
      // #17-#13 (s 43.50..77.45)
      houseSeg(43.50, 49.51, [[1.35, C.plinth], [99, C.brick]], [[4.55, 6.95], [7.85, 9.95], [11.25, 13.05]], {
        nBays: 3, doorIdx: 0, groundY: [1.55, 3.85], doorY: [0.35, 3.65], winW: 1.05,
      }),
      houseSeg(49.73, 55.27, [[1.35, C.plinth], [99, C.brick]], [[4.55, 6.95], [7.85, 9.95], [11.25, 13.05]], {
        nBays: 3, doorIdx: 2, groundY: [1.55, 3.85], doorY: [0.35, 3.65], winW: 1.05,
      }),
      houseSeg(55.27, 61.03, [[1.35, C.plinth], [99, C.brick]], [[4.55, 6.95], [7.85, 9.95], [11.25, 13.05]], {
        nBays: 3, doorIdx: 0, groundY: [1.55, 3.85], doorY: [0.35, 3.65], winW: 1.05,
      }),
      houseSeg(61.21, 68.88, [[1.35, C.plinth], [99, C.brick]], [[4.55, 6.95], [7.85, 9.95], [11.25, 13.05]], {
        nBays: 3, doorIdx: 0, groundY: [1.55, 3.85], doorY: [0.35, 3.65], winW: 1.15,
      }),
      houseSeg(69.48, 77.45, [[1.35, C.plinth], [99, C.brick]], [[4.55, 6.95], [7.85, 9.95], [11.25, 13.05]], {
        nBays: 3, doorIdx: 2, groundY: [1.55, 3.85], doorY: [0.35, 3.65], winW: 1.15,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fSarphati);
      drawCorniceAt(tools, F, 0.15, 16.55, 6.45, 6.90, C.stone, 0, undefined, fl(8.3));
      // Projecting box oriels (#21 and #19) + awning (#19)
      drawOrielAt(tools, F, 23.40, 4.25, 7.25, 2.25, 0.85, C.stone, C.flatRoof, fl(23.40));
      drawOrielAt(tools, F, 34.65, 4.25, 7.25, 2.25, 0.85, C.stone, C.flatRoof, fl(34.65));
      drawAwningAt(tools, F, 34.65, 9.75, 2.35, 0.90, C.charcoal, fl(34.65));
      // Projecting 1st-floor iron balconies & sandstone portals along #21..#13
      for (const sx of [20.4, 29.5, 40.5, 46.5, 52.5, 58.1, 65.0, 73.5]) {
        drawBalconyAt(tools, F, sx, 4.25, 2.35, 0.80, C.stone, C.dark, fl(sx));
      }
      for (const sx of [19.9, 30.4, 36.23, 38.5, 44.5, 54.2, 56.3, 62.5, 76.1]) {
        drawPortalAt(tools, F, sx, 1.35, 3.85, 1.45, C.stone, fl(sx));
      }
      drawPilastersAt(tools, F, [39.3, 41.7, 45.3, 47.7], 4.0, 13.6, 0.34, C.stone, fl(43.5), 0.14);
      drawWindowHoodsAt(tools, F, 19.5, 77.0, 18, 7.05, 1.15, C.stone, fl);
      drawCorniceAt(tools, F, 19.0, 77.3, 13.55, 14.35, C.stone, 24, undefined, fl(48.0));
      drawDormerRowAt(tools, F, 21.0, 75.0, 9, 14.45, fl, 1.45, 1.30);
    },
  };

  const fEast: Front = {
    tag: 'w03-73',
    a: [4.56, 4.93],
    b: [-0.38, -11.52],
    n: norm2(0.9579, -0.2872),
    ownEdge: true,
    segs: [
      {
        s: [2.57, 17.18],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: bayRow(3.0, 16.8, 4, [[1.55, 3.75], [4.55, 6.95], [7.85, 9.95], [11.25, 13.05]], {winW: 1.15}),
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fEast);
      drawPilastersAt(tools, F, [2.8, 16.8], 1.35, 13.6, 0.38, C.stone, fl(9.8), 0.14);
      drawCorniceAt(tools, F, 2.6, 17.1, 13.55, 14.35, C.stone, 6, undefined, fl(9.8));
    },
  };

  const {isPlain, zoneForWall} = defaultFrederikspleinZone(src, {
    extraPlain: w => w.n[0] < -0.85 && w.cx < -68 && w.cz > 18 && w.cz < 27, // west seam with Oosteinde 27
  });

  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fSarphati, fEast]),
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 14.4,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
