// Amsterdam's waste bins (lane street-realism, 2026-12-23), after the street panoramas: the grey Puccini, lens-shaped with an
// arched hood over its mouth, wide (200 l) and slim (100 l), and the dark green Constructo. Metres, z up, the mouth on +y.
import type { CarMesh, V3 } from '../parkedCars/carModels.js';

export const BIN_IDS = ['puccini', 'puccini-slim', 'constructo'] as const;
export type BinId = (typeof BIN_IDS)[number];
/** The model for a make in the city's register; null for the few makes not modelled. */
export function binOf(make: string): BinId | null {
  const m = make.toLowerCase();
  if (m.includes('puccini')) return /\b100/.test(m) ? 'puccini-slim' : 'puccini';
  return m.includes('constructo') ? 'constructo' : null;
}
const lin = (hex: string): V3 => [1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2) as unknown as V3;
interface Look { a: number; b: number; h: number; body: V3; hood: V3; line: V3; panel: boolean }
const LOOKS: Record<BinId, Look> = {
  puccini: { a: 0.31, b: 0.215, h: 1.2, body: lin('#73766f'), hood: lin('#82857e'), line: lin('#4c4e4a'), panel: true },
  'puccini-slim': { a: 0.235, b: 0.18, h: 1.16, body: lin('#73766f'), hood: lin('#82857e'), line: lin('#4c4e4a'), panel: true },
  constructo: { a: 0.27, b: 0.2, h: 1.14, body: lin('#24413a'), hood: lin('#33574e'), line: lin('#16302a'), panel: false },
};
const DARK = lin('#17191a'), FOOT = lin('#3a3b39'), INNER = lin('#2c3f58');
export const binShade = (id: BinId): readonly [number, number, number] => [LOOKS[id].a * 2.5, LOOKS[id].b * 2.7, 0];

const cache = new Map<string, CarMesh>();
export function binMesh(id: BinId, lo = false): CarMesh {
  const key = `${id}${lo}`, hit = cache.get(key); if (hit) return hit;
  const { a, b, h, body, hood, line, panel } = LOOKS[id], n = lo ? 8 : 20, p: number[] = [], nn: number[] = [], c: number[] = [];
  const v = (q: V3, m: V3, col: V3): void => { p.push(...q); nn.push(...m); c.push(...col); };
  /** Around the lens: 0 at +x, a quarter at +y. */
  const at = (k: number, z: number, s = 1): V3 => { const t = k / n * Math.PI * 2; return [Math.cos(t) * a * s, Math.sin(t) * b * s, z]; };
  const out = (k: number, up = 0): V3 => { const t = k / n * Math.PI * 2, x = Math.cos(t) / a, y = Math.sin(t) / b, l = Math.hypot(x, y, up * 4) || 1; return [x / l, y / l, up * 4 / l]; };
  const wall = (k: number, z0: number, z1: number, col: V3, s = 1, z1b = z1): void => { const m0 = out(k), m1 = out(k + 1); v(at(k, z0, s), m0, col); v(at(k + 1, z0, s), m1, col); v(at(k + 1, z1b, s), m1, col); v(at(k, z0, s), m0, col); v(at(k + 1, z1b, s), m1, col); v(at(k, z1, s), m0, col); };
  const mouth0 = h - 0.27, mouth1 = h - 0.13, arch = 0.11, front = (k: number) => { const t = (k + 0.5) / n; return t > 0.08 && t < 0.42; };
  /** The hood's edge rises to the middle, seen from the front. */
  const rim = (k: number) => { const x = Math.cos(k / n * Math.PI * 2); return mouth1 + 0.02 + arch * 0.55 * (1 - x * x); };
  for (let k = 0; k < n; k++) {
    if (!lo) wall(k, 0, 0.04, FOOT, 0.94);
    wall(k, lo ? 0 : 0.04, mouth0, body);
    if (front(k)) wall(k, mouth0, rim(k) - 0.05, DARK, 0.86, rim(k + 1) - 0.05); else wall(k, mouth0, rim(k) - 0.05, body, 1, rim(k + 1) - 0.05);
    // The hood: a band and an arched lid.
    { const m0 = out(k), m1 = out(k + 1), s = 1.03; v(at(k, rim(k) - 0.06, s), m0, hood); v(at(k + 1, rim(k + 1) - 0.06, s), m1, hood); v(at(k + 1, rim(k + 1), s), m1, hood); v(at(k, rim(k) - 0.06, s), m0, hood); v(at(k + 1, rim(k + 1), s), m1, hood); v(at(k, rim(k), s), m0, hood); }
    const lid = (j: number): V3 => { const q = at(j, rim(j), 1.03); return q; }, top: V3 = [0, 0, mouth1 + arch], up = (q: V3): V3 => { const x = q[0] / a * 0.55, l = Math.hypot(x, 0.12 * q[1] / b, 1); return [x / l, 0.12 * q[1] / b / l, 1 / l]; };
    // Two strips to each side of the ridge keep the arch round.
    const q0 = lid(k), q1 = lid(k + 1), half = (q: V3): V3 => { const x = q[0] * 0.5; return [x, q[1] * 0.5, mouth1 + 0.02 + arch * (0.55 + 0.35 * (1 - (x / a) ** 2)) * 0.95]; }, h0 = half(q0), h1 = half(q1);
    if (lo) { v(q0, up(q0), hood); v(q1, up(q1), hood); v(top, [0, 0, 1], hood); }
    else { v(q0, up(q0), hood); v(q1, up(q1), hood); v(h1, up(h1), hood); v(q0, up(q0), hood); v(h1, up(h1), hood); v(h0, up(h0), hood); v(h0, up(h0), hood); v(h1, up(h1), hood); v(top, [0, 0, 1], hood); }
    // The rim of the mouth, its far side in the shade of the bag.
    if (front(k)) { v(at(k, mouth0), [0, 0, 1], body); v(at(k + 1, mouth0), [0, 0, 1], body); v(at(k + 1, mouth0, 0.86), [0, 0, 1], INNER); v(at(k, mouth0), [0, 0, 1], body); v(at(k + 1, mouth0, 0.86), [0, 0, 1], INNER); v(at(k, mouth0, 0.86), [0, 0, 1], INNER); }
    // The two ends of the mouth.
    for (const [e, inn] of [[k, !front(k - 1)], [k + 1, !front(k + 1)]] as const) if (front(k) && inn) { const m: V3 = [e === k ? -1 : 1, 0.2, 0], z = rim(e) - 0.05; v(at(e, mouth0), m, line); v(at(e, mouth0, 0.86), m, line); v(at(e, z, 0.86), m, line); v(at(e, mouth0), m, line); v(at(e, z, 0.86), m, line); v(at(e, z), m, line); }
    if (lo) continue;
    // The door: a line round a panel on the front; the Constructo has a seam at each side instead.
    if (panel && front(k)) { wall(k, mouth0 - 0.115, mouth0 - 0.1, line, 1.006); if (!front(k - 1) || !front(k + 1)) { const e = front(k - 1) ? k + 1 : k, w = 0.12 * (front(k - 1) ? -1 : 1); const m = out(e); v(at(e, 0.1, 1.006), m, line); v(at(e + w, 0.1, 1.006), m, line); v(at(e + w, mouth0 - 0.1, 1.006), m, line); v(at(e, 0.1, 1.006), m, line); v(at(e + w, mouth0 - 0.1, 1.006), m, line); v(at(e, mouth0 - 0.1, 1.006), m, line); } }
  }
  // Every face turned outwards: the strips above were laid without minding their winding.
  for (let i = 0; i < p.length; i += 9) {
    const e = [p[i + 3] - p[i], p[i + 4] - p[i + 1], p[i + 5] - p[i + 2]], g = [p[i + 6] - p[i], p[i + 7] - p[i + 1], p[i + 8] - p[i + 2]], m = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]];
    if (m[0] * (nn[i] + nn[i + 3] + nn[i + 6]) + m[1] * (nn[i + 1] + nn[i + 4] + nn[i + 7]) + m[2] * (nn[i + 2] + nn[i + 5] + nn[i + 8]) < 0) for (const l of [p, nn, c]) for (let j = 0; j < 3; j++) [l[i + 3 + j], l[i + 6 + j]] = [l[i + 6 + j], l[i + 3 + j]];
  }
  const mesh: CarMesh = { positions: Float32Array.from(p), normals: Float32Array.from(nn), colours: Float32Array.from(c), triangles: p.length / 9 }; cache.set(key, mesh); return mesh;
}
