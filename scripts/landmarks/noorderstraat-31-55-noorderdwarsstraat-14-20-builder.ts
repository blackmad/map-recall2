import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './noorderstraat-31-55-noorderdwarsstraat-14-20-footprints.json';
import {
  bayRow,
  C,
  defaultWeteringZone,
  DOOR,
  drawBalconyAt,
  drawCorniceAt,
  drawDormerAt,
  drawGableTrimAt,
  drawStepGableAt,
  drawStoopAt,
  frontOutFn,
  houseSeg,
  norm2,
  orientFronts,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  SASH,
  SHOP,
  type MultiPandSrc,
} from './ah03-ne-kit';

/**
 * Noorderstraat 31-55 & Noorderdwarsstraat 14-20 (8 pands):
 * White stuccoed #31A (1995), triple 1715 brown-brick artisan/weaver workshops at #33-37 with
 * white ground architraves and dark double workshop doors, white stuccoed #39B (1991), brown-brick
 * 1934 block #45-H, white-stuccoed 1990 apartment block #51A with projecting steel balconies,
 * and Noorderdwarsstraat 14-20 corner row.
 */
export function buildNoorderstraat3155Noorderdwarsstraat1420(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // South Noorderstraat front (W->E: #31A -> #33-37 -> #39B -> #45-H -> #51A -> Noorderdwarsstraat 20)
  const fNoorder: Front = {
    tag: 'w01-193',
    a: [-38.36, -1.53],
    b: [25.91, 13.61],
    n: norm2(-0.2292, 0.9734),
    ownEdge: true,
    segs: [
      // Noorderstraat 31A (s 0..5.21, y=1995, yt=11.95): white stuccoed 4-storey apartment
      houseSeg(0.00, 5.21, [[99, C.stone]], [R1, R2, [9.25, 10.90]], {
        nBays: 2, doorIdx: 0, groundY: [0.65, 3.15], doorY: [0.25, 3.15], winW: 1.35,
      }),
      // Noorderstraat 33 (s 5.20..10.65, y=1715, yt=14.26, step=9.81): 4-storey weaver workshop
      {
        s: [5.20, 10.65],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: [
          {s: 6.10, w: 0.95, y: [0.20, 3.00], o: DOOR(C.dark)},
          {s: 8.65, w: 2.55, y: [0.20, 3.00], o: {...DOOR(C.dark), cols: 2, bars: [1.95]}},
          ...bayRow(5.20, 10.65, 3, [[4.10, 6.45], [7.05, 9.10]], {winW: 1.05, sashO: SASH(2)}),
        ],
      },
      // Noorderstraat 35-37 (s 11.58..18.77, y=1715, yt=11.27): paired artisan workshops with white base
      {
        s: [11.58, 18.77],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: [
          {s: 12.25, w: 0.90, y: [0.20, 3.00], o: DOOR(C.dark)},
          {s: 14.00, w: 2.15, y: [0.20, 3.00], o: {...DOOR(C.dark), cols: 2, bars: [1.95]}},
          {s: 16.40, w: 2.15, y: [0.20, 3.00], o: {...DOOR(C.dark), cols: 2, bars: [1.95]}},
          {s: 18.10, w: 0.90, y: [0.20, 3.00], o: DOOR(C.dark)},
          {s: 12.25, w: 0.85, y: [4.05, 6.20], o: SASH(2)},
          {s: 14.00, w: 2.10, y: [4.05, 6.20], o: SHOP(3, C.dark)},
          {s: 16.40, w: 2.10, y: [4.05, 6.20], o: SHOP(3, C.dark)},
          {s: 18.10, w: 0.85, y: [4.05, 6.20], o: SASH(2)},
          {s: 14.00, w: 1.85, y: [6.85, 8.35], o: SHOP(2, C.frame)},
          {s: 16.40, w: 1.85, y: [6.85, 8.35], o: SHOP(2, C.frame)},
        ],
      },
      // Noorderstraat 39B (s 18.77..23.79, y=1991, yt=15.47, step=10.62): white stuccoed left
      houseSeg(18.77, 23.79, [[99, C.stone]], [R1, R2, [9.25, 10.90]], {
        nBays: 2, doorIdx: 0, groundY: [0.65, 3.15], doorY: [0.25, 3.15], winW: 1.45,
      }),
      // Noorderstraat 39B east wing (s 24.02..30.33, y=1991, yt=14.61)
      houseSeg(24.02, 30.33, [[99, C.stone]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, groundY: [0.65, 3.15], doorY: [0.25, 3.15], winW: 1.25,
      }),
      // Noorderstraat 45-H (s 30.33..36.69, y=1934, yt=13.38): brown brick 4-storey house
      houseSeg(30.33, 36.69, [[1.20, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, groundY: [1.45, 3.65], doorY: [1.35, 3.65], winW: 1.05,
      }),
      // Noorderstraat 51A west wing (s 36.69..44.55, y=1990, yt=8.44, step=8.12): white stuccoed balconies
      {
        s: [36.69, 44.55],
        bands: [[99, C.stone]],
        wins: [
          ...bayRow(36.69, 44.55, 3, [[0.65, 2.95], [3.55, 5.65], [6.20, 7.95]], {doorIdx: 0, winW: 1.65, sashO: SASH(2)}),
        ],
      },
      // Noorderstraat 51A garden porch link (s 44.55..47.66, yt=2.74)
      {
        s: [44.55, 47.66],
        bands: [[99, C.stone]],
        wins: [{s: 46.10, w: 1.40, y: [0.35, 2.40], o: SHOP(2, C.dark)}],
      },
      // Noorderstraat 51A east wing (s 47.66..56.16, y=1990, yt=6.14, step=5.41)
      {
        s: [47.66, 56.16],
        bands: [[99, C.stone]],
        wins: [
          ...bayRow(47.66, 56.16, 3, [[0.65, 2.85], [3.40, 5.20]], {doorIdx: 2, winW: 1.65, sashO: SASH(2)}),
        ],
      },
      // Noorderdwarsstraat 20 south flank (s 57.27..66.02, y=1905, yt=10.20)
      houseSeg(57.27, 66.02, [[1.20, C.plinth], [99, C.red]], [R1, R2], {
        nBays: 3, doorIdx: 2, groundY: [1.45, 3.55], doorY: [1.35, 3.55], winW: 1.05,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fNoorder);
      // #33-37 curved gables and cornices
      drawStepGableAt(tools, F, 7.90, 9.60, 4.15, 13.85, C.brick, 4, fl(7.90));
      drawGableTrimAt(tools, F, 12.78, 8.75, 2.20, 11.15, C.stone, false, fl(12.78));
      drawGableTrimAt(tools, F, 17.35, 8.65, 2.50, 11.15, C.stone, false, fl(17.35));
      // #45-H stoop & cornice
      drawStoopAt(tools, F, 31.35, 1.40, 1.05, 0.85, true, fl(31.35));
      drawCorniceAt(tools, F, 30.40, 36.60, 12.75, 13.30, C.stone, 3, 33.50, fl(33.50));
      // #51A projecting balconies
      drawBalconyAt(tools, F, 40.60, 3.30, 5.20, 1.15, C.stone, C.charcoal, fl(40.60));
      drawBalconyAt(tools, F, 40.60, 6.00, 5.20, 1.15, C.stone, C.charcoal, fl(40.60));
      drawBalconyAt(tools, F, 51.90, 3.20, 5.20, 1.15, C.stone, C.charcoal, fl(51.90));
      // ND 20 south cornice
      drawCorniceAt(tools, F, 57.35, 65.90, 9.70, 10.15, C.stone, 3, undefined, fl(61.60));
    },
  };

  // East Noorderdwarsstraat front (S->N: #20 -> #18 -> #14)
  const fDwars: Front = {
    tag: 'w03-103',
    a: [26.07, 13.61],
    b: [29.13, 0.50],
    n: norm2(0.9737, 0.2277),
    ownEdge: true,
    segs: [
      // Noorderdwarsstraat 20 (s 0..3.93, y=1905, yt=9.92)
      houseSeg(0.00, 3.93, [[1.20, C.plinth], [99, C.red]], [R1, R2], {
        nBays: 2, doorIdx: 0, groundY: [1.45, 3.55], doorY: [1.35, 3.55], winW: 0.90,
      }),
      // Noorderdwarsstraat 18 (s 3.93..7.32, y=1702, yt=9.74): 1702 weaver cottage
      houseSeg(3.93, 7.32, [[99, C.brick]], [R1, R2], {
        nBays: 2, doorIdx: 1, groundY: [0.65, 3.15], doorY: [0.25, 3.15], winW: 0.85,
      }),
      // Noorderdwarsstraat 14 (s 7.32..13.46, y=1905, yt=12.91)
      houseSeg(7.32, 13.46, [[1.20, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 0, groundY: [1.45, 3.60], doorY: [1.35, 3.60], winW: 1.00,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fDwars);
      drawCorniceAt(tools, F, 0.10, 3.85, 9.45, 9.88, C.stone, 2, undefined, fl(1.96));
      drawGableTrimAt(tools, F, 5.62, 8.20, 2.80, 9.65, C.stone, false, fl(5.62));
      drawStoopAt(tools, F, 8.35, 1.40, 1.00, 0.85, true, fl(8.35));
      drawCorniceAt(tools, F, 7.40, 13.38, 10.65, 11.15, C.stone, 3, undefined, fl(10.39));
      drawDormerAt(tools, F, 10.39, 11.35, 1.35, 1.25, 0.90, C.stone, C.flatRoof, fl(10.39) - 0.35);
    },
  };

  // West flank of Noorderstraat 31A (s 2.21..15.64, yt=14.19)
  const fWest31: Front = {
    tag: 'w01-193',
    a: [-35.66, -18.67],
    b: [-39.44, -1.83],
    n: norm2(-0.9757, -0.2192),
    ownEdge: true,
    segs: [
      houseSeg(2.21, 15.64, [[99, C.stone]], [R1, R2, R3], {
        nBays: 3, winW: 1.00,
      }),
    ],
  };

  const {isPlain, zoneForWall} = defaultWeteringZone(src);

  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fNoorder, fDwars, fWest31]),
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
