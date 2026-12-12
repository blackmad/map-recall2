import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './frederiksplein-39-51-footprints.json';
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
  drawStoopAt,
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
 * Frederiksplein 39-51 & Maarten Jansz. Kosterstraat 7C (8 BAG pands):
 * - #39-#45 (1787-1794): brown-brick 4-house terrace on grey bluestone souterrains with paired sandstone portals,
 *   white timber 1st-floor box oriel on #45, bracketed eaves cornice & mansard dormers
 * - #47-#51 (1808-1861, H.G. Scheltema, GM 205012 & 205058): trio of cream-white neoclassical stuccoed mansions
 *   with rusticated bases, projecting 1st-floor iron balconies, pedimented window hoods & striped awnings (#51)
 * - Maarten Jansz. Kosterstraat 7C: dark charcoal 3-storey alley garage & apartment wing.
 */
export function buildFrederiksplein3951(_w: number, _d: number, b: BuildingTools) {
  const src = prepareFrederikspleinShell(source as unknown as MultiPandSrc, true);

  const fFrederiks: Front = {
    tag: 'w02-256',
    a: [-8.05, 0.62],
    b: [3.88, 48.50],
    n: norm2(-0.9703, 0.2418),
    ownEdge: true,
    segs: [
      // #39-#45 (p0-p3, s 0..23.12, step=13.4..13.6)
      houseSeg(0.00, 5.59, [[1.15, C.plinth], [99, C.brick]], [[4.35, 6.75], [7.55, 9.55]], {
        nBays: 3, doorIdx: 2, groundY: [1.15, 3.45], doorY: [0.35, 3.45], winW: 0.95,
      }),
      houseSeg(5.59, 11.77, [[1.15, C.plinth], [99, C.brick]], [[4.35, 6.75], [7.55, 9.55]], {
        nBays: 3, doorIdx: 0, groundY: [1.15, 3.45], doorY: [0.35, 3.45], winW: 0.95,
      }),
      houseSeg(11.77, 17.21, [[1.15, C.plinth], [99, C.brick]], [[4.35, 6.75], [7.55, 9.55]], {
        nBays: 3, doorIdx: 2, groundY: [1.15, 3.45], doorY: [0.35, 3.45], winW: 0.95,
      }),
      houseSeg(17.21, 23.12, [[1.15, C.plinth], [99, C.brick]], [[4.35, 6.75], [7.55, 9.55]], {
        nBays: 3, doorIdx: 0, groundY: [1.15, 3.45], doorY: [0.35, 3.45], winW: 0.95,
      }),
      // #47-#51 (p4-p6, s 23.61..49.34, yt=16.6..19.0): cream stucco mansions
      houseSeg(23.61, 31.62, [[1.05, C.plinth], [99, C.stone]], [[4.55, 7.15], [8.15, 10.35], [11.65, 13.45]], {
        nBays: 3, doorIdx: 2, groundY: [1.15, 3.65], doorY: [0.30, 3.65], winW: 1.15, sashO: SASH(2, C.dark),
      }),
      houseSeg(31.62, 38.66, [[1.05, C.plinth], [99, C.stone]], [[4.55, 7.15], [8.15, 10.35], [11.65, 13.45]], {
        nBays: 3, doorIdx: 0, groundY: [1.15, 3.65], doorY: [0.30, 3.65], winW: 1.15, sashO: SASH(2, C.dark),
      }),
      houseSeg(38.66, 49.34, [[1.05, C.plinth], [99, C.stone]], [[4.55, 7.15], [8.15, 10.35], [11.65, 13.45]], {
        nBays: 4, doorIdx: 1, groundY: [1.15, 3.65], doorY: [0.30, 3.65], winW: 1.15, sashO: SASH(2, C.dark),
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fFrederiks);
      drawStoopAt(tools, F, 5.59, 2.55, 0.55, 0.85, false, fl(5.59));
      drawPortalAt(tools, F, 4.70, 0.35, 3.55, 1.10, C.stone, fl(4.70));
      drawPortalAt(tools, F, 6.45, 0.35, 3.55, 1.10, C.stone, fl(6.45));
      drawStoopAt(tools, F, 17.21, 2.55, 0.55, 0.85, false, fl(17.21));
      drawPortalAt(tools, F, 16.30, 0.35, 3.55, 1.10, C.stone, fl(16.30));
      drawPortalAt(tools, F, 18.10, 0.35, 3.55, 1.10, C.stone, fl(18.10));
      drawOrielAt(tools, F, 21.65, 4.25, 7.25, 2.45, 0.88, C.stone, C.flatRoof, fl(21.65));
      drawCorniceAt(tools, F, 0.15, 23.00, 12.65, 13.30, C.stone, 9, undefined, fl(11.5));
      drawDormerRowAt(tools, F, 2.0, 21.5, 4, 13.40, fl, 1.35, 1.25);
      // #47-#51 balconies, hoods, pilasters & cornices
      drawBalconyAt(tools, F, 27.60, 4.30, 2.55, 0.85, C.stone, C.dark, fl(27.60));
      drawBalconyAt(tools, F, 35.15, 4.30, 2.55, 0.85, C.stone, C.dark, fl(35.15));
      drawBalconyAt(tools, F, 44.00, 4.30, 2.55, 0.85, C.stone, C.dark, fl(44.00));
      drawWindowHoodsAt(tools, F, 24.0, 48.8, 10, 7.25, 1.35, C.stone, fl);
      drawPilastersAt(tools, F, [23.8, 31.5, 38.7, 49.0], 4.0, 14.8, 0.35, C.stone, fl(36.0), 0.12);
      drawCorniceAt(tools, F, 23.70, 49.20, 14.55, 15.35, C.stone, 11, undefined, fl(36.4));
    },
  };

  const fSouth: Front = {
    tag: 'w04-168',
    a: [3.65, 48.55],
    b: [26.34, 42.86],
    n: norm2(0.2431, 0.9700),
    ownEdge: true,
    segs: [
      // Frederiksplein 51 south (s 0.87..14.50, yt=17.84)
      houseSeg(0.87, 14.50, [[1.05, C.plinth], [99, C.stone]], [[4.55, 7.15], [8.15, 10.35], [11.65, 13.45]], {
        nBays: 4, doorIdx: 3, groundY: [1.15, 3.65], doorY: [0.30, 3.65], winW: 1.15, sashO: SASH(2, C.dark),
      }),
      // M.J. Kosterstraat 7C (p7, s 15.10..23.40, yt=14.39)
      {
        s: [15.10, 23.40],
        bands: [[0.65, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 17.8, w: 3.10, y: [0.15, 2.75], o: SHOP(3, C.dark)},
          {s: 21.1, w: 1.05, y: [0.15, 2.75], o: DOOR(C.dark)},
          ...bayRow(15.35, 23.15, 4, [[3.85, 6.05], [7.25, 9.45]], {winW: 1.05}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fSouth);
      drawBalconyAt(tools, F, 6.20, 4.30, 2.55, 0.85, C.stone, C.dark, fl(6.20));
      for (const sx of [2.6, 5.8, 9.4]) {
        drawAwningAt(tools, F, sx, 3.55, 1.30, 0.70, C.charcoal, fl(sx));
        drawAwningAt(tools, F, sx, 7.05, 1.30, 0.70, C.charcoal, fl(sx));
      }
      drawCorniceAt(tools, F, 0.95, 14.40, 14.55, 15.35, C.stone, 6, undefined, fl(7.6));
      drawCorniceAt(tools, F, 15.20, 23.30, 10.65, 11.15, C.stone, 0, undefined, fl(19.2));
    },
  };

  const fNorth: Front = {
    tag: 'w03-347',
    a: [7.41, -3.74],
    b: [-8.09, -0.07],
    n: norm2(-0.2303, -0.9731),
    ownEdge: true,
    segs: [
      {
        s: [3.38, 15.92],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: bayRow(4.0, 15.2, 3, [[1.25, 3.35], [4.35, 6.65], [7.55, 9.45]], {winW: 1.05}),
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fNorth);
      drawCorniceAt(tools, F, 3.45, 15.80, 12.15, 12.75, C.stone, 0, undefined, fl(9.6));
    },
  };

  const fKoster7C: Front = {
    tag: 'w06-344',
    a: [23.91, 32.96],
    b: [1.13, 38.10],
    n: norm2(-0.2201, -0.9755),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 7.29],
        bands: [[0.65, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 2.35, w: 3.10, y: [0.15, 2.75], o: SHOP(3, C.dark)},
          {s: 5.45, w: 1.05, y: [0.15, 2.75], o: DOOR(C.dark)},
          ...bayRow(0.30, 7.00, 4, [[3.85, 6.05], [7.25, 9.45]], {winW: 1.05}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fKoster7C);
      drawCorniceAt(tools, F, 0.10, 7.20, 10.65, 11.15, C.stone, 0, undefined, fl(3.6));
    },
  };

  const {isPlain, zoneForWall} = defaultFrederikspleinZone(src, {
    extraPlain: w => w.n[0] > 0.85 && w.cx > 23 && w.cz > 32, // east seam with Sarphatistraat 1
  });

  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fFrederiks, fSouth, fNorth, fKoster7C]),
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 14.5,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
