import type {BuildingTools} from './cultural-builders';
import source from './weteringschans-120-130-pieter-pauwstraat-2-4-footprints.json';
import {
  buildAh08Ensemble,
  C,
  DOOR,
  drawCornice,
  drawFrenchBalcony,
  drawPedimentDormer,
  drawPilasters,
  drawRusticatedPlinth,
  drawShopFascia,
  drawSpeklagen,
  houseSeg,
  norm2,
  prepareEnsembleShell,
  frontOutFn,
  RIBBON,
  SASH,
  SHOP,
  slab,
  type Front,
  type MultiPandSrc,
} from './ah08-west-kit';

/**
 * Weteringschans 120-130 & Pieter Pauwstraat 2-4 ensemble (8 contiguous pands,
 * including RM 512987 & GM 213055 by Z. Deenik & Zn at Weteringschans 126-128).
 */
export function buildWeteringschans120130PieterPauwstraat24(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // Weteringschans north frontage (E->W from #130 at s=0 to #120 at s=52.33)
  const fWeteringschans: Front = {
    tag: 'w01-6',
    a: [24.33, -10.07],
    b: [-27.75, -15.20],
    n: norm2(0.098, -0.9952),
    ownEdge: true,
    segs: [
      // Weteringschans 130 (pand 7770, splits at 3.13, 4.68, 6.80, 10.42, 15.17)
      {
        s: [0.0, 15.17],
        bands: [[3.65, C.charcoal], [99, C.red]],
        wins: [
          // Piece 1 (0.4..3.13)
          {s: 1.75, w: 1.65, y: [0.45, 2.85], o: SHOP(2)},
          {s: 1.75, w: 1.15, y: [4.25, 6.65], o: SASH(2)},
          {s: 1.75, w: 1.15, y: [7.45, 9.65], o: SASH(2)},
          {s: 1.75, w: 1.05, y: [10.45, 12.25], o: SASH(2)},
          // Piece 2 (3.13..4.68)
          {s: 3.90, w: 0.90, y: [0.25, 2.80], o: DOOR(C.walnut)},
          {s: 3.90, w: 0.95, y: [4.25, 6.65], o: SASH(1)},
          {s: 3.90, w: 0.95, y: [7.45, 9.65], o: SASH(1)},
          {s: 3.90, w: 0.90, y: [10.45, 12.25], o: SASH(1)},
          // Piece 3 (4.68..6.80)
          {s: 5.74, w: 1.35, y: [0.45, 2.85], o: SHOP(2)},
          {s: 5.74, w: 1.10, y: [4.25, 6.65], o: SASH(2)},
          {s: 5.74, w: 1.10, y: [7.45, 9.65], o: SASH(2)},
          {s: 5.74, w: 1.00, y: [10.45, 12.25], o: SASH(2)},
          // Piece 4 (6.80..10.42)
          {s: 8.61, w: 2.35, y: [0.45, 2.85], o: SHOP(3)},
          {s: 8.61, w: 1.15, y: [4.25, 6.65], o: SASH(2)},
          {s: 8.61, w: 1.15, y: [7.45, 9.65], o: SASH(2)},
          {s: 8.61, w: 1.05, y: [10.45, 12.25], o: SASH(2)},
          // Piece 5 (10.42..15.17)
          {s: 11.90, w: 1.75, y: [0.45, 2.85], o: SHOP(2)},
          {s: 14.00, w: 0.95, y: [0.25, 2.80], o: DOOR(C.walnut)},
          ...[11.90, 14.00].flatMap(s => [
            {s, w: 1.10, y: [4.25, 6.65] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [7.45, 9.65] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [10.45, 12.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // Weteringschans 128 (pand 7769, s 15.17..22.60): east half of Deenik Neo-Renaissance pair
      {
        s: [15.17, 22.60],
        bands: [[0.95, C.plinth], [3.95, C.stone], [99, C.red]],
        wins: [
          {s: 16.50, w: 1.15, y: [0.25, 0.80], o: SASH(2)},
          {s: 18.85, w: 1.15, y: [0.25, 0.80], o: SASH(2)},
          {s: 16.50, w: 1.15, y: [1.30, 3.45], o: SASH(2)},
          {s: 18.85, w: 1.15, y: [1.30, 3.45], o: SASH(2)},
          {s: 21.25, w: 0.95, y: [1.10, 3.45], o: DOOR(C.walnut)},
          ...[16.50, 18.85, 21.25].flatMap(s => [
            {s, w: 1.10, y: [4.45, 6.85] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [7.65, 9.95] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [10.65, 12.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // Weteringschans 126 (pand 7768, s 22.60..30.00): west half of Deenik Neo-Renaissance pair
      {
        s: [22.60, 30.00],
        bands: [[0.95, C.plinth], [3.95, C.stone], [99, C.red]],
        wins: [
          {s: 26.30, w: 1.15, y: [0.25, 0.80], o: SASH(2)},
          {s: 28.65, w: 1.15, y: [0.25, 0.80], o: SASH(2)},
          {s: 23.95, w: 0.95, y: [1.10, 3.45], o: DOOR(C.walnut)},
          {s: 26.30, w: 1.15, y: [1.30, 3.45], o: SASH(2)},
          {s: 28.65, w: 1.15, y: [1.30, 3.45], o: SASH(2)},
          ...[23.95, 26.30, 28.65].flatMap(s => [
            {s, w: 1.10, y: [4.45, 6.85] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [7.65, 9.95] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [10.65, 12.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // Weteringschans 124 (pand 7767, s 30.00..37.50)
      houseSeg(30.00, 37.50, {bays: 3, doorBay: 2, wallCol: C.brick, souterrainH: 0.95, rows: [[4.35, 6.75], [7.55, 9.85], [10.55, 12.45]], doorBack: C.walnut}),
      // Weteringschans 122 (pand 7766, s 37.50..45.00)
      houseSeg(37.50, 45.00, {bays: 3, doorBay: 2, wallCol: C.red, souterrainH: 0.95, rows: [[4.35, 6.75], [7.55, 9.85], [10.55, 12.45]], doorBack: C.walnut}),
      // Weteringschans 120 (pand 7795, s 45.00..52.33)
      houseSeg(45.00, 52.33, {bays: 3, doorBay: 2, wallCol: C.brick, souterrainH: 0.95, rows: [[4.35, 6.75], [7.55, 9.85], [10.55, 12.45]], doorBack: C.walnut}),
    ],
    extra: (tools, F) => {
      // Sandstone speklagen across Weteringschans 120-130
      drawSpeklagen(tools, F, 0.20, 15.10, [4.05, 7.15, 10.15], C.stone, 0.16, 0.08);
      drawSpeklagen(tools, F, 30.10, 52.10, [4.05, 7.15, 10.15], C.stone, 0.16, 0.08);
      // Rusticated ground floor & twin carved balconies on Weteringschans 126-128 (Deenik)
      drawRusticatedPlinth(tools, F, 15.20, 20.55, 3.95, C.stone, 0.0);
      drawRusticatedPlinth(tools, F, 24.65, 29.95, 3.95, C.stone, 0.0);
      drawSpeklagen(tools, F, 15.20, 29.95, [7.20, 10.20], C.stone, 0.16, 0.08);
      for (const bx of [18.85, 26.30]) {
        slab(tools, F.f, bx, 4.05, 2.50, 0.24, 0.92, C.stone, 0.04);
        slab(tools, F.f, bx, 4.29, 2.46, 0.72, 0.16, C.stone, 0.76);
        slab(tools, F.f, bx - 0.85, 3.65, 0.26, 0.42, 0.72, C.stone, 0.04);
        slab(tools, F.f, bx + 0.85, 3.65, 0.26, 0.42, 0.72, C.stone, 0.04);
      }
      // Central stepped attic pavilion over 126-128
      slab(tools, F.f, 22.60, 14.00, 4.20, 3.20, 0.65, C.stone, -0.35);
      slab(tools, F.f, 22.60, 14.55, 1.30, 1.60, 0.12, C.flatRoof, 0.22);
      // Projecting 1st-floor stone balconies on 120, 122, 124
      for (const bx of [33.75, 41.25, 48.66]) {
        slab(tools, F.f, bx, 4.00, 2.10, 0.22, 0.78, C.stone, 0.04);
        slab(tools, F.f, bx, 4.22, 2.06, 0.68, 0.14, C.stone, 0.64);
      }
      // French balconies on #130
      drawFrenchBalcony(tools, F, 5.74, 4.25, 1.30, 0.35, C.stone, C.walnut, 0.08);
      drawFrenchBalcony(tools, F, 11.90, 4.25, 1.30, 0.35, C.stone, C.walnut, 0.08);
      // Cornices and dormers
      drawCornice(tools, F, 0.10, 15.10, 13.00, 13.70, C.stone, 8, undefined, 0.08);
      drawCornice(tools, F, 15.20, 29.95, 13.25, 14.00, C.stone, 10, undefined, 0.08);
      drawCornice(tools, F, 30.05, 52.20, 13.15, 13.85, C.stone, 12, undefined, 0.08);
      for (const ds of [3.90, 10.40, 33.75, 41.25, 48.66]) {
        drawPedimentDormer(tools, F, ds, 14.05, 1.45, 1.55, -0.75, C.stone, C.flatRoof);
      }
    },
  };

  // Pieter Pauwstraat east frontage (S->N from PP4 at s=0 to W130 corner at s=31.49)
  const fPieterPauw: Front = {
    tag: 'w06-90',
    a: [24.10, 21.42],
    b: [24.33, -10.07],
    n: norm2(1, 0.0073),
    ownEdge: true,
    segs: [
      // Pieter Pauwstraat 4 (pand 7756, s 0..6.14, yt=16.10)
      houseSeg(0.0, 6.14, {bays: 3, doorBay: 0, wallCol: C.brick, baseCol: C.walnut, baseH: 3.35, ground: 'shop', rows: [[4.15, 6.55], [7.35, 9.65], [10.45, 12.45]], doorBack: C.walnut}),
      // Pieter Pauwstraat 2A (pand 7771, s 6.14..11.65, yt=16.61)
      houseSeg(6.14, 11.65, {bays: 3, doorBay: 2, wallCol: C.brick, baseCol: C.walnut, baseH: 3.35, ground: 'shop', rows: [[4.15, 6.55], [7.35, 9.65], [10.45, 12.45]], doorBack: C.walnut}),
      // Pieter Pauwstraat 2 wing (pand 7770, s 11.65..17.60, yt=12.75): grey-brick 1930s infill
      {
        s: [11.65, 17.60],
        bands: [[99, C.stone]],
        wins: [
          {s: 12.45, w: 0.85, y: [0.25, 2.75], o: DOOR(C.dark)},
          {s: 14.55, w: 2.35, y: [0.25, 2.75], o: DOOR(C.charcoal)},
          {s: 16.65, w: 0.85, y: [0.25, 2.75], o: DOOR(C.charcoal)},
          {s: 13.70, w: 1.55, y: [4.25, 5.95], o: SASH(2)},
          {s: 15.65, w: 1.55, y: [4.25, 5.95], o: SASH(2)},
          {s: 14.65, w: 4.50, y: [7.25, 9.35], o: RIBBON(4, 1)},
        ],
      },
      // Weteringschans 130 east return (pand 7770, s 17.60..31.49)
      {
        s: [17.60, 31.49],
        bands: [[3.65, C.charcoal], [99, C.red]],
        wins: [
          {s: 20.50, w: 3.20, y: [0.45, 2.85], o: SHOP(3)},
          {s: 23.60, w: 0.90, y: [0.25, 2.80], o: DOOR(C.walnut)},
          {s: 28.60, w: 3.10, y: [0.45, 2.85], o: SHOP(3)},
          ...[19.60, 22.00, 28.60].flatMap(s => [
            {s, w: 1.15, y: [4.25, 6.65] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.45, 9.65] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [10.45, 12.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      const out = frontOutFn(src, fPieterPauw);
      drawShopFascia(tools, F, 0.10, 11.55, 3.35, C.walnut, undefined, out(5.8) + 0.08);
      drawSpeklagen(tools, F, 0.10, 11.55, [4.05, 7.15, 10.15], C.stone, 0.16, out(5.8) + 0.08);
      drawSpeklagen(tools, F, 17.70, 31.40, [4.05, 7.15, 10.15], C.stone, 0.16, out(24.5) + 0.08);
      // PP2 projecting 1st-floor brick parapet & deep white eaves
      slab(tools, F.f, 14.65, 3.25, 4.90, 0.95, 0.42, C.stone, out(14.65) + 0.04);
      slab(tools, F.f, 14.65, 9.65, 5.40, 0.24, 0.72, C.stone, out(14.65) + 0.04);
      drawPedimentDormer(tools, F, 14.65, 10.10, 3.80, 1.55, out(14.65) - 0.65, C.stone, C.flatRoof);
      drawCornice(tools, F, 0.10, 11.55, 13.05, 13.70, C.stone, 6, 8.90, out(5.8) + 0.08);
      drawCornice(tools, F, 17.70, 31.40, 13.00, 13.70, C.stone, 6, undefined, out(24.5) + 0.08);
    },
  };

  // Weteringschans 120 west return facing Nicolaas Witsenstraat (w03-276, N->S s 0..16.2)
  const fWitsenWest: Front = {
    tag: 'w03-276',
    a: [-27.75, -15.20],
    b: [-29.35, 0.92],
    n: norm2(-0.9951, -0.0988),
    ownEdge: true,
    segs: [
      {
        s: [0.0, 16.20],
        bands: [[0.95, C.plinth], [99, C.brick]],
        wins: [
          ...[3.50, 11.50].flatMap(s => [
            {s, w: 1.25, y: [1.35, 3.55] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [4.45, 6.85] as [number, number], o: SASH(2)},
            {s, w: 1.20, y: [7.65, 9.95] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [10.65, 12.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawSpeklagen(tools, F, 0.15, 16.05, [4.05, 7.15, 10.15], C.stone, 0.16, 0.0);
      drawCornice(tools, F, 0.15, 16.05, 13.15, 13.85, C.stone, 6, undefined, 0.0);
    },
  };

  buildAh08Ensemble(b, src, [fWeteringschans, fPieterPauw, fWitsenWest], {
    wall: C.brick,
    wallFor: w => (w.yb > 11.0 ? C.stone : w.yt < 6.5 ? C.stone : C.brick),
  });
}
