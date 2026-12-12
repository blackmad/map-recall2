import type {BuildingTools} from './cultural-builders';
import source from './huidekoperstraat-22-32-nicolaas-witsenkade-39-45-footprints.json';
import {
  buildAh08Ensemble,
  C,
  DOOR,
  drawCornice,
  drawFrenchBalcony,
  drawPedimentDormer,
  drawSpeklagen,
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
 * Huidekoperstraat 22-32 & Nicolaas Witsenkade 39-45 ensemble (12 contiguous pands,
 * including GM 200178 along Nicolaas Witsenkade 39-45 and #22-30 contemporary infill).
 */
export function buildHuidekoperstraat2232NicolaasWitsenkade3945(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // Huidekoperstraat east front S->N from #32 at s=0 to #22 at s=109.22
  const fHuidekoper22East: Front = {
    tag: 'w03-75',
    a: [21.67, 18.82],
    b: [-5.54, -86.96],
    n: norm2(0.9685, -0.2491),
    ownEdge: true,
    segs: [
      // #32 / NWK 45 corner (8264, s 0..9.89 + 8262, s 12.13..19.08)
      {
        s: [0.00, 9.89],
        bands: [[0.85, C.plinth], [99, C.stone]],
        wins: [
          ...[1.2, 4.2, 6.8].flatMap(s => [
            {s, w: 1.10, y: [1.15, 3.45] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [4.25, 6.65] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [7.45, 9.65] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [10.45, 12.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        s: [12.13, 19.08],
        bands: [[0.85, C.plinth], [99, C.stone]],
        wins: [
          {s: 14.0, w: 0.90, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 17.0, w: 1.25, y: [1.15, 3.45], o: SASH(2)},
          ...[14.0, 17.0].flatMap(s => [
            {s, w: 1.15, y: [4.25, 6.65] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [7.45, 9.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #30 (1220, s 19.08..34.02, yt=12.14): modern glazed double bay + brick upper storey
      {
        s: [19.08, 34.02],
        bands: [[3.65, C.charcoal], [99, C.brick]],
        wins: [
          {s: 22.5, w: 2.35, y: [0.45, 3.05], o: SHOP(3)},
          {s: 26.5, w: 2.35, y: [0.45, 3.05], o: SHOP(3)},
          {s: 30.8, w: 0.90, y: [0.25, 2.85], o: DOOR(C.dark)},
          ...[22.5, 26.5, 30.8].flatMap(s => [
            {s, w: 1.35, y: [4.25, 6.55] as [number, number], o: SASH(2)},
            {s, w: 1.35, y: [7.35, 9.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #26-28 (1658, s 42.54..76.90): grey stone arched ground arcade + warm brick upper 4 storeys
      {
        s: [42.54, 76.90],
        bands: [[6.65, C.plinth], [99, C.stone]],
        wins: [
          ...[48.5, 55.0, 61.5, 68.0, 75.3].flatMap(s => [
            {s, w: 2.65, y: [0.45, 5.55] as [number, number], o: SHOP(3)},
            {s, w: 1.45, y: [7.35, 9.65] as [number, number], o: SASH(2)},
            {s, w: 1.45, y: [10.45, 12.65] as [number, number], o: SASH(2)},
            {s, w: 1.45, y: [13.45, 15.55] as [number, number], o: SASH(2)},
            {s, w: 1.35, y: [16.25, 18.05] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #22 (1223, s 82.05..109.22): dark charcoal contemporary office block
      {
        s: [82.05, 109.22],
        bands: [[99, C.charcoal]],
        wins: [
          ...[84.8, 88.8, 92.8, 96.8, 100.8, 104.8, 107.6].flatMap(s => [
            {s, w: 2.15, y: [0.55, 6.25] as [number, number], o: SHOP(2)},
            {s, w: 1.75, y: [10.25, 12.65] as [number, number], o: SASH(2)},
            {s, w: 1.75, y: [13.45, 15.65] as [number, number], o: SASH(2)},
            {s, w: 1.65, y: [16.45, 18.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      const out = frontOutFn(src, fHuidekoper22East);
      drawCornice(tools, F, 0.20, 9.80, 12.25, 12.85, C.stone, 4, undefined, out(5.0) + 0.08);
      drawCornice(tools, F, 42.65, 76.80, 18.85, 19.45, C.stone, 0, undefined, out(55.0) + 0.08);
      // Dark perforated spandrel panels between ground & 2nd floor on #22
      for (const sx of [84.8, 88.8, 92.8, 96.8, 100.8, 104.8, 107.6]) {
        slab(tools, F.f, sx, 6.65, 2.25, 3.05, 0.16, C.walnut, out(95.0) + 0.06);
      }
    },
  };

  // Nicolaas Witsenkade 39-45 south canal front W->E (w02-183, GM 200178)
  const fCanal3945: Front = {
    tag: 'w02-183',
    a: [-20.64, 16.76],
    b: [21.97, 18.88],
    n: norm2(-0.0497, 0.9988),
    ownEdge: true,
    segs: [
      // #39 (7753, s 0.55..3.38)
      {s: [0.55, 3.38], bands: [[0.85, C.plinth], [99, C.brick]], wins: [{s: 1.95, w: 1.15, y: [1.15, 3.45], o: SASH(2)}, {s: 1.95, w: 1.15, y: [4.25, 6.65], o: SASH(2)}, {s: 1.95, w: 1.10, y: [7.45, 9.65], o: SASH(2)}]},
      // #40 (8937, s 6.08..10.00)
      houseSeg(6.08, 10.00, {bays: 2, doorBay: 0, wallCol: C.brick, souterrainH: 0.85, rows: [[4.25, 6.65], [7.45, 9.65]], doorBack: C.dark}),
      // #41 (1219, s 9.98..15.29): cream stuccoed
      houseSeg(9.98, 15.29, {bays: 3, doorBay: 0, wallCol: C.stone, souterrainH: 0.85, rows: [[4.25, 6.65], [7.45, 9.65]], doorBack: C.dark}),
      // #42 (8259, s 15.29..21.03): brown brick
      houseSeg(15.29, 21.03, {bays: 3, doorBay: 2, wallCol: C.brick, souterrainH: 0.85, rows: [[4.25, 6.65], [7.45, 9.65]], doorBack: C.dark}),
      // #43 (8260, s 21.03..26.85): cream stuccoed
      houseSeg(21.03, 26.85, {bays: 3, doorBay: 0, wallCol: C.stone, souterrainH: 0.85, rows: [[4.25, 6.65], [7.45, 9.65]], doorBack: C.dark}),
      // #44 (8261, s 26.85..32.13): brown brick
      houseSeg(26.85, 32.13, {bays: 3, doorBay: 2, wallCol: C.brick, souterrainH: 0.85, rows: [[4.25, 6.65], [7.45, 9.65]], doorBack: C.dark}),
      // #45 (8263 + 8264, s 32.12..42.67): cream stuccoed double corner
      houseSeg(32.12, 36.41, {bays: 2, doorBay: 0, wallCol: C.stone, souterrainH: 0.85, rows: [[4.25, 6.65], [7.45, 9.65]], doorBack: C.dark}),
      houseSeg(37.12, 42.67, {bays: 3, doorBay: 1, wallCol: C.stone, souterrainH: 0.85, rows: [[4.25, 6.65], [7.45, 9.65]], doorBack: C.dark}),
    ],
    extra: (tools, F) => {
      const out = frontOutFn(src, fCanal3945);
      // Stone balconies on #41, #43, #45
      for (const bx of [12.6, 23.9, 39.9]) {
        slab(tools, F.f, bx, 4.00, 2.55, 0.22, 0.82, C.stone, out(bx) + 0.04);
        drawFrenchBalcony(tools, F, bx, 4.22, 2.45, 0.72, C.stone, C.walnut, out(bx) + 0.04);
      }
      drawSpeklagen(tools, F, 0.65, 42.55, [3.95, 7.15], C.stone, 0.16, out(20.0) + 0.08);
      drawCornice(tools, F, 0.65, 42.55, 10.55, 11.20, C.stone, 18, undefined, out(20.0) + 0.08);
      for (const ds of [8.0, 12.6, 18.1, 23.9, 29.5, 34.3, 39.9]) {
        drawPedimentDormer(tools, F, ds, 11.40, 1.35, 1.40, out(ds) - 0.65, C.stone, C.flatRoof);
      }
    },
  };

  // West elevation facing Pieter Pauwstraat (w01-270 + w04-270, N->S s 0..101.92)
  const fHuidekoper22West: Front = {
    tag: 'w01-270',
    a: [-20.17, -85.58],
    b: [-20.62, 16.34],
    n: norm2(-1.0000, -0.0044),
    ownEdge: true,
    segs: [
      // #22 (1223, s 0..30.55)
      {
        s: [0.00, 30.55],
        bands: [[99, C.charcoal]],
        wins: [
          ...[2.8, 7.2, 11.6, 16.0, 20.4, 24.8, 28.5].flatMap(s => [
            {s, w: 2.15, y: [0.55, 6.25] as [number, number], o: SHOP(2)},
            {s, w: 1.75, y: [10.25, 12.65] as [number, number], o: SASH(2)},
            {s, w: 1.75, y: [13.45, 15.65] as [number, number], o: SASH(2)},
            {s, w: 1.65, y: [16.45, 18.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #26-28 (1658, s 30.40..71.31)
      {
        s: [30.40, 71.31],
        bands: [[6.65, C.plinth], [99, C.stone]],
        wins: [
          ...[38.0, 48.0, 58.0, 66.0].flatMap(s => [
            {s, w: 2.65, y: [0.45, 5.55] as [number, number], o: SHOP(3)},
            {s, w: 1.45, y: [7.35, 9.65] as [number, number], o: SASH(2)},
            {s, w: 1.45, y: [10.45, 12.65] as [number, number], o: SASH(2)},
            {s, w: 1.45, y: [13.45, 15.55] as [number, number], o: SASH(2)},
            {s, w: 1.35, y: [16.25, 18.05] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #30 (1220, s 71.47..91.10) + #39 return (7753, s 91.20..101.92)
      houseSeg(71.47, 91.10, {bays: 5, doorBay: 0, wallCol: C.brick, baseCol: C.charcoal, baseH: 3.65, ground: 'shop', rows: [[4.35, 6.65], [7.45, 9.65], [10.45, 12.65]], doorBack: C.dark}),
      houseSeg(91.20, 101.92, {bays: 3, doorBay: 2, wallCol: C.brick, souterrainH: 0.85, rows: [[4.25, 6.65], [7.45, 9.65]], doorBack: C.dark}),
    ],
    extra: (tools, F) => {
      const out = frontOutFn(src, fHuidekoper22West);
      drawCornice(tools, F, 91.30, 101.80, 10.55, 11.20, C.stone, 4, undefined, out(96.0) + 0.08);
    },
  };

  // North end of #22 facing Weteringschans (w07-345)
  const fNorth22: Front = {
    tag: 'w07-345',
    a: [-9.43, -88.58],
    b: [-19.80, -85.91],
    n: norm2(-0.2499, -0.9683),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 10.71],
        bands: [[6.65, C.plinth], [99, C.brick]],
        wins: [
          {s: 3.2, w: 2.85, y: [0.45, 5.65], o: SHOP(3)},
          {s: 7.4, w: 2.85, y: [0.45, 5.65], o: SHOP(3)},
          ...[3.2, 7.4].flatMap(s => [
            {s, w: 1.45, y: [7.55, 9.95] as [number, number], o: SASH(2)},
            {s, w: 1.45, y: [10.85, 13.15] as [number, number], o: SASH(2)},
            {s, w: 1.45, y: [14.05, 16.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
  };

  buildAh08Ensemble(b, src, [fHuidekoper22East, fCanal3945, fHuidekoper22West, fNorth22], {
    wall: C.brick,
    wallFor: w => (w.yb > 11.0 ? C.stone : w.yt > 18.0 ? C.charcoal : C.brick),
  });
}
