import type {BuildingTools} from './cultural-builders';
import {getSink, setSink, slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './kloveniersburgwal-77-95-footprints.json';
import {
  bayRow,
  C,
  defaultZuiderkerkZone,
  DOOR,
  drawCorniceAt,
  drawGablePeakAt,
  drawPilastersAt,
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
 * Kloveniersburgwal 77-95 & Groenburgwal 24 (9 pands):
 * #77-#85 19th-c. brown brick canal houses & #87-89 / Groenburgwal 24A 1883 Neo-Renaissance
 * guild/school front (*Maatschappij voor den Werkenden Stand*) with twin arched portals, stone
 * bands and stepped gable, #91-#93 brown brick cornice houses, and #95 *Poppenhuis* (1642)
 * classical sandstone Corinthian pilaster temple facade with triangular pediment.
 */
export function buildKloveniersburgwal7795(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // West Kloveniersburgwal canal front (#77 -> #79 -> #83 -> #85 -> #87-89 -> #91 -> #93 -> #95)
  const fKlov: Front = {
    tag: 'w05-300',
    a: [-4.00, -9.00],
    b: [-39.24, 52.84],
    n: norm2(-0.866, -0.50),
    ownEdge: true,
    segs: [
      // #77 (s 1.18..5.30, yt=14.31)
      houseSeg(1.18, 5.30, [[3.25, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 2, doorIdx: 0, groundY: [0.85, 3.00], doorY: [0.25, 3.00], winW: 0.90,
      }),
      // #79 (s 11.41..22.50, yt=14.79..15.90): brown brick & stone base
      houseSeg(11.41, 22.50, [[3.35, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 4, doorIdx: 1, groundY: [0.85, 3.10], doorY: [0.25, 3.10], winW: 1.05,
      }),
      // #83-#85 (s 22.50..34.11, yt=12.02..14.85)
      houseSeg(22.50, 34.11, [[2.85, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 4, doorIdx: 2, groundY: [0.85, 2.75], doorY: [0.25, 2.75], winW: 1.05,
      }),
      // #87-89 / Groenburgwal 24A canal front (s 34.11..44.21, yt=15.77..21.69): Neo-Renaissance red-brick & stone
      {
        s: [34.11, 44.21],
        bands: [[1.10, C.plinth], [99, C.red]],
        wins: [
          {s: 36.20, w: 1.85, y: [0.25, 3.45], o: DOOR(C.dark)},
          {s: 40.30, w: 1.85, y: [0.25, 3.45], o: DOOR(C.dark)},
          ...[36.20, 40.30].flatMap(s => [
            {s, w: 2.05, y: [4.75, 7.65] as [number, number], o: SASH(2)},
            {s, w: 1.85, y: [8.85, 11.05] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #91 (s 45.34..49.23, yt=14.61..15.59)
      houseSeg(45.34, 49.23, [[1.15, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 2, doorIdx: 0, groundY: [1.05, 3.35], doorY: [0.30, 3.35], winW: 0.92,
      }),
      // #93 (s 51.13..56.86, yt=12.87): 3-bay brown brick with grey plinth, left door & hoist cornice
      houseSeg(51.13, 56.86, [[1.20, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 0, groundY: [1.25, 3.35], doorY: [1.15, 3.35], winW: 0.95,
      }),
      // #95 Poppenhuis (s 56.86..71.45, yt=14.87): grand classical sandstone Corinthian pilaster temple facade
      {
        s: [56.86, 71.45],
        bands: [[2.55, C.stone], [99, C.stone]],
        wins: [
          ...bayRow(59.73, 68.58, 3, [[0.65, 2.05], [3.15, 6.75], [7.85, 10.65]], {margin: 0.65, winW: 1.45, sashCols: 2}),
          {s: 70.10, w: 1.05, y: [0.25, 2.55], o: DOOR(C.dark)},
          {s: 70.10, w: 1.15, y: [3.15, 6.75], o: SASH(2)},
          {s: 70.10, w: 1.15, y: [7.85, 10.65], o: SASH(2)},
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fKlov);
      drawCorniceAt(tools, F, 11.70, 22.20, 10.55, 11.20, C.stone, 4, undefined, fl(17.0));
      drawCorniceAt(tools, F, 22.80, 26.40, 9.85, 10.45, C.stone, 2, undefined, fl(24.5));
      drawCorniceAt(tools, F, 27.90, 33.80, 9.85, 10.45, C.stone, 3, undefined, fl(30.5));
      // Neo-Renaissance inscription band, balustrades & stepped gable on #87-89
      const sink0 = getSink();
      setSink(0.24, true);
      try {
        drawSpeklagenAt(tools, F, 34.25, 44.05, [3.95, 8.20, 11.45], C.stone, fl(41.5) + 0.14);
        drawCorniceAt(tools, F, 35.80, 44.05, 11.90, 12.75, C.stone, 4, undefined, fl(41.5) + 0.14);
        drawGablePeakAt(tools, F, 39.20, 12.80, 5.40, 4.20, C.stone, fl(41.5) + 0.14);
        drawCorniceAt(tools, F, 46.50, 49.00, 10.80, 11.45, C.stone, 2, 47.75, fl(47.75) + 0.14);
      } finally {
        setSink(sink0);
      }
      drawStoopAt(tools, F, 52.10, 1.45, 0.95, 0.95, true, fl(52.10));
      drawCorniceAt(tools, F, 51.35, 56.60, 10.65, 11.30, C.stone, 4, 53.95, fl(53.95));
      // Poppenhuis (#95) colossal sandstone pilasters, festoons, cornice & classical pediment
      drawPilastersAt(tools, F, [59.95, 62.65, 65.50, 68.35], 2.55, 11.15, 0.42, C.stone, fl(64.5), 0.28);
      drawCorniceAt(tools, F, 59.70, 69.20, 11.15, 12.25, C.stone, 6, undefined, fl(64.5));
      drawGablePeakAt(tools, F, 64.15, 12.25, 8.60, 2.55, C.stone, fl(64.15));
    },
  };

  // North courtyard / alley face (w01-29 + w03-29: Groenburgwal 24A + #95 north flank)
  const fNorth: Front = {
    tag: 'w01-29',
    a: [15.81, 40.75],
    b: [-20.83, 20.36],
    n: norm2(0.4863, -0.8738),
    ownEdge: true,
    segs: [
      {
        s: [0.08, 16.59],
        bands: [[3.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 2.20, w: 1.05, y: [0.20, 2.75], o: DOOR(C.dark)},
          {s: 5.50, w: 2.65, y: [0.20, 2.75], o: SHOP(2, C.dark)},
          ...bayRow(0.50, 16.20, 5, [R1, R2, R3], {margin: 0.55, winW: 1.05}),
        ],
      },
      {
        s: [16.59, 36.15],
        bands: [[3.25, C.plinth], [99, C.brick]],
        wins: bayRow(16.65, 36.05, 6, [[0.85, 2.95], R1, R2, R3], {margin: 0.65, winW: 1.05}),
      },
    ],
  };

  // Kloveniersburgwal 95 south alley flank (w03-29)
  const fKlov95N: Front = {
    tag: 'w03-29',
    a: [-13.27, 50.57],
    b: [-30.91, 40.76],
    n: norm2(0.4858, -0.8741),
    ownEdge: true,
    segs: [{
      s: [0.05, 20.10],
      bands: [[3.25, C.plinth], [99, C.brick]],
      wins: [
        {s: 16.40, w: 1.85, y: [0.25, 3.15], o: DOOR(C.dark)},
        ...bayRow(0.40, 20.00, 6, [[4.15, 6.75], [7.55, 10.05]], {margin: 0.65, winW: 1.10}),
      ],
    }],
    extra: (tools, F) => {
      drawPortalAt(tools, F, 16.40, 0.25, 3.15, 2.25, C.stone, 0);
      drawCorniceAt(tools, F, 0.20, 20.00, 12.10, 12.85, C.stone, 6);
    },
  };

  // Groenburgwal 24A east canal front (w01-29 / Groen-24A)
  const fGroen24: Front = {
    tag: 'w04-209',
    a: [23.00, 54.50],
    b: [12.00, 74.00],
    n: norm2(0.866, 0.50),
    ownEdge: true,
    segs: [{
      s: [0.56, 4.49],
      bands: [[3.15, C.plinth], [99, C.brick]],
      wins: bayRow(0.56, 4.49, 2, [RG, R1, R2, R3], {margin: 0.35, winW: 0.90}),
    }],
  };

  const {isPlain, zoneForWall} = defaultZuiderkerkZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fKlov, fNorth, fKlov95N, fGroen24]),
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
