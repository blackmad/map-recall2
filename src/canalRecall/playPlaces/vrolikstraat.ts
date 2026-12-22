// The playground on the Vrolikstraat: a steel play tower (a square deck, a rope tunnel, a six-sided deck of two heights
// and a slide), a roundabout, two spring seats, dark rubber tiles with speckled squares, and the low brick wall with its
// concrete flower boxes round it.
//
// How it was read (+x east, +y north): post tops, wall corners and box corners in one fit over fourteen panoramas of
// 2 October 2024 and 20 June 2025 (most points within 0.2 degrees); heights off the posts, to about 3 cm; the speckled
// square also from the 2024 aerial photo.
import { IconSoup, type V } from '../streetIcons/soup';
import type { PlayPlace } from './types';

export type P = [number, number];
const POST = '#a3a9ac', STEEL = '#bcc4c8', BRIGHT = '#dfe5e8', DECK = '#8f979b', DARK = '#7b8488', ROPE = '#2f6d92', GOLD = '#d9b04a', SEAT = '#2f7fc9';
const BRICK = ['#85695f', '#7b6058', '#8f7267', '#80655c'], CONCRETE = '#bdb8aa', SOIL = '#5d5142';
export const add = (a: P, b: P, t = 1): P => [a[0] + b[0] * t, a[1] + b[1] * t];
export const mid = (a: P, b: P, t = 0.5): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
export const unit = (a: P, b: P): P => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; };
export const v3 = (p: P, z: number): V => [p[0], p[1], z];
export function path(b: IconSoup, pts: V[], w: number, hex: string, sides = 6): void { for (let i = 0; i + 1 < pts.length; i++) b.bar(pts[i], pts[i + 1], w, hex, sides); }

/** Posts of the tower. `square`: west-south, south-east, north-east, north-west; `six` runs from the bridge's south post round by the street. */
export const TOWER = {
  square: [[-5.38, -3.17], [-4.47, -2.8], [-4.88, -1.89], [-5.8, -2.3]] as P[], squareTop: 2.66,
  six: [[-2.58, -1.98], [-1.64, -2.06], [-1.05, -1.24], [-1.46, -0.31], [-2.41, -0.23], [-3.01, -1.04]] as P[], sixTop: 2.13,
  centre: [-2.05, -1.15] as P,
  /** Deck height of the six triangles; triangle k lies between posts k and k + 1. */
  decks: [1.03, 1.26, 1.26, 1.26, 1.03, 1.26], squareDeck: 1.27, rail: 2.03, lowRail: 1.8,
};

export function post(b: IconSoup, p: P, top: number, cap = STEEL): void {
  b.bar(v3(p, -0.2), v3(p, top), 0.105, POST, 10); b.drum(p[0], p[1], top - 0.02, top + 0.01, 0.066, cap, 10); b.bar(v3(p, top + 0.01), v3(p, top + 0.05), 0.07, cap, 6, 0.01);
}
export function deck(b: IconSoup, pts: P[], top: number): void { // anticlockwise from above
  const c = pts.reduce((s, p) => add(s, p, 1 / pts.length), [0, 0] as P);
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length];
    b.tri(v3(c, top), v3(p, top), v3(q, top), DECK); b.tri(v3(c, top - 0.07), v3(q, top - 0.07), v3(p, top - 0.07), DARK);
    b.quad(v3(p, top - 0.07), v3(q, top - 0.07), v3(q, top), v3(p, top), STEEL);
  });
}
/** A railing between two posts: top and bottom tube and `n` thin uprights. */
export function railing(b: IconSoup, p: P, q: P, low: number, high: number, n: number): void {
  b.bar(v3(p, high), v3(q, high), 0.042, BRIGHT, 8); b.bar(v3(p, low), v3(q, low), 0.035, STEEL, 6);
  for (let k = 1; k <= n; k++) { const m = mid(p, q, k / (n + 1)); b.bar(v3(m, low), v3(m, high), 0.026, STEEL, 5); }
}
/** A tube that leaves a rail at `from`, bends and stands on the ground at `to`. */
export function pole(b: IconSoup, from: P, to: P, z: number): void {
  const L = Math.hypot(to[0] - from[0], to[1] - from[1]), r = Math.min(0.16, L), pts: V[] = [v3(from, z)];
  for (let i = 0; i <= 5; i++) { const a = i / 5 * Math.PI / 2; pts.push(v3(mid(from, to, (L - r + r * Math.sin(a)) / L), z - r + r * Math.cos(a))); }
  path(b, [...pts, v3(to, -0.1)], 0.038, STEEL);
}
function tower(b: IconSoup): void {
  const { square: s, six: h, centre: c, rail, lowRail, squareDeck, decks } = TOWER;
  s.forEach((p, i) => post(b, p, TOWER.squareTop, i === 0 ? GOLD : STEEL)); h.forEach((p, i) => post(b, p, TOWER.sixTop, i === 0 ? GOLD : STEEL)); post(b, c, TOWER.sixTop);
  deck(b, s, squareDeck); railing(b, s[0], s[3], 1.38, rail, 9);
  // The ladder on the street side, its two tubes bent over to the posts.
  const west: P = [-5.25, -3.31], east: P = [-4.49, -2.98];
  pole(b, s[0], west, rail); pole(b, s[1], east, rail);
  for (const z of [0.13, 0.39, 0.66, 0.92]) b.bar(v3(west, z), v3(east, z), 0.034, BRIGHT, 6);
  // Sliding poles behind both decks, and the bent handle at the low step on the street side.
  b.bar(v3(s[2], rail), v3(s[3], rail), 0.042, BRIGHT, 8); pole(b, mid(s[2], s[3]), [-5.57, -1.6], rail);
  b.bar(v3(h[3], rail), v3(h[4], rail), 0.042, BRIGHT, 8); pole(b, mid(h[3], h[4]), [-1.87, 0.27], rail);
  b.bar(v3(h[0], lowRail), v3(h[1], lowRail), 0.042, BRIGHT, 8); pole(b, mid(h[0], h[1]), [-2.2, -2.5], lowRail);
  decks.forEach((z, k) => deck(b, [c, h[k], h[(k + 1) % 6]], z));
  for (const k of [0, 1, 4, 5]) for (const z of [1.1, 1.17]) b.bar(v3(c, z), v3(h[k], z), 0.03, BRIGHT, 5);
  railing(b, h[1], h[2], 1.37, rail, 7); railing(b, h[4], h[5], 1.14, lowRail, 7);
  bridge(b); slide(b);
}
/** The rope tunnel between the two decks: a steel ring at each end, six hoops, and a floor of short rungs that sags. */
function bridge(b: IconSoup): void {
  const { square: s, six: h, rail } = TOWER;
  b.bar(v3(s[1], rail), v3(h[0], rail), 0.042, BRIGHT, 8); b.bar(v3(s[2], rail), v3(h[5], rail), 0.042, BRIGHT, 8);
  const a = add(mid(s[1], s[2]), unit(mid(s[1], s[2]), mid(h[0], h[5])), 0.06), e = add(mid(h[0], h[5]), unit(mid(h[0], h[5]), mid(s[1], s[2])), 0.06);
  const u = unit(a, e), n: P = [-u[1], u[0]], sag = (t: number): number => 0.17 * 4 * t * (1 - t);
  const at = (t: number, off: number, z: number): V => v3(add(mid(a, e, t), n, off), z - sag(t));
  for (const t of [0, 1]) path(b, Array.from({ length: 25 }, (_, i) => at(t, 0.42 * Math.sin(i / 12 * Math.PI), 1.71 - 0.42 * Math.cos(i / 12 * Math.PI))), 0.036, BRIGHT, 6);
  const side: P[] = [[0.2, 2.07], [0.37, 1.92], [0.42, 1.72], [0.36, 1.5], [0.2, 1.33]]; // offset and height of the ropes along
  const N = 14, line = (off: number, z: number): void => path(b, Array.from({ length: N + 1 }, (_, i) => at(i / N, off, z)), 0.024, ROPE, 5);
  for (const m of [-1, 1]) {
    for (const [off, z] of side) line(m * off, z);
    for (let k = 1; k <= 6; k++) path(b, side.map(([off, z]) => at(k / 7, m * off, z)), 0.026, ROPE, 5);
  }
  line(0.07, 1.33); line(-0.07, 1.33);
  for (let k = 1; k < 24; k++) for (const [q, r, hex] of [[-0.21, -0.1, '#e7ebea'], [-0.1, 0.1, ROPE], [0.1, 0.21, '#e7ebea']] as const) b.bar(at(k / 24, q, 1.34), at(k / 24, r, 1.34), 0.034, hex, 5);
}
/** Height of the slide's floor and of its sides, by metres from the deck. */
export interface Slide { from: P; to: P; width: number; run: [number, number, number][] }
export const SLIDE: Slide = {
  from: [-1.26, -0.78], to: [1.28, 0.33], width: 0.66,
  run: [[0, 1.33, 1.84], [0.22, 1.32, 1.84], [0.42, 1.2, 1.62], [0.7, 0.99, 1.32], [1.05, 0.73, 1.0], [1.4, 0.5, 0.74], [1.7, 0.37, 0.58], [1.95, 0.32, 0.5], [2.25, 0.3, 0.45], [2.48, 0.29, 0.41], [2.62, 0.24, 0.34], [2.72, 0.12, 0.2], [2.77, 0, 0.03]],
};
export function slide(b: IconSoup, { from, to, width, run }: Slide = SLIDE): void {
  const u = unit(from, to), n: P = [-u[1], u[0]];
  const at = (s: number, off: number, z: number): V => v3(add(add(from, u, s), n, off), z);
  for (let i = 0; i + 1 < run.length; i++) {
    const [s0, z0, t0] = run[i], [s1, z1, t1] = run[i + 1], w = width / 2, c = 0.1;
    b.sheet(at(s0, -w + c, z0), at(s1, -w + c, z1), at(s1, w - c, z1), at(s0, w - c, z0), '#e9eef0', DARK);
    for (const m of [-1, 1]) {
      const f = m * (w - c), g = m * w, k = 0.09; // a rounded foot, then the side
      const rows: [number, number, number][] = [[f, z0, z1], [m * (w - 0.025), Math.min(z0 + 0.03, t0), Math.min(z1 + 0.03, t1)], [g, Math.min(z0 + k, t0), Math.min(z1 + k, t1)], [g, t0, t1]];
      for (let r = 0; r < 3; r++) { const [o0, p0, p1] = rows[r], [o1, q0, q1] = rows[r + 1]; b.sheet(at(s0, o0, p0), at(s1, o0, p1), at(s1, o1, q1), at(s0, o1, q0), m > 0 ? BRIGHT : DARK, m > 0 ? '#747d82' : BRIGHT); }
      b.bar(at(s0, g, t0), at(s1, g, t1), 0.03, BRIGHT, 6);
    }
  }
  b.sheet(at(0.02, -0.3, 1.26), at(0.02, 0.3, 1.26), at(0.02, 0.26, 1.33), at(0.02, -0.26, 1.33), STEEL);
  // The arch over its mouth, with a bar across.
  const r = 0.4, arch: V[] = [at(0, -r, 1.26)];
  for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI; arch.push(at(0, -r * Math.cos(a), 2.14 + 0.3 * Math.sin(a))); }
  path(b, [...arch, at(0, r, 1.26)], 0.036, BRIGHT); b.bar(at(0, -r, 2.14), at(0, r, 2.14), 0.03, BRIGHT, 6);
}

/** The roundabout: a steel dish with four bent handles and a wavy pole in the middle, about (0, 0). */
function roundabout(b: IconSoup): void {
  b.drum(0, 0, -0.05, 0.05, 0.6, '#3c4143', 24); b.drum(0, 0, 0.045, 0.1, 0.93, BRIGHT, 48, '#9a9da0');
  const wave: V[] = [[0, 0, 0.1], [0, 0, 1.1], [-0.03, 0.02, 1.22], [-0.05, 0.03, 1.32], [-0.02, 0.01, 1.43], [0.03, -0.02, 1.54], [0.04, -0.03, 1.63], [0.02, -0.01, 1.74], [0, 0, 1.84]];
  path(b, wave, 0.055, STEEL, 8);
  for (let k = 0; k < 4; k++) {
    const d: P = [Math.cos(k * Math.PI / 2 + 0.05), Math.sin(k * Math.PI / 2 + 0.05)], pts: V[] = [[d[0] * 0.06, d[1] * 0.06, 0.1]];
    for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI, r = 0.39 - 0.33 * Math.cos(a); pts.push([d[0] * r, d[1] * r, 0.74 + 0.33 * Math.sin(a)]); }
    path(b, [...pts, [d[0] * 0.72, d[1] * 0.72, 0.1]], 0.036, BRIGHT);
    for (let i = 0; i < 3; i++) { const a = (k + i / 3) * Math.PI / 2; b.drum(Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0.1, 0.115, 0.012, BRIGHT, 5); }
  }
}
/** A spring seat, its handle end on +x: a bar to hold, or on the eastern one a wheel. */
export const springer = (spring: string, wheel: boolean) => (b: IconSoup): void => {
  b.box(-0.17, -0.17, -0.05, 0.17, 0.17, 0.015, '#a09d94');
  const coil = (t: number): V => [0.1 * Math.cos(t * 11 * Math.PI), 0.1 * Math.sin(t * 11 * Math.PI), 0.04 + 0.33 * t];
  for (let i = 0; i < 66; i++) b.bar(coil(i / 66), coil((i + 1) / 66), 0.032, i < 12 ? SEAT : spring, 5);
  b.box(-0.2, -0.13, 0.44, 0.2, 0.13, 0.47, SEAT);
  const curve: [number, number][] = [[-0.52, 0.86], [-0.49, 0.72], [-0.42, 0.58], [-0.3, 0.46], [-0.15, 0.41], [0.15, 0.41], [0.29, 0.48], [0.38, 0.6], [0.43, 0.74], [0.45, 0.86]];
  for (const m of [-0.045, 0.045]) path(b, curve.map(([x, z]): V => [x, m, z]), 0.032, BRIGHT);
  b.bar([-0.52, -0.05, 0.86], [-0.52, 0.05, 0.86], 0.034, BRIGHT, 6);
  path(b, [[0.24, -0.34, 0.33], [0.16, -0.16, 0.38], [0.1, 0, 0.4], [0.16, 0.16, 0.38], [0.24, 0.34, 0.33]], 0.03, BRIGHT);
  if (!wheel) { b.bar([0.45, -0.26, 0.87], [0.45, 0.26, 0.87], 0.034, BRIGHT, 6); for (const m of [-0.26, 0.26]) b.blob([0.45, m, 0.87], [0.028, 0.028, 0.028], '#f2f4f4', 6); return; }
  path(b, Array.from({ length: 19 }, (_, i): V => [0.47, 0.19 * Math.sin(i / 9 * Math.PI), 0.93 + 0.19 * Math.cos(i / 9 * Math.PI)]), 0.03, BRIGHT);
  for (const m of [-0.05, 0.05]) b.bar([0.46, m, 0.76], [0.47, m, 1.11], 0.026, BRIGHT, 5);
};

/** The dark rubber tiles, the speckled squares and the red tile, each a flat sheet over the paving. */
export const FLOOR: { hex: string; z: number; ring: P[] }[] = [
  { hex: '#4d5355', z: 0.03, ring: [[-6.05, -6.35], [8.95, 0.7], [6.95, 6.15], [-8.51, -1]] },
  { hex: '#a5a698', z: 0.036, ring: [[4.6, -1.25], [8.9, 0.75], [6.95, 4.75], [2.75, 2.7]] },
  { hex: '#a19a78', z: 0.034, ring: [[8.95, 0.7], [11.9, 2.5], [10.6, 5.2], [7.75, 3.95]] },
  { hex: '#a5a698', z: 0.034, ring: [[-6.35, -6.3], [-7, -3.02], [-9.5, -4.05], [-9.6, -7.4]] },
  { hex: '#b06a52', z: 0.036, ring: [[-8.11, -2.13], [-7.49, -2.1], [-7.62, -1.68], [-8.12, -1.84]] },
];
function floor(b: IconSoup): void {
  for (const { hex, z, ring: r } of FLOOR) {
    b.quad(v3(r[0], z), v3(r[1], z), v3(r[2], z), v3(r[3], z), hex);
    r.forEach((p, i) => { const q = r[(i + 1) % 4]; b.quad(v3(p, -0.15), v3(q, -0.15), v3(q, z), v3(p, z), hex); });
  }
  // Joints between the half-metre tiles.
  const [a, e, d, c] = FLOOR[0].ring;
  for (let k = 1; k < 32; k++) if (k < 17 || k > 27) b.quad(v3(mid(a, e, k / 32 - 0.0006), 0.032), v3(mid(a, e, k / 32 + 0.0006), 0.032), v3(mid(c, d, k / 32 + 0.0006), 0.032), v3(mid(c, d, k / 32 - 0.0006), 0.032), '#3f4547');
}

/** Outer line of the wall, from its end by the west pavement round the street side to its end in the east. */
export interface BoxWall {
  height: number; thick: number; line: P[];
  /** Corners of the line with a concrete corner stone. */
  stones: number[];
  boxes: { seg: number; at: number; plants: [string, number, number][] }[];
  brick: string[];
  /** A pale strip along the inner edge between the boxes. */
  strip?: string;
}
export const WALL = { height: 1.08, thick: 0.44, line: [[-11.35, -4.4], [-9.62, -8.48], [4.25, -2.5], [8.1, -0.38], [10.73, 1.45], [13.1, 3.36], [11.5, 6]] as P[], stones: [1, 5], brick: BRICK };
/** Start of each flower box on the outer line's segments, metres from the segment's start; and what grew in it. */
const BOXES: BoxWall['boxes'] = [
  { seg: 0, at: 1.98, plants: [['#c98872', 0.34, 6], ['#8aa05c', 0.26, 5]] },
  { seg: 1, at: 2.95, plants: [['#8c9d86', 0.3, 5], ['#7fa352', 0.18, 4]] },
  { seg: 1, at: 5.02, plants: [['#a3ada0', 0.36, 5], ['#6fa04a', 0.24, 5]] },
  { seg: 1, at: 7.03, plants: [['#8f9a5a', 0.34, 6], ['#78a349', 0.16, 4]] },
  { seg: 1, at: 9.03, plants: [['#a7b34e', 0.14, 7]] },
  { seg: 1, at: 11.05, plants: [['#7f9a5e', 0.1, 5], ['#93a5a8', 0.3, 5]] },
  { seg: 1, at: 13.12, plants: [['#5f9c3e', 0.3, 7], ['#e8877d', 0.36, 3]] },
  { seg: 2, at: 0.02, plants: [['#b5c04e', 0.22, 5], ['#5f8a5a', 0.24, 6]] },
  { seg: 2, at: 2.17, plants: [['#a98f88', 0.26, 7], ['#78a349', 0.24, 4]] },
  { seg: 3, at: -0.05, plants: [['#6f9a4a', 0.3, 7]] },
  { seg: 3, at: 2.25, plants: [['#5d9043', 0.18, 9]] },
  { seg: 4, at: 0.8, plants: [['#5d9043', 0.2, 8], ['#d9493c', 0.26, 2]] },
  { seg: 5, at: 0.9, plants: [['#86ad4f', 0.18, 4], ['#5f8f4c', 0.42, 6]] },
];
export function wall(b: IconSoup, { height: H, thick: T, line, stones, boxes, brick, strip }: BoxWall = { ...WALL, boxes: BOXES }): void {
  for (let s = 0; s + 1 < line.length; s++) {
    const p = line[s], q = line[s + 1], u = unit(p, q), L = Math.hypot(q[0] - p[0], q[1] - p[1]), n: P = [-u[1], u[0]]; // n points inside
    const at = (d: number, off: number, z: number): V => v3(add(add(p, u, d), n, off), z);
    // joints as one sheet a side, with the bricks 2 mm before it
    const m = Math.round(L / 0.22), rows = Math.round(H / 0.066), J = '#6a5a53', g = 0.006;
    b.quad(at(0, 0.002, -0.3), at(L, 0.002, -0.3), at(L, 0.002, H), at(0, 0.002, H), J); b.quad(at(L, T - 0.002, -0.3), at(0, T - 0.002, -0.3), at(0, T - 0.002, H), at(L, T - 0.002, H), J);
    for (let r = -1; r < rows; r++) for (let k = 0; k < m + (r % 2 ? 1 : 0); k++) {
      const z0 = r < 0 ? -0.3 : H * r / rows, z1 = H * (r + 1) / rows - 0.012, o = r % 2 ? 0.5 : 0, d0 = Math.max(0, (k - o) * L / m), d1 = Math.min(L, (k + 1 - o) * L / m) - g, hex = brick[(r * 3 + k * 5 + (k >> 2) + 4) % 4];
      b.quad(at(d0, 0, z0), at(d1, 0, z0), at(d1, 0, z1), at(d0, 0, z1), hex); b.quad(at(d1, T, z0), at(d0, T, z0), at(d0, T, z1), at(d1, T, z1), hex);
    }
    const heads = Math.round(L / 0.105);
    for (let k = 0; k < heads; k++) { const g = 0.008; b.quad(at(k * L / heads, 0, H), at((k + 1) * L / heads - g, 0, H), at((k + 1) * L / heads - g, T, H), at(k * L / heads, T, H), brick[(k * 7 + (k >> 2)) % 4]); b.quad(at((k + 1) * L / heads - g, 0, H - 0.004), at((k + 1) * L / heads, 0, H - 0.004), at((k + 1) * L / heads, T, H - 0.004), at((k + 1) * L / heads - g, T, H - 0.004), '#5f5a48'); }
    if (strip) b.quad(at(0, T - 0.11, H + 0.006), at(L, T - 0.11, H + 0.006), at(L, T, H + 0.006), at(0, T, H + 0.006), strip);
    if (s === 0) b.quad(at(0, T, -0.3), at(0, 0, -0.3), at(0, 0, H), at(0, T, H), brick[0]);
    if (s + 2 === line.length) b.quad(at(L, 0, -0.3), at(L, T, -0.3), at(L, T, H), at(L, 0, H), brick[0]);
  }
  for (const { seg, at: d, plants } of boxes) {
    const p = line[seg], u = unit(p, line[seg + 1]), box = new IconSoup();
    flowerTrough(box, plants, seg * 7 + Math.round(d));
    const o = add(p, u, d); b.add(box, o[0], o[1], 0, Math.atan2(u[1], u[0]));
  }
  // The two concrete corner stones.
  for (const i of stones) {
    const p = line[i], u = unit(p, line[i - 1]), w = line[i + 1] ? unit(p, line[i + 1]) : [-u[1], u[0]] as P, out = add(add(p, u, -0.012), w, -0.012), a = add(out, u, 0.46), c = add(a, w, 0.46), e = add(out, w, 0.46), ring = [out, e, c, a];
    ring.forEach((g, k) => { const h = ring[(k + 1) % 4]; b.quad(v3(g, 0.74), v3(h, 0.74), v3(h, 1.11), v3(g, 1.11), CONCRETE); });
    b.quad(v3(ring[0], 1.11), v3(ring[1], 1.11), v3(ring[2], 1.11), v3(ring[3], 1.11), '#cbc7ba');
  }
}
/** A concrete box hung over the wall, 1.15 m long on +x, its street side on -y; each plant a stem with leaves that grow smaller towards its top. */
function flowerTrough(b: IconSoup, plants: [string, number, number][], seed: number): void {
  const L = 1.15, y0 = -0.07, y1 = 0.5, z0 = 0.68, z1 = 1.14, t = 0.05;
  b.box(0, y0, z0, L, y0 + t, z1, CONCRETE, '#cbc7ba'); b.box(0, y1 - t, 0.82, L, y1, z1, CONCRETE, '#cbc7ba');
  b.box(0, y0 + t, 0.82, t, y1 - t, z1, CONCRETE, '#cbc7ba'); b.box(L - t, y0 + t, 0.82, L, y1 - t, z1, CONCRETE, '#cbc7ba');
  b.quad([t, y0 + t, z1 - 0.06], [L - t, y0 + t, z1 - 0.06], [L - t, y1 - t, z1 - 0.06], [t, y1 - t, z1 - 0.06], SOIL);
  let k = seed;
  plants.forEach(([hex, h, n], g) => {
    const x0 = 0.1 + g * (L - 0.2) / plants.length, w = (L - 0.2) / plants.length;
    for (let i = 0; i < n * 3; i++, k++) {
      const x = x0 + w * (i + 0.5) / (n * 3), y = 0.06 + 0.32 * ((k * 3) % 7) / 6, tall = h * (0.45 + 0.75 * ((k * 7) % 5) / 4), lean = 0.05 * Math.sin(k * 2.1), z = z1 - 0.06;
      b.bar([x, y, z], [x + lean, y - lean, z + tall], 0.012, '#6f7f4a', 3, 0.004);
      for (let c = 0; c < 8; c++) {
        const f = (c + 0.5) / 8, a = c * 2.4 + k, reach = (0.13 - 0.07 * f) * (0.8 + 0.1 * (k % 4)), half = reach * 0.3, [u, v] = [Math.cos(a), Math.sin(a)], o: V = [x + lean * f, y - lean * f, z + tall * f];
        b.sheet(o, [o[0] + u * reach * 0.5 + v * half, o[1] + v * reach * 0.5 - u * half, o[2] + reach * 0.4], [o[0] + u * reach, o[1] + v * reach, o[2] + reach * 0.35], [o[0] + u * reach * 0.5 - v * half, o[1] + v * reach * 0.5 + u * half, o[2] + reach * 0.4], c % 3 ? hex : '#7f9a5c');
      }
    }
  });
}

const turn = (d: P): number => Math.atan2(d[1], d[0]);
export const VROLIKSTRAAT: PlayPlace = {
  id: 'vrolikstraat', name: 'Vrolikstraat playground', kind: 'playground', origin: [52.35745, 4.92241],
  noWall: [[-12, -10], [-6, -10], [11, -1], [11, 2.5], [-12, -5]], // the map's plain wall on the line of the wall with the plant boxes
  outline: [[-11.35, -4.4], [-9.62, -8.48], [4.25, -2.5], [8.1, -0.38], [10.73, 1.45], [13.1, 3.36], [11.5, 6], [6.95, 6.15], [-8.51, -1]], pands: [],
  parts: [
    { id: 'floor', foot: [0, 0], build: floor }, { id: 'tower', foot: [0, 0], build: tower },
    { id: 'roundabout', foot: [5.63, 1.77], build: roundabout },
    { id: 'spring-west', foot: [-8.14, -5.08], yaw: turn([-0.36, 0.93]), build: springer('#c9704f', false) },
    { id: 'spring-east', foot: [10.18, 3.57], yaw: turn([-0.87, -0.49]), build: springer(SEAT, true) },
    { id: 'wall', foot: [0, 0], build: wall },
  ],
  photos: ['Panoramas 20 June 2025', 'Panoramas 2 October 2024', 'Aerial photo 2024 (PDOK)'],
  unconfirmed: [
    'The two ends of the wall, behind bicycles and a tree, are placed to about half a metre.',
    'The plants stand in the boxes as they did in October 2024; they are grown anew each year.',
    'The bicycle stands, the bench and the bins beside the playground are left off.',
  ],
};
