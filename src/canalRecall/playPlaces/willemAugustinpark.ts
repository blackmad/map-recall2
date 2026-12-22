// The four mesh houses of the Willem Augustinpark: tin houses hung on ropes and chains between eighteen leaning poles, on
// a black rubber terrace with a concrete wall and steps down to the street.
//
// How it was read (+x east, +y north, z over the rubber): feet and heads of the poles and the corners of the houses, in one
// fit over fifteen panoramas of 18 and 25 September 2024 and 2 July 2025 (mean error 0.15 degrees, 2 to 4 cm). Each house is
// one rigid gabled box, turned and tilted until its corners met the photos; the four came out the same size.
import { IconSoup, type V } from '../streetIcons/soup';
import type { PlayPlace } from './types';

export const WOOD = '#a79a89', WOOD_DARK = '#94877a', STEEL = '#aab3b6', ROPE = '#262a2c', CHAIN = '#8f979a', RUBBER = '#3f4246';
const WALL = '#a9a698', WALL_TOP = '#c4c1b3', STEP = '#b7b4a6';
/** The game's ground falls evenly here, from the path to the street; the rubber lies level, this far over it at the middle. */
export const LIFT = 0.16;

/** Foot and head of each square pole. */
export const POLES: [V, V][] = [
  [[-2.92, 1.72, 0], [-3.05, 2.19, 5.14]], [[-3.22, 0.19, 0], [-2.35, 0.63, 6.4]],
  [[2.4, 0.32, 0], [1.64, 0.82, 5.67]], [[0.88, -1.77, 0.06], [0.89, -0.79, 5.56]], [[2.38, -2.16, 0.16], [1.92, -1.75, 5.47]],
  [[4.59, 0.24, 0], [4.97, 0.23, 5.76]], [[6.7, -1.66, 0.21], [7.48, -0.79, 4.96]], [[4.97, -2.39, 0.27], [4.32, -2.15, 4.72]],
  [[6.62, -3.01, 0.17], [7.19, -2.29, 4.79]], [[8.71, -2.72, 0], [10.25, -3.29, 5.76]], [[9.2, -4.6, 0.05], [8.84, -3.6, 5.6]],
  [[10.56, -2.86, 0], [10.58, -2.84, 2.13]],
  [[-5.6, 1.97, 0.22], [-5.05, 0.85, 6.5]], [[-6.27, 0.5, 0.17], [-6.13, 0.57, 6.47]], [[-6.25, 2.97, 0.17], [-7.35, 3.63, 6.5]], [[-7.41, 1.49, 0.14], [-8.1, 1.68, 6.55]],
  [[-9.35, 3.2, 0], [-8.77, 1.8, 6.5]], [[-10.09, 2.1, 0], [-10.82, 3.12, 5.85]],
];

/** A house: middle of its floor, the way its ridge runs, the side to the left of that, up. `door` is on the first gable. */
interface House { at: V; x: V; y: V; z: V; gable: string; mesh: string; roof: string; door: [number, number, number]; loops: boolean }
export const HOUSE = { half: 0.68, wall: 1.37, ridge: 2.05 };
export const HOUSES: Record<'orange' | 'yellow' | 'pink' | 'lilac', House> = {
  orange: { at: [-6.54, 2.28, 2.29], x: [0.003, -0.999, -0.037], y: [0.989, -0.003, 0.145], z: [-0.145, -0.037, 0.989], gable: '#f59a1f', mesh: '#e0733a', roof: '#ea8a4a', door: [0.28, 0.1, 1.15], loops: true },
  yellow: { at: [2.04, -0.55, 1.51], x: [0.828, -0.553, -0.093], y: [0.558, 0.828, 0.048], z: [0.051, -0.092, 0.994], gable: '#d8d92f', mesh: '#bfc22c', roof: '#dedc6a', door: [0.24, 0.12, 1], loops: false },
  pink: { at: [5.37, -1.02, 0.88], x: [-0.967, -0.128, 0.22], y: [0.156, -0.981, 0.117], z: [0.201, 0.147, 0.968], gable: '#db4275', mesh: '#b93a66', roof: '#d9789b', door: [0.26, 0.12, 1], loops: false },
  lilac: { at: [8.02, -3.22, 1.67], x: [0.02, 0.998, 0.061], y: [-1, 0.02, -0.013], z: [-0.014, -0.061, 0.998], gable: '#c9bfe4', mesh: '#8f80bd', roof: '#c5bddc', door: [0.28, 0.1, 1.15], loops: true },
};
/** A point of a house in the terrace's metres. */
export const onHouse = (h: House, x: number, y: number, z: number): V => [0, 1, 2].map(k => h.at[k] + h.x[k] * x + h.y[k] * y + h.z[k] * z) as V;

function house(b: IconSoup, h: House): void {
  const s = HOUSE.half, w = HOUSE.wall, r = HOUSE.ridge, P = (x: number, y: number, z: number): V => onHouse(h, x, y, z), [d, d0, d1] = h.door;
  const plate = (x: number, y0: number, z0: number, y1: number, z1: number): void => b.sheet(P(x, y0, z0), P(x, y1, z0), P(x, y1, z1), P(x, y0, z1), h.gable);
  const peak = (x: number): void => { b.tri(P(x, -s, w), P(x, s, w), P(x, 0, r), h.gable); b.tri(P(x, s, w), P(x, -s, w), P(x, 0, r), h.gable); };
  plate(s, -s, 0, -d, w); plate(s, d, 0, s, w); plate(s, -d, 0, d, d0); plate(s, -d, d1, d, w); peak(s);
  plate(-s, -s, 0, s, w); peak(-s);
  const n = 0.62; // the mesh stops just inside the plates, so each plate shows as a frame
  for (const y of [-n, n]) b.sheet(P(-s, y, 0.03), P(s, y, 0.03), P(s, y, w), P(-s, y, w), h.mesh);
  b.sheet(P(-s, -s, 0.03), P(s, -s, 0.03), P(s, s, 0.03), P(-s, s, 0.03), h.mesh);
  for (const y of [-n, n]) b.sheet(P(-s, y, w), P(s, y, w), P(s, 0, r - 0.05), P(-s, 0, r - 0.05), h.roof);
  // folded edges
  for (const x of [-s, s]) {
    const o: V[] = [P(x, -s, 0), P(x, s, 0), P(x, s, w), P(x, 0, r), P(x, -s, w)];
    o.forEach((p, i) => b.bar(p, o[(i + 1) % 5], 0.045, h.gable, 4));
    if (h.loops && x > 0) for (const y of [-d - 0.09, d + 0.09]) { const q: V[] = [P(x, y, 0.45), P(x + 0.09, y, 0.5), P(x + 0.09, y, 0.8), P(x, y, 0.85)]; for (let i = 0; i < 3; i++) b.bar(q[i], q[i + 1], 0.03, h.gable, 5); }
  }
  for (const [y, z] of [[-n, 0], [n, 0], [-n, w], [n, w]]) b.bar(P(-s, y, z), P(s, y, z), 0.035, h.gable, 4);
}

/** The point of pole `i` at height z. */
export function onPole(i: number, z: number): V { const [a, c] = POLES[i], t = (z - a[2]) / (c[2] - a[2]); return [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, z]; }
export function rope(b: IconSoup, p: V, q: V, sag: number, w = 0.02, hex = ROPE, n = 8): V[] {
  const at = Array.from({ length: n + 1 }, (_, i): V => { const t = i / n; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t - sag * 4 * t * (1 - t)]; });
  for (let i = 0; i < n; i++) b.bar(at[i], at[i + 1], w, hex, 5);
  return at;
}
export function poles(b: IconSoup, all: readonly [V, V][] = POLES, shoe = 0.55): void {
  all.forEach(([a, c], i) => {
    const l = c[2] - a[2], up = (z: number): V => [a[0] + (c[0] - a[0]) * z / l, a[1] + (c[1] - a[1]) * z / l, a[2] + z];
    b.bar(up(-0.35), up(l), 0.2, i % 3 ? WOOD : WOOD_DARK, 4); b.bar(up(-0.35), up(shoe), 0.225, STEEL, 4);
  });
}
/** A rope ladder from under a door to the ground: `n` wooden rungs. */
function ladder(b: IconSoup, h: House, foot: V, n: number): void {
  const w = 0.26, side = (y: number): [V, V] => [onHouse(h, HOUSE.half, y, 0.05), [foot[0] + h.y[0] * y, foot[1] + h.y[1] * y, foot[2]]];
  const [l0, l1] = side(-w), [r0, r1] = side(w), at = (p: V, q: V, t: number): V => [0, 1, 2].map(k => p[k] + (q[k] - p[k]) * t) as V;
  b.bar(l0, l1, 0.02, ROPE, 5); b.bar(r0, r1, 0.02, ROPE, 5);
  for (let i = 1; i <= n; i++) { const t = i / (n + 0.5); b.bar(at(l0, l1, t), at(r0, r1, t), 0.04, '#4b4540', 6); }
}
/** The rope bridge: a sagging chain net to walk on, a hand rope each side and the ropes between. */
function bridge(b: IconSoup): void {
  const { yellow: y, pink: p } = HOUSES, s = HOUSE.half, rows = [-0.24, -0.08, 0.08, 0.24].map(k => rope(b, onHouse(y, s, k, 0), onHouse(p, s, -k, 0), 0.12, 0.03, CHAIN));
  for (let i = 1; i < 8; i++) for (let k = 0; k < 3; k++) b.bar(rows[k][i], rows[k + 1][i], 0.03, CHAIN, 5);
  for (const k of [-1, 1]) {
    const hand = rope(b, onHouse(y, s, k * 0.3, 0.8), onHouse(p, s, -k * 0.3, 0.72), 0.24, 0.024);
    for (const i of [2, 4, 6]) b.bar(hand[i], rows[k < 0 ? 0 : 3][i], 0.016, ROPE, 5);
  }
}
function hung(b: IconSoup): void {
  const { half: s, wall: w } = HOUSE;
  // chains: from a corner of the house to a pole, [pole, ridge end, side, height on the house, height on the pole]
  const chains: Record<'yellow' | 'pink' | 'lilac', [number, number, number, number, number][]> = {
    yellow: [[2, 1, 1, w, 3.3], [3, -1, -1, w, 3.3], [4, 1, -1, w, 3.3], [2, 1, 1, 0, 1.4], [3, -1, -1, 0, 1.5], [4, 1, -1, 0, 1.35]],
    pink: [[5, 1, -1, w, 2.75], [6, -1, 1, w, 2.4], [7, 1, 1, w, 2.75], [5, 1, -1, 0, 1.0], [6, -1, 1, 0, 0.85], [7, 1, 1, 0, 1.0]],
    lilac: [[8, 1, 1, w, 3.3], [9, 1, -1, w, 3.3], [10, -1, -1, w, 3.3], [8, 1, 1, 0, 1.75], [9, 1, -1, 0, 1.9], [10, -1, -1, 0, 1.75]],
  };
  for (const k of ['yellow', 'pink', 'lilac'] as const) for (const [i, x, y, z, zp] of chains[k]) rope(b, onHouse(HOUSES[k], x * s, y * s, z), onPole(i, zp), 0.03, 0.028, CHAIN, 4);
  // the orange house sits on four tubes instead
  for (const [i, x, y] of [[12, 1, 1], [13, 1, -1], [14, -1, 1], [15, -1, -1]]) for (const z of [0, w]) { const p = onHouse(HOUSES.orange, x * s, y * s, z); b.bar(p, onPole(i, p[2] + 0.12), 0.05, HOUSES.orange.gable, 6); }
  // the rope curtain under its door: a slack rope above, a taut one below and four cords between
  const upper = rope(b, onPole(15, 3.02), onPole(13, 2.41), 0.36, 0.02, ROPE, 10), under = rope(b, onPole(15, 0.73), onPole(13, 0.88), 0.02, 0.024, ROPE, 10);
  for (const i of [2, 4, 6, 8]) b.bar(upper[i], under[i], 0.018, ROPE, 5);
  bridge(b); ladder(b, HOUSES.orange, [-6.55, 1.42, 0.25], 6); ladder(b, HOUSES.lilac, [8.02, -2.5, 0.05], 4);
}
/** The climbing ropes between the western poles, each read from two sides: [pole, height, pole, height, sag]. */
export const ROPES: [number, number, number, number, number][] = [
  [0, 2.44, 12, 2.93, 0.15], [1, 3.07, 12, 2.28, 0.3], [1, 2.48, 13, 1.29, 0.35], [1, 1.6, 12, 0.93, 0.25], [1, 1, 13, 2.42, 0.35], [0, 0.85, 12, 1.28, 0.2],
  [17, 2.82, 15, 2.37, 0.3], [17, 2.55, 16, 2.4, 0.15], [17, 1.47, 15, 0.98, 0.3], [17, 0.93, 16, 1.12, 0.1], [12, 1.22, 13, 1.3, 0.12], [1, 4.2, 12, 4.31, 0.05],
];
/** The street face of the terrace wall, west and east of the steps, and the kerb wall on the park side. */
export const EDGE = {
  west: [[-12.7, 0.6], [-8.74, -0.4], [-2.5, -1.93]], east: [[1.35, -2.86], [5.12, -3.79], [10.1, -4.6], [11.4, -5.3]],
  north: [[[-11.4, 4.9], [-6.31, 3.96], [-3, 3.35], [-0.72, 2.77]], [[2.74, 2.34], [4.2, 1.95], [8.2, 0.15], [12.95, -1.5]]],
} as { west: [number, number][]; east: [number, number][]; north: [number, number][][] };
const RUBBER_EDGE: [number, number][] = [...EDGE.west, ...EDGE.east, ...EDGE.north.flat().reverse()];

/** A wall along `line`, `t` thick to its left (minus: right). */
export function wall(b: IconSoup, line: [number, number][], t: number, z0: number, z1: number): void {
  const n = line.map((_, i) => { const p = line[Math.max(0, i - 1)], q = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l]; });
  const o = (i: number, k: number, z: number): V => [line[i][0] + n[i][0] * k * t, line[i][1] + n[i][1] * k * t, z];
  const face = (i: number, k: number, j: number, m: number, hex: string): void => b.sheet(o(i, k, z0), o(j, m, z0), o(j, m, z1), o(i, k, z1), hex);
  for (let i = 0; i + 1 < line.length; i++) { face(i, 0, i + 1, 0, WALL); face(i, 1, i + 1, 1, WALL); b.sheet(o(i, 0, z1), o(i + 1, 0, z1), o(i + 1, 1, z1), o(i, 1, z1), WALL_TOP); }
  face(0, 0, 0, 1, WALL); face(line.length - 1, 0, line.length - 1, 1, WALL);
}
/** The steps down to the street, between two sloping cheeks. `u` runs along the wall, `v` out to the street. */
export interface Steps { at: readonly [number, number]; u: readonly [number, number]; v: readonly [number, number]; wide: number; treads: number; tread: number; rise: number; cheek: number; side: readonly (readonly [number, number])[] }
export const STEPS: Steps = { at: [-2.23, -2.2], u: [0.96, -0.28], v: [-0.28, -0.96], wide: 3.75, treads: 4, tread: 0.455, rise: 0.2, cheek: 0.32, side: [[-0.35, 0.22], [0.3, 0.22], [2.25, -0.45], [2.25, -1.2], [-0.35, -1.2]] };
export function steps(b: IconSoup, S: Steps = STEPS): void {
  const P = (u: number, v: number, z: number): V => [S.at[0] + S.u[0] * u + S.v[0] * v, S.at[1] + S.u[1] * u + S.v[1] * v, z];
  for (let i = 0; i < S.treads; i++) {
    const v0 = i ? i * S.tread : -0.4, v1 = (i + 1) * S.tread, z = 0.02 - i * S.rise;
    b.quad(P(0, v1, z), P(S.wide, v1, z), P(S.wide, v0, z), P(0, v0, z), STEP); b.quad(P(0, v1, z - S.rise - 0.3), P(S.wide, v1, z - S.rise - 0.3), P(S.wide, v1, z), P(0, v1, z), WALL);
  }
  for (const u of [-S.cheek, S.wide]) {
    const { side } = S, at = (k: number, w: number): V => P(u + w, side[k % 5][0], side[k % 5][1]);
    for (const w of [0, S.cheek]) { b.sheet(at(4, w), at(3, w), at(2, w), at(1, w), WALL); const [p, q, r] = [at(4, w), at(1, w), at(0, w)]; b.tri(p, q, r, WALL); b.tri(p, r, q, WALL); }
    for (let k = 0; k < 3; k++) b.sheet(at(k, 0), at(k + 1, 0), at(k + 1, S.cheek), at(k, S.cheek), k < 2 ? WALL_TOP : WALL);
  }
}
/** Three low steps up to the path, and the two walls that climb with them: [x, y] at the terrace, half way and at the path. */
const PARK_ROWS: [V, V][] = [[[-0.72, 2.77, 0.15], [2.74, 2.34, 0.15]], [[-0.58, 3.13, 0.35], [2.95, 2.78, 0.35]], [[-0.43, 3.45, 0.55], [3.17, 3.17, 0.55]], [[-0.4, 3.85, 0.55], [3.3, 3.6, 0.55]]];
const PARK_WALLS = [[-0.86, 2.8, -0.86, 4.35, -0.58, 5.73], [2.9, 2.32, 3.4, 3.5, 3.8, 4.42]];
export function parkSteps(b: IconSoup, rows: [V, V][] = PARK_ROWS, walls = PARK_WALLS): void {
  const low = (p: V, z: number): V => [p[0], p[1], z];
  for (let i = 0; i < 3; i++) {
    const [l, r] = rows[i], [l1, r1] = rows[i + 1], z = l[2];
    b.quad(low(l, z - 0.35), low(r, z - 0.35), r, l, WALL); b.quad(l, r, low(r1, z), low(l1, z), STEP);
  }
  for (const [x0, y0, x1, y1, x2, y2] of walls) for (const [p, q] of [[[x0, y0, 0.36], [x1, y1, 0.8]], [[x1, y1, 0.8], [x2, y2, 0.82]]] as [V, V][]) {
    const w = 0.15, P = (v: V, k: number, z: number): V => [v[0] + k * w, v[1], z];
    for (const k of [-1, 1]) b.sheet(P(p, k, -0.4), P(q, k, -0.4), P(q, k, q[2]), P(p, k, p[2]), WALL);
    b.sheet(P(p, -1, p[2]), P(p, 1, p[2]), P(q, 1, q[2]), P(q, -1, q[2]), WALL_TOP); b.sheet(P(q, -1, -0.4), P(q, 1, -0.4), P(q, 1, q[2]), P(q, -1, q[2]), WALL);
  }
}
function terrace(b: IconSoup): void {
  const c: V = [0, 0, 0];
  RUBBER_EDGE.forEach((p, i) => { const q = RUBBER_EDGE[(i + 1) % RUBBER_EDGE.length]; b.tri(c, [...p, 0], [...q, 0], RUBBER); b.sheet([...p, -0.5], [...q, -0.5], [...q, 0], [...p, 0], WALL); });
  wall(b, EDGE.west, 0.4, -1.35, 0.22); wall(b, EDGE.east, 0.4, -1.35, 0.22);
  for (const l of EDGE.north) wall(b, l, 0.18, -0.5, 0.36);
  steps(b); parkSteps(b);
}
function sign(b: IconSoup): void {
  const [a, c]: [number, number][] = [[1.05, -4.01], [2.05, -4.26]], [z0, z1] = [2.05, 2.24], P = (t: number, z: number, out = 0): V => [a[0] + (c[0] - a[0]) * t - 0.24 * out, a[1] + (c[1] - a[1]) * t - 0.97 * out, z];
  b.bar([1.55, -4.1, -1.2], [1.55, -4.1, 2.2], 0.06, STEEL, 8);
  b.sheet(P(0, z0, 0.02), P(1, z0, 0.02), P(1, z1, 0.02), P(0, z1, 0.02), '#1f66b1');
  b.sheet(P(0.05, z0 + 0.09, 0.025), P(0.94, z0 + 0.09, 0.025), P(0.94, z0 + 0.145, 0.025), P(0.05, z0 + 0.145, 0.025), '#dfe9f4'); // its line of white letters
}
export const lifted = (draw: (b: IconSoup) => void) => (b: IconSoup): void => { const s = new IconSoup(); draw(s); b.add(s, 0, 0, LIFT); };

export const WILLEM_AUGUSTINPARK: PlayPlace = {
  id: 'willem-augustinpark', name: 'Willem Augustinpark mesh houses', kind: 'playground', origin: [52.37561, 4.8391], outline: RUBBER_EDGE, pands: [],
  parts: [
    { id: 'terrace', foot: [0, 0], build: lifted(terrace) }, { id: 'poles', foot: [0, 0], build: lifted(poles) },
    ...(['orange', 'yellow', 'pink', 'lilac'] as const).map(k => ({ id: k, foot: [0, 0] as [number, number], build: lifted(b => house(b, HOUSES[k])) })),
    { id: 'hung', foot: [0, 0], build: lifted(hung) },
    { id: 'ropes', foot: [0, 0], build: lifted(b => { for (const [i, z, j, w, sag] of ROPES) rope(b, onPole(i, z), onPole(j, w), sag); }) },
    { id: 'sign', foot: [0, 0], build: lifted(sign) },
  ],
  photos: ['Panoramas 2 July 2025', 'Panoramas 25 September 2024', 'Panoramas 18 September 2024', 'Aerial photo 2024 (PDOK)'],
  unconfirmed: ['The foot of the wall on the street side stands behind parked bicycles in every photo.', 'The park-side ground is lower in the game than on the photos, so its three steps stand a little proud of the path.'],
};
