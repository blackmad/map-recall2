import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './kerkstraat-385-403-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, drawStoop, isBlockedOrNarrowWall, norm2, prepareEnsembleShell, R1, R2, R3, RG, RIBBON, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/** Kerkstraat 385-403 (8 panden): #385 klokgevel, #387-#393 historic shopfronts/spout gable, #399-#401 1983 apartments, #403 2020 infill. */
export function buildKerkstraat385403(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fKerk: Front = {
    tag: 'w02-163',
    a: [0.20, 4.70],
    b: [46.39, -8.80],
    n: norm2(0.2804, 0.9599),
    ownEdge: true,
    segs: [
      // #385 (p0, s=0..2.43, st=9.17, yt=11.05): brown brick klokgevel with white ground pui
      {
        s: [0, 3.74],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 0.72, w: 0.56, y: [0.25, 2.55], o: DOOR(C.dark)},
          {s: 1.71, w: 0.58, y: RG, o: SASH(1)},
          ...[0.72, 1.71].flatMap(s => [
            {s, w: 0.56, y: [3.85, 5.85] as [number, number], o: SASH(2)},
            {s, w: 0.56, y: [6.45, 8.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #387 (p1, s=3.74..7.50, st=9.96, yt=11.38)
      {
        s: [3.74, 7.50],
        bands: [[3.15, C.charcoal], [99, C.brick]],
        wins: [
          {s: 4.52, w: 0.72, y: [0.25, 2.75], o: DOOR(C.dark)},
          {s: 6.17, w: 1.75, y: [0.25, 2.75], o: SHOP(2)},
          ...[4.52, 5.62, 6.72].flatMap(s => [
            {s, w: 0.68, y: [3.65, 5.75] as [number, number], o: SASH(2)},
            {s, w: 0.68, y: [6.45, 8.35] as [number, number], o: SASH(2)},
            {s, w: 0.66, y: [8.65, 9.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #389 (p2, s=7.50..11.49, st=11.76, yt=15.12): red-brown 4-storey spout gable
      {
        s: [7.50, 11.49],
        bands: [[3.25, C.charcoal], [99, C.red]],
        wins: [
          {s: 9.50, w: 0.85, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 8.35, w: 0.70, y: RG, o: SASH(2)},
          {s: 10.65, w: 0.70, y: RG, o: SASH(2)},
          ...[8.35, 9.50, 10.65].flatMap(s => [
            {s, w: 0.70, y: R1, o: SASH(2)},
            {s, w: 0.70, y: R2, o: SASH(2)},
            {s, w: 0.68, y: [9.85, 11.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #391 (p3, s=11.49..18.81, yt=12.49..14.31)
      {
        s: [11.49, 18.81],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 13.70, w: 0.90, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 12.30, w: 0.80, y: RG, o: SHOP(1)},
          {s: 16.55, w: 2.60, y: [0.25, 2.85], o: SHOP(3)},
          ...[12.30, 13.70, 15.15, 16.60, 18.00].flatMap(s => [
            {s, w: 0.78, y: R1, o: SASH(2)},
            {s, w: 0.78, y: R2, o: SASH(2)},
            {s, w: 0.74, y: [9.75, 10.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #393 (p4, s=18.81..24.77, yt=11.90..13.93): cream plastered facade
      {
        s: [18.81, 24.77],
        bands: [[3.15, C.charcoal], [99, C.stone]],
        wins: [
          {s: 21.10, w: 0.88, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 19.65, w: 0.78, y: RG, o: SASH(2)},
          {s: 23.22, w: 1.95, y: [0.25, 2.85], o: SHOP(2)},
          ...[19.65, 21.10, 22.55, 23.90].flatMap(s => [
            {s, w: 0.78, y: R1, o: SASH(2)},
            {s, w: 0.78, y: R2, o: SASH(2)},
            {s, w: 0.74, y: [9.95, 11.40] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #399-#401 (p5-p6, s=24.77..40.97, yt=9.64 front, setback 9.72..15.14)
      {
        s: [24.77, 40.97],
        bands: [[99, C.charcoal]],
        wins: [
          {s: 32.80, w: 1.65, y: [0.20, 2.65], o: SHOP(2)},
          ...[26.20, 28.40, 30.60, 35.00, 37.20, 39.40].map(s => ({s, w: 1.45, y: [0.40, 2.65] as [number, number], o: RIBBON(2, 1)})),
          ...[26.20, 28.40, 30.60, 32.80, 35.00, 37.20, 39.40].flatMap(s => [
            {s, w: 1.45, y: [3.65, 5.75] as [number, number], o: RIBBON(2, 1)},
            {s, w: 1.45, y: [6.65, 8.75] as [number, number], o: RIBBON(2, 1)},
          ]),
        ],
      },
      // #403 (p7, s=40.97..48.12, yt=10.64)
      {
        s: [40.97, 48.12],
        bands: [[3.15, C.charcoal], [99, C.red]],
        wins: [
          {s: 45.45, w: 0.95, y: [0.20, 2.75], o: DOOR(C.dark)},
          {s: 42.85, w: 2.35, y: [0.20, 2.75], o: SHOP(2)},
          ...[41.95, 43.70, 45.45, 47.10].flatMap(s => [
            {s, w: 0.92, y: R1, o: SASH(2)},
            {s, w: 0.92, y: R2, o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawGableTrim(tools, F, 1.21, 9.15, 1.95, 10.90, C.stone, false);
      drawCornice(tools, F, 3.85, 7.40, 9.55, 9.95, C.stone, 3);
      drawGableTrim(tools, F, 9.50, 11.75, 3.55, 14.85, C.stone, true);
      drawStoop(tools, F, 13.70, 1.8, 0.35, 0.7, false);
      drawCornice(tools, F, 11.60, 18.70, 11.95, 12.40, C.stone, 5);
      drawCornice(tools, F, 18.95, 24.65, 11.50, 11.90, C.stone, 4);
      // #399-#401 concrete floor slabs
      for (const yB of [2.98, 6.02, 9.10]) slab(tools, F.f, 32.87, yB, 15.20, 0.24, 0.16, C.plinth, -0.04);
      // #403 dark steel lintel & Juliet balcony rails
      slab(tools, F.f, 44.55, 2.90, 5.80, 0.28, 0.34, C.walnut, -0.22);
      for (const s of [41.95, 43.70, 47.10]) {
        slab(tools, F.f, s, 4.10, 1.05, 0.65, 0.28, C.walnut, -0.20);
        slab(tools, F.f, s, 7.20, 1.05, 0.65, 0.28, C.walnut, -0.20);
      }
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedOrNarrowWall(src.surfaces, w);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: R1, pitch: 2.7, w: 0.95, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.7, w: 0.95, o: {...SASH(2), depth: 0.16}});
    if (w.yt > 12.6) rows.push({y: R3, pitch: 2.7, w: 0.90, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, w.yb > 9.6 ? C.stone : C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fKerk],
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 9.75,
    setbackColour: C.stone,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
