import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './keizersgracht-498-506-leidsestraat-42-50-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, isBlockedAlongWall, norm2, prepareEnsembleShell, RIBBON, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Keizersgracht 498-506 / Leidsestraat 42-50 (10 panden, 1671-1905):
 * Keizersgracht-Leidsestraat corner block (RM 2627, RM 3425).
 */
export function buildKeizersgracht498506Leidsestraat4250(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // Keizersgracht 506-498 (NE, deg=44, L=28.51): p=4 (#506) .. p=0 (#498)
  const fKeizer: Front = {
    tag: 'w01-44',
    a: [26.14, 8.44],
    b: [5.46, -11.19],
    n: norm2(0.6886, -0.7252),
    ownEdge: true,
    segs: [
      {
        // #506 (p=4, s=0..5.09, st=10.03, yt=14.96): warm brown brick corner house, white shopfront, bell gable
        s: [0, 5.09],
        bands: [[3.55, C.stone], [99, C.brick]],
        wins: [
          {s: 1.55, w: 1.85, y: [0.35, 3.05], o: SHOP(2)},
          {s: 4.10, w: 0.90, y: [0.30, 2.85], o: DOOR(C.dark)},
          ...[1.15, 2.55, 4.05].flatMap(s => [
            {s, w: 0.90, y: [4.35, 6.85] as [number, number], o: SASH(2)},
            {s, w: 0.85, y: [7.65, 9.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #504 (p=3, s=5.09..10.12, st=10.07, yt=14.99): dark charcoal brick, white shopfront/door, bell gable
        s: [5.09, 10.12],
        bands: [[3.65, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 6.50, w: 1.90, y: [0.35, 3.15], o: SHOP(2)},
          {s: 9.05, w: 0.95, y: [0.30, 3.10], o: DOOR(C.dark)},
          ...[6.05, 7.60, 9.15].flatMap(s => [
            {s, w: 0.92, y: [4.40, 6.95] as [number, number], o: SASH(2)},
            {s, w: 0.88, y: [7.70, 9.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #502 (p=2, s=10.16..15.26, st=10.39, yt=15.19): dark charcoal, dark DOLS shopfront, stepped gable
        s: [10.16, 15.26],
        bands: [[3.55, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 12.71, w: 3.40, y: [0.25, 2.65], o: SHOP(3)},
          ...[11.20, 12.71, 14.20].flatMap(s => [
            {s, w: 0.92, y: [4.25, 6.95] as [number, number], o: SASH(2)},
            {s, w: 0.88, y: [7.75, 9.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #500 (p=1, s=15.43..23.52, splits at 17.65, 20.13, 22.79): cream stucco facade
        s: [15.43, 23.52],
        bands: [[4.30, C.stone], [99, C.stone]],
        wins: [
          {s: 16.54, w: 1.55, y: [0.35, 3.85], o: SHOP(2)},
          {s: 18.89, w: 1.95, y: [0.35, 3.85], o: SHOP(2)},
          {s: 21.45, w: 1.05, y: [0.30, 3.05], o: DOOR(C.dark)},
          ...[16.54, 18.89, 21.45].flatMap(s => [
            {s, w: 1.35, y: [5.10, 7.80] as [number, number], o: SASH(2)},
            {s, w: 1.30, y: [8.55, 10.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #498 (p=0, s=23.52..28.51, yt=14.38): brown brick with large 2nd-floor atelier window
        s: [23.52, 28.51],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 24.45, w: 0.90, y: [0.30, 3.15], o: DOOR(C.dark)},
          ...[26.05, 27.60].map(s => ({s, w: 1.05, y: [0.85, 3.35] as [number, number], o: SASH(2)})),
          ...[24.45, 26.05, 27.60].map(s => ({s, w: 1.05, y: [4.40, 7.25] as [number, number], o: SASH(2)})),
          {s: 26.05, w: 3.60, y: [8.35, 12.60], o: RIBBON(3, 2)},
        ],
      },
    ],
    extra: (tools, F) => {
      drawGableTrim(tools, F, 2.55, 10.03, 3.60, 14.80, C.stone, true);
      drawGableTrim(tools, F, 7.60, 10.07, 3.60, 14.85, C.stone, true);
      drawGableTrim(tools, F, 12.71, 10.39, 3.60, 15.05, C.stone, true);
      slab(tools, F.f, 12.71, 2.75, 4.40, 0.45, 0.20, C.dark);
      // #500 dark shop lintel + Juliet guards + cornice
      slab(tools, F.f, 19.20, 4.05, 7.40, 0.45, 0.16, C.plinth);
      for (const s of [16.54, 18.89, 21.45]) slab(tools, F.f, s, 5.10, 1.45, 0.55, 0.14, C.dark);
      drawCornice(tools, F, 15.43, 23.52, 10.65, 11.20, C.stone, 5);
      drawCornice(tools, F, 23.52, 28.51, 13.75, 14.35, C.stone, 4);
    },
  };

  // Leidsestraat 50-42 (SE, deg=143, L=24.39): p=9 (#50) .. p=5 (#42)
  const fLeidse: Front = {
    tag: 'w02-143',
    a: [3.45, 32.50],
    b: [22.78, 17.63],
    n: norm2(0.6096, 0.7927),
    ownEdge: true,
    segs: [
      {
        // #50 (p=9, s=0..4.69, yt=12.77): red-brown brick, shopfront + awning, tall console cornice
        s: [0, 4.69],
        bands: [[3.25, C.charcoal], [99, C.red]],
        wins: [
          {s: 2.35, w: 3.40, y: [0.20, 2.75], o: SHOP(3)},
          ...[0.95, 2.35, 3.75].flatMap(s => [
            {s, w: 0.90, y: [4.05, 6.65] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [7.45, 9.75] as [number, number], o: SASH(2)},
            {s, w: 0.85, y: [10.45, 11.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #48 (p=8, s=4.69..9.32, splits at 6.34, 7.42): charcoal brick, dark shopfront, spout gable
        s: [4.69, 9.32],
        bands: [[3.25, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 7.00, w: 3.10, y: [0.20, 2.75], o: SHOP(3)},
          ...[5.50, 7.00, 8.50].flatMap(s => [
            {s, w: 0.88, y: [4.05, 6.65] as [number, number], o: SASH(2)},
            {s, w: 0.88, y: [7.45, 9.75] as [number, number], o: SASH(2)},
            {s, w: 0.85, y: [10.45, 11.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #46 (p=7, s=9.32..14.06, splits at 11.02, 11.89, st=11.46): charcoal brick, 2-tier wooden pui & ornate bell gable
        s: [9.32, 14.06],
        bands: [[4.95, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 10.05, w: 0.80, y: [0.20, 2.75], o: DOOR(C.dark)},
          {s: 12.60, w: 2.25, y: [0.25, 2.75], o: SHOP(2)},
          ...[10.05, 11.45, 13.10].map(s => ({s, w: 0.85, y: [3.35, 4.55] as [number, number], o: SASH(2)})),
          ...[10.05, 11.45, 13.10].map(s => ({s, w: 0.88, y: [5.55, 7.80] as [number, number], o: SASH(2)})),
          {s: 11.65, w: 1.05, y: [8.80, 10.65], o: SASH(2)},
        ],
      },
      {
        // #44 (p=6, s=14.06..18.67, split at 17.05): brown brick, dark shopfront, 5-light 1st floor band
        s: [14.06, 18.67],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 16.35, w: 3.40, y: [0.20, 2.75], o: SHOP(3)},
          {s: 15.55, w: 2.30, y: [3.65, 5.85], o: RIBBON(3, 1)},
          {s: 17.85, w: 1.15, y: [3.65, 5.85], o: RIBBON(2, 1)},
          ...[14.85, 16.25, 17.85].flatMap(s => [
            {s, w: 0.90, y: [6.55, 8.75] as [number, number], o: SASH(2)},
            {s, w: 0.85, y: [9.55, 11.40] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #42 (p=5, s=18.67..24.39, yt=13.70): brown brick, shopfront + upper sashes
        s: [18.67, 24.39],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 21.50, w: 4.10, y: [0.20, 2.75], o: SHOP(3)},
          ...[19.75, 21.50, 23.25].flatMap(s => [
            {s, w: 1.05, y: [3.85, 6.35] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [7.15, 9.45] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [10.25, 12.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      slab(tools, F.f, 2.35, 2.75, 4.30, 0.45, 0.55, C.walnut);
      drawCornice(tools, F, 0, 4.69, 12.15, 12.75, C.stone, 4);
      slab(tools, F.f, 7.00, 2.95, 4.40, 0.45, 0.20, C.dark);
      drawGableTrim(tools, F, 7.00, 12.40, 2.50, 14.00, C.stone, false);
      slab(tools, F.f, 11.65, 4.80, 4.60, 0.30, 0.24, C.dark);
      drawGableTrim(tools, F, 11.65, 11.40, 3.60, 13.85, C.stone, true);
      drawCornice(tools, F, 14.06, 24.39, 12.45, 13.20, C.stone, 7);
    },
  };

  // Keizersgracht 506 recessed side return facing Leidsestraat (SE, deg=143, L=7.42)
  const f506Side: Front = {
    tag: 'w03-143',
    a: [20.22, 12.98],
    b: [26.11, 8.47],
    n: norm2(0.6078, 0.7941),
    ownEdge: true,
    segs: [
      {
        s: [0, 7.42],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 1.86, w: 2.40, y: [0.25, 2.85], o: SHOP(2)},
          {s: 5.46, w: 2.40, y: [0.25, 2.85], o: SHOP(2)},
          ...[1.21, 3.66, 6.11].flatMap(s => [
            {s, w: 1.00, y: [4.15, 6.70] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [7.55, 9.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0, 7.42, 10.30, 10.90, C.stone, 5);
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
    fronts: [fKeizer, fLeidse, f506Side],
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
