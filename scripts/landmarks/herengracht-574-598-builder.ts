import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Front, type P2, type Zone} from './hand-block-kit';
import {C, DOOR, SASH, cornice, finishEnsemble, julietRail, norm2, prepareEnsembleShell, stoop, type EnsembleSource} from './canal-ensemble-kit';
import source from './herengracht-574-598-footprints.json';

/**
 * Herengracht 574-598 & Amstel 216 corner ensemble (7 contiguous monument panden anchored
 * at BAG 0363100012171414).
 */
const R1: [number, number] = [4.55, 7.15];
const R2: [number, number] = [7.85, 10.15];
const R3: [number, number] = [10.85, 12.65];
const RG: [number, number] = [1.35, 4.05];

export function buildHerengracht574598(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as EnsembleSource);

  // East Herengracht chord: #598 (s 0..15.92), #596 (15.92..22.01), #594 (22.01..27.74), #590-592 (27.74..41.32), #586-588 (41.32..61.97)
  const fHerenEast: Front = {
    tag: 'w01-343-e',
    a: [79.83, -35.78],
    b: [20.57, -17.68],
    n: norm2(-0.2921, -0.9564),
    ownEdge: true,
    segs: [
      // #598 corner mansion (p5, s 0..15.92)
      {
        s: [0, 15.92],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 7.95, w: 1.35, y: [1.45, 4.15], o: DOOR(C.dark)},
          ...[2.20, 5.05, 10.85, 13.70].map(s => ({s, w: 1.25, y: RG, o: SASH(2)})),
          ...[2.20, 5.05, 7.95, 10.85, 13.70].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.18, y, o: SASH(2)}))),
        ],
      },
      // #596 (p4, RM 1914) & #594 (p3, GM 1913)
      {
        s: [15.92, 27.74],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 17.50, w: 0.95, y: [1.35, 4.00], o: DOOR(C.dark)},
          {s: 23.60, w: 0.95, y: [1.35, 4.00], o: DOOR(C.dark)},
          ...[19.30, 21.10, 25.25, 26.80].map(s => ({s, w: 0.95, y: RG, o: SASH(2)})),
          ...[17.50, 19.30, 21.10, 23.60, 25.25, 26.80].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.90, y, o: SASH(2)}))),
        ],
      },
      // #592 (p2 left, cream-white plastered) & #590 (p2 right, brown brick)
      {
        s: [27.74, 34.79],
        bands: [[2.95, C.plinth], [99, C.stone]],
        wins: [
          {s: 29.25, w: 1.05, y: [0.35, 2.75], o: DOOR(C.dark)},
          {s: 31.25, w: 1.05, y: [0.35, 2.75], o: SASH(2)},
          {s: 33.25, w: 1.05, y: [0.35, 2.75], o: SASH(2)},
          ...[29.25, 31.25, 33.25].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.05, y, o: SASH(2)}))),
        ],
      },
      {
        s: [34.79, 41.32],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 36.25, w: 1.00, y: [1.35, 4.05], o: DOOR(C.dark)},
          {s: 38.10, w: 1.00, y: RG, o: SASH(2)},
          {s: 39.95, w: 1.00, y: RG, o: SASH(2)},
          ...[36.25, 38.10, 39.95].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.95, y, o: SASH(2)}))),
        ],
      },
      // #586-588 wide patrician house & former coachhouse (p1, RM 1909-1910)
      {
        s: [41.32, 61.97],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 44.30, w: 2.15, y: [0.30, 3.25], o: DOOR(C.dark)},
          {s: 52.80, w: 1.30, y: [1.35, 4.05], o: DOOR(C.dark)},
          ...[47.80, 50.30, 55.30, 57.80, 60.30].map(s => ({s, w: 1.15, y: RG, o: SASH(2)})),
          ...[44.30, 47.80, 50.30, 52.80, 55.30, 57.80, 60.30].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.10, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      stoop(tools, F, 7.95, 2.85, 1.35, 1.35);
      stoop(tools, F, 36.25, 1.90, 1.25, 1.25);
      stoop(tools, F, 52.80, 2.85, 1.35, 1.35);
      cornice(tools, F, 0, 27.74, 13.80, 0.70, 0.32);
      cornice(tools, F, 27.74, 41.32, 13.70, 0.65, 0.30);
      cornice(tools, F, 41.32, 61.97, 13.80, 0.75, 0.34);
    },
  };

  // West Herengracht chord: #574-584 complex (p0)
  const fHerenWest: Front = {
    tag: 'w01-343-w',
    a: [20.41, -18.17],
    b: [-36.55, -0.02],
    n: norm2(-0.3037, -0.9528),
    ownEdge: true,
    segs: [
      // #584 4-bay brown-brick wing with iron grilles (s 0..15.23)
      {
        s: [0, 15.23],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: [
          ...[2.20, 5.70, 9.20, 12.70].map(s => ({s, w: 1.20, y: RG, o: SASH(2)})),
          ...[2.20, 5.70, 9.20, 12.70].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.15, y, o: SASH(2)}))),
        ],
      },
      // #580 grand 5-bay patrician mansion (ING) with double stoop & carved centrepiece (s 15.23..28.74)
      {
        s: [15.23, 28.74],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 21.95, w: 1.35, y: [1.50, 4.30], o: DOOR(C.dark)},
          ...[16.85, 19.35, 24.55, 27.05].map(s => ({s, w: 1.25, y: [1.45, 4.20] as [number, number], o: SASH(2)})),
          ...[16.85, 19.35, 21.95, 24.55, 27.05].flatMap(s => [R1, R2, [10.65, 12.15] as [number, number]].map(y => ({s, w: 1.18, y, o: SASH(2)}))),
        ],
      },
      // #578 tall narrow 3-bay house (s 28.74..37.44)
      {
        s: [28.74, 37.44],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: [
          ...[30.25, 33.10, 35.95].map(s => ({s, w: 1.10, y: RG, o: SASH(2)})),
          ...[30.25, 33.10, 35.95].flatMap(s => [R1, R2, R3, [13.5, 15.1] as [number, number]].map(y => ({s, w: 1.05, y, o: SASH(2)}))),
        ],
      },
      // #574-576 white neoclassical 5-bay wing over grey rusticated plinth (s 37.44..55.69)
      {
        s: [37.44, 55.69],
        bands: [[3.10, C.plinth], [99, C.stone]],
        wins: [
          {s: 45.65, w: 1.25, y: [0.35, 2.85], o: DOOR(C.dark)},
          ...[39.35, 42.50, 48.80, 51.95].map(s => ({s, w: 1.10, y: [0.55, 2.55] as [number, number], o: SASH(2)})),
          ...[39.35, 42.50, 45.65, 48.80, 51.95].flatMap(s => [R1, R2, [10.65, 12.25] as [number, number]].map(y => ({s, w: 1.15, y, o: SASH(2)}))),
        ],
      },
      // #574 west brick corner bay (s 55.69..59.79)
      {
        s: [55.69, 59.79],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: [
          ...[56.90, 58.65].flatMap(s => [RG, R1, R2, R3].map(y => ({s, w: 0.90, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      // #584 wrought-iron window grilles
      for (const s of [2.20, 5.70, 9.20, 12.70]) julietRail(tools, F, s, 4.55, 1.25, 0.14);
      // #580 double stone stoop + iron railings + sculptural carved doorway surround & flanking 1st-floor scrolls + modillion cornice
      stoop(tools, F, 21.95, 4.10, 1.45, 1.65);
      slab(tools, F.f, 21.95, 4.15, 2.05, 0.38, 0.55, C.stone, -0.28);
      slab(tools, F.f, 20.98, 4.53, 0.36, 2.65, 0.50, C.stone, -0.28);
      slab(tools, F.f, 22.92, 4.53, 0.36, 2.65, 0.50, C.stone, -0.28);
      slab(tools, F.f, 21.95, 7.20, 2.15, 0.45, 0.55, C.stone, -0.28);
      cornice(tools, F, 15.23, 28.74, 12.60, 1.20, 0.45, C.stone, 0.42);
      // #578 raised white cornice + semicircular arch frame
      cornice(tools, F, 28.74, 37.44, 16.30, 0.85, 0.36, C.stone, 0.42);
      slab(tools, F.f, 33.10, 17.25, 1.85, 1.35, 0.55, C.stone, -0.28);
      // #574-576 white neoclassical projecting window brackets & dentil cornice
      for (const s of [39.35, 42.50, 45.65, 48.80, 51.95]) slab(tools, F.f, s, 7.55, 1.45, 0.24, 0.65, C.stone, -0.40);
      cornice(tools, F, 37.44, 53.79, 13.40, 0.95, 0.45, C.stone, 0.45);
    },
  };

  // Amstel 216 (p6, s 0..16.83) & Herengracht 598 east Amstel return (p5, s 16.83..36.68)
  const fAmstel: Front = {
    tag: 'w02-73',
    a: [89.87, -0.49],
    b: [80.23, -35.89],
    n: norm2(0.9648, -0.2628),
    ownEdge: true,
    segs: [
      // Amstel 216 (RM 229): monumental 3-bay sandstone facade
      {
        s: [0, 16.83],
        bands: [[1.35, C.plinth], [99, C.stone]],
        wins: [
          {s: 8.40, w: 1.35, y: [1.45, 4.25], o: DOOR(C.dark)},
          {s: 3.80, w: 1.35, y: RG, o: SASH(2)},
          {s: 13.00, w: 1.35, y: RG, o: SASH(2)},
          ...[3.80, 8.40, 13.00].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.30, y, o: SASH(2)}))),
        ],
      },
      // Herengracht 598 Amstel side return: 5-bay warm brown-brick facade
      {
        s: [16.83, 36.68],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 21.85, w: 1.25, y: [1.45, 4.10], o: DOOR(C.dark)},
          ...[18.65, 25.15, 28.45, 31.75, 35.05].map(s => ({s, w: 1.15, y: RG, o: SASH(2)})),
          ...[18.65, 21.85, 25.15, 28.45, 31.75, 35.05].flatMap(s => [R1, R2].map(y => ({s, w: 1.10, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      stoop(tools, F, 8.40, 2.80, 1.35, 1.35);
      stoop(tools, F, 21.85, 2.20, 1.30, 1.25);
      cornice(tools, F, 1.15, 16.83, 14.20, 0.90, 0.42, C.stone, 0.45);
      cornice(tools, F, 16.83, 35.80, 12.60, 0.70, 0.36, C.stone, 0.45);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.len < 4.5 || w.yb > 0.8 || w.yt - w.yb < 3.0 || (w.n[1] > 0.85 && w.cx > 80)
    || Math.hypot(w.cx - 24.0, w.cz + 6.5) < 4.0;

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: R1, pitch: 2.9, w: 1.10, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.9, w: 1.05, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  finishEnsemble(b, src, [fHerenEast, fHerenWest, fAmstel], isPlain, zoneForWall);
}
