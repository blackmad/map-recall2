import {anchor, coping, doorLeaf, gableBack, railing, span} from './canal-house-parts';
import type {BuildingTools} from './cultural-builders';
import {outline, rect, round, solidBox, type Hole, type P2} from './masonry-front-kit';
import {hallKit} from './plain-hall-kit';
import source from './kloveniersburgwal-17-footprints.json';

/**
 * Kloveniersburgwal 17: a narrow brick canal house with a raised neck gable under a curved pediment, white carved wings and two small oval windows; below a white cornice the tall
 * shop windows with pilasters round the door, and a white basement. Measured on panoramas from the water (2020, 2021) and the street (January 2025) laid flat, and the height scan.
 *
 * Axes: the front looks west at u = 0; `u` runs back from the canal, `v` to the north. y = 0 is the pavement.
 */
const C = {brick: 'brick', base: 'concrete', trim: 'stone', dark: 'dark', glass: 'glass', door: 'bronze', roof: 'slate', iron: 'blue'} as const;

export function buildKloveniersburgwal17(_w: number, _d: number, tools: BuildingTools) {
  const {wall, cut, pane, plain, flat, sheet} = hallKit(tools, source.anchorRD, [121807.674, 487206.079], 29.91, C.brick);
  const NW: P2 = [-0.06, 5.06], SW: P2 = [0, 0], front = wall(NW, SW), L = front.len, M = L / 2;
  const sash = (h: Hole, bars: number[], n = 1) => { pane(front, h, {frame: C.dark, glass: C.glass, depth: 0.14, lights: n, transoms: bars, bar: 0.07}); front.surround(h, C.trim, 0.11, 0.035); solidBox(front, h.t - h.w / 2 - 0.13, h.t + h.w / 2 + 0.13, h.y0 - 0.1, h.y0 - 0.005, -0.1, 0.07, C.trim); };

  // ==== Gable: shoulders, a straight neck, a curved pediment
  const n0 = 1, n1 = L - 1, wide = 1.6, crown = Array.from({length: 9}, (_, i): P2 => { const x = -wide + 2 * wide * i / 8; return [M + x, 17.95 + 1.0 * (1 - (x / wide) ** 2)]; });
  const line: P2[] = [[0, 15], [n0, 15], [n0, 17.95], [n1, 17.95], [n1, 15], [L, 15]];
  const row2 = [span(0.42, 1.46, 7.1, 9.2), span(1.95, 3, 7.1, 9.2), span(3.48, 4.54, 7.1, 9.2)], c3 = span(1.75, 3.15, 9.75, 11.87), s3 = [span(0.45, 1.12, 10.35, 11.8), span(3.8, 4.45, 10.35, 11.8)], c4 = span(1.75, 3.15, 12.55, 14.45), eyes = [0.72, L - 0.76].map(t => round(t, 0.36, 13.05, 13.72)), loft = span(1.96, 2.86, 15.52, 16.55);
  cut(front, [[0, 6.6], [L, 6.6], ...line.slice().reverse()], [...row2, c3, ...s3, c4, ...eyes, loft]); gableBack(front, line, 13, C.brick);
  row2.forEach(h => sash(h, [8.55])); s3.forEach(h => sash(h, [])); for (const h of [c3, c4]) { sash(h, [], 2); railing(front, h, 0.85, C.iron, 8); } sash(loft, []);
  for (const h of eyes) { front.face(outline(h), [], -0.12, C.glass); front.surround(h, C.trim, 0.17, 0.08); solidBox(front, h.t - 0.2, h.t + 0.2, 13.86, 13.98, 0, 0.1, C.trim); solidBox(front, h.t - 0.2, h.t + 0.2, 12.76, 12.88, 0, 0.1, C.trim); }
  // white wings beside the neck, garlands on it
  for (const s of [-1, 1]) {
    const at = (d: number, y: number): P2 => [M + s * d, y], e = M - n0, q = [at(e, 15.12), at(M, 15.12), at(M, 15.45), at(M - 0.28, 15.62), at(M - 0.5, 16), at(e + 0.16, 16.75), at(e, 17)]; front.prism(s > 0 ? q : q.slice().reverse(), -0.35, 0.05, C.trim);
    solidBox(front, s < 0 ? -0.05 : n1 - 0.02, s < 0 ? n0 + 0.02 : L + 0.05, 14.98, 15.14, -0.37, 0.12, C.trim);
    for (let i = 0; i < 5; i++) solidBox(front, M + s * 1.12 - 0.08, M + s * 1.12 + 0.08, 15.7 + i * 0.4, 15.98 + i * 0.4, 0, 0.09, C.trim);
  }
  front.prism([[M - wide, 17.95], [M + wide, 17.95], ...crown.slice(1, -1).reverse()], -0.27, 0.03, C.brick); coping(front, crown, 0.26, 0.24, C.trim); solidBox(front, M - wide - 0.05, M + wide + 0.05, 17.72, 17.99, -0.36, 0.2, C.trim);
  solidBox(front, M - 0.45, M + 0.45, 15.12, 15.3, 0, 0.07, C.trim); solidBox(front, M - 0.08, M + 0.08, 17.1, 17.28, -0.2, 1.1, C.trim);
  for (const [t, y] of [[0.12, 10.9], [4.95, 10.9]]) anchor(front, t, y, C.iron);

  // ==== The shop storey under its white cornice, and the basement
  const tall = [span(0.62, 1.64, 2.42, 5.82), span(2.08, 3.12, 2.42, 5.82), span(3.7, 4.62, 2.98, 5.75)], door = span(3.72, 4.62, 0.05, 2.2), hatch = span(1.68, 2.36, 0.03, 1.42);
  cut(front, rect(0, L, 2.2, 6.6), tall); tall.forEach((h, i) => sash(h, i === 2 ? [4.1] : [4.2])); cut(front, rect(0, L, 0, 2.2), [door, hatch], C.base); doorLeaf(front, door, 0.2, C.door, C.dark); doorLeaf(front, hatch, 0.14, C.door, C.dark);
  solidBox(front, 3.36, 4.98, 2.2, 2.62, -0.05, 0.16, C.trim); solidBox(front, 3.3, 5.04, 2.62, 2.78, -0.05, 0.26, C.trim);
  for (const [a, z] of [[3.34, 3.6], [4.74, 5]]) { solidBox(front, a, z, 0, 2.2, 0, 0.12, C.trim); solidBox(front, a, z, 2.78, 5.95, 0, 0.12, C.trim); solidBox(front, a - 0.03, z + 0.03, 5.6, 6.35, 0, 0.24, C.trim); }
  solidBox(front, -0.02, L + 0.02, 5.95, 6.42, -0.05, 0.1, C.trim); solidBox(front, -0.04, L + 0.04, 6.42, 6.64, -0.05, 0.34, C.trim); solidBox(front, 0, 3.3, 2.16, 2.3, -0.05, 0.1, C.trim);
  for (const [a, z] of [[0.6, 1.58], [2.46, 3.14]]) { front.slab(rect(a, z, 0.45, 1.38), 0, 0.04, C.trim); for (let i = 0; i < 4; i++) solidBox(front, a + 0.06, z - 0.06, 0.58 + i * 0.2, 0.62 + i * 0.2, 0.03, 0.055, C.dark); }

  // ==== Behind the front: the house with its steep roof, a low link and the house at the back
  const v0 = 0, v1 = 5.06, mid = 2.5, A = 11.6, X = 14.8, Z = 20.7, R = 17.4, EAVE = 13.2;
  sheet([[0.28, v0], [A, v0], [A, mid], [0.28, mid]], (_u, v) => v > 1 ? R : EAVE, C.roof, [0, 1]); sheet([[0.28, mid], [A, mid], [A, v1 + 0.03], [0.28, v1]], (_u, v) => v < 3 ? R : EAVE, C.roof, [1, 2]);
  plain(SW, [A, v0], 0, EAVE - 0.05); plain([A, v1 + 0.03], NW, 0, EAVE - 0.05); const end = wall([A, v0], [A, v1 + 0.03]); end.face([[0, 0], [end.len, 0], [end.len, EAVE - 0.03], [mid, R - 0.04], [0, EAVE - 0.03]], [], 0, C.brick);
  /** The yard side, seen on no photo: two sash windows a floor, as an assumption. */
  const rearWindows = (p: P2, q: P2) => { const f = wall(p, q), hs = [[1, 2.7], [4.1, 5.9], [7.2, 8.9]].flatMap(([a, b]) => [1.35, f.len - 1.35].map(t => span(t - 0.5, t + 0.5, a, b))); cut(f, rect(0, f.len, 0, 11.55), hs); hs.forEach(h => pane(f, h, {frame: C.trim, glass: C.glass, depth: 0.12, lights: 1, transoms: [(h.y0 + h.y1) / 2], bar: 0.08})); };
  const link: P2[] = [[A, v0], [X, v0], [X, 5.15], [A, v1 + 0.03]]; plain(link[0], link[1], 0, 10.2); plain(link[2], link[3], 0, 10.2); flat(link, 10.32, 0.14, C.trim, C.roof, [1, 3], 0.03);
  const r: P2[] = [[X, v0], [Z + 0.29, v0], [20.33, 5.23], [X, 5.15]], H = 18.3, low = 11.6; rearWindows(r[1], r[2]); plain(r[3], r[0], 0, low - 0.05);
  for (const [p, q, a] of [[r[0], r[1], X], [r[2], r[3], 20.33]] as [P2, P2, number][]) { const f = wall(p, q); f.face([[0, 0], [f.len, 0], [f.len, low - 0.03], [Math.abs(H - a), 15.36], [0, low - 0.03]], [], 0, C.brick); }
  sheet([[X, v0], [H, v0], [H, 5.2], [X, 5.15]], u => u > 17 ? 15.4 : low, C.roof, [0, 2, 3]); sheet([[H, v0], [Z + 0.29, v0], [20.33, 5.23], [H, 5.2]], u => u < 19 ? 15.4 : low, C.roof, [0, 1, 2]);
}
