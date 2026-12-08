import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './herengracht-478-480-footprints.json';
import {C, DOOR, drawCornice, drawStoop, isBlockedAlongWall, norm2, prepareEnsembleShell, SASH, type MultiPandSrc} from './ag06-em-kit';

/**
 * Herengracht 478-480 (1666 & 1670 twin double canal mansions, RM 1867 & 1868).
 *
 * Read from Gemeente Amsterdam panoramas (w01-283, w02-12, w03-103 2024-2025):
 *  - #480 (pand 1, E half s=0..14.93): 5-bay dark charcoal brick (C.charcoal) over curved double-flight
 *    stone stoop, arched white doorway + radial fanlight, sculpted balcony window & attic frieze
 *    windows beneath 6 heavy white console brackets.
 *  - #478 (pand 0, W half s=14.93..29.84): 5-bay dark brown brick (C.brick) with rusticated stone
 *    plinth & corner quoins, double-flight stone stoop, pedimented white central doorway, attic
 *    parapet with central sculpted crest & deep cornice.
 */
export function buildHerengracht478480(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);
  const fCanal: Front = {
    tag: 'w02-12',
    a: [28.21, -7.88],
    b: [-0.90, -14.41],
    n: norm2(0.2188, -0.9758),
    ownEdge: true,
    segs: [
      {
        // #480 W wing (p=1)
        s: [0, 6.25],
        bands: [[1.95, C.plinth], [99, C.charcoal]],
        wins: [
          ...[1.75, 4.45].map(s => ({s, w: 1.45, y: [0.35, 1.55] as [number, number], o: SASH(2)})),
          ...[1.75, 4.45].map(s => ({s, w: 1.55, y: [2.50, 6.20] as [number, number], o: SASH(2)})),
          ...[1.75, 4.45].map(s => ({s, w: 1.45, y: [7.10, 9.75] as [number, number], o: SASH(2)})),
          ...[1.75, 4.45].map(s => ({s, w: 1.45, y: [10.65, 12.15] as [number, number], o: SASH(2)})),
        ],
      },
      {
        // #480 center doorway bay (no plinth seam crossing door)
        s: [6.25, 8.65],
        bands: [[99, C.charcoal]],
        wins: [
          {s: 7.46, w: 1.75, y: [1.95, 5.45], o: DOOR(C.dark)},
          {s: 7.46, w: 1.65, y: [6.80, 9.65], o: SASH(2)},
          {s: 7.46, w: 1.45, y: [10.65, 12.15], o: SASH(2)},
        ],
      },
      {
        // #480 E wing (p=1)
        s: [8.65, 14.93],
        bands: [[1.95, C.plinth], [99, C.charcoal]],
        wins: [
          ...[10.45, 13.15].map(s => ({s, w: 1.45, y: [0.35, 1.55] as [number, number], o: SASH(2)})),
          ...[10.45, 13.15].map(s => ({s, w: 1.55, y: [2.50, 6.20] as [number, number], o: SASH(2)})),
          ...[10.45, 13.15].map(s => ({s, w: 1.45, y: [7.10, 9.75] as [number, number], o: SASH(2)})),
          ...[10.45, 13.15].map(s => ({s, w: 1.45, y: [10.65, 12.15] as [number, number], o: SASH(2)})),
        ],
      },
      {
        // #478 W wing (p=0)
        s: [14.93, 21.25],
        bands: [[2.55, C.plinth], [99, C.brick]],
        wins: [
          ...[16.70, 19.35].map(s => ({s, w: 1.45, y: [0.35, 1.75] as [number, number], o: SASH(2)})),
          ...[16.70, 19.35].map(s => ({s, w: 1.55, y: [3.05, 6.65] as [number, number], o: SASH(2)})),
          ...[16.70, 19.35].map(s => ({s, w: 1.45, y: [7.70, 10.50] as [number, number], o: SASH(2)})),
          ...[16.70, 19.35].map(s => ({s, w: 1.40, y: [11.40, 13.25] as [number, number], o: SASH(2)})),
        ],
      },
      {
        // #478 center doorway bay (no plinth seam crossing door)
        s: [21.25, 23.55],
        bands: [[99, C.brick]],
        wins: [
          {s: 22.40, w: 1.65, y: [2.35, 5.40], o: DOOR(C.dark)},
          {s: 22.40, w: 1.55, y: [5.55, 6.90], o: {kind: 'arch' as const, cols: 3, rows: 1, back: C.dark}},
          {s: 22.40, w: 1.45, y: [7.70, 10.50], o: SASH(2)},
          {s: 22.40, w: 1.40, y: [11.40, 13.25], o: SASH(2)},
        ],
      },
      {
        // #478 E wing (p=0)
        s: [23.55, 29.84],
        bands: [[2.55, C.plinth], [99, C.brick]],
        wins: [
          ...[25.45, 28.10].map(s => ({s, w: 1.45, y: [0.35, 1.75] as [number, number], o: SASH(2)})),
          ...[25.45, 28.10].map(s => ({s, w: 1.55, y: [3.05, 6.65] as [number, number], o: SASH(2)})),
          ...[25.45, 28.10].map(s => ({s, w: 1.45, y: [7.70, 10.50] as [number, number], o: SASH(2)})),
          ...[25.45, 28.10].map(s => ({s, w: 1.40, y: [11.40, 13.25] as [number, number], o: SASH(2)})),
        ],
      },
    ],
    extra: (tools, F) => {
      // #480 curved double-flight stone stoop + classical portico + balcony cheek + frieze consoles
      drawStoop(tools, F, 7.46, 4.10, 1.90, 1.85, true);
      for (const ds of [-1.15, 1.15]) slab(tools, F.f, 7.46 + ds, 1.90, 0.34, 4.30, 0.28, C.stone);
      slab(tools, F.f, 7.46, 6.10, 2.70, 0.32, 0.42, C.stone);
      slab(tools, F.f, 7.46, 9.75, 2.40, 0.45, 0.28, C.stone);
      drawCornice(tools, F, 0, 14.93, 13.55, 14.45, C.stone, 8);
      // #478 stone double-flight stoop, pilasters, corner quoins & attic balustrade cornice
      drawStoop(tools, F, 22.40, 3.80, 2.30, 1.80, true);
      for (const qs of [15.18, 29.58]) slab(tools, F.f, qs, 2.55, 0.44, 12.0, 0.10, C.stone);
      for (const ds of [-1.10, 1.10]) slab(tools, F.f, 22.40 + ds, 2.30, 0.34, 4.80, 0.26, C.stone);
      slab(tools, F.f, 22.40, 7.05, 2.55, 0.30, 0.36, C.stone);
      drawCornice(tools, F, 14.93, 29.84, 14.80, 15.85, C.stone, 10);
      slab(tools, F.f, 22.40, 15.85, 4.20, 1.10, 0.26, C.stone);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w) || w.yb > 0.5 || w.len < 2.8 || w.yt < 8.0;

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const isEast = w.cx > 13.64;
    const rows: Zone['rows'] = [
      {y: [2.2, 5.2], pitch: 2.9, w: 1.15, o: {...SASH(2), depth: 0.16}},
      {y: [6.4, 9.2], pitch: 2.9, w: 1.15, o: {...SASH(2), depth: 0.16}},
    ];
    if (w.yt > 11.8) rows.push({y: [10.1, 12.2], pitch: 2.9, w: 1.05, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, isEast ? C.charcoal : C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fCanal],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    wallFor: w => (w.cx > 13.64 ? C.charcoal : C.brick),
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
