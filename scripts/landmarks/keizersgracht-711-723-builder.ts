import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {stripDormer, type Front, type P2, type Zone} from './hand-block-kit';
import {C, DOOR, SHOP, SASH, cornice, finishEnsemble, neckGable, norm2, prepareEnsembleShell, stoop, type EnsembleSource} from './canal-ensemble-kit';
import source from './keizersgracht-711-723-footprints.json';

/**
 * Keizersgracht 711-723 canal row including Het Falcks Huis / Hotel Armada (#713-715) and
 * Utrechtsestraat corner #711 (6 contiguous panden, 4 monuments anchored at BAG 0363100012178879).
 */
const R1: [number, number] = [4.35, 6.75];
const R2: [number, number] = [7.45, 9.55];
const R3: [number, number] = [10.25, 11.95];
const RG: [number, number] = [1.20, 3.75];

export function buildKeizersgracht711723(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as EnsembleSource);

  const fKeiz: Front = {
    tag: 'w01-163',
    a: [-45.33, 23.60],
    b: [5.26, 8.41],
    n: norm2(0.2876, 0.9578),
    ownEdge: true,
    segs: [
      // #711 corner cafe (p5, s 0..4.58, yt=9.64m)
      {
        s: [0, 4.58],
        bands: [[3.55, C.charcoal], [99, C.red]],
        wins: [
          {s: 1.05, w: 0.90, y: [0.35, 2.85], o: DOOR(C.dark)},
          {s: 2.95, w: 1.95, y: [0.45, 2.85], o: SHOP(2)},
          {s: 1.45, w: 0.95, y: [4.25, 6.25], o: SASH(2)},
          {s: 3.35, w: 0.95, y: [4.25, 6.25], o: SASH(2)},
          {s: 1.45, w: 0.92, y: [6.85, 8.65], o: SASH(2)},
          {s: 3.35, w: 0.92, y: [6.85, 8.65], o: SASH(2)},
        ],
      },
      // #713-715 Het Falcks Huis / Hotel Armada (p4, s 4.78..25.53): 6-bay red-brown brick twin gables + sandstone bands
      {
        s: [4.58, 25.53],
        bands: [[1.20, C.plinth], [99, C.red]],
        wins: [
          {s: 15.10, w: 1.35, y: [0.35, 3.15], o: DOOR(C.dark)},
          ...[6.50, 9.30, 12.10, 18.10, 20.90, 23.70].map(s => ({s, w: 1.10, y: RG, o: SASH(2)})),
          ...[6.50, 9.30, 12.10, 15.10, 18.10, 20.90, 23.70].flatMap(s => [R1, R2].map(y => ({s, w: 1.08, y, o: SASH(2)}))),
          ...[7.90, 21.70].map(s => ({s, w: 1.00, y: [10.8, 12.6] as [number, number], o: SASH(2)})),
        ],
      },
      // #717 (p3, s 25.72..32.96): dark charcoal brick 3-bay with white doorway surround
      {
        s: [25.53, 32.96],
        bands: [[1.15, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 27.00, w: 1.05, y: [0.35, 3.25], o: DOOR(C.dark)},
          {s: 29.30, w: 1.05, y: RG, o: SASH(2)},
          {s: 31.60, w: 1.05, y: RG, o: SASH(2)},
          ...[27.00, 29.30, 31.60].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.00, y, o: SASH(2)}))),
        ],
      },
      // #719 (p2, s 32.95..41.59): 4-bay charcoal brick with pale stone plinth & white console frieze
      {
        s: [32.96, 41.60],
        bands: [[3.15, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 40.35, w: 1.00, y: [0.35, 2.85], o: DOOR(C.dark)},
          ...[34.25, 36.30, 38.35].map(s => ({s, w: 1.05, y: [0.55, 2.75] as [number, number], o: SASH(2)})),
          ...[34.25, 36.30, 38.35, 40.35].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.02, y, o: SASH(2)}))),
        ],
      },
      // #721 (p1, s 41.60..47.87): warm brown-brick 3-bay bell gable house
      {
        s: [41.60, 47.87],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          {s: 46.60, w: 0.95, y: [1.15, 3.85], o: DOOR(C.dark)},
          {s: 42.85, w: 0.95, y: RG, o: SASH(2)},
          {s: 44.75, w: 0.95, y: RG, o: SASH(2)},
          ...[42.85, 44.75, 46.60].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.90, y, o: SASH(2)}))),
          {s: 44.75, w: 0.90, y: [13.2, 14.9], o: SASH(2)},
        ],
      },
      // #723 (p0, s 47.87..52.82): dark charcoal brick 3-bay cornice house
      {
        s: [47.87, 52.82],
        bands: [[1.20, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 48.85, w: 0.90, y: [0.35, 3.15], o: DOOR(C.dark)},
          {s: 50.35, w: 0.90, y: RG, o: SASH(2)},
          {s: 51.85, w: 0.90, y: RG, o: SASH(2)},
          ...[48.85, 50.35, 51.85].flatMap(s => [R1, R2, R3, [13.0, 14.5] as [number, number]].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      // #711 cornice & dormer
      cornice(tools, F, 0, 4.58, 9.10, 0.45, 0.24);
      stripDormer(tools, F, {
        t0: 1.2, t1: 3.4, y0: 9.8, y1: 11.4, out: -0.35, depth: 1.4, wall: C.stone, cap: C.flatRoof,
        lights: [{s: 2.3, w: 1.1, y: [10.0, 11.2], o: SASH(2)}],
      });
      // #713-715 horizontal sandstone bands, dark canopy & twin gables
      cornice(tools, F, 4.78, 25.53, 3.65, 0.30, 0.22);
      cornice(tools, F, 4.78, 25.53, 6.85, 0.30, 0.22);
      slab(tools, F.f, 15.10, 3.30, 2.20, 0.30, 1.05, C.charcoal, -0.28);
      neckGable(tools, F, 7.90, 13.0, 17.5, 2.6, C.stone);
      neckGable(tools, F, 21.70, 13.0, 19.2, 2.8, C.stone);
      // #717 white doorway surround & cornice
      slab(tools, F.f, 27.00, 3.30, 1.45, 0.35, 0.30, C.stone, -0.18);
      cornice(tools, F, 25.72, 32.96, 13.30, 0.60, 0.28);
      // #719 bold white console-bracketed attic cornice
      cornice(tools, F, 32.95, 41.59, 13.00, 0.95, 0.36);
      // #721 stone stoop & scrolled bell gable
      stoop(tools, F, 46.60, 1.85, 1.15, 1.15);
      neckGable(tools, F, 44.75, 13.5, 17.5, 2.4, C.stone);
      // #723 white cornice
      cornice(tools, F, 47.87, 52.82, 15.60, 0.65, 0.28);
    },
  };

  // Utrechtsestraat curved corner return of #711 (p5, len=7.67 m)
  const fWest: Front = {
    tag: 'w06-258',
    a: [-47.11, 16.32],
    b: [-45.41, 23.80],
    n: norm2(-0.9752, 0.2213),
    ownEdge: true,
    segs: [{
      s: [0, 7.67],
      bands: [[3.65, C.stone], [99, C.plinth]],
      wins: [
        {s: 2.10, w: 2.45, y: [0.45, 3.05], o: SHOP(2)},
        {s: 5.55, w: 2.45, y: [0.45, 3.05], o: SHOP(2)},
        {s: 2.25, w: 1.05, y: [4.35, 6.55], o: SASH(2)},
        {s: 5.45, w: 1.05, y: [4.35, 6.55], o: SASH(2)},
        {s: 2.25, w: 1.00, y: [7.25, 8.75], o: SASH(2)},
        {s: 5.45, w: 1.00, y: [7.25, 8.75], o: SASH(2)},
      ],
    }],
    extra: (tools, F) => {
      cornice(tools, F, 0, 7.67, 3.45, 0.32, 0.28);
      cornice(tools, F, 0, 7.67, 9.10, 0.45, 0.26);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.len < 4.5 || w.yb > 0.8 || w.yt - w.yb < 3.0;

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: R1, pitch: 2.8, w: 1.00, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.8, w: 0.95, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  finishEnsemble(b, src, [fKeiz, fWest], isPlain, zoneForWall);
}
