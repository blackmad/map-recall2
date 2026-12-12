import type {BuildingTools} from './cultural-builders';
import source from './frederiksplein-34-54-weteringschans-269-275-footprints.json';
import {
  buildAh08Ensemble,
  C,
  DOOR,
  drawCornice,
  drawPedimentDormer,
  drawPilasters,
  drawShopFascia,
  drawStoop,
  frontOutFn,
  houseSeg,
  norm2,
  prepareEnsembleShell,
  SASH,
  SHOP,
  slab,
  type Front,
  type MultiPandSrc,
} from './ah08-west-kit';

/**
 * Frederiksplein 34-54 & Weteringschans 269-275 ensemble (9 contiguous pands,
 * including GM 205010, 205011, 205013, 205014, 205056).
 */
export function buildFrederiksplein3454Weteringschans269275(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // Frederiksplein east frontage S->N from #54 at s=0 to #34 at s=88.03
  const fFrederiksplein: Front = {
    tag: 'w02-75',
    a: [25.93, 25.37],
    b: [3.64, -59.78],
    n: norm2(0.9674, -0.2533),
    ownEdge: true,
    segs: [
      // Frederiksplein 54 (pand 8351, s 0..7.14): brown brick + white shopfront
      {
        s: [0.00, 7.14],
        bands: [[3.75, C.stone], [99, C.brick]],
        wins: [
          {s: 1.50, w: 1.55, y: [0.45, 2.95], o: SHOP(2)},
          {s: 3.78, w: 0.90, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 5.85, w: 1.55, y: [0.45, 2.95], o: SHOP(2)},
          ...[1.50, 3.78, 5.85].flatMap((s, idx) => [
            {s, w: idx === 1 ? 0.90 : 1.15, y: [4.35, 6.75] as [number, number], o: SASH(2)},
            {s, w: idx === 1 ? 0.90 : 1.15, y: [7.55, 9.85] as [number, number], o: SASH(2)},
            {s, w: idx === 1 ? 0.85 : 1.05, y: [10.65, 12.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // Frederiksplein 46-52 (pand 8352, s 9.40..16.56) & #42 (pand 8348, s 18.23..54.19): 5-storey limestone office building
      {
        s: [9.40, 54.19],
        bands: [[1.05, C.plinth], [99, C.stone]],
        wins: [
          // #46-52 (piece 9.40..16.56)
          ...[11.2, 13.0, 14.8].flatMap(s => [
            {s, w: 1.15, y: [1.35, 3.55] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [4.35, 6.65] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.35, 9.55] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [10.25, 12.45] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [13.15, 14.85] as [number, number], o: SASH(2)},
          ]),
          // #42 main entrance (piece 18.23..28.07)
          {s: 20.5, w: 1.15, y: [1.35, 3.55], o: SASH(2)},
          {s: 24.5, w: 3.10, y: [0.85, 3.55], o: SHOP(3)},
          // #42 regular window bays placed inside 3DBAG pieces (28.08..32.95, 33.04..39.47, 39.47..47.97, 47.97..54.19)
          ...[20.5, 29.5, 31.6, 34.8, 37.6, 41.4, 43.7, 46.1, 49.8, 52.3].flatMap((s, idx) => [
            ...(idx > 0 ? [{s, w: 1.15, y: [1.35, 3.55] as [number, number], o: SASH(2)}] : []),
            {s, w: 1.15, y: [4.35, 6.65] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.35, 9.55] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [10.25, 12.45] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [13.15, 14.75] as [number, number], o: SASH(2)},
          ]),
          {s: 24.5, w: 1.35, y: [4.35, 6.65], o: SASH(2)},
          {s: 24.5, w: 1.35, y: [7.35, 9.55], o: SASH(2)},
          {s: 24.5, w: 1.35, y: [10.25, 12.45], o: SASH(2)},
          {s: 24.5, w: 1.30, y: [13.15, 14.75], o: SASH(2)},
        ],
      },
      // Frederiksplein 40 (pand 8424, s 54.47..64.99): 1798 cream-stucco patrician house
      {
        s: [54.47, 64.99],
        bands: [[1.05, C.plinth], [99, C.stone]],
        wins: [
          {s: 56.30, w: 1.15, y: [1.35, 3.55], o: SASH(2)},
          {s: 59.75, w: 1.10, y: [0.35, 3.35], o: DOOR(C.dark)},
          {s: 63.15, w: 1.15, y: [1.35, 3.55], o: SASH(2)},
          ...[56.30, 59.75, 63.15].flatMap(s => [
            {s, w: 1.10, y: [4.35, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [7.55, 9.75] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [10.45, 12.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // Frederiksplein 38 (pand 8347, s 64.99..79.09): brown brick
      houseSeg(64.99, 79.09, {bays: 4, doorBay: 0, wallCol: C.brick, souterrainH: 0.95, rows: [[4.25, 6.55], [7.35, 9.45], [10.15, 11.75]], doorBack: C.dark}),
      // Frederiksplein 34 (pand 8425, s 79.82..88.03): brown brick + shopfront + central gable
      {
        s: [79.82, 88.03],
        bands: [[3.65, C.charcoal], [99, C.brick]],
        wins: [
          {s: 81.60, w: 2.10, y: [0.45, 2.85], o: SHOP(2)},
          {s: 84.65, w: 0.90, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 86.75, w: 1.35, y: [0.45, 2.85], o: SHOP(2)},
          ...[81.60, 84.65, 86.75].flatMap(s => [
            {s, w: 1.10, y: [4.35, 6.65] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [7.45, 9.65] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [10.45, 12.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      const out = frontOutFn(src, fFrederiksplein);
      drawShopFascia(tools, F, 0.10, 7.05, 3.45, C.stone, C.blue, out(3.5) + 0.08);
      drawCornice(tools, F, 0.10, 7.05, 13.40, 14.05, C.stone, 4, undefined, out(3.5) + 0.08);
      // #42 recessed wide entrance stoop + limestone cornice
      drawStoop(tools, F, 24.50, 3.40, 0.85, 1.35, true);
      drawCornice(tools, F, 9.45, 54.10, 14.95, 15.50, C.stone, 0, undefined, out(32.0) + 0.08);
      // #40 central carved stone balcony & pediment
      slab(tools, F.f, 59.75, 4.05, 2.35, 0.24, 0.88, C.stone, out(59.7) + 0.04);
      slab(tools, F.f, 59.75, 4.29, 2.30, 0.72, 0.14, C.stone, out(59.7) + 0.76);
      drawCornice(tools, F, 54.55, 64.90, 12.25, 12.75, C.stone, 5, undefined, out(59.7) + 0.08);
      drawCornice(tools, F, 65.05, 79.00, 11.80, 12.25, C.stone, 6, undefined, out(72.0) + 0.08);
      drawCornice(tools, F, 79.90, 87.95, 13.05, 13.65, C.stone, 4, undefined, out(84.0) + 0.08);
    },
  };

  // Weteringschans 269-275 south front W->E from #269 at s=0 to #54 at s=47.73
  const fWeteringschansSE: Front = {
    tag: 'w01-166',
    a: [-20.50, 37.73],
    b: [25.76, 25.96],
    n: norm2(0.2465, 0.9692),
    ownEdge: true,
    segs: [
      // W269 (1716, s 0..5.94), W271 (8350, s 5.94..10.49), W273 (8427, s 11.93..17.72)
      houseSeg(0.00, 5.94, {bays: 3, doorBay: 0, wallCol: C.brick, souterrainH: 0.75, rows: [[3.95, 6.25], [7.05, 9.15], [9.85, 11.55]], doorBack: C.dark}),
      houseSeg(5.94, 10.49, {bays: 2, doorBay: 1, wallCol: C.red, souterrainH: 0.75, rows: [[3.95, 6.25], [7.05, 9.15], [9.85, 11.55]], doorBack: C.dark}),
      houseSeg(11.93, 17.72, {bays: 3, doorBay: 0, wallCol: C.brick, baseCol: C.charcoal, baseH: 3.35, ground: 'shop', rows: [[4.05, 6.35], [7.15, 9.25], [9.95, 11.65]], doorBack: C.dark}),
      // W275 / Frederiksplein 54 low wing (8351, s 20.23..32.81, yt=8.56) & corner block (s 33.58..47.73)
      {
        s: [20.23, 32.81],
        bands: [[3.75, C.stone], [99, C.brick]],
        wins: [
          {s: 23.00, w: 3.60, y: [0.45, 2.95], o: SHOP(4)},
          {s: 26.50, w: 0.90, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 30.00, w: 3.60, y: [0.45, 2.95], o: SHOP(4)},
          ...[22.2, 26.5, 30.8].map(s => ({s, w: 1.35, y: [4.45, 6.75] as [number, number], o: SASH(2)})),
        ],
      },
      {
        s: [33.58, 47.73],
        bands: [[3.75, C.stone], [99, C.brick]],
        wins: [
          {s: 35.70, w: 2.30, y: [0.45, 2.95], o: SHOP(3)},
          {s: 41.25, w: 1.55, y: [0.45, 2.95], o: SHOP(2)},
          {s: 45.50, w: 2.20, y: [0.45, 2.95], o: SHOP(3)},
          ...[35.70, 41.25, 45.50].flatMap(s => [
            {s, w: 1.25, y: [4.35, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [7.55, 9.85] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [10.65, 12.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      const out = frontOutFn(src, fWeteringschansSE);
      drawShopFascia(tools, F, 20.30, 47.60, 3.45, C.stone, C.blue, out(33.0) + 0.08);
      drawPilasters(tools, F, [20.5, 25.4, 27.6, 32.6, 33.8, 37.8, 43.4, 47.5], 0.15, 3.45, 0.24, C.stone, out(33.0) + 0.08);
      drawCornice(tools, F, 0.10, 17.65, 11.75, 12.25, C.stone, 8, undefined, out(8.5) + 0.08);
      drawCornice(tools, F, 20.30, 32.75, 7.90, 8.45, C.stone, 6, undefined, out(26.5) + 0.08);
      drawCornice(tools, F, 33.65, 47.65, 13.40, 14.05, C.stone, 7, undefined, out(41.2) + 0.08);
      drawPedimentDormer(tools, F, 41.25, 14.20, 1.85, 1.65, out(41.2) - 0.65, C.stone, C.flatRoof);
    },
  };

  // W269 west return (w12-256, N->S s 0..8.48)
  const fW269West: Front = {
    tag: 'w12-256',
    a: [-16.53, 27.83],
    b: [-14.54, 36.07],
    n: norm2(-0.9721, 0.2348),
    ownEdge: true,
    segs: [
      {
        s: [0.0, 8.48],
        bands: [[0.75, C.plinth], [99, C.brick]],
        wins: [
          ...[2.2, 6.2].flatMap(s => [
            {s, w: 1.05, y: [1.15, 3.35] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [4.15, 6.35] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [7.15, 9.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      const out = frontOutFn(src, fW269West);
      drawCornice(tools, F, 0.15, 8.30, 11.75, 12.25, C.stone, 4, undefined, out(4.2) + 0.08);
    },
  };

  buildAh08Ensemble(b, src, [fFrederiksplein, fWeteringschansSE, fW269West], {
    wall: C.brick,
    wallFor: w => (w.yb > 11.0 ? C.stone : w.yt > 14.8 ? C.stone : C.brick),
  });
}
