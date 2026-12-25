// The "I amsterdam" letters by the Sloterplas (Kessels Kramer, 2016) with the exercise blocks round them: a red "I am"
// standing, "ster" lying flat to sit on, a white "dam" standing. Read off the 2026 aerial (PDOK) and the 2025-09-24
// panoramas (Gemeente Amsterdam, CC BY 4.0). Local frame: +x the way the words read, +y to their back, z up.
import { IconSoup, offsetFrom, type IconArrays, type V } from './soup';

export const CITY_LETTERS = { id: 'letters-sloterplas', at: offsetFrom(52.35787, 4.81345, 0, 0), /** The way "I am" and "dam" read. */ bearing: 73 };
type UV = [number, number];
/** The rubber floor lies this far over the paving round it, metres. */
const FLOOR = 0.05;
const RED = '#d3222f', WHITE = '#f6f5f1', CONCRETE = '#a9a7a0', RUBBER = ['#4a4b4e', '#434447'], BRICKRED = ['#8a4a44', '#82443f'], STEEL = '#c9ccce';

const arc = (cx: number, cy: number, rx: number, ry: number, from: number, to: number, n: number): UV[] => Array.from({ length: n + 1 }, (_, i) => { const a = (from + (to - from) * i / n) * Math.PI / 180; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
/** Strokes through the middle of each limb, in x-heights; w is the limb's thickness. Bold lower case, as on the spot. */
const T = 0.31, h = T / 2;
export const GLYPHS: Record<string, { width: number; strokes: UV[][] }> = {
  I: { width: 0.8, strokes: [[[0.4, 0.05], [0.4, 1.45]], [[0, h], [0.8, h]], [[0, 1.48 - h], [0.8, 1.48 - h]]] },
  a: { width: 1.02, strokes: [[...arc(0.47, 0.62, 0.38, 1 - h - 0.62, 160, 0, 8), [0.85, 0]], [[0.85, 0.56], [0.45, 0.56], ...arc(0.42, 0.355, 0.265, 0.205, 90, 270, 7), [0.55, 0.15], [0.85, 0.27]]] },
  m: { width: 1.66, strokes: [[[h, 0], [h, 1]], [[h, 0.6], ...arc(0.49, 0.55, 0.335, 1 - h - 0.55, 170, 0, 8), [0.825, 0]], [[0.825, 0.6], ...arc(1.165, 0.55, 0.335, 1 - h - 0.55, 170, 0, 8), [1.5, 0]]] },
  s: { width: 0.94, strokes: [[[0.83, 0.75], [0.68, 0.83], [0.47, 0.845], [0.28, 0.8], [0.21, 0.69], [0.3, 0.58], [0.47, 0.51], [0.65, 0.44], [0.74, 0.32], [0.67, 0.2], [0.47, h], [0.25, 0.17], [0.1, 0.25]]] },
  t: { width: 0.72, strokes: [[[0.33, 1.3], [0.33, 0.35], ...arc(0.52, 0.34, 0.19, 0.185, 180, 275, 4), [0.72, 0.17]], [[0, 0.86], [0.7, 0.86]]] },
  e: { width: 1.02, strokes: [[[0.18, 0.47], [0.86, 0.47], ...arc(0.51, 0.5, 0.355, 0.345, 10, 325, 14)]] },
  r: { width: 0.72, strokes: [[[h, 0], [h, 1]], [[h, 0.5], ...arc(0.56, 0.5, 0.38, 0.35, 165, 85, 5), [0.72, 0.84]]] },
  d: { width: 1.06, strokes: [[[0.9, 0], [0.9, 1.48]], [[0.9, 0.78], ...arc(0.5, 0.5, 0.345, 0.345, 60, 300, 12), [0.9, 0.22]]] },
};

/** A limb `w` thick through the points, pushed out from face 0 to face `deep`; `at` puts (u, v, depth) in the model. */
function limb(s: IconSoup, p: UV[], w: number, deep: number, hex: string, at: (u: number, v: number, d: number) => V): void {
  const pts = p.filter((q, i) => !i || Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) > 1e-4), dir = pts.slice(1).map((q, i): UV => { const x = q[0] - pts[i][0], y = q[1] - pts[i][1], l = Math.hypot(x, y); return [x / l, y / l]; });
  const edge = pts.map((q, i): [UV, UV] => {
    const a = dir[Math.max(0, i - 1)], b = dir[Math.min(dir.length - 1, i)], nx = -(a[1] + b[1]), ny = a[0] + b[0], l = Math.hypot(nx, ny) || 1, k = Math.min(1.5, 1 / Math.max(0.2, (nx * -b[1] + ny * b[0]) / l)) * w / 2 / l;
    return [[q[0] + nx * k, q[1] + ny * k], [q[0] - nx * k, q[1] - ny * k]];
  });
  for (let i = 0; i + 1 < edge.length; i++) {
    const [l0, r0] = edge[i], [l1, r1] = edge[i + 1], f = (q: UV) => at(q[0], q[1], 0), b = (q: UV) => at(q[0], q[1], deep);
    s.quad(f(r0), f(r1), f(l1), f(l0), hex); s.quad(b(r1), b(r0), b(l0), b(l1), hex);
    s.quad(f(l0), f(l1), b(l1), b(l0), hex); s.quad(f(r1), f(r0), b(r0), b(r1), hex);
  }
  const [l0, r0] = edge[0], [l1, r1] = edge[edge.length - 1];
  s.quad(at(...r0, 0), at(...l0, 0), at(...l0, deep), at(...r0, deep), hex); s.quad(at(...l1, 0), at(...r1, 0), at(...r1, deep), at(...l1, deep), hex);
}

/** Origin at the artwork's middle on the ground. */
export function cityLetters(): IconArrays {
  const s = new IconSoup(), X = 1.6, deep = 0.72, a = CITY_LETTERS.bearing * Math.PI / 180;
  /** Metres east and north of the middle, as read off the aerial, in the model's frame. */
  const en = (e: number, n: number): UV => [e * Math.sin(a) + n * Math.cos(a), -e * Math.cos(a) + n * Math.sin(a)];
  /** A standing letter from one end: its near face `deep / 2` in front of the line. */
  const stand = (c: string, [x, y]: UV, width: number, hex: string) => { const g = GLYPHS[c], k = width / g.width; for (const p of g.strokes) limb(s, p.map(([u, v]) => [u * k, v * X]), T * X, deep, hex, (u, v, d) => [x + u, y - deep / 2 + d, v]); };
  stand('I', en(-11.1, -0.25), 1.25, RED); stand('a', en(-8.7, 0.7), 1.95, RED); stand('m', en(-6.6, 1.35), 3.1, RED);
  stand('d', en(4.2, -2.1), 2.2, WHITE); stand('a', en(6.7, -1.4), 1.95, WHITE); stand('m', en(8.8, -0.7), 3.05, WHITE);
  // Lying: read towards the south, tops to the east, 0.6 m high.
  const flat = 0.6; let along = 0; const [fx, fy] = en(-1.9, 3.5);
  for (const c of 'ster') { const g = GLYPHS[c], k = 1.85; for (const p of g.strokes) limb(s, p.map(([u, v]) => [u * k, v * k]), T * k, flat, WHITE, (u, v, d) => [fx + v, fy - along - u, flat - d]); along += (g.width + 0.1) * k; }
  // Concrete to climb: a double frame, a stepped wall, a square and stools.
  const wall = (p: UV, q: UV, high: number, from = 0, t = 0.28) => {
    const [x0, y0] = en(...p), [x1, y1] = en(...q), l = Math.hypot(x1 - x0, y1 - y0);
    limb(s, [[0, (from + high) / 2], [l, (from + high) / 2]], high - from, t, CONCRETE, (u, v, d) => { const f = u / l, nx = -(y1 - y0) / l, ny = (x1 - x0) / l, o = d - t / 2; return [x0 + (x1 - x0) * f + nx * o, y0 + (y1 - y0) * f + ny * o, v]; });
  };
  // The double frame is beams on legs.
  for (const [p, q] of [[[-7.6, -1.6], [-2.6, -0.1]], [[-4.2, -2.8], [-2.2, -2.1]], [[-4.9, -0.8], [-4.2, -2.8]], [[-2.6, -0.1], [-2.2, -2.1]]] as [UV, UV][]) {
    wall(p, q, 0.95, 0.68);
    for (const e of [p, q]) { const [x, y] = en(...e); s.box(x - 0.14, y - 0.14, 0, x + 0.14, y + 0.14, 0.95, CONCRETE); }
  }
  // The steps of a wall: [share of its length, height] from p to q, joined corner to corner.
  const steps = (p: UV, q: UV, parts: [number, number][]) => {
    let f = 0;
    const on = (k: number): UV => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
    for (const [share, high] of parts) { wall(on(f), on(f + share), high, 0, 0.32); f += share; }
  };
  // The climbing block behind "dam".
  steps([2.9, 2.9], [3.9, 0.3], [[0.32, 0.9], [0.34, 1.55], [0.34, 2.2]]); steps([3.9, 0.3], [6.2, 1], [[0.35, 1.3], [0.4, 0.95], [0.25, 2.2]]);
  steps([5.4, 3.2], [3.4, 2.65], [[0.22, 2.2], [0.42, 1.1], [0.36, 0.5]]); steps([6.2, 1], [5.4, 3.2], [[0.6, 1.1], [0.4, 0.6]]);
  // The double frame's near corner is a stepped wall; the diamond by the "I" a low kerb with a seat on two corners.
  steps([-7.6, -1.6], [-6.9, -3.6], [[0.25, 1.1], [0.5, 0.4], [0.25, 1.1]]); steps([-6.9, -3.6], [-4.2, -2.8], [[0.2, 1.1], [0.5, 0.75], [0.3, 0.5]]);
  const diamond: UV[] = [[-10.2, -6.6], [-8.4, -7.7], [-7.5, -5.6], [-9.5, -4.8]]; diamond.forEach((p, k) => wall(p, diamond[(k + 1) % 4], 0.38, 0, 0.36));
  for (const [e, n] of [[-11, -3.6], [-2.5, -3.4], [0.2, -4.1], [-5.1, -6.4], [-8.4, -7.7], [-9.5, -4.8]]) { const [x, y] = en(e, n); s.drum(x, y, 0, e < -8 && n < -4 ? 0.5 : 0.32, 0.36, CONCRETE, 12); }
  // The rubber tiles it all stands on, and the red field beyond (corners off the aerial).
  const floor = (c: UV[], across: number, deep: number, hex: string[]) => {
    const at = (f: number, g: number): V => { const e = (k: 0 | 1) => (c[0][k] * (1 - f) + c[1][k] * f) * (1 - g) + (c[3][k] * (1 - f) + c[2][k] * f) * g, [x, y] = en(e(0), e(1)); return [x, y, FLOOR]; };
    for (let i = 0; i < across; i++) for (let j = 0; j < deep; j++) s.quad(at(i / across, j / deep), at((i + 1) / across, j / deep), at((i + 1) / across, (j + 1) / deep), at(i / across, (j + 1) / deep), hex[(i + j) % 2]);
    for (let i = 0; i < 4; i++) { const [x, y] = en(...c[i]), [u, v] = en(...c[(i + 1) % 4]); s.quad([x, y, -0.3], [u, v, -0.3], [u, v, FLOOR], [x, y, FLOOR], hex[0]); }
  };
  floor([[-10.9, -9.3], [13.8, -1.4], [10.8, 9.7], [-14.1, 1.5]], 26, 11, RUBBER); floor([[13.8, -1.4], [19, 0.3], [15.3, 11.2], [10.8, 9.7]], 5, 11, BRICKRED);
  // Red posts with bars at three heights.
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    const at = (k: number): UV => en(2.4 + k * 2.5 + r * 1.15 * (r ? 1 : 0), 4.4 + k * 0.75 + (r === 1 ? 1.4 : r === 2 ? -1.6 : 0)), [x, y] = at(c), high = 2.5 - r * 0.3;
    s.bar([x, y, 0], [x, y, high], 0.12, RED, 4);
    if (c < 3) { const [x1, y1] = at(c + 1); s.bar([x, y, high - 0.15 - c * 0.35], [x1, y1, high - 0.15 - c * 0.35], 0.05, STEEL, 4); }
  }
  return s.done();
}
