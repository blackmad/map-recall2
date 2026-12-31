import type {BuildingTools} from './cultural-builders';
import {disc, poly, ringSlab, segBand, slab} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, roofSlope, type Front, type P2, type Win} from './hand-block-kit';
import {clipSlab, houseShells} from './canal-ensemble-kit';
import source from './prins-hendrikkade-176-footprints.json';
import {slimSash} from './canal-monument-row-kit';

/**
 * Prins Hendrikkade 176 (monument ensembles, lane mon-ph-voc-20261209): the former VOC warehouse complex "D'oude Werf",
 * rijksmonument 4204, BAG pand 0363100012181611 (Prins Hendrikkade 176A-D). Register (RCE 4204): "twee dubbele pakhuizen (plm
 * 1600, later gewijzigd) met trapeziumgevels waarin reeksen tweelichten, op de 1e verdieping onder bogen met grote blokken;
 * vier windkasten. Rechts naast het complex een poortje met pilasters en fronton (midden XVII)".
 *
 * Laid out on a metre grid from the rectified leaf-off Gemeente Amsterdam panorama b_20250108_1041_Track08_Sphere_00237
 * (2025-01-08, 16 m off the quay front, CC BY 4.0); the gateway from b_20250108_1041_Track08_Sphere_00235. t runs along the
 * quay from the east corner (the kit's own direction), heights above the pand's 3DBAG ground (1.52 m NAP).
 *  - two double warehouses under trapezium gables, W1 0..13.75 (one saddle 15 m deep) and W2 13.75..27.2 (35 m deep); the
 *    gable slopes rise 3 m across from the side walls' eaves at 8.8 to a flat top at 13.25 (PDOK orthophoto: red pantile
 *    slopes either side of a dark flat deck): one roof per warehouse (`houseShells`, `across`), the sliver where W2's north-west
 *    side runs off the quay line a low flat block (8.4 m, the white wall seen behind the gateway);
 *  - per warehouse two loading columns (c 3.55, 10.8 / 17.6, 24.1) in a pale stone surround from the door canopy at 2.5 m to
 *    9.95, six stacked lights each, a door at the foot, and a windkast (hoist hood) on brackets above each (the four of the
 *    register);
 *  - per warehouse four window columns of two-lights with dark shutters on two storeys, the lower under segmental arches of
 *    red brick with three pale blocks; stone string courses at 3.8, 6.3 and 8.6; an oculus in each gable;
 *  - the shopfronts W2 has in its ground storey (20.6, 25.8);
 *  - the gateway between 175 and 176 (t 27.15..30.7, outside the pand): banded pilasters, gate doors, cornice and pediment.
 * Not drawn: wall anchors (too small at gallery scale), signs, boards, bicycles.
 */
const C = {
  brick: 'brick',
  arch: 'red',
  stone: 'stone',
  frame: 'frame',
  dark: 'dark',
  shutter: 'green',
  deck: 'slate',
  tile: 'copper',
  side: 'concrete',
  gate: 'greyBrick',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const SASH = (cols = 2, rows = 2, frame: Col = C.frame): OpenOpts => ({depth: 0.18, edge: 0.08, bar: 0.05, frame, cols, rows, ...slimSash(cols, rows)});
const DOOR = (back: Col = C.dark, cols = 2): OpenOpts => ({depth: 0.26, edge: 0.08, bar: 0.06, frame: C.frame, cols, back});

export function buildPrinsHendrikkade176(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const A: P2 = [23.73, -6.25];
  const L = Math.hypot(23.26, 14.12);
  const U: P2 = [-23.26 / L, -14.12 / L];
  const N: P2 = [-U[1], U[0]];
  const tOf = (p: [number, number]) => (p[0] - A[0]) * U[0] + (p[1] - A[1]) * U[1];
  // the pand cut into its two warehouses and the north-west sliver, each its own house for the roof
  const ring = raw0.nativeRing.map(p => [p[0], p[1]] as [number, number]);
  const parts = [clipSlab(ring, tOf, -5, 13.75), clipSlab(ring, tOf, 13.75, 27.2), clipSlab(ring, tOf, 27.2, 40)].map(mp => mp[0][0]);
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const roofs = houseShells(feet, feet.map(() => 0), parts, {a: A, n: N}, {
    0: {depth: 16, eaves: 8.8, ridge: 13.25, run: 3.0, across: true},
    1: {depth: 40, eaves: 8.8, ridge: 13.25, run: 3.0, across: true},
    2: {depth: 40, eaves: 8.4, ridge: 8.45},
  });
  const src: Src = {...raw0, surfacePand: roofs.pands, surfaces: roofs.surfaces};

  const cols = [3.55, 10.8, 17.6, 24.1];
  const wins = [1.4, 5.95, 8.57, 13.1, 15.55, 19.6, 21.95, 26.05];
  const colLights: [number, number][] = [[2.6, 3.45], [3.95, 5.2], [5.45, 6.2], [6.5, 7.45], [7.9, 8.5], [8.7, 9.75]];
  const lower: [number, number] = [3.98, 5.3], upper: [number, number] = [6.53, 7.68];
  const quayWins: Win[] = [
    ...cols.flatMap(c => colLights.map(y => ({s: c, w: 1.25, y, o: SASH(2, 1)}))),
    ...cols.map(c => ({s: c, w: 1.45, y: [0.05, 2.25] as [number, number], o: DOOR(c === 24.1 ? 'glass' : C.dark)})),
    ...wins.flatMap(s => [{s, w: 1.35, y: lower, o: SASH(2, 2)}, {s, w: 1.35, y: upper, o: SASH(2, 2)}]),
    {s: 20.6, w: 2.8, y: [0.3, 2.3], o: {...SASH(3, 1, C.dark), back: 'glass'}},
    {s: 25.8, w: 1.5, y: [0.3, 2.3], o: {...SASH(1, 1, C.dark), back: 'glass'}},
  ];
  const fQuay: Front = {
    tag: 'w02-31',
    a: A,
    b: [A[0] + U[0] * L, A[1] + U[1] * L],
    n: N,
    ownEdge: true,
    segs: [{s: [0, L], bands: [[99, C.brick]], wins: quayWins}],
    extra: (t, F) => voc(t, F, cols, wins, colLights, lower, upper),
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fQuay],
    wall: C.brick,
    roof: C.deck,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    wallFor: w => {
      // the low block in the north-west sliver: white rendered, as behind the gateway
      const t = (w.cx - A[0]) * U[0] + (w.cz - A[1]) * U[1];
      return t > 27.3 && w.yt < 9 ? C.side : C.brick;
    },
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.deck),
    plain: () => true,
  });
}

function voc(t: BuildingTools, F: FR, cols: number[], wins: number[], colLights: [number, number][], lower: [number, number], upper: [number, number]) {
  // string courses
  for (const [y0, y1] of [[3.75, 3.9], [6.25, 6.4], [8.55, 8.75]] as [number, number][]) {
    longBand(t, F, 0.05, 13.7, y0, y1, 0.06, C.stone);
    longBand(t, F, 13.8, 27.15, y0, y1, 0.06, C.stone);
  }
  for (const c of cols) {
    // the loading column's stone surround: jambs, the pieces between the lights, lintel; the door canopy below
    for (const s of [-1, 1]) slab(t, F.f, c + s * 0.76, 2.45, 0.28, 7.5, 0.08, C.stone, 0);
    const ys = [2.45, ...colLights.flat(), 9.95];
    for (let k = 0; k < ys.length; k += 2) if (ys[k + 1] - ys[k] > 0.05) slab(t, F.f, c, ys[k], 1.24, ys[k + 1] - ys[k], 0.08, C.stone, 0);
    slab(t, F.f, c, 2.25, 2.5, 0.25, 0.35, C.stone, 0);
    // the windkast: two brackets, a hood with a cap and a finial
    for (const s of [-1, 1]) poly(t, F.f, c + s * 0.6, 10.0, [[-0.06, 0], [0.06, 0], [0.06, 1.6], [-0.06, 1.6]], 0.85, C.stone, 0);
    slab(t, F.f, c, 10.0, 1.04, 1.5, 0.08, C.dark, 0.05);
    slab(t, F.f, c, 11.5, 1.5, 0.28, 0.95, C.stone, 0);
    poly(t, F.f, c, 11.78, [[-0.55, 0], [0.55, 0], [0.2, 0.25], [0.06, 0.55], [-0.06, 0.55], [-0.2, 0.25]], 0.5, C.stone, 0.2);
  }
  for (const s of wins) {
    // dark shutters beside both lights; the lower light's segmental arch in red brick with three pale blocks
    for (const [y0, y1] of [lower, upper]) for (const d of [-1, 1]) {
      // a shutter folds back against the loading column's surround where the two meet
      let a0 = s + d * 0.97 - 0.25, a1 = s + d * 0.97 + 0.25;
      for (const c of cols) { if (a1 > c - 0.92 && a1 < c) a1 = c - 0.92; if (a0 < c + 0.92 && a0 > c) a0 = c + 0.92; }
      if (a1 - a0 > 0.2) slab(t, F.f, (a0 + a1) / 2, y0, a1 - a0, y1 - y0, 0.05, C.shutter, 0.06);
    }
    segBand(t, F.f, s, lower[1] + 0.05, 1.9, 0.45, 0.55, 0.05, C.arch, 0);
    for (const [dx, w] of [[-0.78, 0.22], [0, 0.26], [0.78, 0.22]] as [number, number][]) slab(t, F.f, s + dx, lower[1] + 0.05, w, dx ? 0.45 : 0.62, 0.1, C.stone, 0);
  }
  // the oculi
  for (const s of [7.3, 20.8]) { ringSlab(t, F.f, s, 9.2, 0.26, 0.36, 0.07, C.stone, 0); disc(t, F.f, s, 9.2, 0.27, 0.04, C.dark, 0.01); }
  // gable copings along the trapezium edges and the flat tops
  for (const [t0, t1] of [[0, 13.75], [13.75, 27.2]] as [number, number][]) {
    const q = (a: P2, c: P2) => {
      const dx = c[0] - a[0], dy = c[1] - a[1], l = Math.hypot(dx, dy), nx = -dy / l * 0.22, ny = dx / l * 0.22;
      poly(t, F.f, 0, 0, [[a[0], a[1]], [c[0], c[1]], [c[0] + nx, c[1] + ny], [a[0] + nx, a[1] + ny]], 0.2, C.stone, 0);
    };
    q([t0 + 0.05, 8.8], [t0 + 3.0, 13.25]);
    q([t1 - 3.0, 13.25], [t1 - 0.05, 8.8]);
    longBand(t, F, t0 + 3.0, t1 - 3.0, 13.2, 13.45, 0.2, C.stone);
  }
  // the gateway between 175 and 176: banded pilasters, gate, lintel wall, cornice and pediment
  const g0 = 27.15, g1 = 30.7, gc = (g0 + g1) / 2;
  for (const p of [g0 + 0.25, g1 - 0.25]) {
    slab(t, F.f, p, 0, 0.5, 3.75, 0.35, C.stone, 0);
    for (let y = 0.5; y < 3.6; y += 0.55) slab(t, F.f, p, y, 0.54, 0.12, 0.38, C.side, 0);
  }
  slab(t, F.f, gc, 0, g1 - g0 - 1.0, 3.1, 0.1, C.gate, 0.05);
  slab(t, F.f, gc, 3.1, g1 - g0 - 1.0, 0.65, 0.3, C.brick, 0);
  segBand(t, F.f, gc, 2.9, g1 - g0 - 1.0, 0.35, 0.22, 0.05, C.stone, 0.3);
  slab(t, F.f, gc, 3.75, g1 - g0 + 0.25, 0.3, 0.5, C.stone, 0);
  poly(t, F.f, gc, 4.05, [[-1.9, 0], [1.9, 0], [0, 1.05]], 0.35, C.stone, 0);
  poly(t, F.f, gc, 4.2, [[-1.4, 0], [1.4, 0], [0, 0.72]], 0.05, C.brick, 0.35);
  disc(t, F.f, gc, 4.5, 0.2, 0.08, C.stone, 0.4);
}
