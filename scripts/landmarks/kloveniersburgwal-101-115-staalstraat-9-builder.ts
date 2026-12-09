import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './kloveniersburgwal-101-115-staalstraat-9-footprints.json';
import {
  bayRow,
  C,
  defaultZuiderkerkZone,
  DOOR,
  drawCorniceAt,
  drawGablePeakAt,
  drawJulietRailAt,
  drawPortalAt,
  drawSpeklagenAt,
  drawStoopAt,
  frontOutFn,
  houseSeg,
  norm2,
  orientFronts,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  RG,
  SASH,
  SHOP,
  type MultiPandSrc,
} from './af08-north-kit';

/**
 * Kloveniersburgwal 101-115 & Staalstraat 9 / Groenburgwal 44 (10 pands):
 * - Kloveniersburgwal canal stretch (#101 red-brick & sandstone quoined merchant house, #103 dark
 *   brick, #105 white Louis XIV portal, #107 white stucco 4-bay cornice house, #109 brown brick with
 *   red double doors & arched hoist cornice, #111 brown brick 3-door plinth, #113 slate-blue
 *   Juliet-balcony facade, #115 curved brick corner onto Staalstraat)
 * - Staalstraat 7B-9 / Groenburgwal 44 painted grey-and-white corner and 2-storey Groenburgwal house.
 */
export function buildKloveniersburgwal101115Staalstraat9(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // West Kloveniersburgwal canal front (#101 NE -> #115 SW)
  const fKlov: Front = {
    tag: 'w04-300',
    a: [-5.0, -7.0],
    b: [-32.0, 41.0],
    n: norm2(-0.867, -0.498),
    ownEdge: true,
    segs: [
      // #101 (9333: s 1.16..6.80, y=17.4..18.4): red brick with stone quoins & pedimented cornice
      houseSeg(1.16, 6.80, [[0.95, C.plinth], [99, C.red]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, groundY: [1.05, 3.40], doorY: [0.25, 3.40], winW: 0.92,
      }),
      // #103 (1163: s 6.79..15.50, y=12.0..15.3): dark grey-black brick on concrete plinth
      houseSeg(6.79, 15.50, [[1.45, C.plinth], [99, C.charcoal]], [R1, R2], {
        nBays: 3, doorIdx: 0, groundY: [1.55, 3.70], doorY: [1.45, 3.70], winW: 1.05,
      }),
      // #105 (7826: s 15.50..23.58, y=12.8..13.6): dark brick with white carved portal
      houseSeg(15.50, 23.58, [[1.35, C.plinth], [99, C.charcoal]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, groundY: [1.30, 3.60], doorY: [0.85, 3.60], winW: 1.05,
      }),
      // #107 (7858: s 23.98..32.26, y=12.3..13.0): white painted 4-bay merchant house
      houseSeg(23.98, 32.26, [[1.15, C.plinth], [99, C.stone]], [R1, R2], {
        nBays: 4, doorIdx: 3, groundY: [1.15, 3.75], doorY: [0.30, 3.55], winW: 1.05,
      }),
      // #109 (7857: s 32.26..38.42, y=12.5..16.25): brown brick with red double door & arched hoist cornice
      houseSeg(32.26, 38.42, [[1.15, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, groundY: [1.20, 3.55], doorY: [0.95, 3.55], winW: 1.05,
      }),
      // #111 (7856: s 38.42..44.35, y=16.0): grey-brown brick with 3-door stone ground floor
      {
        s: [38.42, 44.35],
        bands: [[3.25, C.plinth], [99, C.brick]],
        wins: [
          ...bayRow(38.65, 44.15, 3, [[0.15, 2.75]], {margin: 0.35, winW: 1.15, doorIdx: [0, 1, 2], yGroundDoor: [0.15, 2.75], back: C.dark}),
          ...bayRow(38.65, 44.15, 3, [R1, R2, R3], {margin: 0.45, winW: 1.05, sashCols: 2}),
        ],
      },
      // #113 (1161: s 44.35..49.51, y=16.0..18.6): dark charcoal/slate brick with Juliet balconies
      houseSeg(44.35, 49.51, [[1.40, C.plinth], [99, C.charcoal]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, groundY: [1.35, 3.60], doorY: [0.95, 3.60], winW: 0.92,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fKlov);
      // #101 sandstone quoins, speklagen & curved pediment
      drawSpeklagenAt(tools, F, 1.30, 6.65, [3.95, 7.20, 10.10], C.stone, fl(4.0));
      drawCorniceAt(tools, F, 1.25, 6.70, 12.15, 13.00, C.stone, 4, undefined, fl(4.0));
      drawGablePeakAt(tools, F, 4.00, 13.00, 4.10, 2.15, C.stone, fl(4.0));
      // #103 cornice
      drawCorniceAt(tools, F, 7.10, 15.15, 10.45, 11.10, C.stone, 4, undefined, fl(11.1));
      // #105 Louis XIV white stoop & cornice
      drawStoopAt(tools, F, 16.85, 1.15, 1.00, 1.25, true, fl(16.85));
      drawCorniceAt(tools, F, 15.85, 23.25, 11.80, 12.50, C.stone, 4, undefined, fl(19.5));
      // #107 white stucco bracketed cornice & Juliet rail
      drawJulietRailAt(tools, F, 31.15, 3.70, 1.60, C.charcoal, fl(31.15));
      drawCorniceAt(tools, F, 24.30, 31.95, 10.65, 11.45, C.stone, 5, undefined, fl(28.0));
      // #109 stoop + arched white cornice
      drawStoopAt(tools, F, 37.35, 1.10, 1.00, 1.15, true, fl(37.35));
      drawCorniceAt(tools, F, 32.60, 38.10, 10.75, 11.40, C.stone, 4, 35.34, fl(35.34));
      // #111 white cornice & central attic frame
      drawCorniceAt(tools, F, 38.75, 44.00, 10.80, 11.45, C.stone, 4, 41.38, fl(41.38));
      // #113 Juliet rails on R1 & cornice
      for (const sx of [45.35, 46.93, 48.50]) drawJulietRailAt(tools, F, sx, 4.35, 0.90, C.charcoal, fl(sx));
      drawStoopAt(tools, F, 48.50, 1.05, 0.95, 0.95, true, fl(48.50));
      drawCorniceAt(tools, F, 44.65, 49.20, 12.15, 12.90, C.stone, 4, undefined, fl(46.9));
    },
  };

  // Kloveniersburgwal 101 NE alley return (w05-29 / w03-29: red brick corner + dark flank)
  const fKlov101N: Front = {
    tag: 'w05-29',
    a: [-5.99, -6.24],
    b: [22.5, 9.44],
    n: norm2(0.4821, -0.8761),
    ownEdge: true,
    segs: [
      {
        s: [1.80, 14.44],
        bands: [[1.10, C.plinth], [99, C.red]],
        wins: bayRow(2.20, 14.00, 4, [RG, R1, R2], {margin: 0.65, winW: 1.00}),
      },
      {
        s: [14.94, 32.50],
        bands: [[1.10, C.plinth], [99, C.brick]],
        wins: bayRow(15.30, 32.10, 5, [RG, R1, R2], {margin: 0.65, winW: 1.00}),
      },
    ],
  };

  // Kloveniersburgwal 115 curved corner & south alley return along Staalstraat (w07-301 / w03-29)
  const fKlov115: Front = {
    tag: 'w07-301',
    a: [-3.60, 49.04],
    b: [-28.07, 37.35],
    n: norm2(-0.4310, 0.9023),
    ownEdge: true,
    segs: [
      {
        s: [2.10, 13.00],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [
          {s: 6.50, w: 2.80, y: [0.10, 2.95], o: SHOP(2, C.dark)},
          ...bayRow(2.25, 4.75, 1, [R1, R2], {margin: 0.35, winW: 1.00}),
          ...bayRow(8.35, 12.60, 1, [R1, R2], {margin: 0.45, winW: 1.05}),
        ],
      },
      {
        s: [13.05, 27.10],
        bands: [[1.10, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 16.80, w: 1.45, y: [0.20, 2.95], o: DOOR(C.dark)},
          {s: 22.80, w: 1.45, y: [0.20, 2.95], o: DOOR(C.dark)},
          ...bayRow(13.40, 26.80, 4, [RG, R1, R2], {margin: 0.65, winW: 1.05}),
        ],
      },
    ],
  };

  // Staalstraat 7B-9 & Groenburgwal 44 north wall (w02-186, Staalstraat side)
  const fStaal: Front = {
    tag: 'w02-186',
    a: [-13.4, 66.84],
    b: [14.91, 69.7],
    n: norm2(-0.1005, 0.9949),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 12.71],
        bands: [[3.55, C.plinth], [99, C.stone]],
        wins: [
          {s: 2.20, w: 1.10, y: [0.20, 2.85], o: DOOR(C.dark)},
          {s: 5.20, w: 2.60, y: [0.25, 2.85], o: SHOP(2, C.dark)},
          ...bayRow(0.40, 12.40, 4, [R1, R2], {margin: 0.55, winW: 1.05}),
        ],
      },
      {
        s: [12.71, 21.97],
        bands: [[3.55, C.plinth], [99, C.stone]],
        wins: bayRow(13.10, 21.50, 3, [[0.85, 2.75], R1], {margin: 0.55, winW: 1.00}),
      },
      {
        s: [21.97, 28.27],
        bands: [[3.65, C.plinth], [99, C.stone]],
        wins: [
          {s: 23.20, w: 1.05, y: [0.25, 2.95], o: DOOR(C.dark)},
          ...bayRow(22.30, 27.90, 2, [RG, R1, R2], {margin: 0.55, winW: 1.00}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fStaal);
      drawCorniceAt(tools, F, 7.50, 12.35, 11.40, 12.10, C.stone, 3, undefined, fl(9.9));
      drawCorniceAt(tools, F, 22.30, 27.90, 11.90, 12.60, C.stone, 2, undefined, fl(25.0));
    },
  };

  // Groenburgwal 44-46 east canal front (w01-120)
  const fGroen: Front = {
    tag: 'w01-120',
    a: [14.91, 69.7],
    b: [29.04, 44.88],
    n: norm2(0.8691, 0.4946),
    ownEdge: true,
    segs: [
      // Groenburgwal 44 corner house (1158: s -0.33..11.02, y=11.8): blue-grey ground + red brick upper + gable roof
      houseSeg(-0.33, 11.02, [[4.25, C.plinth], [99, C.red]], [R1], {
        nBays: 3, doorIdx: 1, groundY: [1.05, 3.60], doorY: [0.85, 3.60], winW: 1.15,
      }),
      // Groenburgwal 46 long 2-storey white house (1157: s 11.13..28.28, y=9.5): 6 bays white
      {
        s: [11.13, 28.28],
        bands: [[0.65, C.plinth], [99, C.stone]],
        wins: [
          {s: 12.40, w: 1.05, y: [0.20, 2.85], o: DOOR(C.dark)},
          ...bayRow(14.00, 27.90, 5, [RG], {margin: 0.45, winW: 1.00}),
          ...bayRow(11.60, 27.90, 6, [R1], {margin: 0.45, winW: 1.00}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fGroen);
      drawStoopAt(tools, F, 3.50, 0.95, 1.00, 1.05, true, fl(3.5));
      drawCorniceAt(tools, F, 0.20, 10.70, 7.30, 7.85, C.stone, 3, undefined, fl(5.4));
      drawCorniceAt(tools, F, 11.40, 27.95, 7.45, 8.10, C.stone, 4, undefined, fl(19.5));
    },
  };

  // West alley courtyard/north face of Groenburgwal 46 wing (w02-186 / w08-119)
  const fCourtN: Front = {
    tag: 'w02-186',
    a: [-21.29, 22.36],
    b: [21.54, 37.81],
    n: norm2(0.3392, -0.9407),
    ownEdge: true,
    segs: [
      {
        s: [0.25, 7.60],
        bands: [[1.10, C.plinth], [99, C.brick]],
        wins: bayRow(0.50, 7.30, 2, [RG, R1, R2], {margin: 0.55, winW: 0.95}),
      },
      {
        s: [16.90, 27.85],
        bands: [[1.10, C.plinth], [99, C.stone]],
        wins: bayRow(17.20, 27.50, 3, [RG, R1], {margin: 0.55, winW: 1.00}),
      },
    ],
  };

  const {isPlain, zoneForWall} = defaultZuiderkerkZone(src, {
    extraPlain: w => Math.hypot(w.cx - (-8.91), w.cz - 46.36) < 3.5,
  });
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fKlov, fKlov101N, fKlov115, fStaal, fGroen, fCourtN]),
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
