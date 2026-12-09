import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './prinsengracht-738-748-reguliersgracht-94-102-footprints.json';
import {
  bayRow,
  C,
  defaultWeteringZone,
  DOOR,
  drawCorniceAt,
  drawDormerAt,
  drawGableTrimAt,
  drawPortalAt,
  drawSpeklagenAt,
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
 * Prinsengracht 738-748 & Reguliersgracht 94-102 (11 pands):
 * Landmark corner ensemble wrapping Prinsengracht into Reguliersgracht: #748-H white stuccoed
 * corner house over butter-ochre timber shopfront, #746A brick 1680 townhouse with dormer, #744
 * speklagen canal house, deep charcoal #740 with raised stoop & souterrain, #738 tall brick house,
 * and 1675 Reguliersgracht 94-102 row with arched carriage/garage bay at #102 and neck/stepped gables.
 */
export function buildPrinsengracht738748Reguliersgracht94102(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // North Prinsengracht front (E->W: #748-H -> #746A -> #744 -> #742-H -> #740 -> #738)
  const fPrinsen: Front = {
    tag: 'w04-13',
    a: [11.05, -12.18],
    b: [-16.76, -18.55],
    n: norm2(0.2231, -0.9748),
    ownEdge: true,
    segs: [
      // Prinsengracht 748-H (s 0..5.56, y=1910, yt=13.74..15.69): white stucco + ochre corner shopfront
      {
        s: [0.00, 5.56],
        bands: [[3.55, C.gold], [99, C.stone]],
        wins: [
          {s: 1.00, w: 0.90, y: [0.25, 3.00], o: DOOR(C.dark)},
          {s: 2.75, w: 1.35, y: [0.65, 2.95], o: SHOP(2, C.dark)},
          {s: 4.55, w: 1.25, y: [0.65, 2.95], o: SHOP(2, C.dark)},
          ...bayRow(1.60, 5.45, 2, [[4.10, 6.75], [7.35, 9.75]], {winW: 1.15, sashO: SASH(2)}),
        ],
      },
      // Prinsengracht 746A (s 5.56..9.48, y=1680, yt=13.96, step=10.42)
      houseSeg(5.56, 9.48, [[1.35, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 0, groundY: [1.50, 3.80], doorY: [1.45, 3.80], winW: 0.90,
      }),
      // Prinsengracht 744 (s 9.48..15.79, y=1745, yt=14.15): speklagen brick townhouse
      houseSeg(9.48, 15.79, [[1.35, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, groundY: [1.50, 3.80], doorY: [1.45, 3.80], winW: 1.05,
      }),
      // Prinsengracht 742-H (s 17.43..19.28, y=1880, yt=16.98)
      houseSeg(17.43, 19.28, [[1.35, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 1, winW: 1.05,
      }),
      // Prinsengracht 740 (s 20.14..24.30, y=1690, yt=13.99, step=10.39): deep charcoal + stoop
      {
        s: [20.14, 24.30],
        bands: [[1.35, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 23.15, w: 1.05, y: [0.25, 1.15], o: SASH(2)},
          {s: 21.15, w: 0.90, y: [1.45, 3.80], o: DOOR(C.dark)},
          {s: 23.15, w: 1.15, y: [1.55, 3.80], o: SASH(2)},
          ...bayRow(20.14, 24.30, 2, [R1, R2], {winW: 1.05, sashO: SASH(2)}),
        ],
      },
      // Prinsengracht 738 (s 24.30..28.53, y=1840, yt=13.82..21.48, step=10.55..20.41)
      houseSeg(24.30, 28.53, [[1.35, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 2, doorIdx: 1, groundY: [1.50, 3.80], doorY: [1.45, 3.80], winW: 1.00,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fPrinsen);
      drawCorniceAt(tools, F, 0.10, 5.45, 3.45, 3.80, C.gold, 2, undefined, fl(2.75));
      drawCorniceAt(tools, F, 1.55, 5.45, 11.40, 11.85, C.stone, 3, undefined, fl(3.50));
      drawDormerAt(tools, F, 3.50, 12.35, 1.45, 1.30, 0.90, C.stone, C.flatRoof, fl(3.50) - 0.35);

      drawStoopAt(tools, F, 6.20, 1.25, 0.95, 0.85, true, fl(6.20));
      drawCorniceAt(tools, F, 5.65, 9.40, 9.90, 10.35, C.stone, 2, undefined, fl(7.52));
      drawDormerAt(tools, F, 7.52, 10.85, 1.35, 1.25, 0.90, C.stone, C.flatRoof, fl(7.52) - 0.35);

      drawStoopAt(tools, F, 14.70, 1.25, 1.05, 0.85, true, fl(14.70));
      drawPortalAt(tools, F, 14.70, 1.40, 1.25, 2.55, C.stone, fl(14.70));
      drawSpeklagenAt(tools, F, 9.55, 15.70, [5.1, 7.6, 10.1], C.stone, fl(12.63));
      drawCorniceAt(tools, F, 9.55, 15.70, 13.45, 13.95, C.stone, 3, undefined, fl(12.63));

      drawStoopAt(tools, F, 21.15, 1.25, 1.05, 0.85, true, fl(21.15));
      drawPortalAt(tools, F, 21.15, 1.40, 1.20, 2.55, C.stone, fl(21.15));
      drawCorniceAt(tools, F, 20.25, 24.20, 9.90, 10.35, C.stone, 2, undefined, fl(22.22));
      drawDormerAt(tools, F, 22.22, 10.85, 1.35, 1.25, 0.90, C.stone, C.flatRoof, fl(22.22) - 0.35);

      drawStoopAt(tools, F, 27.45, 1.25, 1.05, 0.85, true, fl(27.45));
      drawCorniceAt(tools, F, 24.40, 27.15, 10.05, 10.50, C.stone, 2, undefined, fl(25.75));
    },
  };

  // East Reguliersgracht canal front (S->N: #102 -> #100 -> #98 -> #96-H -> #94 -> #748-H)
  const fReguliers: Front = {
    tag: 'w01-89',
    a: [12.03, 20.37],
    b: [11.00, -11.06],
    n: norm2(0.9995, -0.0326),
    ownEdge: true,
    segs: [
      // Reguliersgracht 102 (s 0..3.83, y=1675, yt=10.82, step=6.89): arched carriage garage + gable
      {
        s: [0.00, 3.83],
        bands: [[99, C.brick]],
        wins: [
          {s: 1.91, w: 2.35, y: [0.20, 2.95], o: {...DOOR(C.dark), cols: 2, bars: [1.50, 2.25]}},
          ...bayRow(0.00, 3.83, 2, [[4.10, 6.35]], {winW: 0.95, sashO: SASH(2)}),
        ],
      },
      // Reguliersgracht 100 (s 3.83..8.05, y=1675, yt=10.86, step=7.13)
      houseSeg(3.83, 8.05, [[99, C.brick]], [[4.10, 6.45]], {
        nBays: 2, doorIdx: 0, groundY: [0.65, 3.05], doorY: [0.25, 3.05], winW: 0.95,
      }),
      // Reguliersgracht 98 (s 8.05..12.31, y=1675, yt=10.51, step=6.62)
      houseSeg(8.05, 12.31, [[99, C.red]], [[4.00, 6.20]], {
        nBays: 2, doorIdx: 1, groundY: [0.65, 3.05], doorY: [0.25, 3.05], winW: 0.95,
      }),
      // Reguliersgracht 96-H (s 12.31..18.36, y=1761, yt=11.86)
      houseSeg(12.31, 18.36, [[1.25, C.plinth], [99, C.charcoal]], [R1, R2], {
        nBays: 3, doorIdx: 0, groundY: [1.45, 3.65], doorY: [1.35, 3.65], winW: 1.00,
      }),
      // Reguliersgracht 94 (s 18.58..24.74, y=1705, yt=12.33)
      houseSeg(18.58, 24.74, [[1.25, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 2, groundY: [1.45, 3.65], doorY: [1.35, 3.65], winW: 1.00,
      }),
      // Prinsengracht 748-H Reguliersgracht front (s 24.74..31.45, y=1910, yt=15.71)
      {
        s: [24.74, 31.45],
        bands: [[3.55, C.gold], [99, C.stone]],
        wins: [
          {s: 26.05, w: 1.45, y: [0.65, 2.95], o: SHOP(2, C.dark)},
          {s: 28.10, w: 0.90, y: [0.25, 3.00], o: DOOR(C.dark)},
          {s: 30.05, w: 1.45, y: [0.65, 2.95], o: SHOP(2, C.dark)},
          ...bayRow(24.74, 31.45, 3, [[4.25, 6.95], [7.55, 9.95], [10.55, 12.50]], {winW: 1.15, sashO: SASH(2)}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fReguliers);
      drawStepGableAt(tools, F, 1.91, 6.85, 3.10, 10.65, C.brick, 3, fl(1.91));
      drawGableTrimAt(tools, F, 5.94, 7.05, 2.80, 10.65, C.stone, false, fl(5.94));
      drawStepGableAt(tools, F, 10.18, 6.60, 3.10, 10.35, C.red, 3, fl(10.18));
      drawStoopAt(tools, F, 13.30, 1.20, 1.00, 0.85, true, fl(13.30));
      drawCorniceAt(tools, F, 12.40, 18.25, 11.35, 11.80, C.stone, 3, undefined, fl(15.33));
      drawStoopAt(tools, F, 23.70, 1.20, 1.00, 0.85, true, fl(23.70));
      drawCorniceAt(tools, F, 18.65, 24.65, 11.80, 12.25, C.stone, 3, undefined, fl(21.66));
      drawCorniceAt(tools, F, 24.85, 31.35, 3.45, 3.80, C.gold, 2, undefined, fl(28.10));
      drawCorniceAt(tools, F, 24.85, 31.35, 13.20, 13.70, C.stone, 3, undefined, fl(28.10));
      drawDormerAt(tools, F, 28.10, 14.15, 1.45, 1.30, 0.95, C.stone, C.flatRoof, fl(28.10) - 0.35);
    },
  };

  // West brick wall of #738 + south party/garden face of #102 + courtyard wings
  const fWest738: Front = {
    tag: 'w02-283',
    a: [-16.75, -18.58],
    b: [-21.07, 0.15],
    n: norm2(-0.9745, -0.2245),
    ownEdge: true,
    segs: [
      houseSeg(0.80, 14.10, [[1.35, C.plinth], [99, C.brick]], [R1, R2, R3], {nBays: 3, winW: 0.95}),
    ],
  };

  const fSouth102: Front = {
    tag: 'w03-180',
    a: [-6.68, 20.80],
    b: [12.16, 20.84],
    n: norm2(-0.0021, 1.0000),
    ownEdge: true,
    segs: [
      houseSeg(9.80, 18.40, [[99, C.brick]], [R1, R2], {nBays: 3, winW: 0.90}),
    ],
  };

  const fCourt744: Front = {
    tag: 'w01-89',
    a: [-1.26, -0.97],
    b: [1.80, -14.23],
    n: norm2(0.9744, 0.2248),
    ownEdge: true,
    segs: [
      houseSeg(0.80, 12.80, [[99, C.brick]], [R1, R2, R3], {nBays: 3, winW: 0.90}),
    ],
  };

  const fCourt742: Front = {
    tag: 'w05-277',
    a: [-11.25, -5.09],
    b: [-12.76, 1.47],
    n: norm2(-0.9745, -0.2245),
    ownEdge: true,
    segs: [
      houseSeg(0.60, 6.10, [[99, C.brick]], [R1, R2], {nBays: 2, winW: 0.85}),
    ],
  };

  const {isPlain, zoneForWall} = defaultWeteringZone(src);

  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fPrinsen, fReguliers, fWest738, fSouth102, fCourt744, fCourt742]),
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
