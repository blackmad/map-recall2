import type {BuildingTools} from './cultural-builders';
import source from './nicolaas-witsenkade-30-38-footprints.json';
import {
  buildAh08Ensemble,
  C,
  DOOR,
  drawCornice,
  drawFrenchBalcony,
  drawOrielBay,
  drawPedimentDormer,
  drawPilasters,
  drawSpeklagen,
  drawSteppedGableTrim,
  drawStoop,
  norm2,
  prepareEnsembleShell,
  SASH,
  SHOP,
  slab,
  type Front,
  type MultiPandSrc,
} from './ah08-west-kit';

/**
 * Nicolaas Witsenkade 30-38 & Nicolaas Witsenstraat 21 ensemble (7 contiguous pands,
 * including RM 518436 at #38, GM 214051 by H.H. Baanders at #33-36, and RM 518466 at #32).
 */
export function buildNicolaasWitsenkade3038(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // South canal frontage W->E from #30 at s=0 to #38 at s=60.8
  const fCanal: Front = {
    tag: 'w01-186',
    a: [-36.39, 5.66],
    b: [24.12, 11.96],
    n: norm2(-0.1035, 0.9946),
    ownEdge: true,
    segs: [
      // #30 (pand 7748, pieces 0..4.7, 4.7..7.7, 7.7..10.2, 10.2..12.3, 12.8..15.6, 17.0..20.3)
      {
        s: [0.0, 20.5],
        bands: [[0.95, C.plinth], [99, C.brick]],
        wins: [
          {s: 2.35, w: 1.25, y: [1.30, 3.45], o: SASH(2)},
          {s: 2.35, w: 1.20, y: [4.35, 6.75], o: SASH(2)},
          {s: 2.35, w: 1.15, y: [7.65, 9.85], o: SASH(2)},
          {s: 2.35, w: 1.10, y: [10.65, 12.45], o: SASH(2)},
          // Central portal bay (4.7..7.7)
          {s: 6.20, w: 1.15, y: [0.25, 3.15], o: DOOR(C.walnut)},
          {s: 6.20, w: 1.25, y: [4.35, 6.75], o: SASH(2)},
          {s: 6.20, w: 1.20, y: [7.65, 9.85], o: SASH(2)},
          {s: 6.20, w: 1.10, y: [10.65, 12.45], o: SASH(2)},
          // East bays of #30 inside separate wall pieces
          ...[8.95, 11.25, 14.20, 18.65].flatMap((s, idx) => [
            {s, w: idx === 2 ? 1.10 : 1.05, y: (idx === 2 ? [0.85, 3.35] : [1.25, 3.25]) as [number, number], o: idx === 2 ? DOOR(C.dark) : SASH(2)},
            {s, w: 1.05, y: [4.35, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.65, 9.85] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [10.65, 12.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #32 (pand 8940, RM 518466, s 20.5..27.1): buff brick with loggia & tower
      {
        s: [20.5, 27.1],
        bands: [[0.85, C.plinth], [99, C.stone]],
        wins: [
          {s: 21.85, w: 0.78, y: [0.25, 2.75], o: DOOR(C.walnut)},
          {s: 23.00, w: 0.78, y: [0.25, 2.75], o: DOOR(C.walnut)},
          {s: 25.10, w: 1.55, y: [1.10, 3.45], o: SASH(2)},
          {s: 21.85, w: 1.00, y: [4.25, 6.65], o: SASH(2)},
          {s: 25.10, w: 1.55, y: [4.25, 6.65], o: SASH(2)},
          {s: 21.85, w: 1.15, y: [7.65, 10.15], o: SASH(2)},
          {s: 25.10, w: 1.55, y: [7.65, 10.05], o: SASH(2)},
          {s: 21.85, w: 1.00, y: [11.20, 12.80], o: SASH(2)},
        ],
      },
      // #33 (pand 7749, Baanders, s 27.5..34.1): stepped gable + left stoop
      {
        s: [27.5, 34.1],
        bands: [[1.15, C.plinth], [99, C.red]],
        wins: [
          {s: 28.65, w: 0.90, y: [1.15, 3.45], o: DOOR(C.dark)},
          {s: 30.80, w: 1.15, y: [1.25, 3.55], o: SASH(2)},
          {s: 32.75, w: 1.15, y: [1.25, 3.55], o: SASH(2)},
          ...[28.65, 30.80, 32.75].flatMap(s => [
            {s, w: 1.10, y: [4.45, 6.85] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [7.65, 9.95] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [10.65, 12.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #34 (pand 7750, Baanders, s 34.1..40.5): left stoop + 2-storey projecting erker
      {
        s: [34.1, 40.5],
        bands: [[1.15, C.plinth], [99, C.red]],
        wins: [
          {s: 35.25, w: 0.90, y: [1.15, 3.45], o: DOOR(C.dark)},
          {s: 38.20, w: 1.55, y: [1.25, 3.55], o: SASH(2)},
          {s: 35.25, w: 1.05, y: [4.45, 6.85], o: SASH(2)},
          {s: 35.25, w: 1.05, y: [7.65, 9.95], o: SASH(2)},
          {s: 35.25, w: 1.00, y: [10.65, 12.65], o: SASH(2)},
          {s: 38.20, w: 1.45, y: [10.65, 12.65], o: SASH(2)},
        ],
      },
      // #35 (pand 7751, Baanders, s 40.5..46.8): left stoop + 2-storey projecting erker
      {
        s: [40.5, 46.8],
        bands: [[1.15, C.plinth], [99, C.red]],
        wins: [
          {s: 41.65, w: 0.90, y: [1.15, 3.45], o: DOOR(C.dark)},
          {s: 44.60, w: 1.55, y: [1.25, 3.55], o: SASH(2)},
          {s: 41.65, w: 1.05, y: [4.45, 6.85], o: SASH(2)},
          {s: 41.65, w: 1.05, y: [7.65, 9.95], o: SASH(2)},
          {s: 41.65, w: 1.00, y: [10.65, 12.65], o: SASH(2)},
          {s: 44.60, w: 1.45, y: [10.65, 12.65], o: SASH(2)},
        ],
      },
      // #36 (pand 7752, Baanders, s 46.8..53.1): 3 bays red brick with green-tile/stone bands
      {
        s: [46.8, 53.1],
        bands: [[1.15, C.plinth], [99, C.red]],
        wins: [
          {s: 47.95, w: 0.90, y: [1.15, 3.45], o: DOOR(C.dark)},
          {s: 50.00, w: 1.15, y: [1.25, 3.55], o: SASH(2)},
          {s: 51.85, w: 1.15, y: [1.25, 3.55], o: SASH(2)},
          ...[47.95, 50.00, 51.85].flatMap(s => [
            {s, w: 1.05, y: [4.45, 6.85] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.65, 9.95] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [10.65, 12.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #38 south canal pavilion (pand 8934, RM 518436, s 53.1..60.8, yt=11.38)
      {
        s: [53.1, 60.8],
        bands: [[0.85, C.plinth], [99, C.stone]],
        wins: [
          {s: 55.60, w: 1.15, y: [8.85, 10.45], o: SASH(1)},
          {s: 58.30, w: 1.15, y: [8.85, 10.45], o: SASH(1)},
        ],
      },
    ],
    extra: (tools, F) => {
      // #30 carved stone balcony over portal, rusticated quoins, French balconies, cornice & dormers
      drawPilasters(tools, F, [0.35, 4.95, 7.45], 1.0, 13.0, 0.34, C.stone, 0.08);
      slab(tools, F.f, 6.20, 4.05, 3.10, 0.28, 1.05, C.stone, 0.08);
      slab(tools, F.f, 6.20, 4.33, 3.04, 0.72, 0.16, C.stone, 0.93);
      for (const s of [2.35, 8.95, 14.20, 18.65]) {
        drawFrenchBalcony(tools, F, s, 4.35, 1.35, 0.32, C.stone, C.walnut, 0.08);
      }
      drawCornice(tools, F, 0.10, 20.20, 13.00, 13.80, C.stone, 10, undefined, 0.08);
      for (const ds of [2.35, 8.95, 15.00]) {
        drawPedimentDormer(tools, F, ds, 14.05, 1.45, 1.55, -0.65, C.stone, C.copper);
      }
      // #32 RM 518466 stone balustrade balcony, upper curved iron balcony & twin-arched attic tower
      slab(tools, F.f, 25.10, 4.05, 2.35, 0.24, 0.88, C.stone, 0.06);
      slab(tools, F.f, 25.10, 4.29, 2.30, 0.72, 0.14, C.stone, 0.76);
      drawFrenchBalcony(tools, F, 21.85, 7.65, 1.35, 0.45, C.stone, C.walnut, 0.06);
      drawCornice(tools, F, 20.55, 27.05, 13.05, 13.70, C.stone, 4, undefined, 0.06);
      slab(tools, F.f, 21.85, 13.70, 2.15, 2.75, 0.65, C.stone, -0.25);
      // #33-36 Baanders sandstone & green-glazed tile bands, stoops, balconies & 2-storey white erkers
      drawSpeklagen(tools, F, 27.55, 53.05, [4.05, 7.20, 10.25], C.stone, 0.16, 0.08);
      drawSpeklagen(tools, F, 27.55, 53.05, [3.85, 7.00, 10.05], C.copper, 0.12, 0.08);
      for (const sx of [28.65, 35.25, 41.65, 47.95]) {
        drawStoop(tools, F, sx, 1.25, 1.05, 0.75, true);
      }
      drawFrenchBalcony(tools, F, 30.80, 4.45, 1.85, 0.68, C.stone, C.walnut, 0.08);
      drawFrenchBalcony(tools, F, 30.80, 7.65, 1.85, 0.68, C.stone, C.walnut, 0.08);
      drawSteppedGableTrim(tools, F, 30.80, 13.80, 4.80, 19.20, C.red, false, 0.08);
      // Two-storey projecting white wooden bay windows (erkers) on #34 and #35
      drawOrielBay(tools, F, 38.20, 4.15, 10.05, 2.45, 0.85, C.stone, 0.08);
      drawOrielBay(tools, F, 44.60, 4.15, 10.05, 2.45, 0.85, C.stone, 0.08);
      drawCornice(tools, F, 34.15, 53.05, 13.20, 13.95, C.stone, 10, undefined, 0.08);
      // #38 south bay window + upper terrace eaves
      drawOrielBay(tools, F, 56.95, 4.15, 7.85, 2.95, 0.82, C.stone, 0.08);
      drawCornice(tools, F, 53.15, 60.75, 10.75, 11.35, C.stone, 4, undefined, 0.08);
    },
  };

  // Nicolaas Witsenkade 38 east wing & 1-storey terrace/garage on Pieter Pauwstraat (w04-90 + w06-91)
  const fPieterPauw38: Front = {
    tag: 'w04-90',
    a: [25.18, 10.95],
    b: [25.26, -13.00],
    n: norm2(1, 0.0033),
    ownEdge: true,
    segs: [
      // Villa wing (s 0.0..13.55, yt=11.39)
      {
        s: [0.0, 13.55],
        bands: [[0.85, C.plinth], [8.85, C.stone], [10.85, C.copper], [99, C.stone]],
        wins: [
          {s: 6.10, w: 0.85, y: [0.25, 2.55], o: SASH(1)},
          {s: 7.50, w: 0.85, y: [0.25, 2.55], o: SASH(1)},
          {s: 2.00, w: 0.95, y: [8.95, 10.45], o: SASH(1)},
          {s: 3.15, w: 0.95, y: [8.95, 10.45], o: SASH(1)},
          {s: 6.20, w: 0.95, y: [8.95, 10.45], o: SASH(1)},
          {s: 7.40, w: 0.95, y: [8.95, 10.45], o: SASH(1)},
          {s: 11.10, w: 1.05, y: [8.95, 10.45], o: SASH(1)},
        ],
      },
      // 1-storey garage/terrace wing (s 13.55..23.95, yt=3.30)
      {
        s: [13.55, 23.95],
        bands: [[0.45, C.plinth], [99, C.stone]],
        wins: [
          {s: 17.50, w: 2.55, y: [0.15, 2.55], o: SHOP(2, C.frame)},
        ],
      },
    ],
    extra: (tools, F) => {
      // Huge projecting white wooden bay window (erker) on #38 east wing + balcony rail
      drawOrielBay(tools, F, 6.80, 3.85, 8.35, 4.10, 1.15, C.stone, 0.10);
      slab(tools, F.f, 6.80, 8.45, 4.20, 0.72, 0.14, C.walnut, 1.05);
      // Decorative cornice + closely spaced bracket consoles along #38 east wing
      drawCornice(tools, F, 0.10, 13.45, 10.85, 11.40, C.stone, 12, undefined, 0.10);
      // Dark wrought-iron terrace balustrade atop the 1-storey garage wing (w06-91)
      slab(tools, F.f, 18.60, 3.30, 8.20, 0.16, 0.28, C.stone, 0.0);
      slab(tools, F.f, 18.60, 4.10, 8.10, 0.08, 0.08, C.walnut, 0.04);
      for (let rx = 14.8; rx <= 22.4; rx += 0.95) {
        slab(tools, F.f, rx, 3.45, 0.05, 0.65, 0.05, C.walnut, 0.04);
      }
    },
  };

  // Nicolaas Witsenstraat 21 west elevation of #30 (w02-276, N->S s 0..24.9)
  const fWitsenstraat: Front = {
    tag: 'w02-276',
    a: [-34.40, -19.19],
    b: [-36.39, 5.66],
    n: norm2(-0.995, -0.104),
    ownEdge: true,
    segs: [
      {
        s: [0.0, 24.90],
        bands: [[0.95, C.plinth], [99, C.brick]],
        wins: [
          ...[2.4, 6.9, 10.6, 14.3, 19.3, 22.8].flatMap(s => [
            {s, w: 1.15, y: [1.30, 3.45] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [4.35, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [7.65, 9.85] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [10.65, 12.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawSpeklagen(tools, F, 0.20, 24.70, [4.00], C.stone, 0.16, 0.16);
      for (const s of [2.4, 6.9, 10.6, 14.3, 19.3, 22.8]) {
        drawFrenchBalcony(tools, F, s, 4.35, 1.30, 0.30, C.stone, C.walnut, 0.16);
      }
      drawCornice(tools, F, 0.10, 24.80, 13.00, 13.80, C.stone, 12, undefined, 0.16);
      for (const ds of [4.5, 12.5, 21.0]) {
        drawPedimentDormer(tools, F, ds, 14.05, 1.45, 1.55, -0.45, C.stone, C.copper);
      }
    },
  };

  buildAh08Ensemble(b, src, [fCanal, fPieterPauw38, fWitsenstraat], {
    wall: C.brick,
    wallFor: w => (w.yb > 11.0 ? C.stone : w.yt < 12.0 ? C.stone : C.brick),
  });
}
