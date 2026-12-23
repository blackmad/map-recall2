// The second terrace of the Willem Augustinpark, east of the mesh houses: four hammocks of woven belt hung on chains
// between ten leaning posts, two climbing bars, and two trampolines sunk in the rubber, one on a mound and one in a dip.
// It has the same concrete wall and steps as the first terrace.
//
// How it was read (+x east, +y north, z over the rubber): feet and heads of the posts, the bars and the mound in one fit
// over twelve panoramas of 2 July 2025 (0.18 degrees on average); then the ends of the hammocks' bars, each from three to
// seven photos (within 5 cm), and the chains by their height on the posts. The trampolines and the two bars that lie in the
// sun agree with the 2026 aerial photo to 0.15 m.
import type { IconSoup, V } from '../streetIcons/soup';
import type { PlayPlace } from './types';
import { tube } from './shapes';
import { lifted, parkSteps, poles, steps, wall, type Steps } from './willemAugustinpark';

type P = [number, number];
const RUBBER = '#3f4246', CHAIN = '#b3bbbe', TUBE = '#c3ccd0', BLACK = '#232629', RED = '#c8574c', SAND = '#cdbd92';

/** Foot and head of each square post. */
export const HAMMOCK_POLES: [V, V][] = [
  [[-10.03, 1.18, 0], [-10.31, 0.77, 2.55]], [[-10.52, 2.99, 0], [-10.21, 2.72, 2.67]], [[-8.59, 3.17, 0], [-8.44, 3.32, 2.6]], [[-8.07, 1.49, 0], [-8.1, 1.61, 2.51]], [[-7.29, 1.48, 0], [-7.49, 1.48, 2.61]],
  [[-7.16, 0.35, 0], [-7.29, 0.22, 1.68]], [[-5.7, 2.44, 0], [-5.6, 2.55, 1.7]], [[-5.98, -0.21, 0], [-6.09, 0.02, 2.51]], [[-4.69, 1.6, 0], [-4.68, 1.7, 2.51]], [[-4.84, 0.29, 0], [-5.37, 0.21, 2.47]],
];
/** A hammock: at each end its bar from one tip to the other, the post it hangs on, and the heights there of the chains that carry it and of the slack one. */
interface End { bar: [V, V]; pole: number; up: number; low: number }
export const HAMMOCKS: { hex: string; low: number; ends: [End, End] }[] = [
  { hex: '#e8773a', low: 1.23, ends: [{ bar: [[-5.15, 1.25, 1.65], [-5.27, 2.04, 1.62]], pole: 8, up: 2.15, low: 1.56 }, { bar: [[-6.86, 1.03, 1.44], [-6.94, 1.94, 1.45]], pole: 4, up: 1.96, low: 1.36 }] },
  { hex: '#c9d836', low: 0.67, ends: [{ bar: [[-5.59, 1.88, 1.01], [-6.28, 2.32, 1.01]], pole: 6, up: 1.6, low: 1.04 }, { bar: [[-6.53, 0.52, 0.94], [-7.19, 1.05, 0.95]], pole: 5, up: 1.4, low: 0.93 }] },
  { hex: '#dccf45', low: 1.12, ends: [{ bar: [[-8.71, 1.33, 1.58], [-8.38, 2.06, 1.61]], pole: 3, up: 2.0, low: 1.48 }, { bar: [[-10.06, 2.27, 1.37], [-9.71, 2.95, 1.38]], pole: 1, up: 1.73, low: 1.19 }] },
  { hex: '#d23f74', low: 0.68, ends: [{ bar: [[-8.51, 2.54, 1.0], [-9.2, 3.05, 1.0]], pole: 2, up: 1.5, low: 0.96 }, { bar: [[-9.48, 1.19, 1.01], [-10.18, 1.63, 1.01]], pole: 0, up: 1.52, low: 0.98 }] },
];
const lerp = (a: V, c: V, t: number): V => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t];
/** The point of post `i` at height z, on its face towards `to`. */
function onPost(i: number, z: number, to: V): V {
  const [a, c] = HAMMOCK_POLES[i], p = lerp(a, c, z / c[2]), d = Math.hypot(to[0] - p[0], to[1] - p[1]);
  return [p[0] + (to[0] - p[0]) / d * 0.11, p[1] + (to[1] - p[1]) / d * 0.11, z];
}
function hammock(b: IconSoup, { hex, low, ends: [e, f] }: (typeof HAMMOCKS)[number]): void {
  const middle = (x: End): V => lerp(x.bar[0], x.bar[1], 0.5), arch = (x: End, t: number): V => { const p = lerp(x.bar[0], x.bar[1], t); return [p[0], p[1], p[2] + 0.05 * (4 * t * (1 - t))]; };
  for (const x of [e, f]) {
    tube(b, Array.from({ length: 9 }, (_, i) => arch(x, i / 8)), 0.05, hex, 8);
    for (const t of [0, 1]) b.blob(arch(x, t), [0.032, 0.032, 0.032], BLACK, 6);
    const m = middle(x), up = onPost(x.pole, x.up, m), slack = onPost(x.pole, x.low, m);
    b.blob(up, [0.03, 0.03, 0.035], BLACK, 6); b.blob(slack, [0.025, 0.025, 0.03], BLACK, 6);
    for (const t of [0.04, 0.96]) { chain(b, up, arch(x, t), 0.01); chain(b, slack, arch(x, t), 0.07); }
  }
  // the woven belt, laced to both bars: it hangs lowest near its middle
  const n = 14, w = 6, a = middle(e), c = middle(f), drop = (a[2] + c[2]) / 2 - low;
  const at = (i: number, k: number): V => { const t = i / n, s = 0.07 + 0.86 * k / w, p = lerp(arch(e, s), arch(f, s), 0.03 + 0.94 * t); return [p[0], p[1], p[2] - drop * 4 * t * (1 - t) - 0.03]; };
  for (let i = 0; i < n; i++) for (let k = 0; k < w; k++) b.sheet(at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1), (i + k) % 2 ? '#7b8287' : '#747b80', '#3d4a5c');
  for (const [x, i] of [[e, 0], [f, n]] as const) for (let k = 0; k < 8; k++) { const s = 0.1 + 0.8 * k / 7, p = arch(x, s), q = at(i, w * (s - 0.07) / 0.86); b.bar(p, [q[0], q[1], q[2] - 0.01], 0.022, '#e6e6de', 4); }
}
/** A chain, its links turned a quarter each. */
function chain(b: IconSoup, p: V, q: V, sag: number): void {
  const L = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), n = Math.max(6, Math.round(L / 0.055)), at = (i: number): V => { const t = i / n, v = lerp(p, q, t); return [v[0], v[1], v[2] - sag * 4 * t * (1 - t)]; };
  for (let i = 0; i < n; i++) b.bar(at(i), at(i + 1), i % 2 ? 0.017 : 0.026, CHAIN, 4);
}
/** The two climbing bars: a post, the height of the bar on it, and where its bent end stands. */
export const BARS: { post: [V, V]; z: number; end: P }[] = [
  { post: [[3.17, -2.09, 0], [3.15, -2.17, 1.42]], z: 1.03, end: [1.71, -1.5] }, { post: [[2.97, 0.12, 0], [3.0, 0.12, 0.91]], z: 0.83, end: [1.4, 0.28] },
];
function bars(b: IconSoup): void {
  poles(b, BARS.map(x => x.post), 0.46);
  for (const { post: [a], z, end } of BARS) {
    const l = Math.hypot(end[0] - a[0], end[1] - a[1]), at = (d: number, h: number): V => [a[0] + (end[0] - a[0]) * d / l, a[1] + (end[1] - a[1]) * d / l, h];
    tube(b, [at(0.05, z), at(l - 0.13, z), at(l - 0.05, z - 0.02), at(l - 0.01, z - 0.07), at(l, z - 0.15), at(l, -0.1)], 0.045, TUBE, 8);
  }
}

/** The trampolines: middle, height of the rim, whether it has the green net. */
export const TRAMPOLINES = { mound: [5.3, -0.92, 0.27] as V, dip: [8.75, -2.95, -0.27] as V };
const ease = (t: number): number => { const s = Math.max(0, Math.min(1, t)); return s * s * (3 - 2 * s); };
/** Height of the rubber: level in the west, a mound round the first trampoline, then falling to the east end. */
export function rubberAt(x: number, y: number): number {
  const [mx, my, mz] = TRAMPOLINES.mound, r = Math.hypot(x - mx, y - my);
  return -0.27 * ease((x - 5.8) / 2.3) * (1 - ease((2.6 - r) / 1.5)) + mz * ease((2.6 - r) / 1.5);
}
/** Street face of the wall, and the park side's edge of the rubber, both from west to east. */
export const SOUTH: P[] = [[-13.4, -0.28], [10.67, -6.36]];
export const NORTH: P[] = [[-11.8, 4.62], [-7.2, 3.5], [-2.4, 2.72], [0, 2.32], [3.6, 1.27], [7.9, 0.0], [11.6, -1.25]];
const onLine = (l: P[], x: number): number => { let i = 0; while (i + 2 < l.length && x > l[i + 1][0]) i++; const [p, q] = [l[i], l[i + 1]]; return p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0]); };
function rubber(b: IconSoup): void {
  const nx = 84, ny = 24, holes = Object.values(TRAMPOLINES);
  const at = (i: number, k: number): V => {
    const u = i / nx, t = k / ny, xs = SOUTH[0][0] + (SOUTH[1][0] - SOUTH[0][0]) * u, xn = NORTH[0][0] + (NORTH[6][0] - NORTH[0][0]) * u, ys = onLine(SOUTH, xs) + 0.03, yn = onLine(NORTH, xn) + 0.02;
    const x = xs + (xn - xs) * t, y = ys + (yn - ys) * t, sunk = holes.some(h => Math.hypot(x - h[0], y - h[1]) < 0.85);
    return [x, y, rubberAt(x, y) - (sunk ? 0.4 : 0)];
  };
  for (let i = 0; i < nx; i++) for (let k = 0; k < ny; k++) b.quad(at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1), RUBBER);
  for (const [i, j] of [[0, 0], [nx, nx]]) for (let k = 0; k < ny; k++) { const p = at(i, k), q = at(j, k + 1); b.sheet([p[0], p[1], -1], [q[0], q[1], -1], q, p, '#8d8b82'); }
}
function trampoline(b: IconSoup, [x, y, z]: V, green: boolean): void {
  const n = 40, at = (r: number, k: number, h = 0): V => { const a = k / n * Math.PI * 2, p = x + r * Math.cos(a), q = y + r * Math.sin(a); return [p, q, (r > 0.9 ? rubberAt(p, q) + 0.012 : z + 0.012) + h]; };
  const band = (r0: number, r1: number, hex: string): void => { for (let k = 0; k < n; k++) b.quad(at(r0, k), at(r1, k), at(r1, k + 1), at(r0, k + 1), hex); };
  band(0.57, 0.8, '#34373a'); band(0.8, 0.9, green ? SAND : RED); band(0.9, 0.99, green ? SAND : RED); band(0.99, 1.3, RUBBER);
  for (let k = 0; k < n; k++) { b.quad(at(0.57, k + 1, -0.12), at(0.57, k, -0.12), at(0.57, k), at(0.57, k + 1), BLACK); b.tri([x, y, z - 0.11], at(0.57, k, -0.12), at(0.57, k + 1, -0.12), green ? '#1f8f63' : '#2b2e31'); }
  if (green) for (let i = -5; i <= 5; i++) { const d = i * 0.1, l = Math.sqrt(0.56 ** 2 - d * d); b.bar([x - l, y + d, z - 0.1], [x + l, y + d, z - 0.1], 0.016, '#9fdcc0', 3); b.bar([x + d, y - l, z - 0.1], [x + d, y + l, z - 0.1], 0.016, '#9fdcc0', 3); }
}
/** The dots in the rubber: middle and size. */
export const DOTS: { at: P; r: number; pale?: boolean }[] = [
  { at: [6.67, -1.2], r: 0.2, pale: true }, { at: [7.52, -2.02], r: 0.1 }, { at: [9.72, -1.98], r: 0.09 }, { at: [9.39, -1.56], r: 0.08 },
  ...([[-1.94, -0.44], [-1.87, 1.14], [-1.74, 1.6], [-2.77, -0.32], [-3.13, -0.7], [-2.98, 0.11], [-3.46, -0.9], [-2.58, 1.98], [-3.46, 0.21], [-3.7, -0.33], [-3.0, 1.66], [-3.68, 0.14], [-3.23, 1.85], [-3.99, 0.18], [-3.44, 2.31], [-4.45, -0.07], [-3.91, 2.15], [-4.1, 2.1]] as P[]).map(at => ({ at, r: 0.075 })),
];
function dots(b: IconSoup): void {
  for (const { at: [x, y], r, pale } of DOTS) for (let k = 0; k < 12; k++) {
    const p = (i: number): V => { const a = i / 12 * Math.PI * 2, u = x + r * Math.cos(a), v = y + r * 0.8 * Math.sin(a); return [u, v, rubberAt(u, v) + 0.012]; };
    b.tri([x, y, rubberAt(x, y) + 0.012], p(k), p(k + 1), pale ? SAND : RED);
  }
}

/** The steps to the street: `u` runs along the wall, `v` out to the street. */
const DOWN: Steps = { at: [-3.0, -2.86], u: [0.9696, -0.2449], v: [-0.2449, -0.9696], wide: 3.36, treads: 4, tread: 0.41, rise: 0.19, cheek: 0.38, side: [[-0.7, 0.25], [0.1, 0.25], [1.85, -0.42], [1.85, -1.2], [-0.7, -1.2]] };
function terrace(b: IconSoup): void {
  rubber(b);
  const cut = (d: number): P => [DOWN.at[0] + DOWN.u[0] * d, DOWN.at[1] + DOWN.u[1] * d];
  wall(b, [SOUTH[0], cut(-DOWN.cheek)], 0.7, -1.35, 0.25); wall(b, [cut(DOWN.wide + DOWN.cheek), SOUTH[1]], 0.7, -1.35, 0.25);
  steps(b, DOWN);
  // the gutter to push a bicycle up, along the western cheek
  const g = (v: number, z: number): V => [DOWN.at[0] + DOWN.u[0] * 0.12 + DOWN.v[0] * v, DOWN.at[1] + DOWN.u[1] * 0.12 + DOWN.v[1] * v, z];
  b.bar(g(-0.02, 0.07), g(1.75, -0.74), 0.09, TUBE, 4);
  const [w, e] = [NORTH.filter(p => p[0] < -1.7), NORTH.filter(p => p[0] > 2.4)];
  wall(b, [[-12.0, 5.3], ...w, [-1.7, 2.62]], 0.32, -0.6, 0.27); wall(b, [[2.45, 1.62], ...e], 0.32, -0.6, 0.27); wall(b, [[11.5, -1.3], [12.1, 0.0]], 0.4, -0.6, 0.27);
  parkSteps(b, [[[-1.7, 2.68, 0.15], [2.45, 1.7, 0.15]], [[-1.55, 3.4, 0.35], [2.5, 2.6, 0.35]], [[-1.5, 4.0, 0.55], [2.6, 3.3, 0.55]], [[-1.45, 4.5, 0.55], [2.75, 3.9, 0.55]]], [[-1.85, 2.75, -1.72, 3.9, -1.6, 4.45], [2.6, 1.7, 2.68, 3.6, 2.85, 4.5]]);
}

export const WILLEM_HAMMOCKS: PlayPlace = {
  id: 'willem-hammocks', name: 'Willem Augustinpark hammocks', kind: 'playground', origin: [52.3754, 4.84045], pands: [],
  outline: [...SOUTH, ...[...NORTH].reverse()],
  parts: [
    { id: 'terrace', foot: [0, 0], build: lifted(terrace) },
    { id: 'posts', foot: [0, 0], build: lifted(b => poles(b, HAMMOCK_POLES, 0.5)) },
    ...HAMMOCKS.map((h, i) => ({ id: `hammock-${i}`, foot: [0, 0] as P, build: lifted(b => hammock(b, h)) })),
    { id: 'bars', foot: [0, 0], build: lifted(bars) },
    { id: 'trampolines', foot: [0, 0], build: lifted(b => { trampoline(b, TRAMPOLINES.mound, false); trampoline(b, TRAMPOLINES.dip, true); dots(b); }) },
  ],
  photos: ['Aerial photo 2026 (PDOK)', 'Panoramas 2 July 2025'],
  unconfirmed: ['The foot of the wall on the street side stands behind parked bicycles in every photo.', 'The bicycle racks along the street are left off.'],
};
