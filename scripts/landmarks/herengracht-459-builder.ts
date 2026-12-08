import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './herengracht-459-footprints.json';
import {C, DOOR, drawCornice, drawStoop, isBlockedAlongWall, norm2, prepareEnsembleShell, R1, R2, RG, SASH, type MultiPandSrc} from './ag06-em-kit';

/**
 * Herengracht 459 (BAG 0363100012570566, 1670, 5-bay canal mansion facing SW along the bend).
 * Read from recording_2025-06-16_06-42-40_00504 (w01-224): grey stone souterrain, elevated double
 * stoop with wrought-iron handrails, white classical entrance portal with oval fanlight, 5-bay
 * brown brick facade with ochre sun-awning hoods and bracketed white crowning cornice.
 */
export function buildHerengracht459(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);
  const bays = [1.34, 4.15, 6.89, 9.65, 12.70];

  const fCanal: Front = {
    tag: 'w01-224',
    a: [-8.26, -1.74],
    b: [1.73, 7.76],
    n: norm2(-9.50, 9.99),
    ownEdge: true,
    segs: [
      {
        s: [0, 13.78],
        bands: [[2.25, C.plinth], [99, C.brick]],
        wins: [
          // Souterrain grilles
          ...[1.34, 4.15, 9.65, 12.70].map(s => ({s, w: 1.15, y: [0.45, 1.65] as [number, number], o: SASH(2)})),
          // Beletage: central portal double door + transom, 4 tall windows
          {s: 6.89, w: 1.45, y: [2.45, 4.95], o: DOOR(C.dark)},
          {s: 6.89, w: 1.45, y: [5.25, 6.15], o: {...SASH(2), bars: [0.45]}},
          ...[1.34, 4.15, 9.65, 12.70].map(s => ({s, w: 1.40, y: [2.75, 6.25] as [number, number], o: SASH(3)})),
          // 1st floor
          ...bays.map(s => ({s, w: 1.35, y: [7.15, 9.85] as [number, number], o: SASH(2)})),
          // 2nd floor
          ...[1.34, 4.15, 6.89, 9.65].map(s => ({s, w: 1.30, y: [10.65, 12.85] as [number, number], o: SASH(2)})),
          {s: 12.70, w: 1.20, y: [11.20, 13.10], o: SASH(2)},
        ],
      },
    ],
    extra: (tools, F) => {
      drawStoop(tools, F, 6.89, 4.10, 2.25, 1.85, true);
      // White classical entrance portal frame & central 1st-floor surround
      for (const sp of [5.85, 7.93]) slab(tools, F.f, sp, 2.25, 0.42, 4.30, 0.24, C.stone, -0.08);
      slab(tools, F.f, 6.89, 6.45, 2.75, 0.35, 0.34, C.stone, -0.08);
      for (const sp of [6.00, 7.78]) slab(tools, F.f, sp, 6.80, 0.32, 3.25, 0.22, C.stone, -0.08);
      // Striped ochre sun-awning hoods over upper sashes
      for (const s of bays) {
        slab(tools, F.f, s, 6.05, 1.45, 0.42, 0.52, C.tile, -0.08);
        slab(tools, F.f, s, 9.65, 1.40, 0.40, 0.50, C.tile, -0.08);
        slab(tools, F.f, s, 12.65, 1.35, 0.36, 0.46, C.tile, -0.08);
      }
      drawCornice(tools, F, 0, 11.62, 13.85, 14.95, C.stone, 7);
    },
  };

  const fRear: Front = {
    tag: 'w02-43',
    a: [13.51, -5.54],
    b: [3.89, -14.65],
    n: norm2(9.11, -9.62),
    segs: [
      {
        s: [0, 13.24],
        bands: [[2.25, C.plinth], [99, C.brick]],
        wins: [1.8, 4.5, 6.8, 9.2, 11.6].flatMap(s => [
          {s, w: 1.20, y: RG, o: SASH(2)},
          {s, w: 1.20, y: R1, o: SASH(2)},
          {s, w: 1.15, y: R2, o: SASH(2)},
          {s, w: 1.10, y: [10.85, 12.85] as [number, number], o: SASH(2)},
        ]),
      },
    ],
  };

  // Party walls face SE (133 deg) and NW (313 deg) against adjacent Herengracht houses
  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w) || Math.abs(w.n[0] * 0.73 - w.n[1] * 0.68) > 0.85;

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [
      {y: RG, pitch: 2.6, w: 1.00, o: {...SASH(2), depth: 0.16}},
      {y: R1, pitch: 2.6, w: 1.00, o: {...SASH(2), depth: 0.16}},
    ];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.6, w: 0.95, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fCanal, fRear],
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
