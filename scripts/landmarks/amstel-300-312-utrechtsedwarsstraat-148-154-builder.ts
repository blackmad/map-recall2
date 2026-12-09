import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './amstel-300-312-utrechtsedwarsstraat-148-154-footprints.json';
import {
  bayRow,
  C,
  defaultCanalZone,
  DOOR,
  drawAwningAt,
  drawBalconyAt,
  drawCorniceAt,
  drawGableTrimAt,
  drawSpeklagenAt,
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
 * Amstel 300-312 / Achtergracht 45-47 / Utrechtsedwarsstraat 148-168 (11 pands):
 * - Amstel riverfront (#312-#300): G205057 corner (red-brick pilasters & awnings), broad dark charcoal palazzo #312 with stoop,
 *   dark neck-gable #310 (RM 254), brown brick #308, charcoal #306 with double stone balconies, brick #300A, and cream #300 with 4 cantilevered balconies
 * - Achtergracht #45-#47: stone-lintelled brown brick #45 and 1940 G205057 #47 with central 3-tier balconies & peaked gable wing
 * - Utrechtsedwarsstraat #148-#168: cream balcony apartment corners, twin corniced brown brick #152-#154, and low red-door #150 (RM 5818).
 */
export function buildAmstel300312Utrechtsedwarsstraat148154(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);
  const RG_ST: [number, number] = [0.40, 2.85];
  const RG_STOOP: [number, number] = [1.25, 3.65];

  const fDwars: Front = {
    tag: 'w01-343',
    a: [4.01, -7.61],
    b: [-44.12, 6.99],
    n: norm2(-0.2903, -0.9569),
    ownEdge: true,
    segs: [
      // #168 / Amstel 300 corner (p0, s 0..14.81, yt=16.38)
      {
        s: [0, 14.81],
        bands: [[99, C.stone]],
        wins: [
          ...bayRow(0.3, 11.4, 4, [[0.35, 2.55], [3.65, 5.75], [6.85, 8.95], [10.05, 12.15], [13.25, 15.25]], {winW: 1.45, sashO: RIBBON(2, 1)}),
          ...[0.35, 3.65, 6.85, 10.05, 13.25].map(y0 => ({
            s: 13.05,
            w: 1.50,
            y: [y0, y0 + 2.10] as [number, number],
            o: DOOR(C.plinth),
          })),
        ],
      },
      // Amstel 306 dwars wing (p1, s 14.81..29.32, yt=11.08..12.13)
      {
        s: [14.81, 29.32],
        bands: [[99, C.stone]],
        wins: [
          ...[16.45, 25.75].flatMap(sc => [
            {s: sc, w: 2.35, y: [0.35, 2.55] as [number, number], o: DOOR(C.charcoal)},
            {s: sc, w: 2.55, y: [3.45, 5.45] as [number, number], o: RIBBON(2, 1)},
            {s: sc, w: 2.55, y: [6.45, 8.25] as [number, number], o: RIBBON(2, 1)},
            {s: sc, w: 2.55, y: [9.05, 10.55] as [number, number], o: RIBBON(2, 1)},
          ]),
          ...[0.35, 3.45, 6.45, 9.05].map(y0 => ({
            s: 20.95,
            w: 1.55,
            y: [y0, y0 + 1.85] as [number, number],
            o: DOOR(C.plinth),
          })),
        ],
      },
      // #154 (p7, s 29.32..35.46, yt=10.31)
      {
        s: [29.32, 35.46],
        bands: [[3.05, C.stone], [99, C.brick]],
        wins: shopBay(29.32, 35.46, [R1, [7.05, 9.15]], {nUpper: 3, shopY: [0.20, 2.75], shopCols: 3, winW: 1.05}),
      },
      // #152 (p8, s 35.46..41.62, yt=10.35)
      {
        s: [35.46, 41.62],
        bands: [[3.05, C.stone], [99, C.brick]],
        wins: shopBay(35.46, 41.62, [R1, [7.05, 9.15]], {nUpper: 3, shopY: [0.20, 2.75], shopCols: 3, winW: 1.05}),
      },
      // #150 (p9, s 41.62..46.00, yt=7.46): RM 5818 low 2-storey house with twin red doors
      {
        s: [41.62, 46.00],
        bands: [[99, C.brick]],
        wins: [
          {s: 42.35, w: 0.78, y: [0.15, 2.65], o: DOOR(C.red)},
          {s: 43.25, w: 0.78, y: [0.15, 2.65], o: DOOR(C.red)},
          {s: 44.65, w: 1.40, y: [0.35, 2.65], o: SHOP(2, C.frame)},
          {s: 42.75, w: 1.05, y: [4.05, 5.95], o: SASH(2)},
          {s: 44.85, w: 1.05, y: [4.05, 5.95], o: SASH(2)},
        ],
      },
      // #148 (p10, s 46.00..50.30, yt=10.05)
      {
        s: [46.00, 50.30],
        bands: [[3.05, C.stone], [99, C.brick]],
        wins: shopBay(46.19, 50.30, [R1, [7.05, 9.05]], {nUpper: 2, shopY: [0.20, 2.75], shopCols: 2, winW: 1.05}),
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fDwars);
      for (const yB of [3.55, 6.75, 9.95, 13.15]) {
        drawBalconyAt(tools, F, 13.05, yB, 1.95, 0.75, C.stone, C.charcoal, fl(13.05));
      }
      for (const yB of [3.35, 6.35, 8.95]) {
        drawBalconyAt(tools, F, 20.95, yB, 1.95, 0.72, C.stone, C.charcoal, fl(20.95));
      }
      drawCorniceAt(tools, F, 29.40, 35.35, 9.65, 10.25, C.stone, 4, 32.38, fl(32.38));
      drawCorniceAt(tools, F, 35.55, 41.50, 9.65, 10.25, C.stone, 4, 38.50, fl(38.50));
      drawCorniceAt(tools, F, 41.70, 45.90, 6.85, 7.35, C.stone, 0, undefined, fl(43.80));
      drawCorniceAt(tools, F, 46.25, 50.20, 9.45, 10.00, C.stone, 3, undefined, fl(48.20));
    },
  };

  const fAmstel: Front = {
    tag: 'w03-74',
    a: [16.38, 32.87],
    b: [3.77, -7.61],
    n: norm2(0.9547, -0.2975),
    ownEdge: true,
    segs: [
      // Achtergracht 47 Amstel flank (p5, s 0..6.23, yt=16.73)
      {
        s: [0, 6.23],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: bayRow(0, 6.23, 3, [RG_STOOP, R1, R2, R3, R4], {doorIdx: 2, yGroundDoor: [1.20, 3.65], winW: 1.00}),
      },
      // Amstel 312 (p4, s 6.23..14.22, yt=14.96/18.45): broad dark charcoal palazzo
      {
        s: [6.23, 14.22],
        bands: [[3.55, C.stone], [99, C.charcoal]],
        wins: [
          {s: 7.80, w: 2.25, y: [0.35, 3.15], o: SHOP(2)},
          {s: 10.22, w: 1.35, y: [1.20, 3.65], o: DOOR(C.walnut)},
          {s: 12.65, w: 2.25, y: [0.35, 3.15], o: SHOP(2)},
          ...bayRow(6.23, 14.22, 4, [R1, R2, [10.45, 12.35]], {winW: 1.05}),
        ],
      },
      // Amstel 310 (p3, s 14.22..18.21, step=9.82, yt=13.04): RM 254 charcoal neck gable
      {
        s: [14.22, 18.21],
        bands: [[1.20, C.plinth], [99, C.charcoal]],
        wins: bayRow(14.22, 18.21, 3, [RG_STOOP, R1, [7.25, 9.25]], {doorIdx: 2, yGroundDoor: [1.20, 3.65], winW: 0.78}),
      },
      // Amstel 308 (p2, s 18.21..24.27, yt=13.51/15.69): brown brick 2-bay canal house
      {
        s: [18.21, 24.27],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: bayRow(18.21, 24.27, 2, [RG_ST, R1, R2, [10.45, 12.25]], {doorIdx: 1, yGroundDoor: [0.20, 2.75], winW: 1.15}),
      },
      // Amstel 306 (p1, s 24.27..30.29, yt=13.60): charcoal with double stone balconies
      {
        s: [24.27, 30.29],
        bands: [[3.25, C.plinth], [99, C.charcoal]],
        wins: [
          ...bayRow(24.27, 30.29, 3, [RG_ST, R1, R2, [10.35, 12.05]], {doorIdx: 0, yGroundDoor: [0.20, 2.75], winW: 0.95}),
        ],
      },
      // Amstel 300 part A (p0, s 30.29..35.61, step=10.43, yt=14.72): brown brick 3-bay stoop house
      {
        s: [30.29, 35.61],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: bayRow(30.29, 35.61, 3, [RG_STOOP, R1, R2, [10.35, 12.15]], {doorIdx: 0, yGroundDoor: [1.20, 3.65], winW: 0.95}),
      },
      // Amstel 300 corner wing (p0, s 35.61..42.40, yt=16.37): cream-white stacked cantilevered balconies
      {
        s: [35.61, 42.40],
        bands: [[99, C.stone]],
        wins: bayRow(35.61, 42.40, 3, [[0.35, 2.65], [3.65, 5.85], [6.75, 8.95], [9.85, 12.05], [12.95, 14.95]], {
          doorIdx: 1,
          yGroundDoor: [0.15, 2.75],
          winW: 1.05,
        }),
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fAmstel);
      drawStoopAt(tools, F, 4.95, 1.75, 1.15, 1.25, true, fl(4.95));
      for (const yA of [7.15, 10.15, 13.05]) {
        drawAwningAt(tools, F, 2.45, yA, 4.20, 0.55, C.red, fl(2.45));
      }
      drawCorniceAt(tools, F, 0.15, 6.15, 15.85, 16.55, C.stone, 4, undefined, fl(3.11));
      drawStoopAt(tools, F, 10.22, 1.85, 1.15, 1.25, true, fl(10.22));
      drawSpeklagenAt(tools, F, 6.35, 14.10, [3.95, 7.05, 10.05], C.stone, fl(10.22));
      drawCorniceAt(tools, F, 6.30, 14.15, 13.95, 14.75, C.stone, 5, undefined, fl(10.22));
      drawStoopAt(tools, F, 17.10, 1.65, 1.15, 1.25, true, fl(17.10));
      drawGableTrimAt(tools, F, 16.21, 9.85, 3.20, 12.90, C.stone, true, fl(16.21));
      drawCorniceAt(tools, F, 18.30, 24.20, 12.75, 13.45, C.stone, 4, 21.24, fl(21.24));
      drawBalconyAt(tools, F, 28.40, 3.95, 2.15, 0.78, C.stone, C.stone, fl(28.40));
      drawBalconyAt(tools, F, 28.40, 7.15, 2.15, 0.78, C.stone, C.stone, fl(28.40));
      drawCorniceAt(tools, F, 24.35, 30.20, 12.85, 13.50, C.stone, 4, 27.28, fl(27.28));
      drawStoopAt(tools, F, 31.30, 1.75, 1.15, 1.25, true, fl(31.30));
      drawCorniceAt(tools, F, 30.35, 35.55, 13.65, 14.40, C.stone, 4, 32.95, fl(32.95));
      for (const yB of [3.55, 6.65, 9.75, 12.85]) {
        drawBalconyAt(tools, F, 39.00, yB, 2.15, 0.90, C.stone, C.charcoal, fl(39.00));
      }
    },
  };

  const fAchter: Front = {
    tag: 'w04-163',
    a: [0.07, 37.80],
    b: [16.60, 32.77],
    n: norm2(0.2914, 0.9566),
    ownEdge: true,
    segs: [
      // Achtergracht 45 (p6, s 0..6.90, yt=15.99)
      {
        s: [0, 6.90],
        bands: [[3.15, C.stone], [99, C.brick]],
        wins: shopBay(0, 6.25, [R1, R2, [10.45, 12.35]], {nUpper: 4, shopY: [0.20, 2.85], shopCols: 4, winW: 0.92}),
      },
      // Achtergracht 47 (p5, s 6.90..17.27, yt=15.14 / 18.92): 3-tier central balconies & peaked gable wing
      {
        s: [6.90, 17.27],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          ...bayRow(6.90, 17.27, 3, [RG_ST, R1, R2, [10.45, 12.65]], {doorIdx: 0, yGroundDoor: [0.20, 2.75], winW: 1.25}),
          {s: 15.10, w: 1.05, y: [15.45, 16.55], o: SASH(1)},
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fAchter);
      drawSpeklagenAt(tools, F, 0.20, 6.15, [4.05, 7.05, 10.15, 13.05], C.stone, fl(3.12));
      drawCorniceAt(tools, F, 0.15, 6.20, 14.65, 15.45, C.stone, 4, 3.12, fl(3.12));
      for (const yB of [3.85, 7.05, 10.25]) {
        drawBalconyAt(tools, F, 11.15, yB, 1.95, 0.72, C.stone, C.charcoal, fl(11.15));
      }
      for (const yA of [7.15, 10.35, 13.25]) {
        drawAwningAt(tools, F, 12.10, yA, 7.80, 0.55, C.red, fl(12.10));
      }
      drawGableTrimAt(tools, F, 15.10, 15.20, 3.40, 18.70, C.stone, false, fl(15.10));
      drawCorniceAt(tools, F, 6.95, 12.95, 14.55, 15.10, C.stone, 0, undefined, fl(10.0));
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fDwars, fAmstel, fAchter],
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
