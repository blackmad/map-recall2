/**
 * The long brick block on the south side of the Zeeburgerdijk, numbers 420 to 524 (pand 0363100012243265, BAG 2016): 96 m in one front,
 * four storeys of homes over a darker ground floor, six stacks of white bay windows joined in pairs by a brick canopy, narrow piers
 * beside the stairs, oak doors and shop windows.
 *
 * Plan and roof heights: BAG and 3DBAG. The front was laid flat over its whole length from the city panoramas of 11 December 2018
 * (CC BY 4.0, bare trees) and compared with recording_2025-06-16_08-26-12_00872, _00879 and _00886. The courtyard side has no public
 * photograph: it gets the front's plain windows.
 */
import type {BuildingTools} from './cultural-builders';
import {sunk} from './plain-front-kit';
import {face, flushFaces, opening, planFrame, resetFaces, slab, type Face, type P2} from './modern-front-kit';

const L = 96.4, TOP = 16.55, ROWS = [4.72, 7.57, 10.42, 13.27], BAY = 0.65;
/** Bays from the viewer's left; every pair carries one canopy. */
const BAYS: [number, number][] = [[5.3, 8.95], [23.7, 27.35], [37.1, 40.85], [55.5, 59.2], [69.1, 72.8], [87.65, 91.3]];
const DOUBLES = [1.85, 4.35, 10.1, 22.65, 28.5, 31.0, 33.7, 36.2, 42.1, 54.6, 60.4, 62.9, 65.75, 68.25, 74, 86.5, 92.3, 94.85];
const STAIRS = [13.9, 17.3, 47.4, 50.9, 77.65, 81.25], PIERS = [13.0, 14.75, 16.4, 18.1, 46.5, 48.3, 50.1, 51.9, 76.7, 78.5, 80.2, 82.1];

export function buildZeeburgerdijkHoekblok(tools: BuildingTools) {
  // the photo's grid starts 0.42 m under the pavement
  const b = sunk(tools, 0.42);
  const G = planFrame([51.5, -1.5], [-1, 0], [0, 1]), D = 12.4, BACK = 20.1;
  const sash = (F: Face, t: number, y: number, w: number, h: number, colsAt?: number[], cols = 1) => opening(b, F, t, y, w, h, {depth: 0.13, frame: 'frame', edge: 0.1, bar: 0.1, cols, ...(colsAt ? {colsAt} : {}), sill: 'stone'});
  resetFaces();
  const R: P2[] = [[0, 0], [L, 0], [L, D], [0, D]], [F, , B] = R.map((p, i) => face(G.fr(p, R[(i + 1) % 4]), i ? 0 : 3.4, TOP, 'brick'));
  const S = face(G.fr(R[0], R[1]), 0, 3.4, 'greyBrick');
  for (const y of ROWS) {
    for (const t of DOUBLES) sash(F, t, y, 1.35, 1.5, [t % 2 > 1 ? 0.55 : 0.8]);
    for (const t of STAIRS) sash(F, t, y + 0.05, 0.92, 1.3);
    for (let t = 2.4; t < L - 1.5; t += 4.15) sash(B, t, y, 1.8, 1.5, [0.9]);
  }

  // ground floor
  const oak = (t: number, y: number, w: number, h: number, cols = 1, bars: number[] = []) => opening(b, S, t, y, w, h, {depth: 0.18, frame: 'ochre', edge: 0.12, bar: 0.1, cols, bars});
  const door = (t: number, w: number, c: 'bronze' | 'ochre') => opening(b, S, t, 0.46, w, 2.55, {depth: 0.16, frame: c, back: c, edge: 0.07});
  opening(b, S, 3.15, 0.5, 3.8, 2.5, {depth: 0.5, frame: 'bronze', back: 'dark', edge: 0.08, bar: 0.05, cols: 12});
  for (const t of [7.25, 25.45, 34.05, 39.1, 57.45, 71.1, 89.6]) oak(t, 0.95, 1.8, 2.05);
  for (const t of [17.35, 47.4, 81.2]) oak(t, 0.9, 0.9, 2.15);
  for (const t of [21.65, 42.95, 85.55]) { oak(t, 0.5, 2.1, 2.5, 2, [2.0]); }
  for (const t of [10.2, 55.0 - 0.35, 92.95]) door(t, 1.15, 'bronze');
  for (const [d, w] of [[29.25, 30.75], [35.6, 0], [61.05, 62.45], [67.65, 66.2]]) { door(d, 0.95, 'ochre'); if (w) oak(w, 0.7, 1.45, 2.3); }
  flushFaces(b);
  G.capUp(b, R, TOP, 'slate'); G.capDown(b, R, 0, 'brick');
  // grey stone foot between the doors
  const doors = [3.15, 21.65, 42.95, 85.55, 10.2, 54.65, 92.95, 29.25, 35.6, 61.05, 67.65].map(t => [t, t === 3.15 ? 1.95 : t === 21.65 || t === 42.95 || t === 85.55 ? 1.1 : 0.62]).sort((p, q) => p[0] - q[0]);
  let at = 0;
  for (const [t, half] of [...doors, [L + 1, 1]]) { const z = Math.min(L, t - half); if (z - at > 0.2) slab(b, S.f, (at + z) / 2, 0, z - at, 0.68, 0.05, 'concrete'); at = t + half; }

  // bays, the canopy between each pair, and the piers beside the stairs
  for (const [t0, t1] of BAYS) {
    resetFaces();
    const q: P2[] = [[t0, -BAY], [t1, -BAY], [t1, 0], [t0, 0]], [f, e, , w] = q.map((p, i) => face(G.fr(p, q[(i + 1) % 4]), 3.42, 17.25, 'brick'));
    for (const y of ROWS) {
      opening(b, f, f.len / 2, y - 0.02, f.len - 0.16, 1.62, {depth: 0.1, frame: 'frame', edge: 0.1, bar: 0.11, cols: 4, sill: 'stone'});
      for (const s of [e, w]) opening(b, s, BAY / 2, y - 0.02, BAY - 0.14, 1.62, {depth: 0.08, frame: 'frame', edge: 0.08});
    }
    flushFaces(b);
    G.capDown(b, q, 3.42, 'brick'); G.capUp(b, q, 17.25, 'slate');
    G.prism(b, [[t0, 0.02], [t1, 0.02], [t1, 2.6], [t0, 2.6]], TOP - 0.05, 17.25, 'brick', 'slate');
  }
  for (const i of [0, 2, 4]) { const a = BAYS[i][1], z = BAYS[i + 1][0]; G.prism(b, [[a, -BAY + 0.02], [z, -BAY + 0.02], [z, 0], [a, 0]], 3.42, 4.6, 'brick', 'stone'); }
  for (const t of PIERS) slab(b, F.f, t, 4.62, 0.6, 12.55, 0.24, 'brick', -0.02);
  // roof edge between the bays; wall lamps are left to the street
  const cuts = [0, ...BAYS.flat(), L];
  for (let i = 0; i < cuts.length; i += 2) slab(b, F.f, (cuts[i] + cuts[i + 1]) / 2, TOP - 0.04, cuts[i + 1] - cuts[i], 0.1, 0.1, 'stone', -0.05);

  // the low deck of the courtyard
  G.prism(b, [[0, D], [L - 2.1, D], [L - 2.1, BACK], [0, BACK]], 0, 4.2, 'greyBrick', 'slate');
}
