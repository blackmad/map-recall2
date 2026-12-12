import type {BuildingTools} from './cultural-builders';
import source from './falckstraat-8-huidekoperstraat-4-18-footprints.json';
import {
  buildAh08Ensemble,
  C,
  DOOR,
  drawCornice,
  drawPedimentDormer,
  drawRusticatedPlinth,
  drawSpeklagen,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  SASH,
  type Front,
  type MultiPandSrc,
  type Win,
} from './ah08-west-kit';

/**
 * Falckstraat 8 & Huidekoperstraat 4-18 ensemble (9 contiguous pands, Rijksmonument 518435).
 */
export function buildFalckstraat8Huidekoperstraat418(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // Build uniform RM 518435 Eclectic bays strictly inside 3DBAG wall pieces along Huidekoperstraat
  const pieceBays: {s: number; door?: boolean}[] = [
    // #18 (1231)
    {s: 1.72, door: true}, {s: 4.89}, {s: 7.92, door: true},
    // #16 (7803)
    {s: 11.22, door: true}, {s: 14.33}, {s: 17.38, door: true},
    // #14 (7804)
    {s: 20.71, door: true}, {s: 26.86, door: true},
    // #12 (7805)
    {s: 30.19, door: true}, {s: 32.98}, {s: 36.71, door: true},
    // #10 (7806)
    {s: 39.50, door: true}, {s: 45.82, door: true},
    // #8 (7807)
    {s: 49.21, door: true}, {s: 52.36}, {s: 54.87, door: true},
    // #6 (7799)
    {s: 58.53, door: true}, {s: 61.76}, {s: 64.83, door: true},
    // #4 (7798)
    {s: 67.99, door: true}, {s: 71.08}, {s: 74.36, door: true},
    // Falck 8 corner (7796)
    {s: 77.78},
  ];
  const eastWins: Win[] = pieceBays.flatMap(({s, door}) => [
    door
      ? {s, w: 0.95, y: [0.30, 3.10] as [number, number], o: DOOR(C.dark)}
      : {s, w: 1.15, y: [0.95, 3.25] as [number, number], o: SASH(2)},
    {s, w: 1.10, y: [4.25, 6.65] as [number, number], o: SASH(2)},
    {s, w: 1.10, y: [7.45, 9.75] as [number, number], o: SASH(2)},
    {s, w: 1.00, y: [10.45, 12.25] as [number, number], o: SASH(2)},
  ]);

  const fHuidekoperEast: Front = {
    tag: 'w01-75',
    a: [16.12, 39.85],
    b: [-3.84, -36.55],
    n: norm2(0.9675, -0.2528),
    ownEdge: true,
    segs: [{s: [0.00, 78.96], bands: [[3.65, C.stone], [99, C.brick]], wins: eastWins}],
    extra: (tools, F) => {
      const out = frontOutFn(src, fHuidekoperEast);
      drawRusticatedPlinth(tools, F, 0.20, 78.80, 3.65, C.stone, 0.20);
      drawSpeklagen(tools, F, 0.20, 78.80, [4.05, 7.15, 10.15], C.stone, 0.16, 0.20);
      drawCornice(tools, F, 0.20, 78.80, 12.95, 13.65, C.stone, 26, undefined, 0.20);
      for (const ds of [4.89, 14.33, 23.80, 32.98, 42.60, 52.36, 61.76, 71.08]) {
        drawPedimentDormer(tools, F, ds, 13.85, 1.45, 1.50, out(ds) - 0.65, C.stone, C.flatRoof);
      }
    },
  };

  // Falckstraat 8 north corner front (w02-346, E->W s 0..11.83)
  const fFalck8North: Front = {
    tag: 'w02-346',
    a: [-5.80, -37.24],
    b: [-18.76, -33.69],
    n: norm2(-0.2644, -0.9644),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 11.83],
        bands: [[3.65, C.stone], [99, C.brick]],
        wins: [
          {s: 1.50, w: 1.15, y: [0.95, 3.25], o: SASH(2)},
          {s: 5.50, w: 1.25, y: [0.95, 3.25], o: SASH(2)},
          {s: 8.50, w: 1.15, y: [0.95, 3.25], o: SASH(2)},
          {s: 10.80, w: 0.90, y: [0.30, 3.10], o: DOOR(C.dark)},
          ...[1.50, 5.50, 8.50, 10.80].flatMap(s => [
            {s, w: 1.10, y: [4.25, 6.65] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [7.45, 9.75] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [10.45, 12.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      const out = frontOutFn(src, fFalck8North);
      drawRusticatedPlinth(tools, F, 0.20, 11.60, 3.65, C.stone, out(6.0) + 0.04);
      drawSpeklagen(tools, F, 0.20, 11.60, [4.05, 7.15, 10.15], C.stone, 0.16, out(6.0) + 0.08);
      drawCornice(tools, F, 0.20, 11.60, 12.95, 13.65, C.stone, 5, undefined, out(6.0) + 0.08);
    },
  };

  buildAh08Ensemble(b, src, [fHuidekoperEast, fFalck8North], {
    wall: C.brick,
    wallFor: w => (w.yb > 11.0 ? C.stone : C.brick),
  });
}
