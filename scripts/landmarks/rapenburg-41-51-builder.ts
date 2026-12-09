import type {BuildingTools} from './cultural-builders';
import {poly, segBand, slab} from './nearbar-kit';
import {type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, type Front, type P2, type Win} from './hand-block-kit';
import {houseShells} from './canal-ensemble-kit';
import source from './rapenburg-41-51-footprints.json';

/**
 * Rapenburg 41 and 51 (monument ensembles, lane mon-ph-voc-20261209): the two monuments on the Rapenburg's north-east side,
 * 17 m apart on one street line (43-49 between them are the late-twentieth-century apartment blocks the register mentions).
 * BAG panden 0 = 0363100012181218 (Rapenburg 41-1..3, 41-H, rijksmonument 4786) and 1 = 0363100012170625 (Rapenburg 51A-C,
 * gemeentelijk monument 212038).
 *
 * Laid out on metre grids from rectified Gemeente Amsterdam panoramas (CC BY 4.0) taken in the 5 m wide street: 41 from
 * recording_2025-06-19_03-28-47_04087 (3.5 m off), 51 from the leaf-off b_20250108_1041_Track13_Sphere_00016 / _00015 (3.3 and
 * 4.7 m off; the summer recordings 04091-04095 have the ground storey behind shrubs). t runs along the street from 41's
 * north-west corner (the kit's own direction), heights above each pand's 3DBAG ground (1.31 / 1.39 m NAP).
 *  - 41 (0..4.42, RCE 4786 "pand met gevel onder rechte lijst met consoles (plm 1800)"): a white-painted pui with a narrow door
 *    under a transom either side of the glazed double door, the slate-blue painted brick front with three white-framed windows
 *    on each of three storeys, the white cornice on four consoles;
 *  - 51 (21.44..38.52, C.B. Posthumus Meyjes sr. 1913, register 212038 described in detail): red-brown brick, two tall storeys
 *    under a flat roof; three windows left of the entrance and four right on each storey, segmental arches with cream springers
 *    over each; the broad lisenes at both ends and either side of the entrance rising through the roof edge as low pinnacles
 *    with pyramid caps; cream speklagen; the round-headed portiek with its iron gate and the white door behind, the tile tableau
 *    over it and the double segmental arch; the frieze of cream diamonds under a slight cornice; a dark plinth.
 * Roofs: one per house (`houseShells`): 41's saddle behind the cornice, 51's flat roof at the parapet line.
 */
const C = {
  b51: 'brick',
  plinth: 'greyBrick',
  cream: 'ochre',
  tiles: 'pink',
  paint41: 'blue',
  white: 'stone',
  frame: 'frame',
  dark: 'dark',
  slate: 'slate',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const SASH = (cols = 2, rows = 2, frame: Col = C.frame, edge = 0.09): OpenOpts => ({depth: 0.2, edge, bar: 0.05, frame, cols, rows});
const DOOR = (back: Col = C.dark, cols = 2): OpenOpts => ({depth: 0.26, edge: 0.08, bar: 0.06, frame: C.frame, cols, back});
const cells = (cols: number[], w: number, ys: [number, number][], o: OpenOpts): Win[] => ys.flatMap(y => cols.map(s => ({s, w, y, o})));

export function buildRapenburg4151(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const A: P2 = [-11.42, 9.4], L = Math.hypot(29.08, 25.28), U: P2 = [29.08 / L, 25.28 / L], N: P2 = [-U[1], U[0]];
  const roofs = houseShells(feet, raw0.surfacePand, raw0.nativeRings, {a: A, n: N}, {
    0: {depth: 12.6, eaves: 12.9, ridge: 16.0, run: 3.0, backEaves: 12.2, rear: 8.8},
    1: {depth: 40, eaves: 11.3, ridge: 11.32},
  });
  const src: Src = {...raw0, surfacePand: roofs.pands, surfaces: roofs.surfaces};

  const s0 = 21.44, s1 = 38.52;
  const at = (p: number) => s0 + p;
  const left = [2.1, 3.45, 4.85].map(at), right = [10.55, 11.95, 13.35, 14.7].map(at), door = at(7.7);
  const fStreet: Front = {
    tag: 'w01-221',
    a: A,
    b: [A[0] + U[0] * L, A[1] + U[1] * L],
    n: N,
    ownEdge: true,
    segs: [
      { // 41
        s: [0, 4.42],
        bands: [[4.3, C.white], [99, C.paint41]],
        wins: [
          {s: 0.45, w: 0.7, y: [0.3, 2.4], o: DOOR(C.dark, 1)},
          {s: 3.8, w: 0.75, y: [0.3, 2.4], o: DOOR(C.dark, 1)},
          ...cells([0.45, 3.8], 0.7, [[2.6, 3.7]], SASH(2, 2, C.dark, 0.07)),
          {s: 2.15, w: 2.0, y: [0.3, 3.3], o: {...SASH(2, 2, C.dark), back: 'glass'}},
          {s: 2.15, w: 2.0, y: [3.45, 3.95], o: SASH(4, 1, C.dark, 0.06)},
          ...cells([0.6, 2.1, 3.55], 1.05, [[5.0, 7.0], [7.9, 10.0], [10.4, 12.3]], {...SASH(2, 2), bars: [1.25]}),
        ],
      },
      { // 51
        s: [s0, s1],
        bands: [[99, C.b51]],
        wins: [
          ...cells(left, 1.05, [[1.6, 4.55], [6.3, 9.55]], SASH(2, 3)),
          ...cells(right, 1.05, [[1.6, 4.55], [6.3, 9.55]], SASH(2, 3)),
          {s: door, w: 1.5, y: [0.3, 4.6], o: {depth: 0.9, edge: 0.06, bar: 0.04, frame: C.dark, cols: 6, back: C.frame}, head: {spring: 4.0, seg: 6, segmental: true}},
        ],
      },
    ],
    extra: (t, F) => {
      // 41: the pui cornice, the cornice on four consoles
      longBand(t, F, 0.02, 4.4, 4.1, 4.35, 0.12, C.white);
      longBand(t, F, 0.02, 4.4, 12.45, 12.95, 0.55, C.white);
      for (const s of [0.2, 1.55, 2.9, 4.22]) slab(t, F.f, s, 12.0, 0.2, 0.45, 0.45, C.white, 0);
      // 51: speklagen, arches with cream springers, lisenes with pinnacles, tableau, double arch, frieze, cornice, steps
      for (const [y0, y1] of [[1.25, 1.4], [5.45, 5.6], [6.15, 6.28], [8.0, 8.12], [10.25, 10.4]] as [number, number][]) longBand(t, F, s0 + 0.02, s1 - 0.02, y0, y1, 0.06, C.cream);
      for (const s of [...left, ...right]) for (const y of [4.55, 9.55]) {
        segBand(t, F.f, s, y, 1.25, 0.28, 0.3, 0.05, C.b51, 0);
        for (const d of [-1, 1]) slab(t, F.f, s + d * 0.62, y - 0.1, 0.22, 0.28, 0.07, C.cream, 0);
      }
      const piers: [number, number][] = [[at(0.55), 1.1], [at(6.375), 1.05], [at(9.0), 1.0], [at(16.35), 1.4]];
      for (const [s, w] of piers) {
        slab(t, F.f, s, 0, w, 11.35, 0.12, C.b51, 0);
        for (const y of [5.45, 8.0, 10.25]) slab(t, F.f, s, y, w + 0.02, 0.15, 0.2, C.cream, 0);
        slab(t, F.f, s, 11.35, w, 0.65, 0.4, C.b51, -0.28);
        poly(t, F.f, s, 12.0, [[-w / 2 - 0.03, 0], [w / 2 + 0.03, 0], [0, 0.5]], 0.45, C.cream, -0.3);
      }
      slab(t, F.f, door, 6.5, 1.5, 0.6, 0.04, C.tiles, 0);
      for (const d of [-0.38, 0.38]) segBand(t, F.f, door + d, 9.45, 0.72, 0.2, 0.18, 0.05, C.cream, 0);
      slab(t, F.f, door, 0, 1.7, 0.3, 0.45, C.plinth, 0);
      for (const [a, c] of [[s0 + 0.02, door - 0.8], [door + 0.8, s1 - 0.02]]) slab(t, F.f, (a + c) / 2, 0, c - a, 1.25, 0.06, C.plinth, 0);
      for (const [a, c] of [[at(1.1), at(5.85)], [at(6.9), at(8.5)], [at(9.5), at(15.65)]]) {
        const n = Math.max(1, Math.round((c - a) / 0.6));
        for (let k = 0; k < n; k++) poly(t, F.f, a + ((c - a) / n) * (k + 0.5), 10.62, [[0, 0], [0.18, 0.25], [0, 0.5], [-0.18, 0.25]], 0.04, C.cream, 0);
      }
      longBand(t, F, s0 + 0.02, s1 - 0.02, 11.2, 11.35, 0.08, C.cream);
    },
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fStreet],
    wall: C.b51,
    roof: C.slate,
    ledge: C.cream,
    setbackAbove: 99,
    setbackColour: C.b51,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    wallFor: w => {
      const t = (w.cx - A[0]) * U[0] + (w.cz - A[1]) * U[1];
      return t < 10 ? C.paint41 : C.b51;
    },
    plain: () => true,
  });
}
