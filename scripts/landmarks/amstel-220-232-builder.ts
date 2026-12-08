import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {stripDormer, type Front, type P2, type Zone} from './hand-block-kit';
import {C, DOOR, SASH, cornice, finishEnsemble, julietRail, neckGable, norm2, prepareEnsembleShell, stoop, type EnsembleSource} from './canal-ensemble-kit';
import source from './amstel-220-232-footprints.json';

/**
 * Amstel 220-232 & Keizersgracht 765-767 riverfront ensemble (8 contiguous monument panden,
 * RM 231-235, GM 236, RM 2448, GM 2447 anchored at BAG 0363100012171506).
 */
const R1: [number, number] = [4.45, 6.95];
const R2: [number, number] = [7.65, 9.85];
const R3: [number, number] = [10.55, 12.25];
const RG: [number, number] = [1.25, 3.85];

export function buildAmstel220232(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as EnsembleSource);

  // Amstel W riverfront South->North (s 0..51.79)
  const fAmstel: Front = {
    tag: 'w01-73',
    a: [28.45, 42.18],
    b: [12.81, -7.19],
    n: norm2(0.9533, -0.3020),
    ownEdge: true,
    segs: [
      // #232 corner bell-gable house with bold red entrance door (p6, s 0..4.56)
      {
        s: [0, 4.56],
        bands: [[1.05, C.plinth], [99, C.brick]],
        wins: [
          {s: 0.90, w: 0.85, y: [0.35, 3.15], o: DOOR(C.red)},
          {s: 2.35, w: 0.85, y: [0.85, 3.25], o: SASH(2)},
          {s: 3.75, w: 0.85, y: [0.85, 3.25], o: SASH(2)},
          ...[0.90, 2.35, 3.75].flatMap(s => [[4.2, 6.6], [7.3, 9.3]].map(y => ({s, w: 0.82, y: y as [number, number], o: SASH(2)}))),
          {s: 2.35, w: 0.85, y: [10.2, 11.7], o: SASH(2)},
        ],
      },
      // #230 charcoal brick 3-bay house with stone stoop & neck gable (p5, s 4.56..10.42)
      {
        s: [4.56, 10.42],
        bands: [[1.15, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 5.65, w: 0.95, y: [1.15, 3.85], o: DOOR(C.dark)},
          {s: 7.50, w: 0.95, y: RG, o: SASH(2)},
          {s: 9.35, w: 0.95, y: RG, o: SASH(2)},
          ...[5.65, 7.50, 9.35].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.90, y, o: SASH(2)}))),
          {s: 7.50, w: 0.85, y: [12.9, 14.3], o: SASH(2)},
        ],
      },
      // #228 tall 5-bay brown-brick patrician house with double stoop (p4, s 10.42..22.20)
      {
        s: [10.42, 22.20],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 16.20, w: 1.25, y: [1.35, 4.10], o: DOOR(C.dark)},
          ...[11.80, 14.00, 18.40, 20.60].map(s => ({s, w: 1.15, y: [1.35, 4.00] as [number, number], o: SASH(2)})),
          ...[11.80, 14.00, 16.20, 18.40, 20.60].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.10, y, o: SASH(2)}))),
        ],
      },
      // #226 charcoal brick 3-bay house with cream/white plastered ground floor (p3, s 22.20..28.97)
      {
        s: [22.20, 28.97],
        bands: [[3.35, C.stone], [99, C.charcoal]],
        wins: [
          {s: 23.45, w: 0.95, y: RG, o: SASH(2)},
          {s: 25.60, w: 0.95, y: RG, o: SASH(2)},
          {s: 27.75, w: 0.95, y: [0.35, 3.05], o: DOOR(C.dark)},
          ...[23.45, 25.60, 27.75].flatMap(s => [R1, R2, [10.5, 12.1] as [number, number]].map(y => ({s, w: 0.95, y, o: SASH(2)}))),
        ],
      },
      // #224 charcoal brick 3-bay house with 4th-floor recessed attic loggia balcony (p2, s 28.97..36.90)
      {
        s: [28.97, 36.90],
        bands: [[1.25, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 30.25, w: 1.00, y: [1.25, 3.95], o: DOOR(C.dark)},
          {s: 32.65, w: 1.00, y: RG, o: SASH(2)},
          {s: 35.05, w: 1.00, y: RG, o: SASH(2)},
          ...[30.25, 32.65, 35.05].flatMap(s => [R1, R2, R3, [13.2, 15.1] as [number, number]].map(y => ({s, w: 0.95, y, o: SASH(2)}))),
        ],
      },
      // #222 cream/white-plastered 5-bay house with stone stoop (p1, s 36.90..46.05)
      {
        s: [36.90, 46.05],
        bands: [[1.25, C.plinth], [99, C.stone]],
        wins: [
          {s: 43.00, w: 1.05, y: [1.35, 4.00], o: DOOR(C.dark)},
          ...[38.05, 39.70, 41.35, 44.65].map(s => ({s, w: 0.95, y: RG, o: SASH(2)})),
          ...[38.05, 39.70, 41.35, 43.00, 44.65].flatMap(s => [R1, R2, [10.4, 12.0] as [number, number]].map(y => ({s, w: 0.92, y, o: SASH(2)}))),
        ],
      },
      // #220 Louis XIV cream sandstone 3-bay facade with blue oval crest (p0, s 46.05..51.79)
      {
        s: [46.05, 51.79],
        bands: [[1.25, C.plinth], [99, C.stone]],
        wins: [
          {s: 47.15, w: 0.95, y: [1.15, 3.85], o: DOOR(C.dark)},
          {s: 49.00, w: 0.95, y: RG, o: SASH(2)},
          {s: 50.80, w: 0.95, y: RG, o: SASH(2)},
          ...[47.15, 49.00, 50.80].flatMap(s => [R1, R2, [10.4, 12.0] as [number, number]].map(y => ({s, w: 0.90, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      neckGable(tools, F, 2.35, 11.4, 13.8, 2.2, C.charcoal);
      stoop(tools, F, 5.65, 1.85, 1.15, 1.15);
      neckGable(tools, F, 7.50, 14.0, 15.9, 2.2, C.charcoal);
      // #228 double stoop, deep cornice & twin chimney blocks
      stoop(tools, F, 16.20, 3.30, 1.35, 1.40);
      cornice(tools, F, 10.42, 21.97, 13.70, 0.85, 0.36);
      slab(tools, F.f, 12.6, 18.6, 0.9, 1.8, 0.9, C.brick, -2.5);
      slab(tools, F.f, 19.8, 18.6, 0.9, 1.8, 0.9, C.brick, -2.5);
      // #226 cornice & twin dormers
      cornice(tools, F, 22.44, 28.97, 13.10, 0.70, 0.30);
      slab(tools, F.f, 24.3, 14.3, 1.35, 1.45, 0.35, C.stone, -0.12);
      slab(tools, F.f, 27.1, 14.3, 1.35, 1.45, 0.35, C.stone, -0.12);
      // #224 attic loggia balustrade + console cornice
      julietRail(tools, F, 32.65, 13.15, 1.25, 0.25);
      cornice(tools, F, 28.97, 36.39, 15.60, 0.80, 0.34);
      // #222 stoop & cornice
      stoop(tools, F, 43.00, 2.10, 1.25, 1.25);
      cornice(tools, F, 37.37, 45.82, 12.60, 0.75, 0.32);
      // #220 central balcony, carved parapet pediment & blue oval medallion
      julietRail(tools, F, 49.00, 4.45, 1.25, 0.35);
      slab(tools, F.f, 49.00, 12.60, 3.20, 1.45, 0.25, C.stone, -0.14);
      slab(tools, F.f, 49.00, 13.40, 0.75, 0.75, 0.14, C.flatRoof, -0.22);
      slab(tools, F.f, 49.00, 13.70, 0.16, 0.16, 0.90, C.walnut, -0.14);
    },
  };

  // Keizersgracht 765-767 south corner return (p7 + p6, len=19.58 m)
  const fKeiz: Front = {
    tag: 'w02-163',
    a: [9.58, 47.91],
    b: [28.32, 42.25],
    n: norm2(0.2889, 0.9574),
    ownEdge: true,
    segs: [
      {
        s: [0, 8.66],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 1.50, w: 0.95, y: [1.15, 3.80], o: DOOR(C.dark)},
          {s: 4.30, w: 0.95, y: RG, o: SASH(2)},
          {s: 7.10, w: 0.95, y: RG, o: SASH(2)},
          ...[1.50, 4.30, 7.10].flatMap(s => [[4.4, 6.7], [7.4, 9.4]].map(y => ({s, w: 0.90, y: y as [number, number], o: SASH(2)}))),
        ],
      },
      {
        s: [8.66, 19.58],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          ...[10.6, 13.6, 16.8].flatMap(s => [RG, [4.4, 6.7] as [number, number], [7.4, 9.4] as [number, number]].map(y => ({s, w: 1.05, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      stoop(tools, F, 1.50, 1.90, 1.15, 1.20);
      cornice(tools, F, 0, 19.58, 9.80, 0.50, 0.26);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.len < 4.5 || w.yb > 0.8 || w.yt - w.yb < 3.0 || (w.n[1] < -0.85 && w.cz < -4)
    || Math.hypot(w.cx + 2.7, w.cz - 5.5) < 3.0;

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: R1, pitch: 2.8, w: 1.05, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.8, w: 1.00, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  finishEnsemble(b, src, [fAmstel, fKeiz], isPlain, zoneForWall);
}
