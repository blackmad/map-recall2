import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './prinsengracht-1121-footprints.json';
import {C, DOOR, drawGableTrim, isBlockedOrNarrowWall, norm2, prepareEnsembleShell, R1, R2, RG, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/** Prinsengracht 1121 (1905): cream vertical-panelled courtyard pavilion with horizontal cornice moulding and steep pantile gable roof. */
export function buildPrinsengracht1121(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fSouth: Front = {
    tag: 'w04-164',
    a: [-0.96, 6.39],
    b: [5.38, 4.52],
    n: norm2(0.2823, 0.9593),
    ownEdge: true,
    segs: [{
      s: [0, 6.61],
      bands: [[99, C.stone]],
      wins: [
        {s: 1.70, w: 1.45, y: [0.20, 2.75], o: DOOR(C.dark)},
        {s: 5.00, w: 1.45, y: RG, o: SHOP(2)},
        ...[1.70, 5.00].flatMap(s => [
          {s, w: 1.35, y: [5.35, 7.65] as [number, number], o: SASH(2)},
        ]),
      ],
    }],
    extra: (tools, F) => {
      // Cream vertical timber panelling piers, horizontal moulded string cornice & pitched gable trim
      for (const sP of [0.35, 3.30, 6.25]) slab(tools, F.f, sP, 0.05, 0.28, 8.35, 0.18, C.stone, -0.10);
      slab(tools, F.f, 3.30, 3.05, 6.10, 0.28, 0.22, C.stone, -0.10);
      slab(tools, F.f, 3.30, 5.00, 6.10, 0.24, 0.22, C.stone, -0.10);
      slab(tools, F.f, 3.30, 8.35, 6.10, 0.30, 0.22, C.stone, -0.10);
      drawGableTrim(tools, F, 3.30, 8.60, 4.80, 12.80, C.stone, false);
    },
  };

  const fNorth: Front = {
    tag: 'w03-342',
    a: [1.91, -6.97],
    b: [-4.16, -4.93],
    n: norm2(-0.3194, -0.9476),
    ownEdge: true,
    segs: [{
      s: [0, 6.41],
      bands: [[99, C.brick]],
      wins: [
        {s: 1.55, w: 1.35, y: [0.20, 2.75], o: DOOR(C.dark)},
        {s: 4.80, w: 1.35, y: RG, o: SASH(2)},
        ...[1.55, 4.80].map(s => ({s, w: 1.30, y: R1, o: SASH(2)})),
      ],
    }],
    extra: (tools, F) => {
      drawGableTrim(tools, F, 3.20, 8.70, 4.80, 12.80, C.stone, false);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedOrNarrowWall(src.surfaces, w);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    return {
      bands: [[99, C.brick]],
      rows: [
        {y: RG, pitch: 3.1, w: 1.10, o: {...SASH(2), depth: 0.16}},
        {y: R1, pitch: 3.1, w: 1.10, o: {...SASH(2), depth: 0.16}},
        {y: R2, pitch: 3.1, w: 1.05, o: {...SASH(2), depth: 0.16}},
      ],
    };
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fSouth, fNorth],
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
