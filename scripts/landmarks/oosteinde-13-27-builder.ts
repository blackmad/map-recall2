import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import {slab} from './nearbar-kit';
import source from './oosteinde-13-27-footprints.json';
import {
  bayRow,
  C,
  defaultFrederikspleinZone,
  DOOR,
  drawBalconyAt,
  drawCorniceAt,
  drawDormerRowAt,
  drawJulietRailAt,
  drawPilastersAt,
  drawWindowHoodsAt,
  frontOutFn,
  houseSeg,
  norm2,
  orientFronts,
  prepareFrederikspleinShell,
  R1,
  R2,
  R3,
  SASH,
  SHOP,
  type MultiPandSrc,
} from './ah08-east-kit';

/**
 * Oosteinde 13-27 (7 BAG pands, C. Outshoorn 1863-1883):
 * - #13-#25: stately alternating brown-brick and charcoal-painted 19th-century townhouses with grey bluestone
 *   plinths, projecting 1st-floor iron balconies, sandstone portal pilasters (#15-17) and bracketed eaves cornices
 * - #27 (corner onto Singelgracht): dark charcoal corner mansion with corner sandstone pilasters, ornate cream
 *   central shop/office frame, pedimented 1st-floor balcony window & low 1-storey roof-terrace wing.
 */
export function buildOosteinde1327(_w: number, _d: number, b: BuildingTools) {
  const src = prepareFrederikspleinShell(source as unknown as MultiPandSrc, true);

  const fOosteinde: Front = {
    tag: 'w01-256',
    a: [-3.02, -1.54],
    b: [10.63, 53.78],
    n: norm2(-0.9709, 0.2395),
    ownEdge: true,
    segs: [
      // #13 (p0, s 0..7.56, yt=17.21)
      houseSeg(0.00, 7.56, [[1.35, C.plinth], [99, C.brick]], [R1, R2, [10.45, 12.15]], {
        nBays: 3, doorIdx: 2, groundY: [1.40, 3.65], doorY: [0.25, 3.35], winW: 1.10,
      }),
      // #15-17 (p1, s 7.56..21.50, yt=17.19 / 13.77)
      houseSeg(7.56, 14.92, [[1.35, C.plinth], [99, C.brick]], [R1, R2, [10.45, 12.15]], {
        nBays: 3, doorIdx: 0, groundY: [1.40, 3.65], doorY: [0.25, 3.35], winW: 1.10,
      }),
      houseSeg(15.84, 21.50, [[1.35, C.plinth], [99, C.brick]], [R1, R2, [10.25, 11.85]], {
        nBays: 3, doorIdx: 2, groundY: [1.40, 3.65], doorY: [0.25, 3.35], winW: 1.05,
      }),
      // #19 (p2, s 22.06..29.75, yt=13.65): charcoal
      houseSeg(22.06, 29.75, [[1.35, C.plinth], [99, C.charcoal]], [R1, R2, [10.25, 11.85]], {
        nBays: 3, doorIdx: 0, groundY: [1.40, 3.65], doorY: [0.25, 3.35], winW: 1.10,
      }),
      // #21 (p3, s 29.75..35.54, yt=13.63): brown brick
      houseSeg(29.75, 35.54, [[1.35, C.plinth], [99, C.brick]], [R1, R2, [10.25, 11.85]], {
        nBays: 3, doorIdx: 2, groundY: [1.40, 3.65], doorY: [0.25, 3.35], winW: 1.05,
      }),
      // #23 (p4, s 35.54..43.76, yt=13.59): charcoal
      houseSeg(35.54, 43.76, [[1.35, C.plinth], [99, C.charcoal]], [R1, R2, [10.25, 11.85]], {
        nBays: 3, doorIdx: 0, groundY: [1.40, 3.65], doorY: [0.25, 3.35], winW: 1.10,
      }),
      // #25 (p5, s 43.76..49.51, yt=13.38): brown brick
      houseSeg(43.76, 49.51, [[1.35, C.plinth], [99, C.brick]], [R1, R2, [10.25, 11.85]], {
        nBays: 3, doorIdx: 2, groundY: [1.40, 3.65], doorY: [0.25, 3.35], winW: 1.05,
      }),
      // #27 west wing (p6, s 50.72..56.98, yt=14.94)
      houseSeg(50.72, 56.98, [[1.35, C.stone], [99, C.charcoal]], [R1, R2, [10.45, 12.25]], {
        nBays: 2, doorIdx: 0, groundY: [1.40, 3.65], doorY: [0.25, 3.35], winW: 1.25,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fOosteinde);
      drawPilastersAt(tools, F, [12.85, 14.75], 0.0, 12.85, 0.35, C.stone, fl(13.8), 0.14);
      drawBalconyAt(tools, F, 4.95, 4.15, 2.55, 0.85, C.stone, C.dark, fl(4.95));
      drawBalconyAt(tools, F, 32.65, 4.15, 2.55, 0.85, C.stone, C.dark, fl(32.65));
      drawBalconyAt(tools, F, 46.65, 4.15, 2.55, 0.85, C.stone, C.dark, fl(46.65));
      drawWindowHoodsAt(tools, F, 1.5, 49.0, 14, 6.80, 1.20, C.stone, fl);
      drawCorniceAt(tools, F, 0.15, 49.40, 12.75, 13.45, C.stone, 18, undefined, fl(24.8));
      drawDormerRowAt(tools, F, 2.0, 48.0, 7, 13.55, fl, 1.35, 1.25);
    },
  };

  const fSouth: Front = {
    tag: 'w04-166',
    a: [11.05, 54.56],
    b: [30.42, 49.89],
    n: norm2(0.2345, 0.9721),
    ownEdge: true,
    segs: [
      // #27 main south front (p6, s 0..13.43, yt=17.00)
      {
        s: [0.00, 13.43],
        bands: [[1.35, C.stone], [99, C.charcoal]],
        wins: [
          {s: 2.35, w: 1.45, y: [1.45, 3.75], o: SASH(2, C.dark)},
          {s: 6.70, w: 2.65, y: [1.35, 3.75], o: SHOP(3, C.frame)},
          {s: 11.05, w: 1.45, y: [1.45, 3.75], o: SASH(2, C.dark)},
          ...bayRow(0.55, 12.85, 3, [[4.55, 7.05], [7.95, 10.15], [11.05, 12.35]], {winW: 1.35, sashO: SASH(2, C.dark)}),
        ],
      },
      // #27 1-storey annex wing (s 13.67..19.92, y 0..4.26)
      {
        s: [13.67, 19.92],
        bands: [[0.85, C.stone], [99, C.charcoal]],
        wins: [
          {s: 14.95, w: 1.05, y: [1.25, 3.15], o: SASH(2)},
          {s: 16.55, w: 1.05, y: [1.25, 3.15], o: SASH(2)},
          {s: 18.45, w: 1.15, y: [0.20, 3.15], o: DOOR(C.dark)},
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fSouth);
      const off = fl(6.70);
      drawPilastersAt(tools, F, [0.35, 13.05], 1.35, 13.45, 0.45, C.stone, off, 0.16);
      drawPilastersAt(tools, F, [5.15, 8.25], 1.35, 7.55, 0.35, C.stone, off, 0.18);
      slab(tools, F.f, 6.70, 7.55, 3.55, 0.42, 0.28, C.stone, off - 0.04);
      drawJulietRailAt(tools, F, 6.70, 4.55, 1.55, C.charcoal, off);
      drawCorniceAt(tools, F, 0.15, 13.35, 13.05, 13.75, C.stone, 6, undefined, off);
      drawDormerRowAt(tools, F, 2.2, 11.2, 2, 13.85, fl, 1.45, 1.25);
      slab(tools, F.f, 16.80, 4.26, 6.0, 0.75, 0.10, C.charcoal, fl(16.80) - 0.02);
    },
  };

  const {isPlain, zoneForWall} = defaultFrederikspleinZone(src, {
    extraPlain: w => w.n[0] > 0.85 && w.cx > 27 && w.cz > 42, // east seam with sarphatikade-13-22 (#22)
  });

  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fOosteinde, fSouth]),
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
