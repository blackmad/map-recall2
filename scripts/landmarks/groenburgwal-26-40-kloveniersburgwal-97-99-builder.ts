import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './groenburgwal-26-40-kloveniersburgwal-97-99-footprints.json';
import {
  bayRow,
  C,
  defaultZuiderkerkZone,
  DOOR,
  drawCorniceAt,
  drawDormerAt,
  drawPortalAt,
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
  RIBBON,
  SASH,
  SHOP,
  type MultiPandSrc,
} from './af08-north-kit';

/**
 * Groenburgwal 26-40 & Kloveniersburgwal 97-99 (8 pands):
 * Groenburgwal 26 cornice townhouse, #28 brick warehouse with red wooden shutters over white
 * shopfront, #30 1905 Joodsche School brick facade with stone frieze, Groenburgwal-side glass &
 * red-spandrel modernist infill, #36-#40 red/brown brick canal houses, and Kloveniersburgwal
 * 97-99 canal fronts with classical sandstone portal & stoop.
 */
export function buildGroenburgwal2640Kloveniersburgwal9799(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // East Groenburgwal front (#40 -> #38 -> #36 -> modernist infill -> #30 School -> #28 -> #26)
  const fGroen: Front = {
    tag: 'w02-120',
    a: [-25.00, 47.00],
    b: [3.12, -0.74],
    n: norm2(0.8643, 0.503),
    ownEdge: true,
    segs: [
      // Groenburgwal 40 (s 1.93..12.75)
      houseSeg(1.93, 12.75, [[1.15, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 4, doorIdx: 0, groundY: [1.05, 3.30], doorY: [0.30, 3.30], winW: 1.05,
      }),
      // Groenburgwal 38 (s 13.18..17.48)
      {
        s: [13.18, 17.48],
        bands: [[1.05, C.plinth], [99, C.red]],
        wins: bayRow(15.00, 17.30, 1, [[0.30, 3.30], R1, R2], {margin: 0.35, winW: 1.00, doorIdx: 0}),
      },
      // Groenburgwal 36 (s 17.48..21.73)
      houseSeg(17.48, 21.73, [[1.05, C.plinth], [99, C.red]], [R1, R2], {
        nBays: 2, doorIdx: 0, groundY: [1.05, 3.30], doorY: [0.30, 3.30], winW: 1.00,
      }),
      // Kloveniersburgwal 97 Groenburgwal infill (s 21.73..30.05, w03-121): white grid + red spandrel bands
      {
        s: [21.73, 30.05],
        bands: [[99, C.stone]],
        wins: [
          {s: 28.80, w: 1.15, y: [0.20, 2.75], o: DOOR(C.dark)},
          {s: 24.80, w: 5.10, y: [0.65, 2.75], o: RIBBON(3, 1)},
          ...bayRow(21.73, 30.05, 3, [[3.85, 6.65], [7.55, 10.15], [11.05, 13.45]], {margin: 0.45, winW: 2.15, sashO: RIBBON(2, 2)}),
        ],
      },
      // Groenburgwal 30 Joodsche School (s 30.38..45.28, w06-118 / w02-120 left)
      {
        s: [30.38, 45.28],
        bands: [[2.10, C.plinth], [99, C.brick]],
        wins: [
          {s: 37.80, w: 2.05, y: [0.25, 3.45], o: DOOR(C.dark)},
          ...bayRow(30.60, 36.40, 3, [[0.85, 3.55]], {margin: 0.35, winW: 1.15, sashO: SASH(2)}),
          ...bayRow(39.20, 45.00, 3, [[0.85, 3.55]], {margin: 0.35, winW: 1.15, sashO: SASH(2)}),
          ...bayRow(30.38, 45.28, 6, [[4.95, 7.65], [8.55, 11.15]], {margin: 0.55, winW: 1.35, sashO: SASH(3)}),
        ],
      },
      // Groenburgwal 28 (s 45.82..50.83, w02-120 middle): white shopfront base + red shuttered loft bays
      {
        s: [45.82, 50.83],
        bands: [[3.10, C.stone], [99, C.brick]],
        wins: [
          {s: 47.00, w: 1.80, y: [0.20, 2.85], o: SHOP(2, C.dark)},
          {s: 49.55, w: 1.90, y: [0.20, 2.85], o: SHOP(2, C.dark)},
          {s: 49.55, w: 1.45, y: [3.65, 5.95], o: SASH(2)},
          {s: 49.55, w: 1.45, y: [6.75, 9.05], o: SASH(2)},
          {s: 49.55, w: 1.45, y: [9.65, 11.45], o: SASH(2)},
        ],
      },
      // Groenburgwal 26 (s 50.83..55.08, w02-120 right): brown brick 3-bay townhouse
      houseSeg(50.83, 55.08, [[1.35, C.plinth], [99, C.brick]], [[4.05, 6.45], [7.15, 9.25]], {
        nBays: 3, doorIdx: 0, groundY: [1.40, 3.45], doorY: [1.35, 3.45], winW: 0.85,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fGroen);
      drawCorniceAt(tools, F, 2.00, 12.65, 11.55, 12.25, C.stone, 4, undefined, fl(7.3));
      drawCorniceAt(tools, F, 13.25, 17.40, 11.85, 12.55, C.stone, 2, undefined, fl(15.3));
      drawCorniceAt(tools, F, 17.55, 21.65, 11.05, 11.75, C.stone, 2, undefined, fl(19.6));
      // Red spandrel bands on modernist curtain facade (w03-121)
      for (const yB of [0.25, 3.20, 6.95, 10.40]) {
        slab(tools, F.f, 25.89, yB, 7.90, 0.50, 0.14, C.red, fl(25.89) - 0.04);
      }
      // School stone inscription frieze & top cornice
      slab(tools, F.f, 37.83, 4.10, 14.40, 0.55, 0.14, C.stone, fl(37.83) - 0.04);
      drawCorniceAt(tools, F, 30.50, 45.15, 14.65, 15.55, C.stone, 6, undefined, fl(37.83));
      // Red wooden shutters flanking central warehouse openings on #28 (w02-120)
      for (const yS of [3.70, 6.80, 9.70]) {
        slab(tools, F.f, 48.55, yS, 0.55, 2.10, 0.10, C.red, fl(49.55) - 0.02);
        slab(tools, F.f, 50.55, yS, 0.55, 2.10, 0.10, C.red, fl(49.55) - 0.02);
      }
      drawStoopAt(tools, F, 51.55, 1.35, 1.10, 0.95, true, fl(51.55));
      drawCorniceAt(tools, F, 51.10, 54.80, 9.85, 10.50, C.stone, 2, undefined, fl(52.9));
    },
  };

  // West Kloveniersburgwal canal front (#97 & #99, w04-301)
  const fKlov: Front = {
    tag: 'w04-301',
    a: [-57.19, -6.04],
    b: [-63.32, 4.15],
    n: norm2(-0.8569, -0.5155),
    ownEdge: true,
    segs: [
      {
        s: [0.28, 8.43],
        bands: [[2.20, C.plinth], [99, C.brick]],
        wins: [
          {s: 1.85, w: 1.25, y: [1.20, 3.65], o: DOOR(C.dark)},
          ...bayRow(3.40, 8.20, 2, [[0.55, 1.85], [2.65, 5.85]], {margin: 0.35, winW: 1.25}),
          ...bayRow(0.45, 8.20, 3, [[7.35, 9.85], [10.65, 12.65]], {margin: 0.45, winW: 1.25}),
        ],
      },
      houseSeg(8.68, 11.47, [[1.15, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 1, doorIdx: 0, groundY: [0.95, 3.15], doorY: [0.30, 3.15], winW: 1.05,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fKlov);
      drawStoopAt(tools, F, 1.85, 1.75, 1.10, 1.15, true, fl(1.85));
      drawPortalAt(tools, F, 1.85, 1.20, 3.65, 1.85, C.stone, fl(1.85));
      slab(tools, F.f, 4.35, 6.45, 7.90, 0.48, 0.14, C.stone, fl(4.35) - 0.04);
      drawCorniceAt(tools, F, 0.40, 8.35, 13.80, 14.70, C.stone, 4, undefined, fl(4.35));
      drawCorniceAt(tools, F, 8.75, 11.40, 13.00, 13.75, C.stone, 1, undefined, fl(10.0));
    },
  };

  // South alley flank of Groenburgwal 36-38 (w01-209)
  const fSouth: Front = {
    tag: 'w01-209',
    a: [-31.98, 22.84],
    b: [-15.83, 31.73],
    n: norm2(-0.4822, 0.876),
    ownEdge: true,
    segs: [
      {
        s: [0, 7.42],
        bands: [[3.20, C.stone], [99, C.charcoal]],
        wins: [
          {s: 3.45, w: 1.15, y: [0.25, 2.75], o: DOOR(C.dark)},
          ...bayRow(4.80, 7.30, 1, [RG, R1, R2], {margin: 0.30, winW: 0.90}),
        ],
      },
      {
        s: [7.42, 18.39],
        bands: [[99, C.charcoal]],
        wins: bayRow(7.50, 18.30, 4, [RG, R1, R2], {margin: 0.55, winW: 1.00}),
      },
    ],
  };

  const {isPlain, zoneForWall} = defaultZuiderkerkZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fGroen, fKlov, fSouth]),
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
