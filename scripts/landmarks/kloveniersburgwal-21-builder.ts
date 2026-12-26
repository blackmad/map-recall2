import {anchor, arched, coping, doorLeaf, gableBack, span} from './canal-house-parts';
import type {BuildingTools} from './cultural-builders';
import {rect, solidBox, type Hole, type P2} from './masonry-front-kit';
import {hallKit} from './plain-hall-kit';
import source from './kloveniersburgwal-21-footprints.json';

/**
 * Kloveniersburgwal 21: a brick warehouse with a spout gable, a column of wide arched hatches with white blocks at their corners between rows of small windows, and a big arched
 * entrance between two small doors. Measured on panoramas from the water (January 2021) and the street (January 2025) laid flat, and on the national height scan.
 *
 * Axes: the front looks west at u = 0; `u` runs back from the canal, `v` to the north. y = 0 is the pavement.
 */
const C = {brick: 'brick', trim: 'stone', dark: 'dark', glass: 'glass', door: 'bronze', roof: 'slate', iron: 'blue', foot: 'greyBrick'} as const;

export function buildKloveniersburgwal21(_w: number, _d: number, tools: BuildingTools) {
  const {wall, cut, pane, plain, sheet} = hallKit(tools, source.anchorRD, [121801.229, 487195.229], 29.6, C.brick);
  const NW: P2 = [0.09, 6.32], front = wall(NW, [0, 0]), L = front.len, M = 3.04;
  const line: P2[] = [[0, 13.15], [0.85, 13.15], [1.45, 13.72], [1.95, 14.4], [2.3, 15.0], [2.3, 15.85], ...[1, 2, 3, 4, 5].map((i): P2 => [M - 0.74 * Math.cos(i * Math.PI / 6), 15.85 + 0.55 * Math.sin(i * Math.PI / 6)]), [3.78, 15.85], [3.78, 15.0], [4.13, 14.4], [4.63, 13.72], [5.1, 13.35], [5.1, 13.15], [L, 13.15]];

  // ==== The hatches in the middle and the small windows beside them
  const hatches: [number, number, number][] = [[4.5, 6.6, 0.2], [7.5, 9.45, 0.24], [10.35, 11.95, 0.24], [12.78, 13.95, 0.18]], mid = hatches.map(([a, b, r]) => arched(2.38, 3.7, a, b, r));
  const small = ([[4.95, 6.3], [8.25, 9.3], [10.95, 11.8]] as [number, number][]).flatMap(([a, b]) => [[0.55, 1.28], [4.8, 5.52]].map(([s, e]) => arched(s, e, a, b, 0.07)));
  const gate = {...arched(1.95, 4.12, 0.04, 3.62, 0.78), seg: 10} as Hole, side = [arched(0.72, 1.42, 0.3, 2.9, 0.1), arched(4.76, 5.46, 0.05, 2.9, 0.1)];
  cut(front, [[0, 0.75], [L, 0.75], ...line.slice().reverse()], [...mid, ...small, ...[gate, ...side].map(h => ({...h, y0: 0.75}))]); cut(front, rect(0, L, 0, 0.75), [span(1.95, 4.12, 0.04, 0.75), span(0.72, 1.42, 0.3, 0.75), span(4.76, 5.46, 0.05, 0.75)], C.foot); gableBack(front, line, 11.8, C.brick);
  mid.forEach((h, i) => {
    pane(front, h, {frame: C.dark, glass: C.glass, depth: 0.16, lights: 2, transoms: [h.y0 + (h.y1 - h.y0) * 0.5], bar: 0.07}); front.surround(h, C.trim, 0.08, 0.03);
    for (const s of [-1, 1]) for (const y of [h.y0 - 0.06, h.y1 - h.rise - 0.22]) solidBox(front, h.t + s * 0.83 - 0.14, h.t + s * 0.83 + 0.14, y, y + 0.22, 0, 0.05, C.trim);
    if (i < 3) for (const y of [0.62, 0.72]) solidBox(front, h.t - 0.7, h.t + 0.7, h.y0 + y, h.y0 + y + 0.03, 0.035, 0.065, C.iron); solidBox(front, h.t - 0.68, h.t + 0.68, h.y0 - 0.12, h.y0 - 0.005, -0.1, 0.04, C.dark);
  });
  small.forEach(h => { pane(front, h, {frame: C.dark, glass: C.glass, depth: 0.16, lights: 2, transoms: [h.y0 + (h.y1 - h.y0) * 0.55], bar: 0.05}); solidBox(front, h.t - h.w / 2 - 0.08, h.t + h.w / 2 + 0.08, h.y0 - 0.1, h.y0 - 0.005, -0.1, 0.07, C.iron); });

  // ==== The entrance
  pane(front, gate, {frame: C.dark, glass: C.glass, depth: 0.2, lights: 4, transoms: [0.95, 1.75], bar: 0.07}); solidBox(front, 1.97, 4.1, 2.62, 2.8, -0.21, -0.08, C.trim); solidBox(front, 1.97, 4.1, 0.06, 0.6, -0.21, -0.1, C.door); solidBox(front, 2.95, 3.12, 0.06, 2.62, -0.21, -0.09, C.door);
  const [left, right] = side; pane(front, left, {frame: C.dark, glass: C.glass, depth: 0.18, lights: 1, transoms: [2.6], bar: 0.07}); solidBox(front, 0.66, 1.48, 2.06, 2.2, -0.19, 0.03, C.trim); doorLeaf(front, right, 0.18, C.door, C.dark); solidBox(front, 4.7, 5.52, 2.06, 2.2, -0.19, 0.03, C.trim); solidBox(front, 4.84, 5.38, 2.28, 2.76, -0.19, -0.11, C.glass);
  for (const y of [3.75, 7.05, 9.85]) for (const t of [0.3, 1.75, 4.35, 5.98]) anchor(front, t, y, C.iron, 0.7);
  coping(front, line, 0.1, 0.05, C.iron); solidBox(front, M - 0.09, M + 0.09, 15.1, 15.32, -0.2, 1.4, C.trim);

  // ==== The long house behind, and the cross roof at its end
  const E = 12.1, R = 15.1, H = 18.7, X = 16.3, top = 15.75, side0 = 0.06, n = 6.26, back = (v: number) => 22.58 - 0.1 * v;
  sheet([[0.28, 0], [X, side0], [H, M + 0.05], [0.28, M + 0.2]], (_u, v) => v > 1 ? R : E, C.roof, [0]); sheet([[0.28, M + 0.2], [H, M + 0.05], [X, n], [0.28, 6.32]], (_u, v) => v < 4 ? R : E, C.roof, [2]);
  sheet([[X, side0], [H, side0], [H, n], [X, n]], u => u > 17 ? top : E, C.roof, [0, 2]); sheet([[H, side0], [back(0), 0.09], [back(6.2), 6.2], [H, n]], u => u < 19 ? top : E, C.roof, [0, 1, 2]);
  plain([0, 0], [X, side0], 0, E); plain([X, n], NW, 0, E); { // the yard side, seen on no photo: two windows a floor, as an assumption
    const f = wall([back(0), 0.09], [back(6.2), 6.2]), hs = [[1, 2.8], [4.3, 6.1], [7.6, 9.3]].flatMap(([a, b]) => [1.6, f.len - 1.6].map(t => span(t - 0.55, t + 0.55, a, b))); cut(f, rect(0, f.len, 0, E - 0.05), hs); hs.forEach(h => pane(f, h, {frame: C.trim, glass: C.glass, depth: 0.12, lights: 1, transoms: [(h.y0 + h.y1) / 2], bar: 0.08})); }
  for (const [p, q, a] of [[[X, side0], [back(0), 0.09], H - X], [[back(6.2), 6.2], [X, n], back(6.2) - H]] as [P2, P2, number][]) { const f = wall(p, q); f.face([[0, 0], [f.len, 0], [f.len, E - 0.03], [a, top - 0.04], [0, E - 0.03]], [], 0, C.brick); }
}
