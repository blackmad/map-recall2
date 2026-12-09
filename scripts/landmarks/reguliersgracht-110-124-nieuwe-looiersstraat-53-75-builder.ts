import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './reguliersgracht-110-124-nieuwe-looiersstraat-53-75-footprints.json';
import {
  bayRow,
  C,
  defaultWeteringZone,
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
  SASH,
  SHOP,
  type MultiPandSrc,
} from './ah03-ne-kit';

/**
 * Reguliersgracht 110-124 & Nieuwe Looiersstraat 53-75 (11 pands):
 * Southern corner of the Weteringbuurt quadrant: Reguliersgracht 110-124 canal houses featuring
 * bright white-stuccoed #114-2 with raised grey stoop, charcoal #120, brown brick #112A, and
 * deep charcoal #110-2 with carriageway portal, wrapping onto Nieuwe Looiersstraat 53-73
 * workshops and corner houses.
 */
export function buildReguliersgracht110124NieuweLooiersstraat5375(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // East Reguliersgracht canal front (S->N: #122 -> #120 -> #116 -> #114-2 -> #112A -> #110-2)
  const fReguliers: Front = {
    tag: 'w02-88',
    a: [11.12, 14.67],
    b: [9.39, -32.73],
    n: norm2(0.9993, -0.0364),
    ownEdge: true,
    segs: [
      // Reguliersgracht 122 (s 0..6.25, y=1842, yt=9.14): white stuccoed corner
      houseSeg(0.00, 6.25, [[1.20, C.plinth], [99, C.stone]], [R1], {
        nBays: 3, doorIdx: 2, groundY: [1.45, 3.55], doorY: [1.35, 3.55], winW: 1.00,
      }),
      // Reguliersgracht 120 (s 6.25..14.49, y=1783, yt=12.44): charcoal house with stoop
      houseSeg(6.25, 14.49, [[1.25, C.plinth], [99, C.charcoal]], [R1, R2], {
        nBays: 3, doorIdx: 0, groundY: [1.45, 3.65], doorY: [1.35, 3.65], winW: 1.05,
      }),
      // Reguliersgracht 116 (s 14.49..22.66, y=1778, yt=9.16): brown brick house
      houseSeg(14.49, 22.66, [[1.20, C.plinth], [99, C.brick]], [R1], {
        nBays: 3, doorIdx: 2, groundY: [1.45, 3.55], doorY: [1.35, 3.55], winW: 1.05,
      }),
      // Reguliersgracht 114-2 (s 22.66..30.83, y=1818, yt=13.44): tall white stuccoed townhouse
      houseSeg(22.66, 30.83, [[1.35, C.plinth], [99, C.stone]], [R1, R2], {
        nBays: 3, doorIdx: 2, groundY: [1.55, 3.75], doorY: [1.45, 3.75], winW: 1.10,
      }),
      // Reguliersgracht 112A (s 30.83..39.04, y=1905, yt=8.96): brown brick with paired door
      houseSeg(30.83, 39.04, [[1.25, C.plinth], [99, C.brick]], [R1], {
        nBays: 3, doorIdx: 0, groundY: [1.45, 3.60], doorY: [1.35, 3.60], winW: 1.05,
      }),
      // Reguliersgracht 110-2 (s 39.04..47.42, y=1744, yt=14.62): deep charcoal with carriage bay
      {
        s: [39.04, 47.42],
        bands: [[1.30, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 40.25, w: 1.05, y: [1.45, 3.70], o: SASH(2)},
          {s: 42.30, w: 1.05, y: [1.45, 3.70], o: SASH(2)},
          {s: 44.30, w: 0.90, y: [1.45, 3.70], o: DOOR(C.dark)},
          {s: 46.20, w: 1.50, y: [0.25, 3.45], o: {...DOOR(C.dark), cols: 2, bars: [1.80]}},
          ...bayRow(39.04, 47.42, 3, [R1, R2], {winW: 1.05, sashO: SASH(2)}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fReguliers);
      drawStoopAt(tools, F, 5.15, 1.15, 1.05, 0.85, true, fl(5.15));
      drawCorniceAt(tools, F, 0.15, 6.15, 8.65, 9.10, C.stone, 3, undefined, fl(3.12));

      drawStoopAt(tools, F, 7.60, 1.20, 1.10, 0.85, true, fl(7.60));
      drawCorniceAt(tools, F, 6.35, 14.40, 11.90, 12.38, C.stone, 4, undefined, fl(10.37));
      drawDormerAt(tools, F, 10.37, 12.75, 1.45, 1.30, 0.90, C.stone, C.flatRoof, fl(10.37) - 0.35);

      drawCorniceAt(tools, F, 14.60, 22.55, 8.65, 9.10, C.stone, 3, undefined, fl(18.57));

      drawStoopAt(tools, F, 29.40, 1.30, 1.25, 0.90, true, fl(29.40));
      drawPortalAt(tools, F, 29.40, 1.40, 1.45, 2.50, C.stone, fl(29.40));
      drawCorniceAt(tools, F, 22.75, 30.75, 12.85, 13.35, C.stone, 4, undefined, fl(26.75));

      drawStoopAt(tools, F, 32.25, 1.20, 1.15, 0.85, true, fl(32.25));
      drawPortalAt(tools, F, 32.25, 1.35, 1.35, 2.45, C.stone, fl(32.25));
      drawCorniceAt(tools, F, 30.95, 38.95, 8.45, 8.90, C.stone, 3, undefined, fl(34.93));

      drawStoopAt(tools, F, 44.30, 1.25, 1.10, 0.85, true, fl(44.30));
      drawCorniceAt(tools, F, 39.15, 47.30, 14.05, 14.55, C.stone, 4, undefined, fl(43.23));
    },
  };

  // South Nieuwe Looiersstraat front (W->E: #53 -> #69 -> #71A -> #73)
  const fNLooiers: Front = {
    tag: 'w01-191',
    a: [-32.01, 11.53],
    b: [3.71, 18.60],
    n: norm2(-0.1942, 0.9810),
    ownEdge: true,
    segs: [
      // Nieuwe Looiersstraat 53 (s 0..11.99, y=1842, yt=7.02): brick workshop + wide window
      {
        s: [0.00, 11.99],
        bands: [[99, C.brick]],
        wins: [
          {s: 2.35, w: 1.05, y: [0.55, 2.85], o: SASH(2)},
          {s: 6.20, w: 3.15, y: [0.45, 2.95], o: SHOP(3, C.frame)},
          {s: 10.25, w: 1.00, y: [0.25, 2.95], o: DOOR(C.dark)},
          ...bayRow(0.00, 11.99, 4, [[3.85, 5.95]], {winW: 1.10, sashO: SASH(2)}),
        ],
      },
      // Nieuwe Looiersstraat 69 (s 11.99..20.13, y=1838, yt=8.87): paired arched door portal
      houseSeg(11.99, 20.13, [[99, C.brick]], [R1], {
        nBays: 3, doorIdx: 1, groundY: [0.65, 3.05], doorY: [0.25, 3.05], winW: 1.10,
      }),
      // Nieuwe Looiersstraat 71A (s 20.96..28.36, y=1854, yt=11.69): charcoal 4-storey house
      houseSeg(20.96, 28.36, [[99, C.charcoal]], [R1, R2], {
        nBays: 3, doorIdx: 2, groundY: [0.65, 3.05], doorY: [0.25, 3.05], winW: 1.05,
      }),
      // Nieuwe Looiersstraat 73 (s 28.36..36.41, y=1800, yt=8.97): corner charcoal house
      houseSeg(28.36, 36.41, [[99, C.charcoal]], [R1], {
        nBays: 3, doorIdx: 0, groundY: [0.65, 3.05], doorY: [0.25, 3.05], winW: 1.05,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fNLooiers);
      drawCorniceAt(tools, F, 0.15, 11.85, 6.55, 6.98, C.stone, 4, undefined, fl(6.00));
      drawPortalAt(tools, F, 16.06, 0.25, 1.55, 3.00, C.stone, fl(16.06));
      drawCorniceAt(tools, F, 12.10, 20.00, 8.35, 8.80, C.stone, 3, undefined, fl(16.06));
      drawCorniceAt(tools, F, 21.05, 28.25, 11.15, 11.62, C.stone, 3, undefined, fl(24.66));
      drawCorniceAt(tools, F, 28.45, 36.30, 8.45, 8.90, C.stone, 3, undefined, fl(32.38));
    },
  };

  // Exposed brick west & north flanks + Reguliersgracht 124 corner south
  const fWest53: Front = {
    tag: 'w04-280',
    a: [-29.38, -4.20],
    b: [-32.12, 11.20],
    n: norm2(-0.9845, -0.1754),
    ownEdge: true,
    segs: [houseSeg(0.80, 14.80, [[99, C.brick]], [R1], {nBays: 4, winW: 1.05})],
  };

  const fNorth53: Front = {
    tag: 'w05-10',
    a: [-15.48, -9.14],
    b: [-31.24, -11.95],
    n: norm2(0.1754, -0.9845),
    ownEdge: true,
    segs: [houseSeg(0.80, 12.60, [[99, C.brick]], [R1], {nBays: 4, winW: 1.00})],
  };

  const fNorth110: Front = {
    tag: 'w12-268',
    a: [9.46, -31.93],
    b: [-1.35, -32.87],
    n: norm2(0.0869, -0.9962),
    ownEdge: true,
    segs: [
      houseSeg(0.00, 5.33, [[99, C.charcoal]], [R1, R2], {nBays: 2, winW: 1.00}),
      houseSeg(6.19, 8.70, [[99, C.charcoal]], [R1, R2], {nBays: 1, winW: 0.95}),
    ],
  };

  const fSouth124: Front = {
    tag: 'w13-190',
    a: [3.63, 19.39],
    b: [10.17, 20.55],
    n: norm2(-0.1741, 0.9847),
    ownEdge: true,
    segs: [houseSeg(0.00, 6.64, [[99, C.stone]], [R1], {nBays: 2, winW: 1.00})],
  };

  const fCourtReguliers: Front = {
    tag: 'w03-268',
    a: [-1.43, -18.86],
    b: [-0.33, 3.40],
    n: norm2(-0.9988, 0.0491),
    ownEdge: true,
    segs: [
      houseSeg(3.15, 11.33, [[99, C.brick]], [R1, R2], {nBays: 3, winW: 0.95}),
      houseSeg(11.33, 19.49, [[99, C.brick]], [R1], {nBays: 3, winW: 0.95}),
    ],
  };

  const {isPlain, zoneForWall} = defaultWeteringZone(src);

  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fReguliers, fNLooiers, fWest53, fNorth53, fNorth110, fSouth124, fCourtReguliers]),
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
