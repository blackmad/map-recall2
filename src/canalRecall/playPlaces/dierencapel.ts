// Kinderboerderij De Dierencapel, Bickersgracht 207: the tiled barn with its hutches, the feed pavilion, the two gabled
// sheds, the yard, the hen run, the fences, the painted gate and the animals the photos show.
//
// Origin 52.38597 N, 4.88874 E; +x east, +y north. Walls are the building register's outlines; roofs, hutches, doors and
// fences are read from the panoramas of 17 June 2025 (street side), loose things in the yard from the aerial photo of March
// 2026. The farm moves those about, so they are right for that day.
import { IconSoup, type V } from '../streetIcons/soup';
import { archBoard } from './dierencapelArch';
import { WHITE, boards, flowerBox, goat, hen, meshFence, panel, sheep, tiledFace, type Coat } from './shapes';
import type { PlayPart, PlayPlace } from './types';

const TILES = ['#c98f6c', '#c08663', '#d19a77', '#c58a68', '#cc9470'], /** The barn's roof has greyed. */ GREYED = ['#a8968a', '#9e8c80', '#b0a094', '#a49185'], FASCIA = '#eceee9', RED = '#c8322f', DARK = '#2f3a3d', PLY = '#b98550';
const WEATHER = ['#8d7a68', '#97836f', '#85725f', '#a08b75'], SHED = ['#5e4a3e', '#6a5344', '#574438', '#725a49'], BRICK = '#8c5f4c', TIMBER = '#9c7b58', FLOWERS = ['#e0559a', '#f3f0f2', '#9a6bd0', '#ec7aa8'];
/** The benches' painted slats: the back from the top down, then the seat from the back edge forward. */
const BACK = ['#b5503c', '#4a4640'], SEAT = ['#b23650', '#2f6a66', '#3f6f9a'];

/** The barn's own frame: the wall corner nearest the street and the yard is 0, 0; x runs west to -12.6 and y south to -6.47. */
export const BARN = { corner: [5.03, -7.01] as [number, number], yaw: -0.0866, length: 12.6, depth: 6.47, fascia: [2.3, 2.6] as [number, number], ridge: 3.35, passage: [-7.12, -5.36] as [number, number] };
function door(b: IconSoup, w: [number, number, number, number], s0: number, s1: number, top = 2.1): void { // a red double door, glazed above
  panel(b, ...w, s0 - 0.09, s1 + 0.09, 0, top + 0.1, WHITE, 0.05); const m = (s0 + s1) / 2;
  for (const [a, c] of [[s0, m - 0.01], [m + 0.01, s1]]) { panel(b, ...w, a, c, 0.04, top, RED, 0.08); panel(b, ...w, a + 0.09, c - 0.09, 0.2, top - 0.1, '#6f8d94', 0.09); }
}
function stripedBench(b: IconSoup, length: number): void { // seat to +y
  for (const x of [-length / 2 + 0.15, length / 2 - 0.15]) { b.box(x - 0.04, -0.2, 0, x + 0.04, 0.2, 0.42, '#55606a'); b.bar([x, -0.2, 0.4], [x, -0.3, 0.85], 0.06, '#55606a'); }
  SEAT.forEach((hex, i) => b.box(-length / 2, -0.2 + i * 0.135, 0.42, length / 2, -0.08 + i * 0.135, 0.46, hex));
  BACK.forEach((hex, i) => b.box(-length / 2, -0.31 + i * 0.03, 0.74 - i * 0.16, length / 2, -0.27 + i * 0.03, 0.87 - i * 0.16, hex));
}
function barn(b: IconSoup): void {
  const { length: L, depth: D, fascia: [f0, f1], ridge, passage: [p0, p1] } = BARN;
  const north: [number, number, number, number][] = [[0, 0, p1, 0], [p0, 0, -L, 0]], south: [number, number, number, number][] = [[-L, -D, p0, -D], [p1, -D, 0, -D]];
  for (const w of [...north, ...south, [-L, 0, -L, -D] as [number, number, number, number]]) {
    b.quad([w[0], w[1], -0.3], [w[2], w[3], -0.3], [w[2], w[3], f1], [w[0], w[1], f1], WEATHER[0]);
    boards(b, ...w, 0.6, f0 + 0.05, WEATHER); panel(b, ...w, 0, Math.hypot(w[2] - w[0], w[3] - w[1]), -0.2, 0.6, '#7d5a4c', 0.04);
  }
  // The passage through the barn, brick on both sides, with its green gate.
  b.quad([p1, 0, -0.3], [p1, -D, -0.3], [p1, -D, f1], [p1, 0, f1], BRICK); b.quad([p0, -D, -0.3], [p0, 0, -0.3], [p0, 0, f1], [p0, -D, f1], BRICK);
  b.box(p0 + 0.03, -0.5, 0.08, p1 - 0.03, -0.44, 1.9, '#24564a');
  // North, on the yard: the red door, hay racks, two mesh windows, the hose and a bench.
  const n = north[0], n2 = north[1]; door(b, n, 2.1, 3.5);
  for (const s of [0.7, 3.95]) { b.blob([-s, 0.2, 1.22], [0.38, 0.16, 0.27], '#cdb878', 8); for (let k = 0; k < 7; k++) { const x = (k - 3) * 0.12; b.bar([-s + x * 0.6, 0.06, 0.85], [-s + x, 0.37 - Math.abs(x) * 0.4, 1.5], 0.016, '#5f6a68', 3); } b.bar([-s - 0.38, 0.12, 1.5], [-s + 0.38, 0.12, 1.5], 0.025, '#5f6a68', 4); }
  for (const [a, c] of [[0.88, 1.78], [2.48, 3.58]]) { panel(b, ...n2, a - 0.07, c + 0.07, 1.05, 1.95, '#6d5f54', 0.04); panel(b, ...n2, a, c, 1.12, 1.88, DARK, 0.05); }
  for (let k = 0; k < 10; k++) { const t = k / 10 * Math.PI * 2, u = (k + 1) / 10 * Math.PI * 2; b.bar([-11.6 + Math.cos(t) * 0.22, 0.1, 1.3 + Math.sin(t) * 0.22], [-11.6 + Math.cos(u) * 0.22, 0.1, 1.3 + Math.sin(u) * 0.22], 0.07, '#e9c437', 4); }
  const seat = new IconSoup(); stripedBench(seat, 1.8); b.add(seat, -9, 0.45);
  // South: the classroom door between two blackboards, a red bench.
  const s = south[1]; door(b, s, 2.16, 3.66); for (const x of [1.45, 4.3]) panel(b, ...s, x - 0.35, x + 0.35, 0.9, 1.8, '#2d3a38', 0.05); b.box(-5, -D - 0.55, 0.38, -3.7, -D - 0.2, 0.45, RED); for (const x of [-4.85, -3.85]) b.box(x - 0.04, -D - 0.5, 0, x + 0.04, -D - 0.25, 0.38, RED);
  hutches(b);
  // Roof: a pale fascia all round, four tiled faces, and a half-round roof light along the top.
  const x0 = -13.8, x1 = 1.3, y0 = -7.85, y1 = 1.25, my = (y0 + y1) / 2, r0: V = [x0 + 4.5, my, ridge], r1: V = [x1 - 4.5, my, ridge], z = f1;
  b.quad([x0, y0, f0], [x0, y1, f0], [x1, y1, f0], [x1, y0, f0], '#b9a68c');
  for (const [a, c] of [[[x0, y0], [x1, y0]], [[x1, y0], [x1, y1]], [[x1, y1], [x0, y1]], [[x0, y1], [x0, y0]]]) b.quad([a[0], a[1], f0], [c[0], c[1], f0], [c[0], c[1], f1], [a[0], a[1], f1], FASCIA);
  const o = 0.05; tiledFace(b, [x0 - o, y0 - o, z], [x1 + o, y0 - o, z], r0, r1, GREYED, 0.24); tiledFace(b, [x1 + o, y1 + o, z], [x0 - o, y1 + o, z], r1, r0, GREYED, 0.24);
  tiledFace(b, [x1 + o, y0 - o, z], [x1 + o, y1 + o, z], r1, r1, GREYED, 0.24); tiledFace(b, [x0 - o, y1 + o, z], [x0 - o, y0 - o, z], r0, r0, GREYED, 0.24);
  const R = 0.68, a0 = -10.4, a1 = -2.1, zc = 3.18, N = 8, arc = (k: number, x: number): V => [x, my + Math.cos(k / N * Math.PI) * R, zc + Math.sin(k / N * Math.PI) * R];
  b.box(a0 + 0.1, my - 0.8, 3, a1 - 0.5, my + 0.8, 3.42, '#8a5a4a'); // the red-brown upstand under it
  for (let k = 0; k < N; k++) { for (let i = 0; i < 8; i++) b.quad(arc(k, a1 + (a0 - a1) * i / 8), arc(k, a1 + (a0 - a1) * (i + 1) / 8), arc(k + 1, a1 + (a0 - a1) * (i + 1) / 8), arc(k + 1, a1 + (a0 - a1) * i / 8), i % 2 ? '#bccdd0' : '#c6d6d8'); b.tri([a1, my, zc], arc(k, a1), arc(k + 1, a1), '#d4dfe0'); b.tri([a0, my, zc], arc(k + 1, a0), arc(k, a0), '#d4dfe0'); }
  for (const x of [a0, a1]) for (let k = 0; k < N; k++) b.bar(arc(k, x), arc(k + 1, x), 0.07, '#e6ebea', 4);
}
/** Street end of the barn: four stacks of three plywood hutches; two hatches stood open in June 2025. Coloured bulbs above. */
function hutches(b: IconSoup): void {
  const D = BARN.depth, w: [number, number, number, number] = [0, -D, 0, 0], cols = [[0.41, 1.7], [1.87, 3.27], [3.37, 4.72], [4.87, 6.32]], rows = [[0.2, 0.82], [0.9, 1.52], [1.6, 2.2]];
  b.quad([0, -D, -0.3], [0, 0, -0.3], [0, 0, 2.6], [0, -D, 2.6], '#6d5645');
  cols.forEach(([a, c], i) => rows.forEach(([z0, z1], j) => {
    panel(b, ...w, a, c, z0, z1, '#d8d2c0', 0.03); const wide = c - a, right = i === 3 ? c - 0.12 : c - 0.08, left = right - wide * 0.52;
    if (j === 1 && (i === 1 || i === 2)) { // hatch hinged at the top and held out
      panel(b, ...w, a + 0.04, c - 0.04, z0 + 0.04, z1 - 0.04, '#3a322b', 0.04);
      const y = (s: number) => s - D, P = (s: number, t: number, o = 0): V => [0.06 + t * 0.42 + o, y(s), z1 - 0.05 - t * 0.46 + o * 0.6];
      b.sheet(P(a + 0.04, 1), P(c - 0.04, 1), P(c - 0.04, 0), P(a + 0.04, 0), PLY); b.quad(P(left - 0.05, 0.86, 0.012), P(right, 0.86, 0.012), P(right, 0.14, 0.012), P(left - 0.05, 0.14, 0.012), WHITE); b.quad(P(left, 0.8, 0.02), P(right - 0.05, 0.8, 0.02), P(right - 0.05, 0.2, 0.02), P(left, 0.2, 0.02), DARK);
      return;
    }
    panel(b, ...w, a + 0.04, c - 0.04, z0 + 0.04, z1 - 0.04, j === 1 ? '#ad7a49' : PLY, 0.045); panel(b, ...w, left, right, z0 + 0.12, z1 - 0.12, DARK, 0.055);
    for (let k = 1; k < 5; k++) panel(b, ...w, left + (right - left) * k / 5 - 0.005, left + (right - left) * k / 5 + 0.005, z0 + 0.12, z1 - 0.12, '#8b979a', 0.06);
  }));
  for (const s of [0.2, 1.78, 3.32, 4.8, 6.4]) panel(b, ...w, s - 0.06, s + 0.06, 0, 2.3, '#7d6350', 0.07);
  ['#ef6a3a', '#f0cf3f', '#ef6a3a', '#ef6a3a', '#d8d24a', '#ef6a3a', '#ef6a3a', '#f0cf3f'].forEach((hex, i) => b.blob([1.12, -D - 0.4 + i * 1.02, 2.22], [0.045, 0.045, 0.06], hex, 6));
  // The red-framed screen beside the hutches, towards the gate.
  for (const y of [-7.3, -6.55]) b.box(-0.04, y - 0.04, 0, 0.04, y + 0.04, 2.3, RED); for (const z of [0, 1.05, 2.2]) b.box(-0.04, -7.3, z, 0.04, -6.55, z + 0.08, RED); b.sheet([0, -7.26, 1.13], [0, -6.59, 1.13], [0, -6.59, 2.2], [0, -7.26, 2.2], '#9db4b8');
}

function pavilion(b: IconSoup): void { // centre at 0, 0; 3.65 m square
  const h = 1.83, p = 1.6, tie = 1.98, apex: V = [0, 0, 3.9];
  for (const [x, y] of [[-p, -p], [p, -p], [p, p], [-p, p]]) { b.box(x - 0.07, y - 0.07, -0.2, x + 0.07, y + 0.07, tie, TIMBER); b.bar([x, y, 1.45], [x - Math.sign(x) * 0.5, y, tie], 0.08, TIMBER); b.bar([x, y, 1.45], [x, y - Math.sign(y) * 0.5, tie], 0.08, TIMBER); }
  const c: [number, number][] = [[-h, -h], [h, -h], [h, h], [-h, h]];
  c.forEach((a, i) => { const d = c[(i + 1) % 4]; b.quad([...a, tie], [...d, tie], [...d, 2.24], [...a, 2.24], FASCIA); tiledFace(b, [a[0] * 1.03, a[1] * 1.03, 2.22], [d[0] * 1.03, d[1] * 1.03, 2.22], apex, apex, TILES, 0.24); });
  b.quad([-h, -h, tie], [-h, h, tie], [h, h, tie], [h, -h, tie], '#a88a66');
  for (const [x0, y0, x1, y1] of [[-p, -p, p, -p + 0.12], [-p, p - 0.12, p, p], [-p, -p, -p + 0.12, p], [p - 0.12, -p, p, p]]) b.box(x0, y0, -0.2, x1, y1, 0.8, '#9c6552', '#b9a797');
  // The green sheet over the feed inside; a cream panel with two hatches closes the north side.
  for (const [x, y] of c) b.bar([x * 1.03, y * 1.03, 2.27], [0, 0, 3.94], 0.17, '#c88a68', 6);
  b.bar([0, 0, 3.82], [0, 0, 4.02], 0.36, '#eeeae0', 8, 0.1); b.bar([0, 0, 4], [0, 0, 4.24], 0.03, '#5d5a50', 4);
  // The weathervane: a green rabbit cut from sheet, ears up, nose to the south in June 2025.
  const hare: [number, number][] = [[0.2, 4.2], [0.21, 4.32], [0.15, 4.45], [0.02, 4.52], [-0.06, 4.52], [-0.13, 4.45], [-0.12, 4.38], [0, 4.33], [0.1, 4.22]], ear: [number, number][] = [[-0.07, 4.5], [-0.04, 4.52], [-0.06, 4.74], [-0.1, 4.78], [-0.12, 4.7]];
  for (const o of [hare, ear]) for (let i = 1; i + 1 < o.length; i++) { const f = (q: [number, number]): V => [0, q[0], q[1]]; b.tri(f(o[0]), f(o[i]), f(o[i + 1]), '#6f8a5c'); b.tri(f(o[0]), f(o[i + 1]), f(o[i]), '#6f8a5c'); }
  const t = p - 0.2; [[-t, -t], [t, -t], [t, t], [-t, t]].forEach((a, i, all) => { const d = all[(i + 1) % 4]; b.tri([a[0], a[1], 0.82], [d[0], d[1], 0.82], [0, 0, 1.35], '#2f7258'); });
  b.box(-p, p - 0.02, 0.8, p, p + 0.05, tie, '#d8cdb4'); for (const x of [-0.6, 0.6]) b.box(x - 0.3, p, 0.15, x + 0.3, p + 0.04, 0.6, '#8d6a4c');
}

/** The gabled shed on the street: brown boards, white cut bargeboards, two red doors, the notice board. Its gable faces +x. */
function gabledShed(b: IconSoup, L: number, W: number, seen: boolean): void {
  const x1 = L / 2, x0 = -x1, w = W / 2, e = 2, r = 3.95, gable: [number, number, number, number] = [x1, -w, x1, w];
  for (const q of [gable, [x0, -w, x1, -w], [x1, w, x0, w], [x0, w, x0, -w]] as [number, number, number, number][]) { b.quad([q[0], q[1], -0.3], [q[2], q[3], -0.3], [q[2], q[3], e], [q[0], q[1], e], SHED[0]); boards(b, ...q, 0, e, SHED, 0.19); }
  for (const s of [1, -1]) { const x = s * x1, n = 22; for (let k = 0; k < n; k++) { const y0 = -w + W * k / n, y1 = -w + W * (k + 1) / n, z = (y: number) => e + (r - e) * (1 - Math.abs(y) / w), P = [[x, y0 * s, e], [x, y1 * s, e], [x, y1 * s, z(y1)], [x, y0 * s, z(y0)]] as V[]; b.quad(P[0], P[1], P[2], P[3], SHED[k * 3 % 4]); } }
  const o = 0.32, k = (r - e) / w, ze = e - o * k; tiledFace(b, [x0 - 0.3, -w - o, ze + 0.1], [x1 + 0.3, -w - o, ze + 0.1], [x0 - 0.3, 0, r + 0.1], [x1 + 0.3, 0, r + 0.1], TILES, 0.24); tiledFace(b, [x1 + 0.3, w + o, ze + 0.1], [x0 - 0.3, w + o, ze + 0.1], [x1 + 0.3, 0, r + 0.1], [x0 - 0.3, 0, r + 0.1], TILES, 0.24);
  b.quad([x0 - 0.3, 0, r + 0.06], [x1 + 0.3, 0, r + 0.06], [x1 + 0.3, -w - o, ze + 0.06], [x0 - 0.3, -w - o, ze + 0.06], '#6a5a4c'); b.quad([x1 + 0.3, 0, r + 0.06], [x0 - 0.3, 0, r + 0.06], [x0 - 0.3, w + o, ze + 0.06], [x1 + 0.3, w + o, ze + 0.06], '#6a5a4c'); b.bar([x0 - 0.3, 0, r + 0.12], [x1 + 0.3, 0, r + 0.12], 0.2, TILES[0], 6);
  if (!seen) return;
  // Bargeboards: a straight top and a lower edge cut in three scallops, with a rounded drop at the eaves.
  const X = x1 + 0.31, slope = (y: number) => r + 0.1 - Math.abs(y) * k;
  for (const s of [-1, 1]) {
    const N = 24, low = (t: number) => { const u = (t * 3.4) % 1; return 0.2 + 0.13 * Math.sin(u * Math.PI); };
    for (let i = 0; i < N; i++) { const t0 = i / N, t1 = (i + 1) / N, y0 = s * t0 * (w + o), y1 = s * t1 * (w + o), q: V[] = [[X, y0, slope(y0) - low(t0)], [X, y1, slope(y1) - low(t1)], [X, y1, slope(y1)], [X, y0, slope(y0)]]; if (s > 0) b.sheet(q[0], q[1], q[2], q[3], WHITE); else b.sheet(q[1], q[0], q[3], q[2], WHITE); }
    const yc = s * (w + o - 0.08), zc = slope(w + o) - 0.08; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI, c = (i + 1) / 8 * Math.PI; b.tri([X + 0.01, yc, zc], [X + 0.01, yc - Math.cos(a) * 0.22, zc - Math.sin(a) * 0.32], [X + 0.01, yc - Math.cos(c) * 0.22, zc - Math.sin(c) * 0.32], WHITE); }
  }
  for (const s of [0.55, W - 0.55]) { panel(b, ...gable, s - 0.4, s + 0.4, 0, 1.96, WHITE, 0.05); panel(b, ...gable, s - 0.3, s + 0.3, 1.74, 1.88, '#a9a49b', 0.06); panel(b, ...gable, s - 0.33, s + 0.33, 0.04, 1.66, RED, 0.08); panel(b, ...gable, s - 0.24, s + 0.24, 0.3, 1.56, '#9db2ad', 0.09); }
  const m = W / 2, B = (a: number, c: number, z0: number, z1: number, hex: string, out: number) => panel(b, ...gable, m + a, m + c, z0, z1, hex, out);
  B(-0.95, 0.95, 0.72, 1.9, '#3d474a', 0.08); b.box(x1, -1.02, 1.9, x1 + 0.2, 1.02, 1.95, '#5a5f60', '#c9ccc8');
  for (const [a, c, z0, z1, hex] of [[-0.8, -0.48, 0.8, 1.8, '#f1f2ee'], [-0.45, -0.17, 0.82, 1.8, '#eceeeb'], [0.05, 0.4, 1.3, 1.82, '#f0d3bf'], [0.47, 0.83, 0.85, 1.72, '#f4f3ef'], [0.5, 0.8, 0.95, 1.33, '#dc5a4a']] as [number, number, number, number, string][]) B(a, c, z0, z1, hex, 0.09 + (hex === '#dc5a4a' ? 0.01 : 0));
  b.box(x1, -0.12, 3.1, x1 + 0.16, 0.12, 3.34, '#b98a55', '#7c5a3c'); b.blob([x1 + 0.165, 0, 3.22], [0.01, 0.035, 0.035], '#2b2522', 8); // birdhouse
  b.box(x1 + 0.5, -0.5, 0.36, x1 + 1, 0.5, 0.42, TIMBER); for (const y of [-0.4, 0.4]) b.box(x1 + 0.7, y - 0.05, 0, x1 + 0.8, y + 0.05, 0.36, TIMBER);
}

/** A square planter of upright boards, filled with earth. */
function timberBox(b: IconSoup, x: number, y: number, w: number, h: number): void {
  const r = w / 2, n = 7, c: [number, number][] = [[-r, -r], [r, -r], [r, r], [-r, r]], tone = ['#94816c', '#8a7763', '#9c8a75'];
  c.forEach((a, i) => { const d = c[(i + 1) % 4], at = (t: number, z: number): V => [x + a[0] + (d[0] - a[0]) * t, y + a[1] + (d[1] - a[1]) * t, z]; for (let k = 0; k < n; k++) b.quad(at(k / n, -0.1), at((k + 1) / n, -0.1), at((k + 1) / n, h), at(k / n, h), tone[(k * 2 + i) % 3]); b.bar(at(0, h), at(1, h), 0.1, '#857462'); });
  b.quad([x - r, y - r, h - 0.08], [x + r, y - r, h - 0.08], [x + r, y + r, h - 0.08], [x - r, y + r, h - 0.08], '#5f4d3e');
}

function yard(b: IconSoup): void { // about -1, 1; places are the farm's own metres
  const X = (x: number) => x + 1, Y = (y: number) => y - 1, box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, hex: string, top = hex) => b.box(X(x0), Y(y0), z0, X(x1), Y(y1), z1, hex, top);
  // Shelter by the street fence: plank sides, half open, two grey roof sheets meeting at a ridge.
  const plank = ['#c9a878', '#bf9d6c', '#d2b284']; box(3.3, -1.6, 0, 3.36, 0.2, 0.85, plank[0]);
  boards(b, X(4.5), Y(-1.6), X(4.5), Y(-0.7), 0, 0.8, plank, 0.16); boards(b, X(3.3), Y(-1.6), X(4.5), Y(-1.6), 0, 0.85, plank, 0.16); boards(b, X(4.5), Y(0.2), X(3.3), Y(0.2), 0, 0.85, plank, 0.16); boards(b, X(3.3), Y(0.2), X(3.3), Y(-1.6), 0, 0.85, plank, 0.16);
  box(4.4, 0.12, 0, 4.5, 0.2, 0.8, plank[1]); b.quad([X(3.4), Y(-1.5), 0.02], [X(4.45), Y(-1.5), 0.02], [X(4.45), Y(0.1), 0.02], [X(3.4), Y(0.1), 0.02], '#d9bf7a');
  b.sheet([X(4.65), Y(-1.7), 0.8], [X(4.65), Y(0.3), 0.8], [X(3.9), Y(0.3), 1.12], [X(3.9), Y(-1.7), 1.12], '#9aa3a5'); b.sheet([X(3.15), Y(0.3), 0.8], [X(3.15), Y(-1.7), 0.8], [X(3.9), Y(-1.7), 1.12], [X(3.9), Y(0.3), 1.12], '#a7b0b1'); b.bar([X(3.9), Y(-1.7), 1.14], [X(3.9), Y(0.3), 1.14], 0.09, '#7f898c'); box(3.4, 0.24, 0, 4.2, 0.7, 0.6, plank[2], '#9aa3a5');
  // The dark shelter opposite, open to the yard.
  box(-5.4, -1.1, 0, -5.32, 0.65, 1.1, '#5b4a3d'); box(-5.4, -1.1, 0, -4.4, -1.03, 1.1, '#665345'); box(-5.4, 0.58, 0, -4.4, 0.65, 1.1, '#665345'); box(-5.5, -1.2, 1.1, -4.3, 0.75, 1.16, '#4d5557', '#7c8587');
  // Red kennel with a grey roof.
  box(-6.25, 2.65, 0, -5.45, 3.85, 0.7, '#b8403a'); for (const y of [2.65, 3.85]) b.sheet([X(-6.25), Y(y), 0.7], [X(-5.45), Y(y), 0.7], [X(-5.85), Y(y), 1.02], [X(-5.85), Y(y), 1.02], '#b8403a');
  b.sheet([X(-5.35), Y(2.55), 0.64], [X(-5.35), Y(3.95), 0.64], [X(-5.85), Y(3.95), 1.06], [X(-5.85), Y(2.55), 1.06], '#99a1a3'); b.sheet([X(-6.35), Y(3.95), 0.64], [X(-6.35), Y(2.55), 0.64], [X(-5.85), Y(2.55), 1.06], [X(-5.85), Y(3.95), 1.06], '#8f989a'); box(-5.46, 3, 0, -5.43, 3.45, 0.5, '#33292a');
  // Two cable drums the goats stand on, a stump, the timber planter, a blue bucket.
  for (const [x, y, r, h] of [[-1.9, -1.5, 0.58, 0.75], [-2.7, -1.15, 0.31, 0.54]]) { b.drum(X(x), Y(y), 0, 0.06, r, '#5d574e', 16); for (let k = 0; k < 14; k++) { const t = k / 14 * Math.PI * 2, q = r * 0.52; b.bar([X(x) + Math.cos(t) * q, Y(y) + Math.sin(t) * q, 0.05], [X(x) + Math.cos(t) * q, Y(y) + Math.sin(t) * q, h - 0.05], r * 0.24, k % 2 ? '#9b7552' : '#a98463', 4); } b.drum(X(x), Y(y), h - 0.06, h, r, '#6b655b', 16); }
  b.drum(X(-3.5), Y(-2.6), 0, 0.4, 0.25, '#8a6e52', 10, '#cdb187'); b.drum(X(-3.3), Y(-0.6), 0, 0.28, 0.14, '#2f6fc0', 10, '#234f86');
  box(-4.2, 0.9, 0, -3.3, 1.7, 0.1, '#33363a', '#4c5152'); // feeding tray
  // The timber planter; the tree in it is the city register's own, drawn by the tree layer at its measured height.
  timberBox(b, X(5.05), Y(2.4), 1.25, 0.95);
  const east = new IconSoup(); stripedBench(east, 2.6); b.add(east, X(5.35), Y(4.9), 0, Math.PI / 2); const north = new IconSoup(); stripedBench(north, 2.4); b.add(north, X(-4.4), Y(6.1), 0, Math.PI);
}
/** Coats as the photos show them; numbers are the most seen at once, not the farm's own count. */
const BLACK: Coat = { body: '#38343a', face: '#e8e4dc', legs: '#2f2b30' }, WOOL: Coat = { body: '#a08a74', face: '#4b4039', legs: '#4b4039' };
const goats = (b: IconSoup) => { for (const [x, y, yaw] of [[-1.1, 1.5, 2.4], [-0.45, 0, -0.6], [1.6, 1.2, 1.1]]) { const g = new IconSoup(); goat(g, BLACK); b.add(g, x, y - 1, 0, yaw); } };
const flock = (b: IconSoup) => { for (const [x, y, yaw] of [[0, 0.6, 0.3], [0.35, -0.55, -0.35]]) { const g = new IconSoup(); sheep(g, WOOL); b.add(g, x, y, 0, yaw); } };
const hens = (b: IconSoup) => { ([['#a5623a', '#5d3b2a', 0.2, 0.4, 0.5], ['#3a3638', '#26334a', -0.5, -0.2, 2.6], ['#f3efe5', '#f3efe5', 0.6, -0.5, -1.2], ['#f3efe5', '#e6e0d2', -0.2, 1, 1.9]] as [string, string, number, number, number][]).forEach(([c, t, x, y, yaw]) => { const h = new IconSoup(); hen(h, c, t); b.add(h, x, y, 0, yaw); }); };

function henRun(b: IconSoup): void { // about -4, 11
  const at = (x: number, y: number, z: number): V => [x + 4, y - 11, z];
  b.quad(at(-6.6, 7.4, 0.03), at(-0.1, 9, 0.03), at(0.6, 17.5, 0.03), at(-5.9, 18.2, 0.03), '#8f7963');
  for (const [x, y] of [[-5.3, 7.9], [-3.9, 7.9], [-5.3, 11.2], [-3.9, 11.2]]) b.bar(at(x, y, 0), at(x, y, x < -5 ? 1.5 : 1.02), 0.09, TIMBER); const u = 22;
  for (let k = 0; k < u; k++) { const y0 = 7.8 + 3.5 * k / u, y1 = 7.8 + 3.5 * (k + 1) / u, l = k % 2 ? 0.04 : 0, m = k % 2 ? 0 : 0.04; b.sheet(at(-5.45, y1, 1.5 + m), at(-5.45, y0, 1.5 + l), at(-3.75, y0, 1.02 + l), at(-3.75, y1, 1.02 + m), '#9a8574'); }
  boards(b, -1.35, -3.2, -1.35, 0.3, 0, 0.4, WEATHER); // its low front
  for (let k = 0; k < 20; k++) { const a = k / 20 * Math.PI * 2, c = (k + 1) / 20 * Math.PI * 2, R = 1.62, P = (t: number, z: number): V => [Math.cos(t) * R, 9.65 + Math.sin(t) * R, z]; b.sheet(P(a, 0), P(c, 0), P(c, 0.42), P(a, 0.42), '#4f86c4', '#6b9dd2'); b.bar(P(a, 0.42), P(c, 0.42), 0.1, '#7ba8d8', 4); b.tri([0, 9.65, 0.3], P(a, 0.3), P(c, 0.3), '#8fb6b5'); } // the round blue pool
  b.box(-3.14, -3.47, 0, -1.44, -1.33, 2.2, '#4d7f62', '#8d9698'); b.box(-1.44, -3.47, 0, -1.4, -1.33, 2.2, WHITE);
  for (const [x, y] of [[-0.4, 16.3], [-1, 14.7], [-1.1, 13.7], [-1.2, 13], [-1.7, 11.8], [-1.9, 11.3]]) b.drum(x + 4, y - 11, 0, 0.07, 0.21, '#e9e8e0', 9);
  for (const [x, y, x1, y1] of [[-3, 14, -2, 14.5], [-3.6, 17, -3.2, 18.3]]) b.bar(at(x, y, 0.14), at(x1, y1, 0.14), 0.26, '#8a7058', 7);
}
function lawn(b: IconSoup): void { // the shrub in its timber planter with chestnut paling round it, and the small white-topped table; about 5.5, 11.3
  timberBox(b, 0, 0, 1.35, 0.85);
  for (let k = 0; k < 30; k++) { const t = k / 30 * Math.PI * 2, x = Math.cos(t) * 0.56, y = Math.sin(t) * 0.56; b.bar([x, y, 0.7], [x, y, 1.72 + (k * 7 % 4) * 0.05], 0.05, k % 2 ? '#6f5844' : '#7d6550', 4); }
  for (const [x, y, z, r, hex] of [[0, 0, 2.2, 0.75, '#93b04c'], [0.45, 0.25, 2.65, 0.55, '#a3b852'], [-0.5, -0.1, 2.5, 0.55, '#8aa846'], [0.05, -0.4, 2.95, 0.5, '#b0a04e'], [-0.15, 0.4, 3.05, 0.5, '#a3b852']] as [number, number, number, number, string][]) b.blob([x, y, z], [r, r, r * 0.85], hex, 9);
  b.box(-4.85, 3.2, 0.4, -4.5, 4.2, 0.46, '#f0efe8'); for (const [x, y] of [[-4.8, 3.3], [-4.55, 3.3], [-4.8, 4.1], [-4.55, 4.1]]) b.bar([x, y, 0], [x, y, 0.4], 0.06, '#a98a5e');
}
/** The brick court between the sheds and the barn (the city's map leaves it blank, and the ground drew grass). */
const COURT: PlayPart[] = Array.from({ length: 9 }, (_, i) => i - 3).map((x0): PlayPart => ({ id: `court-${x0 + 4}`, foot: [x0 + 0.5, -19.5], build: b => { // strips, so the paving follows the slope up to the street
  const tones = ['#a2958b', '#9d9086', '#a69a8f', '#a09389'];
  for (let y = -26; y < -13.5; y += 0.5) for (let x = x0; x < x0 + 1; x += 0.5) {
    const e = Math.min(x + 0.5, 5.1 + (y + 26.76) * 0.0801); if (e - x < 0.05) continue;
    b.quad([x - x0 - 0.5, y + 19.5, 0.08], [e - x0 - 0.5, y + 19.5, 0.08], [e - x0 - 0.5, y + 20, 0.08], [x - x0 - 0.5, y + 20, 0.08], tones[Math.abs(Math.round(x * 6 + y * 10)) % 4]);
  }
} }));
const FLOWER_BOXES: [number, number][] = [[8.12, 12.1], [7.83, 6.7], [7.66, 4.2], [7.37, 0.4], [7.2, -1.8], [6.45, -10.2], [6.3, -12.1], [6.07, -15.4], [5.77, -19.2], [5.51, -22.4], [5.36, -24.3]];
const fence = (id: string, pts: [number, number][], h = 1.22): PlayPart => ({ id: `fence-${id}`, foot: pts[0], build: b => meshFence(b, pts.map(p => [p[0] - pts[0][0], p[1] - pts[0][1]] as [number, number]), h) });

export const DIERENCAPEL: PlayPlace = {
  id: 'dierencapel', name: 'Kinderboerderij De Dierencapel', kind: 'childrens-farm', origin: [52.38597, 4.88874],
  outline: [[5.1, -26.8], [6.73, -7.16], [7.82, 6.44], [8.41, 13.72], [9.35, 28.06], [1.75, 28.8], [-6, 27], [-7, 7.3], [-9, -5.8], [-9.5, -26]],
  parts: [
    { id: 'barn', foot: BARN.corner, yaw: BARN.yaw, build: barn },
    { id: 'pavilion', foot: [-0.17, 7.02], yaw: -0.085, build: pavilion },
    { id: 'shed-street', foot: [1.08, -23.11], yaw: -0.07, build: b => gabledShed(b, 5.34, 3.9, true) },
    { id: 'shed-back', foot: [-6.04, -22.52], yaw: -0.0776, build: b => gabledShed(b, 5.42, 4.03, false) },
    { id: 'arch', foot: [3.33, -18.55], yaw: Math.atan2(2.28, 0.43), build: archBoard },
    { id: 'yard', foot: [-1, 1], build: yard }, { id: 'goats', foot: [0, 1], build: goats }, { id: 'sheep', foot: [-3.9, 0.9], build: flock },
    { id: 'hen-run', foot: [-4, 11], build: henRun }, { id: 'hens', foot: [-1.4, 16.6], build: hens }, { id: 'lawn', foot: [5.5, 11.3], build: lawn },
    { id: 'round-planter', foot: [-2.3, -17.2], build: b => { b.drum(0, 0, 0, 0.5, 0.75, '#ecc53d', 20, '#6f5a45'); b.bar([0, 0, 0.4], [0.05, 0, 2.4], 0.13, '#7a6553', 6, 0.08); for (const [x, y, z, r] of [[0, 0, 2.9, 0.8], [0.4, 0.3, 2.6, 0.5], [-0.4, -0.2, 2.7, 0.55]]) b.blob([x, y, z], [r, r, r * 0.8], '#7fae52', 8); } },
    fence('street-north', [[7.82, 6.44], [8.41, 13.72], [9.35, 28.06]]), fence('street-yard', [[6.73, -7.16], [7.82, 6.44]]), fence('street-south', [[5.16, -26.76], [5.82, -18.52]]), fence('street-gate', [[5.96, -16.78], [6.73, -7.16]]), fence('path', [[5.96, -16.78], [3.8, -16.15]]),
    fence('water', [[-7.55, -4.6], [-6.95, 7.3]]), fence('water-north', [[-6.95, 7.3], [-6.4, 16], [-5.7, 27]]), fence('hens', [[1.75, 28.77], [-0.03, 8.84]]), fence('lawn', [[1.8, 6.93], [7.82, 6.44]]), fence('barn', [[5.03, -7.01], [6.73, -7.16]]),
    { id: 'gate', foot: [5.82, -18.52], build: b => { // two closed leaves on the street; behind them a second gate under the arch, with the OPEN sign
      meshFence(b, [[0.01, 0.06], [0.06, 0.84]], 1.12, 1); meshFence(b, [[0.07, 0.92], [0.13, 1.68]], 1.12, 1); meshFence(b, [[-2.4, 0.1], [-2.12, 1.55]], 1.12, 1);
      b.box(-2.14, 0.92, 0.72, -2.1, 1.38, 0.94, '#f3f2ec'); b.box(-2.1, 0.98, 0.79, -2.09, 1.32, 0.87, '#2f7a5a'); b.box(0.12, 2.0, 0.55, 0.4, 2.42, 1.05, '#256a4c', '#3a8a66'); } },
    ...COURT,
    ...FLOWER_BOXES.map((foot, i): PlayPart => ({ id: `flowers-${i + 1}`, foot, yaw: Math.PI / 2 - 0.08, build: b => flowerBox(b, 1.24, FLOWERS.slice(i % 2)) })),
  ],
  /** The yard tree has no height in the city register; about 4.1 m in the panoramas of June 2025. */
  trees: { 'ams-5064038': 4.1 },
  pands: ['0363100012176259', '0363100012176260', '0363100012176193', '0363100012176258'].map(p => `NL.IMBAG.Pand.${p}`),
  photos: ['Aerial photo March 2026 (PDOK)', 'Panoramas 17 June 2025', 'Panorama 21 November 2024 (sheep)', 'Panorama 2 April 2022 (goats)'],
  unconfirmed: [
    'How many animals live there now, and their breeds. Drawn: three black goats, two brown sheep, four hens, as photographed between 2022 and 2026.',
    'Pigs, rabbits, guinea pigs, ducks and geese: a family guide lists them, no photo I have shows them, so they are not drawn.',
    'A small red-roofed hut south-west of the barn: only its roof shows, from the air, so it is not drawn.',
    'The back of the barn, the gables of the second shed and the back of the painted board: no photo looks from the water.',
    'The big tree beside the hen run: it is not in the city tree register, so it is still missing.',
    'Tarpaulins, sand trays, logs and a rabbit pen that stood in the front court in June 2025 are left off.',
    'Two white parasols that stood in the yard in June 2025 are left off.',
    'Loose things in the yard (shelters, tables, benches, bucket) stand where they were in March 2026.',
  ],
};
