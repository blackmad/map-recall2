import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './keizersgracht-596-614-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, drawStoop, isBlockedOrNarrowWall, norm2, prepareEnsembleShell, R1, R2, RG, SASH, type MultiPandSrc} from './ag06-em-kit';

/**
 * Keizersgracht 596-614 canal ensemble (10 contiguous pands on the south bank of Keizersgracht
 * between Vijzelstraat/Nieuwe Spiegelstraat and Keizersgracht 616, anchored at BAG 0363100012165045).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/keizersgracht-596-614-brief.md & per-pand crops (E->W, s = 0 at #614 -> 81.80 at #596):
 *  - #614 (pand 9, s 0..5.36): brown brick 2-bay over white stone souterrain with 5-console cornice;
 *  - #612 (pand 8, s 5.36..14.73): charcoal 4-bay with stoop & 8-console triglyph cornice;
 *  - #610 (pand 7, s 15.06..22.09): brown brick 3-bay with stoop, twin oval cartouches & neck gable;
 *  - #608 (pand 6, s 22.30..29.73): brown brick 3-bay with raised left stoop & sandstone neck gable;
 *  - #606 (pand 5, s 29.73..37.17): brown brick 3-bay with right stoop & scrolled neck gable;
 *  - #604 (pand 4, s 37.17..52.09): wide 3-bay brick palace with curved double stoop, pilasters & triglyph cornice;
 *  - #602 (pand 3, s 52.09..57.27): 5-storey charcoal 2-bay with classical portal & garlanded cornice;
 *  - #600 (pand 2, s 57.27..62.46): charcoal 3-bay with central projecting hoist dormer gable;
 *  - #598 (pand 1, s 62.46..67.64): charcoal 2-bay with white cornice & twin hoist beams;
 *  - #596 (pand 0, s 67.64..81.80): charcoal 3-bay mansion with projecting white pilasters, portico & pediment.
 */
export function buildKeizersgracht596614(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);
  // Restore internal party wall quads between p6 and p7 dropped by prepareEnsembleShell
  src.surfaces.push(
    {
      type: 'WallSurface',
      rings: [[[49.251, 15.306, 19.145], [51.203, 15.281, 10.674], [51.203, 0, 10.674], [49.251, 0, 19.145]]],
    },
    {
      type: 'WallSurface',
      rings: [[[46.986, 14.406, 28.973], [49.251, 14.446, 19.145], [49.251, 0, 19.145], [46.986, 0, 28.973]]],
    },
  );
  src.surfacePand.push(7, 7);

  const fNorth: Front = {
    tag: 'w01-13',
    a: [74.02, 10.98],
    b: [-5.58, -7.91],
    n: norm2(0.2305, -0.9731),
    ownEdge: true,
    segs: [
      // #614 (pand 9, s 0..5.36)
      {
        s: [0, 5.36],
        bands: [[1.45, C.plinth], [99, C.brick]],
        wins: [
          {s: 1.55, w: 1.10, y: [0.35, 1.25], o: SASH(2)},
          {s: 3.65, w: 1.10, y: [0.35, 1.35], o: DOOR(C.dark)},
          ...[1.55, 3.65].flatMap(s => [
            {s, w: 1.15, y: [2.15, 5.35] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [6.15, 8.95] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [9.75, 11.95] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [12.65, 14.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #612 (pand 8, s 5.36..14.73)
      {
        s: [5.36, 14.73],
        bands: [[1.45, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 6.55, w: 1.05, y: [1.65, 4.45], o: SASH(2)},
          {s: 8.65, w: 1.05, y: [1.55, 4.45], o: DOOR(C.dark)},
          {s: 11.05, w: 1.15, y: [1.65, 4.45], o: SASH(2)},
          {s: 13.45, w: 1.15, y: [1.65, 4.45], o: SASH(2)},
          ...[6.55, 8.85, 11.15, 13.45].flatMap(s => [
            {s, w: 1.10, y: [5.25, 7.85] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [8.55, 10.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #610 (pand 7, s 15.06..22.09)
      {
        s: [15.06, 22.09],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 16.35, w: 1.15, y: [1.55, 4.45], o: SASH(2)},
          {s: 18.55, w: 1.15, y: [1.55, 4.45], o: SASH(2)},
          {s: 20.65, w: 1.05, y: [1.45, 4.45], o: DOOR(C.dark)},
          ...[16.35, 18.55, 20.65].flatMap(s => [
            {s, w: 1.15, y: [5.15, 7.95] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [8.65, 11.05] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [11.75, 13.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #608 (pand 6, s 22.30..29.73)
      {
        s: [22.30, 29.73],
        bands: [[1.45, C.plinth], [99, C.brick]],
        wins: [
          {s: 23.65, w: 1.05, y: [1.55, 4.45], o: DOOR(C.dark)},
          {s: 26.00, w: 1.15, y: [1.65, 4.45], o: SASH(2)},
          {s: 28.35, w: 1.15, y: [1.65, 4.45], o: SASH(2)},
          ...[23.65, 26.00, 28.35].flatMap(s => [
            {s, w: 1.15, y: [5.25, 8.15] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [8.85, 11.35] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [12.05, 14.05] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #606 (pand 5, s 29.73..37.17)
      {
        s: [29.73, 37.17],
        bands: [[1.45, C.plinth], [99, C.brick]],
        wins: [
          {s: 31.10, w: 1.15, y: [1.65, 4.45], o: SASH(2)},
          {s: 33.45, w: 1.15, y: [1.65, 4.45], o: SASH(2)},
          {s: 35.80, w: 1.05, y: [1.55, 4.45], o: DOOR(C.dark)},
          ...[31.10, 33.45, 35.80].flatMap(s => [
            {s, w: 1.15, y: [5.25, 8.15] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [8.85, 11.35] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [12.05, 14.05] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #604 (pand 4, s 37.17..52.09)
      {
        s: [37.17, 52.09],
        bands: [[1.45, C.plinth], [99, C.brick]],
        wins: [
          {s: 40.35, w: 1.55, y: [1.85, 5.45], o: SASH(2)},
          {s: 44.60, w: 1.55, y: [1.75, 5.45], o: DOOR(C.dark)},
          {s: 48.85, w: 1.55, y: [1.85, 5.45], o: SASH(2)},
          ...[40.35, 44.60, 48.85].flatMap(s => [
            {s, w: 1.50, y: [6.45, 10.15] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [11.05, 12.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #602 (pand 3, s 52.09..57.27)
      {
        s: [52.09, 57.27],
        bands: [[1.45, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 53.55, w: 1.20, y: [1.65, 4.45], o: SASH(2)},
          {s: 55.75, w: 1.05, y: [1.55, 4.45], o: DOOR(C.dark)},
          ...[53.55, 55.75].flatMap(s => [
            {s, w: 1.15, y: [5.25, 7.85] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [8.55, 10.65] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [11.35, 13.05] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [13.55, 14.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #600 (pand 2, s 57.27..62.46)
      {
        s: [57.27, 62.46],
        bands: [[1.15, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 58.35, w: 1.00, y: [1.35, 3.85], o: SASH(2)},
          {s: 59.85, w: 1.05, y: [1.35, 3.85], o: SASH(2)},
          {s: 61.35, w: 1.00, y: [1.25, 3.85], o: DOOR(C.dark)},
          ...[58.35, 59.85, 61.35].flatMap(s => [
            {s, w: 1.05, y: [4.55, 7.15] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [7.85, 9.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #598 (pand 1, s 62.46..67.64)
      {
        s: [62.46, 67.64],
        bands: [[0.95, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 63.85, w: 1.15, y: [1.05, 3.65], o: DOOR(C.dark)},
          {s: 66.05, w: 1.25, y: [1.15, 3.65], o: SASH(2)},
          ...[63.85, 66.05].flatMap(s => [
            {s, w: 1.20, y: [4.45, 7.15] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.85, 9.95] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [10.55, 11.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #596 (pand 0, s 67.64..81.80)
      {
        s: [67.64, 81.80],
        bands: [[1.35, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 70.55, w: 1.55, y: [1.55, 4.75], o: SASH(2)},
          {s: 74.70, w: 1.45, y: [1.45, 4.75], o: DOOR(C.dark)},
          {s: 78.85, w: 1.55, y: [1.55, 4.75], o: SASH(2)},
          ...[70.55, 74.70, 78.85].flatMap(s => [
            {s, w: 1.50, y: [5.55, 8.55] as [number, number], o: SASH(2)},
            {s, w: 1.35, y: [9.25, 10.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      // #614 & #612 stoops + deep console cornices
      drawCornice(tools, F, 0, 5.36, 15.20, 16.55, C.stone, 4, 2.65);
      drawStoop(tools, F, 8.65, 2.25, 1.55, 1.35);
      drawCornice(tools, F, 5.36, 14.73, 11.25, 12.25, C.stone, 8);
      // #610 stoop, twin stucco oval cartouches & scrolled neck gable
      drawStoop(tools, F, 20.65, 1.85, 1.45, 1.25);
      slab(tools, F.f, 16.35, 13.75, 0.85, 0.95, 0.34, C.stone, -0.18);
      slab(tools, F.f, 20.65, 13.75, 0.85, 0.95, 0.34, C.stone, -0.18);
      drawGableTrim(tools, F, 18.55, 13.75, 2.85, 17.85, C.stone);
      // #608 & #606 stoops + tall scrolled neck gables
      drawStoop(tools, F, 23.65, 1.95, 1.55, 1.35);
      drawGableTrim(tools, F, 26.00, 14.95, 3.00, 20.85, C.stone);
      drawStoop(tools, F, 35.80, 1.95, 1.55, 1.35);
      drawGableTrim(tools, F, 33.45, 14.95, 3.00, 20.85, C.stone);
      // #604 double-flight curved stoop, white doorway/pediment bay, corner pilasters & triglyph cornice
      drawStoop(tools, F, 44.60, 3.95, 1.65, 1.55);
      for (const px of [37.55, 51.65]) slab(tools, F.f, px, 1.45, 0.55, 12.95, 0.32, C.stone, -0.16);
      slab(tools, F.f, 44.60, 5.55, 2.35, 0.45, 0.42, C.stone, -0.16);
      slab(tools, F.f, 44.60, 10.25, 2.25, 0.45, 0.38, C.stone, -0.16);
      drawCornice(tools, F, 37.17, 52.09, 13.85, 15.25, C.stone, 8, 41.20);
      slab(tools, F.f, 48.00, 15.29, 0.16, 0.16, 0.95, C.walnut, -0.06);
      // #602-#600 garlanded 4-console cornice & projecting central hoist dormer
      drawStoop(tools, F, 55.75, 1.85, 1.55, 1.25);
      drawCornice(tools, F, 52.09, 57.27, 15.05, 16.20, C.stone, 4);
      drawCornice(tools, F, 57.27, 62.46, 10.65, 11.45, C.stone, 4);
      slab(tools, F.f, 59.85, 11.45, 1.65, 2.15, 0.78, C.stone, -0.45);
      // #598 cornice & twin hoist beams + #596 pilastered entrance portico & cornice
      drawCornice(tools, F, 62.46, 67.64, 12.10, 12.95, C.stone, 4, 63.85);
      slab(tools, F.f, 66.05, 12.99, 0.16, 0.16, 0.95, C.walnut, -0.06);
      drawStoop(tools, F, 74.70, 3.45, 1.55, 1.55);
      for (const sp of [73.45, 75.95]) slab(tools, F.f, sp, 1.35, 0.38, 8.35, 0.32, C.stone, -0.16);
      slab(tools, F.f, 74.70, 4.95, 2.45, 0.48, 0.38, C.stone, -0.16);
      slab(tools, F.f, 74.70, 8.75, 2.35, 0.72, 0.42, C.stone, -0.16);
      drawCornice(tools, F, 67.64, 81.80, 11.15, 12.25, C.stone, 6);
    },
  };

  // Leave interior blocked walls, elevated rooftop walls, and East (#616) party wall plain
  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedOrNarrowWall(src.surfaces, w) || w.yb > 0.8
    || (w.n[0] > 0.90 && w.cx > 70);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [
      {y: RG, pitch: 2.6, w: 0.95, o: {...SASH(2), depth: 0.16}},
      {y: R1, pitch: 2.6, w: 0.95, o: {...SASH(2), depth: 0.16}},
    ];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.6, w: 0.90, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fNorth],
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
