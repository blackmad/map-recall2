import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './kerkstraat-281-307-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, drawStoop, isBlockedOrNarrowWall, norm2, prepareEnsembleShell, R1, R2, R3, RG, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Kerkstraat 281-307 street row (11 contiguous panden anchored at BAG 0363100012179262).
 *
 * Read from rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/kerkstraat-281-307-brief.md & span crops:
 *  - Kerkstraat N street front (80.13 m, W->E from #281a at s=0 to #307b at s=80.13):
 *     * #281a (pand 0, s 0..3.76): red-brown 4-storey brick with cream horizontal stone bands & cornice;
 *     * #281b (pand 1, s 3.76..7.38): brown brick 4-storey with dark wide carriage doors, cornice & dormer;
 *     * #283 (pand 2, s 7.38..14.81): brown brick carriage house with white shopframe surround & dormer;
 *     * #285-289 (pand 3, s 14.81..25.91): 1990 white-plastered contemporary building with horizontal strip balconies & dark ground floor;
 *     * #291 (pand 4, s 25.91..29.66): brown brick 2-bay with recessed porch stoop, cornice & hoist;
 *     * #293 (pand 5, s 29.66..33.44): brown brick 2-bay with stone stoop & sandstone scrolled bell gable;
 *     * #295 (pand 6, s 33.44..38.97): brown brick 2-bay carriage house with white base frame, dark carriage door & spout gable;
 *     * #297-301 (pand 7, s 38.97..52.05): wide red-brown brick twin carriage ensemble with central white pilastered portal, bright red double doors & loft shutters;
 *     * #303-305 (pand 8, s 52.05..59.51): brown brick 3-bay with white shopframe base, twin double doors & stepped roof turret;
 *     * #307a (pand 9, s 59.51..74.46): wide 6-bay brown brick with white ground fascia, twin entry lamps, deep cornice & twin arched dormers;
 *     * #307b (pand 10, s 74.46..80.13): dark charcoal 3-bay with grey stone plinth & dentil cornice.
 */
export function buildKerkstraat281307(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fKerk: Front = {
    tag: 'w01-193',
    a: [-3.87, 7.88],
    b: [74.24, 25.78],
    n: norm2(-0.2234, 0.9747),
    ownEdge: true,
    segs: [
      {
        s: [0, 3.76],
        bands: [[0.12, C.plinth], [99, C.red]],
        wins: [
          {s: 1.88, w: 1.50, y: [0.40, 3.15], o: SHOP(2)},
          ...[1.15, 2.65].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
        ],
      },
      {
        s: [3.76, 7.38],
        bands: [[0.12, C.plinth], [99, C.brick]],
        wins: [
          {s: 5.55, w: 2.10, y: [0.15, 3.25], o: DOOR(C.dark)},
          ...[4.70, 6.45].flatMap(s => [R1, R2, R3, [12.50, 14.30] as [number, number]].map(y => ({s, w: 0.90, y, o: SASH(2)}))),
        ],
      },
      {
        s: [7.38, 14.81],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 9.20, w: 1.85, y: [0.15, 3.15], o: DOOR(C.dark)},
          {s: 11.40, w: 1.25, y: [0.45, 3.10], o: SHOP(2)},
          {s: 13.55, w: 1.00, y: [0.15, 3.15], o: DOOR(C.dark)},
          ...[9.00, 11.15, 13.35].flatMap(s => [R1, R2].map(y => ({s, w: 1.05, y, o: SASH(2)}))),
        ],
      },
      {
        s: [14.81, 25.91],
        bands: [[3.05, C.charcoal], [99, C.stone]],
        wins: [
          {s: 16.50, w: 1.50, y: [0.20, 2.85], o: SHOP(2)},
          {s: 19.60, w: 1.65, y: [0.15, 2.85], o: DOOR(C.dark)},
          {s: 23.60, w: 2.20, y: [0.20, 2.85], o: SHOP(3)},
          ...[16.80, 20.35, 23.90].flatMap(s => [[4.00, 6.20] as [number, number], [7.20, 9.40] as [number, number]].map(y => ({s, w: 2.55, y, o: SASH(3)}))),
        ],
      },
      {
        s: [25.91, 29.66],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 26.85, w: 0.85, y: [1.30, 3.85], o: DOOR(C.dark)},
          {s: 28.60, w: 0.90, y: RG, o: SASH(2)},
          ...[26.90, 28.60].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
        ],
      },
      {
        s: [29.66, 33.44],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 30.65, w: 0.85, y: [1.30, 3.85], o: DOOR(C.dark)},
          {s: 32.45, w: 0.90, y: RG, o: SASH(2)},
          ...[30.65, 32.45].flatMap(s => [R1, [7.25, 8.65] as [number, number]].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
        ],
      },
      {
        s: [33.44, 38.97],
        bands: [[3.30, C.stone], [99, C.brick]],
        wins: [
          {s: 36.20, w: 2.40, y: [0.15, 3.15], o: DOOR(C.dark)},
          ...[34.95, 37.45].flatMap(s => [R1, [7.15, 8.55] as [number, number]].map(y => ({s, w: 0.95, y, o: SASH(2)}))),
          {s: 36.20, w: 1.05, y: [9.05, 10.75], o: DOOR(C.dark)},
        ],
      },
      {
        s: [38.97, 52.05],
        bands: [[0.12, C.plinth], [99, C.red]],
        wins: [
          {s: 41.20, w: 2.35, y: [0.15, 3.25], o: DOOR(C.red)},
          {s: 45.50, w: 1.25, y: [0.15, 3.30], o: DOOR(C.dark)},
          {s: 49.55, w: 2.35, y: [0.15, 3.25], o: DOOR(C.red)},
          ...[40.65, 43.05, 48.05, 50.55].flatMap(s => [R1, [7.30, 9.10] as [number, number]].map(y => ({s, w: 0.95, y, o: SASH(2)}))),
          {s: 45.50, w: 1.00, y: R1, o: SASH(2)},
          {s: 45.50, w: 1.00, y: [7.30, 9.10], o: SASH(2)},
        ],
      },
      {
        s: [52.05, 59.51],
        bands: [[3.40, C.stone], [99, C.brick]],
        wins: [
          {s: 53.75, w: 1.75, y: [0.15, 3.15], o: DOOR(C.dark)},
          {s: 57.45, w: 1.75, y: [0.15, 3.15], o: DOOR(C.dark)},
          ...[53.50, 55.75, 58.15].flatMap(s => [R1, R2].map(y => ({s, w: 0.95, y, o: SASH(2)}))),
        ],
      },
      {
        s: [59.51, 74.46],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 61.50, w: 1.90, y: [0.45, 3.10], o: SHOP(3)},
          {s: 64.55, w: 1.25, y: [0.15, 3.15], o: DOOR(C.dark)},
          {s: 67.15, w: 1.90, y: [0.45, 3.10], o: SHOP(3)},
          {s: 70.05, w: 1.25, y: [0.15, 3.15], o: DOOR(C.dark)},
          {s: 72.65, w: 1.90, y: [0.45, 3.10], o: SHOP(3)},
          ...[61.10, 63.45, 65.80, 68.15, 70.50, 72.85].flatMap(s => [R1, R2].map(y => ({s, w: 0.95, y, o: SASH(2)}))),
        ],
      },
      {
        s: [74.46, 80.13],
        bands: [[1.20, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 75.70, w: 0.90, y: [1.30, 3.85], o: DOOR(C.dark)},
          ...[77.35, 79.00].map(s => ({s, w: 0.95, y: RG, o: SASH(2)})),
          ...[75.70, 77.35, 79.00].flatMap(s => [R1, R2].map(y => ({s, w: 0.90, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      // #281a stone horizontal bands & cornice
      for (const y of [3.45, 6.85, 9.75]) slab(tools, F.f, 1.88, y, 3.60, 0.22, 0.16, C.stone, -0.14);
      drawCornice(tools, F, 0.0, 3.76, 12.65, 13.35, C.stone, 2);
      // #281b cornice & dormer
      drawCornice(tools, F, 3.76, 7.38, 14.70, 15.40, C.stone, 2, 5.55);
      // #283 cornice
      drawCornice(tools, F, 7.92, 14.81, 10.50, 11.15, C.stone, 3, 11.35);
      // #285-289 horizontal balcony strips & cornice
      for (const y of [3.25, 6.45, 9.65]) slab(tools, F.f, 20.36, y, 10.80, 0.28, 0.42, C.stone, -0.05);
      // #291 stoop & cornice
      drawStoop(tools, F, 26.85, 1.75, 1.15, 1.15);
      drawCornice(tools, F, 25.91, 29.66, 12.65, 13.35, C.stone, 2, 27.78);
      // #293 stoop & scrolled bell gable
      drawStoop(tools, F, 30.65, 1.75, 1.15, 1.15);
      drawGableTrim(tools, F, 31.55, 8.15, 2.25, 10.85, C.stone);
      // #295 spout gable & hoist
      drawGableTrim(tools, F, 36.20, 8.35, 2.55, 12.05, C.stone);
      // #297-301 central white pilastered portal + eaves bands
      slab(tools, F.f, 45.50, 3.35, 2.15, 0.36, 0.28, C.stone, -0.06);
      slab(tools, F.f, 44.55, 0.0, 0.28, 3.45, 0.22, C.stone, -0.06);
      slab(tools, F.f, 46.45, 0.0, 0.28, 3.45, 0.22, C.stone, -0.06);
      drawCornice(tools, F, 38.97, 44.32, 8.95, 9.55, C.stone, 2);
      drawCornice(tools, F, 45.60, 52.05, 8.95, 9.55, C.stone, 3);
      // #303-305 cornice & central turret parapet
      drawCornice(tools, F, 52.05, 57.65, 11.10, 11.75, C.stone, 3);
      slab(tools, F.f, 54.80, 11.85, 1.50, 1.45, 0.32, C.stone, -0.52);
      // #307a deep cornice + twin arched dormers (d=-0.04)
      drawCornice(tools, F, 59.51, 74.46, 12.00, 12.75, C.stone, 6);
      for (const s of [63.40, 70.50]) slab(tools, F.f, s, 12.80, 1.45, 1.15, 0.50, C.stone, -0.45);
      // #307b dentil cornice (step 11.05, d=-0.06)
      drawCornice(tools, F, 74.46, 80.13, 10.30, 11.00, C.stone, 3, 77.30);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedOrNarrowWall(src.surfaces, w);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [
      {y: RG, pitch: 2.6, w: 0.90, o: {...SASH(2), depth: 0.16}},
      {y: R1, pitch: 2.6, w: 0.90, o: {...SASH(2), depth: 0.16}},
    ];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.6, w: 0.90, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fKerk],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
