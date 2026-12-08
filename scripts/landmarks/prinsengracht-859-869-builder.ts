import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './prinsengracht-859-869-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, isBlockedAlongWall, norm2, prepareEnsembleShell, SASH, type MultiPandSrc} from './ag06-em-kit';

/**
 * Prinsengracht 859-869 (1648 U-shaped courtyard hofje Van Brienen / Corvershof, RM 4431).
 *
 * Read from Gemeente Amsterdam panoramas (contact.jpg w01-103..w08-13 & spot/p859_e, p859_w 2025):
 *  - Two narrow symmetrical brown-brick street gables facing Prinsengracht (`len=5.05m` W wing,
 *    `len=5.00m` E wing) flanking an open courtyard garden, with long 2-storey brown-brick courtyard
 *    wings (`len=32.0m`, `31.5m`) & cross-wing (`len=19.5m`) fitted with white 12-pane sashes (`SASH(3)`),
 *    lattice souterrain grilles, paired dark garden doors, stone sills & red-orange pantile pitched roofs.
 *  - North walls behind Kerkstraat 172-194 are suppressed via `isBlockedAlongWall` so they remain plain.
 */
export function buildPrinsengracht859869(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // West street wing front (deg=193, stepTop=4.65, gable peak yt=8.40)
  const fWestStreet: Front = {
    tag: 'w04-283',
    a: [-22.40, 20.78],
    b: [-17.49, 21.94],
    n: norm2(-0.2297, 0.9733),
    ownEdge: true,
    segs: [
      {
        s: [0, 5.05],
        bands: [[0.85, C.plinth], [99, C.brick]],
        wins: [
          {s: 1.55, w: 1.05, y: [1.35, 3.65], o: SASH(3)},
          {s: 3.50, w: 1.05, y: [1.35, 3.65], o: SASH(3)},
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0, 5.05, 4.25, 4.65, C.stone, 3);
      slab(tools, F.f, 2.52, 6.20, 0.90, 1.15, 0.14, C.dark);
    },
  };

  // East street wing front (deg=193, yt=9.71)
  const fEastStreet: Front = {
    tag: 'w03-103',
    a: [3.43, 26.83],
    b: [8.29, 27.97],
    n: norm2(-0.2286, 0.9735),
    ownEdge: true,
    segs: [
      {
        s: [0, 5.00],
        bands: [[0.85, C.plinth], [99, C.brick]],
        wins: [
          {s: 1.50, w: 1.05, y: [1.35, 3.65], o: SASH(3)},
          {s: 3.50, w: 1.05, y: [1.35, 3.65], o: SASH(3)},
          {s: 1.50, w: 1.00, y: [5.05, 7.05], o: SASH(3)},
          {s: 3.50, w: 1.00, y: [5.05, 7.05], o: SASH(3)},
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0, 5.00, 8.95, 9.65, C.stone, 4);
    },
  };

  // Courtyard inner rear wing facing S (deg=193, len=19.51, yt=6.01)
  const fCourtRear: Front = {
    tag: 'w01-103',
    a: [-10.39, -9.26],
    b: [8.60, -4.75],
    n: norm2(-0.2307, 0.9730),
    ownEdge: true,
    segs: [
      {
        s: [0, 8.55],
        bands: [[0.95, C.plinth], [99, C.brick]],
        wins: [
          ...[1.8, 4.5].map(s => ({s, w: 1.05, y: [0.20, 0.85] as [number, number], o: SASH(2)})),
          ...[1.8, 4.5, 7.2].map(s => ({s, w: 1.15, y: [1.35, 3.50] as [number, number], o: SASH(3)})),
          ...[1.8, 4.5, 7.2].map(s => ({s, w: 1.05, y: [4.05, 5.35] as [number, number], o: SASH(3)})),
        ],
      },
      {
        s: [8.55, 10.95],
        bands: [[99, C.brick]],
        wins: [
          {s: 9.75, w: 1.95, y: [0.30, 3.10], o: DOOR(C.dark)},
          {s: 9.75, w: 1.05, y: [4.05, 5.35], o: SASH(3)},
        ],
      },
      {
        s: [10.95, 19.51],
        bands: [[0.95, C.plinth], [99, C.brick]],
        wins: [
          ...[15.0, 17.7].map(s => ({s, w: 1.05, y: [0.20, 0.85] as [number, number], o: SASH(2)})),
          ...[12.3, 15.0, 17.7].map(s => ({s, w: 1.15, y: [1.35, 3.50] as [number, number], o: SASH(3)})),
          ...[12.3, 15.0, 17.7].map(s => ({s, w: 1.05, y: [4.05, 5.35] as [number, number], o: SASH(3)})),
        ],
      },
    ],
    extra: (tools, F) => {
      slab(tools, F.f, 9.75, 3.15, 2.30, 0.25, 0.22, C.stone);
      drawCornice(tools, F, 0, 19.51, 5.55, 6.00, C.stone, 0);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) => {
    // North walls behind Kerkstraat 172-194 are interior/hidden from the street & courtyard
    if (w.n[1] < -0.5) return true;
    return isBlockedAlongWall(src.surfaces, w) || w.yb > 0.5 || w.len < 2.8 || w.yt < 4.2;
  };

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [
      {y: [0.18, 0.85], pitch: 3.1, w: 1.05, o: {...SASH(2), depth: 0.14}},
      {y: [1.35, 3.45], pitch: 3.1, w: 1.15, o: {...SASH(3), depth: 0.16}},
    ];
    if (w.yt > 5.4) rows.push({y: [4.05, 5.35], pitch: 3.1, w: 1.05, o: {...SASH(3), depth: 0.16}});
    return {bands: [[0.95, C.plinth], [99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fWestStreet, fEastStreet, fCourtRear],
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
