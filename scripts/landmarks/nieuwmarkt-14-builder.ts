import type {BuildingTools} from './cultural-builders';
import {opening, outline, rect, round, solidBox, strokeLetters, type Front, type Hole, type P2} from './masonry-front-kit';
import {hallKit} from './plain-hall-kit';
import source from './nieuwmarkt-14-footprints.json';

/**
 * Nieuwmarkt 14, on the corner of the Bloedstraat (coffee shop The Greenhouse Effect): a bell-gabled house of brown brick with a white wooden shopfront of two rows round the corner,
 * a long side wall with four storeys of windows, three small round ones and a door up a stoop, and behind it a second gabled house on a white foot, on the corner of the
 * Monnikendwarsstraat. Measured on panoramas laid flat (2019 to 2025) and the national height scan. The two sides against the neighbours are plain.
 *
 * Axes: the front looks along `u`, the Bloedstraat runs at the low end of `v`; y = 0 is the pavement of the Nieuwmarkt, the streets behind lie up to 0.65 m lower.
 */
const C = {brick: 'brick', base: 'concrete', trim: 'stone', white: 'white', glass: 'glass', door: 'bronze', iron: 'blue', roof: 'slate', sign: 'green', stoop: 'greyBrick'} as const;
const FOOT = -0.9, EAVE = 11.35, RIDGE = 14.2, MID = -1.95;
const S1: P2 = [-9.85, -3.6], S2: P2 = [-0.62, -4.16], F2: P2 = [0, 0], W1: P2 = [-13.02, 4.21], W2: P2 = [-13.17, -3.35];

export function buildNieuwmarkt14(_w: number, _d: number, tools: BuildingTools) {
  const {wall, cut, pane, sheet, plain} = hallKit(tools, source.anchorRD, [121813.645, 487329.561], 14.61, C.brick);
  /** A sash window in a white case: small panes, the meeting rail a little over the middle. */
  const sash = (f: Front, h: Hole, across = 3, up = 5) => { const y = (k: number) => h.y0 + (h.y1 - h.y0) * k / up; pane(f, h, {frame: C.white, glass: C.glass, depth: 0.12, lights: across, transoms: Array.from({length: up - 1}, (_, k) => y(k + 1)), bar: 0.05}); f.surround(h, C.white, 0.1, 0.03); solidBox(f, h.t - h.w / 2 - 0.12, h.t + h.w / 2 + 0.12, h.y0 - 0.1, h.y0 - 0.005, -0.1, 0.06, C.trim); };
  const anchor = (f: Front, t: number, y: number) => solidBox(f, t - 0.025, t + 0.025, y, y + 0.75, 0.005, 0.05, C.iron);
  /** A white coping along an open line, `w` wide, inside the line. */
  const coping = (f: Front, line: P2[], w: number, out: number) => { for (let i = 0; i + 1 < line.length; i++) { const [p, q] = [line[i], line[i + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n: P2 = [(q[1] - p[1]) / l * w, -(q[0] - p[0]) / l * w]; f.prism([[p[0] + n[0], p[1] + n[1]], [q[0] + n[0], q[1] + n[1]], q, p], -0.32, out, C.trim); } };
  /** The back of a gable that stands up over its roof. */
  const back = (f: Front, ring: P2[]) => { const g = f.sub([f.len, -0.3], [0, -0.3]); g.face(ring.map(([t, y]): P2 => [f.len - t, y]).reverse(), [], 0, C.brick); };

  // ==== Front on the square: bell gable over two storeys of two windows, the shopfront of two rows below
  const front = wall(S2, F2), L = front.len, half: P2[] = [[0, 11.65], [0.16, 11.72], [0.5, 12.1], [0.82, 12.72], [1.05, 13.4], [1.18, 14.1]];
  const head: P2[] = Array.from({length: 7}, (_, i): P2 => [L / 2 - 0.92 * Math.cos(i * Math.PI / 6), 14.1 + 0.5 * Math.sin(i * Math.PI / 6)]), line: P2[] = [...half, ...head, ...half.map(([t, y]): P2 => [L - t, y]).reverse()];
  const upper = [opening(0.5, 1.68, 6.05, 8), opening(2.38, 3.58, 6.05, 8), opening(0.52, 1.7, 8.6, 10.4), opening(2.4, 3.65, 8.6, 10.4)], loft = opening(1.42, 2.72, 11.42, 12.8);
  cut(front, [[0, 5.3], [L, 5.3], ...line.slice().reverse()], [...upper, loft]); upper.forEach(h => sash(front, h)); back(front, [[0, 11], [L, 11], ...line.slice().reverse()]);
  pane(front, loft, {frame: C.white, glass: C.glass, depth: 0.12, lights: 2, transoms: [12.1], bar: 0.1}); front.surround(loft, C.white, 0.12, 0.03); solidBox(front, 1.5, 2.64, 11.48, 12.05, -0.1, -0.03, C.white);
  coping(front, line, 0.13, 0.08); for (const t of [0.12, L - 0.12]) front.prism(outline(round(t, 0.5, 11.5, 12)), -0.3, 0.12, C.trim); solidBox(front, L / 2 - 0.09, L / 2 + 0.09, 13.72, 13.92, -0.2, 0.95, C.trim);
  for (const y of [8.1, 5.75]) anchor(front, 2.03, y); solidBox(front, 1.7, 2.35, 5.66, 5.98, 0, 0.08, C.trim);
  const rowUp = [opening(0.24, 0.98, 3.5, 4.9), opening(1.5, 2.26, 3.5, 4.9), opening(2.78, 3.54, 3.5, 4.9)], shop = [opening(1.34, 2.38, 1, 2.85), opening(2.6, 3.66, 1, 2.85)], entry = opening(0.12, 0.86, 0.04, 2.8), hatch = opening(2.55, 3.55, 0.02, 0.46);
  cut(front, rect(0, L, FOOT, 5.3), [...rowUp, ...shop, entry, hatch], C.base); rowUp.forEach(h => pane(front, h, {frame: C.white, glass: C.glass, depth: 0.12, lights: 2, transoms: [4.45], bar: 0.06}));
  shop.forEach(h => pane(front, h, {frame: C.white, glass: C.glass, depth: 0.14, lights: 3, transoms: [1.45, 1.95, 2.4], bar: 0.05})); front.face(outline(hatch), [], -0.2, C.door); front.face(outline(entry), [], -0.2, C.white);
  solidBox(front, 0.24, 0.74, 1.5, 2.2, -0.21, -0.15, C.glass); solidBox(front, 0.24, 0.74, 2.38, 2.72, -0.21, -0.15, C.glass); solidBox(front, 0.475, 0.505, 1.5, 2.2, -0.155, -0.125, C.white); solidBox(front, 0.24, 0.74, 1.84, 1.87, -0.155, -0.12, C.white); solidBox(front, 0.2, 0.78, 0.2, 1.3, -0.21, -0.17, C.trim);
  for (const t of [0.02, 1.08, 2.36, 3.64]) solidBox(front, t, t + 0.3, 3.35, 4.98, 0, 0.09, C.trim); for (const t of [0.93, 3.78]) solidBox(front, t, t + 0.3, 0, 2.95, 0, 0.09, C.trim); solidBox(front, 1.3, 3.72, 0.8, 0.93, 0, 0.1, C.trim);
  strokeLetters(front, 'COFFEESHOP THE GREENHOUSE EFFECT', L / 2, 3.46, 0.1, 0.18, C.sign, 3.9, 0.035, 0.05);
  solidBox(front, 1.25, 4.05, 2.98, 3.1, 0.1, 0.55, C.iron); // the awning, rolled up

  // ==== Side on the Bloedstraat
  const side = wall(S1, S2), W = side.len, tall: Hole[] = [];
  for (const [a, z] of [[0.68, 2.0], [2.86, 4.14]]) for (const [y0, y1] of [[1.4, 2.8], [3.8, 5.45], [6.6, 8.2], [9.2, 10.75]]) tall.push(opening(a, z, y0, y1));
  const lone = opening(7.12, 8.5, 6.6, 8.2), corner = opening(7.85, 8.92, 1, 2.85), gate = opening(5.75, 6.45, 1.02, 3.45), eyes = [4.85, 7.7, 10.35].map(y => round(5.3, 0.3, y - 0.15, y + 0.15));
  cut(side, rect(0, W, FOOT, EAVE), [...tall, lone, corner, gate, ...eyes]); [...tall, lone].forEach(h => sash(side, h, 3, 4)); eyes.forEach(h => side.face(outline(h), [], -0.18, C.glass));
  side.slab(rect(7.5, W, FOOT, 3), 0, 0.05, C.base, [outline(corner)]); pane(side, corner, {frame: C.white, glass: C.glass, depth: 0.14, lights: 3, transoms: [1.45, 1.95, 2.4], bar: 0.05}); for (const t of [7.52, W - 0.26]) solidBox(side, t, t + 0.24, 0, 2.95, 0.05, 0.13, C.trim);
  side.slab(rect(W - 0.32, W, 3, 5.3), 0, 0.05, C.base);
  for (const [f, t0, t1] of [[front, -0.16, L], [side, 7.4, W + 0.16]] as [Front, number, number][]) { solidBox(f, t0, t1, 2.95, 3.12, -0.05, 0.14, C.trim); solidBox(f, t0, t1, 3.12, 3.32, -0.05, 0.26, C.trim); }
  for (const [f, t0, t1] of [[front, -0.16, L], [side, W - 0.4, W + 0.16]] as [Front, number, number][]) { solidBox(f, t0, t1, 4.98, 5.25, -0.05, 0.14, C.trim); solidBox(f, t0, t1, 5.25, 5.45, -0.05, 0.3, C.trim); }
  side.face(outline(gate), [], -0.16, C.door); side.surround(gate, C.trim, 0.15, 0.06); solidBox(side, 5.5, 6.7, 3.6, 3.78, 0, 0.18, C.trim); solidBox(side, 5.9, 6.3, 3.02, 3.38, -0.18, -0.12, C.glass);
  solidBox(side, 0, 5.4, 0.72, 0.86, 0, 0.05, C.trim); for (const [t, y] of [[2.4, 8.15], [2.4, 5.5], [2.4, 2.95], [4.6, 5.5], [4.6, 2.95], [0.25, 8.15], [0.25, 5.5], [8.9, 5.9]]) anchor(side, t, y);
  // the stoop: a brick block with a landing, five steps down to the square and an iron railing
  solidBox(side, 5.4, 6.75, FOOT, 1, 0, 1.05, C.stoop); for (let i = 1; i < 5; i++) solidBox(side, 6.75 + (i - 1) * 0.27, 6.75 + i * 0.27, FOOT, 1 - i * 0.2, 0, 1.05, C.stoop); solidBox(side, 5.36, 6.79, 1, 1.06, 0, 1.09, C.trim);
  for (const t of [5.45, 6.1, 6.7]) solidBox(side, t, t + 0.04, 1.06, 1.95, 0.98, 1.02, C.iron); solidBox(side, 5.45, 6.74, 1.92, 1.97, 0.97, 1.03, C.iron);

  // ==== The house behind, on the corner of the Monnikendwarsstraat
  const rear = wall(W2, S1), R = rear.len, top = 13.7, gable: P2[] = [[0, 11.7], [R / 2 - 0.2, top], [R / 2 + 0.2, top], [R, 11.7]], ring: P2[] = gable.slice().reverse();
  const small = [opening(0.3, 1.4, 6.4, 8.35), opening(1.85, 2.98, 6.4, 8.35), opening(0.3, 1.4, 9.4, 10.85), opening(1.85, 2.98, 9.4, 10.85)], hoist = opening(R / 2 - 0.38, R / 2 + 0.38, 11.4, 12.25), low = [opening(1.05, 2.22, 1.6, 3.25), opening(1.05, 2.22, 3.95, 4.9)], cellar = opening(0.7, 2.05, FOOT + 0.1, 0.95);
  cut(rear, [[0, 5.4], [R, 5.4], ...ring], [...small, hoist]); small.forEach(h => sash(rear, h, 3, 4)); sash(rear, hoist, 2, 3); back(rear, [[0, 10.8], [R, 10.8], ...ring]); coping(rear, gable, 0.12, 0.06);
  cut(rear, rect(0, R, FOOT, 5.4), [...low, cellar], C.base); low.forEach((h, i) => sash(rear, h, 3, i ? 2 : 4)); rear.face(outline(cellar), [], -0.2, C.door); solidBox(rear, -0.1, R, 5.3, 5.58, -0.05, 0.14, C.trim);
  const west = wall(W1, W2), V = west.len, two = [opening(2, 3.3, 6.5, 8), opening(2, 3.3, 9.2, 10.6)], slit = opening(3.5, 4.1, 3.6, 5);
  cut(west, rect(0, V, 5.4, EAVE), two); two.forEach(h => sash(west, h, 3, 4)); cut(west, rect(0, V, FOOT, 5.4), [slit], C.base); sash(west, slit, 2, 4); solidBox(west, 0, V + 0.1, 5.3, 5.5, -0.05, 0.1, C.trim);

  // ==== Roofs, and the plain sides against the neighbours
  const RU = -11.6, E1: P2 = [-9.85, 0], N1: P2 = [-9.11, 4.21];
  sheet([[S1[0], S1[1] - 0.1], [S2[0], S2[1] - 0.1], [-0.3, MID], [S1[0], MID]], (_u, v) => v > MID - 0.1 ? RIDGE : EAVE, C.roof, [0, 3]); sheet([[S1[0], MID], [-0.3, MID], [0, 0], [S1[0], 0]], (_u, v) => v < MID + 0.1 ? RIDGE : EAVE, C.roof, [2, 3]);
  sheet([[W2[0] - 0.1, W2[1]], [RU, W2[1] - 0.12], [RU, 4.21], [W1[0] - 0.1, 4.21]], u => u > RU - 0.1 ? 12.9 : EAVE, C.roof, [2, 3]); sheet([[RU, W2[1] - 0.12], [S1[0], S1[1]], [S1[0], 4.21], [RU, 4.21]], u => u < RU + 0.1 ? 12.9 : EAVE, C.roof, [2]);
  const step = wall([S1[0], 0], S1); step.face([[0, EAVE - 0.3], [step.len, EAVE - 0.3], [step.len, EAVE], [-MID, RIDGE], [0, EAVE]], [], 0, C.brick);
  plain(F2, E1, FOOT, EAVE); plain(E1, [S1[0], 4.21], FOOT, EAVE); const north = wall([S1[0], 4.21], W1); north.face([[0, FOOT], [north.len, FOOT], [north.len, EAVE], [S1[0] - RU, 12.9], [0, EAVE]], [], 0, C.brick);
  solidBox(side, 0, W + 0.05, EAVE - 0.18, EAVE + 0.08, -0.05, 0.22, C.trim); solidBox(west, 0, V, EAVE - 0.18, EAVE + 0.08, -0.05, 0.22, C.trim);
  // the hoist dormer over the side wall
  const D = side.sub([4.75, -0.35], [5.75, -0.35]), door = opening(0.15, 0.85, 11.95, 12.85); cut(D, rect(0, 1, 11.2, 13.05), [door], C.base, 0.1); pane(D, door, {frame: C.white, glass: C.glass, depth: 0.08, lights: 2, bar: 0.06});
  for (const s of [D.sub([1, 0], [1, -1.1]), D.sub([0, -1.1], [0, 0])]) s.wall(rect(0, 1.1, 11.2, 13.05), [], C.base); solidBox(D, -0.12, 1.12, 13.03, 13.18, -1.3, 0.12, C.trim); solidBox(D, 0.42, 0.58, 13.18, 13.34, -0.8, 1.2, C.trim);
}
