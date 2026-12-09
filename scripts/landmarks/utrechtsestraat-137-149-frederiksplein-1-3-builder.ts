import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './utrechtsestraat-137-149-frederiksplein-1-3-footprints.json';
import {
  bayRow,
  C,
  defaultCanalZone,
  DOOR,
  drawAwningAt,
  drawBalconyAt,
  drawCorniceAt,
  drawGableTrimAt,
  drawOrielAt,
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
 * Utrechtsestraat 137-149 / Frederiksplein 1-3 + Utrechtsedwarsstraat 76A-88 (12 pands):
 * - Utrechtsestraat #137-#149: cream-pilaster #137 (RM 5833) & #139 under awnings, dark stepped #141 (RM 5834),
 *   red-brick stepped gable #143 with white speklagen, dark charcoal #145-147, brown brick #149 with 1st-floor oriel & balcony
 * - Frederiksplein 1-3 (1971): left warm-brown brick grid block with penthouse dormers + right white-concrete pilaster & curtain grid over Albert Heijn
 * - Utrechtsedwarsstraat #76A-#88: twin brown-brick spout gables #78/#80 (RM 5811/5812), neck gable #84 (RM 5813) with stoop, 1993 cream-brick stair tower #86-88.
 */
export function buildUtrechtsestraat137149Frederiksplein13(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);
  const RG_ST: [number, number] = [0.40, 2.85];
  const RG_STOOP: [number, number] = [1.35, 3.75];

  const fUtrecht: Front = {
    tag: 'w02-256',
    a: [-4.4, -1.19],
    b: [6.16, 42.27],
    n: norm2(-0.9717, 0.2362),
    ownEdge: true,
    segs: [
      // #137 (p0, s 0..6.62, yt=13.93/11.86)
      {
        s: [0, 6.62],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: shopBay(0, 6.62, [R1, R2], {nUpper: 3, shopY: [0.25, 2.95], shopCols: 3, winW: 1.05}),
      },
      // #139 (p1, s 6.62..12.92, yt=14.20)
      {
        s: [6.62, 12.92],
        bands: [[3.35, C.walnut], [99, C.brick]],
        wins: shopBay(6.62, 12.92, [R1, R2, R3], {nUpper: 3, shopY: [0.25, 2.95], shopCols: 3, winW: 1.00}),
      },
      // #141 (p2, s 12.92..19.31, step=6.15, yt=11.82/10.78)
      {
        s: [12.92, 19.31],
        bands: [[3.35, C.stone], [99, C.charcoal]],
        wins: [
          {s: 16.10, w: 4.90, y: [0.25, 3.00], o: SHOP(4)},
          {s: 14.30, w: 1.15, y: [3.95, 5.75], o: SASH(2)},
          {s: 16.10, w: 1.15, y: [3.95, 5.75], o: SASH(2)},
          {s: 17.90, w: 1.15, y: [3.95, 5.75], o: SASH(2)},
          {s: 16.10, w: 2.20, y: [7.15, 8.95], o: RIBBON(3, 1)},
        ],
      },
      // #143 (p3, s 19.31..23.47, step=13.44, yt=16.72): red brick with white speklagen & 3-tier step gable
      {
        s: [19.31, 23.47],
        bands: [[3.25, C.charcoal], [99, C.red]],
        wins: [
          ...shopBay(19.31, 23.47, [R1, R2, R3], {nUpper: 2, shopY: [0.20, 2.85], shopCols: 3, winW: 1.05}),
          {s: 21.39, w: 1.10, y: [13.55, 14.75], o: SASH(2)},
        ],
      },
      // #145-147 (p4, s 23.47..31.80, yt=13.70/12.28): dark charcoal Moooi house
      {
        s: [23.47, 31.80],
        bands: [[3.35, C.charcoal], [99, C.charcoal]],
        wins: shopBay(23.47, 30.80, [R1, R2], {nUpper: 3, shopY: [0.25, 2.95], shopCols: 4, winW: 1.25}),
      },
      // #149 (p5, s 31.80..38.15, step=10.07, yt=15.57): Boekhandel + projecting 1st-fl oriel + balcony + gable
      {
        s: [31.80, 38.15],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [
          ...shopBay(31.80, 38.15, [R2], {nUpper: 3, shopY: [0.25, 2.95], shopCols: 4, winW: 1.15}),
          {s: 32.85, w: 1.05, y: R1, o: SASH(2)},
          {s: 37.10, w: 1.05, y: R1, o: SASH(2)},
          {s: 34.97, w: 1.65, y: [10.45, 12.25], o: RIBBON(2, 1)},
        ],
      },
      // Frederiksplein 1 corner return on Utrechtsestraat (p6, s 38.15..44.72, yt=12.27..15.02)
      {
        s: [38.15, 44.72],
        bands: [[3.15, C.charcoal], [99, C.brick]],
        wins: bayRow(38.15, 44.72, 3, [[0.35, 2.75], [3.85, 5.95], [6.85, 8.95], [9.85, 11.75]], {
          doorIdx: 0,
          yGroundDoor: [0.15, 2.85],
          winW: 1.25,
          sashCols: 1,
        }),
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fUtrecht);
      // #137-#139 awnings + top cornices
      drawAwningAt(tools, F, 4.80, 2.95, 7.20, 0.90, C.charcoal, fl(4.80));
      drawCorniceAt(tools, F, 0.15, 6.50, 11.20, 11.78, C.stone, 4, undefined, fl(3.3));
      drawCorniceAt(tools, F, 6.70, 12.82, 13.35, 14.05, C.stone, 4, undefined, fl(9.75));
      // #141 stepped gable trim
      drawStepGableAt(tools, F, 16.10, 9.55, 4.40, 11.65, C.stone, 3, fl(16.10));
      // #143 white speklagen + stepped gable
      drawSpeklagenAt(tools, F, 19.45, 23.35, [4.05, 6.85, 9.95, 12.95], C.stone, fl(21.39));
      drawStepGableAt(tools, F, 21.39, 13.45, 3.60, 16.45, C.stone, 3, fl(21.39));
      // #145-147 thick white console cornice
      drawCorniceAt(tools, F, 23.55, 30.80, 12.85, 13.60, C.stone, 5, undefined, fl(27.2));
      // #149 projecting 1st-fl box oriel + R2 balcony + pointed gable coping
      drawOrielAt(tools, F, 34.97, 3.80, 6.45, 2.05, 0.72, C.stone, C.frame, fl(34.97));
      drawBalconyAt(tools, F, 34.97, 6.55, 2.25, 0.75, C.stone, C.charcoal, fl(34.97));
      drawGableTrimAt(tools, F, 34.97, 10.15, 4.80, 15.25, C.stone, false, fl(34.97));
      // Frederiksplein 1 corner concrete cornice
      drawCorniceAt(tools, F, 38.20, 44.65, 11.95, 12.25, C.plinth, 0, undefined, fl(41.4));
    },
  };

  const fDwars: Front = {
    tag: 'w03-344',
    a: [31.68, -11.59],
    b: [-4.38, -1.25],
    n: norm2(-0.2756, -0.9613),
    ownEdge: true,
    segs: [
      // #88 (p11, s 0..6.24, yt=12.53): 1993 cream brick with central 4-storey glazed stair tower
      {
        s: [0, 6.24],
        bands: [[1.15, C.brick], [99, C.stone]],
        wins: [
          {s: 3.12, w: 2.35, y: [1.35, 3.45], o: RIBBON(3, 1)},
          {s: 3.12, w: 2.35, y: [3.85, 6.25], o: RIBBON(3, 1)},
          {s: 3.12, w: 2.35, y: [6.75, 9.05], o: RIBBON(3, 1)},
          {s: 3.12, w: 2.35, y: [9.55, 11.85], o: RIBBON(3, 1)},
          {s: 5.15, w: 0.95, y: [0.15, 2.65], o: DOOR(C.plinth)},
        ],
      },
      // #86 (p11, s 6.24..12.81, yt=10.33): shopfront + cream brick upper floors
      {
        s: [6.24, 12.81],
        bands: [[3.15, C.stone], [99, C.stone]],
        wins: shopBay(6.24, 12.81, [[4.10, 6.20], [7.15, 9.25]], {nUpper: 3, shopY: [0.20, 2.75], shopCols: 3, winW: 1.05}),
      },
      // #84 (p10-p9, s 12.81..17.25, step=8.06, yt=11.64): RM 5813 sandstone neck gable + stoop
      {
        s: [12.81, 17.25],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          ...bayRow(12.81, 17.25, 2, [RG_STOOP, [4.35, 6.45]], {doorIdx: 0, yGroundDoor: [1.30, 3.75], winW: 1.05}),
          {s: 15.03, w: 1.05, y: [7.65, 9.35], o: SASH(2)},
        ],
      },
      // #80 (p8, s 17.25..21.90, step=8.46, yt=12.88): RM 5812 triangular spout gable
      {
        s: [17.25, 21.90],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          ...bayRow(17.25, 21.90, 2, [RG_ST, [4.25, 6.45], [7.25, 9.05]], {doorIdx: 0, yGroundDoor: [0.20, 2.75], winW: 1.05}),
          {s: 19.58, w: 1.50, y: [9.45, 10.75], o: RIBBON(3, 1)},
        ],
      },
      // #78 (p7, s 21.90..26.48, step=9.38, yt=12.92): RM 5811 triangular spout gable twin
      {
        s: [21.90, 26.48],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          ...bayRow(21.90, 26.48, 2, [RG_ST, [4.25, 6.45], [7.25, 9.05]], {doorIdx: 0, yGroundDoor: [0.20, 2.75], winW: 1.05}),
          {s: 24.19, w: 1.50, y: [9.45, 10.75], o: RIBBON(3, 1)},
        ],
      },
      // #76A (p0, s 26.48..37.51, yt=10.18): side wrap of Utrechtsestraat 137 corner
      {
        s: [26.48, 37.51],
        bands: [[3.25, C.walnut], [99, C.brick]],
        wins: [
          ...shopBay(26.48, 32.00, [[4.10, 6.25], [7.15, 9.25]], {nUpper: 3, shopY: [0.25, 2.85], shopCols: 3, winW: 1.05}),
          ...shopBay(32.00, 37.51, [[4.10, 6.25], [7.15, 9.25]], {nUpper: 3, shopY: [0.25, 2.85], shopCols: 3, winW: 1.05}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fDwars);
      // #88 roof pergola overhang
      drawCorniceAt(tools, F, 0.15, 6.10, 12.15, 12.50, C.plinth, 0, undefined, fl(3.12));
      drawCorniceAt(tools, F, 6.30, 12.70, 9.95, 10.30, C.stone, 0, undefined, fl(9.5));
      // #84 stoop + sandstone neck gable
      drawStoopAt(tools, F, 13.85, 1.85, 1.20, 1.25, true, fl(13.85));
      drawGableTrimAt(tools, F, 15.03, 8.10, 3.30, 11.50, C.stone, true, fl(15.03));
      // #80 & #78 spout gable trims
      drawGableTrimAt(tools, F, 19.58, 8.50, 3.80, 12.75, C.stone, false, fl(19.58));
      drawGableTrimAt(tools, F, 24.19, 9.40, 3.80, 12.80, C.stone, false, fl(24.19));
      // #76A cornice
      drawCorniceAt(tools, F, 26.55, 37.45, 9.65, 10.15, C.stone, 5, undefined, fl(32.0));
    },
  };

  const fFred: Front = {
    tag: 'w01-162',
    a: [6.13, 42.28],
    b: [54.26, 27.03],
    n: norm2(0.3019, 0.9533),
    ownEdge: true,
    segs: [
      // Frederiksplein 1 left brick block (p6, s 0..22.87, yt=15.03)
      {
        s: [0, 22.87],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [
          ...shopBay(0.5, 22.4, [[4.10, 6.45], [7.45, 9.85], [10.85, 13.25]], {
            nUpper: 8,
            shopY: [0.25, 2.95],
            shopCols: 8,
            winW: 1.55,
            upperOpts: SASH(1),
          }),
        ],
      },
      // Frederiksplein 3 white-concrete pilaster curtain wing over Albert Heijn (p6, s 22.87..44.44, yt=18.23)
      {
        s: [22.87, 44.44],
        bands: [[3.45, C.charcoal], [99, C.stone]],
        wins: [
          {s: 33.65, w: 19.50, y: [0.25, 3.05], o: SHOP(10, C.frame)},
          ...[25.25, 29.15, 33.05, 36.95, 40.85].flatMap(sc => [
            {s: sc - 0.65, w: 1.45, y: [4.05, 6.75] as [number, number], o: RIBBON(1, 1)},
            {s: sc + 0.90, w: 0.95, y: [4.05, 6.75] as [number, number], o: SASH(1)},
            {s: sc - 0.65, w: 1.45, y: [7.25, 9.95] as [number, number], o: RIBBON(1, 1)},
            {s: sc + 0.90, w: 0.95, y: [7.25, 9.95] as [number, number], o: SASH(1)},
            {s: sc - 0.65, w: 1.45, y: [10.45, 13.15] as [number, number], o: RIBBON(1, 1)},
            {s: sc + 0.90, w: 0.95, y: [10.45, 13.15] as [number, number], o: SASH(1)},
            {s: sc - 0.65, w: 1.45, y: [13.65, 16.35] as [number, number], o: RIBBON(1, 1)},
            {s: sc + 0.90, w: 0.95, y: [13.65, 16.35] as [number, number], o: SASH(1)},
          ]),
        ],
      },
      // Right service / stair end (p6, s 44.44..50.50, yt=14.99)
      {
        s: [44.44, 50.50],
        bands: [[3.45, C.charcoal], [99, C.brick]],
        wins: [
          {s: 47.45, w: 3.60, y: [0.15, 2.95], o: DOOR(C.plinth)},
          ...[4.25, 7.45, 10.65].map(y0 => ({
            s: 47.45,
            w: 1.55,
            y: [y0, y0 + 2.15] as [number, number],
            o: SASH(1),
          })),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fFred);
      drawCorniceAt(tools, F, 0.20, 22.80, 14.35, 14.90, C.plinth, 0, undefined, fl(11.4));
      // Vertical concrete pilaster fins across Frederiksplein 3 wing
      for (const sFin of [23.35, 27.25, 31.15, 35.05, 38.95, 42.85]) {
        slab(tools, F.f, sFin, 3.45, 0.36, 14.55, 0.42, C.stone, fl(sFin) - 0.08);
      }
      drawAwningAt(tools, F, 36.6, 3.20, 22.5, 0.95, C.plinth, fl(36.6));
    },
  };

  const fFlank: Front = {
    tag: 'w05-164',
    a: [54.49, 26.96],
    b: [46.48, 0.14],
    n: norm2(0.9582, -0.2860),
    ownEdge: true,
    segs: [
      {
        s: [0, 14.13],
        bands: [[3.45, C.charcoal], [99, C.brick]],
        wins: bayRow(0.5, 13.6, 4, [[0.35, 2.75], [4.10, 6.45], [7.45, 9.85], [10.85, 13.25]], {
          doorIdx: 0,
          yGroundDoor: [0.15, 2.85],
          winW: 1.35,
          sashCols: 1,
        }),
      },
      {
        s: [14.13, 27.99],
        bands: [[99, C.charcoal]],
        wins: [],
      },
    ],
    extra: (tools, F) => {
      drawCorniceAt(tools, F, 0.20, 14.00, 14.45, 14.95, C.plinth);
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fUtrecht, fDwars, fFred, fFlank],
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 14.2,
    setbackColour: C.plinth,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
