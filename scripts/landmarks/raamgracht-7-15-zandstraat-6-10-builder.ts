import type {BuildingTools} from './cultural-builders';
import {getSink, setSink} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './raamgracht-7-15-zandstraat-6-10-footprints.json';
import {
  bayRow,
  C,
  defaultZuiderkerkZone,
  DOOR,
  drawBalconyAt,
  drawCorniceAt,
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
 * Raamgracht 7-15 & Zandstraat 6-10 (8 pands):
 * - Raamgracht 7-15 canal row (`w04-197`, `w07-201`, `w08-19`): tall 18th-c. red and charcoal-brick
 *   merchant houses featuring red double carriage doors framed by white sandstone rusticated quoins
 *   and classical cornices.
 * - Zandstraat 6-10 north streetfront (`w02-20`): white stuccoed 3-storey house next to 2-storey
 *   red brick mansard house and tall brown brick canal wing.
 * - Zanddwarsstraat east side (`w01-121`, `w06-123`): historic brick houses with raised stone stoops
 *   beside white-and-dark concrete infill balconies.
 */
export function buildRaamgracht715Zandstraat610(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // South Raamgracht canal front (East #15 -> West #7)
  const fRaam: Front = {
    tag: 'w04-197',
    a: [21.09, 12.61],
    b: [-6.96, 4.39],
    n: norm2(-0.2813, 0.9596),
    ownEdge: true,
    segs: [
      // #15 (1555: s 0..5.23, y=12.8..14.8)
      houseSeg(0.10, 5.23, [[1.20, C.plinth], [99, C.charcoal]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, groundY: [1.10, 3.45], doorY: [0.30, 3.45], winW: 0.90,
      }),
      // #13-#11 (1385 + 8224: s 5.96..17.40, y=16.5..19.1): brick & charcoal houses
      houseSeg(5.96, 11.03, [[1.25, C.plinth], [99, C.charcoal]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, groundY: [1.10, 3.45], doorY: [0.25, 3.45], winW: 0.92,
      }),
      {
        s: [11.74, 17.40],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          {s: 14.50, w: 2.85, y: [0.20, 3.25], o: DOOR(C.red)},
          ...bayRow(12.10, 17.00, 3, [R1, R2, R3], {margin: 0.45, winW: 0.95}),
        ],
      },
      // #9-#7 (8223 + 8221: s 17.40..29.23, y=17.4..19.5): wide brown/red brick canal houses
      {
        s: [17.40, 29.23],
        bands: [[1.25, C.plinth], [99, C.red]],
        wins: [
          {s: 19.80, w: 3.10, y: [0.20, 3.05], o: SHOP(3, C.dark)},
          {s: 26.80, w: 1.45, y: [0.25, 3.05], o: DOOR(C.dark)},
          ...bayRow(17.85, 28.80, 5, [R1, R2, R3], {margin: 0.50, winW: 1.05}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fRaam);
      drawSpeklagenAt(tools, F, 11.85, 17.25, [3.65, 6.95], C.stone, fl(14.5));
      drawCorniceAt(tools, F, 0.45, 4.90, 11.20, 11.80, C.stone, 2, undefined, fl(2.6));
      const sink0 = getSink();
      setSink(0.24, true);
      try {
        drawCorniceAt(tools, F, 12.05, 15.10, 12.20, 13.00, C.stone, 2, undefined, fl(13.5) + 0.16);
      } finally {
        setSink(sink0);
      }
      drawCorniceAt(tools, F, 17.55, 28.85, 12.20, 13.00, C.stone, 4, undefined, fl(23.0));
    },
  };

  // East Zanddwarsstraat streetfront (w01-121 + w06-123)
  const fEast: Front = {
    tag: 'w01-121',
    a: [24.40, -14.09],
    b: [9.48, 10.50],
    n: norm2(0.8549, 0.5187),
    ownEdge: true,
    segs: [
      {
        s: [0.10, 4.80],
        bands: [[3.45, C.stone], [99, C.stone]],
        wins: bayRow(0.45, 4.45, 2, [RG, R1, R2], {margin: 0.45, winW: 1.05, frame: C.dark}),
      },
      houseSeg(17.03, 28.70, [[1.35, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 4, doorIdx: 1, groundY: [1.05, 3.55], doorY: [0.35, 3.55], winW: 1.00,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fEast);
      drawBalconyAt(tools, F, 2.45, 4.10, 2.40, 0.85, C.stone, C.dark, fl(2.45));
      drawStoopAt(tools, F, 20.50, 1.05, 1.15, 1.05, true, fl(20.5));
      drawCorniceAt(tools, F, 17.40, 28.30, 12.15, 12.90, C.stone, 4, undefined, fl(22.8));
    },
  };

  // North Zandstraat 6-10 streetfront (w02-20)
  const fZandN: Front = {
    tag: 'w02-20',
    a: [17.08, -21.41],
    b: [36.73, -13.85],
    n: norm2(0.3588, -0.9334),
    ownEdge: true,
    segs: [
      houseSeg(0.10, 8.68, [[0.85, C.plinth], [99, C.stone]], [R1, R2], {
        nBays: 3, doorIdx: 0, groundY: [0.85, 3.15], doorY: [0.20, 3.15], winW: 0.95,
      }),
      houseSeg(8.68, 11.89, [[0.85, C.plinth], [99, C.red]], [R1], {
        nBays: 2, doorIdx: 1, groundY: [0.85, 3.05], doorY: [0.20, 3.05], winW: 0.90,
      }),
      houseSeg(11.89, 21.00, [[1.05, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 0, groundY: [0.95, 3.25], doorY: [0.25, 3.25], winW: 1.00,
      }),
    ],
  };

  // North inner wing (w05-301 / 8221+8223)
  const fNorthB: Front = {
    tag: 'w05-301',
    a: [1.91, -8.66],
    b: [19.59, -1.44],
    n: norm2(0.3780, -0.9258),
    ownEdge: true,
    segs: [{
      s: [0.15, 11.05],
      bands: [[1.05, C.plinth], [99, C.brick]],
      wins: bayRow(0.55, 10.65, 4, [RG, R1, R2], {margin: 0.50, winW: 0.95}),
    }],
  };

  // West alley flank (8221: w03-301 / w05-301)
  const fWest: Front = {
    tag: 'w03-301',
    a: [-7.42, 5.45],
    b: [1.91, -8.66],
    n: norm2(-0.8343, -0.5513),
    ownEdge: true,
    segs: [{
      s: [0.15, 16.85],
      bands: [[1.15, C.plinth], [99, C.brick]],
      wins: bayRow(0.65, 16.40, 5, [RG, R1, R2], {margin: 0.55, winW: 1.00}),
    }],
  };

  const {isPlain, zoneForWall} = defaultZuiderkerkZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fRaam, fEast, fZandN, fNorthB, fWest]),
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
