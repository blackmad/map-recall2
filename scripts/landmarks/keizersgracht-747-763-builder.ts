import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Front, type P2, type Zone} from './hand-block-kit';
import {C, DOOR, SASH, cornice, finishEnsemble, julietRail, neckGable, norm2, prepareEnsembleShell, stoop, type EnsembleSource} from './canal-ensemble-kit';
import source from './keizersgracht-747-763-footprints.json';

/**
 * Keizersgracht 747-763 canal row (9 contiguous panden, 8 monuments anchored at BAG 0363100012182817).
 */
const R1: [number, number] = [4.35, 6.75];
const R2: [number, number] = [7.45, 9.55];
const R3: [number, number] = [10.25, 11.95];
const RG: [number, number] = [1.20, 3.75];

export function buildKeizersgracht747763(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as EnsembleSource);

  const fKeiz: Front = {
    tag: 'w02-163',
    a: [-46.39, 20.89],
    b: [3.82, 5.44],
    n: norm2(0.2942, 0.9557),
    ownEdge: true,
    segs: [
      // #747 (p8, s 0..4.38): brown brick 3-bay
      {
        s: [0, 4.38],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 0.85, w: 0.85, y: [1.15, 3.75], o: DOOR(C.dark)},
          {s: 2.20, w: 0.80, y: RG, o: SASH(2)},
          {s: 3.55, w: 0.80, y: RG, o: SASH(2)},
          ...[0.85, 2.20, 3.55].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.80, y, o: SASH(2)}))),
        ],
      },
      // #749 (p7, s 4.38..8.50): charcoal brick 2-bay
      {
        s: [4.38, 8.50],
        bands: [[1.15, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 5.55, w: 1.05, y: [0.35, 3.15], o: DOOR(C.dark)},
          {s: 7.30, w: 1.05, y: [0.35, 3.15], o: SASH(2)},
          ...[5.55, 7.30].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.00, y, o: SASH(2)}))),
        ],
      },
      // #751 (p6, s 8.50..13.19): crisp white-plastered 2-bay house with protruding 2-storey bay window
      {
        s: [8.50, 13.19],
        bands: [[1.15, C.plinth], [99, C.stone]],
        wins: [
          {s: 9.55, w: 0.90, y: [0.35, 3.05], o: DOOR(C.dark)},
          {s: 11.45, w: 1.55, y: [0.35, 3.05], o: SASH(3)},
          ...[9.75, 11.80].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.15, y, o: SASH(2)}))),
        ],
      },
      // #753 (p5, s 13.19..18.00): red-brown brick 3-bay house with neck gable
      {
        s: [13.19, 18.00],
        bands: [[1.20, C.plinth], [99, C.red]],
        wins: [
          ...[14.15, 15.65, 17.15].map(s => ({s, w: 0.85, y: RG, o: SASH(2)})),
          ...[14.15, 15.65, 17.15].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.82, y, o: SASH(2)}))),
        ],
      },
      // #755 (p4, s 18.00..25.00): cream sandstone 3-bay coachhouse with central arched carriage doors
      {
        s: [18.00, 25.00],
        bands: [[99, C.stone]],
        wins: [
          {s: 19.35, w: 0.85, y: [0.35, 3.05], o: DOOR(C.red)},
          {s: 21.60, w: 2.35, y: [0.25, 3.45], o: DOOR(C.walnut)},
          {s: 23.85, w: 0.85, y: [0.35, 3.05], o: DOOR(C.red)},
          ...[19.35, 21.60, 23.85].flatMap(s => [R1, R2].map(y => ({s, w: 1.00, y, o: SASH(2)}))),
        ],
      },
      // #757 (p3, s 25.00..39.90): grand 5-bay brown-brick patrician house over limestone plinth
      {
        s: [25.00, 39.90],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: [
          {s: 32.60, w: 1.30, y: [0.35, 3.15], o: DOOR(C.dark)},
          ...[26.85, 29.75, 35.45, 38.35].map(s => ({s, w: 1.15, y: [0.45, 3.05] as [number, number], o: SASH(2)})),
          ...[26.85, 29.75, 32.60, 35.45, 38.35].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.12, y, o: SASH(2)}))),
        ],
      },
      // #759, #761, #763 (p2, p1, p0, s 39.90..52.53): trio of 2-bay brown-brick neck-gable houses
      {
        s: [39.90, 52.53],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 43.15, w: 0.90, y: [1.15, 3.80], o: DOOR(C.dark)},
          {s: 47.30, w: 0.90, y: [1.15, 3.80], o: DOOR(C.dark)},
          {s: 49.40, w: 0.90, y: [1.15, 3.80], o: DOOR(C.dark)},
          ...[41.05, 45.25, 51.45].map(s => ({s, w: 0.95, y: RG, o: SASH(2)})),
          ...[41.05, 43.15, 45.25, 47.30, 49.40, 51.45].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.90, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      stoop(tools, F, 0.85, 1.50, 1.10, 1.10);
      cornice(tools, F, 0, 8.28, 12.60, 0.55, 0.28);
      // #751 protruding 2-storey white bay window spandrels + 3rd-floor wrought-iron balcony
      slab(tools, F.f, 11.20, 3.55, 2.55, 0.70, 0.50, C.stone, -0.22);
      slab(tools, F.f, 11.20, 6.80, 2.55, 0.60, 0.50, C.stone, -0.22);
      slab(tools, F.f, 11.20, 9.60, 2.55, 0.25, 0.50, C.stone, -0.22);
      julietRail(tools, F, 11.20, 9.85, 2.55, 0.50);
      // #753 sandstone neck gable
      neckGable(tools, F, 15.65, 13.0, 16.0, 2.25, C.charcoal);
      // #755 coachhouse arched fanlight & cornice
      cornice(tools, F, 18.44, 24.78, 10.60, 0.65, 0.30);
      slab(tools, F.f, 21.60, 11.25, 2.10, 1.65, 0.28, C.stone, -0.14);
      // #757 central canopy porch, deep modillion cornice & pediment
      slab(tools, F.f, 32.60, 3.20, 1.95, 0.28, 0.75, C.charcoal, -0.25);
      cornice(tools, F, 25.44, 39.78, 13.20, 0.85, 0.36);
      slab(tools, F.f, 32.60, 14.05, 4.20, 1.15, 0.30, C.stone, -0.14);
      // #759, #761, #763 stone stoops & sandstone-scrolled neck gables
      stoop(tools, F, 43.15, 1.65, 1.15, 1.15);
      stoop(tools, F, 47.30, 1.65, 1.15, 1.15);
      stoop(tools, F, 49.40, 1.65, 1.15, 1.15);
      neckGable(tools, F, 42.10, 13.2, 15.8, 2.1, C.charcoal);
      neckGable(tools, F, 46.30, 13.2, 15.8, 2.1, C.charcoal);
      neckGable(tools, F, 50.45, 13.2, 15.8, 2.1, C.charcoal);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.len < 4.5 || w.yb > 0.8 || w.yt - w.yb < 3.0 || (w.n[0] > 0.85 && w.cx > 2);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: R1, pitch: 2.8, w: 1.00, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.8, w: 0.95, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  finishEnsemble(b, src, [fKeiz], isPlain, zoneForWall);
}
