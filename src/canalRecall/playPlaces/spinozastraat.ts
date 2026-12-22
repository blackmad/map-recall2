// The small green play lawn on the Spinozastraat: a flower tower, a turtle to crawl through, a numbered snake and a blue ball court.
//
// How it was read (+x east, +y north, z over the ground at the origin): about 100 clicks on posts, panels, dots and court
// corners in one fit over nine panoramas of 4 December 2024 and 19 June 2025 (mean error 0.11 degrees, 3 to 5 cm); the
// court and the edge of the lawn also from the 2026 aerial photo, which agrees with the fit to about 25 cm.
import earcut from 'earcut';
import type { IconSoup, V } from '../streetIcons/soup';
import type { PlayPlace } from './types';

type P = [number, number];
const TURF = '#7f9c4f', COURT = '#3552a8', WHITE = '#eef0ec', RED = '#cf4a45', YELLOW = '#efc04a', DOT_BLUE = '#2f55ae', SKY = '#3f97d3', GREEN = '#1f8a5f', GREEN_DARK = '#17694a';
const CREAM = '#ece2b8', PETAL = '#f3dc83', PINK = '#d64a78', HOUSE = '#cf2f45', STEEL = '#aab3b7', FENCE = '#1f4a3a', MESH = '#2d7a55', BIN = '#8b867c', ORANGE = '#ee8354', SAND = '#dccb92', PURPLE = '#7c3f96', BLACK = '#2b2f33', BROWN = '#4a3a30';
const UP = 0.06; // the lawn lies this far over the game's own ground, whose bumps are up to 5 cm

/** The game's ground under the lawn, metres from the origin's: it falls to the south-east, as the real lawn does. */
export const ground = (x: number, y: number): number => -0.0127 - 0.02015 * x + 0.0229 * y - 0.00108 * x * x + 0.00372 * x * y - 0.0018 * y * y - 0.00002 * x * x * y - 0.00009 * x * y * y + 0.00013 * x ** 3 - 0.00002 * y ** 3
  + 0.1 * Math.max(0, Math.min(1, (-7.6 - y) / 1.2)) // up to the kerb the game draws across the gate
  + 0.05 * Math.max(0, Math.min(1, x - 5.2)); // and over the paving that stands up at the east side of the court
const on = ([x, y]: P, lift = 0): V => [x, y, ground(x, y) + UP + lift];

/** A flat shape laid over the sloping lawn, cut into squares of `cell` metres so that it follows it. */
function lay(b: IconSoup, ring: readonly P[], lift: number, hex: string, cell = 1.5): void {
  const tris = earcut(ring.flat()), clip = (poly: P[], axis: 0 | 1, at: number, sign: 1 | -1): P[] => {
    const out: P[] = [], d = (p: P): number => (p[axis] - at) * sign;
    poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], a = d(p), c = d(q); if (a >= 0) out.push(p); if (a >= 0 !== c >= 0) { const t = a / (a - c); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } });
    return out;
  };
  for (let t = 0; t < tris.length; t += 3) {
    let tri: P[] = [ring[tris[t]], ring[tris[t + 1]], ring[tris[t + 2]]];
    if ((tri[1][0] - tri[0][0]) * (tri[2][1] - tri[0][1]) - (tri[1][1] - tri[0][1]) * (tri[2][0] - tri[0][0]) < 0) tri = [tri[0], tri[2], tri[1]];
    const xs = tri.map(p => p[0]), ys = tri.map(p => p[1]);
    for (let i = Math.floor(Math.min(...xs) / cell); i * cell < Math.max(...xs); i++) for (let j = Math.floor(Math.min(...ys) / cell); j * cell < Math.max(...ys); j++) {
      const c = clip(clip(clip(clip(tri, 0, i * cell, 1), 0, (i + 1) * cell, -1), 1, j * cell, 1), 1, (j + 1) * cell, -1);
      for (let k = 1; k + 1 < c.length; k++) b.tri(on(c[0], lift), on(c[k], lift), on(c[k + 1], lift), hex);
    }
  }
}
const line = (b: IconSoup, p: P, q: P, w: number, lift: number, hex: string): void => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n: P = [-(q[1] - p[1]) / l * w / 2, (q[0] - p[0]) / l * w / 2]; lay(b, [[p[0] - n[0], p[1] - n[1]], [q[0] - n[0], q[1] - n[1]], [q[0] + n[0], q[1] + n[1]], [p[0] + n[0], p[1] + n[1]]], lift, hex); };
const tube = (b: IconSoup, pts: readonly V[], w: number, hex: string, sides = 6): void => { for (let i = 0; i + 1 < pts.length; i++) b.bar(pts[i], pts[i + 1], w, hex, sides); };

export const LAWN: P[] = [[-0.5, 9.7], [-2.4, 5.8], [-3.05, 4.6], [-5.5, 0.7], [-8, -3.1], [-8.1, -4.2], [-4, -5.6], [-3.3, -6.2], [-1.9, -9.3], [0.95, -10.2], [2.36, -9.6], [1.45, -6.9], [3.5, -6.4], [3.65, -5.6], [4.6, -4.3], [9.2, -2.8], [7.95, 1.8], [6.1, 6.3], [4.4, 7.5], [2, 8.6]];
/** The ball court: north-west, north-east, south-east and south-west corner, then the ends of the centre line. */
export const BALL_COURT = { ring: [[0.5, 5.85], [4.25, 7.2], [6.98, -1.03], [3.4, -2.31]] as P[], middle: [[2.08, 1.87], [5.64, 3]] as [P, P] };
/** Painted dots: x, y, radius, colour. */
export const DOTS: [number, number, number, string][] = [
  [-2.6, 1.85, 0.2, RED], [-2.27, 0.75, 0.27, YELLOW], [-0.28, 2.92, 0.26, DOT_BLUE], [0.73, 2.06, 0.18, YELLOW], [1.09, 0.82, 0.26, RED], [-1.34, -0.3, 0.19, DOT_BLUE],
  [-0.92, -1.53, 0.2, YELLOW], [-0.43, -2.65, 0.28, DOT_BLUE], [-1.21, -3.6, 0.21, RED], [-2.15, -1.75, 0.18, RED], [-2.45, -4.2, 0.25, YELLOW], [-3.95, -4.45, 0.24, DOT_BLUE], [-5.1, -4.3, 0.22, RED],
];
/** The snake's middle line from its head to its tail, half its width, and the colour and number of the piece that starts there. */
export const SNAKE: { at: P; half: number; hex: string; digit?: string }[] = [
  { at: [0.78, -0.62], half: 0.16, hex: RED }, { at: [1.08, -0.95], half: 0.18, hex: ORANGE }, { at: [1.17, -1.2], half: 0.19, hex: SAND, digit: '9' }, { at: [1.16, -1.5], half: 0.2, hex: YELLOW, digit: '8' }, { at: [0.97, -1.78], half: 0.2, hex: SKY, digit: '7' },
  { at: [0.98, -2], half: 0.19, hex: ORANGE, digit: '6' }, { at: [1.27, -2.21], half: 0.19, hex: RED, digit: '5' }, { at: [1.56, -2.32], half: 0.19, hex: SAND, digit: '4' }, { at: [1.56, -2.67], half: 0.2, hex: YELLOW, digit: '3' }, { at: [1.32, -2.98], half: 0.2, hex: SKY, digit: '2' },
  { at: [1.12, -3.28], half: 0.18, hex: ORANGE, digit: '1' }, { at: [1.26, -3.64], half: 0.14, hex: RED }, { at: [1.4, -3.78], half: 0.11, hex: YELLOW, digit: '0' }, { at: [1.55, -3.87], half: 0.08, hex: RED }, { at: [1.78, -3.94], half: 0.01, hex: RED },
];
/** Strokes of the painted digits in a square of side 1, as the numbers read for someone standing south of the snake. */
const DIGITS: Record<string, number[][]> = {
  0: [[0.2, 0], [0.8, 0], [0.8, 1], [0.2, 1], [0.2, 0]], 1: [[0.25, 0.75], [0.55, 1], [0.55, 0]], 2: [[0.15, 0.8], [0.5, 1], [0.85, 0.75], [0.15, 0], [0.9, 0]], 3: [[0.2, 1], [0.8, 0.85], [0.45, 0.55], [0.85, 0.25], [0.2, 0]], 4: [[0.7, 0], [0.7, 1], [0.15, 0.35], [0.9, 0.35]],
  5: [[0.85, 1], [0.25, 1], [0.2, 0.55], [0.8, 0.45], [0.75, 0.05], [0.15, 0]], 6: [[0.75, 1], [0.2, 0.5], [0.3, 0], [0.8, 0.1], [0.75, 0.5], [0.2, 0.45]], 7: [[0.1, 1], [0.9, 1], [0.4, 0]], 8: [[0.5, 0.55], [0.2, 0.8], [0.5, 1], [0.8, 0.8], [0.2, 0.25], [0.5, 0], [0.8, 0.25], [0.5, 0.55]], 9: [[0.8, 0.55], [0.25, 0.5], [0.25, 1], [0.8, 0.95], [0.8, 0.5], [0.3, 0]],
};

function lawn(b: IconSoup): void {
  lay(b, LAWN, 0, TURF);
  LAWN.forEach((p, i) => { const q = LAWN[(i + 1) % LAWN.length], a = on(p), c = on(q); b.sheet([a[0], a[1], a[2] - 0.25], [c[0], c[1], c[2] - 0.25], c, a, '#b9b7ab'); });
  lay(b, [[-3.3, -6.2], [-1.9, -9.3], [0.8, -10.1], [-0.3, -9.1], [-0.7, -8.3], [-1, -7.86], [-2.06, -5.65], [-2.87, -4.9]], 0.012, '#6f5a42'); // the planting bed by the gate
  const { ring, middle } = BALL_COURT; lay(b, ring, 0.012, COURT);
  ring.forEach((p, i) => line(b, p, ring[(i + 1) % 4], 0.1, 0.022, WHITE)); line(b, ...middle, 0.08, 0.022, WHITE);
  for (const [x, y, r, hex] of DOTS) lay(b, Array.from({ length: 18 }, (_, i): P => [x + Math.cos(i / 9 * Math.PI) * r, y + Math.sin(i / 9 * Math.PI) * r]), 0.012, hex);
}
function snake(b: IconSoup): void {
  // the middle line smoothed to four steps a piece, with the width across it
  const n = SNAKE.length, pick = (i: number): (typeof SNAKE)[number] => SNAKE[Math.max(0, Math.min(n - 1, i))];
  const at = (u: number): { p: P; half: number } => {
    const i = Math.min(n - 2, Math.floor(u)), t = u - i, [a, c, d, e] = [pick(i - 1), pick(i), pick(i + 1), pick(i + 2)];
    const mix = (k: 0 | 1): number => 0.5 * (2 * c.at[k] + (d.at[k] - a.at[k]) * t + (2 * a.at[k] - 5 * c.at[k] + 4 * d.at[k] - e.at[k]) * t * t + (3 * c.at[k] - a.at[k] - 3 * d.at[k] + e.at[k]) * t * t * t);
    return { p: [mix(0), mix(1)], half: c.half + (d.half - c.half) * t };
  };
  const edge = (u: number): [P, P] => { const { p, half } = at(u), q = at(Math.max(0, u - 0.05)).p, r = at(Math.min(n - 1, u + 0.05)).p, l = Math.hypot(r[0] - q[0], r[1] - q[1]), o: P = [-(r[1] - q[1]) / l * half, (r[0] - q[0]) / l * half]; return [[p[0] + o[0], p[1] + o[1]], [p[0] - o[0], p[1] - o[1]]]; };
  SNAKE.slice(0, -1).forEach((s, i) => {
    for (let k = 0; k < 4; k++) { const [a, c] = edge(i + k / 4), [d, e] = edge(i + (k + 1) / 4); b.sheet(on(a, 0.014), on(c, 0.014), on(e, 0.014), on(d, 0.014), s.hex); }
    if (!s.digit) return;
    const m = at(i + 0.5).p, k = Math.min(s.half, pick(i + 1).half) * 1.25, w = '2479'.includes(s.digit) ? WHITE : '038'.includes(s.digit) ? RED : s.digit === '5' ? YELLOW : BLACK;
    const pts = DIGITS[s.digit].map(([u, v]): P => [m[0] + (u - 0.5) * k, m[1] + (v - 0.5) * k]); for (let j = 0; j + 1 < pts.length; j++) line(b, pts[j], pts[j + 1], 0.035, 0.024, w);
  });
  // purple head with two eyes and red feelers
  const [x, y]: P = [0.65, -0.52]; lay(b, Array.from({ length: 16 }, (_, i): P => [x + Math.cos(i / 8 * Math.PI) * 0.33, y + Math.sin(i / 8 * Math.PI) * 0.25]), 0.02, PURPLE);
  for (const [ex, ey] of [[0.5, -0.6], [0.78, -0.53]] as P[]) for (const [r, h, hex] of [[0.085, 0.028, WHITE], [0.04, 0.034, PURPLE]] as [number, number, string][]) lay(b, Array.from({ length: 10 }, (_, i): P => [ex + Math.cos(i / 5 * Math.PI) * r, ey + Math.sin(i / 5 * Math.PI) * r]), h, hex);
  for (const d of [0.02, 0.16]) line(b, [x + d - 0.05, y + 0.22], [x + d, y + 0.36], 0.05, 0.014, RED);
}

/** The tower: `corner` is its west post; `u` runs north-east along the steps, `w` south-east towards the flower. */
export const TOWER = { corner: [-3.64, -3.14], u: [0.545, 0.838], w: [0.838, -0.545], long: 0.65, wide: 0.67, floor: 0.57, wall: 1.33 } as const;
const T0 = ground(-3.3, -3) + UP;
const tw = (s: number, k: number, z: number): V => { const T = TOWER; return [T.corner[0] + T.u[0] * s + T.w[0] * k, T.corner[1] + T.u[1] * s + T.w[1] * k, T0 + z]; };
/** A panel cut from board: `ring` in the panel's own plane, `at` puts it in the world, on both sides of `thick`. */
function board(b: IconSoup, ring: readonly P[], at: (s: number, z: number, side: 0 | 1) => V, hex: string, hole: readonly P[] = []): void {
  const all = [...ring, ...hole], tris = earcut(all.flat(), hole.length ? [ring.length] : undefined);
  for (let t = 0; t < tris.length; t += 3) for (const side of [0, 1] as const) { const [p, q, r] = [0, 1, 2].map(i => at(...all[tris[t + i]], side)); b.tri(p, q, r, hex); b.tri(p, r, q, hex); }
  for (const loop of [ring, hole]) loop.forEach((p, i) => { const q = loop[(i + 1) % loop.length]; b.sheet(at(...p, 0), at(...q, 0), at(...q, 1), at(...p, 1), hex); });
}
/** The blue bear, seen from the south-east: metres along the steps from the tower, height. */
export const BEAR: P[] = [[-0.02, 0.53], [0, 0.68], [-0.02, 0.77], [0.03, 0.8], [0.08, 0.77], [0.17, 0.77], [0.22, 0.81], [0.26, 0.76], [0.25, 0.6], [0.29, 0.54], [0.39, 0.51], [0.5, 0.45], [0.57, 0.38], [0.62, 0.25], [0.66, 0.16], [0.75, 0.12], [0.84, 0.15], [0.88, 0.24], [0.86, 0.33], [0.85, 0.4], [0.9, 0.41], [0.94, 0.36], [0.98, 0.26], [0.97, 0.1], [0.94, 0.02], [0.2, 0.02], [0.24, 0.13], [0.2, 0.17], [0.15, 0.13], [0.09, 0.02], [0.02, 0.01], [0.03, 0.17], [-0.04, 0.2], [-0.07, 0.28], [0, 0.38]];
/** The green board on the other side of the steps: three bumps, lower away from the tower. */
const BUSH: P[] = [[-0.2, 0.05], [-0.22, 0.3], [-0.1, 0.45], [0.02, 0.62], [0.16, 0.66], [0.3, 0.6], [0.38, 0.46], [0.5, 0.5], [0.62, 0.45], [0.7, 0.32], [0.82, 0.34], [0.94, 0.28], [1.0, 0.14], [0.98, 0.02], [-0.14, 0.02]];
function tower(b: IconSoup): void {
  const { long: L, wide: W, floor: F, wall: H } = TOWER;
  for (const [s, k] of [[0.03, 0.03], [L - 0.03, 0.03], [0.03, W - 0.03], [L - 0.03, W - 0.03]]) b.bar(tw(s, k, -0.15), tw(s, k, H - 0.12), 0.055, STEEL, 4);
  b.sheet(tw(0, 0, F), tw(L, 0, F), tw(L, W, F), tw(0, W, F), '#7c8286'); for (const [p, q] of [[[0, 0], [0, W]], [[0, W], [L, W]], [[L, W], [L, 0]], [[L, 0], [0, 0]]]) b.sheet(tw(p[0], p[1], F - 0.06), tw(q[0], q[1], F - 0.06), tw(q[0], q[1], F), tw(p[0], p[1], F), STEEL);
  // picket wall on the south-west: cream boards with three long slots and three short ones under them
  const wall = (side: 0 | 1): number => side ? 0.02 : 0, picket = (k: number, z: number, side: 0 | 1): V => tw(-wall(side), k, z);
  const slots = [0.17, 0.335, 0.5], rect = (k0: number, k1: number, z0: number, z1: number): void => board(b, [[k0, z0], [k1, z0], [k1, z1], [k0, z1]], picket, CREAM);
  rect(0, W, F + 0.02, 0.63); rect(0, W, 0.71, 0.8); rect(0, W, 1.18, H - 0.04);
  for (let i = 0; i <= 3; i++) { const k0 = i ? slots[i - 1] + 0.03 : 0, k1 = i < 3 ? slots[i] - 0.03 : W; rect(k0, k1, 0.63, 0.71); rect(k0, k1, 0.8, 1.18); if (k1 - k0 > 0.05) rect(k0 + 0.01, k1 - 0.01, H - 0.04, H); }
  // red house front over the slide, with a door opening and a chimney
  const front = (s: number, z: number, side: 0 | 1): V => tw(s, -0.02 - (side ? 0.025 : 0), z);
  board(b, [[0.06, 0.36], [0.21, 0.36], [0.21, 1.1], [0.29, 1.17], [0.48, 1.17], [0.56, 1.1], [0.56, 0.6], [0.71, 0.6], [0.71, 1.13], [0.8, 1.15], [0.79, 1.21], [0.42, 1.43], [0.22, 1.31], [0.22, 1.43], [0.11, 1.43], [0.11, 1.25], [-0.04, 1.16], [-0.02, 1.1], [0.06, 1.12]], front, HOUSE);
  // flower: five petals round a pink ring with a clear bubble
  const c: P = [0.33, 0.97], round = (r: number, n: number): P[] => Array.from({ length: n }, (_, i): P => [c[0] + Math.cos(i / n * Math.PI * 2) * r, c[1] + Math.sin(i / n * Math.PI * 2) * r]);
  const petals = Array.from({ length: 50 }, (_, i): P => { const a = i / 50 * Math.PI * 2, r = 0.36 + 0.13 * Math.abs(Math.cos((a - 0.61) * 2.5)) ** 0.7; return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]; });
  board(b, petals, (s, z, side) => tw(s, W + 0.02 + (side ? 0.02 : 0), z), PETAL, round(0.17, 20)); board(b, round(0.26, 24), (s, z, side) => tw(s, W + 0.045 + (side ? 0.02 : 0), z), PINK, round(0.18, 20));
  const bubble = tw(c[0], W + 0.03, c[1]); b.blob([bubble[0], bubble[1], bubble[2]], [0.15, 0.15, 0.17], '#b9c9cc', 9);
  for (let i = 0; i < 5; i++) { const a = 0.61 + i / 5 * Math.PI * 2, p = tw(c[0] + Math.cos(a) * 0.38, W + 0.045, c[1] + Math.sin(a) * 0.38); b.blob(p, [0.02, 0.02, 0.02], STEEL, 5); }
}
/** Along the slide from the tower: distance, top and underside of the blue cheeks. */
export const CHUTE: [number, number, number][] = [[0, 0.66, 0.42], [0.2, 0.56, 0.24], [0.45, 0.4, 0.08], [0.7, 0.28, 0], [0.95, 0.21, 0], [1.2, 0.2, 0], [1.32, 0.16, 0.03]];
function slide(b: IconSoup): void {
  const S0 = 0.05, S1 = 0.6;
  for (let i = 0; i + 1 < CHUTE.length; i++) {
    const [d, t, u] = CHUTE[i], [d1, t1, u1] = CHUTE[i + 1];
    for (const s of [S0, S1]) for (const o of [0, 0.02]) b.sheet(tw(s + o, -d, u), tw(s + o, -d1, u1), tw(s + o, -d1, t1), tw(s + o, -d, t), SKY);
    for (const s of [S0, S1]) b.sheet(tw(s, -d, t), tw(s + 0.02, -d, t), tw(s + 0.02, -d1, t1), tw(s, -d1, t1), SKY);
    b.sheet(tw(S0, -d, t - 0.1), tw(S1, -d, t - 0.1), tw(S1, -d1, t1 - 0.1), tw(S0, -d1, t1 - 0.1), '#dfe5e7', '#8e989d');
  }
  for (const s of [S0 - 0.005, S1 + 0.025]) for (const [d, z] of [[0.35, 0.3], [0.75, 0.14], [1.15, 0.1]]) b.blob(tw(s, -d, z), [0.022, 0.022, 0.022], STEEL, 5);
}
/** The steps on the north-east side, between the bear and the green board, with two handrails. */
export const STEPS = { from: [-2.8, -2.88], along: [0.65, 0.76], across: 0.65 } as const;
const st = (s: number, k: number, z: number): V => { const S = STEPS; return [S.from[0] + S.along[0] * s - S.along[1] * k, S.from[1] + S.along[1] * s + S.along[0] * k, T0 + z]; };
function steps(b: IconSoup): void {
  const D = STEPS.across;
  board(b, BEAR, (s, z, side) => st(s, side ? 0.02 : 0, z), SKY); board(b, BUSH, (s, z, side) => st(s, D - (side ? 0.02 : 0), z), GREEN);
  for (const [s, z] of [[0.68, 0.19], [0.44, 0.38]]) { const p = [st(s - 0.12, 0.02, z), st(s + 0.12, 0.02, z), st(s + 0.12, D - 0.02, z), st(s - 0.12, D - 0.02, z)]; b.sheet(p[0], p[1], p[2], p[3], '#8e989d'); }
  for (const k of [0.03, D - 0.03]) tube(b, [st(0.02, k, 1.12), st(0.08, k, 1.1), st(0.7, k, 0.76), st(0.76, k, 0.68), st(0.84, k, 0.33)], 0.035, STEEL);
  for (const [s, z] of [[0.09, 0.69], [0, 0.4], [0, 0.31], [0.14, 0.22], [0.4, 0.07], [0.8, 0.07], [0.93, 0.25]]) b.blob(st(s, -0.005, z), [0.022, 0.022, 0.022], z === 0.69 ? BLACK : STEEL, 5);
  // the bear's round-ended shelf, on a post with a cream cap
  const post: V = [-2.03, -3.01, T0], e = [st(0.24, 0, 0.35), st(0.55, 0, 0.35)], d: P = [post[0] - (e[0][0] + e[1][0]) / 2, post[1] - (e[0][1] + e[1][1]) / 2];
  const ring = [e[0], e[1], ...Array.from({ length: 7 }, (_, i): V => { const a = i / 6 * Math.PI, m = [(e[0][0] + e[1][0]) / 2 + d[0] * 0.95, (e[0][1] + e[1][1]) / 2 + d[1] * 0.95], r = 0.155, l = Math.hypot(d[0], d[1]); return [m[0] + STEPS.along[0] * Math.cos(a) * r + d[0] / l * Math.sin(a) * r, m[1] + STEPS.along[1] * Math.cos(a) * r + d[1] / l * Math.sin(a) * r, e[0][2]]; })];
  for (let i = 1; i + 1 < ring.length; i++) b.sheet(ring[0], ring[i], ring[i + 1], ring[0], SKY);
  b.bar([post[0], post[1], T0 - 0.1], [post[0], post[1], T0 + 0.44], 0.04, STEEL, 8); b.drum(post[0], post[1], T0 + 0.44, T0 + 0.47, 0.065, PETAL, 10);
}

/** The turtle: two green boards with a round opening to crawl through, `from` its west foot on the south side. */
export const TURTLE = { from: [-1.93, 2.03], along: [0.957, 0.29], deep: 0.45, ring: [[0, 0.02], [-0.01, 0.2], [-0.07, 0.33], [-0.09, 0.44], [-0.03, 0.52], [0.0, 0.6], [0.1, 0.75], [0.22, 0.88], [0.4, 0.97], [0.58, 1], [0.76, 0.97], [0.92, 0.89], [1.04, 0.77], [1.12, 0.62], [1.18, 0.52], [1.18, 0.4], [1.13, 0.32], [1.13, 0.02], [0.78, 0.02], [0.77, 0.2], [0.7, 0.29], [0.56, 0.345], [0.42, 0.29], [0.35, 0.2], [0.35, 0.02]] as P[] } as const;
function turtle(b: IconSoup): void {
  const { from, along, deep, ring } = TURTLE, z0 = ground(-1.5, 2.3) + 0.03, at = (s: number, k: number, z: number): V => [from[0] + along[0] * s - along[1] * k, from[1] + along[1] * s + along[0] * k, z0 + z];
  for (const k of [0, deep - 0.025]) board(b, ring, (s, z, side) => at(s, k + (side ? 0.025 : 0), z), GREEN);
  for (let i = 19; i < 24; i++) b.sheet(at(ring[i][0], 0.02, ring[i][1]), at(ring[i + 1][0], 0.02, ring[i + 1][1]), at(ring[i + 1][0], deep - 0.02, ring[i + 1][1]), at(ring[i][0], deep - 0.02, ring[i][1]), GREEN_DARK, BLACK);
  for (const i of [6, 7, 8, 9, 10, 11, 12]) b.bar(at(ring[i][0], 0.02, ring[i][1] - 0.05), at(ring[i][0], deep - 0.02, ring[i][1] - 0.05), 0.045, GREEN_DARK, 6); // rungs over its back
  b.sheet(at(0.02, 0.02, 0.05), at(0.02, deep - 0.02, 0.05), at(0.02, deep - 0.02, 0.33), at(0.02, 0.02, 0.33), BLACK);
  for (let i = 0; i < 9; i++) { const a = Math.PI * (0.06 + 0.88 * i / 8); b.blob(at(0.56 + Math.cos(a) * 0.32, -0.01, 0.2 + Math.sin(a) * 0.27), [0.03, 0.015, 0.02], GREEN_DARK, 5); }
  for (const s of [0.07, 0.29, 0.83, 1.05]) b.blob(at(s, -0.005, 0.18), [0.022, 0.015, 0.022], STEEL, 5);
  for (const [s, k, z, hex] of [[-0.02, -0.03, 0.38, WHITE], [0.62, deep + 0.02, 0.83, RED], [0.33, deep + 0.02, 0.68, YELLOW], [0.1, deep + 0.02, 0.56, RED]] as [number, number, number, string][]) b.blob(at(s, k, z), [0.05, 0.05, 0.05], hex, 7);
}

/** The two small goals: the feet of the front posts, and which way the bent bars at the back run. */
export const GOALS: { feet: [P, P]; back: P }[] = [{ feet: [[1.58, 6.24], [3.05, 6.77]], back: [-0.34, 0.94] }, { feet: [[5.95, -1.4], [4.48, -1.93]], back: [0.34, -0.94] }];
function goals(b: IconSoup): void {
  for (const { feet: [p, q], back } of GOALS) {
    const at = (t: number, d: number, z: number): V => { const x = p[0] + (q[0] - p[0]) * t + back[0] * d, y = p[1] + (q[1] - p[1]) * t + back[1] * d; return [x, y, ground(x, y) + UP + z]; };
    for (const t of [0, 1]) b.bar(at(t, 0, -0.1), at(t, 0, 0.76), 0.07, STEEL, 4); b.bar(at(0, 0, 0.73), at(1, 0, 0.73), 0.07, STEEL, 4);
    for (let i = 0; i <= 12; i++) tube(b, [at(i / 12, 0, 0.74), at(i / 12, 0.3, 0.73), at(i / 12, 0.48, 0.66), at(i / 12, 0.58, 0.5), at(i / 12, 0.62, -0.05)], i % 12 ? 0.022 : 0.04, STEEL, 4);
    b.bar(at(0, 0.62, 0.08), at(1, 0.62, 0.08), 0.03, STEEL, 4);
  }
}
/** The dark green fence with bow tops round the lawn (open at the gate, whose leaf stands inwards) and the closed green one on the east. */
export const BOW_FENCE: P[][] = [[[-0.5, 9.7], [-2.4, 5.8], [-3.05, 4.6], [-5.5, 0.7], [-8, -3.1]], [[-0.5, 9.7], [2, 8.6], [4.4, 7.5], [6.1, 6.3]], [[-3.3, -6.2], [-1.9, -9.3], [0.95, -10.2]], [[1.45, -8.7], [2.36, -9.6], [1.45, -6.9], [3.5, -6.4], [3.65, -5.6], [4.6, -4.3], [9.2, -2.8]]];
export const CLOSED_FENCE: P[] = [[6.1, 6.3], [7.95, 1.8], [9.2, -2.8]];
function fence(b: IconSoup): void {
  const H = 0.95, at = (x: number, y: number, z: number): V => [x, y, ground(x, y) + z];
  for (const run of BOW_FENCE) for (let i = 0; i + 1 < run.length; i++) {
    const [p, q] = [run[i], run[i + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / 0.44)), g = (t: number, z: number): V => at(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, z), posts = Math.max(1, Math.round(l / 2.5));
    for (let k = 0; k <= posts; k++) b.bar(g(k / posts, -0.1), g(k / posts, H + 0.03), 0.05, FENCE, 4);
    for (const z of [0.12, H - 0.2]) for (let k = 0; k < posts; k++) b.bar(g(k / posts, z), g((k + 1) / posts, z), 0.025, FENCE, 4);
    for (let k = 0; k < n; k++) { const a = (k + 0.25) / n, c = (k + 0.75) / n, m = (k + 0.5) / n; tube(b, [g(a, 0.06), g(a, H - 0.1), g((a + m) / 2 - 0.02 / l, H - 0.02), g(m, H), g((c + m) / 2 + 0.02 / l, H - 0.02), g(c, H - 0.1), g(c, 0.06)], 0.014, FENCE, 3); for (const t of [k / n, m]) b.bar(g(t, 0.06), g(t, H - 0.14), 0.014, FENCE, 3); }
  }
  for (let i = 0; i + 1 < CLOSED_FENCE.length; i++) {
    const [p, q] = [CLOSED_FENCE[i], CLOSED_FENCE[i + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(l / 2.5), g = (t: number, z: number): V => at(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, z);
    for (let k = 0; k <= n; k++) b.bar(g(k / n, -0.1), g(k / n, 1.65), 0.06, FENCE, 4);
    for (let k = 0; k < n * 8; k++) b.sheet(g(k / n / 8, 0.05), g((k + 1) / n / 8, 0.05), g((k + 1) / n / 8, 1.62), g(k / n / 8, 1.62), k % 2 ? MESH : '#2a7250');
  }
}
/** The steel litter bin by the gate and the dark timber bench along the closed fence. */
function extras(b: IconSoup): void {
  const x = 2.76, y = -5.45, z = ground(x, y); b.drum(x, y, z - 0.05, z + 1, 0.24, BIN, 16); b.drum(x, y, z + 1, z + 1.14, 0.24, BLACK, 16); b.drum(x, y, z + 1.14, z + 1.2, 0.27, BIN, 16, '#9a958b');
  const n: P = [6.6, 4.33], s: P = [7.05, 3.32], l = Math.hypot(s[0] - n[0], s[1] - n[1]), d = [(s[0] - n[0]) / l, (s[1] - n[1]) / l], at = (t: number, o: number, h: number): V => { const px = n[0] + d[0] * t - d[1] * o, py = n[1] + d[1] * t + d[0] * o; return [px, py, ground(px, py) + UP + h]; };
  for (let i = 0; i < 4; i++) b.bar(at(0, i * 0.12, 0.43), at(l, i * 0.12, 0.43), 0.105, BROWN, 4); for (const t of [0.06, l - 0.06]) b.sheet(at(t, -0.02, -0.05), at(t, 0.4, -0.05), at(t, 0.4, 0.4), at(t, -0.02, 0.4), BROWN);
}

export const SPINOZASTRAAT: PlayPlace = {
  id: 'spinozastraat', name: 'Spinozastraat play lawn with the flower tower and the numbered snake', kind: 'playground', origin: [52.36177, 4.91261], outline: LAWN, pands: [],
  noWall: [[-0.6, 0.2], [4.7, 0.2], [4.7, 5.5], [-0.6, 5.5]], // a round wall that no photo shows
  parts: ([['lawn', lawn], ['snake', snake], ['tower', tower], ['slide', slide], ['steps', steps], ['turtle', turtle], ['goals', goals], ['fence', fence], ['extras', extras]] as const).map(([id, build]) => ({ id, foot: [0, 0], build })),
  photos: ['Aerial photo 2026 (PDOK)', 'Panoramas 19 June 2025', 'Panoramas 4 December 2024', 'Aerial photo 2024 (PDOK)'],
  unconfirmed: [
    'The steps between the bear and the green board are hidden by both in every photo: two plain steel treads are drawn.', 'The outline of the green board is seen only in parts, through the fence.',
    'The south goal is mostly behind the litter bin in the one photo that shows it: it is drawn like the north goal.', 'The fence line is read to about 30 cm where plants or parked cars cover its foot.', 'A larger yellow dot stands in shadow in the photos and its edge is read to about 5 cm.',
  ],
};
