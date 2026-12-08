import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './reguliersgracht-4-24-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, drawStoop, isBlockedOrNarrowWall, norm2, prepareEnsembleShell, R1, R2, RG, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Reguliersgracht 4-24 canal ensemble (10 contiguous pands on the west bank of Reguliersgracht
 * between Herengracht and Keizersgracht, anchored at BAG 0363100012180312).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/reguliersgracht-4-24-brief.md & per-pand crops (`s = 0` at #24 S -> `56.88` at #4 N):
 *  - #24 (pand 9, s 0..3.36): charcoal 2-bay with stone plinth & white cornice;
 *  - #22 (pand 8, s 3.36..6.52): light grey-brown brick 2-bay with sandstone spout gable, loft shutter & hoist beam;
 *  - #20 (pand 7, s 6.52..12.62): brown brick 3-bay over rusticated grey stone ground floor & 4-console cornice;
 *  - #18 (pand 6, s 12.62..18.86): dark charcoal 3-bay over rusticated grey stone ground floor & 4-console cornice;
 *  - #16 (pand 5 S half, s 18.86..24.50): broad brown-brick 3-bay over dark double carriage doors & white surround;
 *  - #14 (pand 5 N half, s 24.50..28.81): red-brown brick 2-bay with stoop, spoked wheel fanlight & scrolled neck gable;
 *  - #12 (pand 4, s 28.81..32.97): light grey-brown brick 2-bay with carved cartouche plaque, loft shutter & hoist beam;
 *  - #10 (pand 3, s 32.97..37.88): dark charcoal 3-bay with souterrain plinth, attic frieze slits & central dormer;
 *  - #8 (pand 2, s 37.88..44.10): light stone-dressed 2-bay mansion with pilastered doorway, cornice & dormer;
 *  - #6 (pand 1, s 44.10..50.46): red-brown brick 3-bay with pilastered right doorway & white cornice;
 *  - #4 (pand 0, s 50.46..56.88): dark charcoal 2-bay with Juliet rails, white cornice & scrolled pediment dormer.
 */
export function buildReguliersgracht424(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fEast: Front = {
    tag: 'w01-88',
    a: [7.86, 53.69],
    b: [5.92, -3.15],
    n: norm2(0.9995, -0.0320),
    ownEdge: true,
    segs: [
      // #24 (pand 9, s 0..3.36)
      {
        s: [0, 3.36],
        bands: [[0.85, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 1.00, w: 0.90, y: [0.95, 3.35], o: DOOR(C.dark)},
          {s: 2.35, w: 0.95, y: [1.05, 3.45], o: SASH(2)},
          ...[1.00, 2.35].flatMap(s => [
            {s, w: 0.95, y: [4.25, 6.80] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [7.55, 9.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #22 (pand 8, s 3.36..6.52)
      {
        s: [3.36, 6.52],
        bands: [[0.85, C.plinth], [99, C.brick]],
        wins: [
          {s: 4.30, w: 0.95, y: [1.05, 3.45], o: SASH(2)},
          {s: 5.55, w: 0.90, y: [0.95, 3.35], o: DOOR(C.dark)},
          ...[4.30, 5.55].flatMap(s => [
            {s, w: 0.95, y: [4.20, 6.55] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [7.25, 9.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #20 (pand 7, s 6.52..12.62) — rusticated stone ground floor
      {
        s: [6.52, 12.62],
        bands: [[3.65, C.plinth], [99, C.brick]],
        wins: [
          {s: 7.65, w: 0.95, y: [0.55, 3.25], o: DOOR(C.dark)},
          {s: 9.60, w: 1.05, y: [0.65, 3.25], o: SASH(2)},
          {s: 11.45, w: 1.05, y: [0.65, 3.25], o: SASH(2)},
          ...[7.65, 9.60, 11.45].flatMap(s => [
            {s, w: 1.10, y: [4.25, 7.00] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.75, 9.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #18 (pand 6, s 12.62..18.86) — rusticated stone ground floor
      {
        s: [12.62, 18.86],
        bands: [[3.35, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 13.75, w: 0.95, y: [0.45, 3.05], o: DOOR(C.dark)},
          {s: 15.70, w: 1.05, y: [0.55, 3.05], o: SASH(2)},
          {s: 17.65, w: 1.05, y: [0.55, 3.05], o: SASH(2)},
          ...[13.75, 15.70, 17.65].flatMap(s => [
            {s, w: 1.10, y: [4.05, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.45, 9.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #16 (pand 5 S half, s 18.86..24.50) — carriage doors & white surround
      {
        s: [18.86, 24.50],
        bands: [[0.55, C.plinth], [3.45, C.stone], [99, C.brick]],
        wins: [
          {s: 19.65, w: 0.85, y: [0.62, 3.05], o: DOOR(C.dark)},
          {s: 22.15, w: 2.75, y: [0.62, 3.15], o: SHOP},
          ...[19.95, 21.75, 23.50].flatMap(s => [
            {s, w: 1.05, y: [4.15, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [7.45, 9.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #14 (pand 5 N half, s 24.50..28.81) — red brick, spoked fanlight & neck gable
      {
        s: [24.50, 28.81],
        bands: [[1.15, C.plinth], [99, C.red]],
        wins: [
          {s: 25.45, w: 1.00, y: [1.25, 3.75], o: DOOR(C.dark)},
          {s: 27.45, w: 1.10, y: [1.35, 3.75], o: SASH(2)},
          ...[25.45, 27.45].flatMap(s => [
            {s, w: 1.10, y: [4.35, 6.95] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.65, 9.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #12 (pand 4, s 28.81..32.97) — light brick, cartouche, loft shutter
      {
        s: [28.81, 32.97],
        bands: [[0.95, C.plinth], [99, C.brick]],
        wins: [
          {s: 30.00, w: 1.05, y: [1.25, 3.65], o: SASH(2)},
          {s: 31.85, w: 0.95, y: [1.15, 3.65], o: DOOR(C.dark)},
          ...[30.00, 31.85].flatMap(s => [
            {s, w: 1.05, y: [4.25, 6.80] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [7.50, 9.60] as [number, number], o: SASH(2)},
          ]),
          {s: 30.90, w: 1.05, y: [10.00, 11.45], o: {edge: 0.08, depth: 0.14, frame: C.frame, pane: C.frame}},
        ],
      },
      // #10 (pand 3, s 32.97..37.88) — dark charcoal, souterrain, frieze attic slits
      {
        s: [32.97, 37.88],
        bands: [[1.15, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 34.00, w: 1.00, y: [1.35, 3.85], o: SASH(2)},
          {s: 35.40, w: 1.00, y: [1.35, 3.85], o: SASH(2)},
          {s: 36.85, w: 0.95, y: [1.25, 3.85], o: DOOR(C.dark)},
          ...[34.00, 35.40, 36.85].flatMap(s => [
            {s, w: 1.00, y: [4.35, 6.95] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [7.65, 9.75] as [number, number], o: SASH(2)},
            {s, w: 0.80, y: [10.15, 10.95] as [number, number], o: SASH(1)},
          ]),
        ],
      },
      // #8 (pand 2, s 37.88..44.10) — stone/white tall 2-bay
      {
        s: [37.88, 44.10],
        bands: [[1.15, C.plinth], [99, C.stone]],
        wins: [
          {s: 39.35, w: 1.05, y: [1.25, 4.05], o: DOOR(C.dark)},
          {s: 42.15, w: 1.25, y: [1.35, 4.05], o: SASH(2)},
          ...[39.35, 42.15].flatMap(s => [
            {s, w: 1.20, y: [4.55, 7.35] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [8.05, 10.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #6 (pand 1, s 44.10..50.46) — red brick 3-bay
      {
        s: [44.10, 50.46],
        bands: [[1.05, C.plinth], [99, C.red]],
        wins: [
          {s: 45.35, w: 1.05, y: [1.25, 3.65], o: SASH(2)},
          {s: 47.25, w: 1.05, y: [1.25, 3.65], o: SASH(2)},
          {s: 49.15, w: 1.00, y: [1.15, 3.65], o: DOOR(C.dark)},
          ...[45.35, 47.25, 49.15].flatMap(s => [
            {s, w: 1.05, y: [4.05, 6.55] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [7.25, 9.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #4 (pand 0, s 50.46..56.88) — dark charcoal 2-bay, Juliet rails & pediment dormer
      {
        s: [50.46, 56.88],
        bands: [[1.15, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 52.10, w: 1.05, y: [1.25, 3.85], o: DOOR(C.dark)},
          {s: 54.90, w: 1.25, y: [1.35, 3.85], o: SASH(2)},
          ...[52.10, 54.90].flatMap(s => [
            {s, w: 1.20, y: [4.25, 7.05] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.75, 9.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      // #24 & #22 cornice + stepped spout gable with loft shutter & hoist beam
      drawCornice(tools, F, 0, 3.36, 10.10, 10.80, C.stone, 2);
      slab(tools, F.f, 4.08, 9.75, 0.44, 1.35, 0.34, C.stone, -0.18);
      slab(tools, F.f, 5.76, 9.75, 0.44, 1.35, 0.34, C.stone, -0.18);
      slab(tools, F.f, 4.92, 11.45, 1.45, 0.55, 0.34, C.stone, -0.18);
      slab(tools, F.f, 4.92, 10.05, 0.85, 1.15, 0.34, C.frame, -0.18);
      slab(tools, F.f, 4.92, 12.05, 0.16, 0.16, 0.95, C.walnut, -0.06);
      // #20 & #18 rusticated ground floor blocks & 4-console cornices
      for (const rs of [6.52, 8.65, 10.55, 12.62, 14.70, 16.70]) {
        slab(tools, F.f, rs, 2.95, 0.35, 0.70, 0.30, C.plinth, -0.16);
      }
      drawCornice(tools, F, 6.52, 12.62, 10.25, 11.05, C.stone, 4);
      drawCornice(tools, F, 12.62, 18.86, 9.75, 10.45, C.stone, 4);
      // #16 cornice + #14 stoop, spoked fanlight architrave & scrolled neck gable
      drawCornice(tools, F, 18.86, 24.50, 9.95, 10.65, C.stone, 4);
      drawStoop(tools, F, 25.45, 1.85, 1.15, 1.15);
      slab(tools, F.f, 25.45, 3.65, 1.15, 0.35, 0.32, C.stone, -0.16);
      drawGableTrim(tools, F, 26.65, 10.20, 2.30, 14.45, C.stone);
      // #12 cartouche plaque & white cornice with hoist beam
      slab(tools, F.f, 30.90, 3.90, 0.90, 0.65, 0.30, C.stone, -0.16);
      drawCornice(tools, F, 28.81, 32.97, 11.65, 12.35, C.stone, 2, 30.90);
      // #10 cornice & central dormer
      drawCornice(tools, F, 32.97, 37.88, 11.20, 11.90, C.stone, 4);
      slab(tools, F.f, 35.40, 11.90, 1.35, 1.25, 0.78, C.stone, -0.45);
      // #8 pilastered doorway, cornice & dormer
      slab(tools, F.f, 39.35, 4.15, 1.35, 0.35, 0.32, C.stone, -0.16);
      drawCornice(tools, F, 37.88, 44.10, 10.65, 11.40, C.stone, 4);
      slab(tools, F.f, 40.80, 11.40, 1.35, 1.20, 0.78, C.stone, -0.45);
      // #6 pilastered doorway & cornice
      slab(tools, F.f, 49.15, 3.75, 1.30, 0.32, 0.32, C.stone, -0.16);
      drawCornice(tools, F, 44.10, 50.46, 9.55, 10.20, C.stone, 4);
      // #4 2nd-floor Juliet iron rails, cornice & scrolled pediment dormer with hoist beam
      for (const js of [52.10, 54.90]) slab(tools, F.f, js, 4.25, 1.25, 0.65, 0.32, C.dark, -0.18);
      drawCornice(tools, F, 50.46, 56.88, 10.25, 10.95, C.stone, 4, 53.50);
      slab(tools, F.f, 53.50, 10.95, 1.85, 1.55, 0.78, C.stone, -0.45);
    },
  };

  // Leave interior blocked walls, elevated rooftop walls, courtyard recess, and South (#26) party wall plain
  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedOrNarrowWall(src.surfaces, w) || w.yb > 0.8
    || (w.n[1] > 0.90 && w.cz > 50)
    || (w.cx < -4 && w.cx > -12 && w.cz > 8 && w.cz < 16);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [
      {y: RG, pitch: 2.5, w: 0.95, o: {...SASH(2), depth: 0.16}},
      {y: R1, pitch: 2.5, w: 0.95, o: {...SASH(2), depth: 0.16}},
    ];
    if (w.yt > 10.0) rows.push({y: R2, pitch: 2.5, w: 0.90, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fEast],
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
