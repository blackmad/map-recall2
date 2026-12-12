import type {BuildingTools} from './cultural-builders';
import source from './westeinde-2-24-footprints.json';
import {
  buildAh08Ensemble,
  C,
  DOOR,
  drawCornice,
  drawFrenchBalcony,
  drawOrielBay,
  drawPedimentDormer,
  drawPilasters,
  drawShopFascia,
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
 * Westeinde 2-24 & Weteringschans 140A ensemble (12 contiguous pands,
 * including Gemeentelijk monument 200110 by C. Outshoorn, 1865-1883).
 */
export function buildWesteinde224(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // Westeinde east frontage S->N from #24 at s=0 to #2 / W140A at s=85.39
  const fWesteindeEast: Front = {
    tag: 'w01-76',
    a: [17.53, 40.29],
    b: [-3.97, -42.36],
    n: norm2(0.9678, -0.2517),
    ownEdge: true,
    segs: [
      // #24 (8269, s 0..8.14): dark charcoal
      houseSeg(0.00, 8.14, {bays: 3, doorBay: 2, wallCol: C.charcoal, souterrainH: 0.75, rows: [[4.05, 6.45], [7.25, 9.45], [10.25, 11.95]], doorBack: C.dark}),
      // #22 (1714, s 8.14..13.90, yt=17.73): taller 4-storey charcoal
      houseSeg(8.14, 13.90, {bays: 2, doorBay: 0, wallCol: C.charcoal, souterrainH: 0.75, rows: [[4.15, 6.55], [7.45, 9.65], [10.55, 12.55], [13.25, 14.85]], doorBack: C.dark}),
      // #20 (1768, s 13.91..22.16): dark charcoal
      houseSeg(13.91, 22.16, {bays: 3, doorBay: 0, wallCol: C.charcoal, souterrainH: 0.75, rows: [[4.05, 6.45], [7.25, 9.45], [10.25, 11.95]], doorBack: C.dark}),
      // #18 (8340, s 22.16..27.93): brown brick
      houseSeg(22.16, 27.93, {bays: 2, doorBay: 1, wallCol: C.brick, souterrainH: 0.75, rows: [[4.05, 6.45], [7.25, 9.45], [10.25, 11.95]], doorBack: C.dark}),
      // #16 (8339, s 28.38..36.00) & #14 (8338, s 36.00..42.97): taller 4-storey red-brown brick pair
      houseSeg(28.38, 36.00, {bays: 3, doorBay: 2, wallCol: C.red, souterrainH: 0.75, rows: [[4.15, 6.55], [7.45, 9.65], [10.55, 12.55], [13.25, 14.85]], doorBack: C.dark}),
      houseSeg(36.00, 42.97, {bays: 3, doorBay: 0, wallCol: C.red, souterrainH: 0.75, rows: [[4.15, 6.55], [7.45, 9.65], [10.55, 12.55], [13.25, 14.85]], doorBack: C.dark}),
      // #12 (8337, s 44.10..49.91): dark charcoal
      houseSeg(44.10, 49.91, {bays: 2, doorBay: 0, wallCol: C.charcoal, souterrainH: 0.75, rows: [[4.05, 6.45], [7.25, 9.45], [10.25, 11.95]], doorBack: C.dark}),
      // #10 (8344, s 49.91..58.18): brown brick + shopfront + projecting 1st-floor erker
      houseSeg(49.91, 58.18, {bays: 3, doorBay: 0, wallCol: C.brick, baseCol: C.charcoal, baseH: 3.35, ground: 'shop', rows: [[4.15, 6.55], [7.35, 9.55], [10.35, 12.05]], doorBack: C.dark}),
      // #8 (8341, s 58.18..63.96): dark charcoal
      houseSeg(58.18, 63.96, {bays: 2, doorBay: 1, wallCol: C.charcoal, souterrainH: 0.75, rows: [[4.05, 6.45], [7.25, 9.45], [10.25, 11.95]], doorBack: C.dark}),
      // #6 (8342, s 63.97..72.19): dark charcoal
      houseSeg(63.97, 72.19, {bays: 3, doorBay: 2, wallCol: C.charcoal, souterrainH: 0.75, rows: [[4.05, 6.45], [7.25, 9.45], [10.25, 11.95]], doorBack: C.dark}),
      // #4 (8343, s 72.18..77.92): cream-stone portal + brown brick
      houseSeg(72.18, 77.92, {bays: 2, doorBay: 0, wallCol: C.brick, baseCol: C.stone, baseH: 3.45, rows: [[4.05, 6.45], [7.25, 9.45], [10.25, 11.95]], doorBack: C.dark}),
      // #2 / W140A (8335, s 78.74..85.39): brown brick + walnut shopfront
      houseSeg(78.74, 85.39, {bays: 3, doorBay: 0, wallCol: C.brick, baseCol: C.walnut, baseH: 3.55, ground: 'shop', rows: [[4.25, 6.65], [7.55, 9.75], [10.65, 12.55]], doorBack: C.walnut}),
    ],
    extra: (tools, F) => {
      const out = frontOutFn(src, fWesteindeEast);
      drawSpeklagen(tools, F, 0.20, 85.20, [3.85, 7.05, 10.05], C.stone, 0.14, 0.22);
      // Projecting 1st-floor wooden erkers at #10 (s=54.0) and #16 (s=32.2)
      drawOrielBay(tools, F, 54.05, 4.15, 6.75, 2.35, 0.72, C.stone, out(54.0) + 0.08);
      drawOrielBay(tools, F, 32.20, 4.15, 6.75, 2.25, 0.70, C.stone, out(32.2) + 0.08);
      // French balconies
      for (const bx of [25.0, 39.5, 61.1, 68.1]) {
        drawFrenchBalcony(tools, F, bx, 4.15, 1.45, 0.38, C.stone, C.walnut, out(bx) + 0.08);
      }
      drawCornice(tools, F, 0.20, 8.05, 12.35, 12.95, C.stone, 4, undefined, out(4.0) + 0.08);
      drawCornice(tools, F, 8.20, 13.80, 15.25, 15.85, C.stone, 3, undefined, out(11.0) + 0.08);
      drawCornice(tools, F, 14.00, 27.85, 12.35, 12.95, C.stone, 7, undefined, out(20.0) + 0.08);
      drawCornice(tools, F, 28.45, 42.90, 15.25, 15.85, C.stone, 7, undefined, out(35.0) + 0.08);
      drawCornice(tools, F, 44.20, 77.80, 12.35, 12.95, C.stone, 16, undefined, out(60.0) + 0.08);
      drawCornice(tools, F, 78.80, 85.30, 13.15, 13.80, C.stone, 4, undefined, out(82.0) + 0.08);
      for (const ds of [4.0, 18.0, 47.0, 54.0, 61.1, 68.1, 75.0]) {
        drawPedimentDormer(tools, F, ds, 13.10, 1.35, 1.35, out(ds) - 0.65, C.stone, C.flatRoof);
      }
    },
  };

  // Weteringschans 140A north front (w04-346, E->W s 0..14.58)
  const fW140ANorth: Front = {
    tag: 'w04-346',
    a: [-3.82, -43.77],
    b: [-17.95, -40.19],
    n: norm2(-0.2456, -0.9694),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 14.58],
        bands: [[3.65, C.walnut], [99, C.brick]],
        wins: [
          {s: 2.20, w: 2.35, y: [0.45, 2.95], o: SHOP(3)},
          {s: 7.20, w: 1.55, y: [0.25, 2.95], o: DOOR(C.walnut)},
          {s: 12.20, w: 2.35, y: [0.45, 2.95], o: SHOP(3)},
          ...[2.20, 7.20, 12.20].flatMap(s => [
            {s, w: 1.30, y: [4.25, 6.65] as [number, number], o: SASH(2)},
            {s, w: 1.30, y: [7.55, 9.75] as [number, number], o: SASH(2)},
            {s, w: 1.20, y: [10.65, 12.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      const out = frontOutFn(src, fW140ANorth);
      drawShopFascia(tools, F, 0.20, 14.40, 3.45, C.stone, undefined, out(7.2) + 0.08);
      // Ornate pedimented central window surround at s=7.20
      drawPilasters(tools, F, [6.25, 8.15], 3.95, 6.95, 0.26, C.stone, out(7.2) + 0.08);
      slab(tools, F.f, 7.20, 6.95, 2.25, 0.35, 0.24, C.stone, out(7.2) + 0.08);
      drawCornice(tools, F, 0.20, 14.40, 13.15, 13.80, C.stone, 7, undefined, out(7.2) + 0.08);
    },
  };

  // Westeinde 24 south end facing Nicolaas Witsenkade (w03-165, W->E s 10.27..24.86)
  const fW24South: Front = {
    tag: 'w03-165',
    a: [-6.38, 46.67],
    b: [17.67, 40.41],
    n: norm2(0.2520, 0.9677),
    ownEdge: true,
    segs: [
      {
        s: [10.27, 24.86],
        bands: [[0.75, C.plinth], [99, C.charcoal]],
        wins: [
          ...[12.8, 17.5, 22.2].flatMap(s => [
            {s, w: 1.20, y: [1.15, 3.45] as [number, number], o: SASH(2)},
            {s, w: 1.20, y: [4.05, 6.45] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.25, 9.45] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [10.25, 11.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      const out = frontOutFn(src, fW24South);
      drawCornice(tools, F, 10.40, 24.75, 12.35, 12.95, C.stone, 7, undefined, out(17.5) + 0.08);
    },
  };

  buildAh08Ensemble(b, src, [fWesteindeEast, fW140ANorth, fW24South], {
    wall: C.brick,
    wallFor: w => (w.yb > 11.0 ? C.stone : w.yt < 12.0 ? C.brick : C.charcoal),
  });
}
