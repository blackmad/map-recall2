import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Front, type P2, type Zone} from './hand-block-kit';
import {C, DOOR, SHOP, SASH, awning, cornice, finishEnsemble, norm2, prepareEnsembleShell, type EnsembleSource} from './canal-ensemble-kit';
import source from './utrechtsestraat-21-37-footprints.json';

/**
 * Utrechtsestraat 21-37 east-side shopping street ensemble (8 contiguous panden, including
 * GM 5820 at #37, anchored at BAG 0363100012178961).
 */
const R1: [number, number] = [4.25, 6.45];
const R2: [number, number] = [7.05, 9.05];
const R3: [number, number] = [9.75, 11.45];

export function buildUtrechtsestraat2137(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as EnsembleSource);

  const fUtr: Front = {
    tag: 'w01-257',
    a: [-2.92, -1.42],
    b: [6.85, 39.26],
    n: norm2(-0.9724, 0.2335),
    ownEdge: true,
    segs: [
      // #21 (p0, s 0..4.21): brown-brick 2-bay over dark shopfront
      {
        s: [0, 4.21],
        bands: [[3.55, C.charcoal], [99, C.brick]],
        wins: [
          {s: 0.90, w: 0.85, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 2.75, w: 1.95, y: [0.35, 3.05], o: SHOP(2)},
          ...[1.20, 3.00].flatMap(s => [R1, R2].map(y => ({s, w: 1.00, y, o: SASH(2)}))),
        ],
      },
      // #23 (p1, s 4.21..8.24): blue-grey painted brick upper over white shopfront with red signboard
      {
        s: [4.21, 8.24],
        bands: [[3.55, C.stone], [99, C.plinth]],
        wins: [
          {s: 5.05, w: 0.85, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 6.75, w: 1.95, y: [0.35, 3.05], o: SHOP(2)},
          ...[5.20, 7.20].flatMap(s => [R1, R2].map(y => ({s, w: 0.95, y, o: SASH(2)}))),
        ],
      },
      // #25 (p2, s 8.24..12.60): tall charcoal brick with stone keystones over white 2-storey mezzanine shopfront (VELD)
      {
        s: [8.24, 12.60],
        bands: [[5.45, C.stone], [99, C.charcoal]],
        wins: [
          {s: 9.25, w: 0.85, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 11.10, w: 1.95, y: [0.35, 3.25], o: SHOP(2)},
          {s: 10.45, w: 2.85, y: [3.65, 5.15], o: SHOP(4)},
          ...[9.45, 11.45].flatMap(s => [[5.95, 7.85], [8.45, 10.15], [10.65, 12.05]].map(y => ({s, w: 1.00, y: y as [number, number], o: SASH(2)}))),
        ],
      },
      // #27-29 (p3, s 12.60..21.96): dark slate-grey 2-storey shopfront (ALFONSO'S) under brown-brick upper
      {
        s: [12.60, 21.96],
        bands: [[5.45, C.flatRoof], [99, C.brick]],
        wins: [
          {s: 15.80, w: 3.15, y: [0.35, 3.45], o: SHOP(3)},
          {s: 19.65, w: 2.35, y: [0.35, 3.45], o: SHOP(2)},
          {s: 16.50, w: 3.45, y: [3.75, 5.15], o: SHOP(4)},
          ...[14.40, 17.30, 19.90].flatMap(s => [[6.05, 8.15], [8.85, 10.65]].map(y => ({s, w: 1.08, y: y as [number, number], o: SASH(2)}))),
        ],
      },
      // #31 (p4, s 21.96..27.10): white 2-storey mezzanine shopfront under brown-brick upper
      {
        s: [21.96, 27.10],
        bands: [[5.45, C.stone], [99, C.brick]],
        wins: [
          {s: 23.60, w: 2.35, y: [0.35, 3.05], o: SHOP(2)},
          {s: 25.80, w: 0.90, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 24.45, w: 3.25, y: [3.65, 5.10], o: SHOP(4)},
          ...[23.35, 25.65].flatMap(s => [[6.05, 8.15], [8.85, 10.65]].map(y => ({s, w: 1.00, y: y as [number, number], o: SASH(2)}))),
        ],
      },
      // #33 (p5, s 27.10..31.85): dark charcoal timber shopfront under 3-bay brown-brick upper
      {
        s: [27.10, 31.85],
        bands: [[3.75, C.charcoal], [99, C.brick]],
        wins: [
          {s: 29.45, w: 3.20, y: [0.35, 3.25], o: SHOP(3)},
          ...[28.15, 29.55, 30.95].flatMap(s => [R1, R2].map(y => ({s, w: 0.88, y, o: SASH(2)}))),
        ],
      },
      // #35 (p6, s 31.85..37.14): dark charcoal shopfront (Het Zwarte Fietsenplan) under dark brick upper
      {
        s: [31.85, 37.14],
        bands: [[3.65, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 34.50, w: 3.60, y: [0.35, 3.05], o: SHOP(3)},
          ...[33.25, 35.75].flatMap(s => [R1, R2].map(y => ({s, w: 1.05, y, o: SASH(2)}))),
        ],
      },
      // #37 (p7, s 37.14..41.84, GM 5820): white shopfront with red fascia under brown-brick upper
      {
        s: [37.14, 41.84],
        bands: [[3.65, C.stone], [99, C.brick]],
        wins: [
          {s: 39.45, w: 3.35, y: [0.35, 3.05], o: SHOP(3)},
          ...[38.35, 40.65].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.02, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      cornice(tools, F, 0, 4.21, 10.60, 0.55, 0.28);
      // #23 red signboard & cornice
      slab(tools, F.f, 6.20, 3.15, 2.40, 0.55, 0.22, C.red, -0.14);
      cornice(tools, F, 4.21, 8.24, 10.20, 0.50, 0.26);
      // #25 white window keystones & deep dentil cornice
      for (const s of [9.45, 11.45]) for (const y of [7.90, 10.20]) slab(tools, F.f, s, y, 1.15, 0.20, 0.16, C.stone, -0.08);
      cornice(tools, F, 8.24, 11.99, 12.10, 0.55, 0.30);
      // #27-29 & #31 shopfront fascias & cornices
      cornice(tools, F, 13.31, 21.96, 5.25, 0.40, 0.22, C.charcoal);
      cornice(tools, F, 13.31, 21.96, 11.40, 0.55, 0.28);
      cornice(tools, F, 21.96, 26.95, 5.25, 0.40, 0.22, C.stone);
      cornice(tools, F, 21.96, 26.95, 11.60, 0.65, 0.30);
      // #33, #35, #37 cornices & red cafe awning at #37
      cornice(tools, F, 27.32, 31.53, 11.20, 0.65, 0.30);
      cornice(tools, F, 32.21, 37.14, 10.80, 0.60, 0.28);
      awning(tools, F, 37.30, 41.70, 3.20, C.red);
      cornice(tools, F, 37.14, 41.84, 12.60, 0.65, 0.30);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.len < 4.5 || w.yb > 0.8 || w.yt < 8.5 || Math.hypot(w.cx - 20.4, w.cz - 25.7) < 4.5;

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: R1, pitch: 2.8, w: 1.00, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.8, w: 0.95, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  finishEnsemble(b, src, [fUtr], isPlain, zoneForWall);
}
