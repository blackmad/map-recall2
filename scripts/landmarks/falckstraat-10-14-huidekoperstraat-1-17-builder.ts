import type {BuildingTools} from './cultural-builders';
import source from './falckstraat-10-14-huidekoperstraat-1-17-footprints.json';
import {
  buildAh08Ensemble,
  C,
  DOOR,
  drawCornice,
  drawPedimentDormer,
  drawPilasters,
  drawRusticatedPlinth,
  drawShopFascia,
  frontOutFn,
  houseSeg,
  norm2,
  prepareEnsembleShell,
  SASH,
  slab,
  type Front,
  type MultiPandSrc,
} from './ah08-west-kit';

/**
 * Falckstraat 10-14 & Huidekoperstraat 1-17 ensemble (11 contiguous pands,
 * including GM 213058 by C. Wiegand at Falckstraat 10-14 and 2014 infill at #13-17).
 */
export function buildFalckstraat1014Huidekoperstraat117(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // Huidekoperstraat west front N->S from Falckstraat 10 corner at s=0 to #17 at s=78.09
  const fHuidekoperWest: Front = {
    tag: 'w01-255',
    a: [-15.95, -30.63],
    b: [3.62, 44.97],
    n: norm2(-0.9681, 0.2506),
    ownEdge: true,
    segs: [
      // Falckstraat 10 west side (pand 7801, s 0..10.73, plus low wing 10.73..19.53)
      {
        s: [0.00, 10.73],
        bands: [[3.55, C.stone], [99, C.charcoal]],
        wins: [
          {s: 1.05, w: 0.90, y: [0.85, 3.05], o: SASH(2)},
          {s: 3.65, w: 1.15, y: [0.85, 3.05], o: SASH(2)},
          {s: 5.75, w: 0.90, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 8.95, w: 1.15, y: [0.85, 3.05], o: SASH(2)},
          ...[3.65, 5.75, 8.95].flatMap(s => [
            {s, w: 1.10, y: [4.15, 6.45] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.25, 9.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // Low garden/terrace wall between Falckstraat 10 and Huidekoperstraat 1
      {s: [10.73, 19.53], bands: [[99, C.charcoal]], wins: []},
      // Huidekoperstraat 1 (pand 7800, s 19.53..25.62, step 9.64)
      houseSeg(19.53, 25.62, {bays: 3, doorBay: 0, wallCol: C.charcoal, baseCol: C.stone, baseH: 3.35, ground: 'shop', rows: [[4.05, 6.35], [7.05, 9.05]], doorBack: C.dark}),
      // Huidekoperstraat 3 (pand 1726, s 25.62..31.78, step 9.99)
      houseSeg(25.62, 31.78, {bays: 3, doorBay: 2, wallCol: C.charcoal, baseCol: C.stone, baseH: 3.35, ground: 'shop', rows: [[4.05, 6.35], [7.05, 9.05]], doorBack: C.dark}),
      // Huidekoperstraat 5 (pand 9151, s 31.79..37.11, yt=11.63)
      houseSeg(31.79, 37.11, {bays: 3, doorBay: 0, wallCol: C.charcoal, baseCol: C.charcoal, baseH: 3.35, ground: 'shop', rows: [[4.05, 6.35], [7.05, 9.05]], doorBack: C.dark}),
      // Huidekoperstraat 7 (pand 9078, s 37.11..42.43, yt=11.51)
      houseSeg(37.11, 42.43, {bays: 3, doorBay: 2, wallCol: C.charcoal, baseCol: C.charcoal, baseH: 3.35, rows: [[4.05, 6.35], [7.05, 9.05]], doorBack: C.dark}),
      // Huidekoperstraat 9 (pand 1229, s 42.43..47.75, yt=11.52)
      houseSeg(42.43, 47.75, {bays: 3, doorBay: 0, wallCol: C.brick, rows: [[4.05, 6.35], [7.05, 9.05]], doorBack: C.dark}),
      // Huidekoperstraat 11 (pand 1230, s 47.76..53.09, yt=11.68)
      houseSeg(47.76, 53.09, {bays: 3, doorBay: 2, wallCol: C.brick, rows: [[4.05, 6.35], [7.05, 9.05]], doorBack: C.dark}),
      // Huidekoperstraat 13-15 (pand 9614, s 53.08..67.88, 2014 contemporary brick infill)
      {
        s: [53.08, 67.88],
        bands: [[99, C.red]],
        wins: [
          {s: 54.90, w: 0.90, y: [0.25, 2.95], o: DOOR(C.dark)},
          {s: 66.10, w: 0.90, y: [0.25, 2.95], o: DOOR(C.dark)},
          ...[59.1, 61.9].map(s => ({s, w: 1.35, y: [0.45, 2.95] as [number, number], o: SASH(2)})),
          ...[54.9, 59.1, 61.9, 66.1].flatMap(s => [
            {s, w: 1.35, y: [3.65, 6.25] as [number, number], o: SASH(2)},
            {s, w: 1.35, y: [6.85, 9.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // Huidekoperstraat 17 (pand 9613, s 68.11..78.09, 2014 contemporary brick infill)
      {
        s: [68.11, 78.09],
        bands: [[99, C.red]],
        wins: [
          {s: 70.10, w: 0.90, y: [0.25, 2.95], o: DOOR(C.dark)},
          {s: 72.50, w: 1.35, y: [0.45, 2.95], o: SASH(2)},
          {s: 76.20, w: 1.35, y: [0.45, 2.95], o: SASH(2)},
          ...[70.1, 72.5, 76.2].flatMap(s => [
            {s, w: 1.35, y: [3.65, 6.25] as [number, number], o: SASH(2)},
            {s, w: 1.35, y: [6.85, 9.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      const out = frontOutFn(src, fHuidekoperWest);
      drawRusticatedPlinth(tools, F, 0.15, 10.60, 3.55, C.stone, out(4.5) + 0.04);
      drawShopFascia(tools, F, 19.60, 31.70, 3.35, C.stone, undefined, out(25.6) + 0.08);
      drawCornice(tools, F, 0.15, 10.65, 9.85, 10.45, C.stone, 5, undefined, out(4.5) + 0.08);
      drawCornice(tools, F, 19.60, 53.00, 9.55, 10.15, C.stone, 14, 28.70, out(36.0) + 0.08);
      for (const ds of [22.5, 28.7, 34.4, 39.7]) {
        drawPedimentDormer(tools, F, ds, 10.25, 1.25, 1.30, out(ds) - 0.65, C.stone, C.flatRoof);
      }
    },
  };

  // Falckstraat 10-14 north front E->W from #14 at s=0 to #10 corner at s=20.23
  const fFalckNorth: Front = {
    tag: 'w05-342',
    a: [3.41, -36.69],
    b: [-16.01, -31.02],
    n: norm2(-0.2805, -0.9599),
    ownEdge: true,
    segs: [
      // #14 (1725, s 0..6.70), #12 (7797, s 6.70..13.53), #10 (7801, s 13.53..20.23)
      houseSeg(0.00, 6.70, {bays: 3, doorBay: 0, wallCol: C.charcoal, baseCol: C.stone, baseH: 3.55, rows: [[4.25, 6.65], [7.45, 9.55]], doorBack: C.dark}),
      houseSeg(6.70, 13.53, {bays: 3, doorBay: 0, wallCol: C.charcoal, baseCol: C.stone, baseH: 3.55, rows: [[4.25, 6.65], [7.45, 9.55]], doorBack: C.dark}),
      houseSeg(13.53, 20.23, {bays: 3, doorBay: 0, wallCol: C.charcoal, baseCol: C.stone, baseH: 3.55, rows: [[4.25, 6.65], [7.45, 9.55]], doorBack: C.dark}),
    ],
    extra: (tools, F) => {
      const out = frontOutFn(src, fFalckNorth);
      drawRusticatedPlinth(tools, F, 0.10, 20.10, 3.55, C.stone, out(10.0) + 0.04);
      // Central pedimented white window surrounds on #10 and #12
      drawPilasters(tools, F, [9.35, 10.85, 16.10, 17.65], 4.15, 6.80, 0.22, C.stone, out(13.5) + 0.06);
      slab(tools, F.f, 10.10, 6.80, 1.75, 0.28, 0.20, C.stone, out(10.1) + 0.06);
      slab(tools, F.f, 16.87, 6.80, 1.75, 0.28, 0.20, C.stone, out(16.9) + 0.06);
      drawCornice(tools, F, 0.10, 20.10, 10.15, 10.75, C.stone, 10, undefined, out(10.0) + 0.08);
    },
  };

  // Falckstraat 14 east side return (w02-74, S->N s 0..7.47)
  const fFalckEast: Front = {
    tag: 'w02-74',
    a: [5.53, -29.30],
    b: [3.41, -36.69],
    n: norm2(0.961, -0.277),
    ownEdge: true,
    segs: [
      {
        s: [0.0, 7.47],
        bands: [[3.55, C.stone], [99, C.brick]],
        wins: [
          ...[2.2, 5.2].flatMap(s => [
            {s, w: 1.05, y: [0.95, 3.05] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [4.25, 6.65] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [7.45, 9.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      const out = frontOutFn(src, fFalckEast);
      drawCornice(tools, F, 0.15, 7.30, 10.15, 10.75, C.stone, 4, undefined, out(3.7) + 0.08);
    },
  };

  buildAh08Ensemble(b, src, [fHuidekoperWest, fFalckNorth, fFalckEast], {
    wall: C.brick,
    wallFor: w => (w.yb > 11.0 ? C.stone : w.yt < 12.0 ? C.brick : C.charcoal),
  });
}
