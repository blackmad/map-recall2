import type {BuildingTools} from './cultural-builders';
import source from './fokke-simonszstraat-26-42-footprints.json';
import {
  bayCentre,
  buildAh03Ensemble,
  C,
  DOOR,
  drawBoxDormer,
  drawCornice,
  drawShopFascia,
  drawSpeklagen,
  drawStoop,
  houseSeg,
  norm2,
  prepareEnsembleShell,
  SASH,
  SHOP,
  slab,
  type Front,
  type MultiPandSrc,
} from './ah03-se-kit';

/**
 * Fokke Simonszstraat 26A-42 & Lijnbaansgracht 333-339 ensemble (12 contiguous pands,
 * including Rijksmonumenten 3658, 3659, 3660 — trio of 1665 weaver houses).
 */
export function buildFokkeSimonszstraat2642(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // Fokke Simonszstraat south-side frontage (E->W from #42 at s=1.61 to #26A at s=39.57)
  const fFokke: Front = {
    tag: 'w01-8',
    a: [36.0, -0.5],
    b: [-5.0, -6.5],
    n: norm2(0.145, -0.989),
    ownEdge: true,
    segs: [
      // #40-42 (pand 11, splits at 2.84, 5.13, 7.26, 11.19)
      {
        s: [1.61, 11.19],
        bands: [[0.55, C.charcoal], [99, C.brick]],
        wins: [
          {s: 2.22, w: 0.72, y: [0.35, 2.75], o: DOOR(C.dark)},
          {s: 2.22, w: 0.78, y: [3.85, 6.25], o: SASH(1)},
          {s: 2.22, w: 0.78, y: [7.05, 9.25], o: SASH(1)},
          {s: 3.98, w: 1.25, y: [0.55, 2.85], o: SHOP(2)},
          {s: 3.98, w: 1.15, y: [3.85, 6.35], o: SASH(2)},
          {s: 3.98, w: 1.15, y: [7.15, 9.45], o: SASH(2)},
          {s: 3.98, w: 1.05, y: [10.15, 11.95], o: SASH(2)},
          {s: 6.19, w: 1.15, y: [0.35, 2.75], o: SASH(2)},
          {s: 6.19, w: 1.10, y: [3.85, 6.35], o: SASH(2)},
          {s: 6.19, w: 1.10, y: [7.15, 9.35], o: SASH(2)},
          {s: 8.35, w: 0.90, y: [0.35, 2.75], o: DOOR(C.dark)},
          {s: 10.15, w: 1.25, y: [0.55, 2.85], o: SHOP(2)},
          ...[8.35, 10.15].flatMap(s => [
            {s, w: 1.10, y: [3.85, 6.35] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [7.15, 9.45] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [10.15, 12.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #38 (pand 9, s 11.19..14.86, yt=13.4): brown brick + speklagen
      houseSeg(11.19, 14.86, {bays: 2, doorBay: 1, wallCol: C.brick, souterrainH: 0.85, rows: [[4.15, 6.65], [7.45, 9.65]]}),
      // #36 (pand 7, splits at 16.11, 18.31)
      {
        s: [15.19, 19.18],
        bands: [[0.85, C.charcoal], [99, C.brick]],
        wins: [
          {s: 15.65, w: 0.55, y: [0.95, 2.85], o: DOOR(C.dark)},
          {s: 17.21, w: 1.25, y: [1.05, 3.35], o: SASH(2)},
          {s: 18.74, w: 0.55, y: [1.05, 3.15], o: SASH(1)},
          {s: 17.21, w: 1.25, y: [4.25, 6.75], o: SASH(2)},
          {s: 17.21, w: 1.25, y: [7.55, 9.95], o: SASH(2)},
          {s: 17.21, w: 1.15, y: [10.65, 12.85], o: SASH(2)},
        ],
      },
      // #34 (pand 6, split at 20.66, s 19.18..23.14)
      {
        s: [19.18, 23.14],
        bands: [[0.85, C.charcoal], [99, C.red]],
        wins: [
          {s: 19.92, w: 0.85, y: [0.95, 3.05], o: DOOR(C.dark)},
          {s: 21.90, w: 1.35, y: [1.05, 3.35], o: SASH(2)},
          ...[19.92, 21.90].flatMap(s => [
            {s, w: 1.00, y: [4.25, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [7.55, 9.95] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [10.65, 12.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #32 (pand 4, split at 23.95, s 23.14..27.23; place openings inside main 23.95..27.23 piece)
      {
        s: [23.14, 27.23],
        bands: [[0.85, C.charcoal], [99, C.brick]],
        wins: [
          {s: 24.65, w: 0.80, y: [0.95, 2.95], o: DOOR(C.dark)},
          {s: 26.25, w: 1.25, y: [1.05, 3.35], o: SASH(2)},
          ...[24.65, 26.25].flatMap(s => [
            {s, w: 1.05, y: [4.25, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.55, 9.95] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [10.65, 12.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #28-30 (pand 2, s 27.23..33.38, yt=12.0, step=9.4): lower brick house
      houseSeg(27.23, 33.38, {bays: 3, doorBay: 0, wallCol: C.red, souterrainH: 0.55, rows: [[3.75, 6.05], [6.75, 8.75]]}),
      // #26A (pand 0, splits at 35.46, 36.71, s 33.38..39.57)
      {
        s: [33.38, 39.57],
        bands: [[0.55, C.charcoal], [99, C.brick]],
        wins: [
          {s: 34.42, w: 1.15, y: [0.55, 2.85], o: SASH(2)},
          {s: 36.08, w: 0.78, y: [0.35, 2.75], o: DOOR(C.dark)},
          {s: 38.14, w: 1.35, y: [0.55, 2.85], o: SHOP(2)},
          ...[34.42, 36.08, 38.14].flatMap((s, idx) => {
            const w = idx === 1 ? 0.78 : 1.10;
            return [
              {s, w, y: [3.85, 6.25] as [number, number], o: SASH(2)},
              {s, w, y: [7.05, 9.25] as [number, number], o: SASH(2)},
              {s, w, y: [9.95, 11.75] as [number, number], o: SASH(2)},
            ];
          }),
        ],
      },
    ],
    extra: (tools, F) => {
      // Sandstone speklagen & raised steps on #32-38 (note off=-0.20)
      drawSpeklagen(tools, F, 11.25, 27.15, [3.85, 7.10, 10.25], C.stone, 0.16, -0.20);
      drawStoop(tools, F, 14.05, 1.35, 0.75, 0.80);
      drawStoop(tools, F, 19.92, 1.25, 0.75, 0.80);
      drawCornice(tools, F, 11.25, 14.80, 11.80, 12.35, C.stone, 3, 13.02, -0.20);
      drawCornice(tools, F, 15.25, 27.15, 13.45, 14.05, C.stone, 8, 21.20, -0.20);
      drawCornice(tools, F, 27.30, 33.30, 8.90, 9.40, C.stone, 4, 30.30, -0.20);
      drawCornice(tools, F, 33.45, 39.50, 12.15, 12.70, C.stone, 4, 36.47, -0.15);
    },
  };

  // Lijnbaansgracht south canal frontage (W->E from #333 at s=0.67 to #339 at s=30.95)
  const fLijnbaans: Front = {
    tag: 'w03-186',
    a: [1.0, 21.5],
    b: [33.0, 25.2],
    n: norm2(-0.115, 0.993),
    ownEdge: true,
    segs: [
      // #333 RM 3659 "ANNO 1665" (pand 1, s 0.67..5.61, yt=8.2)
      houseSeg(0.67, 5.61, {bays: 2, doorBay: 0, wallCol: C.brick, souterrainH: 0.75, rows: [[4.35, 6.75]], winW: 1.20}),
      // #334 RM 3658 "ANNO 1665" (pand 3, s 5.61..10.24, yt=8.3)
      houseSeg(5.61, 10.24, {bays: 2, doorBay: 1, wallCol: C.brick, souterrainH: 0.75, rows: [[4.35, 6.75]], winW: 1.20}),
      // #335 RM 3660 "ANNO 1665" (pand 5, s 10.24..15.21, yt=8.3)
      houseSeg(10.24, 15.21, {bays: 2, doorBay: 0, wallCol: C.brick, souterrainH: 0.75, rows: [[4.35, 6.75]], winW: 1.20}),
      // #336-337 (pand 8, s 15.21..21.28, yt=15.7): 4-storey warehouse/flats with garage doors
      houseSeg(15.21, 21.28, {bays: 3, doorBay: 0, wallCol: C.brick, baseCol: C.charcoal, baseH: 3.35, ground: 'shop', rows: [[4.15, 6.75], [7.55, 10.05], [10.85, 13.05]]}),
      // #338-339 (pand 10, split at 26.69/27.04, s 21.28..26.69 & 27.04..30.95)
      houseSeg(21.28, 26.69, {bays: 3, doorBay: 2, wallCol: C.brick, baseCol: C.charcoal, baseH: 3.35, ground: 'shop', rows: [[4.15, 6.75], [7.55, 9.85]]}),
      houseSeg(27.04, 30.95, {bays: 2, doorBay: 0, wallCol: C.brick, baseCol: C.charcoal, baseH: 3.35, ground: 'shop', rows: [[4.15, 6.75], [7.55, 9.85]]}),
    ],
    extra: (tools, F) => {
      // Trio of 1665 weaver houses (#333-335): raised stoops, white eaves cornices, box dormers
      drawStoop(tools, F, bayCentre(0.67, 5.61, 2, 0), 1.40, 0.72, 0.80);
      drawStoop(tools, F, bayCentre(5.61, 10.24, 2, 1), 1.40, 0.72, 0.80);
      drawStoop(tools, F, bayCentre(10.24, 15.21, 2, 0), 1.40, 0.72, 0.80);
      drawCornice(tools, F, 0.72, 15.15, 7.65, 8.15, C.stone, 8, 7.93, 0.24);
      drawBoxDormer(tools, F, 3.14, 8.75, 1.35, 1.35, -1.05);
      drawBoxDormer(tools, F, 7.92, 8.75, 1.35, 1.35, -1.05);
      drawBoxDormer(tools, F, 12.72, 8.75, 1.35, 1.35, -1.05);
      // #336-339 white ground lintels over black carriage/garage doors & eaves cornices
      drawShopFascia(tools, F, 15.28, 30.88, 3.35, C.stone, undefined, 0.10);
      drawCornice(tools, F, 15.28, 21.20, 14.35, 15.00, C.stone, 4, 18.24, 0.14);
      drawCornice(tools, F, 21.35, 30.88, 10.35, 10.95, C.stone, 6, 26.10, 0.08);
      // Date plaque accent over 1665 doorways
      slab(tools, F.f, 3.14, 7.20, 1.25, 0.30, 0.18, C.stone, 0.28);
      slab(tools, F.f, 7.92, 7.20, 1.25, 0.30, 0.18, C.stone, 0.24);
      slab(tools, F.f, 12.72, 7.20, 1.25, 0.30, 0.18, C.stone, 0.20);
    },
  };

  buildAh03Ensemble(b, src, [fFokke, fLijnbaans], {
    wall: C.brick,
    wallFor: w => (w.yt < 9.0 ? C.brick : w.yb < 1.0 && w.yt > 14.0 ? C.brick : C.red),
  });
}
