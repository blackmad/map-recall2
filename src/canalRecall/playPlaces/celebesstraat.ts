// The playground on the Celebesstraat, between the street and the railway bank: a swing, a sprung arc to rock on, an arch
// of rungs between two posts with a seat round each, a ladder slide and a slide in a climbing shell, all on green turf,
// with benches, bins, slab paving and the green railing with young privet along the street. It was renewed in 2025.
//
// How it was read (+x east, +y north): 25 points in one fit over eight panoramas of 26 September 2025 (0.16 degrees on
// average); the slides, the arch and the railing lie within 0.2 m of the same things in the 2026 aerial photo. Outlines of
// the slides, the arch and the arc were traced on the photos square to them.
import { IconSoup, type V } from '../streetIcons/soup';
import type { PlayPart, PlayPlace } from './types';
import { coil, drape, fill, slab, smooth, tube } from './shapes';

type P = [number, number];
const STEEL = '#c9d2d5', BRIGHT = '#dfe5e8', DARK = '#2c3438', BLACK = '#23282b', LIME = '#a9c83c', LIME_EDGE = '#8fab2f', GREY = '#7d8286', GREY_EDGE = '#6b7074', CHUTE = '#a9bccb', RED = '#d9693f', ORANGE = '#e9982f';
const GREEN = '#1f4738', TURF = '#83a845', TURF_EDGE = '#6f8f3a', SLABS = '#b4b5ae', BENCH = '#2f5a4e';
const mirror = (pts: P[]): P[] => [...pts, ...[...pts].reverse().filter(([x]) => Math.abs(x) > 1e-6).map(([x, z]): P => [-x, z])];
/** A part whose model runs along +x from `from` towards `to`. */
const along = (id: string, from: P, to: P, build: (b: IconSoup, length: number) => void): PlayPart => {
  const d: P = [to[0] - from[0], to[1] - from[1]];
  return { id, foot: from, yaw: Math.atan2(d[1], d[0]), build: b => build(b, Math.hypot(...d)) };
};

/** The swing about the middle of its beam: two masts of two legs that flare outwards, and two seats on chains. */
export const SWING = { middle: [-5.52, 6.18] as P, along: [0.784, 0.621] as P, beam: 2.19, legs: [[2.2, 0], [1.65, 0.14], [1.15, 0.33], [0.6, 0.61], [0, 1], [-0.1, 1.07]] as P[] };
function swing(b: IconSoup): void {
  for (const m of [-1, 1]) for (const n of [-1, 1]) tube(b, smooth(SWING.legs.map(([z, f]): V => [m * (1.07 + 0.66 * f), n * (0.07 + 0.85 * f), z]), 3), 0.068, STEEL);
  b.bar([-1.12, 0, SWING.beam], [1.12, 0, SWING.beam], 0.065, BRIGHT, 8);
  for (const m of [-1, 1]) { b.box(m * 1.07 - 0.04, -0.11, 2.13, m * 1.07 + 0.04, 0.11, 2.24, STEEL); seat(b, m * 0.565); }
}
function seat(b: IconSoup, x: number): void {
  for (const s of [-1, 1]) {
    const cx = x + s * 0.215, n = 38;
    b.bar([cx, 0, 2.16], [cx, 0, 2.08], 0.03, DARK, 5);
    for (let i = 0; i < n; i++) { const z = 0.47 + 1.62 * i / n, h = 1.62 / n; b.bar([cx - (i % 2) * 0.006, (i % 2 ? 0 : 0.006), z], [cx + (i % 2) * 0.006, (i % 2 ? 0 : -0.006), z + h * 1.1], 0.013, BRIGHT, 3); }
    b.bar([cx, 0, 0.42], [cx, 0, 0.49], 0.035, DARK, 5);
  }
  b.box(x - 0.23, -0.09, 0.4, x + 0.23, 0.09, 0.44, BLACK, '#33393c');
}

/** The arc to rock on, about the middle between its two posts: half its outline, as distance from the middle and height. */
export const ARC = { middle: [-1.735, 1.73] as P, yaw: 0.268, half: [[-1.15, 0.45], [-1.09, 0.71], [-0.94, 1.0], [-0.75, 1.23], [-0.47, 1.41], [-0.16, 1.495], [0, 1.505]] as P[] };
function arc(b: IconSoup): void {
  const line = mirror(ARC.half);
  for (const y of [-0.25, 0.25]) {
    tube(b, smooth(line.map(([x, z]): V => [x, y, z]), 3), 0.058, DARK);
    b.bar([0, y, -0.1], [0, y, 1.03], 0.13, '#b7c6c9', 14); b.drum(0, y, 1.03, 1.075, 0.088, DARK, 14);
    coil(b, 0, y, 1.08, 1.42, 0.07, 0.026, 5, ORANGE); b.drum(0, y, 1.41, 1.47, 0.08, DARK, 14);
  }
  for (const m of [-1, 1]) {
    b.bar([m * 0.76, -0.25, 1.22], [m * 0.76, 0.25, 1.22], 0.045, DARK, 8);
    b.bar([m * 1.15, -0.27, 0.46], [m * 1.15, 0.27, 0.46], 0.035, STEEL, 8); b.bar([m * 1.15, -0.15, 0.46], [m * 1.15, 0.15, 0.46], 0.105, BLACK, 12);
    for (const s of [-0.15, 0.15]) b.bar([m * 1.15, s - 0.012, 0.46], [m * 1.15, s + 0.012, 0.46], 0.125, '#394043', 12);
  }
}

/** The arch of rungs between two posts, along +x from the north post; half its outline, as distance and height. */
export const ARCH = { north: [-0.06, -1.11] as P, south: [2.6, -4.85] as P, half: [[0.03, 1.31], [0.38, 1.83], [0.85, 2.29], [1.4, 2.6], [2.0, 2.75], [2.295, 2.775]] as P[], post: 3.04 };
function arch(b: IconSoup, L: number): void {
  const c = L / 2, half = ARCH.half.map(([x, z]): P => [x - c, z]), line = smooth(mirror(half).map(([x, z]): V => [x + c, 0, z]), 4), W = 0.28;
  const shift = (p: V, y: number): V => [p[0], y, p[2]];
  for (const m of [-1, 1]) tube(b, line.map(p => shift(p, m * W)), 0.045, STEEL);
  for (let k = 0; k < 10; k++) { // the ten handles hang square to the arch
    const x = c + (k - 4.5) * 0.365, i = Math.max(1, line.findIndex(p => p[0] > x)), p = line[i - 1], q = line[i], t = (x - p[0]) / (q[0] - p[0]), z = p[2] + (q[2] - p[2]) * t, l = Math.hypot(q[0] - p[0], q[2] - p[2]), n = [(q[2] - p[2]) / l, -(q[0] - p[0]) / l];
    const at = (y: number, d: number): V => [x + n[0] * d, y, z + n[1] * d];
    tube(b, [at(W, 0), at(W, 0.09), at(0.25, 0.2), at(0.21, 0.27), at(0.15, 0.29), at(-0.15, 0.29), at(-0.21, 0.27), at(-0.25, 0.2), at(-W, 0.09), at(-W, 0)], 0.036, BRIGHT, 6);
    for (const m of [-1, 1]) b.bar([p[0] + (x - p[0]) - (q[0] - p[0]) / l * 0.045, m * W, z - (q[2] - p[2]) / l * 0.045], [x + (q[0] - p[0]) / l * 0.045, m * W, z + (q[2] - p[2]) / l * 0.045], 0.07, BLACK, 8);
  }
  for (const [x, m] of [[0, 1], [L, -1]] as const) {
    b.bar([x, 0, -0.1], [x, 0, ARCH.post - 0.03], 0.134, DARK, 14); b.drum(x, 0, ARCH.post - 0.03, ARCH.post, 0.075, RED, 14);
    for (const z of [1.31, 2.5]) b.drum(x, 0, z - 0.05, z + 0.05, 0.088, BLACK, 14);
    b.bar([x, -W, 1.31], [x, W, 1.31], 0.04, STEEL, 8);
    for (const s of [-1, 1]) {
      b.bar([x, s * (W - 0.05), 1.31], [x, s * (W + 0.03), 1.31], 0.07, BLACK, 8);
      tube(b, [[x, s * 0.08, 2.5], [x + m * 0.56, s * 0.58, 2.33], [x + m * 0.63, s * 0.61, 2.3], [x + m * 0.68, s * 0.58, 2.28], [x + m * 0.84, s * W, 2.28]], 0.04, STEEL, 7);
    }
    roundSeat(b, x, m > 0 ? Math.PI : 0);
  }
}
/** The three-cornered seat round a post, one corner towards `turn`, on three bent legs. */
function roundSeat(b: IconSoup, x: number, turn: number): void {
  const ring: P[] = [], under: P[] = [];
  for (let k = 0; k < 3; k++) for (let i = -2; i <= 2; i++) { const a = turn + k * Math.PI * 2 / 3, c = a + i * 0.5; ring.push([x + 0.36 * Math.cos(a) + 0.12 * Math.cos(c), 0.36 * Math.sin(a) + 0.12 * Math.sin(c)]); }
  under.push(...ring);
  fill(b, ring, 0.475, RED); ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; b.quad([...p, 0.445], [...q, 0.445], [...q, 0.475], [...p, 0.475], '#b8552f'); });
  for (let i = 1; i + 1 < under.length; i++) b.tri([...under[0], 0.445], [...under[i + 1], 0.445], [...under[i], 0.445], '#5a3a2c');
  for (let k = 0; k < 3; k++) { const a = turn + k * Math.PI * 2 / 3; tube(b, smooth([[0.2, 0.445], [0.24, 0.3], [0.2, 0.17], [0.28, 0.06], [0.31, -0.08]].map(([r, z]): V => [x + r * Math.cos(a), r * Math.sin(a), z]), 3), 0.034, STEEL, 6); }
}

const bolts = (b: IconSoup, pts: P[], y: number): void => { for (const [x, z] of pts) for (const m of [-1, 1]) b.bar([x, m * y, z], [x, m * (y + 0.018), z], 0.036, BLACK, 7, 0.026); };
const chute = (b: IconSoup, line: P[], w: number): void => { for (let i = 0; i + 1 < line.length; i++) { const [p, q] = [line[i], line[i + 1]]; b.sheet([p[0], -w, p[1]], [q[0], -w, q[1]], [q[0], w, q[1]], [p[0], w, p[1]], CHUTE, '#8b9399'); } };
/** The ladder slide, along +x from the foot of its ladder: outlines of the lime and the grey half of its sides. */
export const LADDER_SLIDE = {
  from: [7.655, -10.9] as P, to: [5.715, -8.1] as P,
  lime: [[0.8, 2.08], [0.95, 2.05], [1.04, 1.93], [1.05, 1.74], [1.15, 1.58], [1.5, 1.33], [1.97, 0.96], [1.91, 0.57], [1.63, 0.83], [1.46, 0.96], [1.11, 1.21], [0.85, 1.34], [0.6, 1.34], [0.5, 1.5], [0.51, 1.7], [0.63, 1.95]] as P[],
  grey: [[1.97, 0.96], [2.34, 0.67], [2.66, 0.49], [3.04, 0.38], [3.29, 0.34], [3.39, 0.26], [3.41, 0.14], [3.37, 0.03], [3.12, 0.02], [2.7, 0.15], [2.23, 0.38], [1.91, 0.57]] as P[],
  floor: [[0.62, 1.45], [1.05, 1.43], [1.5, 1.14], [2.0, 0.76], [2.35, 0.5], [2.7, 0.32], [3.05, 0.22], [3.36, 0.2], [3.4, 0.04]] as P[],
};
function ladderSlide(b: IconSoup): void {
  const { lime, grey, floor } = LADDER_SLIDE;
  for (const m of [-1, 1]) { const [y0, y1] = m < 0 ? [-0.255, -0.225] : [0.225, 0.255]; slab(b, lime, y0, y1, LIME, LIME_EDGE); slab(b, grey, y0, y1, GREY, GREY_EDGE); }
  chute(b, floor, 0.225);
  bolts(b, [[0.62, 1.4], [0.85, 1.38], [1.12, 1.26], [1.55, 0.95], [1.74, 0.85], [1.84, 0.74], [1.87, 0.87], [1.79, 0.73], [2.05, 0.6], [2.35, 0.42], [2.75, 0.24], [3.12, 0.09], [3.28, 0.08], [3.3, 0.24]], 0.255);
  const rail = (z: number): number => 0.43 * z;
  for (const y of [-0.28, 0.28]) { b.bar([rail(-0.1), y, -0.1], [rail(2.17), y, 2.17], 0.038, BRIGHT, 8); b.blob([rail(2.17), y, 2.17], [0.02, 0.02, 0.02], BRIGHT, 6); }
  b.bar([rail(2.16), -0.28, 2.16], [rail(2.16), 0.28, 2.16], 0.036, BRIGHT, 8);
  for (const z of [0.21, 0.45, 0.7, 0.95, 1.18]) b.bar([rail(z), -0.28, z], [rail(z), 0.28, z], 0.034, BRIGHT, 6);
}
/** The slide in its climbing shell, along +x from the foot of the shell. */
export const SHELL_SLIDE = {
  from: [11.4, -16.2] as P, to: [9.86, -13.94] as P,
  lime: [[0, 0], [-0.12, 0.24], [-0.18, 0.52], [-0.2, 0.81], [-0.15, 1.12], [-0.03, 1.38], [0.13, 1.58], [0.32, 1.71], [0.56, 1.78], [0.79, 1.78], [0.69, 1.62], [0.64, 1.42], [0.65, 1.15], [0.75, 0.85], [0.6, 0.82], [0.43, 0.69], [0.26, 0.43], [0.14, 0.19], [0.08, 0]] as P[],
  grey: [[0.79, 1.78], [0.98, 1.72], [1.09, 1.59], [1.14, 1.39], [1.14, 1.2], [1.24, 1.09], [1.54, 0.9], [1.88, 0.66], [2.12, 0.49], [2.29, 0.41], [2.47, 0.39], [2.64, 0.35], [2.74, 0.24], [2.76, 0.1], [2.72, 0], [2.42, 0], [2.14, 0.08], [1.76, 0.34], [1.39, 0.64], [1.11, 0.83], [0.75, 0.85], [0.65, 1.15], [0.64, 1.42], [0.69, 1.62]] as P[],
  floor: [[0.1, 0.94], [1.12, 0.94], [1.3, 0.86], [1.76, 0.52], [2.14, 0.25], [2.42, 0.17], [2.7, 0.17], [2.74, 0.02]] as P[],
};
function shellSlide(b: IconSoup): void {
  const { lime, grey, floor } = SHELL_SLIDE, w = 0.23;
  for (const m of [-1, 1]) { const [y0, y1] = m < 0 ? [-w, 0.03 - w] : [w - 0.03, w]; slab(b, lime, y0, y1, LIME, LIME_EDGE); slab(b, grey, y0, y1, GREY, GREY_EDGE); }
  chute(b, floor.slice(1), w - 0.03); b.box(0.1, 0.03 - w, 0.9, 1.12, w - 0.03, 0.94, GREY_EDGE, CHUTE);
  for (const [x, z] of [[-0.06, 0.24], [-0.08, 0.47], [-0.06, 0.7]]) b.box(x, 0.03 - w, z - 0.03, x + 0.2, w - 0.03, z, '#6f7f3a', '#7f8d58');
  b.bar([0.86, -w, 1.66], [0.86, w, 1.66], 0.034, DARK, 8);
  // The slots in the shell: three cut through, four only pressed in.
  for (const [x, z, a, dark] of [[0.23, 1.27, 0.95, 1], [0.03, 0.92, 1.25, 1], [-0.08, 0.55, 1.5, 1], [0.37, 1.44, 0.8, 0], [0.48, 1.26, 0.9, 0], [0.38, 1.05, 1.1, 0], [0.06, 0.56, 1.4, 0]] as const) for (const m of [-1, 1]) {
    const l = dark ? 0.1 : 0.07, r = dark ? 0.03 : 0.024, at = (i: number): V => { const t = i / 10 * Math.PI * 2, p = Math.cos(t) * l, q = Math.sin(t) * r; return [x + p * Math.cos(a) - q * Math.sin(a), m * (w + 0.003), z + p * Math.sin(a) + q * Math.cos(a)]; };
    for (let i = 0; i < 10; i++) { const [p, q] = m > 0 ? [at(i + 1), at(i)] : [at(i), at(i + 1)]; b.tri([x, m * (w + 0.003), z], p, q, dark ? '#4a5a22' : LIME_EDGE); }
  }
  bolts(b, [[0.03, 0.1], [0.09, 0.1], [0.12, 0.45], [0.22, 0.45], [0.29, 0.72], [0.4, 0.72], [0.48, 0.93], [0.63, 0.92], [0.86, 0.89], [1.0, 0.88], [1.1, 0.9], [1.4, 0.71], [1.86, 0.41], [2.2, 0.18], [2.55, 0.18], [2.68, 0.07]], w);
}

/** The green railing, along +x: a square post every 2.17 m, a flat handrail, thin uprights; street side on +y. */
function railing(b: IconSoup, L: number, n: number, privet = true): void {
  for (let k = 0; k <= n; k++) { const x = L * k / n; b.box(x - 0.045, -0.045, -0.2, x + 0.045, 0.045, 1.02, GREEN); b.box(x - 0.055, -0.055, 1.02, x + 0.055, 0.055, 1.045, GREEN, '#2b5b49'); }
  for (let k = 0; k < n; k++) {
    const x0 = L * k / n + 0.045, x1 = L * (k + 1) / n - 0.045;
    b.box(x0, -0.03, 0.93, x1, 0.03, 0.965, GREEN, '#2f6350'); b.box(x0, -0.012, 0.09, x1, 0.012, 0.13, GREEN);
    for (let i = 1; i < 15; i++) { const x = x0 + (x1 - x0) * i / 15; b.bar([x, 0, 0.11], [x, 0, 0.94], 0.022, GREEN, 4); }
  }
  if (!privet) return;
  const m = Math.round(L / 0.24);
  for (let i = 0; i < m; i++) { // young privet, a few loose shoots a plant, some higher than the rail
    const x = L * (i + 0.5) / m + ((i * 7) % 5 - 2) * 0.02, h = 0.45 + 0.5 * ((i * 13) % 11) / 10, y = 0.2 + ((i * 5) % 7) * 0.02, lean = ((i * 3) % 5 - 2) * 0.03;
    b.bar([x, y, -0.05], [x + lean, y, h], 0.012, '#6d6a48', 3);
    for (let k = 0; k < 4; k++) { const f = 0.3 + 0.7 * k / 3, s = ((i + k * 3) % 4 - 1.5) * 0.05; b.blob([x + lean * f + s, y + ((i * 3 + k * 5) % 5 - 2) * 0.03, h * f], [0.085 - 0.012 * k, 0.07 - 0.01 * k, 0.06], ['#5f7f4a', '#6f9054', '#54733f', '#7d9c5e'][(i + k) % 4], 5); }
  }
}
/** The gate, along +x from its hinges: a frame of square tube with a lock box at the far end. */
function gate(b: IconSoup, L: number): void {
  const x0 = 0.09, x1 = L - 0.09;
  for (const x of [x0, x1]) b.box(x - 0.022, -0.022, 0.1, x + 0.022, 0.022, 0.96, GREEN);
  for (const z of [0.1, 0.92]) b.box(x0, -0.022, z, x1, 0.022, z + 0.044, GREEN, '#2f6350');
  for (let i = 1; i < 7; i++) { const x = x0 + (x1 - x0) * i / 7; b.bar([x, 0, 0.12], [x, 0, 0.94], 0.022, GREEN, 4); }
  b.box(x1 - 0.12, -0.035, 0.72, x1 + 0.01, 0.035, 0.92, '#1b3a2f'); b.bar([x1 - 0.07, -0.035, 0.84], [x1 - 0.07, -0.09, 0.84], 0.02, BRIGHT, 6); b.bar([x1 - 0.07, -0.09, 0.84], [x1 - 0.19, -0.09, 0.84], 0.02, BRIGHT, 6);
  for (const z of [0.22, 0.8]) b.box(0.03, -0.03, z, x0 + 0.03, 0.03, z + 0.07, GREEN);
}
/** A bench of green slats, its long side on x and its front to -y; (0, 0) lies below the middle of the back's top. */
function bench(b: IconSoup): void {
  const W = 0.97, back = [[0, 0.72], [-0.05, 0.63], [-0.1, 0.54], [-0.15, 0.46]] as P[], base = [-0.24, -0.33, -0.42, -0.51, -0.6];
  for (const [y, z] of back) b.quad([-W, y - 0.035, z - 0.07], [W, y - 0.035, z - 0.07], [W, y, z], [-W, y, z], BENCH), b.quad([W, y + 0.0, z - 0.075], [-W, y + 0.0, z - 0.075], [-W, y + 0.03, z], [W, y + 0.03, z], '#28493f');
  b.box(-W, -0.02, 0.715, W, 0.05, 0.735, BENCH, '#46766a');
  base.forEach((y, i) => b.box(-W, y - 0.036, 0.39 + (i > 3 ? 0.01 : 0), W, y + 0.036, 0.42 + (i > 3 ? 0.01 : 0), BENCH, '#3d6c60'));
  for (const x of [-0.82, 0.82]) {
    b.bar([x, -0.56, 0.4], [x, -0.6, -0.1], 0.05, BENCH); b.bar([x, -0.2, 0.4], [x, -0.12, -0.1], 0.05, BENCH);
    b.bar([x, -0.6, 0.375], [x, -0.18, 0.375], 0.045, BENCH); b.bar([x, -0.18, 0.375], [x, 0.01, 0.7], 0.045, BENCH);
  }
}
/** A tall litter bin with a slanting lid, its mouth on -y. */
function bin(b: IconSoup): void {
  const G = '#6e6b69';
  b.drum(0, 0, -0.05, 0.96, 0.225, G, 18);
  const at = (k: number, z: number, r = 0.225): V => [r * Math.cos(k / 18 * Math.PI * 2), r * Math.sin(k / 18 * Math.PI * 2), z], top = (k: number): number => 1.14 - 0.06 * Math.sin(k / 18 * Math.PI * 2);
  for (let k = 0; k < 18; k++) {
    const mouth = k >= 11 && k <= 15;
    b.quad(at(k, 0.96), at(k + 1, 0.96), at(k + 1, mouth ? 0.98 : top(k + 1)), at(k, mouth ? 0.98 : top(k)), G);
    if (mouth) { b.quad(at(k, 1.13), at(k + 1, 1.13), at(k + 1, top(k + 1)), at(k, top(k)), G); b.quad(at(k, 0.98, 0.19), at(k + 1, 0.98, 0.19), at(k + 1, 1.16, 0.19), at(k, 1.16, 0.19), BLACK); }
    b.tri([0, 0, 1.19], at(k, top(k)), at(k + 1, top(k + 1)), '#8c8987');
  }
}

/** The turf, and the grey slabs between it and the railing with a square at each end. */
export const TURF_RING: P[] = [[-6.95, 12.15], [-6.0, 11.1], [-5.2, 9.9], [-4.6, 8.6], [-3.8, 7.6], [-2.2, 6.3], [-0.4, 4.7], [1.2, 2.9], [2.2, 1.4], [2.6, 0.3], [3.3, -1.2], [4.4, -2.35], [5.6, -3.0], [6.7, -3.9], [7.45, -5.1], [7.75, -6.9], [8.4, -8.25], [9.7, -9.2], [11.2, -9.9], [12.3, -10.9], [13.2, -12.4], [13.8, -14.2], [13.85, -15.9], [13.35, -17.2], [12.5, -18.1], [11.7, -18.5], [10.3, -17.7], [8.8, -16.2], [7.5, -13.8], [5.5, -11.6], [3.2, -9.6], [1.2, -7.4], [-0.5, -5], [-1.7, -3], [-2.9, -1.2], [-4.3, 0.5], [-5.3, 1.9], [-7.1, 3.5], [-9.3, 5.5], [-10.3, 8], [-11.7, 10], [-11.8, 11.2], [-9.25, 12.35], [-7.9, 12.55]];
export const PAVING: P[] = [[-9.5, 17.05], [-1.33, 6.91], [14.73, -13.59], [15.36, -14.4], [21.1, -21.05], [19.25, -23.1], [14.4, -22.1], [12, -19.0], [11.7, -18.5], [12.5, -17.9], [13.35, -17], [13.6, -15.9], [13.6, -14.2], [13, -12.5], [12.2, -11.1], [9.7, -9.5], [8.2, -8.4], [7.5, -6.9], [7.2, -5.2], [5.6, -3.3], [4.2, -2.5], [2.4, 0.3], [1, 2.9], [-0.6, 4.6], [-4, 7.6], [-4.8, 8.6], [-6.2, 11.1], [-7.1, 11.95], [-9.25, 12.15], [-11.9, 11.0], [-12.4, 12.4], [-11.3, 14.2]];
/** The game's ground here over that at the origin, metres: it climbs towards the railway in the west. */
export const ground = (x: number, y: number): number => 0.0126 - 0.03707 * y + 0.003623 * y * y - 0.05121 * x + 0.009637 * x * y + 0.006753 * x * x;
const sheet = (ring: P[], z: number, hex: string, edge: string) => (b: IconSoup): void => {
  const on = ([x, y]: P): V => [x, y, ground(x, y) + z];
  drape(b, ring, on, hex, 2);
  const area = ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), r = area > 0 ? ring : [...ring].reverse();
  r.forEach((p, i) => { const q = r[(i + 1) % r.length], [u, w] = [on(p), on(q)]; b.quad([u[0], u[1], u[2] - 0.2], [w[0], w[1], w[2] - 0.2], w, u, edge); });
};
const step = (from: P, to: P, k: number, n: number): P => [from[0] + (to[0] - from[0]) * k / n, from[1] + (to[1] - from[1]) * k / n];
const NORTH: P = [-9.16, 17.32], FIRST: P = [-1.13, 7.07], LATCH: P = [14.93, -13.43], HINGE: P = [15.56, -14.24], CORNER: P = [21.41, -20.99];

export const CELEBESSTRAAT: PlayPlace = {
  id: 'celebesstraat', name: 'Celebesstraat playground', kind: 'playground', origin: [52.35985, 4.93352],
  outline: [[-9.2, 17.4], [15.2, -13.8], [21.5, -21], [19.4, -23.3], [11, -19], [-6, 1], [-12.5, 9], [-12.6, 14.5]], pands: [],
  parts: [
    { id: 'paving', foot: [0, 0], build: sheet(PAVING, 0.045, SLABS, '#9d9e97') },
    { id: 'turf', foot: [0, 0], build: sheet(TURF_RING, 0.06, TURF, TURF_EDGE) },
    { id: 'swing', foot: SWING.middle, yaw: Math.atan2(SWING.along[1], SWING.along[0]), build: swing },
    { id: 'arc', foot: ARC.middle, yaw: ARC.yaw, build: arc },
    along('arch', ARCH.north, ARCH.south, arch),
    along('ladder-slide', LADDER_SLIDE.from, LADDER_SLIDE.to, ladderSlide), along('shell-slide', SHELL_SLIDE.from, SHELL_SLIDE.to, shellSlide),
    ...[0, 1].map(k => along(`railing-n${k}`, step(NORTH, FIRST, k, 2), step(NORTH, FIRST, k + 1, 2), (b, L) => railing(b, L, 3))),
    ...[0, 1, 2, 3].map(k => along(`railing-${k}`, step(FIRST, LATCH, k, 4), step(FIRST, LATCH, k + 1, 4), (b, L) => railing(b, L, 3))),
    along('gate', HINGE, LATCH, gate), along('railing-s', HINGE, CORNER, (b, L) => railing(b, L, 4)), along('railing-end', CORNER, [19.42, -23.24], (b, L) => railing(b, L, 1, false)),
    // Benches: two with their backs to the railing, one in the paved square at each end.
    { id: 'bench-1', foot: [-2.51, 7.95], yaw: Math.atan2(-1.57, 1.16), build: bench }, { id: 'bench-2', foot: [9.54, -7.34], yaw: Math.atan2(-1.56, 1.12), build: bench },
    { id: 'bench-north', foot: [-10.6, 13.75], yaw: 0.54, build: bench }, { id: 'bench-south', foot: [14.25, -19.05], yaw: 0.67 + Math.PI, build: bench },
    { id: 'bin-north', foot: [-11.62, 12.35], yaw: 0.8, build: bin }, { id: 'bin-south', foot: [12.68, -20.1], yaw: 0.67 + Math.PI, build: bin },
  ],
  photos: ['Aerial photo 2026 (PDOK)', 'Panoramas 26 September 2025'],
  unconfirmed: [
    'The turf\'s edge under the bushes of the railway bank is placed to about half a metre.',
    'The railing runs on to the north along the path; it stops here a few metres past the last bench.',
    'The lamp posts come from the city\'s map; the signs on them and the no-dogs sign are left off.',
  ],
};
