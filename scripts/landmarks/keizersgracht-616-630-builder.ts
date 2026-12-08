import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './keizersgracht-616-630-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, drawStoop, isBlockedOrNarrowWall, norm2, prepareEnsembleShell, R1, R2, RG, SASH, type MultiPandSrc} from './ag06-em-kit';

/**
 * Keizersgracht 616-630 canal row (7 contiguous Rijksmonumenten on the south bank of Keizersgracht
 * between Keizersgracht 614 and 632, anchored at BAG 0363100012175655 Keizersgracht 616).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/keizersgracht-616-630-brief.md & per-pand crops (E->W, s = 0 at #630 -> 45.95 at #616):
 *  - #630 (pand 6, s 0..4.95): dark charcoal 3-bay over souterrain, red loft shutter & scrolled neck gable;
 *  - #628 (pand 5, s 4.95..9.90): brown brick 3-bay, twin oval stucco cartouches & scrolled neck gable;
 *  - #626 (pand 4, s 9.90..14.77): brown brick 3-bay over stone souterrain with scrolled neck gable;
 *  - #624 (pand 3, s 14.77..19.86): warm red-brown brick 2-bay with stone ground floor & 6-console cornice;
 *  - #620 (pand 2, s 19.86..30.87): broad 5-bay red-brown brick mansion over rusticated stone base & stoop;
 *  - #618 (pand 1, s 30.87..38.37): brown brick 3-bay Keizershof with curved stoop, portico & portholes;
 *  - #616 (pand 0, s 38.37..45.95): brown brick 2-bay over white ground floor with 11-console cornice.
 */
export function buildKeizersgracht616630(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fNorth: Front = {
    tag: 'w02-13',
    a: [45.11, -8.47],
    b: [0.29, -18.64],
    n: norm2(0.2214, -0.9752),
    ownEdge: true,
    segs: [
      // #630 (pand 6, s 0..4.95) — charcoal 3-bay, red loft shutter & neck gable
      {
        s: [0, 4.95],
        bands: [[2.55, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 0.90, w: 0.85, y: [0.35, 2.25], o: DOOR(C.dark)},
          {s: 2.45, w: 0.95, y: [0.45, 2.25], o: SASH(2)},
          {s: 4.05, w: 0.95, y: [0.45, 2.25], o: SASH(2)},
          ...[0.90, 2.45, 4.05].flatMap(s => [
            {s, w: 0.95, y: [3.25, 6.45] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [7.25, 9.95] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [10.65, 12.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #628 (pand 5, s 4.95..9.90) — brown brick 3-bay, stucco oval cartouches & neck gable
      {
        s: [4.95, 9.90],
        bands: [[2.65, C.plinth], [99, C.brick]],
        wins: [
          {s: 5.85, w: 0.85, y: [0.35, 2.25], o: DOOR(C.dark)},
          {s: 7.40, w: 0.95, y: [0.45, 2.25], o: SASH(2)},
          {s: 8.95, w: 0.95, y: [0.45, 2.25], o: SASH(2)},
          ...[5.85, 7.40, 8.95].flatMap(s => [
            {s, w: 0.95, y: [3.25, 6.45] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [7.25, 9.95] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [10.65, 12.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #626 (pand 4, s 9.90..14.77) — brown brick 3-bay over souterrain & neck gable
      {
        s: [9.90, 14.77],
        bands: [[2.55, C.plinth], [99, C.brick]],
        wins: [
          {s: 10.80, w: 0.85, y: [0.35, 2.25], o: DOOR(C.dark)},
          {s: 12.35, w: 0.95, y: [0.45, 2.25], o: SASH(2)},
          {s: 13.85, w: 0.95, y: [0.45, 2.25], o: SASH(2)},
          ...[10.80, 12.35, 13.85].flatMap(s => [
            {s, w: 0.95, y: [3.25, 6.45] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [7.25, 9.95] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [10.65, 12.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #624 (pand 3, s 14.77..19.86) — red-brown brick 2-bay, 6-console cornice
      {
        s: [14.77, 19.86],
        bands: [[2.55, C.plinth], [99, C.red]],
        wins: [
          {s: 16.05, w: 1.15, y: [0.35, 2.25], o: DOOR(C.dark)},
          {s: 18.45, w: 1.15, y: [0.45, 2.25], o: SASH(2)},
          ...[16.05, 18.45].flatMap(s => [
            {s, w: 1.15, y: [3.35, 6.55] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.35, 10.25] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [11.05, 13.25] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [13.95, 15.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #620 (pand 2, s 19.86..30.87) — 5-bay red-brown brick over rusticated stone base & stoop
      {
        s: [19.86, 30.87],
        bands: [[2.35, C.plinth], [99, C.red]],
        wins: [
          {s: 21.15, w: 1.05, y: [0.35, 1.95], o: {...DOOR(C.dark), bars: [1.40]}},
          {s: 23.45, w: 1.05, y: [0.35, 1.95], o: SASH(2)},
          {s: 25.55, w: 1.05, y: [0.35, 1.95], o: SASH(2)},
          {s: 27.65, w: 1.05, y: [0.35, 1.95], o: SASH(2)},
          {s: 29.65, w: 1.05, y: [0.35, 1.95], o: SASH(2)},
          ...[21.15, 23.45, 25.55, 27.65, 29.65].flatMap(s => [
            {s, w: 1.15, y: [2.85, 6.15] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [6.95, 9.85] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [10.65, 12.85] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [13.55, 15.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #618 (pand 1, s 30.87..38.37) — Keizershof brown brick 3-bay, curved stoop & portico
      {
        s: [30.87, 38.37],
        bands: [[1.65, C.plinth], [99, C.brick]],
        wins: [
          {s: 32.35, w: 1.15, y: [1.85, 5.15], o: DOOR(C.dark)},
          {s: 34.65, w: 1.25, y: [1.95, 5.15], o: SASH(2)},
          {s: 36.95, w: 1.25, y: [1.95, 5.15], o: SASH(2)},
          ...[32.35, 34.65, 36.95].flatMap(s => [
            {s, w: 1.20, y: [6.05, 9.35] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [10.15, 12.65] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [13.35, 15.05] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #616 (pand 0, s 38.37..45.95) — brown brick 2-bay over white ground floor & 11-console cornice
      {
        s: [38.37, 45.95],
        bands: [[2.95, C.stone], [99, C.brick]],
        wins: [
          {s: 40.35, w: 1.35, y: [0.45, 2.55], o: SASH(2)},
          {s: 43.95, w: 1.25, y: [0.35, 2.65], o: DOOR(C.dark)},
          ...[40.35, 43.95].flatMap(s => [
            {s, w: 1.45, y: [3.85, 7.65] as [number, number], o: SASH(2)},
            {s, w: 1.40, y: [8.45, 11.45] as [number, number], o: SASH(2)},
            {s, w: 1.35, y: [12.15, 14.35] as [number, number], o: SASH(2)},
            {s, w: 1.30, y: [14.95, 16.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      // #630 red loft shutter & scrolled sandstone neck gable
      slab(tools, F.f, 2.45, 13.65, 0.95, 1.35, 0.36, C.red, -0.18);
      drawGableTrim(tools, F, 2.45, 13.65, 2.25, 17.65, C.stone, false);
      // #628 & #626 twin oval stucco cartouches & scrolled sandstone neck gables
      slab(tools, F.f, 5.85, 13.35, 0.85, 0.95, 0.34, C.stone, -0.18);
      slab(tools, F.f, 8.95, 13.35, 0.85, 0.95, 0.34, C.stone, -0.18);
      drawGableTrim(tools, F, 7.40, 13.65, 2.25, 17.65, C.stone);
      drawGableTrim(tools, F, 12.35, 13.65, 2.25, 17.55, C.stone);
      // #624 tall 6-console white cornice
      drawCornice(tools, F, 14.77, 19.86, 16.05, 17.55, C.stone, 6);
      // #620 curved stoop & French balcony railings + white cornice
      drawStoop(tools, F, 22.15, 2.05, 1.45, 1.30);
      drawCornice(tools, F, 19.86, 30.87, 15.65, 16.75, C.stone, 8);
      // #618 Keizershof curved double stoop, classical doorway portico, porthole attic & cornice
      drawStoop(tools, F, 32.35, 2.35, 1.65, 1.45);
      for (const sp of [31.55, 33.15]) slab(tools, F.f, sp, 1.65, 0.32, 3.65, 0.32, C.stone, -0.16);
      slab(tools, F.f, 32.35, 5.30, 1.95, 0.42, 0.38, C.stone, -0.16);
      drawCornice(tools, F, 30.87, 38.37, 16.75, 18.45, C.stone, 6, 34.65);
      // #616 11-console classical cornice & central hoist pole
      drawCornice(tools, F, 38.37, 45.95, 16.65, 17.95, C.stone, 11, 42.15);
    },
  };

  // Leave interior blocked walls, elevated rooftop walls, and East (#632) & West (#614) party walls plain
  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedOrNarrowWall(src.surfaces, w) || w.yb > 0.8
    || (w.n[0] > 0.90 && w.cx > 40)
    || (w.n[0] < -0.90 && w.cx < 2);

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
