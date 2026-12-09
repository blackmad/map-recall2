import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './zandstraat-14-28-zanddwarsstraat-7-11-footprints.json';
import {
  bayRow,
  C,
  defaultZuiderkerkZone,
  DOOR,
  drawCorniceAt,
  drawOrielAt,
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
  type MultiPandSrc,
} from './af08-north-kit';

/**
 * Zandstraat 14-28 & Zanddwarsstraat 7-11 (7 pands):
 * - South Zandstraat streetfront (`w01-200`): dark charcoal brick merchant house with tall white
 *   2-storey wooden bay window and twin stoop doorways (`8117`).
 * - North Zuiderkerkhof / alley flank (`w02-20`, `w05-19`): tall brown brick houses and red-brick flank
 *   with white sandstone corner quoins and low timber-lintelled lean-to double doors.
 * - West Zanddwarsstraat 7-11 (`w04-301`) white painted residential stretch & East brick return (`w03-122`).
 */
export function buildZandstraat1428Zanddwarsstraat711(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // South Zandstraat streetfront (w01-200)
  const fZand: Front = {
    tag: 'w01-200',
    a: [28.02, 7.83],
    b: [-2.56, -3.12],
    n: norm2(-0.3371, 0.9415),
    ownEdge: true,
    segs: [
      {
        s: [0.15, 12.75],
        bands: [[0.95, C.plinth], [99, C.brick]],
        wins: bayRow(0.55, 12.35, 4, [RG], {margin: 0.55, winW: 1.00}),
      },
      // 8117 dark charcoal house with white timber bay & twin doors (s 12.79..21.05, y=11.3..11.9)
      {
        s: [12.79, 21.05],
        bands: [[1.05, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 17.80, w: 1.05, y: [0.40, 3.45], o: DOOR(C.dark)},
          ...bayRow(16.00, 20.65, 2, [R1, R2], {margin: 0.45, winW: 1.00}),
          ...bayRow(13.20, 15.60, 1, [R2], {margin: 0.35, winW: 1.00}),
        ],
      },
      {
        s: [21.05, 32.45],
        bands: [[1.05, C.plinth], [99, C.brick]],
        wins: bayRow(21.45, 32.00, 4, [RG, R1], {margin: 0.55, winW: 0.95}),
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fZand);
      drawOrielAt(tools, F, 14.50, 0.25, 6.95, 1.85, 0.75, C.stone, C.flatRoof, fl(14.5));
      drawStoopAt(tools, F, 17.80, 0.65, 1.40, 0.85, true, fl(17.8));
      drawCorniceAt(tools, F, 13.10, 20.75, 8.45, 9.05, C.stone, 3, undefined, fl(16.9));
    },
  };

  // North Zuiderkerkhof / alley facade (w02-20 + w05-19)
  const fNorth: Front = {
    tag: 'w02-20',
    a: [5.84, -16.82],
    b: [43.02, -3.14],
    n: norm2(0.3454, -0.9385),
    ownEdge: true,
    segs: [
      {
        s: [0.10, 17.01],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 4.50, w: 2.35, y: [0.15, 2.75], o: DOOR(C.copper)},
          ...bayRow(0.60, 16.50, 5, [R1, R2, R3], {margin: 0.55, winW: 1.05}),
        ],
      },
      {
        s: [26.45, 39.60],
        bands: [[1.05, C.plinth], [99, C.brick]],
        wins: bayRow(26.85, 39.10, 4, [RG, R1, R2], {margin: 0.55, winW: 1.00}),
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fNorth);
      drawSpeklagenAt(tools, F, 0.25, 16.85, [4.10, 8.20], C.stone, fl(8.5));
      drawCorniceAt(tools, F, 0.45, 16.65, 12.15, 12.90, C.stone, 5, undefined, fl(8.5));
    },
  };

  // West Zanddwarsstraat 7-11 (w04-301)
  const fWest: Front = {
    tag: 'w04-301',
    a: [-4.94, 0.53],
    b: [6.19, -16.59],
    n: norm2(-0.8385, -0.5450),
    ownEdge: true,
    segs: [
      houseSeg(0.10, 4.36, [[1.05, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 2, doorIdx: 0, groundY: [1.05, 3.35], doorY: [0.25, 3.35], winW: 0.90,
      }),
      {
        s: [4.36, 14.92],
        bands: [[0.95, C.plinth], [99, C.stone]],
        wins: [
          {s: 6.20, w: 1.10, y: [0.20, 2.85], o: DOOR(C.dark)},
          ...bayRow(4.75, 14.50, 4, [RG, R1, R2], {margin: 0.50, winW: 0.95}),
        ],
      },
      houseSeg(17.40, 20.40, [[1.05, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 1, doorIdx: 0, groundY: [1.05, 3.35], doorY: [0.25, 3.35], winW: 0.90,
      }),
    ],
  };

  // East Zandstraat flank (w03-122)
  const fEast: Front = {
    tag: 'w03-122',
    a: [43.12, -3.44],
    b: [34.52, 8.65],
    n: norm2(0.8151, 0.5794),
    ownEdge: true,
    segs: [{
      s: [0.15, 14.80],
      bands: [[1.10, C.plinth], [99, C.red]],
      wins: [
        {s: 10.50, w: 1.45, y: [0.20, 2.95], o: DOOR(C.copper)},
        ...bayRow(0.55, 8.10, 3, [RG, R1, R2, R3], {margin: 0.55, winW: 1.00}),
      ],
    }],
  };

  const {isPlain, zoneForWall} = defaultZuiderkerkZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fZand, fNorth, fWest, fEast]),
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
