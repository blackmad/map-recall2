// The play field on the Timorplein: green turf behind a zigzag concrete seat wall, with a steel spider frame and
// slide, a basket swing, a climbing boar, a carved crocodile and a log seesaw.
//
// How it was read (+x east, +y north, z over the turf): 95 clicks on feet, joints and corners in one fit over twelve
// panoramas of 16 September 2024 and 26 September 2025 (mean error 0.07 degrees, about 2 cm); the outline of the turf, the
// wall and the brick corner from the 2025 and 2026 aerial photos.
import earcut from 'earcut';
import type { IconSoup, V } from '../streetIcons/soup';
import type { PlayPlace } from './types';

type P = [number, number];
const STEEL = '#c3cbcf', STEEL_DARK = '#8e989d', BLUE = '#2468ad', BLUE_IN = '#1f5a98', BELT = '#33373b', TURF = '#7fae84';
const WOOD = '#c9b08f', WOOD_GREY = '#aa9d8b', ROOF = '#8f948f', LARCH = '#d09650', BLACK = '#2b2f33', CHAIN = '#aab3b7';
const WALL = '#7d837f', WALL_TOP = '#a7aeaa', BRICK = '#a8705f', KERB = '#cbc9bf', CROC = '#c39a72', CROC_TOP = '#ab9d8a';

const mix = (a: V, c: V, t: number): V => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t];
function tube(b: IconSoup, pts: readonly V[], w: number, hex: string, sides = 8): void { for (let i = 0; i + 1 < pts.length; i++) b.bar(pts[i], pts[i + 1], w, hex, sides); }
/** A smooth line through `pts`, `n` steps between each two. */
function smooth(pts: readonly V[], n = 4): V[] {
  const at = (i: number): V => pts[Math.max(0, Math.min(pts.length - 1, i))], out: V[] = [];
  for (let i = 0; i + 1 < pts.length; i++) for (let k = 0; k < n; k++) {
    const t = k / n, [p, q, r, s] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    out.push([0, 1, 2].map(j => 0.5 * (2 * q[j] + (r[j] - p[j]) * t + (2 * p[j] - 5 * q[j] + 4 * r[j] - s[j]) * t * t + (3 * q[j] - p[j] - 3 * r[j] + s[j]) * t * t * t)) as V);
  }
  return [...out, pts[pts.length - 1]];
}
function fill(b: IconSoup, ring: readonly P[], z: number, hex: string): void {
  const at = earcut(ring.flat());
  for (let i = 0; i < at.length; i += 3) {
    const [p, q, r] = [ring[at[i]], ring[at[i + 1]], ring[at[i + 2]]], up = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) > 0;
    b.tri([...p, z], [...(up ? q : r), z], [...(up ? r : q), z], hex);
  }
}

export const TURF_EDGE: P[] = [[-12.78, 9.09], [-10.78, 9.52], [-4.49, 7.23], [0.94, 5.37], [0.94, 3.52], [5.51, 2.09], [6.94, 2.95], [7.74, 4.8], [16.51, 1.95], [14.08, -1.2], [10.79, -4.34], [2.65, -9.2], [2.08, -9.05], [-5.63, -3.63], [-6.49, -3.63], [-13.06, -8.05], [-14.49, -0.2], [-14.2, 7.23]];
const BRICKS: P[] = [[0.94, 5.37], [0.94, 3.52], [5.51, 2.09], [6.94, 2.95], [7.74, 4.8], [5.6, 5.5]];
function turf(b: IconSoup): void {
  fill(b, TURF_EDGE, 0.03, TURF); fill(b, BRICKS, 0.035, BRICK);
  TURF_EDGE.forEach((p, i) => { const q = TURF_EDGE[(i + 1) % TURF_EDGE.length]; b.sheet([...p, -0.2], [...q, -0.2], [...q, 0.03], [...p, 0.03], KERB); });
  for (let i = 1; i < 4; i++) b.bar([...BRICKS[i], 0], [...BRICKS[i + 1], 0], 0.12, KERB, 4);
  b.drum(-3.95, 0.3, -0.1, 0.045, 1.35, '#8a7d6d', 18); // bare earth round the tree
}

/** The boar's tracks, painted red on the turf behind it. */
export const TRACKS: P[] = [[-8.15, 4.88], [-7.84, 3.67], [-7.66, 2.73], [-7.21, 1.65], [-8.81, 4.03], [-8.71, 3.08], [-8.24, 1.87], [-6.84, 0.41]];
function tracks(b: IconSoup): void {
  for (const [x, y] of TRACKS) fill(b, Array.from({ length: 14 }, (_, i): P => { const a = i / 7 * Math.PI, r = i % 2 ? 0.15 : 0.24; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; }), 0.045, '#c9573f');
}

/** The seat wall: inner foot, outer foot and top height along it. The west arm has a seat on the side of the square. */
export const SEAT_WALL: { inner: P; outer: P; top: number; seat: boolean }[] = [
  { inner: [-13.06, -8.05], outer: [-13.3, -8.45], top: 0.25, seat: false }, { inner: [-10.4, -6.26], outer: [-10.65, -6.7], top: 0.52, seat: false }, { inner: [-7.6, -4.4], outer: [-7.75, -4.95], top: 0.82, seat: false },
  { inner: [-6.49, -3.63], outer: [-6.5, -4.3], top: 0.92, seat: true }, { inner: [-5.63, -3.63], outer: [-5.6, -4.36], top: 0.92, seat: true },
  { inner: [2.08, -9.05], outer: [1.94, -9.95], top: 0.92, seat: true }, { inner: [2.65, -9.2], outer: [2.65, -9.95], top: 0.94, seat: false },
  { inner: [5, -7.8], outer: [5.25, -8.3], top: 0.95, seat: false }, { inner: [8, -6.01], outer: [8.3, -6.45], top: 0.78, seat: false }, { inner: [10.79, -4.34], outer: [11.15, -4.75], top: 0.52, seat: false },
  { inner: [12.4, -2.8], outer: [12.72, -3.08], top: 0.26, seat: false }, { inner: [14.08, -1.2], outer: [14.35, -1.4], top: 0.08, seat: false }, { inner: [16.51, 1.95], outer: [16.75, 1.8], top: 0.05, seat: false },
];
function seatWall(b: IconSoup): void {
  const W = SEAT_WALL, on = (p: P, q: P, t: number, z: number): V => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, z];
  const section = (w: (typeof W)[number], seat: boolean): V[] => seat // over the wall from the turf to the square
    ? [on(w.inner, w.outer, 0, -0.2), on(w.inner, w.outer, 0.05, w.top - 0.04), on(w.inner, w.outer, 0.12, w.top), on(w.inner, w.outer, 0.42, w.top), on(w.inner, w.outer, 0.52, 0.42), on(w.inner, w.outer, 1, 0.4), on(w.inner, w.outer, 1.02, -0.25)]
    : [on(w.inner, w.outer, 0, -0.2), on(w.inner, w.outer, 0.05, w.top - 0.03), on(w.inner, w.outer, 0.12, w.top), on(w.inner, w.outer, 0.82, w.top), on(w.inner, w.outer, 0.9, w.top - 0.04), on(w.inner, w.outer, 1.02, -0.25)];
  for (let i = 0; i + 1 < W.length; i++) {
    const seat = W[i].seat && W[i + 1].seat, p = section(W[i], seat), q = section(W[i + 1], seat);
    for (let k = 0; k + 1 < p.length; k++) b.sheet(p[k], q[k], q[k + 1], p[k + 1], Math.abs(p[k][2] - p[k + 1][2]) < 0.1 ? WALL_TOP : WALL);
    if (W[i].seat !== W[i + 1].seat || (i > 0 && !W[i - 1].seat && seat)) { const s = section(W[W[i].seat && !W[i + 1].seat ? i : seat ? i : i + 1], true); b.sheet(s[4], s[5], s[6], [s[4][0], s[4][1], -0.25], WALL); }
  }
}

/** The spider: eight-legged steel frame round a raised deck. `u` runs from the slide back along the deck, `w` to its left. */
export const DECK = { slideL: [7.59, -1.41, 1.79], slideR: [7.21, -0.93, 1.79], u: [-0.72, -0.69], w: [0.62, -0.785], long: 2.45, wide: 0.61, floor: 1.18, rail: 1.77, panel: 1.35 } as const;
/** Each leg from the deck out: the joints of its tube, foot last. */
export const LEGS: Record<string, V[]> = {
  east: [[6.95, -2.37, 1.8], [7.25, -2.31, 1.88], [7.95, -2.17, 1.93], [8.85, -1.98, 1.9], [9.5, -1.85, 1.79], [9.6, -1.88, 1.3], [9.65, -1.93, 0.6], [9.66, -1.95, -0.1]],
  north: [[6.97, -1, 1.79], [6.96, -0.7, 1.87], [6.91, 0, 1.93], [6.87, 0.55, 1.91], [6.84, 0.92, 1.81], [6.84, 1, 1.3], [6.84, 1.07, 0.6], [6.84, 1.09, -0.1]],
  west: [[6.97, -1, 1.79], [6.6, -1.06, 1.87], [5.85, -1.19, 1.94], [5, -1.33, 1.93], [4.39, -1.44, 1.84], [4, -1.5, 1.3], [3.56, -1.6, 0.55], [3.38, -1.64, -0.1]],
  south: [[6.95, -2.37, 1.8], [6.99, -2.7, 1.88], [7.05, -3.3, 1.94], [7.1, -3.85, 1.92], [7.14, -4.22, 1.84], [7.15, -4.3, 1.3], [7.15, -4.36, 0.6], [7.15, -4.38, -0.1]],
  southEast: [[6.95, -2.37, 1.8], [7.2, -2.52, 1.67], [7.6, -2.74, 1.38], [7.95, -2.94, 1], [8.22, -3.09, 0.62], [8.32, -3.15, 0.45], [8.4, -3.1, 0.2], [8.42, -3.08, -0.1]],
  northWest: [[6.97, -1, 1.79], [6.71, -0.84, 1.67], [6.35, -0.62, 1.36], [5.98, -0.4, 1.01], [5.67, -0.21, 0.67], [5.56, -0.14, 0.53], [5.48, -0.14, 0.2], [5.46, -0.14, -0.1]],
};
/** Swinging ropes with stepping discs: how far along the west and south legs, and the heights of the discs on each. */
const DISCS: [V, V, [number, number[]][]][] = [
  [[6.97, -1, 0], [4.39, -1.44, 0], [[0.26, []], [0.43, [0.5]], [0.58, [0.78, 1.52]], [0.78, [0.39, 1.2]]]],
  [[6.95, -2.37, 0], [7.14, -4.22, 0], [[0.45, [0.42]], [0.72, [0.73, 1.52]], [0.88, [0.38, 1.17]]]],
];
const RINGS: [V, V, number[]][] = [[[6.97, -1, 0], [6.84, 0.92, 0], [0.19, 0.38, 0.58, 0.78]], [[6.95, -2.37, 0], [9.55, -1.84, 0], [0.31, 0.47, 0.62, 0.79]]];
const archTop = (t: number): number => 1.8 + 0.14 * Math.sin(Math.PI * Math.min(1, t * 1.05));
function deckAt(s: number, k: number, z: number): V { const D = DECK; return [D.slideR[0] + D.u[0] * s + D.w[0] * k, D.slideR[1] + D.u[1] * s + D.w[1] * k, z]; }
function spider(b: IconSoup): void {
  const D = DECK;
  for (const leg of Object.values(LEGS)) tube(b, smooth(leg, 3), 0.062, STEEL);
  // deck, blue panels by the slide and bars behind them
  const floor = (z: number, hex: string): void => b.sheet(deckAt(0, 0, z), deckAt(D.long, 0, z), deckAt(D.long, D.wide, z), deckAt(0, D.wide, z), hex);
  floor(D.floor, STEEL_DARK); floor(D.floor - 0.05, STEEL_DARK);
  for (const k of [0, D.wide]) {
    b.bar(deckAt(0, k, D.floor - 0.02), deckAt(D.long, k, D.floor - 0.02), 0.06, STEEL, 6); b.bar(deckAt(-0.05, k, D.rail), deckAt(D.long, k, D.rail), 0.055, STEEL, 8);
    b.sheet(deckAt(0.05, k, D.floor), deckAt(D.panel, k, D.floor), deckAt(D.panel, k, D.rail - 0.03), deckAt(0.05, k, D.rail - 0.03), k ? BLUE_IN : BLUE);
    for (let s = D.panel + 0.07; s < D.long + 0.02; s += 0.115) b.bar(deckAt(s, k, D.floor), deckAt(s, k, D.rail), 0.024, STEEL, 5);
  }
  // the hoop over the top of the slide
  tube(b, Array.from({ length: 11 }, (_, i): V => { const a = Math.PI * i / 10; return deckAt(0, D.wide / 2 - Math.cos(a) * D.wide / 2, D.rail + Math.sin(a) * 0.34); }), 0.045, STEEL);
  // ladder: two rails that spread to the ground, four rungs
  const rail = (k: number, foot: V): V[] => smooth([deckAt(D.long, k, D.floor), mix(deckAt(D.long, k, D.floor), foot, 0.3), mix(deckAt(D.long, k, D.floor), foot, 0.65), foot].map((p, i): V => [p[0], p[1], p[2] - [0, 0.1, 0.09, 0][i]]), 4);
  const l = rail(0, [4.52, -3.33, -0.02]), r = rail(D.wide, [5.27, -4.06, -0.02]);
  tube(b, l, 0.055, STEEL); tube(b, r, 0.055, STEEL); for (const i of [2, 4, 6, 8]) b.bar(l[i], r[i], 0.035, STEEL, 6);
  for (const [p, q, ts] of RINGS) for (const t of ts) {
    const at = mix(p, q, t), l2 = Math.hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / l2, (q[1] - p[1]) / l2];
    b.bar([at[0], at[1], archTop(t)], [at[0], at[1], 1.66], 0.014, STEEL_DARK, 4);
    tube(b, Array.from({ length: 11 }, (_, i): V => { const a = Math.PI * 2 * i / 10; return [at[0] + d[0] * Math.cos(a) * 0.075, at[1] + d[1] * Math.cos(a) * 0.075, 1.59 + Math.sin(a) * 0.075]; }), 0.022, STEEL, 5);
  }
  for (const [p, q, rows] of DISCS) for (const [t, zs] of rows) { const at = mix(p, q, t); b.bar([at[0], at[1], -0.05], [at[0], at[1], archTop(t)], 0.016, STEEL_DARK, 4); for (const z of zs) b.drum(at[0], at[1], z - 0.015, z + 0.015, 0.17, STEEL_DARK, 12, STEEL); }
  // two rubber belts, each slung from the deck to a low leg
  for (const [top, a, low, c, end] of [
    [[6.39, -1.04, 1.79], [6.4, -0.9, 0.86], [6.14, -0.49, 0.37], [5.68, -0.6, 0.62], [5.62, -0.3, 0.68]],
    [[7.67, -1.96, 1.85], [7.94, -1.72, 0.87], [8.31, -1.98, 0.42], [8.28, -2.46, 0.72], [8.2, -3.0, 0.66]],
  ] as [V, V, V, V, V][]) {
    const line = smooth([a, mix(a, low, 0.55).map((q, i) => i === 2 ? q - 0.06 : q) as V, low, mix(low, c, 0.6).map((q, i) => i === 2 ? q - 0.05 : q) as V, c], 3), d = [c[1] - a[1], a[0] - c[0]], n = Math.hypot(d[0], d[1]), o = [d[0] / n * 0.2, d[1] / n * 0.2];
    for (let i = 0; i + 1 < line.length; i++) { const e = (p: V, k: number): V => [p[0] + o[0] * k, p[1] + o[1] * k, p[2]]; b.sheet(e(line[i], -1), e(line[i + 1], -1), e(line[i + 1], 1), e(line[i], 1), BELT, '#24282b'); }
    for (const k of [-1, 1]) { b.bar([a[0] + o[0] * k, a[1] + o[1] * k, a[2]], top, 0.016, CHAIN, 4); b.bar([c[0] + o[0] * k, c[1] + o[1] * k, c[2]], end, 0.016, CHAIN, 4); }
  }
}
/** Along the slide from its top: distance, height of the cheeks and of the bed. */
export const SLIDE: [number, number, number][] = [[-0.05, 1.77, 1.19], [0.2, 1.5, 1.14], [0.9, 0.99, 0.72], [1.4, 0.66, 0.4], [1.8, 0.5, 0.25], [2.15, 0.45, 0.17], [2.6, 0.45, 0.14], [2.88, 0.32, 0.13]];
function slide(b: IconSoup): void {
  const top: [V, V] = [[7.21, -0.93, 0], [7.59, -1.41, 0]], end: [V, V] = [[9.23, 1.07, 0], [9.66, 0.67, 0]];
  const at = (k: number, s: number, z: number): V => { const p = mix(top[k], end[k], s / 2.86); return [p[0], p[1], z]; };
  for (let i = 0; i + 1 < SLIDE.length; i++) {
    const [s, c, d] = SLIDE[i], [s1, c1, d1] = SLIDE[i + 1];
    b.sheet(at(0, s, d), at(1, s, d), at(1, s1, d1), at(0, s1, d1), '#dfe5e7', STEEL_DARK);
    for (const k of [0, 1]) { b.sheet(at(k, s, d - 0.04), at(k, s1, d1 - 0.04), at(k, s1, c1), at(k, s, c), STEEL, k ? STEEL : STEEL_DARK); b.bar(at(k, s, c), at(k, s1, c1), 0.03, '#dfe5e7', 5); }
  }
  b.sheet(at(0, 2.88, -0.1), at(1, 2.88, -0.1), at(1, 2.88, 0.13), at(0, 2.88, 0.13), STEEL_DARK);
}
export const SWING = { east: [[-9.11, 1.5, 0], [-8.88, 0.16, 0], [-9.38, 0.47, 2.22]], west: [[-12.05, -0.81, 0], [-12.24, 0.44, 0], [-11.78, 0.01, 2.23]], basket: [-10.57, 0.28], rim: 0.68, radius: 0.6 } as const;
function swing(b: IconSoup): void {
  for (const [straight, bent, top] of [SWING.east, SWING.west] as unknown as [V, V, V][]) { // one straight leg and one bent one
    b.bar([straight[0], straight[1], -0.1], [top[0], top[1], 2.55], 0.12, LARCH, 4);
    const m = mix(bent, top, 0.55), d = [bent[0] - straight[0], bent[1] - straight[1]], l = Math.hypot(d[0], d[1]);
    tube(b, smooth([[bent[0], bent[1], -0.1], [m[0] + d[0] / l * 0.24, m[1] + d[1] / l * 0.24, 1.2], [top[0] + d[0] / l * 0.05, top[1] + d[1] / l * 0.05, 2.45]], 4), 0.12, '#c68a45', 4);
    b.blob([top[0], top[1], 2.24], [0.13, 0.13, 0.13], '#a9c2a4', 6);
  }
  const [e, w] = [SWING.east[2], SWING.west[2]] as unknown as [V, V]; b.bar(e, w, 0.09, STEEL_DARK, 8);
  const [x, y] = SWING.basket, R = SWING.radius, z = SWING.rim, N = 18, rows: [number, number][] = [[1, 0], [0.96, -0.09], [0.78, -0.18], [0.45, -0.26], [0, -0.28]];
  const p = (i: number, [r, dz]: [number, number]): V => [x + Math.cos(i / N * Math.PI * 2) * R * r, y + Math.sin(i / N * Math.PI * 2) * R * r, z + dz];
  for (let i = 0; i < N; i++) { b.bar(p(i, rows[0]), p(i + 1, rows[0]), 0.09, BLACK, 6); for (let k = 0; k + 1 < rows.length; k++) b.sheet(p(i, rows[k + 1]), p(i + 1, rows[k + 1]), p(i + 1, rows[k]), p(i, rows[k]), BLACK, '#3a3f44'); }
  for (const [t, a] of [[0.17, 0.6], [0.17, -0.6], [0.83, Math.PI - 0.6], [0.83, Math.PI + 0.6]]) { const h = mix(e, w, t), g = Math.atan2(e[1] - w[1], e[0] - w[0]) + a; b.bar(h, [x + Math.cos(g) * R, y + Math.sin(g) * R, z + 0.03], 0.02, BLACK, 4); }
}
/** The climbing boar: a head and a rear of boards on round posts, with a rope net between them for its belly. */
export const BOAR = { head: [[-6.01, 5.3, 0], [-5.8, 5.22, 0.97], [-5.89, 4.76, 0], [-5.71, 4.8, 0.96]], rear: [[-6.82, 5.1, 0], [-6.82, 5.1, 0.98], [-6.62, 4.54, 0], [-6.65, 4.54, 1]], back: [[-7.22, 4.94, 0], [-7.34, 4.9, 0.79], [-7.07, 4.38, 0], [-7.21, 4.45, 0.77]], nose: [[-5.16, 5.27], [-5.08, 4.99]] } as const;
function boar(b: IconSoup): void {
  const post = (a: V, c: V): void => b.bar(mix(a, c, -0.1), c, 0.11, WOOD_GREY, 8, 0.1);
  const [ha, hb, hc, hd] = BOAR.head as unknown as V[], [ra, rb, rc, rd] = BOAR.rear as unknown as V[], [ba, bb, bc, bd] = BOAR.back as unknown as V[];
  for (const [p, q] of [[ha, hb], [hc, hd], [ra, rb], [rc, rd], [ba, bb], [bc, bd]]) post(p, q);
  // head: a wedge of boards down to a red snout, a roof of planks, eyes and two black ears
  const at = (p: V, q: V, z: number): V => mix(p, q, z / q[2]), [n0, n1] = BOAR.nose, sideOf = (p: V, q: V, n: readonly number[]): void => {
    const t: V = at(p, q, 0.92), u: V = at(p, q, 0.33), tip: V = [n[0], n[1], 0.54], tipLow: V = [n[0], n[1], 0.43], k = 0.8;
    b.sheet(u, mix(u, tipLow, k), mix(t, tip, k), t, WOOD); b.sheet(mix(u, tipLow, k), tipLow, tip, mix(t, tip, k), '#8d4a38');
    const e = mix(mix(u, tipLow, 0.6), mix(t, tip, 0.6), 0.65); b.blob(e, [0.028, 0.028, 0.028], BLACK, 6);
    const ear = mix(t, tip, 0.28); b.blob([ear[0], ear[1], ear[2] + 0.05], [0.09, 0.03, 0.12], BLACK, 7);
  };
  sideOf(ha, hb, n0); sideOf(hc, hd, n1);
  b.sheet(at(ha, hb, 0.94), [n0[0], n0[1], 0.56], [n1[0], n1[1], 0.56], at(hc, hd, 0.94), ROOF); b.sheet([n0[0], n0[1], 0.43], [n1[0], n1[1], 0.43], [n1[0], n1[1], 0.55], [n0[0], n0[1], 0.55], '#8d4a38');
  b.sheet(at(ha, hb, 0.33), at(hc, hd, 0.33), [n1[0], n1[1], 0.43], [n0[0], n0[1], 0.43], WOOD);
  // rear: a board wall each side with climbing grips, planks over it, a rope tail
  for (const [p, q, r, s, grips] of [[ra, rb, ba, bb, true], [rc, rd, bc, bd, false]] as [V, V, V, V, boolean][]) {
    b.sheet(at(p, q, 0.07), at(r, s, 0.07), at(r, s, 0.76), at(p, q, 0.95), WOOD_GREY); for (const t of [0.25, 0.5, 0.75]) b.bar(mix(at(p, q, 0.07), at(p, q, 0.95), t), mix(at(r, s, 0.07), at(r, s, 0.76), t), 0.012, '#857a69', 4);
    if (grips) for (const [u, z, hex] of [[0.33, 0.72, '#7fb043'], [0.68, 0.45, '#efb92f'], [0.33, 0.24, '#ee7a34']] as [number, number, string][]) { const g = mix(at(p, q, z), at(r, s, z), u); b.blob([g[0] - 0.02, g[1] + 0.05, z], [0.05, 0.05, 0.05], hex, 7); }
  }
  b.sheet(at(ra, rb, 0.98), at(rc, rd, 0.98), at(bc, bd, 0.79), at(ba, bb, 0.79), ROOF); b.sheet(at(ba, bb, 0.42), at(bc, bd, 0.42), at(bc, bd, 0.74), at(ba, bb, 0.74), WOOD);
  const tail = mix(at(ba, bb, 0.72), at(bc, bd, 0.72), 0.5); b.bar([tail[0] - 0.05, tail[1], 0.72], [tail[0] - 0.06, tail[1], 0.4], 0.02, BLACK, 5); b.blob([tail[0] - 0.06, tail[1], 0.38], [0.035, 0.035, 0.035], BLACK, 6);
  // belly: four rows each side, chain at the ends and rope between, tied by one upright
  for (const [p, q, r, s] of [[ha, hb, ra, rb], [hc, hd, rc, rd]]) {
    const rows = [0.08, 0.36, 0.63, 0.88].map(z => { const e = at(p, q, z), f = at(r, s, z), m: V = [(e[0] + f[0]) / 2, (e[1] + f[1]) / 2, z - 0.05]; b.bar(e, mix(e, m, 0.5), 0.018, CHAIN, 4); b.bar(mix(e, m, 0.5), m, 0.022, BLACK, 5); b.bar(m, mix(f, m, 0.5), 0.022, BLACK, 5); b.bar(mix(f, m, 0.5), f, 0.018, CHAIN, 4); b.blob(m, [0.03, 0.03, 0.03], BLACK, 6); return m; });
    tube(b, rows, 0.022, BLACK, 5);
  }
}
/** The crocodile, carved from one log: [along from the snout, half width, back height]. */
export const CROC_LINE: { from: P; to: P; body: [number, number, number][] } = { from: [0.9, 1.42], to: [0.38, -1.85], body: [[0.38, 0.17, 0.33], [0.55, 0.2, 0.4], [0.83, 0.23, 0.44], [1.33, 0.25, 0.45], [1.83, 0.22, 0.4], [2.23, 0.18, 0.31], [2.7, 0.14, 0.24], [3.31, 0.1, 0.19]] };
function crocodile(b: IconSoup): void {
  const { from, to, body } = CROC_LINE, l = Math.hypot(to[0] - from[0], to[1] - from[1]), d = [(to[0] - from[0]) / l, (to[1] - from[1]) / l], at = (s: number, k: number, z: number): V => [from[0] + d[0] * s - d[1] * k, from[1] + d[1] * s + d[0] * k, z];
  const ring = ([s, w, h]: [number, number, number]): V[] => [at(s, -w, -0.05), at(s, -w * 1.08, h * 0.45), at(s, -w * 0.7, h * 0.85), at(s, 0, h), at(s, w * 0.7, h * 0.85), at(s, w * 1.08, h * 0.45), at(s, w, -0.05)];
  for (let i = 0; i + 1 < body.length; i++) { const p = ring(body[i]), q = ring(body[i + 1]); for (let k = 0; k < 6; k++) b.sheet(p[k], q[k], q[k + 1], p[k + 1], k === 2 || k === 3 ? CROC_TOP : CROC); }
  for (const e of [ring(body[0]), ring(body[body.length - 1])]) for (let k = 1; k < 6; k++) { b.tri(e[0], e[k], e[k + 1], '#a87a55'); b.tri(e[0], e[k + 1], e[k], '#a87a55'); }
  const jaw = (z0: number, z1: number, h: number, hex: string): void => { const s = (x: number, w: number, z: number): V[] => [at(x, -w, z), at(x, w, z), at(x, w, z + h), at(x, -w, z + h)], p = s(0.4, 0.15, z0), q = s(0, 0.07, z1); for (let k = 0; k < 4; k++) b.sheet(p[k], q[k], q[(k + 1) % 4], p[(k + 1) % 4], hex); b.sheet(q[0], q[1], q[2], q[3], hex); };
  jaw(0.19, 0.27, 0.12, CROC); jaw(0, 0, 0.08, CROC); // open mouth
  for (let i = 0; i < 5; i++) for (const k of [-1, 1]) { b.bar(at(0.05 + i * 0.065, k * (0.075 + i * 0.012), 0.27 - i * 0.011), at(0.05 + i * 0.065, k * (0.075 + i * 0.012), 0.22 - i * 0.011), 0.035, '#e0c7a5', 4, 0.01); b.bar(at(0.05 + i * 0.065, k * (0.075 + i * 0.012), 0.07), at(0.05 + i * 0.065, k * (0.075 + i * 0.012), 0.13), 0.035, '#e0c7a5', 4, 0.01); }
  for (const k of [-1, 1]) {
    b.blob(at(0.42, k * 0.1, 0.39), [0.045, 0.05, 0.045], CROC, 6);
    for (const [s, r] of [[0.8, 0.13], [1.8, 0.13]]) { b.bar(at(s, k * 0.2, 0.26), at(s + 0.28, k * 0.27, 0.12), r, CROC, 6, 0.09); b.bar(at(s + 0.28, k * 0.27, 0.12), at(s + 0.08, k * 0.32, 0.03), 0.09, CROC, 6, 0.07); }
  }
  for (let i = 0; i < 9; i++) { const s = 0.75 + i * 0.27, h = body.reduce((q, r) => Math.abs(r[0] - s) < Math.abs(q[0] - s) ? r : q)[2]; b.bar(at(s, -0.16, h * 0.86), at(s, 0.16, h * 0.86), 0.02, '#8f7b63', 4); }
}
/** The seesaw: a log on one fat spring, a handle and foot rests for each rider. */
function seesaw(b: IconSoup): void {
  const p: V = [0.11, -5.56, 0.47], q: V = [-1.18, -4.79, 0.48], m = mix(p, q, 0.5), l = Math.hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
  b.bar(p, q, 0.12, WOOD, 10); b.drum(m[0], m[1], -0.05, 0.03, 0.14, STEEL_DARK, 12);
  tube(b, Array.from({ length: 31 }, (_, i): V => [m[0] + Math.cos(i * 0.9) * 0.085, m[1] + Math.sin(i * 0.9) * 0.085, 0.03 + i / 30 * 0.36]), 0.03, STEEL, 5);
  for (const k of [-1, 1]) {
    const at = (s: number, o: number, z: number): V => [m[0] + d[0] * s * k - d[1] * o, m[1] + d[1] * s * k + d[0] * o, z];
    tube(b, [at(0.22, 0, 0.5), at(0.2, 0, 0.68), at(0.27, 0, 0.73)], 0.03, STEEL, 6); b.bar(at(0.27, -0.12, 0.73), at(0.27, 0.12, 0.73), 0.03, STEEL, 6);
    tube(b, [at(0.12, 0, 0.4), at(0.24, 0, 0.27), at(0.36, 0, 0.25)], 0.03, STEEL, 6); b.bar(at(0.34, -0.15, 0.25), at(0.34, 0.15, 0.25), 0.035, STEEL, 6);
  }
}
/** The slatted bench and the litter bin in the brick corner. */
function corner(b: IconSoup): void {
  const e: P = [4.22, 4.42], w: P = [2.08, 5.06], at = (t: number, o: number, z: number): V => [w[0] + (e[0] - w[0]) * t + o * 0.287, w[1] + (e[1] - w[1]) * t + o * 0.958, z];
  for (let i = 0; i < 4; i++) b.bar(at(0, -0.22 + i * 0.12, 0.45), at(1, -0.22 + i * 0.12, 0.45), 0.08, WOOD_GREY, 4);
  for (let i = 0; i < 3; i++) b.bar(at(0, 0.24 + i * 0.03, 0.56 + i * 0.12), at(1, 0.24 + i * 0.03, 0.56 + i * 0.12), 0.08, WOOD_GREY, 4);
  for (const t of [0.15, 0.85]) { b.bar(at(t, -0.05, 0), at(t, -0.05, 0.42), 0.09, STEEL_DARK, 4); b.bar(at(t, 0.18, 0.4), at(t, 0.31, 0.84), 0.05, STEEL_DARK, 4); }
  b.drum(5.56, 4.35, 0, 0.98, 0.2, '#3a3f42', 12); b.drum(5.56, 4.35, 0.98, 1.12, 0.21, '#9aa2a5', 12);
}

export const TIMORPLEIN: PlayPlace = {
  id: 'timorplein', name: 'Timorplein spider frame and crocodile', kind: 'playground', origin: [52.36545, 4.93484], outline: TURF_EDGE, pands: [],
  noBench: [[0, 6.5], [14, 3], [14, -5], [0, 2]], // one is modelled, one is not there
  noWall: [[-15.5, -12], [18, -12], [18, 3], [-15.5, 3]], // the seat wall is one of the place's own models
  parts: ([['turf', turf], ['tracks', tracks], ['wall', seatWall], ['spider', spider], ['slide', slide], ['swing', swing], ['boar', boar], ['crocodile', crocodile], ['seesaw', seesaw], ['corner', corner]] as const).map(([id, build]) => ({ id, foot: [0, 0], build })),
  photos: ['Aerial photo 2026 (PDOK)', 'Panoramas 26 September 2025', 'Aerial photo 2025 (PDOK)', 'Panoramas 16 September 2024'],
  unconfirmed: ['The painted red tracks are worn: each is drawn as the same plain splash, in its own place.', 'The south side of the boar, which every photo shows from the north, is drawn like its north side without the grips.', 'The stepping discs on the south leg are placed to about 15 cm.'],
};
