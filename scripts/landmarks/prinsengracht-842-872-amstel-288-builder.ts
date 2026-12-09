import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './prinsengracht-842-872-amstel-288-footprints.json';
import {
  bayRow,
  C,
  canalBays,
  defaultCanalZone,
  DOOR,
  drawBalconyAt,
  drawCorniceAt,
  drawOrielAt,
  drawPortalAt,
  drawSpeklagenAt,
  drawStepGableAt,
  drawStoopAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  R4,
  RIBBON,
  SASH,
  SHOP,
  shopBay,
  type MultiPandSrc,
} from './ag01-east-kit';

/**
 * Prinsengracht 842-872 & Amstel 288 (13 pands):
 * - Amstel 288 (p12, 1984): curved grey-brown brick corner apartment complex with projecting light-stone
 *   box bay oriels, arched attic gable parapets, red-brown window frames, and stone terrace plinth
 * - Prinsengracht 866-872 (p11-p10): twin grey-brown brick warehouse fronts with timber carriage doors
 * - #864-#862 (p9-p8, RM 4689/4691): dark charcoal 3-bay canal houses with white cornices & stoops
 * - #860 (p7, GM 208052): warm brown brick 1920 facade with twin ground portals, 1st-floor balcony & stepped crest
 * - #858-#848 (p6-p3, RM 4688/4684/4683): charcoal & brown brick canal houses with stoops & heavy cornices
 * - #846 (p2): brown brick house with wide ground makelaar shopfront
 * - #844-#842 (p1-p0, GM 208051): dark brick & brown brick houses with sandstone speklagen & stoops.
 */
export function buildPrinsengracht842872Amstel288(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);
  const RG_STOOP: [number, number] = [1.40, 3.85];
  const RG_ST: [number, number] = [0.40, 2.85];
  const RED_FRAME = SASH(2, undefined);
  const RED_WIN = {...RED_FRAME, frame: C.walnut};
  const RED_RIB = {...RIBBON(2, 1), frame: C.walnut};

  const fPrinsen: Front = {
    tag: 'w07-346',
    a: [88.24, -37.42],
    b: [-6.37, -9.89],
    n: norm2(-0.2794, -0.9602),
    ownEdge: true,
    segs: [
      // Amstel 288 Prinsengracht wing (p12, s 0..18.25, yt=19.45)
      {
        s: [0, 18.25],
        bands: [[1.30, C.plinth], [99, C.brick]],
        wins: [
          ...[1.35, 3.85, 6.45, 9.10, 11.75, 14.35, 16.90].flatMap(s => [
            {s, w: 1.45, y: [1.45, 3.75] as [number, number], o: RED_WIN},
            {s, w: 1.45, y: [4.45, 6.65] as [number, number], o: RED_WIN},
            {s, w: 1.45, y: [7.45, 9.65] as [number, number], o: RED_WIN},
            {s, w: 1.45, y: [10.45, 12.65] as [number, number], o: RED_WIN},
            {s, w: 1.45, y: [13.45, 15.55] as [number, number], o: RED_WIN},
          ]),
          ...[3.85, 14.35].map(s => ({s, w: 2.35, y: [16.35, 18.45] as [number, number], o: RED_RIB})),
        ],
      },
      // #866-872 warehouse (p11, s 18.30..24.90, yt=14.36)
      {
        s: [18.30, 24.90],
        bands: [[99, C.brick]],
        wins: [
          {s: 19.65, w: 1.00, y: [0.15, 2.75], o: DOOR(C.tile)},
          {s: 21.10, w: 1.00, y: [0.15, 2.75], o: DOOR(C.tile)},
          {s: 23.35, w: 2.35, y: [0.15, 2.75], o: SHOP(2, C.tile)},
          {s: 20.15, w: 2.15, y: [3.85, 6.45], o: RIBBON(3, 1)},
          {s: 23.25, w: 2.15, y: [3.85, 6.45], o: RIBBON(3, 1)},
          ...[20.15, 23.25].flatMap(s => [
            {s, w: 1.75, y: [7.35, 9.45] as [number, number], o: SASH(2)},
            {s, w: 1.75, y: [10.25, 12.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #868-870 warehouse (p10, s 24.89..30.95, yt=14.19)
      {
        s: [24.89, 30.95],
        bands: [[99, C.brick]],
        wins: [
          {s: 26.05, w: 0.95, y: [0.15, 2.75], o: DOOR(C.tile)},
          {s: 28.60, w: 2.35, y: [0.15, 2.75], o: SHOP(2, C.tile)},
          ...[26.15, 27.95, 29.75].flatMap(s => [
            {s, w: 1.15, y: [3.95, 6.35] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.25, 9.45] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [10.25, 12.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #864 (p9, s 30.95..37.27, step=12.02, yt=16.13)
      {
        s: [30.95, 37.27],
        bands: [[1.20, C.plinth], [99, C.charcoal]],
        wins: bayRow(30.95, 37.27, 3, [RG_ST, R1, R2], {doorIdx: 2, yGroundDoor: [0.20, 2.85], winW: 1.05}),
      },
      // #862 (p8, s 37.27..43.47, step=13.85, yt=18.37)
      {
        s: [37.27, 43.47],
        bands: [[3.45, C.stone], [99, C.charcoal]],
        wins: bayRow(37.27, 43.47, 3, [RG_STOOP, R1, R2, R3], {doorIdx: 0, yGroundDoor: [1.35, 3.85], winW: 1.05}),
      },
      // #860 (p7, s 43.47..50.00, yt=13.95): 1920 warm brown brick with arched doors & crest
      {
        s: [43.47, 50.00],
        bands: [[99, C.red]],
        wins: [
          {s: 45.35, w: 1.35, y: [0.15, 2.95], o: DOOR(C.walnut)},
          {s: 48.15, w: 1.35, y: [0.15, 2.95], o: DOOR(C.walnut)},
          ...[44.80, 46.75, 48.70].flatMap(s => [
            {s, w: 1.05, y: R1, o: SASH(2)},
            {s, w: 1.05, y: R2, o: SASH(2)},
            {s, w: 0.95, y: [10.25, 12.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #858 (p6, s 50.00..56.31, yt=16.21)
      {
        s: [50.00, 56.31],
        bands: [[1.35, C.plinth], [99, C.charcoal]],
        wins: bayRow(50.00, 56.31, 3, [RG_STOOP, R1, R2, R3], {doorIdx: 2, yGroundDoor: [1.35, 3.85], winW: 1.05}),
      },
      // #852 (p5, s 56.31..75.02, yt=17.29): 2-part warm brown brick row
      {
        s: [56.31, 75.02],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          ...canalBays(56.31, 62.15, 1.85, [RG_STOOP, R1, R2, R3], {doorIdx: 2, yGroundDoor: [1.35, 3.85], winW: 1.05}),
          ...canalBays(62.15, 75.02, 2.10, [RG_STOOP, R1, R2, R3], {doorIdx: 2, yGroundDoor: [1.35, 3.85], winW: 1.10}),
        ],
      },
      // #850 (p4, s 75.02..79.24, step=15.35, yt=16.02)
      {
        s: [75.02, 79.24],
        bands: [[1.35, C.plinth], [99, C.charcoal]],
        wins: bayRow(75.02, 79.24, 3, [RG_STOOP, R1, R2, R3], {doorIdx: 0, yGroundDoor: [1.35, 3.85], winW: 0.85}),
      },
      // #848 (p3, s 79.24..83.42, yt=13.29)
      {
        s: [79.24, 83.42],
        bands: [[1.35, C.plinth], [99, C.charcoal]],
        wins: bayRow(79.24, 83.42, 2, [RG_STOOP, R1, R2, [10.15, 11.75]], {doorIdx: 0, yGroundDoor: [1.35, 3.85], winW: 0.95}),
      },
      // #846 (p2, s 83.42..87.67, yt=16.01): brown brick with wide ground makelaar shopfront
      {
        s: [83.42, 87.67],
        bands: [[3.55, C.stone], [99, C.brick]],
        wins: shopBay(83.42, 87.67, [R1, R2, R3], {nUpper: 2, shopY: [0.25, 3.05], shopCols: 3, winW: 1.15, upperOpts: SASH(3)}),
      },
      // #844 (p1, s 87.67..93.17, yt=16.30): dark brick with stone speklagen
      {
        s: [87.67, 93.17],
        bands: [[3.55, C.brick], [99, C.charcoal]],
        wins: bayRow(87.67, 93.17, 3, [RG_ST, R1, R2, R3], {doorIdx: 2, yGroundDoor: [0.20, 2.95], winW: 1.00}),
      },
      // #842 (p0, s 93.17..98.53, step=16.16, yt=17.30): 1910 brown brick with stoop & stone trim
      {
        s: [93.17, 98.53],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: bayRow(93.17, 98.53, 3, [RG_STOOP, R1, R2, R3], {doorIdx: 0, yGroundDoor: [1.35, 3.85], winW: 1.05}),
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fPrinsen);
      // Amstel 288 projecting light-stone box oriels & arched attic crest blocks
      drawOrielAt(tools, F, 6.45, 4.25, 13.05, 1.95, 0.72, C.plinth, C.frame, fl(6.45));
      drawOrielAt(tools, F, 11.75, 4.25, 13.05, 1.95, 0.72, C.plinth, C.frame, fl(11.75));
      slab(tools, F.f, 3.85, 18.85, 3.60, 0.55, 0.30, C.plinth, fl(3.85) - 0.06);
      slab(tools, F.f, 14.35, 18.85, 3.60, 0.55, 0.30, C.plinth, fl(14.35) - 0.06);
      // #866-#870 cornice
      drawCorniceAt(tools, F, 18.35, 30.85, 13.45, 14.05, C.stone, 6, undefined, fl(24.60));
      // #864, #862 stoops & cornices
      drawCorniceAt(tools, F, 31.05, 37.20, 11.45, 12.10, C.stone, 3, 34.10, fl(34.10));
      drawStoopAt(tools, F, 38.45, 2.0, 1.25, 1.30, true, fl(38.45));
      drawCorniceAt(tools, F, 37.35, 43.40, 13.15, 13.85, C.stone, 4, 40.37, fl(40.37));
      // #860 balcony & stepped crest
      drawBalconyAt(tools, F, 46.75, 7.10, 1.75, 0.65, C.stone, C.charcoal, fl(46.75));
      drawStepGableAt(tools, F, 46.75, 12.45, 4.20, 14.40, C.red, 3, fl(46.75));
      // #858 stoop + cornice
      drawStoopAt(tools, F, 54.90, 2.0, 1.25, 1.30, true, fl(54.90));
      drawCorniceAt(tools, F, 50.10, 56.20, 15.15, 15.95, C.stone, 4, 53.15, fl(53.15));
      // #852 portal + stoops + cornices
      drawStoopAt(tools, F, 68.50, 2.3, 1.25, 1.35, true, fl(68.50));
      drawPortalAt(tools, F, 68.50, 1.30, 3.95, 1.75, C.stone, fl(68.50));
      drawCorniceAt(tools, F, 56.40, 62.10, 14.65, 15.40, C.stone, 3, 59.23, fl(59.23));
      drawCorniceAt(tools, F, 62.20, 74.90, 16.05, 16.95, C.stone, 6, 68.50, fl(68.50));
      // #850, #848 stoops + cornices
      drawStoopAt(tools, F, 76.00, 1.7, 1.20, 1.25, true, fl(76.00));
      drawCorniceAt(tools, F, 75.10, 79.15, 14.55, 15.25, C.stone, 3, 77.13, fl(77.13));
      drawStoopAt(tools, F, 80.30, 1.7, 1.20, 1.25, true, fl(80.30));
      drawCorniceAt(tools, F, 79.30, 83.35, 12.45, 13.10, C.stone, 2, 81.33, fl(81.33));
      // #846 cornice
      drawCorniceAt(tools, F, 83.50, 87.60, 15.05, 15.80, C.stone, 3, undefined, fl(85.55));
      // #844, #842 speklagen, stoop & cornices
      drawSpeklagenAt(tools, F, 87.75, 93.10, [4.15, 7.05, 9.95, 12.85], C.stone, fl(90.42));
      drawCorniceAt(tools, F, 87.75, 93.10, 15.25, 16.05, C.stone, 4, 90.42, fl(90.42));
      drawStoopAt(tools, F, 94.30, 1.9, 1.25, 1.30, true, fl(94.30));
      drawSpeklagenAt(tools, F, 93.25, 98.45, [4.15, 7.05, 9.95, 12.85], C.stone, fl(95.85));
      drawCorniceAt(tools, F, 93.25, 98.45, 15.35, 16.15, C.stone, 4, 95.85, fl(95.85));
    },
  };

  // Amstel 288 East riverfront facade (Cluster 1: s 0..35.50, South->North)
  const fAmstel: Front = {
    tag: 'w06-73',
    a: [111.89, -5.22],
    b: [101.66, -39.22],
    n: norm2(0.9576, -0.2881),
    ownEdge: true,
    segs: [
      {
        s: [0, 35.50],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          // Main entrance at s=27.0
          {s: 27.00, w: 2.35, y: [0.15, 2.95], o: DOOR(C.dark)},
          ...[2.40, 5.20, 8.00, 11.20, 14.20, 17.50, 20.50, 23.80, 30.20, 33.40].flatMap(s => [
            ...(Math.abs(s - 27.0) > 1.8 ? [{s, w: 1.55, y: [1.45, 3.75] as [number, number], o: RED_WIN}] : []),
            {s, w: 1.55, y: [4.45, 6.65] as [number, number], o: RED_WIN},
            {s, w: 1.55, y: [7.45, 9.65] as [number, number], o: RED_WIN},
            {s, w: 1.55, y: [10.45, 12.65] as [number, number], o: RED_WIN},
            {s, w: 1.55, y: [13.45, 15.55] as [number, number], o: RED_WIN},
          ]),
          ...[5.20, 14.20, 27.00, 33.40].map(s => ({s, w: 2.30, y: [16.35, 18.45] as [number, number], o: RED_RIB})),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fAmstel);
      drawOrielAt(tools, F, 11.20, 4.25, 13.05, 1.95, 0.72, C.plinth, C.frame, fl(11.20));
      drawOrielAt(tools, F, 20.50, 4.25, 13.05, 1.95, 0.72, C.plinth, C.frame, fl(20.50));
      drawPortalAt(tools, F, 27.00, 0.15, 3.05, 2.55, C.plinth, fl(27.00));
      for (const s of [5.20, 14.20, 27.00, 33.40]) {
        slab(tools, F.f, s, 18.85, 3.40, 0.55, 0.30, C.plinth, fl(s) - 0.06);
      }
    },
  };

  // Amstel 288 South flank along Utrechtsedwarsstraat (Cluster 2: s 0..32.85, West->East)
  const fAmstelSouth: Front = {
    tag: 'w01-163',
    a: [81.67, 8.90],
    b: [113.12, -0.59],
    n: norm2(0.2891, 0.9573),
    ownEdge: true,
    segs: [
      {
        s: [0, 32.85],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: bayRow(0, 32.85, 11, [[1.45, 3.75], [4.45, 6.65], [7.45, 9.65], [10.45, 12.65], [13.45, 15.55]], {
          winW: 1.45,
          sashO: RED_WIN,
        }),
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fAmstelSouth);
      drawOrielAt(tools, F, 9.50, 4.25, 13.05, 1.95, 0.65, C.plinth, C.frame, fl(9.50));
      drawOrielAt(tools, F, 24.50, 4.25, 13.05, 1.95, 0.65, C.plinth, C.frame, fl(24.50));
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fPrinsen, fAmstel, fAmstelSouth],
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
