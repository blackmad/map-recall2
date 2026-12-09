import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './raamgracht-4-12-groenburgwal-2-22-footprints.json';
import {
  bayRow,
  C,
  defaultZuiderkerkZone,
  DOOR,
  drawCorniceAt,
  drawGableTrimAt,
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
  RG,
  SASH,
  type MultiPandSrc,
} from './af08-north-kit';

/**
 * Raamgracht 4-12, Kloveniersburgwal 73-75 & Groenburgwal 2-22 (10 pands):
 * Raamgracht 12 bell-gable & Groenburgwal 4 cornice townhouse beside the grand 1914 red-brick
 * corner complex Kloveniersburgwal 73 / Raamgracht 4-8 with twin scrolled gables and stone portals,
 * Kloveniersburgwal 75 red-brick over stone ground arcade, Groenburgwal 2A 1600 stepped gable
 * with speklagen bands, charcoal #2, and Groenburgwal 14-22 canal/alley row.
 */
export function buildRaamgracht412Groenburgwal222(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // North Raamgracht canal front (Raamgracht 12 -> Groenburgwal 4 -> Kloveniersburgwal 73)
  const fRaam: Front = {
    tag: 'w01-17',
    a: [35.86, -2.98],
    b: [-17.97, -19.48],
    n: norm2(0.2931, -0.9561),
    ownEdge: true,
    segs: [
      // Raamgracht 12 (s 0.1..7.33, st=11.17, yt=15.55)
      houseSeg(0.10, 7.33, [[1.05, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 2, groundY: [1.15, 3.35], doorY: [1.05, 3.35], winW: 1.00,
      }),
      // Groenburgwal 4 / Raamgracht 10 (s 7.61..14.88, yt=15.29..16.78)
      houseSeg(7.61, 14.88, [[2.65, C.plinth], [99, C.charcoal]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, groundY: [1.10, 3.35], doorY: [1.05, 3.45], winW: 1.05,
      }),
      // Kloveniersburgwal 73 west wing / Raamgracht 6-8 (s 15.05..27.21, yt=14.84)
      houseSeg(15.05, 27.21, [[1.05, C.plinth], [99, C.charcoal]], [R1, R2, [9.95, 11.45]], {
        nBays: 4, doorIdx: 2, groundY: [1.15, 3.45], doorY: [1.05, 3.45], winW: 1.15,
      }),
      // Kloveniersburgwal 73 corner block (s 27.76..55.78, red brick with sandstone keystones & gables)
      {
        s: [27.76, 55.78],
        bands: [[1.15, C.plinth], [99, C.red]],
        wins: [
          ...bayRow(27.76, 36.55, 3, [[1.20, 3.45], [4.25, 6.75], [7.55, 10.05], [10.85, 13.05]], {margin: 0.55, winW: 1.10}),
          {s: 40.55, w: 1.65, y: [0.35, 3.45], o: DOOR(C.walnut)},
          ...bayRow(37.10, 44.00, 2, [[4.25, 6.75], [7.55, 10.05], [10.85, 13.05]], {margin: 0.70, winW: 1.10}),
          ...bayRow(44.95, 55.78, 4, [[1.20, 3.45], [4.25, 6.75], [7.55, 10.05], [10.85, 13.05]], {margin: 0.60, winW: 1.10}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fRaam);
      drawStoopAt(tools, F, 5.85, 1.55, 1.00, 1.05, true, fl(5.85));
      drawGableTrimAt(tools, F, 3.70, 11.15, 4.10, 15.20, C.stone, true, fl(3.70));
      drawStoopAt(tools, F, 9.15, 1.55, 1.00, 1.05, true, fl(9.15));
      drawCorniceAt(tools, F, 7.75, 14.75, 13.45, 14.35, C.stone, 3, 11.25, fl(11.25));
      drawStoopAt(tools, F, 22.90, 1.85, 1.00, 1.05, true, fl(22.90));
      drawCorniceAt(tools, F, 15.15, 27.10, 13.20, 14.05, C.stone, 4, undefined, fl(21.1));
      // Twin grand bell gables + cornices + portal surround on Kloveniersburgwal 73
      slab(tools, F.f, 40.55, 3.45, 2.35, 0.55, 0.24, C.stone, fl(40.55) - 0.08);
      drawGableTrimAt(tools, F, 31.30, 16.45, 4.80, 22.20, C.stone, true, fl(31.30));
      drawGableTrimAt(tools, F, 49.30, 16.45, 5.20, 21.60, C.stone, true, fl(49.30));
      drawCorniceAt(tools, F, 37.20, 44.00, 15.40, 16.35, C.stone, 3, undefined, fl(40.5));
      drawCorniceAt(tools, F, 53.70, 55.65, 15.40, 16.35, C.stone, 1, undefined, fl(54.7));
    },
  };

  // West Kloveniersburgwal canal front (#73 corner + #75)
  const fKlov: Front = {
    tag: 'w02-299',
    a: [-17.97, -19.48],
    b: [-29.00, 0.00],
    n: norm2(-0.8708, -0.4916),
    ownEdge: true,
    segs: [
      // Kloveniersburgwal 73 (s 0.30..13.03)
      {
        s: [0.30, 13.03],
        bands: [[1.15, C.plinth], [99, C.red]],
        wins: [
          ...bayRow(0.30, 9.60, 4, [[1.20, 3.45], [4.25, 6.75], [7.55, 10.05], [10.85, 13.05]], {margin: 0.45, winW: 1.05}),
          {s: 11.45, w: 1.65, y: [0.35, 3.45], o: DOOR(C.walnut)},
          ...bayRow(10.00, 13.03, 1, [[4.25, 6.75], [7.55, 10.05], [10.85, 13.05]], {margin: 0.65, winW: 1.05}),
        ],
      },
      // Kloveniersburgwal 75 (s 13.96..22.11)
      houseSeg(13.96, 22.11, [[3.55, C.plinth], [99, C.red]], [[4.15, 6.55], [7.25, 9.45]], {
        nBays: 3, doorIdx: 0, groundY: [0.85, 3.15], doorY: [0.30, 3.15], winW: 1.15,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fKlov);
      slab(tools, F.f, 11.45, 3.45, 2.35, 0.55, 0.24, C.stone, fl(11.45) - 0.08);
      drawGableTrimAt(tools, F, 6.95, 16.45, 5.20, 21.40, C.stone, true, fl(6.95));
      drawCorniceAt(tools, F, 0.40, 2.80, 15.40, 16.35, C.stone, 1, undefined, fl(1.6));
      drawCorniceAt(tools, F, 11.20, 12.95, 15.40, 16.35, C.stone, 1, undefined, fl(12.0));
      drawCorniceAt(tools, F, 14.10, 22.00, 11.15, 11.85, C.stone, 3, undefined, fl(18.0));
    },
  };

  // East Groenburgwal front (#2, #2A, #4 wing, #14, #16, #18, #20-22)
  const fGroen: Front = {
    tag: 'w05-120',
    a: [25.58, 15.75],
    b: [-3.00, 64.60],
    n: norm2(0.866, 0.50),
    ownEdge: true,
    segs: [
      // Groenburgwal 2 (s 0.53..5.78): charcoal brick, 2 bays
      {
        s: [0.53, 5.78],
        bands: [[1.15, C.plinth], [99, C.charcoal]],
        wins: bayRow(0.53, 5.78, 2, [[0.30, 1.10], [1.45, 3.45], R1, R2], {margin: 0.55, winW: 1.05}),
      },
      // Groenburgwal 2A (s 5.78..11.54): 1600 brown brick stepped gable with speklagen & right door
      houseSeg(5.78, 11.54, [[1.05, C.plinth], [99, C.brick]], [[4.10, 6.50]], {
        nBays: 3, doorIdx: 2, groundY: [1.15, 3.45], doorY: [1.05, 3.45], winW: 0.98,
        extraWins: [{s: 8.65, w: 1.10, y: [7.35, 9.65], o: SASH(2)}],
      }),
      // Groenburgwal 4 rear wing (s 14.28..20.17): white/cream plastered 2-storey wing
      houseSeg(14.28, 20.17, [[1.20, C.plinth], [99, C.stone]], [[4.10, 6.45]], {
        nBays: 3, doorIdx: 0, groundY: [1.05, 3.25], doorY: [0.35, 3.25], winW: 0.95,
      }),
      // Groenburgwal 14 (s 20.17..29.98): tall brown brick 4-storey
      houseSeg(20.17, 29.98, [[3.45, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 2, doorIdx: 0, groundY: [0.85, 3.15], doorY: [0.25, 3.15], winW: 1.00,
      }),
      // Groenburgwal 16 (s 30.18..37.00): pale cream plastered townhouse clear of end step
      houseSeg(30.18, 37.00, [[1.10, C.plinth], [99, C.stone]], [R1, R2, R3], {
        nBays: 2, doorIdx: 0, groundY: [1.05, 3.25], doorY: [0.30, 3.25], winW: 1.00,
      }),
      // Groenburgwal 18 (s 40.66..46.82): red-brown brick townhouse
      houseSeg(40.66, 46.82, [[1.05, C.plinth], [99, C.red]], [R1, R2], {
        nBays: 3, doorIdx: 2, groundY: [1.05, 3.25], doorY: [0.30, 3.25], winW: 0.95,
      }),
      // Groenburgwal 20-22 (s 46.82..55.85): brown brick 4-bay house with cornice
      houseSeg(46.82, 55.85, [[1.05, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 4, doorIdx: [0, 3], groundY: [1.05, 3.25], doorY: [0.30, 3.25], winW: 1.00,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fGroen);
      drawCorniceAt(tools, F, 0.80, 5.50, 9.65, 10.30, C.stone, 0, undefined, fl(3.15));
      drawStoopAt(tools, F, 10.45, 1.35, 0.95, 0.95, true, fl(10.45));
      drawSpeklagenAt(tools, F, 5.85, 11.45, [3.70, 5.20, 6.80, 8.60], C.stone, fl(8.65));
      drawStepGableAt(tools, F, 8.65, 7.15, 5.20, 12.10, C.stone, 4, fl(8.65));
      drawCorniceAt(tools, F, 20.50, 29.60, 16.40, 17.20, C.stone, 3, undefined, fl(25.0));
      drawCorniceAt(tools, F, 30.50, 39.40, 11.65, 12.35, C.stone, 3, undefined, fl(35.0));
      drawCorniceAt(tools, F, 40.95, 46.55, 10.00, 10.65, C.stone, 2, undefined, fl(43.7));
      drawCorniceAt(tools, F, 47.10, 55.55, 10.05, 10.75, C.stone, 4, undefined, fl(51.3));
    },
  };

  // Raamgracht 12 / Groenburgwal 2 east charcoal flank (w04-119, 16.6 m)
  const fRaam12E: Front = {
    tag: 'w04-119',
    a: [27.79, 11.54],
    b: [35.86, -2.98],
    n: norm2(0.8741, 0.4858),
    ownEdge: true,
    segs: [{
      s: [0, 16.28],
      bands: [[0.90, C.plinth], [99, C.charcoal]],
      wins: [5.40, 10.10].flatMap(s => [RG, R1, R2].map(y => ({s, w: 1.25, y, o: SASH(2)}))),
    }],
    extra: (tools, F) => {
      drawCorniceAt(tools, F, 0.20, 16.10, 10.85, 11.45, C.stone, 0);
    },
  };

  const {isPlain, zoneForWall} = defaultZuiderkerkZone(src);
  // Keep narrow (<1.5m) sloped-top interior seam quads welded in addShell instead of rebuilding them flat-topped.
  const fixedSurfaces = src.surfaces.map(sf => {
    if (sf.type !== 'WallSurface' || sf.rings[0]?.length !== 4) return sf;
    const r = sf.rings[0];
    const xs = r.map(p => p[0]), zs = r.map(p => p[2]), ys = r.map(p => p[1]);
    const span = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs));
    const tops = ys.filter(y => y > Math.min(...ys) + 0.5);
    if (span < 1.5 && tops.length === 2 && Math.abs(tops[0] - tops[1]) > 0.03) {
      const a = r[0], b2 = r[r.length - 1];
      if (a[1] > 1 && b2[1] > 1) return {...sf, rings: [[a, ...r.slice(1), [(a[0] + b2[0]) / 2, (a[1] + b2[1]) / 2, (a[2] + b2[2]) / 2]]]};
    }
    return sf;
  });
  buildHandBlock(b, {
    src: {...src, surfaces: fixedSurfaces} as never,
    fronts: orientFronts([fRaam, fKlov, fGroen, fRaam12E]),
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
