import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './kerkstraat-196-202-footprints.json';
import {C, DOOR, drawCornice, drawStoop, isBlockedAlongWall, norm2, prepareEnsembleShell, SASH, type MultiPandSrc} from './ag06-em-kit';

/**
 * Kerkstraat 196-202 (4 panden: #196-198 1736 twin neck-gable houses + #200-202 1964 metal-clad modern).
 *
 * Read from Gemeente Amsterdam panoramas (w01-13, w02-102 2025):
 *  - #202-200 (pands 3 & 2, E s=0..8.65, stepTop=7.34..7.48 yt=10.6): modern pale grey-blue corrugated
 *    metal cladding (C.plinth) with dark recessed garage/entrance opening on E side, crisp square punched
 *    windows, diagonal cantilevered eaves wedge & glazed setback attic above 7.4m.
 *  - #198-196 (pands 1 & 0, W s=8.65..17.05, stepTop=9.22..9.38 yt=12.98): twin warm brown-brick
 *    (C.brick) 1736 neck-gable houses sharing a central raised stone stoop with paired black doors &
 *    fanlights, flanked by 12-pane sashes, twin brick neck gables with dark loft shutters & hoist beams.
 */
export function buildKerkstraat196202(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);
  const fKerk: Front = {
    tag: 'w01-13',
    a: [15.60, -0.74],
    b: [-0.92, -4.56],
    n: norm2(0.2259, -0.9741),
    ownEdge: true,
    segs: [
      {
        // #202-200 (p=3 & p=2, E 8.65m, stepTop=7.34)
        s: [0, 8.65],
        bands: [[99, C.plinth]],
        wins: [
          {s: 1.85, w: 1.55, y: [0.20, 2.75], o: DOOR(C.dark)},
          {s: 4.95, w: 1.15, y: [0.95, 2.35], o: SASH(1)},
          {s: 7.45, w: 0.95, y: [0.95, 2.35], o: SASH(1)},
          {s: 3.35, w: 1.05, y: [4.25, 5.65], o: SASH(1)},
          {s: 6.15, w: 1.05, y: [4.25, 5.65], o: SASH(1)},
        ],
      },
      {
        // #198-196 (p=1 & p=0, twin doors cleanly inside p=1 [8.45..12.80] and p=0 [13.35..16.95])
        s: [8.65, 17.05],
        bands: [[0.85, C.plinth], [99, C.brick]],
        wins: [
          {s: 9.85, w: 1.25, y: [0.95, 3.35], o: SASH(3)},
          {s: 11.95, w: 0.90, y: [1.10, 3.35], o: DOOR(C.dark)},
          {s: 14.05, w: 0.90, y: [1.10, 3.35], o: DOOR(C.dark)},
          {s: 15.85, w: 1.15, y: [0.95, 3.35], o: SASH(3)},
          ...[9.85, 11.85, 14.15, 15.85].map(s => ({s, w: 1.05, y: [4.10, 6.25] as [number, number], o: SASH(2)})),
          {s: 10.65, w: 1.20, y: [6.85, 8.35], o: SASH(2)},
          {s: 15.05, w: 1.20, y: [6.85, 8.35], o: SASH(2)},
        ],
      },
    ],
    extra: (tools, F) => {
      // #200-202 cantilevered metal eaves hood
      drawCornice(tools, F, 0, 8.65, 6.95, 7.35, C.stone, 0);
      // #196-198 shared central stoop + projecting cornice/neck-gable trims + twin hoist beams
      drawStoop(tools, F, 13.00, 3.10, 1.05, 1.15, true);
      slab(tools, F.f, 13.00, 3.45, 3.10, 0.22, 0.18, C.stone);
      for (const gs of [10.65, 15.05]) {
        slab(tools, F.f, gs, 9.20, 2.20, 0.24, 0.24, C.stone);
        slab(tools, F.f, gs, 12.65, 0.14, 0.16, 0.55, C.walnut);
        slab(tools, F.f, gs, 9.75, 0.85, 1.35, 0.16, C.dark);
      }
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w) || w.yb > 0.5 || w.len < 2.8 || w.yt < 5.0;

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const isEast = w.cx > 7.35;
    const rows: Zone['rows'] = [
      {y: [0.8, 3.0], pitch: 2.7, w: 1.00, o: {...SASH(2), depth: 0.16}},
      {y: [4.0, 6.2], pitch: 2.7, w: 1.00, o: {...SASH(2), depth: 0.16}},
    ];
    return {bands: [[99, isEast ? C.plinth : C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fKerk],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.plinth,
    wallFor: w => (w.cx > 7.35 ? C.plinth : C.brick),
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => {
      const cx = s.rings[0].reduce((a, p) => a + p[0], 0) / s.rings[0].length;
      if (cx > 7.35) return C.flatRoof;
      return roofSlope(s) > 12 ? C.tile : C.flatRoof;
    },
    zoned: zoneForWall,
    plain: isPlain,
  });
}
