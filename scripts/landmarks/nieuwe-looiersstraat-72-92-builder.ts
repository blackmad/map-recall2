import type {BuildingTools} from './cultural-builders';
import source from './nieuwe-looiersstraat-72-92-footprints.json';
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
 * Nieuwe Looiersstraat 72-92 & Fokke Simonszstraat 35-43 ensemble (13 contiguous pands,
 * including RM 3613, 3614 and GM 200416 former church/workshop).
 */
export function buildNieuweLooiersstraat7292(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // Nieuwe Looiersstraat north frontage (E->W from #90-92 at s=0 to #72 at s=74.33)
  const fLooiers: Front = {
    tag: 'w02-11',
    a: [71.35, 7.54],
    b: [-1.64, -6.50],
    n: norm2(14.04, -72.99),
    ownEdge: true,
    segs: [
      // #90-92 (pand 12, s 0..8.55, yt=10.1)
      houseSeg(0, 8.55, {bays: 4, doorBay: 1, wallCol: C.brick, baseCol: C.charcoal, baseH: 3.15, ground: 'shop', rows: [[3.85, 6.25], [6.95, 9.05]]}),
      // #88 (pand 10, s 8.55..13.24, yt=9.5)
      houseSeg(8.55, 13.24, {bays: 2, doorBay: 0, wallCol: C.red, souterrainH: 0.65, rows: [[3.95, 6.35], [7.05, 8.85]]}),
      // #86 (pand 8, s 13.24..17.74, yt=10.1)
      houseSeg(13.24, 17.74, {bays: 2, doorBay: 1, wallCol: C.brick, baseCol: C.charcoal, baseH: 3.15, ground: 'shop', rows: [[3.85, 6.25], [6.95, 9.05]]}),
      // #84 (pand 6, s 17.74..22.26, yt=11.3)
      houseSeg(17.74, 22.26, {bays: 2, doorBay: 0, wallCol: C.brick, souterrainH: 0.65, rows: [[4.05, 6.55], [7.25, 9.55]]}),
      // #80-82 (pand 4, s 22.26..33.67, yt=9.9)
      houseSeg(22.26, 33.67, {bays: 5, doorBay: 2, wallCol: C.red, baseCol: C.charcoal, baseH: 3.15, ground: 'shop', rows: [[3.85, 6.25], [6.95, 8.95]]}),
      // #78 (pand 3, s 33.67..38.92, yt=12.5)
      houseSeg(33.67, 38.92, {bays: 2, doorBay: 1, wallCol: C.brick, baseCol: C.stone, baseH: 3.30, ground: 'shop', rows: [[4.05, 6.65], [7.45, 9.85]]}),
      // #76 GM 200416 (pand 2, splits at 45.10, 58.43, 64.02, 64.90)
      {
        s: [38.92, 64.90],
        bands: [[0.85, C.plinth], [99, C.red]],
        wins: [
          {s: 42.01, w: 1.95, y: [1.15, 4.15], o: SASH(3)},
          {s: 42.01, w: 1.95, y: [5.25, 8.25], o: SASH(3)},
          ...[47.6, 51.7, 55.8].flatMap((s, idx) => [
            {s, w: idx === 1 ? 1.85 : 2.15, y: [1.15, 4.15] as [number, number], o: idx === 1 ? DOOR(C.dark) : SASH(3)},
            {s, w: 2.15, y: [5.25, 8.25] as [number, number], o: SASH(3)},
          ]),
          {s: 61.22, w: 1.95, y: [1.15, 4.05], o: SASH(3)},
          {s: 61.22, w: 1.95, y: [5.05, 7.65], o: SASH(3)},
        ],
      },
      // #74 RM 3614 (pand 1, s 64.90..69.61, yt=13.7)
      houseSeg(64.90, 69.61, {bays: 2, doorBay: 0, wallCol: C.brick, souterrainH: 0.85, rows: [[4.15, 6.65], [7.45, 9.75], [10.45, 12.25]]}),
      // #72 RM 3613 (pand 0, s 69.61..74.33, yt=13.9)
      houseSeg(69.61, 74.33, {bays: 2, doorBay: 1, wallCol: C.brick, souterrainH: 0.85, rows: [[4.15, 6.65], [7.45, 9.75], [10.45, 12.25]]}),
    ],
    extra: (tools, F) => {
      // Sandstone pilasters, corner quoins & eaves cornice on #76 GM 200416
      for (const sx of [39.15, 44.85, 49.65, 53.75, 58.15, 63.75]) {
        slab(tools, F.f, sx, 0.85, 0.36, 8.20, 0.16, C.stone, 0.20);
      }
      drawSpeklagen(tools, F, 39.00, 63.95, [4.65, 8.65], C.stone, 0.20, 0.20);
      drawCornice(tools, F, 39.00, 58.35, 9.85, 10.45, C.stone, 8, 48.67, 0.22);
      // Raised stoops & cornices on RM 3613/3614 (#72-74) and #78-92
      drawStoop(tools, F, bayCentre(64.90, 69.61, 2, 0), 1.45, 0.85, 0.85);
      drawStoop(tools, F, bayCentre(69.61, 74.33, 2, 1), 1.45, 0.85, 0.85);
      drawCornice(tools, F, 64.95, 74.25, 12.95, 13.55, C.stone, 5, 69.60, 0.04);
      drawShopFascia(tools, F, 0.10, 8.45, 3.12, C.stone, undefined, 0.07);
      drawShopFascia(tools, F, 22.35, 33.55, 3.12, C.stone, undefined, 0.00);
      drawCornice(tools, F, 0.10, 22.20, 9.25, 9.80, C.stone, 10, 11.15, 0.10);
      drawCornice(tools, F, 22.35, 38.85, 9.25, 9.80, C.stone, 8, 30.60, 0.04);
    },
  };

  // Fokke Simonszstraat north frontage (W->E from low workshop hall at s=15.05 to FS #43 at s=75.43)
  const fFokke: Front = {
    tag: 'w01-188',
    a: [-8.0, 20.0],
    b: [70.0, 31.6],
    n: norm2(-11.6, 78.0),
    ownEdge: true,
    segs: [
      // Low 1-storey workshop hall (pand 2, splits at 16.73, 18.23, 18.59, 35.93, 36.72, 42.27)
      {
        s: [15.05, 42.27],
        bands: [[0.55, C.charcoal], [99, C.brick]],
        wins: [
          {s: 15.89, w: 0.95, y: [0.65, 2.95], o: SASH(2)},
          {s: 17.48, w: 0.95, y: [0.65, 3.65], o: SASH(2)},
          ...[20.8, 24.1, 27.4, 30.7, 34.0].map((s, idx) => ({
            s,
            w: idx === 2 ? 1.85 : 2.15,
            y: (idx === 2 ? [0.25, 3.85] : [0.75, 4.15]) as [number, number],
            o: idx === 2 ? DOOR(C.dark) : SHOP(3),
          })),
          {s: 39.50, w: 2.35, y: [0.75, 4.15], o: SHOP(3)},
        ],
      },
      // FS #35 (pand 5, split at 55.99, s 53.42..58.06)
      houseSeg(53.42, 55.99, {bays: 1, doorBay: 0, wallCol: C.brick, souterrainH: 0.65, rows: [[3.85, 6.35], [7.05, 9.45]], winW: 1.25}),
      houseSeg(55.99, 58.06, {bays: 1, doorBay: 99, wallCol: C.brick, souterrainH: 0.65, rows: [[3.85, 6.35], [7.05, 9.45]], winW: 1.05}),
      // FS #37 (pand 7, split at 60.23, s 58.06..62.46)
      houseSeg(58.06, 60.23, {bays: 1, doorBay: 0, wallCol: C.red, souterrainH: 0.65, rows: [[4.05, 6.55], [7.35, 9.75], [10.45, 12.45]], winW: 1.05}),
      houseSeg(60.23, 62.46, {bays: 1, doorBay: 99, wallCol: C.red, souterrainH: 0.65, rows: [[4.05, 6.55], [7.35, 9.75], [10.45, 12.45]], winW: 1.05}),
      // FS #39 (pand 9, s 62.46..66.29, yt=12.9)
      houseSeg(62.46, 66.29, {bays: 2, doorBay: 1, wallCol: C.brick, baseCol: C.charcoal, baseH: 3.15, ground: 'shop', rows: [[4.05, 6.55], [7.35, 9.75]]}),
      // FS #41-43 (pand 11, s 67.62..75.43, yt=8.6): low 2-storey weaver row
      houseSeg(67.62, 75.43, {bays: 4, doorBay: 1, wallCol: C.brick, souterrainH: 0.55, rows: [[3.95, 6.35]]}),
    ],
    extra: (tools, F) => {
      // Low workshop cream coping & window arches
      drawCornice(tools, F, 18.65, 35.85, 4.95, 5.45, C.stone, 8, 27.25, 0.11);
      drawCornice(tools, F, 36.80, 42.20, 5.05, 5.55, C.stone, 3, 39.50, 0.04);
      // Cornices and box dormers on FS #35-43
      drawCornice(tools, F, 53.50, 66.20, 11.45, 12.05, C.stone, 6, 59.85, 0.03);
      drawCornice(tools, F, 67.68, 75.35, 7.95, 8.50, C.stone, 4, 71.51, -0.03);
      drawBoxDormer(tools, F, 69.55, 8.95, 1.35, 1.35, -1.00);
      drawBoxDormer(tools, F, 73.45, 8.95, 1.35, 1.35, -1.00);
    },
  };

  buildAh03Ensemble(b, src, [fLooiers, fFokke], {
    wall: C.brick,
    wallFor: w => (w.yt < 6.5 ? C.brick : w.yt < 11.5 ? C.red : C.brick),
  });
}
