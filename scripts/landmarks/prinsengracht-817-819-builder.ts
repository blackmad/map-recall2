import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './prinsengracht-817-819-footprints.json';
import {C, DOOR, drawCornice, isBlockedAlongWall, norm2, prepareEnsembleShell, SASH, type MultiPandSrc} from './ag06-em-kit';

/**
 * Prinsengracht 817-819 (1747 tucked 2-bay dark charcoal canal house).
 *
 * Read from Gemeente Amsterdam panoramas (w04-193 2025):
 *  - Narrow 5.83 m Prinsengracht S front (a=[0.34,-1.20] -> b=[6.04,0.07]):
 *      * Painted dark charcoal brick (C.charcoal) over continuous cream-white timber base (C.stone, 0..1.90 m)
 *        housing 3 low souterrain casements; two tall white-trimmed 1st-floor sashes; recessed black-framed
 *        attic/stair bay to the east edge (`yt=8.38` step up over `s=3.77..5.83`).
 */
export function buildPrinsengracht817819(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);
  const fCanal: Front = {
    tag: 'w04-193',
    a: [0.34, -1.20],
    b: [6.04, 0.07],
    n: norm2(-0.2170, 0.9762),
    ownEdge: true,
    segs: [
      {
        s: [0, 3.77],
        bands: [[1.90, C.stone], [99, C.charcoal]],
        wins: [
          ...[0.95, 1.90, 2.85].map(s => ({s, w: 0.72, y: [0.25, 1.50] as [number, number], o: SASH(1)})),
          ...[1.05, 2.75].map(s => ({s, w: 1.15, y: [2.45, 5.20] as [number, number], o: SASH(2)})),
        ],
      },
      {
        s: [3.77, 5.83],
        bands: [[99, C.charcoal]],
        wins: [
          {s: 4.85, w: 1.05, y: [0.25, 2.95], o: DOOR(C.dark)},
          {s: 4.85, w: 1.05, y: [3.65, 5.65], o: SASH(2)},
          {s: 4.85, w: 1.05, y: [6.35, 7.75], o: SASH(2)},
        ],
      },
    ],
    extra: (tools, F) => {
      slab(tools, F.f, 2.91, 1.82, 5.75, 0.16, 0.12, C.stone);
      drawCornice(tools, F, 0, 3.77, 6.05, 6.55, C.stone, 0);
      drawCornice(tools, F, 3.77, 5.83, 7.80, 8.35, C.stone, 0);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w) || w.yb > 0.5 || w.len < 2.8 || w.yt < 5.0;

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [
      {y: [0.6, 2.6], pitch: 2.8, w: 1.00, o: {...SASH(2), depth: 0.16}},
      {y: [3.4, 5.6], pitch: 2.8, w: 1.00, o: {...SASH(2), depth: 0.16}},
    ];
    return {bands: [[99, C.charcoal]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fCanal],
    wall: C.charcoal,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.charcoal,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
