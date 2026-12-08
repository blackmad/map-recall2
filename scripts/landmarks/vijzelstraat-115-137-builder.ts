import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './vijzelstraat-115-137-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, drawStoop, isBlockedAlongWall, norm2, prepareEnsembleShell, R1, R2, R3, RIBBON, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Vijzelstraat 115-137 & corners ensemble (6 contiguous panden: Kerkstraat 240-H, Vijzelstraat 115-1,
 * 121A, 133, 137, Prinsengracht 959A).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/vijzelstraat-115-137-brief.md & span crops:
 *  - Vijzelstraat W front (60.25 m, N -> S):
 *     * #113/Kerkstraat 240-H (s 0..5.85): brown-brick 2-bay klokgevel with white scroll crest & hoist;
 *     * #115-1 (s 5.85..18.03): 5-storey modern brown brick with 4 ribbon window bands & white eaves;
 *     * #121A (s 18.03..47.37): row of 6 houses (yellow-brick parapet, brown stepped gable, dormer
 *       townhouse, keystoned 3-bay brick house, tall cornice house, and 2-storey canted bay house);
 *     * #133 (s 47.37..54.20): 5-bay brown-brick house with left neck gable & dark shopfront;
 *     * #137 (s 54.20..60.25): dark charcoal 2-bay corner house with cream shopfront & dentil cornice.
 *  - Kerkstraat N front (29.89 m, E -> W): white-plastered #244 + charcoal Kerkstraat 240 row.
 *  - Prinsengracht S front (30.82 m, W -> E): charcoal #137 return + twin brown-brick halsgevels #959-961.
 */
export function buildVijzelstraat115137(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fWest: Front = {
    tag: 'w01-283',
    a: [-7.42, -3.29],
    b: [-19.61, 55.72],
    n: norm2(-0.9793, -0.2023),
    ownEdge: true,
    segs: [
      // Kerkstraat 240-H Vijzelstraat klokgevel (s 0..5.85)
      {
        s: [0, 5.85],
        bands: [[3.25, C.walnut], [99, C.brick]],
        wins: [
          {s: 2.92, w: 3.85, y: [0.20, 2.75], o: SHOP(3)},
          ...[1.75, 4.10].map(s => ({s, w: 1.15, y: [3.95, 6.45] as [number, number], o: SASH(2)})),
          {s: 2.92, w: 1.35, y: [7.25, 8.65], o: SASH(2)},
          {s: 2.92, w: 1.05, y: [9.35, 10.65], o: SASH(2)},
        ],
      },
      // Vijzelstraat 115-1 modern 5-storey Albert Heijn block (s 5.85..18.03)
      {
        s: [5.85, 18.03],
        bands: [[3.65, C.stone], [99, C.brick]],
        wins: [
          {s: 11.95, w: 10.80, y: [0.20, 3.25], o: SHOP(4)},
          ...[4.55, 7.65, 10.75, 13.85].map(y0 => ({s: 11.94, w: 10.60, y: [y0, y0 + 2.25] as [number, number], o: RIBBON(4, 1)})),
        ],
      },
      // #121A house 1: yellow-ochre brick with red stringcourses (s 18.03..22.89)
      {
        s: [18.03, 22.89],
        bands: [[3.35, C.walnut], [99, C.stone]],
        wins: [
          {s: 19.05, w: 0.90, y: [0.20, 2.85], o: DOOR(C.red)},
          {s: 21.15, w: 2.45, y: [0.25, 2.85], o: SHOP(2)},
          ...[19.35, 21.55].flatMap(s => [R1, R2, [10.15, 12.15] as [number, number]].map(y => ({s, w: 1.15, y, o: SASH(2)}))),
        ],
      },
      // #121A house 2: brown brick stepped gable (s 22.89..27.82)
      {
        s: [22.89, 27.82],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [
          {s: 24.75, w: 2.65, y: [0.25, 2.85], o: SHOP(2)},
          {s: 26.85, w: 0.90, y: [0.20, 2.85], o: DOOR(C.dark)},
          ...[24.15, 26.45].flatMap(s => [R1, R2, [10.15, 12.25] as [number, number]].map(y => ({s, w: 1.15, y, o: SASH(2)}))),
          {s: 25.30, w: 1.45, y: [12.95, 14.55], o: SASH(2)},
        ],
      },
      // #121A house 3: light brown brick 2-bay + 3 attic lights (s 27.82..32.49)
      {
        s: [27.82, 32.49],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [
          {s: 29.35, w: 2.45, y: [0.25, 2.85], o: SHOP(2)},
          {s: 31.55, w: 0.90, y: [0.20, 2.85], o: DOOR(C.dark)},
          ...[29.05, 31.25].flatMap(s => [R1, R2].map(y => ({s, w: 1.15, y, o: SASH(2)}))),
          ...[28.65, 30.15, 31.65].map(s => ({s, w: 0.85, y: [10.15, 11.45] as [number, number], o: SASH(1)})),
        ],
      },
      // #121A house 4: 3-bay brick with stone keystones & bracketed cornice (s 32.49..37.80)
      {
        s: [32.49, 37.80],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [
          {s: 33.40, w: 0.90, y: [0.20, 2.85], o: DOOR(C.dark)},
          {s: 35.65, w: 2.85, y: [0.25, 2.85], o: SHOP(2)},
          ...[33.45, 35.15, 36.85].flatMap(s => [R1, R2, [10.15, 12.15] as [number, number]].map(y => ({s, w: 0.95, y, o: SASH(2)}))),
        ],
      },
      // #121A house 5: tall 2-bay brick with wide twin-loft window & cream shopfront (s 37.80..42.85)
      {
        s: [37.80, 42.85],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 39.55, w: 2.65, y: [0.25, 2.85], o: SHOP(3)},
          {s: 41.95, w: 0.90, y: [0.20, 2.85], o: DOOR(C.dark)},
          ...[39.15, 41.45].flatMap(s => [R1, R2, [10.15, 12.35] as [number, number]].map(y => ({s, w: 1.25, y, o: SASH(2)}))),
          {s: 40.30, w: 2.55, y: [13.05, 14.55], o: SASH(4)},
        ],
      },
      // #121A house 6: 2-storey canted bay house (s 42.85..47.37)
      {
        s: [42.85, 47.37],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 44.35, w: 2.15, y: [0.25, 2.85], o: SHOP(2)},
          {s: 46.55, w: 0.90, y: [0.20, 2.85], o: DOOR(C.red)},
          ...[R1, R2].map(y => ({s: 44.55, w: 2.05, y, o: SASH(2)})),
          {s: 44.55, w: 1.85, y: [10.25, 11.75], o: SASH(2)},
        ],
      },
      // Vijzelstraat 133: 5-bay brown brick with left neck gable & dark shopfront (s 47.37..54.20)
      {
        s: [47.37, 54.20],
        bands: [[2.95, C.charcoal], [99, C.brick]],
        wins: [
          {s: 48.95, w: 2.45, y: [0.20, 2.55], o: SHOP(2)},
          {s: 52.05, w: 2.45, y: [0.20, 2.55], o: SHOP(2)},
          {s: 53.65, w: 0.80, y: [0.20, 2.55], o: DOOR(C.red)},
          ...[48.10, 49.30, 50.45, 51.95, 53.35].flatMap(s => [
            {s, w: 0.85, y: [3.65, 6.05] as [number, number], o: SASH(2)},
            {s, w: 0.85, y: [6.65, 8.85] as [number, number], o: SASH(2)},
          ]),
          {s: 49.30, w: 1.15, y: [9.55, 10.95], o: SASH(2)},
        ],
      },
      // Vijzelstraat 137: dark charcoal corner building with cream shopfront (s 54.20..60.25)
      {
        s: [54.20, 60.25],
        bands: [[3.15, C.stone], [99, C.charcoal]],
        wins: [
          {s: 56.15, w: 2.15, y: [0.25, 2.75], o: SHOP(2)},
          {s: 58.65, w: 2.15, y: [0.25, 2.75], o: SHOP(2)},
          ...[55.95, 58.55].flatMap(s => [
            {s, w: 1.25, y: [3.85, 6.45] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [7.25, 9.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      const bandBox = (s0: number, s1: number, y0: number, y1: number, dFront: number, col: typeof C[keyof typeof C]) =>
        slab(tools, F.f, (s0 + s1) / 2, y0, s1 - s0, y1 - y0, dFront + 0.42, col, -0.42);
      // Kerkstraat 240-H klokgevel crest & hoist (dOff = -0.44m)
      slab(tools, F.f, 2.92 - 1.71, 9.20, 0.48, 1.60, 0.72, C.stone, -0.50);
      slab(tools, F.f, 2.92 + 1.71, 9.20, 0.48, 1.60, 0.72, C.stone, -0.50);
      slab(tools, F.f, 2.92, 11.60, 1.60, 0.52, 0.72, C.stone, -0.50);
      slab(tools, F.f, 2.92, 12.15, 0.16, 0.16, 1.35, C.walnut, -0.50);
      // #115-1 broad overhanging white eaves & cream horizontal window bands (dOff = -0.29m)
      for (const y of [4.25, 7.35, 10.45, 13.55]) bandBox(5.95, 17.95, y, y + 0.25, 0.12, C.stone);
      bandBox(5.85, 18.03, 16.95, 17.85, 0.35, C.stone);
      // #121A house 1 red brick arches & pierced parapet (dOff = -0.15m)
      for (const y of [6.55, 9.65, 12.45]) bandBox(18.10, 22.80, y, y + 0.22, 0.08, C.red);
      bandBox(18.03, 22.89, 13.10, 13.75, 0.22, C.stone);
      slab(tools, F.f, 20.45, 13.79, 0.16, 0.16, 1.25, C.walnut, -0.35);
      // #121A house 2 stepped gable coping & hoist (dOff = -0.05..+0.07)
      slab(tools, F.f, 25.30 - 1.89, 12.80, 0.48, 1.56, 0.56, C.stone, -0.22);
      slab(tools, F.f, 25.30 + 1.89, 12.80, 0.48, 1.56, 0.56, C.stone, -0.22);
      slab(tools, F.f, 25.30, 15.15, 1.60, 0.52, 0.56, C.stone, -0.22);
      slab(tools, F.f, 25.30, 15.70, 0.16, 0.16, 1.15, C.walnut, -0.22);
      // #121A house 3 cornice & dormer (dOff = +0.07)
      bandBox(27.82, 32.49, 11.95, 12.85, 0.44, C.stone);
      // #121A house 4 plaque, bracketed cornice & dormer hoist (dOff = +0.13)
      slab(tools, F.f, 35.15, 3.40, 0.75, 0.55, 0.55, C.stone, -0.25);
      bandBox(32.49, 37.80, 12.70, 13.65, 0.46, C.stone);
      slab(tools, F.f, 35.15, 13.69, 0.16, 0.16, 1.15, C.walnut, -0.25);
      // #121A house 5 deep white cornice & curved crest (dOff = +0.21)
      bandBox(37.80, 42.85, 15.10, 16.05, 0.50, C.stone);
      slab(tools, F.f, 40.30, 16.05, 1.85, 0.65, 0.52, C.stone, -0.10);
      // #121A house 6 canted 2-storey projecting erker base plinth (3DBAG already models the +0.88m projecting bay)
      slab(tools, F.f, 44.15, 3.55, 2.15, 0.24, 1.05, C.plinth, -0.12);
      // #133 neck gable & hoist beam (dOff = +0.35m)
      slab(tools, F.f, 49.30 - 1.53, 9.45, 0.48, 1.48, 0.65, C.stone, -0.05);
      slab(tools, F.f, 49.30 + 1.53, 9.45, 0.48, 1.48, 0.65, C.stone, -0.05);
      slab(tools, F.f, 49.30, 11.65, 1.60, 0.52, 0.65, C.stone, -0.05);
      slab(tools, F.f, 49.30, 12.20, 0.16, 0.16, 1.35, C.walnut, -0.05);
      bandBox(50.85, 54.20, 9.25, 9.75, 0.52, C.stone);
      // #137 white dentil cornice & keystones (dOff = +0.48m)
      bandBox(54.20, 60.25, 10.25, 11.15, 0.68, C.stone);
      for (const s of [55.95, 58.55]) for (const y of [6.55, 9.65]) slab(tools, F.f, s, y, 0.26, 0.35, 0.64, C.stone, -0.05);
    },
  };

  const fNorth: Front = {
    tag: 'w03-13',
    a: [22.60, 3.62],
    b: [-6.53, -3.10],
    n: norm2(0.2250, -0.9744),
    ownEdge: true,
    segs: [
      // #115-1 east charcoal wing (s 0..3.58)
      {
        s: [0, 3.58],
        bands: [[3.15, C.stone], [99, C.charcoal]],
        wins: [
          {s: 1.15, w: 0.90, y: [0.20, 2.75], o: DOOR(C.dark)},
          {s: 2.55, w: 1.05, y: [0.35, 2.65], o: SASH(2)},
          ...[1.35, 2.75].flatMap(s => [R1, R2].map(y => ({s, w: 1.00, y, o: SASH(2)}))),
        ],
      },
      // White-plastered Kerkstraat 244 (s 3.58..10.34)
      {
        s: [3.58, 10.34],
        bands: [[1.15, C.plinth], [99, C.stone]],
        wins: [
          {s: 4.75, w: 1.05, y: [1.30, 3.15], o: SASH(2)},
          {s: 6.95, w: 1.05, y: [1.30, 3.15], o: SASH(2)},
          {s: 9.25, w: 1.00, y: [0.25, 3.15], o: DOOR(C.dark)},
          ...[4.75, 6.95, 9.25].flatMap(s => [
            {s, w: 1.05, y: [3.95, 6.45] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.25, 9.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // Dark charcoal Kerkstraat 240-H row (s 10.34..29.89)
      {
        s: [10.34, 29.89],
        bands: [[99, C.charcoal]],
        wins: [
          {s: 11.45, w: 1.05, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 13.65, w: 1.05, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 16.45, w: 1.15, y: [0.95, 3.15], o: SASH(2)},
          {s: 18.85, w: 1.15, y: [0.95, 3.15], o: SASH(2)},
          {s: 24.85, w: 5.15, y: [0.25, 2.85], o: SHOP(4)},
          ...[11.45, 13.65, 16.45, 18.85, 22.85, 25.35, 27.65].map(s => ({s, w: 1.15, y: [4.25, 6.65] as [number, number], o: SASH(2)})),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 3.58, 10.34, 9.85, 10.55, C.stone, 5, 9.75);
      drawCornice(tools, F, 10.34, 29.89, 7.25, 7.85, C.stone, 0);
      slab(tools, F.f, 24.85, 3.10, 5.45, 0.45, 0.35, C.walnut, 0.0);
    },
  };

  const fSouth: Front = {
    tag: 'w04-193',
    a: [-18.24, 56.03],
    b: [11.82, 62.83],
    n: norm2(-0.2209, 0.9753),
    ownEdge: true,
    segs: [
      // Vijzelstraat 137 south return (s 0..18.29)
      {
        s: [0, 18.29],
        bands: [[3.15, C.stone], [99, C.charcoal]],
        wins: [
          {s: 2.15, w: 2.45, y: [0.25, 2.75], o: SHOP(2)},
          {s: 5.55, w: 1.25, y: [0.25, 2.75], o: DOOR(C.dark)},
          {s: 9.25, w: 1.15, y: [0.45, 2.75], o: SASH(2)},
          {s: 12.65, w: 1.15, y: [0.45, 2.75], o: SASH(2)},
          {s: 15.85, w: 1.15, y: [0.45, 2.75], o: SASH(2)},
          ...[2.05, 5.35, 9.25, 12.65, 15.85].flatMap(s => [
            {s, w: 1.15, y: [3.85, 6.45] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.25, 9.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // Prinsengracht 959A (#959-961 twin halsgevels, s 18.29..30.82)
      {
        s: [18.29, 30.82],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: [
          // #959 left house
          {s: 19.25, w: 0.95, y: [1.45, 3.95], o: DOOR(C.dark)},
          {s: 21.15, w: 1.05, y: [1.45, 3.95], o: SASH(2)},
          {s: 23.05, w: 1.05, y: [1.45, 3.95], o: SASH(2)},
          ...[19.25, 21.15, 23.05].flatMap(s => [
            {s, w: 1.05, y: [4.55, 6.85] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.45, 9.45] as [number, number], o: SASH(2)},
          ]),
          {s: 21.15, w: 1.25, y: [10.05, 11.15], o: SASH(2)},
          {s: 21.15, w: 0.95, y: [11.65, 12.65], o: SASH(2)},
          // #961 right house
          {s: 25.75, w: 1.05, y: [1.45, 3.95], o: SASH(2)},
          {s: 27.65, w: 1.05, y: [1.45, 3.95], o: SASH(2)},
          {s: 29.75, w: 0.95, y: [1.45, 3.95], o: DOOR(C.dark)},
          ...[25.75, 27.65, 29.75].flatMap(s => [
            {s, w: 1.05, y: [4.55, 6.85] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.45, 9.45] as [number, number], o: SASH(2)},
          ]),
          {s: 27.65, w: 1.25, y: [10.05, 11.15], o: SASH(2)},
          {s: 27.65, w: 0.95, y: [11.65, 12.65], o: SASH(2)},
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0, 18.29, 10.25, 11.15, C.stone, 12);
      for (const s of [2.05, 5.35, 9.25, 12.65, 15.85]) for (const y of [6.55, 9.65]) slab(tools, F.f, s, y, 0.24, 0.35, 0.14, C.stone, 0.0);
      drawStoop(tools, F, 19.25, 1.85, 1.25, 1.35);
      drawStoop(tools, F, 29.75, 1.85, 1.25, 1.35);
      slab(tools, F.f, 24.45, 4.15, 0.75, 0.75, 0.18, C.stone, 0.0);
      drawGableTrim(tools, F, 21.15, 10.15, 3.40, 13.55, C.stone, false);
      drawGableTrim(tools, F, 27.65, 10.15, 3.40, 13.55, C.stone, true);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w, 3.2, 2.8);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: [4.25, 6.45], pitch: 2.8, w: 1.05, o: SASH(2)}];
    if (w.yt > 9.8) rows.push({y: [7.25, 9.25], pitch: 2.8, w: 1.00, o: SASH(2)});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fWest, fNorth, fSouth],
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
