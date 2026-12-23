import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, retailBay, roofSlope, type Front, type P2, type Win} from './hand-block-kit';
import {houseShells, isParty} from './canal-ensemble-kit';
import {bellGable, gableSeat} from './canal-gables';
import {stoop, stoopFront} from './canal-front-kit';
import source from './korte-prinsengracht-97-101-footprints.json';

/**
 * Korte Prinsengracht 97-101 (monument ensembles, lane mon-korte-prinsengracht-20261209): the three houses on the west side of
 * the Korte Prinsengracht between Komter's 1954 block and the corner warehouse 103-111 (brouwersgracht-158-160). BAG panden
 * 0 = KP 99 (rijksmonument 4697: "klokgevel met twee stoepen", c. 1750), 1 = KP 97 (rijksmonument 4696: "gevel onder rechte
 * lijst", XIX A), 2 = KP 101 (gemeentelijk monument 204030: a sober front, souterrain, bel-etage, two storeys and a roof
 * storey, the front door on the right).
 *
 * Laid out from rectified Gemeente Amsterdam panoramas (CC BY 4.0) taken across the canal: TMX7316010203-002989_pano_0001_000141
 * (2023-03-06, leaf-off, published camera height; heights are NAP - 0.33 m on the crop, here less each pand's own 3DBAG
 * ground), checked on b_20241121_1354_Track01_Sphere_00537. The crop reads 0.35 m north of BAG along the front; party lines
 * agree with BAG within 0.3 m. s runs from KP 97's north party line (the viewer's left) along the canal.
 *  - KP 97 (0..5.6): dark brown brick over a white-framed shop window under a green awning with the door on the right, three
 *    bays on three storeys, a deep white cornice;
 *  - KP 99 (5.6..12.6): grey-brown brick, two doors over their stoops with a window between, three bays on three storeys, a
 *    white string course at the gable foot and the bell gable (approximated with the neck-gable kit: a straight neck under a
 *    segmental crown) with its attic window;
 *  - KP 101 (12.6..18.8): red-brown brick, the bel-etage over the souterrain with the door in the right bay, three bays on two
 *    storeys over it, a cream wooden cornice on consoles and a dormer in the tiled roof.
 * KP 99's stoops: the left flight down along the front, the right one straight out, over the white souterrain plinth.
 * Roofs: one per house (`houseShells`). Not drawn: KP 101's souterrain windows (behind parked cars in every capture), lamps, the
 * bell gable's carved ornaments (a white crown block stands for them), the shop's fittings.
 */
const C = {
  k97: 'brick',
  k99: 'greyBrick',
  k101: 'red',
  stone: 'stone',
  hard: 'concrete',
  frame: 'frame',
  dark: 'dark',
  green: 'green',
  slate: 'slate',
  tile: 'copper',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const SASH = (cols = 2, rows = 2): OpenOpts => ({depth: 0.17, edge: 0.07, bar: 0.045, frame: C.frame, cols, rows});
const DOOR = (back: Col = C.dark, transom?: number, cols = 1): OpenOpts =>
  ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, cols, bars: transom === undefined ? [] : [transom], back});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };
const cells = (cols: number[], w: number, ys: [number, number][], o: OpenOpts): Win[] => ys.flatMap(y => cols.map(s => ({s, w, y, o})));
const lift = (d: number) => (y: [number, number]): [number, number] => [Math.round((y[0] + d) * 100) / 100, Math.round((y[1] + d) * 100) / 100];

/** drop the stoop jogs standing more than `tol` before the front line */
function cutStoops(ring: number[][], a: P2, n: P2, tol = 0.4): number[][] {
  const off = (p: number[]) => (p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1];
  const snapped = ring.filter(p => off(p) < tol).map(p => { const o = off(p); return Math.abs(o) < tol ? [p[0] - n[0] * o, p[1] - n[1] * o] : p; });
  const on = (p: number[]) => Math.abs(off(p)) < 1e-6;
  return snapped.filter((p, i) => !(on(p) && on(snapped[(i + snapped.length - 1) % snapped.length]) && on(snapped[(i + 1) % snapped.length])));
}

export function buildKortePrinsengracht97101(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const A: P2 = [1.02, -10.38];
  const U = norm2(-9.45, 16.22);
  const N: P2 = [-U[1], U[0]];
  const street = {a: A, n: N};
  const at = (s: number): P2 => [A[0] + U[0] * s, A[1] + U[1] * s];
  const rings = raw0.nativeRings.map(r => cutStoops(r, A, N));
  const roofs = houseShells(feet, raw0.surfacePand, rings, street, {
    1: {depth: 10, eaves: 14.9, ridge: 16.1, run: 2.2},
    0: {depth: 10, eaves: 13.6, ridge: 16.2, across: true, steps: [gableSeat(at(5.4), at(12.8), 13.6)]},
    2: {depth: 9, eaves: 13.0, ridge: 15.1, run: 2.6},
  });
  const partyWall = isParty(roofs.party);
  const src: Src = {...raw0, surfacePand: roofs.pands, surfaces: roofs.surfaces};

  // crop labels to model heights per pand (NAP - 0.33 on the crop; grounds KP97 0.62, KP99 0.93, KP101 0.56 m NAP)
  const y97 = lift(-0.29), y99 = lift(-0.6), y101 = lift(-0.23);
  const fCanal: Front = {
    tag: 'w01-300',
    a: A,
    b: [A[0] + U[0] * 18.77, A[1] + U[1] * 18.77],
    n: N,
    ownEdge: true,
    joinSplit: true,
    segs: [
      { // KP 97
        s: [0, 5.59],
        bands: [[99, C.k97]],
        wins: [
          // the greengrocer's window: an open retail bay under its transom lights (live retail, 2D sweep 2026-12-18)
          retailBay(2.55, 3.9, [0.7, 2.95]),
          {s: 2.55, w: 3.9, y: [3.05, 5.8], o: {...SASH(5, 1), depth: 0.2}},
          {s: 4.95, w: 0.75, y: [0.2, 5.6], o: DOOR(C.dark, 4.2)},
          ...cells([1.56, 3.2, 4.83], 1.09, [[7.18, 9.13], [9.64, 11.6], [12.18, 13.55]].map(y => y97(y as [number, number])), SASH(2, 2)),
        ],
      },
      { // KP 99
        s: [5.59, 12.6],
        // the white-painted souterrain plinth: the cellar door under the left landing, two barred souterrain windows between the
        // stoops (recording_2025-06-16_03-46-32_00320, June 2025)
        bands: [[1.6, C.stone], [99, C.k99]],
        wins: [
          {s: 6.87, w: 0.8, y: [0.05, 1.25], o: DOOR(C.dark)},
          ...cells([9.25, 10.5], 0.95, [[0.3, 1.3]], {...SASH(4, 1), frame: C.dark}),
          ...cells([6.87, 11.7], 1.0, [y99([2.27, 5.3])], DOOR(C.dark, 2.33)),
          {s: 9.05, w: 1.7, y: y99([3.0, 5.3]), o: SASH(2, 2)},
          ...cells([6.98, 9.0, 11.05], 1.28, [[6.0, 8.15], [9.05, 10.98], [11.88, 13.42]].map(y => y99(y as [number, number])), {...SASH(4, 4), bar: 0.03}),
        ],
      },
      { // KP 101
        s: [12.6, 18.77],
        bands: [[99, C.k101]],
        wins: [
          ...cells([13.83, 15.7], 1.25, [y101([2.17, 4.67])], SASH(2, 2)),
          {s: 17.48, w: 1.2, y: y101([1.35, 4.67]), o: DOOR(C.dark, 2.15)},
          ...cells([13.83, 15.7, 17.48], 1.25, [y101([5.83, 8.33]), y101([9.5, 11.5])], SASH(2, 2)),
        ],
      },
    ],
    extra: (tools, F) => {
      // KP 97: the green awning over the shop, the deep white cornice
      slab(tools, F.f, 2.55, 2.75, 4.2, 0.55, 0.9, C.green, 0);
      longBand(tools, F, 0, 5.59, 13.75, 14.75, 0.12, C.stone);
      longBand(tools, F, 0, 5.59, 14.75, 15.05, 0.45, C.stone);
      // KP 99: the stoops, the string course at the gable foot, the bell gable, its crown block and hoist beam
      // the left stoop has a flight down each way along the front (north past KP 97's door, south to the souterrain window), the right one runs straight out to the pavement,
      // black iron rails (recording_2025-06-16_03-46-32_00320, June 2025)
      stoop(tools, F.f, {t0: 6.15, t1: 7.6, top: 1.65, depth: 1.2, flights: [{t: 6.15, dir: -1, n: 4}, {t: 7.6, dir: 1, n: 3}], stone: C.hard, rail: C.slate});
      stoopFront(tools, F.f, {t: 11.7, w: 1.3, top: 1.65, depth: 0.9, n: 5, stone: C.hard, rail: C.slate});
      // the bell read off the two leaf-off canal views (2017 and 2021, front-pair.ts --lift=0.2)
      bellGable(tools, F.f, {x0: 5.59, x1: 12.6, axis: 9.12, neckHalf: 1.45, shoulderY: 13.6, clawTopY: 15.55, corniceY: 16.12, corniceH: 0.3,
        corniceHalf: 1.82, apexY: 17.45, thick: 0.45}, {flush: true, brick: C.k99, stone: C.stone, frame: C.frame, crest: {kind: 'palmette', h: 0.75},
        feet: {kind: 'carved', w: 1.6, h: 0.95}, lights: [{s: 9.12, w: 1.3, y: [13.7, 15.35], cols: 2, rows: 1, sill: C.stone}]});
      slab(tools, F.f, 9.12, 16.55, 0.16, 0.2, 0.75, C.stone, 0);
      // KP 101: the cream cornice on consoles, the dormer in the roof
      longBand(tools, F, 12.6, 18.77, 11.75, 12.75, 0.12, C.stone);
      longBand(tools, F, 12.6, 18.77, 12.75, 13.0, 0.4, C.stone);
      for (const s of [12.95, 16.6, 18.5]) slab(tools, F.f, s, 11.9, 0.18, 0.75, 0.32, C.dark, 0);
      slab(tools, F.f, 15.73, 13.0, 1.75, 1.6, 1.1, C.stone, -1.3);
      slab(tools, F.f, 15.73, 13.3, 1.3, 1.05, 0.1, C.dark, -0.2);
      slab(tools, F.f, 15.73, 14.6, 1.95, 0.15, 1.3, C.slate, -1.4);
    },
  };

  const exposed = (w: {n: P2; cx: number; cz: number}) => w.n[0] * N[0] + w.n[1] * N[1] > 0.95 && Math.abs((w.cx - A[0]) * N[0] + (w.cz - A[1]) * N[1]) < 0.5;
  // houseShells splits a front wall at its neighbours' roof corners: an opening across such a split is cut on both pieces
  for (const F of [fCanal]) for (const seg of F.segs) seg.wins = seg.wins.map(w => ({...w, across: true}));
  buildHandBlock(b, {
    src: src as never,
    fronts: [fCanal],
    wall: C.k101,
    roof: C.slate,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.k101,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 && Math.max(...s.rings[0].map(p => p[1])) < 15.3 && Math.min(...s.rings[0].map(p => p[1])) > 12.5 ? C.tile : C.slate),
    plain: w => partyWall(w) || !exposed(w) || w.len < 2.5,
  });
}
