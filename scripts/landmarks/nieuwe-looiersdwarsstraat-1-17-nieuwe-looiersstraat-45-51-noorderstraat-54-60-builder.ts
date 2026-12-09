import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './nieuwe-looiersdwarsstraat-1-17-nieuwe-looiersstraat-45-51-noorderstraat-54-60-footprints.json';
import {
  bayRow,
  C,
  defaultWeteringZone,
  drawBalconyAt,
  drawCorniceAt,
  drawPilastersAt,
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
 * Nieuwe Looiersdwarsstraat 1-17, Nieuwe Looiersstraat 45-51 & Noorderstraat 54-60 (11 pands):
 * Urban weaver-quarter & school block: Noorderstraat 54-60 brown brick street houses and 1987
 * apartments, Nieuwe Looiersdwarsstraat 1-17 curving past 1670 cottages (#1-3) into the 1912
 * red-brick school/atelier building (#9) with brick piers and belt band, turning east onto
 * Nieuwe Looiersstraat 47-51 monumental 4-storey curved residential block and 1837/1968 classroom wings.
 */
export function buildNieuweLooiersdwarsstraat117NieuweLooiersstraat4551Noorderstraat5460(
  _w: number,
  _d: number,
  b: BuildingTools,
) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);
  // Level the 15 cm survey tilt along NL 49's 30.4 m flat roof deck (pand 5) so the flat roof edge welds flush to the front wall.
  for (let i = 0; i < src.surfaces.length; i++) {
    if (src.surfacePand[i] !== 5) continue;
    src.surfaces[i].rings = src.surfaces[i].rings.map(r => r.map(p => (p[1] > 9.9 && p[1] < 10.35 ? [p[0], 10.12, p[2]] : p)));
  }

  // North Noorderstraat front (E->W: #60A -> #58A -> #56-H -> #54-O -> NLdwars 1-H)
  const fNoorder: Front = {
    tag: 'w07-13',
    a: [15.77, -16.94],
    b: [-24.00, -26.69],
    n: norm2(0.2380, -0.9713),
    ownEdge: true,
    segs: [
      houseSeg(0.00, 3.18, [[99, C.brick]], [R1], {nBays: 1, winW: 1.00}),
      houseSeg(5.13, 10.79, [[99, C.brick]], [R1], {nBays: 2, doorIdx: 0, groundY: [0.65, 3.10], doorY: [0.25, 3.10], winW: 1.00}),
      houseSeg(12.23, 16.50, [[99, C.brick]], [R1], {nBays: 2, winW: 1.00}),
      // Noorderstraat 56-H (s 16.50..24.39, y=1930, yt=12.66)
      houseSeg(16.50, 24.39, [[1.25, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 0, groundY: [1.45, 3.65], doorY: [1.35, 3.65], winW: 1.05,
      }),
      // Noorderstraat 54-O (s 24.39..32.64, y=1761, yt=8.43)
      houseSeg(24.39, 32.64, [[1.20, C.plinth], [99, C.brick]], [[4.10, 6.45]], {
        nBays: 3, doorIdx: 2, groundY: [1.45, 3.55], doorY: [1.35, 3.55], winW: 1.00,
      }),
      // Nieuwe Looiersdwarsstraat 1-H north edge (s 37.39..40.94, yt=8.73)
      houseSeg(37.39, 40.94, [[99, C.brick]], [[4.10, 6.45]], {nBays: 2, winW: 0.90}),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fNoorder);
      drawStoopAt(tools, F, 17.70, 1.20, 1.05, 0.85, true, fl(17.70));
      drawCorniceAt(tools, F, 16.60, 24.30, 12.15, 12.60, C.stone, 3, undefined, fl(20.44));
      drawStoopAt(tools, F, 31.35, 1.15, 1.00, 0.85, true, fl(31.35));
      drawCorniceAt(tools, F, 24.50, 32.50, 7.95, 8.38, C.stone, 3, undefined, fl(28.51));
    },
  };

  // West Nieuwe Looiersdwarsstraat front (N->S: #1-H -> #3-H -> #5-H -> #9 school/atelier)
  const fDwars: Front = {
    tag: 'w01-284',
    a: [-25.02, -26.90],
    b: [-38.44, 31.31],
    n: norm2(-0.9744, -0.2247),
    ownEdge: true,
    segs: [
      houseSeg(0.00, 5.51, [[99, C.brick]], [[4.05, 6.35]], {nBays: 2, doorIdx: 0, groundY: [0.65, 3.05], doorY: [0.25, 3.05], winW: 0.95}),
      houseSeg(6.27, 11.36, [[99, C.red]], [[4.05, 6.35]], {nBays: 2, doorIdx: 1, groundY: [0.65, 3.05], doorY: [0.25, 3.05], winW: 0.95}),
      houseSeg(13.71, 22.03, [[99, C.brick]], [R1, R2], {nBays: 3, doorIdx: 0, groundY: [0.65, 3.15], doorY: [0.25, 3.15], winW: 1.05}),
      // Nieuwe Looiersdwarsstraat 9 (s 22.03..59.73, y=1912, yt=11.53..13.39): split cleanly by d
      {
        s: [22.03, 36.33],
        bands: [[1.15, C.charcoal], [3.85, C.red], [4.55, C.stone], [99, C.red]],
        wins: [
          ...bayRow(22.03, 36.33, 4, [[1.35, 3.45], [5.15, 7.65], [8.35, 10.45]], {winW: 1.75, sashO: {depth: 0.20, edge: 0.08, bar: 0.06, frame: C.frame, cols: 3, bars: [1.05]}}),
        ],
      },
      {
        s: [36.33, 45.30],
        bands: [[1.15, C.charcoal], [3.85, C.red], [4.55, C.stone], [99, C.red]],
        wins: [
          ...bayRow(36.33, 45.30, 2, [[1.35, 3.45], [5.15, 7.65], [8.35, 10.45]], {winW: 1.85, sashO: {depth: 0.20, edge: 0.08, bar: 0.06, frame: C.frame, cols: 3, bars: [1.05]}}),
        ],
      },
      {
        s: [45.30, 59.73],
        bands: [[1.15, C.charcoal], [3.85, C.red], [4.55, C.stone], [99, C.red]],
        wins: [
          ...bayRow(45.30, 59.73, 4, [[1.35, 3.45], [5.15, 7.65], [8.35, 10.45]], {winW: 1.75, sashO: {depth: 0.20, edge: 0.08, bar: 0.06, frame: C.frame, cols: 3, bars: [1.05]}}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fDwars);
      drawStepGableAt(tools, F, 8.05, 7.80, 2.80, 8.20, C.red, 3, fl(8.05));
      drawPilastersAt(tools, F, [22.4, 29.1, 36.0, 45.6, 52.5, 59.3], 1.15, 10.9, 0.35, C.red, fl(29.1));
      drawCorniceAt(tools, F, 22.20, 36.20, 11.00, 11.45, C.stone, 4, undefined, fl(29.1));
      drawCorniceAt(tools, F, 45.40, 59.60, 11.00, 11.45, C.stone, 4, undefined, fl(52.5));
    },
  };

  // South-west corner wing of NLdwars 9 turning onto Nieuwe Looiersstraat
  const fNLooiersCorner: Front = {
    tag: 'w02-190',
    a: [-38.27, 31.56],
    b: [-13.61, 36.16],
    n: norm2(-0.1837, 0.9830),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 5.65],
        bands: [[1.15, C.charcoal], [3.85, C.red], [4.55, C.stone], [99, C.red]],
        wins: [
          ...bayRow(0.00, 5.65, 2, [[1.35, 3.45], [5.15, 7.65], [8.35, 10.45]], {winW: 1.55, sashO: {depth: 0.20, edge: 0.08, bar: 0.06, frame: C.frame, cols: 2, bars: [1.05]}}),
        ],
      },
      {
        s: [9.92, 15.60],
        bands: [[1.15, C.charcoal], [3.85, C.red], [4.55, C.stone], [99, C.red]],
        wins: [
          ...bayRow(9.92, 15.60, 2, [[1.35, 3.45], [5.15, 7.65], [8.35, 10.45]], {winW: 1.55, sashO: {depth: 0.20, edge: 0.08, bar: 0.06, frame: C.frame, cols: 2, bars: [1.05]}}),
        ],
      },
      {
        s: [19.43, 25.09],
        bands: [[1.15, C.charcoal], [3.85, C.red], [4.55, C.stone], [99, C.red]],
        wins: [
          ...bayRow(19.43, 25.09, 2, [[1.35, 3.45], [5.15, 7.65], [8.35, 10.45]], {winW: 1.55, sashO: {depth: 0.20, edge: 0.08, bar: 0.06, frame: C.frame, cols: 2, bars: [1.05]}}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fNLooiersCorner);
      drawPilastersAt(tools, F, [0.4, 5.4, 10.2, 15.3, 19.7, 24.7], 1.15, 10.9, 0.35, C.red, fl(2.8));
      drawCorniceAt(tools, F, 0.20, 5.55, 11.00, 11.45, C.stone, 2, undefined, fl(2.8));
      drawCorniceAt(tools, F, 10.05, 15.50, 11.00, 11.45, C.stone, 2, undefined, fl(12.7));
      drawCorniceAt(tools, F, 19.55, 24.90, 11.00, 11.45, C.stone, 2, undefined, fl(22.2));
    },
  };

  // South Nieuwe Looiersstraat 47-51 front (W->E: #47 -> #49 -> #51)
  const fNLooiers: Front = {
    tag: 'w04-191',
    a: [-12.67, 33.33],
    b: [68.41, 48.94],
    n: norm2(-0.1890, 0.9820),
    ownEdge: true,
    segs: [
      // Nieuwe Looiersstraat 47 (s 0..24.73, y=1809, yt=16.27): tall 4-storey curved brick block
      houseSeg(0.00, 24.73, [[1.20, C.plinth], [99, C.brick]], [R1, R2, R3, [12.85, 14.75]], {
        nBays: 8, doorIdx: 4, groundY: [1.45, 3.55], doorY: [1.35, 3.55], winW: 1.35,
      }),
      // Nieuwe Looiersstraat 49 (s 24.73..55.13, y=1837, yt=10.19): 1837 brick school wing
      {
        s: [24.73, 55.13],
        bands: [[4.05, C.brick], [4.55, C.stone], [99, C.brick]],
        wins: [
          ...bayRow(24.73, 55.13, 10, [[0.65, 3.45], [5.15, 8.55]], {winW: 1.65, sashO: SHOP(3, C.frame)}),
        ],
      },
      // Nieuwe Looiersstraat 51 (s 55.13..82.57, y=1968, yt=9.31): 1968 brick wing
      houseSeg(55.13, 82.57, [[99, C.brick]], [R1, R2], {
        nBays: 8, doorIdx: 3, groundY: [0.65, 2.95], doorY: [0.25, 2.95], winW: 1.45,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fNLooiers);
      drawBalconyAt(tools, F, 12.36, 7.15, 2.60, 0.85, C.stone, C.charcoal, fl(12.36));
      drawCorniceAt(tools, F, 0.20, 24.50, 15.65, 16.20, C.stone, 6, undefined, fl(12.36));
      drawCorniceAt(tools, F, 24.85, 55.00, 9.60, 10.18, C.stone, 8, undefined, fl(39.9));
      drawCorniceAt(tools, F, 55.25, 82.45, 8.85, 9.25, C.stone, 6, undefined, fl(68.8));
    },
  };

  // Exposed brick side & courtyard walls of school complex
  const fEast51: Front = {
    tag: 'w04-191',
    a: [68.82, 48.52],
    b: [71.04, 36.92],
    n: norm2(0.9822, 0.1879),
    ownEdge: true,
    segs: [houseSeg(0.80, 11.00, [[99, C.brick]], [R1, R2], {nBays: 3, winW: 1.00})],
  };

  const fEast60A: Front = {
    tag: 'w05-11',
    a: [11.98, -0.80],
    b: [15.77, -16.96],
    n: norm2(0.9736, 0.2283),
    ownEdge: true,
    segs: [houseSeg(6.30, 15.80, [[99, C.brick]], [R1, R2, R3], {nBays: 3, winW: 1.00})],
  };

  const fCourtNL: Front = {
    tag: 'w06-101',
    a: [-19.02, 16.89],
    b: [-15.47, -2.03],
    n: norm2(0.9829, 0.1844),
    ownEdge: true,
    segs: [houseSeg(1.00, 18.20, [[99, C.red]], [R1, R2], {nBays: 4, winW: 1.15})],
  };

  const fNorth51: Front = {
    tag: 'w05-11',
    a: [71.02, 37.01],
    b: [33.67, 29.85],
    n: norm2(0.1883, -0.9821),
    ownEdge: true,
    segs: [
      houseSeg(0.00, 3.57, [[99, C.brick]], [R1, R2], {nBays: 1, winW: 1.05}),
      houseSeg(8.71, 11.77, [[99, C.brick]], [R1, R2], {nBays: 1, winW: 1.05}),
      houseSeg(16.91, 19.97, [[99, C.brick]], [R1, R2], {nBays: 1, winW: 1.05}),
    ],
  };

  const {isPlain, zoneForWall} = defaultWeteringZone(src);

  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fNoorder, fDwars, fNLooiersCorner, fNLooiers, fEast51, fEast60A, fCourtNL]),
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: w => (w.len < 4.5 || w.yb > 1.0 || (w.cx > -20 && w.cx < -8 && w.cz > 15 && w.cz < 22) ? null : zoneForWall(w)),
    plain: w => isPlain(w) || w.len < 4.5 || w.yb > 1.0 || (w.cx > -20 && w.cx < -8 && w.cz > 15 && w.cz < 22),
  });
}
