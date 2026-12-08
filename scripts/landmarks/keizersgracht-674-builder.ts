import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './keizersgracht-674-footprints.json';
import {C, DOOR, drawCornice, drawStoop, isBlockedAlongWall, norm2, prepareEnsembleShell, SASH, type MultiPandSrc} from './ag06-em-kit';

/**
 * Keizersgracht 674 (1671 classical sandstone canal house by Adriaan Dortsman, RM 2696).
 *
 * Read from Gemeente Amsterdam panoramas (w02-13 2024):
 *  - 5-bay buff sandstone (C.stone) classical facade with dark bronze-green double entrance door,
 *    radial spoked semicircular fanlight, twin wall pilasters supporting a projecting curved balcony
 *    slab + balustrade, low souterrain windows behind stoop & flanking bays, twin carriage lanterns,
 *    1st-floor sash bays, upper frieze attic windows, and heavy dentil cornice.
 */
export function buildKeizersgracht674(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);
  const fCanal: Front = {
    tag: 'w02-13',
    a: [7.72, -5.42],
    b: [-6.12, -8.64],
    n: norm2(0.2266, -0.9740),
    ownEdge: true,
    segs: [
      {
        s: [0, 4.26],
        bands: [[1.65, C.plinth], [99, C.stone]],
        wins: [
          ...[1.35, 3.45].map(s => ({s, w: 1.25, y: [0.30, 1.35] as [number, number], o: {...SASH(2), bars: [0.55]}})),
          ...[1.35, 3.45].map(s => ({s, w: 1.40, y: [2.10, 6.20] as [number, number], o: SASH(3)})),
          ...[1.35, 3.45].map(s => ({s, w: 1.40, y: [8.00, 11.40] as [number, number], o: SASH(3)})),
          ...[1.35, 3.45].map(s => ({s, w: 1.35, y: [13.20, 14.55] as [number, number], o: SASH(3)})),
        ],
      },
      {
        s: [4.26, 10.00],
        bands: [[99, C.stone]],
        wins: [
          {s: 7.10, w: 1.90, y: [1.55, 4.95], o: DOOR(C.dark)},
          {s: 7.10, w: 1.85, y: [5.15, 6.45], o: {kind: 'arch' as const, cols: 5, rows: 1, back: C.dark, depth: 0.20}},
          {s: 7.10, w: 1.85, y: [8.00, 11.40], o: SASH(3)},
          {s: 7.10, w: 1.85, y: [13.20, 14.55], o: SASH(3)},
        ],
      },
      {
        s: [10.00, 14.21],
        bands: [[1.65, C.plinth], [99, C.stone]],
        wins: [
          ...[10.80, 12.85].map(s => ({s, w: 1.25, y: [0.30, 1.35] as [number, number], o: {...SASH(2), bars: [0.55]}})),
          ...[10.80, 12.85].map(s => ({s, w: 1.40, y: [2.10, 6.20] as [number, number], o: SASH(3)})),
          ...[10.80, 12.85].map(s => ({s, w: 1.40, y: [8.00, 11.40] as [number, number], o: SASH(3)})),
          ...[10.80, 12.85].map(s => ({s, w: 1.35, y: [13.20, 14.55] as [number, number], o: SASH(3)})),
        ],
      },
    ],
    extra: (tools, F) => {
      // Central stoop + dark bronze balusters
      drawStoop(tools, F, 7.10, 3.60, 1.50, 1.65, true);
      // Portico pilasters flanking central doorway
      for (const ds of [-1.45, 1.45]) {
        slab(tools, F.f, 7.10 + ds, 1.50, 0.52, 5.20, 0.34, C.stone);
      }
      // Overhanging balcony entablature & solid curved sandstone parapet (y = 6.75..7.95)
      slab(tools, F.f, 7.10, 6.70, 3.85, 0.38, 1.05, C.stone);
      slab(tools, F.f, 7.10, 7.08, 3.70, 0.92, 0.98, C.stone);
      // Central balcony window pediment hood & pilasters
      slab(tools, F.f, 7.10, 11.50, 2.35, 0.28, 0.26, C.stone);
      // Twin wall lanterns flanking outer bays
      for (const ls of [0.65, 13.55]) {
        slab(tools, F.f, ls, 4.10, 0.22, 0.42, 0.38, C.dark);
      }
      // Main sandstone cornice + attic stringcourse
      slab(tools, F.f, 7.10, 12.60, 14.15, 0.20, 0.16, C.stone);
      drawCornice(tools, F, 0, 14.21, 15.65, 16.45, C.stone, 14);
      // Flanking wing cornices where yt rises to 18.85
      drawCornice(tools, F, 0, 4.26, 17.95, 18.85, C.stone, 4);
      drawCornice(tools, F, 10.00, 14.21, 17.95, 18.85, C.stone, 4);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w) || w.yb > 0.5 || w.len < 2.8 || w.yt < 8.0;

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [
      {y: [2.2, 5.2], pitch: 2.9, w: 1.15, o: {...SASH(2), depth: 0.16}},
      {y: [6.4, 9.2], pitch: 2.9, w: 1.15, o: {...SASH(2), depth: 0.16}},
    ];
    if (w.yt > 13.2) rows.push({y: [10.4, 12.6], pitch: 2.9, w: 1.10, o: {...SASH(2), depth: 0.16}});
    if (w.yt > 16.5) rows.push({y: [13.8, 15.6], pitch: 2.9, w: 1.00, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fCanal],
    wall: C.stone,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.stone,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
