import type {BuildingTools} from './cultural-builders';
import {addPolys, band, face, flushFaces, opening, planFrame, resetFaces, wall, type Face, type P2} from './modern-front-kit';
import {ledgeStrip, slab} from './nearbar-kit';
import {faceRetailBay} from './hand-block-kit';
import {storeSign, type Decal} from './store-sign-kit';

/**
 * Zeeburgerpad 94, on the corner of the Th. K. van Lohuizenlaan at the bridge: BAG pand 0363100012145763, 1998. A box of silver
 * corrugated steel with long dark window strips, one over the other, a garage door on the low side and shop windows down to the pavement
 * on the bridge side. Amafitness Studios, a gym, has it now.
 *
 * Plan frame: (east, north) metres from the pand's vertex average, so (u, v) = (native x, -native z). y = 0 is the 3DBAG ground
 * (0.78 m NAP), the pavement at the garage door; the street climbs 1.4 m from there to the corner.
 * Measured on Gemeente Amsterdam panoramas (CC BY 4.0) laid flat on the BAG outline: the street sides of 16 June 2025, the water side of
 * 26 January 2021 from a boat. Every stretch hangs from the flat roof, 9.6 m in 3DBAG LoD2.2 (CC BY 4.0).
 * INFERRED: the west wall over the neighbour's roof is seen only at an angle and drawn without openings.
 */
const {fr, capUp} = planFrame([0, 0], [1, 0], [0, -1]);
const RING: P2[] = [[-12.344, -13.561], [7.914, -13.469], [7.967, 6.811], [6.766, 6.803], [6.755, 11.19], [-12.428, 11.178]], ROOF = 9.6;
/** The window strips: sill and height. */
const MAIN = [6.5, 0.9], STRIP = [8, 0.42];
const STEEL = 'concrete', POST = 'stone', DARK = 'copper';

/** Horizontal corrugation over a wall, 20 cm from ridge to ridge, cut out round its openings and the `skip` boxes [t0, t1, y0, y1]. */
function corrugate(b: BuildingTools, F: Face, y0: number, y1: number, skip: number[][] = []) {
  const C = 0.2, holes = [...F.holes.map(h => [h.t0, h.t1, h.y0, h.y1]), ...skip], quads: {pts: [number, number, number][]}[] = [];
  for (let y = y0; y + C <= y1 + 1e-6; y += C) {
    let t = 0;
    for (const [a, c] of [...holes.filter(h => h[2] < y + C - 0.01 && h[3] > y + 0.01).sort((p, q) => p[0] - q[0]).map(h => [h[0] - 0.05, h[1] + 0.05]), [F.len, F.len]]) {
      if (a - t > 0.08) quads.push({pts: [[t, y, 0.005], [a, y, 0.005], [a, y + C / 2, 0.034], [t, y + C / 2, 0.034]]}, {pts: [[t, y + C / 2, 0.034], [a, y + C / 2, 0.034], [a, y + C, 0.005], [t, y + C, 0.005]]});
      t = Math.max(t, c);
    }
  }
  addPolys(b, F.f, quads, STEEL);
}
/** One window of the strip from t0 to t1, its narrow opening light between s0 and s1, with pale posts at its ends. */
function group(b: BuildingTools, F: Face, [t0, s0, s1, t1]: number[], [y, h]: number[]) {
  opening(b, F, (t0 + t1) / 2, y, t1 - t0, h, {depth: 0.18, edge: 0.07, colsAt: [s0 - t0, s1 - t0], bar: 0.08});
}
const strips = (b: BuildingTools, F: Face, gs: number[][], rows: number[][]) => {
  for (const r of rows) {
    for (const g of gs) group(b, F, g, r);
    for (const [i, g] of gs.entries()) { const e = i ? gs[i - 1][3] : g[0] - 0.2; if (g[0] - e > 0.12) slab(b, F.f, (e + g[0]) / 2, r[0], g[0] - e - 0.02, r[1], 0.07, POST); }
    const a = gs[0][0] - 0.2, c = gs[gs.length - 1][3] + 0.05;
    band(b, F, a, c, r[0] - 0.1, r[0] - 0.02, 0.1, DARK);
  }
};

export function buildZeeburgerpad94(b: BuildingTools, decal: Decal) {
  resetFaces();
  const [S, E, N1, E2, N, W] = RING.map((p, i) => face(fr(p, RING[(i + 1) % RING.length]), -0.3, ROOF, STEEL)), low = 0.2;
  // the Zeeburgerpad
  const s = [[0.45, 2.45, 3.15, 5.1], [5.6, 7.55, 8.25, 10.05], [10.4, 12.75, 13.35, 15.3], [15.65, 17.7, 18.4, 20.05]];
  strips(b, S, s, [MAIN, STRIP]);
  const gym = {front: 'gym', paint: '#3b4248', signs: {}, door: false as const};
  faceRetailBay(b, S, 12.6, 15.3, [1.6, 4], {...gym, pavementM: 1.15}); faceRetailBay(b, S, 15.65, 20.05, [1.6, 4], {...gym, pavementM: 1.3});
  slab(b, S.f, 15.47, 1.6, 0.3, 2.4, 0.07, POST); wall(b, fr([12.45 - 12.344, -13.62], [7.914, -13.53]), 0.6, 1.55, DARK);
  // garage door, dark panels, the entrance under a steel hood
  opening(b, S, 3.53, 0.45, 3.76, 4.15, {depth: 0.25, edge: 0.08, back: DARK}); for (let y = 0.95; y < 4.5; y += 0.5) ledgeStrip(b, S.f, 3.53, y, 3.55, 0.035, 0.05, 'frame', -0.25);
  slab(b, S.f, 6.8, 0.6, 2.7, 4.0, 0.08, DARK); for (const t of [6.35, 7.25]) ledgeStrip(b, S.f, t, 0.6, 0.03, 4.0, 0.12, 'frame');
  slab(b, S.f, 5.75, 3.4, 0.22, 0.16, 0.2, POST, 0.08); slab(b, S.f, 7.55, 2.0, 0.4, 0.42, 0.18, POST, 0.08);
  opening(b, S, 9.23, 0.85, 1.65, 2.6, {depth: 0.3, edge: 0.07, cols: 2, bars: [2.15]});
  slab(b, S.f, 9.23, 0.62, 1.8, 0.2, 0.4, 'gold'); slab(b, S.f, 9.23, 3.5, 1.75, 1.05, 0.08, STEEL);
  for (const t of [8.3, 10.15]) slab(b, S.f, t, 0.7, 0.12, 3.95, 0.12, POST);
  addPolys(b, S.f, [{pts: [[8.25, 3.45, 0.85], [10.2, 3.45, 0.85], [10.2, 4.6, 0.12], [8.25, 4.6, 0.12]]}, {pts: [[10.2, 3.45, 0.85], [8.25, 3.45, 0.85], [8.25, 4.56, 0.11], [10.2, 4.56, 0.11]]}], POST);
  band(b, S, 1.5, 10.25, 4.65, 4.82, 0.13, POST);
  corrugate(b, S, low, ROOF - 0.2, [[1.5, 10.25, 0, 4.85], [12.4, S.len, 0, 4.05], ...[MAIN, STRIP].map(r => [0.2, S.len, r[0] - 0.12, r[0] + r[1]])]);
  // the bridge side
  const e = [[0.45, 2.5, 3.1, 5.1], [5.5, 7.4, 8.05, 9.95], [10.35, 12.35, 13.05, 15], [15.35, 16.95, 17.6, 19.15]];
  strips(b, E, e, [MAIN, STRIP]); for (const r of [MAIN, STRIP]) opening(b, E, 19.75, r[0], 0.72, r[1], {depth: 0.18, edge: 0.07});
  for (const [i, t] of [[0.45, 5.05], [5.45, 9.95], [10.35, 15]].entries()) {
    faceRetailBay(b, E, t[0], t[1], [1.6, 3.85], {...gym, pavementM: 1.3}); slab(b, E.f, [0.24, 5.25, 10.15][i], 1.5, i ? 0.32 : 0.36, 2.4, 0.07, POST);
  }
  slab(b, E.f, 15.12, 1.5, 0.16, 2.4, 0.07, POST); band(b, E, 0, 15.2, 1.38, 1.5, 0.08, POST); wall(b, fr([7.975, -13.469], [8.02, 1.73]), 0.6, 1.38, DARK);
  slab(b, E.f, 12.75, 4.45, 0.24, 0.14, 0.14, DARK);
  corrugate(b, E, low, ROOF - 0.2, [[-0.1, 15.2, 0, 3.92], ...[MAIN, STRIP].map(r => [0.2, 20.2, r[0] - 0.12, r[0] + r[1]])]);
  // the names on the glass
  const name = (key: string, t: number, y: number, w: number, hex = '#f0f0ec') => storeSign(decal, key, hex, E.f, t, y, w, 0.11, 0.02);
  for (const [t, w] of [[1.45, 0.42], [4.1, 0.75], [11.35, 0.75], [14.05, 0.42]]) name('amafitness-aa', t, w > 0.5 ? 2.95 : 3.45, w);
  for (const t of [4.1, 11.35]) name('amafitness', t, 2.45, 1.45);
  for (const t of [1.45, 14.05]) name('personal-training', t, 3.05, 1.55); name('hyrox-official', 8.85, 3.45, 0.85); name('hyrox', 8.75, 3.1, 1.15); name('hyrox-gym', 9.3, 2.85, 0.5, '#d9b23a');
  // the bridge end and the water side
  corrugate(b, N1, low, ROOF - 0.2); corrugate(b, E2, low, ROOF - 0.2);
  const n = [[4.35, 6.25, 6.95, 8.9], [9.25, 11.25, 11.95, 13.85], [14.2, 15.85, 16.5, 18.2]], two = [[1.45, 0.88], [3, 0.36]];
  strips(b, N, n, [[6.45, 0.9], [7.98, 0.4]]); strips(b, N, n.slice(0, 2), two);
  for (const [r, g] of [[[6.45, 0.9], 18.2], [[7.98, 0.4], 18.2], [two[0], 13.85], [two[1], 13.85]] as [number[], number][]) slab(b, N.f, g + 0.1, r[0], 0.18, r[1], 0.07, POST);
  slab(b, N.f, 18.3, 0.75, 0.16, 0.14, 0.14, DARK);
  corrugate(b, N, low + 0.2, ROOF - 0.2, [...[[6.45, 0.9], [7.98, 0.4]].map(r => [4.1, 18.45, r[0] - 0.12, r[0] + r[1]]), ...two.map(r => [4.1, 14.05, r[0] - 0.12, r[0] + r[1]])]);
  corrugate(b, W, low, ROOF - 0.2);
  // corner trims, the roof edge and the roof
  RING.forEach((p, i) => { const q = RING[(i + 1) % RING.length], F = fr(p, q); band(b, F, -0.07, F.len + (i === 2 ? 0 : 0.07), ROOF - 0.2, ROOF + 0.08, 0.09, DARK); if (i !== 3) ledgeStrip(b, F.f, 0.05, -0.2, 0.12, ROOF, 0.08, POST); if (i !== 2) ledgeStrip(b, F.f, F.len - 0.05, -0.2, 0.12, ROOF, 0.08, POST); });
  capUp(b, RING, ROOF, 'slate');
  flushFaces(b);
}
