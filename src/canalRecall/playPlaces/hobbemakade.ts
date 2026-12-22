// The little playground between the Hobbemakade and its parallel street in the Museumkwartier: a low brick wall round a
// sandpit, a steel climbing dome with a small entrance arch, a slide with two yellow ovals, a spring seat and three benches
// of green wire.
//
// How it was read (+x east, +y north, z over the paving inside the wall; the street lies 8 cm lower): corners of the wall
// and the sandpit, the slide's posts and bar and the top of the dome in one fit over ten panoramas of 30 July 2025 and
// 6 November 2024 (0.19 degrees on average), then the 2026 aerial photo for the wall's outline and the floor. The rings of
// the dome come out the same from four photos (within 3 cm).
import { IconSoup, type V } from '../streetIcons/soup';
import type { PlayPart, PlayPlace } from './types';
import { coil, fill, slab, tube } from './shapes';

type P = [number, number];
const BRICK = ['#8f7a6a', '#7d6a5d', '#998472', '#86705f', '#75655b'], JOINT = '#a39a8b';
const STEEL = '#c5ccd0', RED = '#c4505a', YELLOW = '#e9b84f', WIRE = '#2f6157', BLUE = '#3f62a8', BLACK = '#2b2e30', SAND = '#e6dcc2';

/** The walls: from, to, thickness to the left of that line. Top 0.47 over the paving. */
export const WALL_TOP = 0.47;
export const WALLS: [P, P, number][] = [
  [[-5.35, 5.4], [-5.35, 1.28], 0.4], [[-5.35, -0.31], [-5.35, -4.72], 0.4], [[-4.95, -4.72], [5.5, -4.72], 0.43], [[5.5, -4.29], [5.5, 5.4], 0.42], [[5.08, 5.4], [-4.95, 5.4], 0.43],
  [[-3.32, -0.25], [-4.95, -0.25], 0.41], [[-0.28, -0.25], [-2.33, -0.25], 0.41], [[-0.28, -4.29], [-0.28, -0.66], 0.4],
];
/** A run of low wall: stretcher courses with a course of upright bricks laid across on top. */
function wall(b: IconSoup, [p, q, T]: (typeof WALLS)[number], H = WALL_TOP): void {
  const L = Math.hypot(q[0] - p[0], q[1] - p[1]), u: P = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], at = (d: number, o: number, z: number): V => [p[0] + u[0] * d - u[1] * o, p[1] + u[1] * d + u[0] * o, z];
  const base = -0.26, cap = H - 0.1, rows = Math.max(1, Math.round((cap - base) / 0.065)), m = Math.max(1, Math.round(L / 0.24)), heads = Math.max(1, Math.round(L / 0.068));
  const face = (d0: number, d1: number, z0: number, z1: number, hex: string): void => { b.quad(at(d0, 0, z0), at(d1, 0, z0), at(d1, 0, z1), at(d0, 0, z1), hex); b.quad(at(d1, T, z0), at(d0, T, z0), at(d0, T, z1), at(d1, T, z1), hex); };
  for (let r = 0; r < rows; r++) {
    const z0 = base + (cap - base) * r / rows, z1 = base + (cap - base) * (r + 1) / rows, o = r % 2 ? 0.5 : 0;
    for (let k = 0; k < m + (o ? 1 : 0); k++) face(Math.max(0, (k - o) * L / m), Math.min(L, (k + 1 - o) * L / m), z0, z1 - 0.012, BRICK[(r * 3 + k * 7 + (k >> 2)) % 5]);
    face(0, L, z1 - 0.012, z1, JOINT);
  }
  for (let k = 0; k < heads; k++) {
    const d0 = k * L / heads, d1 = (k + 1) * L / heads, g = d1 - 0.011, hex = BRICK[(k * 7 + (k >> 2) * 3) % 5];
    face(d0, g, cap, H, hex); face(g, d1, cap, H, JOINT);
    b.quad(at(d0, 0, H), at(g, 0, H), at(g, T, H), at(d0, T, H), BRICK[(k * 3 + (k >> 3)) % 5]); b.quad(at(g, 0, H), at(d1, 0, H), at(d1, T, H), at(g, T, H), JOINT);
  }
  for (let r = 0; r < rows; r++) { // the two ends
    const z0 = base + (cap - base) * r / rows, z1 = base + (cap - base) * (r + 1) / rows - 0.012, w = r % 2 ? 0.33 : 0.66, hex = BRICK[(r * 2 + 1) % 5];
    for (const [a, c] of [[0, w], [w, 1]]) { b.quad(at(0, T * c, z0), at(0, T * a, z0), at(0, T * a, z1), at(0, T * c, z1), hex); b.quad(at(L, T * a, z0), at(L, T * c, z0), at(L, T * c, z1), at(L, T * a, z1), hex); }
    b.quad(at(0, T, z1), at(0, 0, z1), at(0, 0, z1 + 0.012), at(0, T, z1 + 0.012), JOINT); b.quad(at(L, 0, z1), at(L, T, z1), at(L, T, z1 + 0.012), at(L, 0, z1 + 0.012), JOINT);
  }
  b.quad(at(0, T, cap), at(0, 0, cap), at(0, 0, H), at(0, T, H), BRICK[2]); b.quad(at(L, 0, cap), at(L, T, cap), at(L, T, H), at(L, 0, H), BRICK[2]);
}

/** Dark rubber tiles, half a metre square, over the part x0..x1, y0..y1. */
function tiles(b: IconSoup, x0: number, y0: number, x1: number, y1: number, tones: string[], z = 0.022, size = 0.5): void {
  const n = Math.round((x1 - x0) / size), m = Math.round((y1 - y0) / size), w = (x1 - x0) / n, h = (y1 - y0) / m, g = 0.012;
  b.quad([x0, y0, z - 0.004], [x1, y0, z - 0.004], [x1, y1, z - 0.004], [x0, y1, z - 0.004], '#4c4d4a');
  for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const x = x0 + i * w, y = y0 + k * h; b.quad([x + g, y + g, z], [x + w - g, y + g, z], [x + w - g, y + h - g, z], [x + g, y + h - g, z], tones[(i * 5 + k * 3 + (i * k) % 3) % tones.length]); }
}
function floor(b: IconSoup): void {
  const paving = ['#8d7d74', '#94857a', '#867870'], rubber = ['#73746f', '#6c6d69', '#7a7a74', '#70716e'];
  // brick paving in the north, in courses that run east and west
  for (let y = 1.24, i = 0; y < 4.96; y += 0.21, i++) b.quad([-4.95, y, 0.012], [5.08, y, 0.012], [5.08, Math.min(4.97, y + 0.2), 0.012], [-4.95, Math.min(4.97, y + 0.2), 0.012], paving[i % 3]);
  b.quad([-4.95, 1.2, 0.008], [5.08, 1.2, 0.008], [5.08, 4.97, 0.008], [-4.95, 4.97, 0.008], '#6f655e');
  tiles(b, -5.35, -0.25, -0.28, 1.24, rubber); tiles(b, -0.28, -4.29, 5.08, 1.24, rubber);
  tiles(b, -0.62, 1.29, 1.0, 2.73, rubber); tiles(b, 2.35, 1.29, 3.92, 2.72, rubber);
  // the strip with the two eastern benches, and the pale slabs between them
  tiles(b, -0.95, 3.87, 3.93, 4.94, ['#84857f', '#7b7d77'], 0.02, 0.3); tiles(b, 1.07, 3.87, 1.85, 4.94, ['#cfcab9', '#c5c0b0'], 0.026, 0.4);
  // sand, a little heaped against the walls, and the low sill where children step in
  const nx = 14, ny = 12, at = (i: number, k: number): V => { const s = i / nx, t = k / ny, e = Math.max(Math.abs(s - 0.5), Math.abs(t - 0.5)) * 2; return [-4.96 + 4.29 * s, -4.3 + 3.65 * t, 0.07 + 0.05 * e * e + 0.018 * Math.sin(i * 2.3 + k * 1.7)]; };
  for (let i = 0; i < nx; i++) for (let k = 0; k < ny; k++) b.quad(at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1), ['#e6dcc2', '#ddd2b6', '#ebe2cb'][(i * 5 + k * 3) % 3]);
  wall(b, [[-2.33, -0.25], [-3.32, -0.25], 0.41], 0.15);
  // sand trodden out over the sill
  fill(b, [[-3.3, -0.25], [-2.35, -0.25], [-1.9, 0.3], [-1.5, 0.9], [-0.7, 1.3], [-0.8, 1.9], [-1.5, 1.7], [-2.2, 1.1], [-3.0, 0.7], [-3.6, 0.2]], 0.03, SAND);
}

/** The dome: middle, then height and radius of its three rings, and the direction of each leg in degrees from east. */
export const DOME = { at: [2.55, -1.75] as P, rings: [[0.35, 1.18], [0.77, 1.02], [1.13, 0.66]], top: 1.31, legs: [30, 91, 150, 209, 266, 330] } as const;
function dome(b: IconSoup): void {
  const { rings, top, legs } = DOME, W = 0.045;
  for (const [z, r] of rings) { // the lowest ring is open where the entrance arch stands
    const [from, sweep] = z === rings[0][0] ? [108, 326] : [0, 360];
    tube(b, Array.from({ length: 37 }, (_, i): V => { const a = (from + sweep * i / 36) * Math.PI / 180; return [r * Math.cos(a), r * Math.sin(a), z]; }), W * 0.85, STEEL, 6);
  }
  const side: [number, number][] = [[1.18, 0.35], [1.15, 0.48], [1.1, 0.62], [1.02, 0.77], [0.93, 0.9], [0.81, 1.02], [0.67, 1.13], [0.5, 1.22], [0.3, 1.285], [0.12, top], [0, top]];
  for (let k = 0; k < 6; k++) {
    const a = legs[k] * Math.PI / 180, at = ([r, z]: readonly [number, number]): V => [r * Math.cos(a), r * Math.sin(a), z];
    tube(b, (k === 1 ? side.slice(2) : [[1.18, -0.1] as const, ...side]).map(at), W, STEEL, 7);
  }
  // the arch to crawl in by, on the north side: that leg ends on it
  tube(b, [[-0.33, 1.06, -0.1], [-0.33, 1.06, 0.35], [-0.28, 1.07, 0.47], [-0.15, 1.09, 0.55], [0, 1.11, 0.58], [0.16, 1.12, 0.55], [0.29, 1.13, 0.47], [0.34, 1.14, 0.35], [0.34, 1.14, -0.1]], W, STEEL, 7);
}

/** The slide, drawn about the ground below the bar between its ovals; it runs down to the east. */
export const SLIDE = { at: [-2.84, 1.44] as P, half: 0.21, bar: 1.55, tip: 1.6 };
function slide(b: IconSoup): void {
  const H = SLIDE.half, board: P[] = [[-0.64, -0.08], [-0.42, -0.08], [-0.13, 0.68], [0.17, 0.7], [0.13, 0.86], [0.09, 1.2], [-0.13, 1.2], [-0.18, 0.98]];
  const top: P[] = [[0.1, 0.92], [0.24, 0.86], [0.55, 0.61], [0.87, 0.34], [1.02, 0.25], [1.2, 0.2], [1.42, 0.2], [1.56, 0.25], [1.6, 0.22]], low: P[] = [[1.6, 0.06], [1.42, 0.06], [1.05, 0.1], [0.85, 0.2], [0.5, 0.5], [0.12, 0.76]];
  for (const s of [-1, 1]) {
    const y = (o: number): [number, number] => s > 0 ? [H - 0.0 + o, H + 0.035 + o] : [-H - 0.035 - o, -H - o];
    slab(b, board, ...y(0), RED); slab(b, [...top, ...low], ...y(-0.045), YELLOW, '#d9a43f');
    slab(b, Array.from({ length: 20 }, (_, i): P => [0.27 * Math.cos(i / 10 * Math.PI), 1.36 + 0.2 * Math.sin(i / 10 * Math.PI)]), ...y(0.036), YELLOW, '#d9a43f');
    slab(b, [[-0.36, 0.8], [0.12, 0.8], [0.12, 0.95], [-0.24, 0.95], [-0.36, 0.9]], ...y(-0.045), YELLOW);
    slab(b, [[-0.58, -0.05], [-0.48, -0.05], [-0.16, 0.76], [-0.26, 0.76]], ...y(-0.05), BLACK);
    b.blob([0.14, s * (H + 0.075), 1.42], [0.02, 0.012, 0.02], BLACK, 6);
    for (const [x, z] of [[-0.02, 0.8], [0.0, 0.92], [-0.1, 0.78]]) b.blob([x, s * (H + 0.038), z], [0.016, 0.012, 0.016], '#ded8d0', 5);
  }
  b.bar([0, -H, SLIDE.bar], [0, H, SLIDE.bar], 0.05, BLUE, 8);
  b.box(-0.24, -H, 0.76, 0.16, H, 0.79, '#b9bfc0');
  for (let i = 0; i < 5; i++) { const z = 0.17 + i * 0.125, x = -0.53 + (z + 0.05) * 0.395; b.box(x - 0.045, -H, z - 0.014, x + 0.045, H, z + 0.014, '#4a4d4f'); }
  const bed: P[] = [[0.12, 0.79], [0.24, 0.75], [0.52, 0.52], [0.86, 0.23], [1.03, 0.13], [1.2, 0.09], [1.6, 0.09]], w = H - 0.045;
  for (let i = 0; i + 1 < bed.length; i++) { const [p, q] = [bed[i], bed[i + 1]]; b.quad([p[0], -w, p[1]], [q[0], -w, q[1]], [q[0], w, q[1]], [p[0], w, p[1]], '#c2c7c6'); b.quad([p[0], w, p[1] - 0.02], [q[0], w, q[1] - 0.02], [q[0], -w, q[1] - 0.02], [p[0], -w, p[1] - 0.02], '#7d8080'); }
}

/** The spring seat: two boards cut like a duck, with seat, handle and footrest between them. */
function spring(b: IconSoup): void {
  const duck: P[] = [[-0.23, 0.3], [-0.19, 0.22], [0, 0.19], [0.19, 0.22], [0.24, 0.3], [0.2, 0.38], [0.2, 0.44], [0.3, 0.55], [0.28, 0.63], [0.12, 0.7], [0.09, 0.79], [0, 0.83], [-0.08, 0.79], [-0.12, 0.7], [-0.19, 0.61], [-0.17, 0.5], [-0.13, 0.42], [-0.2, 0.37]];
  slab(b, duck, 0.165, 0.2, '#e39b3c', '#cf5a45'); slab(b, duck, -0.2, -0.165, '#e39b3c', '#cf5a45');
  for (const s of [-1, 1]) for (const [x, z] of [[0, 0.27], [0.02, 0.46], [0.04, 0.66]]) b.blob([x, s * 0.205, z], [0.022, 0.014, 0.022], '#efece2', 6);
  b.bar([0.04, -0.17, 0.66], [0.04, 0.17, 0.66], 0.032, BLUE, 7); b.bar([0, -0.17, 0.27], [0, 0.17, 0.27], 0.032, BLUE, 7);
  b.box(-0.12, -0.165, 0.445, 0.16, 0.165, 0.47, '#e8e2cf');
  b.box(-0.09, -0.09, 0.37, 0.09, 0.09, 0.445, BLUE); coil(b, 0, 0, 0.05, 0.37, 0.085, 0.03, 4.5, BLUE); b.box(-0.12, -0.12, -0.04, 0.12, 0.12, 0.05, '#4a5a86');
}

/** A bench of welded green wire, seat to -y; (0, 0) lies below the middle of the back's top edge. */
function bench(b: IconSoup): void {
  const W = 0.97, line: P[] = [[0.03, 0.75], [0.0, 0.785], [-0.035, 0.76], [-0.08, 0.64], [-0.13, 0.5], [-0.18, 0.42], [-0.26, 0.395], [-0.42, 0.395], [-0.58, 0.41], [-0.63, 0.39], [-0.64, 0.35]];
  const n = 30; // cross wires follow the bent shape, the long wires tie them
  for (let i = 0; i <= n; i++) { const x = -W + 2 * W * i / n; tube(b, line.map(([y, z]): V => [x, y, z]), i % n ? 0.013 : 0.03, WIRE, i % n ? 3 : 6); }
  for (let k = 0; k + 1 < line.length; k++) { const [p, q] = [line[k], line[k + 1]], m = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.05)); for (let j = 0; j < m; j++) { const t = j / m, y = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t; b.bar([-W, y, z], [W, y, z], 0.014, WIRE, 3); } }
  for (const x of [-0.72, 0.72]) { b.bar([x, -0.55, 0.38], [x, -0.58, -0.08], 0.045, WIRE, 6); b.bar([x, -0.2, 0.38], [x, -0.14, -0.08], 0.045, WIRE, 6); b.bar([x, -0.57, 0.37], [x, -0.18, 0.37], 0.04, WIRE, 6); b.bar([x, -0.18, 0.37], [x, -0.01, 0.74], 0.035, WIRE, 6); }
}
/** Grass that grows up under the western bench. */
function grass(b: IconSoup): void {
  for (let i = 0; i < 70; i++) { const u = ((i * 37) % 70) / 69, v = ((i * 23) % 13) / 12, x = -0.95 + 1.9 * u, y = -0.75 + 0.85 * v, h = 0.1 + 0.14 * ((i * 11) % 7) / 6; b.bar([x, y, 0], [x + 0.05 * Math.sin(i), y + 0.05 * Math.cos(i * 2), h], 0.02, i % 3 ? '#7ba24a' : '#93b45c', 3, 0.004); }
}

/** The gate in the street wall: from post to post, closed, with the sign that keeps dogs out. */
export const GATE = { x: -5.31, north: 1.22, south: -0.25 };
function gate(b: IconSoup): void {
  const { x, north, south } = GATE, y1 = north - 0.1, y0 = south + 0.08, G = '#aeb6b8';
  for (const y of [north, south]) b.box(x - 0.04, y - 0.045, -0.2, x + 0.05, y + 0.045, 0.5, '#8f999c');
  for (const z of [0.05, 0.49]) b.bar([x, y0, z], [x, y1, z], 0.04, G, 6);
  for (const y of [y0, y1]) b.bar([x, y, 0.05], [x, y, 0.49], 0.04, G, 6);
  for (const z of [0.16, 0.38]) b.bar([x, y0, z], [x, y1, z], 0.018, G, 4);
  for (let i = 1; i < 24; i++) { const y = y0 + (y1 - y0) * i / 24; b.bar([x, y, 0.05], [x, y, 0.49], 0.01, G, 3); }
  const disc = (r: number, o: number, hex: string): void => { for (let i = 0; i < 18; i++) { const p = (k: number): V => [x - o, 0.52 + r * Math.cos(k / 9 * Math.PI), 0.37 + r * Math.sin(k / 9 * Math.PI)]; b.sheet([x - o, 0.52, 0.37], p(i), p(i + 1), p(i + 1), hex); } };
  disc(0.1, 0.03, '#c9463f'); disc(0.078, 0.034, '#f2f1ec');
  b.box(x - 0.038, 0.485, 0.355, x - 0.035, 0.56, 0.39, BLACK); for (const y of [0.49, 0.545]) b.box(x - 0.038, y, 0.325, x - 0.035, y + 0.012, 0.36, BLACK); b.box(x - 0.038, 0.55, 0.38, x - 0.035, 0.578, 0.405, BLACK);
  b.bar([x - 0.04, 0.465, 0.425], [x - 0.04, 0.575, 0.315], 0.014, '#c9463f', 4);
}
/** The litter bin beside it, between two steel uprights under a bowed lid; long side on y. */
function bin(b: IconSoup): void {
  const G = '#3d5a5c', E = '#7d9095', D = 0.17, L = 0.18;
  b.box(-D, -L, 0.12, D, L, 1.0, G); b.box(-D + 0.02, -L + 0.02, 1.0, D - 0.02, L - 0.02, 1.012, BLACK);
  for (const s of [-1, 1]) { b.box(-D + 0.01, s > 0 ? L : -L - 0.03, -0.1, D - 0.01, s > 0 ? L + 0.03 : -L, 1.08, E); for (let i = 0; i < 6; i++) b.blob([-D - 0.002, s * (L - 0.05), 0.25 + i * 0.13], [0.008, 0.012, 0.012], '#d5dadb', 5); }
  const lid = Array.from({ length: 9 }, (_, i): P => { const t = i / 8 * 2 - 1; return [t * (L + 0.03), 1.19 - 0.11 * t * t]; });
  for (let i = 0; i < 8; i++) { const [p, q] = [lid[i], lid[i + 1]]; b.quad([-D, p[0], p[1]], [D, p[0], p[1]], [D, q[0], q[1]], [-D, q[0], q[1]], '#a3b1b5'); b.quad([D, p[0], p[1] - 0.012], [-D, p[0], p[1] - 0.012], [-D, q[0], q[1] - 0.012], [D, q[0], q[1] - 0.012], '#5a6b6e'); }
}

/** The game's paving rises about 1 cm a metre from the street to the far wall. All parts take one height, read on the paving well away from the sunk sand, and the same slight rise. */
const UP = 0.075, RISE = 0.011, READ: P = [3, 0.5];
const on = (id: string, at: P, draw: (b: IconSoup) => void): PlayPart => ({ id, foot: READ, build: b => { const s = new IconSoup(); draw(s); b.add(s, at[0] - READ[0], at[1] - READ[1], UP, 0, RISE); } });

export const HOBBEMAKADE: PlayPlace = {
  id: 'hobbemakade', name: 'Hobbemakade sandpit', kind: 'playground', origin: [52.35121, 4.88566], pands: [],
  outline: [[-5.4, -4.75], [5.55, -4.75], [5.55, 5.45], [-5.4, 5.45]],
  noBench: [[-5.4, -4.75], [5.55, -4.75], [5.55, 5.45], [-5.4, 5.45]],
  parts: [
    on('floor', [0, 0], floor), on('wall', [0, 0], b => WALLS.forEach(w => wall(b, w))), on('gate', [0, 0], gate),
    on('dome', DOME.at, dome), on('slide', SLIDE.at, slide), on('spring', [3.25, 1.89], spring),
    on('bench-west', [-2.95, 4.29], b => { bench(b); grass(b); }), on('bench-middle', [0, 4.27], bench), on('bench-east', [2.94, 4.24], bench),
    { id: 'bin', foot: [-5.62, -0.46], build: bin },
  ],
  photos: ['Aerial photo 2026 (PDOK)', 'Panoramas 30 July 2025', 'Panoramas 6 November 2024'],
  unconfirmed: [
    'The paint of the slide was red in 2024 and faded to pink by 2025; it is drawn between the two.',
    'The south wall stands behind bushes in the street photos; its place comes from the aerial photo.',
    'A yellow notice on a pole and a painted board against the east wall were there in 2024 and gone in 2025, so they are left off.',
  ],
};
