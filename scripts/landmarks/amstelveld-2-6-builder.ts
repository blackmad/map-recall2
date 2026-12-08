import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './amstelveld-2-6-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, isBlockedOrNarrowWall, norm2, prepareEnsembleShell, R1, RG, SASH, type MultiPandSrc} from './ag06-em-kit';

/** Amstelveld 2-6 (2 panden): dark-brick #6 corner facade with roof dormer, white clapboard garden wings, and tall recessed #2-4 brick gable. */
export function buildAmstelveld26(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fNorth: Front = {
    tag: 'w01-344',
    a: [2.03, -19.66],
    b: [-10.95, -16.03],
    n: norm2(-0.2693, -0.9631),
    ownEdge: true,
    segs: [
      {
        s: [0, 3.49],
        bands: [[99, C.stone]],
        wins: [],
      },
      {
        s: [3.49, 13.48],
        bands: [[99, C.charcoal]],
        wins: [
          {s: 5.10, w: 1.05, y: [0.15, 2.95], o: DOOR(C.dark)},
          {s: 8.20, w: 1.15, y: RG, o: SASH(2)},
          {s: 11.40, w: 1.15, y: RG, o: SASH(2)},
          ...[5.10, 8.20, 11.40].map(s => ({s, w: 1.15, y: [3.65, 5.85] as [number, number], o: SASH(2)})),
        ],
      },
    ],
    extra: (tools, F) => {
      // Dark ground shutters & white eaves cornice + dormer on #6
      for (const s of [8.20, 11.40]) {
        slab(tools, F.f, s - 0.85, RG[0], 0.50, RG[1] - RG[0], 0.08, C.dark, -0.04);
        slab(tools, F.f, s + 0.85, RG[0], 0.50, RG[1] - RG[0], 0.08, C.dark, -0.04);
      }
      drawCornice(tools, F, 3.60, 13.25, 6.22, 6.62, C.frame, 0);
      slab(tools, F.f, 8.20, 6.75, 2.30, 1.55, 0.90, C.frame, -0.04);
    },
  };

  const fEast: Front = {
    tag: 'w02-74',
    a: [10.52, 7.37],
    b: [2.00, -19.76],
    n: norm2(0.9541, -0.2995),
    ownEdge: true,
    segs: [{
      s: [16.0, 28.43],
      bands: [[99, C.stone]],
      wins: [17.8, 20.5, 24.8, 26.8].map(s => ({s, w: 0.90, y: [0.85, 2.45] as [number, number], o: SASH(2)})),
    }],
  };

  const fSouth: Front = {
    tag: 'w04-162',
    a: [-7.52, -3.67],
    b: [5.74, -7.81],
    n: norm2(0.2980, 0.9546),
    ownEdge: true,
    segs: [{
      s: [7.0, 13.90],
      bands: [[99, C.charcoal]],
      wins: [8.50, 10.60, 12.40].map(s => ({s, w: 0.90, y: [0.85, 2.45] as [number, number], o: SASH(2)})),
    }],
    extra: (tools, F) => {
      drawCornice(tools, F, 7.20, 13.60, 3.45, 3.78, C.frame, 0);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.yt < 3.4 || isBlockedOrNarrowWall(src.surfaces, w);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: [0.95, 2.55], pitch: 2.8, w: 0.90, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 6.2) rows.push({y: R1, pitch: 2.8, w: 0.90, o: {...SASH(2), depth: 0.16}});
    if (w.yt > 9.4) rows.push({y: R1, pitch: 2.8, w: 0.85, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, w.yt < 4.5 ? C.stone : C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fNorth, fEast, fSouth],
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.frame,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.flatRoof : C.plinth),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
