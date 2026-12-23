// Shapes the play places share: tube bars, tiled roofs, board walls, mesh fences, animals.
import earcut from 'earcut';
import { IconSoup, type V } from '../streetIcons/soup';

export const STEEL = '#dce3e6', FENCE_GREEN = '#1f5a45', WHITE = '#f2f1ea';
const lerp = (a: V, b: V, t: number): V => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t) as V;

/** A bent tube through `pts`. */
export function tube(b: IconSoup, pts: readonly V[], w: number, hex: string, sides = 8): void { for (let i = 0; i + 1 < pts.length; i++) b.bar(pts[i], pts[i + 1], w, hex, sides); }
/** A smooth line through `pts`, `n` steps between each two. */
export function smooth(pts: readonly V[], n = 4): V[] {
  const at = (i: number): V => pts[Math.max(0, Math.min(pts.length - 1, i))], out: V[] = [];
  for (let i = 0; i + 1 < pts.length; i++) for (let k = 0; k < n; k++) {
    const t = k / n, [p, q, r, s] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    out.push([0, 1, 2].map(j => 0.5 * (2 * q[j] + (r[j] - p[j]) * t + (2 * p[j] - 5 * q[j] + 4 * r[j] - s[j]) * t * t + (3 * q[j] - p[j] - 3 * r[j] + s[j]) * t * t * t)) as V);
  }
  return [...out, pts[pts.length - 1]];
}
/** A flat face over any ring, seen from above. */
export function fill(b: IconSoup, ring: readonly [number, number][], z: number, hex: string): void {
  const at = earcut(ring.flat());
  for (let i = 0; i < at.length; i += 3) {
    const [p, q, r] = [ring[at[i]], ring[at[i + 1]], ring[at[i + 2]]], up = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) > 0;
    b.tri([...p, z], [...(up ? q : r), z], [...(up ? r : q), z], hex);
  }
}

type Flat = [number, number];
/** A flat shape laid over sloping ground, `on` the height at each point, cut into squares of `cell` metres so that it follows it. */
export function drape(b: IconSoup, ring: readonly Flat[], on: (p: Flat) => V, hex: string, cell = 1.5): void {
  const tris = earcut(ring.flat()), clip = (poly: Flat[], axis: 0 | 1, at: number, sign: 1 | -1): Flat[] => {
    const out: Flat[] = [], d = (p: Flat): number => (p[axis] - at) * sign;
    poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], a = d(p), c = d(q); if (a >= 0) out.push(p); if (a >= 0 !== c >= 0) { const t = a / (a - c); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } });
    return out;
  };
  for (let t = 0; t < tris.length; t += 3) {
    let tri: Flat[] = [ring[tris[t]], ring[tris[t + 1]], ring[tris[t + 2]]];
    if ((tri[1][0] - tri[0][0]) * (tri[2][1] - tri[0][1]) - (tri[1][1] - tri[0][1]) * (tri[2][0] - tri[0][0]) < 0) tri = [tri[0], tri[2], tri[1]];
    const xs = tri.map(p => p[0]), ys = tri.map(p => p[1]);
    for (let i = Math.floor(Math.min(...xs) / cell); i * cell < Math.max(...xs); i++) for (let j = Math.floor(Math.min(...ys) / cell); j * cell < Math.max(...ys); j++) {
      const c = clip(clip(clip(clip(tri, 0, i * cell, 1), 0, (i + 1) * cell, -1), 1, j * cell, 1), 1, (j + 1) * cell, -1);
      for (let k = 1; k + 1 < c.length; k++) b.tri(on(c[0]), on(c[k]), on(c[k + 1]), hex);
    }
  }
}

/** A roof face in rows of pantiles running up the slope from the eave e0-e1 to the ridge r0-r1 (a hip narrows; a point is r0 = r1). */
export function tiledFace(b: IconSoup, e0: V, e1: V, r0: V, r1: V, tones: readonly string[], pitch = 0.3): void {
  const L = Math.hypot(e1[0] - e0[0], e1[1] - e0[1]), u = [(e1[0] - e0[0]) / L, (e1[1] - e0[1]) / L];
  const along = (p: V) => (p[0] - e0[0]) * u[0] + (p[1] - e0[1]) * u[1], s0 = along(r0), s1 = along(r1);
  // The slope's own direction: from the eave line to the ridge line, square to the eave.
  const foot = lerp(e0, e1, s0 / L), up: V = [r0[0] - foot[0], r0[1] - foot[1], r0[2] - foot[2]];
  const top = (s: number): number => s < s0 ? s / Math.max(s0, 1e-6) : s > s1 ? (L - s) / Math.max(L - s1, 1e-6) : 1;
  const n = Math.max(1, Math.round(L / pitch)), at = (s: number, f: number, lift: number): V => { const q = lerp(e0, e1, s / L); return [q[0] + up[0] * f, q[1] + up[1] * f, q[2] + up[2] * f + lift]; };
  const cuts = new Set<number>([s0, s1]);
  for (let i = 0; i <= 2 * n; i++) cuts.add(L * i / (2 * n));
  const s = [...cuts].filter(v => v >= 0 && v <= L).sort((a, c) => a - c), lift = (v: number) => 0.06 * Math.abs(Math.sin(v / (L / n) * Math.PI));
  for (let i = 0; i + 1 < s.length; i++) {
    const a = s[i], c = s[i + 1]; if (c - a < 1e-4) continue;
    const hex = tones[Math.floor((a + c) / 2 / (L / n)) * 7 % tones.length], fa = Math.max(0, top(a)), fc = Math.max(0, top(c));
    const p = at(a, 0, lift(a)), q = at(c, 0, lift(c)), r = at(c, fc, lift(c)), t = at(a, fa, lift(a));
    if (fc > 1e-3) b.tri(p, q, r, hex);
    if (fa > 1e-3) b.tri(p, r, t, hex);
  }
}

/** Boards on an upright wall from (x0,y0) to (x1,y1), seen from the right of that direction: lying boards, each a shade apart. */
export function boards(b: IconSoup, x0: number, y0: number, x1: number, y1: number, z0: number, z1: number, tones: readonly string[], h = 0.18, out = 0): void {
  const L = Math.hypot(x1 - x0, y1 - y0), nx = (y1 - y0) / L, ny = -(x1 - x0) / L, n = Math.max(1, Math.round((z1 - z0) / h));
  for (let i = 0; i < n; i++) {
    const a = z0 + (z1 - z0) * i / n, c = z0 + (z1 - z0) * (i + 1) / n, o = out + 0.025, p = out + 0.005, hex = tones[(i * 5 + 1) % tones.length];
    b.quad([x0 + nx * o, y0 + ny * o, a], [x1 + nx * o, y1 + ny * o, a], [x1 + nx * p, y1 + ny * p, c], [x0 + nx * p, y0 + ny * p, c], hex);
  }
}
/** A flat panel hung `out` in front of the same wall, from `s0` to `s1` metres along it. */
export function panel(b: IconSoup, x0: number, y0: number, x1: number, y1: number, s0: number, s1: number, z0: number, z1: number, hex: string, out = 0.05): void {
  const L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L, nx = uy * out, ny = -ux * out;
  const at = (s: number, z: number, o = 1): V => [x0 + ux * s + nx * o, y0 + uy * s + ny * o, z];
  b.quad(at(s0, z0), at(s1, z0), at(s1, z1), at(s0, z1), hex);
  b.quad(at(s0, z1), at(s1, z1), at(s1, z1, 0), at(s0, z1, 0), hex); b.quad(at(s0, z0, 0), at(s0, z0), at(s0, z1), at(s0, z1, 0), hex); b.quad(at(s1, z0), at(s1, z0, 0), at(s1, z1, 0), at(s1, z1), hex);
}

/** The farm's fence: round green posts, a tube on top, a lying wire every 0.2 m and thin upright wires. */
export function meshFence(b: IconSoup, pts: readonly (readonly [number, number])[], h = 1.2, post = 2.5): void {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(L / post)), m = Math.max(1, Math.round(L / 0.1));
    const at = (t: number, z: number): V => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z];
    for (let k = i ? 1 : 0; k <= n; k++) b.bar(at(k / n, -0.3), at(k / n, h + 0.03), 0.09, FENCE_GREEN, 6);
    b.bar(at(0, h), at(1, h), 0.06, FENCE_GREEN, 6);
    for (const z of [0.1, 0.3, 0.5, 0.7, 0.9, 1.1]) if (z < h) b.bar(at(0, z), at(1, z), 0.014, FENCE_GREEN, 3);
    for (let k = 1; k < m; k++) b.bar(at(k / m, 0.05), at(k / m, h), 0.007, FENCE_GREEN, 3);
  }
}
/** The park's gate and fence of upright bars. */
export function barFence(b: IconSoup, pts: readonly (readonly [number, number])[], h = 0.85, hex = '#23463c'): void {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(L / 2.4)), m = Math.max(1, Math.round(L / 0.14));
    const at = (t: number, z: number): V => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z];
    for (let k = i ? 1 : 0; k <= n; k++) b.bar(at(k / n, -0.3), at(k / n, h + 0.06), 0.08, hex);
    for (const z of [0.14, h - 0.1]) b.bar(at(0, z), at(1, z), 0.035, hex);
    for (let k = 1; k < m; k++) b.bar(at(k / m, 0.05), at(k / m, h), 0.02, hex, 3);
  }
}

/** A trough of summer flowers, long side on x, hung on a fence. */
export function flowerBox(b: IconSoup, z: number, tones: readonly string[]): void {
  b.box(-0.4, -0.1, z - 0.2, 0.4, 0.1, z, '#c97a55');
  for (let i = 0; i < 44; i++) { // small heads, thickest in the middle, some hanging over the front
    const u = ((i * 29) % 44) / 43 * 2 - 1, v = ((i * 17) % 11) / 10 * 2 - 1, w = ((i * 7) % 5) / 4;
    b.blob([u * 0.42, v * 0.15, z - 0.04 + (1 - v * v) * 0.14 * (1.2 - u * u * 0.6) + w * 0.03], [0.062, 0.062, 0.05], i % 4 === 3 ? '#5e9a4a' : tones[Math.floor((u + 1) * 1.99 + (i % 3) * 0.4) % tones.length], 5);
  }
}

export interface Coat { body: string; face: string; legs: string }
/** Sheep and goats, nose to +x, standing. */
export function sheep(b: IconSoup, c: Coat): void {
  b.blob([0, 0, 0.5], [0.42, 0.21, 0.23], c.body, 10); b.blob([-0.12, 0, 0.55], [0.3, 0.22, 0.2], c.body, 8);
  b.blob([0.4, 0, 0.66], [0.16, 0.12, 0.15], c.body, 8); b.blob([0.57, 0, 0.7], [0.14, 0.07, 0.085], c.face, 8);
  for (const s of [-1, 1]) { b.bar([0.5, s * 0.06, 0.75], [0.47, s * 0.17, 0.73], 0.05, c.face, 4, 0.02); for (const x of [-0.24, 0.24]) b.bar([x, s * 0.11, 0], [x, s * 0.11, 0.4], 0.05, c.legs, 5, 0.075); }
  b.blob([-0.43, 0, 0.48], [0.05, 0.05, 0.12], c.body, 6);
}
export function goat(b: IconSoup, c: Coat): void {
  b.blob([0, 0, 0.45], [0.36, 0.16, 0.19], c.body, 10); b.bar([0.26, 0, 0.52], [0.42, 0, 0.72], 0.17, c.body, 6, 0.13);
  b.blob([0.5, 0, 0.74], [0.13, 0.065, 0.075], c.body, 8); b.blob([0.6, 0, 0.71], [0.05, 0.05, 0.05], c.face, 6);
  b.bar([0.55, 0, 0.66], [0.54, 0, 0.56], 0.05, c.body, 4, 0.01); b.bar([-0.34, 0, 0.55], [-0.44, 0, 0.66], 0.06, c.body, 4, 0.03);
  for (const s of [-1, 1]) {
    b.bar([0.46, s * 0.03, 0.8], [0.36, s * 0.05, 0.93], 0.035, '#8d8274', 5, 0.012); b.bar([0.46, s * 0.06, 0.77], [0.42, s * 0.16, 0.74], 0.05, c.body, 4, 0.02);
    for (const x of [-0.22, 0.22]) b.bar([x, s * 0.09, 0], [x, s * 0.09, 0.38], 0.042, c.legs, 5, 0.07);
  }
}
export function hen(b: IconSoup, body: string, tail = body): void {
  b.blob([0, 0, 0.21], [0.15, 0.09, 0.1], body, 8); b.bar([-0.1, 0, 0.24], [-0.21, 0, 0.36], 0.1, tail, 5, 0.05);
  b.bar([0.1, 0, 0.25], [0.14, 0, 0.37], 0.08, body, 5, 0.055); b.blob([0.15, 0, 0.39], [0.045, 0.035, 0.04], body, 6);
  b.box(0.12, -0.01, 0.42, 0.18, 0.01, 0.46, '#d23b33'); b.bar([0.18, 0, 0.385], [0.225, 0, 0.375], 0.025, '#e5a63a', 3, 0.005);
  for (const s of [-1, 1]) b.bar([0, s * 0.035, 0], [0, s * 0.035, 0.13], 0.018, '#d99a3c', 3);
}

/** A stem from p to q with `n` leaves wound up it, `size` long at the foot and smaller towards the top. `simple` leaves are plain triangles. */
export function sprig(b: IconSoup, p: V, q: V, n: number, size: number, turn: number, tones: readonly string[], stem: string, simple = false): void {
  b.bar(p, q, 0.012, stem, 3, 0.004);
  for (let c = 0; c < n; c++) {
    const f = (c + 0.5) / n, a = c * 2.4 + turn, reach = size * (1 - 0.54 * f), half = reach * 0.3, [u, v] = [Math.cos(a), Math.sin(a)], o = lerp(p, q, f), hex = tones[c % tones.length];
    const l: V = [o[0] + u * reach * 0.5 + v * half, o[1] + v * reach * 0.5 - u * half, o[2] + reach * 0.4], r: V = [o[0] + u * reach * 0.5 - v * half, o[1] + v * reach * 0.5 + u * half, o[2] + reach * 0.4], tip: V = [o[0] + u * reach, o[1] + v * reach, o[2] + reach * 0.35];
    if (simple) { b.tri(o, l, tip, hex); b.tri(o, tip, r, hex); b.tri(o, tip, l, hex); } else b.sheet(o, l, tip, r, hex);
  }
}

/** A board cut to an outline in the upright x-z plane and `y0` to `y1` thick. */
export function slab(b: IconSoup, ring: readonly [number, number][], y0: number, y1: number, hex: string, edge = hex): void {
  const area = ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), r = area > 0 ? ring : [...ring].reverse(), at = earcut(r.flat());
  for (let i = 0; i < at.length; i += 3) {
    const [p, q, s] = [r[at[i]], r[at[i + 1]], r[at[i + 2]]], turn = (q[0] - p[0]) * (s[1] - p[1]) - (q[1] - p[1]) * (s[0] - p[0]) > 0, [m, n] = turn ? [q, s] : [s, q];
    b.tri([p[0], y0, p[1]], [m[0], y0, m[1]], [n[0], y0, n[1]], hex); b.tri([p[0], y1, p[1]], [n[0], y1, n[1]], [m[0], y1, m[1]], hex);
  }
  r.forEach((p, i) => { const q = r[(i + 1) % r.length]; b.quad([p[0], y0, p[1]], [p[0], y1, p[1]], [q[0], y1, q[1]], [q[0], y0, q[1]], edge); });
}
/** A spring standing on z0, wound round (x, y). */
export function coil(b: IconSoup, x: number, y: number, z0: number, z1: number, r: number, wire: number, turns: number, hex: string): void {
  const n = Math.round(turns * 12);
  tube(b, Array.from({ length: n + 1 }, (_, i): V => [x + r * Math.cos(i / 6 * Math.PI), y + r * Math.sin(i / 6 * Math.PI), z0 + (z1 - z0) * i / n]), wire, hex, 5);
}
