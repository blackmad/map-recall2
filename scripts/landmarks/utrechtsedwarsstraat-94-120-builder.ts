import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './utrechtsedwarsstraat-94-120-footprints.json';
import {
  bayRow,
  C,
  defaultCanalZone,
  DOOR,
  drawBalconyAt,
  drawCorniceAt,
  drawGableTrimAt,
  drawStoopAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  RIBBON,
  SASH,
  SHOP,
  type MultiPandSrc,
} from './ag01-east-kit';

/**
 * Utrechtsedwarsstraat 94-120 (11 pands):
 * - #120 (p10): 4-storey brown-brick house with central staggered stairwell windows & flanking wide sashes
 * - #118 (p9, RM 5817): low 2-storey brown-brick house with white cornice & dakkapel dormer
 * - #116-#114 (p8-p7): paired 4-storey brown-brick houses with cornices & hoist beams
 * - #112-#110 (p6-p5): spout gable #112 and brown-brick #110 (RM 5816)
 * - #108-#106 (p4-p3, RM 5815/5814): low stoop house #108 and sandstone bell-gable #106 with stoop
 * - #104 (p2): 4-storey brown brick with deep bracketed white cornice & hoist
 * - #102 (p1, G212059): red-brick facade with 3-storey central French-door balconies
 * - #94-#100 (p0, 1992): brown-plinth and cream-stone apartment terrace with regular bays & roof overhang.
 */
export function buildUtrechtsedwarsstraat94120(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);
  const RG_ST: [number, number] = [0.40, 2.85];
  const RG_STOOP: [number, number] = [1.25, 3.65];

  const fDwars: Front = {
    tag: 'w01-343',
    a: [55.22, -23.63],
    b: [-11.01, -3.33],
    n: norm2(-0.2931, -0.9561),
    ownEdge: true,
    segs: [
      // #120 (p10, s 0..8.62, yt=12.27/15.01): 4-storey brown brick with central stair tower
      {
        s: [0, 8.62],
        bands: [[3.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 1.50, w: 1.80, y: [0.25, 2.75], o: SHOP(2, C.charcoal)},
          {s: 4.30, w: 1.05, y: [0.15, 2.65], o: DOOR(C.walnut)},
          {s: 7.10, w: 1.80, y: [0.25, 2.75], o: SHOP(2, C.charcoal)},
          ...[1.50, 7.10].flatMap(s => [
            {s, w: 1.65, y: R1, o: RIBBON(2, 1)},
            {s, w: 1.65, y: R2, o: RIBBON(2, 1)},
            {s, w: 1.65, y: R3, o: RIBBON(2, 1)},
          ]),
          ...[3.55, 5.05].flatMap((s, k) => [
            {s, w: 0.55, y: [4.05 + k * 0.6, 5.15 + k * 0.6] as [number, number], o: SASH(1)},
            {s, w: 0.55, y: [6.85 + k * 0.6, 7.95 + k * 0.6] as [number, number], o: SASH(1)},
            {s, w: 0.55, y: [9.65 + k * 0.6, 10.75 + k * 0.6] as [number, number], o: SASH(1)},
          ]),
        ],
      },
      // #118 (p9, s 8.62..12.53, yt=8.88/7.29): RM 5817 low 2-storey house
      {
        s: [8.62, 12.53],
        bands: [[99, C.brick]],
        wins: bayRow(8.62, 12.53, 2, [RG_ST, [4.25, 6.25]], {doorIdx: 0, yGroundDoor: [0.20, 2.75], winW: 1.05}),
      },
      // #116 (p8, s 12.53..17.21, yt=13.04)
      {
        s: [12.53, 17.21],
        bands: [[99, C.brick]],
        wins: bayRow(12.53, 17.21, 2, [RG_ST, R1, R2, R3], {doorIdx: 0, yGroundDoor: [0.20, 2.75], winW: 1.15}),
      },
      // #114 (p7, s 17.21..21.70, yt=13.15)
      {
        s: [17.21, 21.70],
        bands: [[99, C.brick]],
        wins: bayRow(17.21, 21.70, 2, [RG_ST, R1, R2, R3], {doorIdx: 1, yGroundDoor: [0.20, 2.75], winW: 1.15}),
      },
      // #112 (p6, s 21.70..27.02, step=10.55, yt=13.17)
      {
        s: [21.70, 27.02],
        bands: [[99, C.brick]],
        wins: bayRow(21.70, 27.02, 2, [RG_ST, R1, R2, [10.45, 11.75]], {doorIdx: 0, yGroundDoor: [0.20, 2.75], winW: 1.10}),
      },
      // #110 (p5, s 27.02..32.31, yt=11.77/13.74): RM 5816
      {
        s: [27.02, 32.31],
        bands: [[99, C.brick]],
        wins: bayRow(27.02, 32.31, 3, [RG_ST, R1, R2], {doorIdx: 1, yGroundDoor: [0.20, 2.75], winW: 0.95}),
      },
      // #108 (p4, s 32.31..37.53, yt=7.27): RM 5815 low stoop house
      {
        s: [32.31, 37.53],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: bayRow(32.31, 37.53, 2, [RG_STOOP, [4.25, 6.25]], {doorIdx: 0, yGroundDoor: [1.20, 3.65], winW: 1.15}),
      },
      // #106 (p3, s 37.53..42.13, step=8.65, yt=11.56): RM 5814 sandstone bell gable + stoop
      {
        s: [37.53, 42.13],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          ...bayRow(37.53, 42.13, 2, [RG_STOOP, [4.35, 6.45]], {doorIdx: 1, yGroundDoor: [1.20, 3.65], winW: 1.10}),
          {s: 39.83, w: 1.25, y: [7.45, 9.25], o: SASH(2)},
        ],
      },
      // #104 (p2, s 42.13..46.74, step=12.47, yt=13.09): wide horizontal 2-pane bays + white cornice
      {
        s: [42.13, 46.74],
        bands: [[99, C.brick]],
        wins: bayRow(42.13, 46.74, 2, [RG_ST, R1, R2, [10.15, 11.75]], {doorIdx: 0, yGroundDoor: [0.20, 2.75], winW: 1.35}),
      },
      // #102 (p1, s 46.74..51.53, yt=13.12): G212059 red-brick central French-door balcony stack
      {
        s: [46.74, 51.53],
        bands: [[3.15, C.stone], [99, C.red]],
        wins: [
          {s: 49.14, w: 3.40, y: [0.25, 2.85], o: SHOP(3, C.charcoal)},
          ...[R1, R2, R3].flatMap(y => [
            {s: 47.65, w: 0.72, y, o: SASH(1)},
            {s: 49.14, w: 1.15, y, o: DOOR(C.frame)},
            {s: 50.62, w: 0.72, y, o: SASH(1)},
          ]),
        ],
      },
      // #94-#100 (p0, s 51.53..69.27, yt=8.61/10.49): 1992 brown plinth & cream-stone terrace
      {
        s: [51.53, 69.27],
        bands: [[2.95, C.brick], [99, C.stone]],
        wins: [
          ...bayRow(51.53, 69.27, 6, [[0.20, 2.55], [3.65, 5.75], [6.25, 8.15]], {
            doorIdx: [1, 3, 5],
            yGroundDoor: [0.15, 2.65],
            winW: 1.35,
            sashO: RIBBON(2, 1),
          }),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fDwars);
      drawCorniceAt(tools, F, 0.15, 8.55, 11.95, 12.35, C.plinth, 0, undefined, fl(4.30));
      drawCorniceAt(tools, F, 8.70, 12.45, 6.85, 7.25, C.stone, 0, undefined, fl(10.5));
      drawCorniceAt(tools, F, 12.60, 17.15, 12.25, 12.95, C.stone, 3, 14.87, fl(14.87));
      drawCorniceAt(tools, F, 17.28, 21.62, 12.35, 13.05, C.stone, 3, 19.45, fl(19.45));
      drawGableTrimAt(tools, F, 24.36, 10.55, 3.60, 13.05, C.stone, false, fl(24.36));
      drawCorniceAt(tools, F, 27.10, 32.22, 11.05, 11.70, C.stone, 3, undefined, fl(29.66));
      drawStoopAt(tools, F, 34.10, 1.85, 1.15, 1.25, true, fl(34.10));
      drawCorniceAt(tools, F, 32.40, 37.45, 6.75, 7.20, C.stone, 0, undefined, fl(34.92));
      drawStoopAt(tools, F, 40.50, 1.85, 1.15, 1.25, true, fl(40.50));
      drawGableTrimAt(tools, F, 39.83, 8.65, 3.50, 11.45, C.stone, true, fl(39.83));
      drawCorniceAt(tools, F, 42.20, 46.65, 12.25, 12.95, C.stone, 4, 44.43, fl(44.43));
      // #102 three-storey central balcony stack
      for (const yB of [4.15, 7.25, 10.15]) {
        drawBalconyAt(tools, F, 49.14, yB, 1.55, 0.72, C.stone, C.frame, fl(49.14));
      }
      drawCorniceAt(tools, F, 46.80, 51.45, 12.55, 13.05, C.stone, 0, undefined, fl(49.14));
      // #94-#100 modern roof overhang
      drawCorniceAt(tools, F, 51.60, 69.20, 8.15, 8.55, C.plinth, 0, undefined, fl(60.4));
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fDwars],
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
