// The play spot at the start of the Quellijnstraat in De Pijp: two beds of orange rubber behind low steel railings, one
// with a slide between two bent posts and a spinning pole, the other with a rope web between two bent posts.
//
// How it was read (+x east, +y north, z over the rubber): 110 clicks on feet, heads, bolts and corners in one fit over nine
// panoramas of 4 September 2024 (mean error 0.27 degrees, about 3 cm); bends, rungs, rope knots and the slide's rim were
// then read off the upright plane each stands in. The 2026 aerial photo still shows the slide and the web.
import { IconSoup, type V } from '../streetIcons/soup';
import { fill, smooth, tube } from './shapes';
import type { PlayPlace } from './types';

type P = [number, number];
const LOG = '#b5794f', STEEL = '#d5dcdf', STEEL_DARK = '#8d8f8c', RAIL = '#98a7ad', RUBBER = '#cf9640', KERB = '#8d9492', KERB_PALE = '#c4c5bf';
const ROPE = '#2f4a3d', KNOT = '#d9dedd', BIN = '#5d6366', BIN_TOP = '#7b8184', RED = '#c9353f', BLUE = '#2a5ba6', DISC = '#1f6a50';
/** The rubber lies this far over the pavement round it. */
const UP = 0.06;

export const BEDS: Record<'slide' | 'web', P[]> = {
  slide: [[-8.66, 3.45], [-8.75, -1.05], [1.75, -2.05], [2.1, 2.4]],
  web: [[7.38, 1.78], [7.05, -3.62], [13.22, -3.98], [13.8, 1.12]],
};
/** Railings: each line's posts in order. */
export const RAILINGS: Record<'slide' | 'web', P[]> = {
  slide: [[-8.45, 1.22], [-8.25, 3.08], [-6.26, 2.9], [-4.14, 2.68], [-2.18, 2.48], [-0.22, 2.28], [1.77, 2.09], [1.7, 0.17]],
  web: [[7.4, -0.49], [7.55, 1.54], [9.57, 1.35], [11.57, 1.08], [13.57, 0.92], [13.4, -1.2]],
};

function bed(b: IconSoup, ring: readonly P[]): void {
  const n = ring.length, c: P = [ring.reduce((s, p) => s + p[0], 0) / n, ring.reduce((s, p) => s + p[1], 0) / n];
  const inner = ring.map(([x, y]): P => [x + (x > c[0] ? -0.13 : 0.13), y + (y > c[1] ? -0.15 : 0.09)]);
  for (let i = 0; i < n; i++) {
    const [p, q, r, s] = [ring[i], ring[(i + 1) % n], inner[(i + 1) % n], inner[i]], hex = i === 1 ? KERB_PALE : KERB, z = -0.01;
    b.quad([...p, -0.35], [...q, -0.35], [...q, z], [...p, z], hex); b.quad([...p, z], [...q, z], [...r, z], [...s, z], hex);
  }
  fill(b, inner, 0, RUBBER);
}
function railing(b: IconSoup, posts: readonly P[]): void {
  for (const [x, y] of posts) b.box(x - 0.03, y - 0.03, -0.2, x + 0.03, y + 0.03, 0.83, RAIL);
  for (let i = 0; i + 1 < posts.length; i++) {
    const [p, q] = [posts[i], posts[i + 1]], n = Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.125), at = (t: number, z: number): V => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, z];
    b.bar(at(0, 0.77), at(1, 0.77), 0.05, RAIL); b.bar(at(0, 0.09), at(1, 0.09), 0.035, RAIL);
    for (let k = 1; k < n; k++) b.bar(at(k / n, 0.09), at(k / n, 0.76), 0.018, RAIL, 4);
  }
}
/** A round "no bicycles" plate on a railing, facing (nx, ny). */
function plate(b: IconSoup, x: number, y: number, nx: number, ny: number): void {
  const z = 0.56, at = (r: number, a: number, o: number): V => [x + nx * o - ny * Math.cos(a) * r, y + ny * o + nx * Math.cos(a) * r, z + Math.sin(a) * r], N = 20;
  const disc = (r: number, o: number, hex: string, back = false): void => { for (let i = 0; i < N; i++) { const [p, q] = [i, i + 1].map(k => at(r, k * 2 * Math.PI / N, o)); if (back) b.tri(at(0, 0, o), q, p, hex); else b.tri(at(0, 0, o), p, q, hex); } };
  disc(0.2, 0.045, RED); disc(0.165, 0.05, BLUE); disc(0.2, 0.04, RAIL, true);
  const flat = (u: number, v: number): V => [x + nx * 0.056 - ny * u, y + ny * 0.056 + nx * u, z + v];
  for (const k of [-1, 1]) for (const w of [-0.035, 0.035]) { // the two small bicycles, a pair of wheels each
    const c = [k * 0.065 + w, k * 0.055]; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, e = a + Math.PI / 4, r = 0.026; b.tri(flat(c[0], c[1]), flat(c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r), flat(c[0] + Math.cos(e) * r, c[1] + Math.sin(e) * r), '#eef1f2'); }
  }
  const s = 0.012, d = 0.12; b.quad(flat(-d - s, d - s), flat(d - s, -d - s), flat(d + s, -d + s), flat(-d + s, d + s), RED);
}
/** The "smoke-free zone" sign on its pole, facing (nx, ny); the plate's foot at `low`. */
function smokeFree(b: IconSoup, x: number, y: number, nx: number, ny: number, low: number): void {
  b.bar([x, y, -0.3], [x, y, low + 0.6], 0.06, RAIL, 8); b.bar([x, y, -0.3], [x, y, 0.75], 0.09, RAIL, 8);
  const f = (u: number, v: number, o: number): V => [x + nx * o - ny * u, y + ny * o + nx * u, low + v];
  b.sheet(f(-0.2, 0, 0.04), f(0.2, 0, 0.04), f(0.2, 0.62, 0.04), f(-0.2, 0.62, 0.04), '#f4f5f3', '#aab4b8');
  const N = 18, ring = (r: number, o: number, hex: string): void => { for (let i = 0; i < N; i++) { const [a, e] = [i, i + 1].map(k => k * 2 * Math.PI / N); b.tri(f(0, 0.41, o), f(Math.cos(a) * r, 0.41 + Math.sin(a) * r, o), f(Math.cos(e) * r, 0.41 + Math.sin(e) * r, o), hex); } };
  ring(0.15, 0.045, RED); ring(0.12, 0.05, '#f4f5f3');
  b.quad(f(-0.08, 0.39, 0.055), f(0.07, 0.39, 0.055), f(0.07, 0.42, 0.055), f(-0.08, 0.42, 0.055), '#25282a');
  b.quad(f(-0.09, 0.49, 0.06), f(-0.075, 0.505, 0.06), f(0.09, 0.33, 0.06), f(0.075, 0.315, 0.06), RED); b.quad(f(-0.09, 0.49, 0.06), f(0.075, 0.315, 0.06), f(0.09, 0.33, 0.06), f(-0.075, 0.505, 0.06), RED);
}
/** The litter bin by the sign: flat to the west, round to the east, a slot under its sloping lid. */
function bin(b: IconSoup): void {
  const [x, y] = [-9.02, 2.72], N = 8, ring: P[] = [[x - 0.16, y + 0.2], [x - 0.16, y - 0.2]];
  for (let i = 0; i <= N; i++) { const a = -Math.PI / 2 + i * Math.PI / N; ring.push([x + 0.02 + Math.cos(a) * 0.19, y + Math.sin(a) * 0.2]); }
  const top = (p: P): number => 1.16 - (p[0] - x) * 0.12;
  for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length]; b.quad([...p, -0.1], [...q, -0.1], [...q, top(q)], [...p, top(p)], BIN); b.tri([...p, top(p)], [...q, top(q)], [x, y, 1.18], BIN_TOP); }
  b.quad([x - 0.165, y + 0.16, 0.86], [x - 0.165, y - 0.16, 0.86], [x - 0.165, y - 0.16, 1.05], [x - 0.165, y + 0.16, 1.05], '#23282a');
}

/** Bends of the two posts of the slide: x and y at each height, the street side first. */
export const SLIDE_POSTS: V[][] = [
  [[0.04, 0.63, -0.1], [-0.01, 0.63, 0.13], [-0.13, 0.62, 0.52], [-0.19, 0.68, 0.92], [-0.27, 0.74, 1.31], [-0.36, 0.76, 1.52], [-0.41, 0.79, 1.82], [-0.42, 0.8, 2.19]],
  [[-0.05, -0.21, -0.1], [-0.06, -0.21, 0.02], [-0.13, -0.2, 0.35], [-0.25, -0.15, 0.81], [-0.35, -0.08, 1.22], [-0.44, -0.03, 1.54], [-0.53, 0.02, 1.86], [-0.55, 0.02, 2.19]],
];
/** Along the slide from its top: distance, height of its rim, height of its underside. */
export const SLIDE: [number, number, number][] = [[0.03, 1.91, 1.38], [0.32, 1.71, 1.39], [0.47, 1.59, 1.4], [0.72, 1.4, 1.21], [1.03, 1.15, 0.97], [1.36, 0.84, 0.69], [1.61, 0.63, 0.49], [1.85, 0.47, 0.36], [2.09, 0.43, 0.32], [2.45, 0.41, 0.27], [2.68, 0.4, 0.24], [2.8, 0.33, 0.18], [2.89, 0.21, 0.08], [2.93, 0.03, -0.04]];
function slide(b: IconSoup): void {
  for (const p of SLIDE_POSTS) { tube(b, smooth(p, 3), 0.13, LOG, 10); b.blob([p[7][0], p[7][1], 2.2], [0.065, 0.065, 0.02], STEEL, 8); b.blob([p[4][0] + 0.05, p[4][1], 1.29], [0.05, 0.05, 0.035], STEEL, 6); b.blob([p[1][0] + 0.06, p[1][1], 0.1], [0.03, 0.03, 0.03], STEEL, 6); }
  // The trough: a rounded section, its rim a thin tube.
  const across: [number, number][] = [[-0.31, 1], [-0.29, 0.35], [-0.2, 0.06], [0, 0], [0.2, 0.06], [0.29, 0.35], [0.31, 1]];
  const at = ([s, rim, low]: [number, number, number], [k, h]: [number, number], drop = 0): V => [-0.4 - 0.995 * s + 0.095 * k, 0.33 + 0.095 * s + 0.995 * k, low + 0.02 + (rim - low - 0.02) * h - drop];
  for (let i = 0; i + 1 < SLIDE.length; i++) {
    const [p, q] = [SLIDE[i], SLIDE[i + 1]];
    for (let k = 0; k + 1 < across.length; k++) b.sheet(at(p, across[k]), at(p, across[k + 1]), at(q, across[k + 1]), at(q, across[k]), k === 2 || k === 3 ? '#e6eced' : STEEL, STEEL_DARK);
    for (const e of [across[0], across[6]]) b.bar(at(p, e), at(q, e), 0.03, '#e6eced', 5);
  }
  // Platform bar, the steel hoop over it, and the ladder.
  b.bar([-0.2, -0.06, 1.27], [-0.2, 0.7, 1.27], 0.05, STEEL, 6); b.quad([-0.2, 0.02, 1.29], [-0.2, 0.62, 1.29], [-0.45, 0.62, 1.42], [-0.45, 0.02, 1.42], STEEL);
  tube(b, [[-0.25, 0, 1.28], [-0.3, 0.04, 1.46], [-0.42, 0.02, 1.86], [-0.47, 0.05, 2.15], [-0.47, 0.62, 2.15], [-0.42, 0.58, 1.86], [-0.3, 0.59, 1.46], [-0.25, 0.57, 1.28]], 0.035, STEEL, 6);
  for (const y of [0.17, 0.49]) b.bar([-0.1, y, -0.05], [-0.23, y, 1.27], 0.04, STEEL, 6);
  for (const z of [0.17, 0.45, 0.72, 0.99]) b.bar([-0.12 - z * 0.09, 0.17, z], [-0.12 - z * 0.09, 0.49, z], 0.035, STEEL, 6);
}
/** The spinning pole: metres to the east of its foot at each height, all in one upright plane. */
export const SPINNER = { at: [-6.63, 0.95] as P, dir: [0.985, 0.17] as P, bends: [[0.04, 0.05], [0.04, 0.29], [0.03, 0.61], [0.06, 0.74], [0.14, 0.84], [0.2, 0.97], [0.19, 1.06], [0.08, 1.15], [-0.07, 1.23], [-0.12, 1.35], [-0.07, 1.47], [-0.02, 1.62], [-0.02, 1.8]] as [number, number][] };
function spinner(b: IconSoup): void {
  const { at: [x, y], dir, bends } = SPINNER;
  tube(b, smooth(bends.map(([s, z]): V => [x + dir[0] * s, y + dir[1] * s, z]), 3), 0.055, STEEL, 8);
  b.drum(x, y, 0.07, 0.1, 0.25, STEEL_DARK, 24, STEEL); b.drum(x, y, 0.1, 0.125, 0.275, STEEL, 24, STEEL); b.drum(x, y, 0.11, 0.132, 0.24, DISC, 24, DISC);
  b.drum(x, y, -0.05, 0.08, 0.06, STEEL_DARK, 8); b.bar([x + 0.04, y, 0.12], [x + 0.04, y, 0.24], 0.1, STEEL, 8, 0.06);
}

/** The web's own plane, metres from the west post towards the east one. */
export const WEB = { west: [9.36, -0.71] as P, east: [11.33, -1.7] as P, span: 2.2 };
const on = (s: number, z: number): V => [WEB.west[0] + (WEB.east[0] - WEB.west[0]) * s / WEB.span, WEB.west[1] + (WEB.east[1] - WEB.west[1]) * s / WEB.span, z];
/** Knots of the three hoops and the far ends of the eight ropes, clockwise from straight up as seen from the street. */
export const HOOPS: [number, number][][] = [
  [[1.13, 1.3], [0.96, 1.23], [0.83, 1.05], [0.94, 0.84], [1.12, 0.71], [1.32, 0.79], [1.42, 1.04], [1.29, 1.2]],
  [[1.13, 1.56], [0.76, 1.44], [0.56, 1.12], [0.69, 0.61], [1.11, 0.41], [1.51, 0.68], [1.61, 1.11], [1.47, 1.45]],
  [[1.13, 1.83], [0.59, 1.65], [0.29, 1.17], [0.46, 0.45], [1.07, 0.12], [1.65, 0.46], [1.87, 1.17], [1.59, 1.64]],
];
export const ENDS: [number, number][] = [[1.14, 2.27], [0.08, 2.24], [0.06, 1.22], [0.11, 0.09], [1.06, -0.02], [2.09, 0.13], [2.1, 1.25], [2.09, 2.24]];
function web(b: IconSoup): void {
  const bolt = (p: V, r = 0.035): void => b.blob(p, [r, r, r], STEEL, 6), post = (p: V[]): void => tube(b, smooth(p, 3), 0.125, LOG, 10);
  post([on(0.02, -0.1), on(0.02, 0.02), on(0.01, 0.34), on(-0.01, 0.65), on(0, 0.9), on(0.01, 1.15), on(0, 1.36), on(0.04, 1.56), on(0.06, 1.8), on(0.02, 2), on(-0.01, 2.19), on(-0.02, 2.36)]);
  post([on(2.22, -0.1), on(2.21, 0.05), on(2.18, 0.45), on(2.15, 0.9), on(2.14, 1.3), on(2.14, 1.51), on(2.11, 1.71), on(2.13, 1.96), on(2.17, 2.19), on(2.18, 2.3)]);
  post([on(2.27, 2.3), on(2.18, 2.3), on(1.93, 2.32), on(1.65, 2.26), on(1.33, 2.3), on(0.97, 2.32), on(0.58, 2.3), on(0.2, 2.29), on(-0.12, 2.3)]);
  post([[8.88, -1.85, -0.1], [8.88, -1.85, 0.12], [8.87, -1.87, 0.36], [8.85, -1.91, 0.58], [8.84, -1.94, 0.79], [8.85, -1.92, 0.99], [8.86, -1.88, 1.16], [8.87, -1.87, 1.32], [8.86, -1.88, 1.49]]);
  post([[11.7, -0.6, -0.1], [11.7, -0.6, 0.02], [11.71, -0.55, 0.35], [11.73, -0.5, 0.66], [11.73, -0.49, 0.97], [11.74, -0.47, 1.23], [11.73, -0.48, 1.53]]);
  // The low balance beams from each main post to its short one.
  post([[9.42, -0.66, 0.93], [9.24, -0.96, 0.89], [9.08, -1.2, 0.88], [9, -1.34, 0.84], [8.87, -1.57, 0.7], [8.7, -1.86, 0.62]]);
  post([[11.77, -0.44, 0.66], [11.66, -0.72, 0.76], [11.55, -0.98, 0.91], [11.44, -1.23, 0.95], [11.25, -1.69, 0.99]]);
  for (const p of [on(0, 0.93), on(2.15, 0.99), [8.72, -1.82, 0.7], [11.75, -0.48, 0.73], [8.87, -1.87, 1.42], [11.73, -0.48, 1.46], on(0, 2.32), on(2.18, 2.34)] as V[]) bolt([p[0], p[1] + 0.05, p[2]]);
  // Cables from the high heads to the low ones.
  b.bar(on(-0.02, 2.24), [8.87, -1.87, 1.44], 0.02, ROPE, 5); b.bar(on(2.2, 2.24), [11.73, -0.48, 1.48], 0.02, ROPE, 5);
  const N = 24, c: [number, number] = [1.125, 1.0], round = (i: number): V => on(c[0] + Math.sin(i * 2 * Math.PI / N) * 0.2, c[1] + Math.cos(i * 2 * Math.PI / N) * 0.2);
  for (let i = 0; i < N; i++) b.bar(round(i), round(i + 1), 0.035, STEEL, 6);
  for (let k = 0; k < 8; k++) {
    const e = ENDS[k], d = Math.hypot(e[0] - c[0], e[1] - c[1]), line: [number, number][] = [[c[0] + (e[0] - c[0]) * 0.2 / d, c[1] + (e[1] - c[1]) * 0.2 / d], HOOPS[0][k], HOOPS[1][k], HOOPS[2][k], e];
    for (let i = 0; i < 4; i++) b.bar(on(...line[i]), on(...line[i + 1]), 0.02, ROPE, 5);
    const t = 1 - Math.min(0.5, 0.09 / Math.hypot(e[0] - line[3][0], e[1] - line[3][1])); b.bar(on(line[3][0] + (e[0] - line[3][0]) * t, line[3][1] + (e[1] - line[3][1]) * t), on(...e), 0.026, KNOT, 5);
    for (const h of HOOPS) {
      const p = h[k], q = h[(k + 1) % 8], sag: [number, number] = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.05 * Math.hypot(q[0] - p[0], q[1] - p[1])];
      b.bar(on(...p), on(...sag), 0.018, ROPE, 5); b.bar(on(...sag), on(...q), 0.018, ROPE, 5); b.blob(on(...p), [0.025, 0.025, 0.025], KNOT, 5);
    }
  }
}

/** Drawn in the place's own metres, moved to the part's foot and up onto the rubber. */
const part = (id: string, foot: P, ...draw: ((b: IconSoup) => void)[]) => ({ id, foot, build: (b: IconSoup): void => { const s = new IconSoup(); for (const d of draw) d(s); b.add(s, -foot[0], -foot[1], UP); } });
const SLIDE_AT: P = [-3.3, 0.7], WEB_AT: P = [10.3, -1.2];

export const QUELLIJNSTRAAT: PlayPlace = {
  id: 'quellijnstraat', name: 'Quellijnstraat slide, spinning pole and rope web', kind: 'playground', origin: [52.35694, 4.88725],
  outline: [[-8.9, 3.6], [-8.95, -1.2], [1.8, -2.25], [7, -3.8], [13.4, -4.2], [14, 1.3], [7.2, 1.95], [2.2, 2.6]], pands: [],
  parts: [
    part('slide-bed', SLIDE_AT, b => bed(b, BEDS.slide), b => railing(b, RAILINGS.slide), b => plate(b, -6.26, 2.9, 0.09, 1), b => plate(b, -8.4, 1.62, -1, 0.1)),
    part('slide', SLIDE_AT, slide), part('spinner', SLIDE_AT, spinner),
    part('bin-and-sign', SLIDE_AT, bin, b => smokeFree(b, -8.65, 3.12, -1, 0.1, 2.03)),
    part('web-bed', WEB_AT, b => bed(b, BEDS.web), b => railing(b, RAILINGS.web), b => plate(b, 9.57, 1.35, 0.09, 1)),
    part('web', WEB_AT, web, b => smokeFree(b, 13.35, -1.45, 1, -0.1, 2.35)),
  ],
  photos: ['Panoramas 4 September 2024', 'Aerial photo 2026 (PDOK)'],
  unconfirmed: [
    'The lower half of the east post of the web, behind a blurred person in the nearest photo, follows its bends seen from the side.',
    'The words on the two smoke-free signs are left out, and the plants along the house wall are not drawn.',
  ],
};
