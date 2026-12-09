import type {BuildingTools} from './cultural-builders';
import source from './nieuwe-looiersstraat-94-118-footprints.json';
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
 * Nieuwe Looiersstraat 94-118 & Fokke Simonszstraat 45-59 ensemble (13 contiguous pands,
 * including RM 3615-3618 and GM 200549 St. Willibrorduspatronaat).
 */
export function buildNieuweLooiersstraat94118(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // Nieuwe Looiersstraat north frontage (E->W from #116-118 at s=-0.39 to #94 at s=47.40)
  const fLooiers: Front = {
    tag: 'w02-11',
    a: [44.89, 4.54],
    b: [-1.11, -4.46],
    n: norm2(0.192, -0.981),
    ownEdge: true,
    segs: [
      // #116-118 (pand 11, s -0.39..9.33, yt=11.8)
      houseSeg(-0.39, 9.33, {bays: 4, doorBay: 1, wallCol: C.brick, baseCol: C.charcoal, baseH: 3.15, ground: 'shop', rows: [[3.85, 6.35], [7.05, 9.45]]}),
      // #114 (pand 9, s 9.34..13.84, yt=9.3): low 2-storey weaver row
      houseSeg(9.34, 13.84, {bays: 2, doorBay: 0, wallCol: C.red, souterrainH: 0.65, rows: [[3.95, 6.45]]}),
      // #112 RM 3618 (pand 7, s 13.84..17.28, yt=9.1)
      houseSeg(13.84, 17.28, {bays: 2, doorBay: 1, wallCol: C.brick, souterrainH: 0.75, rows: [[4.05, 6.45]]}),
      // #100 GM 200549 church hall wing (pand 5, splits at 18.20, 20.22; main hall 20.22..28.23 yt=10.5)
      {
        s: [18.20, 28.23],
        bands: [[0.85, C.plinth], [99, C.brick]],
        wins: [
          {s: 19.21, w: 1.05, y: [1.05, 3.85], o: SASH(2)},
          {s: 19.21, w: 1.05, y: [4.65, 7.25], o: SASH(2)},
          ...[21.7, 24.2, 26.7].flatMap((s, idx) => [
            {s, w: 1.75, y: (idx === 1 ? [0.25, 3.85] : [1.05, 4.05]) as [number, number], o: idx === 1 ? DOOR(C.dark) : SASH(3)},
            {s, w: 1.75, y: [4.95, 8.15] as [number, number], o: SASH(3)},
          ]),
        ],
      },
      // #98AB (pand 4, s 28.23..33.34, yt=10.4)
      houseSeg(28.23, 33.34, {bays: 2, doorBay: 0, wallCol: C.red, souterrainH: 0.65, rows: [[4.05, 6.55], [7.25, 9.45]]}),
      // #98 RM 3617 (pand 2, s 33.34..38.45, yt=11.8)
      houseSeg(33.34, 38.45, {bays: 2, doorBay: 1, wallCol: C.brick, souterrainH: 0.85, rows: [[4.15, 6.65], [7.45, 9.75]]}),
      // #96 RM 3616 (pand 1, split at 39.91, s 38.45..39.91 & 39.91..42.90)
      houseSeg(38.45, 39.91, {bays: 1, doorBay: 0, wallCol: C.brick, souterrainH: 0.85, rows: [[4.15, 6.65], [7.45, 9.75]], winW: 0.78}),
      houseSeg(39.91, 42.90, {bays: 1, doorBay: 99, wallCol: C.brick, souterrainH: 0.85, rows: [[4.15, 6.65], [7.45, 9.75]], winW: 1.35}),
      // #94 RM 3615 (pand 0, s 42.90..47.40, yt=12.0)
      houseSeg(42.90, 47.40, {bays: 2, doorBay: 0, wallCol: C.brick, souterrainH: 0.85, rows: [[4.15, 6.65], [7.45, 9.75]]}),
    ],
    extra: (tools, F) => {
      // Sandstone cornice on #112-114 + box dormers
      drawCornice(tools, F, 9.40, 17.20, 8.45, 8.95, C.stone, 4, 13.30, 0.06);
      drawBoxDormer(tools, F, 11.55, 8.85, 1.35, 1.35, -1.10);
      drawBoxDormer(tools, F, 15.55, 8.85, 1.25, 1.35, -1.10);
      // #100 Patronaat sandstone frieze & cornice
      drawSpeklagen(tools, F, 20.30, 28.15, [4.45, 8.65], C.stone, 0.22, -0.02);
      drawCornice(tools, F, 20.30, 28.15, 9.65, 10.20, C.stone, 4, 24.22, -0.03);
      // Raised stoops & cornices on RM 3615-3617 (#94-98)
      drawStoop(tools, F, bayCentre(33.34, 38.45, 2, 1), 1.45, 0.85, 0.85);
      drawStoop(tools, F, 39.18, 1.15, 0.85, 0.85);
      drawStoop(tools, F, bayCentre(42.90, 47.40, 2, 0), 1.45, 0.85, 0.85);
      drawSpeklagen(tools, F, 33.40, 47.30, [3.85, 7.15], C.stone, 0.16, -0.04);
      drawCornice(tools, F, 33.40, 47.30, 11.20, 11.80, C.stone, 8, 40.35, -0.04);
    },
  };

  // Fokke Simonszstraat north-side frontage (W->E from Patronaat #45-49 at s=0 to #59 at s=47.76)
  const fFokke: Front = {
    tag: 'w01-189',
    a: [-6.12, 19.01],
    b: [42.5, 26.4],
    n: norm2(-7.39, 48.62),
    ownEdge: true,
    segs: [
      // St. Willibrorduspatronaat GM 200549 (pand 3, split at 12.80, s 0..12.80 & 12.80..26.24)
      {
        s: [0, 26.24],
        bands: [[0.95, C.plinth], [99, C.brick]],
        wins: [
          ...[2.2, 5.4, 8.6, 11.2].flatMap((s, idx) => [
            {s, w: 1.95, y: (idx === 1 ? [0.25, 4.15] : [1.15, 4.35]) as [number, number], o: idx === 1 ? DOOR(C.dark) : SASH(3)},
            {s, w: 1.95, y: [5.25, 8.45] as [number, number], o: SASH(3)},
            {s, w: 1.85, y: [9.35, 12.25] as [number, number], o: SASH(3)},
          ]),
          ...[14.8, 18.0, 21.2, 24.4].flatMap((s, idx) => [
            {s, w: 1.95, y: (idx === 2 ? [0.25, 4.15] : [1.15, 4.35]) as [number, number], o: idx === 2 ? DOOR(C.dark) : SASH(3)},
            {s, w: 1.95, y: [5.25, 8.45] as [number, number], o: SASH(3)},
            {s, w: 1.85, y: [9.35, 12.25] as [number, number], o: SASH(3)},
          ]),
        ],
      },
      // FS #51-53 (pand 6, splits at 27.16, 27.97, 31.08, 33.93)
      {
        s: [27.97, 33.93],
        bands: [[3.25, C.charcoal], [99, C.red]],
        wins: [
          {s: 29.52, w: 1.55, y: [0.40, 2.85], o: SHOP(2)},
          {s: 32.50, w: 0.90, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 29.52, w: 1.35, y: [4.05, 6.55], o: SASH(2)},
          {s: 32.50, w: 1.25, y: [4.05, 6.55], o: SASH(2)},
          {s: 29.52, w: 1.35, y: [7.35, 9.75], o: SASH(2)},
          {s: 32.50, w: 1.25, y: [7.35, 9.75], o: SASH(2)},
          {s: 29.52, w: 1.25, y: [10.65, 13.05], o: SASH(2)},
        ],
      },
      // FS #55 1998 concrete grid infill (pand 8, splits at 35.57, 36.83, s 33.93..38.06)
      {
        s: [33.93, 38.06],
        bands: [[99, C.plinth]],
        wins: [
          {s: 34.75, w: 1.15, y: [0.25, 3.05], o: DOOR(C.dark)},
          {s: 34.75, w: 1.15, y: [3.65, 6.45], o: SASH(2)},
          {s: 34.75, w: 1.15, y: [7.05, 9.85], o: SASH(2)},
          {s: 36.20, w: 0.90, y: [0.40, 3.05], o: SHOP(1)},
          {s: 36.20, w: 0.90, y: [3.65, 6.45], o: SASH(1)},
          {s: 36.20, w: 0.90, y: [7.05, 9.85], o: SASH(1)},
          {s: 37.45, w: 0.90, y: [0.40, 3.05], o: SHOP(1)},
          {s: 37.45, w: 0.90, y: [3.65, 6.45], o: SASH(1)},
          {s: 37.45, w: 0.90, y: [7.05, 9.85], o: SASH(1)},
        ],
      },
      // FS #57 (pand 10, splits at 39.15, 41.47, s 38.06..42.45)
      {
        s: [38.06, 42.45],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 40.31, w: 1.55, y: [0.40, 2.85], o: SHOP(2)},
          {s: 41.96, w: 0.72, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 40.31, w: 1.35, y: [4.05, 6.55], o: SASH(2)},
          {s: 40.31, w: 1.35, y: [7.35, 9.75], o: SASH(2)},
          {s: 40.31, w: 1.25, y: [10.45, 12.25], o: SASH(2)},
        ],
      },
      // FS #59 (pand 12, split at 46.51, s 42.45..47.76)
      houseSeg(42.45, 46.51, {bays: 2, doorBay: 0, wallCol: C.brick, baseCol: C.charcoal, baseH: 3.25, ground: 'shop', rows: [[4.05, 6.55], [7.35, 9.75], [10.45, 12.35]]}),
      houseSeg(46.51, 47.76, {bays: 1, doorBay: 99, wallCol: C.brick, baseCol: C.charcoal, baseH: 3.25, ground: 'shop', rows: [[4.05, 6.55], [7.35, 9.75]], winW: 0.75}),
    ],
    extra: (tools, F) => {
      // Patronaat sandstone pilasters, carved frieze band & monumental eaves cornice
      for (const sx of [0.35, 3.80, 7.00, 10.00, 13.00, 16.40, 19.60, 22.80, 25.90]) {
        slab(tools, F.f, sx, 0.95, 0.36, 12.05, 0.16, C.stone, -0.04);
      }
      drawSpeklagen(tools, F, 0.15, 26.15, [4.85, 8.85, 12.65], C.stone, 0.24, -0.04);
      drawCornice(tools, F, 0.15, 26.15, 13.60, 14.20, C.stone, 12, 13.15, -0.04);
      // Concrete grid mullions on FS #55
      for (const y of [3.35, 6.75, 10.15]) {
        slab(tools, F.f, 36.00, y, 4.05, 0.22, 0.18, C.plinth, -0.07);
      }
      drawShopFascia(tools, F, 28.05, 33.85, 3.25, C.stone, undefined, -0.06);
      drawCornice(tools, F, 38.15, 47.65, 12.55, 13.15, C.stone, 5, 42.90, -0.06);
    },
  };

  buildAh03Ensemble(b, src, [fLooiers, fFokke], {
    wall: C.brick,
    wallFor: w => (w.yt > 14.5 ? C.brick : w.yt < 9.5 ? C.red : C.brick),
  });
}
