import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './leidsegracht-43-45-kerkstraat-1-19-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, drawStoop, isBlockedAlongWall, norm2, prepareEnsembleShell, SASH, type MultiPandSrc} from './ag06-em-kit';

/**
 * Leidsegracht 43-45 / Kerkstraat 1-19 (10 panden, 1672-1855):
 * Corner of Leidsegracht & Kerkstraat (RM 2814-2816, 2820-2822, 3332, GM 210026).
 */
export function buildLeidsegracht4345Kerkstraat119(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // Kerkstraat 1-19 + Leidsegracht 45 corner (SW, deg=226, L=64.57): p=0 .. p=9
  const fKerk: Front = {
    tag: 'w01-226',
    a: [-4.77, -1.22],
    b: [40.48, 44.84],
    n: norm2(-0.7133, 0.7008),
    ownEdge: true,
    segs: [
      {
        // Leidsegracht 45 side (p=0, s=0..10.46, yt=11.12): charcoal corner house
        s: [0, 10.46],
        bands: [[1.15, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 1.85, w: 0.90, y: [0.35, 2.85], o: DOOR(C.dark)},
          ...[4.25, 6.75, 9.15].map(s => ({s, w: 1.05, y: [1.25, 3.55] as [number, number], o: SASH(2)})),
          ...[1.85, 4.25, 6.75, 9.15].flatMap(s => [
            {s, w: 1.05, y: [4.45, 7.05] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [7.85, 9.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // Kerkstraat 1 (p=2, s=10.46..18.45, splits at 13.23 & 17.18): white stucco 3-bay with stoop
        s: [10.46, 18.45],
        bands: [[1.15, C.plinth], [99, C.stone]],
        wins: [
          {s: 11.84, w: 0.95, y: [1.35, 3.75], o: DOOR(C.dark)},
          {s: 14.55, w: 1.15, y: [1.45, 3.85], o: SASH(2)},
          {s: 16.35, w: 1.05, y: [1.45, 3.85], o: SASH(2)},
          ...[11.84, 14.55, 16.35].map(s => ({s, w: 1.05, y: [4.75, 6.85] as [number, number], o: SASH(2)})),
        ],
      },
      {
        // Kerkstraat 3 (p=3, s=18.45..24.46, splits at 19.35 & 23.41): charcoal 3-bay
        s: [18.45, 24.46],
        bands: [[1.15, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 20.40, w: 0.90, y: [0.30, 2.80], o: DOOR(C.dark)},
          {s: 22.35, w: 1.05, y: [0.95, 3.25], o: SASH(2)},
          ...[20.40, 22.35].map(s => ({s, w: 1.05, y: [4.25, 6.85] as [number, number], o: SASH(2)})),
        ],
      },
      {
        // Kerkstraat 7-9 (p=5, s=29.65..37.28, split at 33.40, st=7.59..8.43): twin red-brown 2-bay houses
        s: [29.65, 37.28],
        bands: [[3.25, C.stone], [99, C.red]],
        wins: [
          {s: 30.65, w: 0.90, y: [0.35, 2.85], o: DOOR(C.dark)},
          {s: 32.35, w: 1.00, y: [0.75, 2.95], o: SASH(2)},
          {s: 34.45, w: 0.90, y: [0.35, 2.85], o: DOOR(C.dark)},
          {s: 36.15, w: 1.00, y: [0.75, 2.95], o: SASH(2)},
          ...[30.65, 32.35, 34.45, 36.15].flatMap(s => [
            {s, w: 0.95, y: [4.15, 6.55] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [7.25, 9.05] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // Kerkstraat 11-13 (p=6, s=37.28..51.82, splits at 40.36, 43.75, 46.41): 13 tall red + 11 carriage house
        s: [37.28, 43.79],
        bands: [[2.95, C.plinth], [99, C.red]],
        wins: [
          {s: 38.05, w: 0.85, y: [0.25, 2.75], o: DOOR(C.dark)},
          {s: 42.05, w: 1.95, y: [0.25, 2.75], o: DOOR(C.dark)},
          ...[41.25, 42.95].flatMap(s => [
            {s, w: 0.95, y: [3.65, 5.75] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [6.65, 8.95] as [number, number], o: SASH(2)},
            {s, w: 0.92, y: [9.85, 12.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        s: [43.79, 51.82],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: [
          {s: 45.05, w: 0.88, y: [0.25, 2.95], o: DOOR(C.dark)},
          {s: 48.35, w: 2.25, y: [0.25, 2.95], o: DOOR(C.dark)},
          {s: 50.85, w: 0.88, y: [0.25, 2.95], o: DOOR(C.dark)},
          ...[45.05, 47.05, 48.65, 50.85].flatMap(s => [
            {s, w: 0.95, y: [4.25, 6.75] as [number, number], o: SASH(2)},
            {s, w: 0.92, y: [7.65, 10.05] as [number, number], o: SASH(2)},
            {s, w: 0.88, y: [10.95, 12.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // Kerkstraat 15 (p=7, s=51.84..55.51, st=8.23): red-brown 2-bay
        s: [51.84, 55.51],
        bands: [[3.15, C.stone], [99, C.red]],
        wins: [
          {s: 52.85, w: 0.90, y: [0.35, 2.85], o: DOOR(C.dark)},
          {s: 54.45, w: 1.00, y: [0.75, 2.95], o: SASH(2)},
          ...[52.85, 54.45].flatMap(s => [
            {s, w: 0.95, y: [4.05, 6.45] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [7.15, 8.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // Kerkstraat 17 (p=8, s=55.51..59.15, st=7.91): red-brown 2-bay
        s: [55.51, 59.15],
        bands: [[3.15, C.stone], [99, C.red]],
        wins: [
          {s: 56.55, w: 0.90, y: [0.35, 2.85], o: DOOR(C.dark)},
          {s: 58.15, w: 1.00, y: [0.75, 2.95], o: SASH(2)},
          ...[56.55, 58.15].flatMap(s => [
            {s, w: 0.95, y: [4.05, 6.45] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [7.15, 8.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // Kerkstraat 19 (p=9, s=59.15..64.57, splits at 60.72 & 63.33): charcoal 3-bay
        s: [59.15, 64.57],
        bands: [[3.25, C.stone], [99, C.charcoal]],
        wins: [
          {s: 59.93, w: 0.85, y: [0.35, 2.85], o: DOOR(C.dark)},
          {s: 62.02, w: 1.45, y: [0.75, 3.05], o: SASH(2)},
          {s: 63.95, w: 0.75, y: [0.75, 3.05], o: SASH(1)},
          ...[59.93, 62.02, 63.95].flatMap(s => [
            {s, w: s > 61.0 && s < 63.0 ? 1.35 : 0.75, y: [4.15, 6.95] as [number, number], o: SASH(s > 61.0 && s < 63.0 ? 2 : 1)},
            {s, w: s > 61.0 && s < 63.0 ? 1.25 : 0.75, y: [7.75, 9.25] as [number, number], o: SASH(s > 61.0 && s < 63.0 ? 2 : 1)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0, 10.46, 10.55, 11.10, C.stone, 6);
      drawStoop(tools, F, 11.84, 1.85, 1.15, 1.10, true);
      drawCornice(tools, F, 10.46, 18.45, 8.75, 9.35, C.stone, 5);
      drawCornice(tools, F, 18.45, 24.46, 7.60, 8.10, C.stone, 4);
      drawGableTrim(tools, F, 31.50, 8.43, 3.10, 11.95, C.stone, true);
      drawGableTrim(tools, F, 35.35, 7.59, 3.10, 11.90, C.stone, true);
      // #13 projecting 1st-floor window bay console + stone lintel header
      slab(tools, F.f, 42.05, 3.22, 2.45, 0.28, 0.42, C.stone);
      slab(tools, F.f, 42.05, 5.84, 2.45, 0.22, 0.26, C.stone);
      drawCornice(tools, F, 37.28, 43.79, 13.15, 13.90, C.stone, 5);
      drawGableTrim(tools, F, 48.35, 13.52, 3.60, 17.65, C.stone, true);
      drawGableTrim(tools, F, 53.65, 8.23, 3.10, 11.35, C.stone, true);
      drawGableTrim(tools, F, 57.35, 7.91, 3.10, 11.05, C.stone, true);
      drawGableTrim(tools, F, 62.02, 9.49, 3.40, 11.40, C.stone, true);
    },
  };

  // Leidsegracht 43-45 (NW, deg=330, L=11.92): p=1 (#43) + p=0 (#45)
  const fLeidse: Front = {
    tag: 'w03-314',
    a: [6.89, -8.02],
    b: [-3.44, -2.06],
    n: norm2(-0.4992, -0.8665),
    ownEdge: true,
    segs: [
      {
        // #43 (p=1, s=0..6.46, yt=12.81): white stucco 3-bay over grey plinth
        s: [0, 6.46],
        bands: [[1.25, C.plinth], [99, C.stone]],
        wins: [
          {s: 1.25, w: 0.90, y: [1.35, 3.75], o: DOOR(C.dark)},
          ...[3.25, 5.20].map(s => ({s, w: 1.05, y: [1.45, 3.85] as [number, number], o: SASH(2)})),
          ...[1.25, 3.25, 5.20].flatMap(s => [
            {s, w: 1.05, y: [4.85, 7.45] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [8.45, 10.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #45 (p=0, s=8.46..11.92, yt=13.57): charcoal corner
        s: [8.46, 11.92],
        bands: [[1.25, C.plinth], [99, C.charcoal]],
        wins: [
          ...[9.45, 10.95].flatMap(s => [
            {s, w: 0.90, y: [1.45, 3.85] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [4.85, 7.45] as [number, number], o: SASH(2)},
            {s, w: 0.88, y: [8.45, 10.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawStoop(tools, F, 1.25, 1.65, 1.20, 1.05, true);
      drawCornice(tools, F, 0, 6.46, 12.15, 12.80, C.stone, 4);
      drawCornice(tools, F, 8.46, 11.92, 12.90, 13.55, C.stone, 3);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w) || w.yb > 0.5 || w.len < 2.8 || w.yt < 5.0;

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [
      {y: [0.8, 3.2], pitch: 2.8, w: 1.00, o: {...SASH(2), depth: 0.16}},
      {y: [4.2, 6.8], pitch: 2.8, w: 1.00, o: {...SASH(2), depth: 0.16}},
    ];
    if (w.yt > 10.2) rows.push({y: [7.8, 9.8], pitch: 2.8, w: 0.95, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fKerk, fLeidse],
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
