/**
 * Beurs van Berlage, the side on the Oudebrugsteeg: the corner block of the Beursplein, the low café wing with its pierced parapet and
 * the tower on the Damrak corner. Read from Gemeente Amsterdam panoramas (CC BY 4.0) b_20250108_1349_Track28_Sphere_00050, _00055 and
 * _00057 (2025-01-08) laid flat. The mapped parts stand 0.7 m behind the outline here; the mapping filled that gap with a 14 m strip that
 * hid how low the wing is, so the walls are drawn on the outline and the strip goes.
 */
import type {BuildingTools} from './cultural-builders';
import {Front, round, type Hole, type P2} from './masonry-front-kit';

const CORNER: P2 = [66.49, -27.23], WING: P2 = [45.1, -43.55], DAMRAK: P2 = [25.78, -57.92];
/** How far the wall reaches back to the mapped parts. */
const BACK = 0.95;

/** Does this stretch of the outline (or strip) lie along the Oudebrugsteeg? */
export const onNorthSide = (p: number[], q: number[]) => [p, q].every(v => {
  const l = Math.hypot(DAMRAK[0] - CORNER[0], DAMRAK[1] - CORNER[1]), dx = (DAMRAK[0] - CORNER[0]) / l, dz = (DAMRAK[1] - CORNER[1]) / l, x = v[0] - CORNER[0], z = v[1] - CORNER[1], t = x * dx + z * dz;
  return t > -0.3 && t < l + 0.3 && Math.abs(x * dz - z * dx) < 1;
});

export function buildBeursNorth(b: BuildingTools) {
  const lights = (f: Front, h: Hole, n: number, transom?: number) => { f.glaze(h, {frame: 'stone', depth: 0.3, bar: 0.12, lights: n, transoms: transom ? [transom] : []}); f.surround(h, 'stone', 0.22, 0.05); };
  const wall = (f: Front, ring: P2[], holes: Hole[]) => { f.wall(ring, holes, 'brick', 0, 0.3); f.rim(ring, -BACK, 0, 'brick', false, (p, q) => p[1] === 0 && q[1] === 0);
    // closed at the back, inside the mapped parts
    new Front(b, [f.at(f.len, 0)[0], f.at(f.len, 0)[1]], [f.at(0, 0)[0], f.at(0, 0)[1]]).face(ring.map(([t, y]) => [f.len - t, y] as P2).reverse(), [], BACK, 'brick'); };
  const win = (t: number, w: number, y0: number, y1: number): Hole => ({t, w, y0, y1});
  const porch = (f: Front, h: Hole) => { f.glaze({...h, y0: h.y0}, {frame: 'dark', glass: 'dark', depth: 0.3, lights: 2}); f.surround(h, 'stone', 0.28, 0.06); };
  const cellar = (f: Front, ts: number[]) => ts.forEach(t => { f.box(t - 0.75, t + 0.75, 0.3, 1.15, 0, 0.05, 'stone'); f.box(t - 0.5, t + 0.5, 0.38, 0.85, 0.05, 0.11, 'red'); });

  // --- the corner block: 19 m on the corner, 15 m between, 25 m where the great hall's stair rises -------------------------------------------
  {
    const f = new Front(b, CORNER, WING), L = f.len, big = [win(9.2, 6.1, 2, 5), win(17.05, 3.5, 2, 5), win(9.2, 6.1, 7, 9.1), win(17.05, 3.5, 7, 10.9)], mid = win(9.25, 3.3, 9.7, 11);
    const small = [0.7, 1.8, 2.9, 6.9, 8, 10.6, 11.7, 16.4, 17.5, 22.7].map(t => win(t, 0.72, 12.4, 13.8)), loggia = [0.98, 2.62].map(t => round(t, 1.15, 7, 9.4)), gate = round(2.1, 3.7, 0.1, 4.5), door = round(21.8, 1.9, 0.1, 4);
    wall(f, [[0, 0], [L, 0], [L, 25], [20.6, 25], [20.6, 15], [5.4, 15], [5.4, 19], [0, 19]], [...big, mid, ...small, ...loggia, gate, door]);
    lights(f, big[0], 5, 4.05); lights(f, big[1], 3, 4.05); lights(f, big[2], 5); lights(f, big[3], 3, 9.6); lights(f, mid, 3);
    small.forEach(h => f.glaze(h, {frame: 'stone', depth: 0.3, lights: 1})); loggia.forEach(h => { f.glaze(h, {frame: 'stone', glass: 'dark', depth: 0.3, lights: 1}); f.surround(h, 'stone', 0.14, 0.05); });
    porch(f, gate); porch(f, door); cellar(f, [6.9, 8.6, 11.5, 16, 18]);
    f.box(5.4, 20.6, 14.7, 15.05, 0, 0.16, 'stone'); f.box(0, 5.4, 18.7, 19.05, 0, 0.16, 'stone');
  }
  // --- the low café wing and the tower --------------------------------------------------------------------------------------------------------
  {
    const f = new Front(b, WING, DAMRAK), L = f.len, T = 16.3, top = 7.6, cafe = win(5.96, 11, 2.3, 5.4), side = win(14.06, 0.8, 3.9, 5.4), low = round(5.96, 0.95, 0.05, 1.95), gate = round(20.1, 4.2, 0.1, 5.3);
    const high = [-1.13, 0, 1.13].flatMap(o => [win(19.4 + o, 0.9, 7.6, 11.1), win(19.4 + o, 0.9, 13.2, 14.7), win(19.4 + o * 1.18, 0.55, 17.2, 18.4)]), pierced = Array.from({length: 17}, (_, i) => round(0.9 + i * 0.93, 0.42, 6.75, 7.3));
    wall(f, [[0, 0], [L, 0], [L, 19], [T, 19], [T, top], [0, top]], [cafe, side, low, gate, ...high]);
    lights(f, cafe, 9); lights(f, side, 1); porch(f, low); porch(f, gate); high.forEach(h => { f.glaze(h, {frame: 'stone', depth: 0.3, lights: 1}); });
    for (const y of [7.4, 13]) f.box(17.6, 21.2, y, y + 0.2, 0, 0.1, 'stone');
    for (const h of pierced) f.slab([[h.t - 0.2, 6.75], [h.t + 0.2, 6.75], [h.t + 0.2, 7.1], [h.t, 7.3], [h.t - 0.2, 7.1]], 0, 0.05, 'slate');
    f.box(0, T, top, top + 0.16, -0.4, 0.12, 'stone'); f.box(0, T, 6.45, 6.6, 0, 0.1, 'stone'); f.box(T, L, 18.7, 19.05, 0, 0.16, 'stone'); cellar(f, [1.6, 8.8, 10.4, 14.4]);
  }
}
