/** Carpets (David 2026-12-25: "doesn't look like a carpet store"): rolls on end in every colour, woven rugs hung on the wall, a pile to leaf through. */
import { FIX, g, SOFT, type Module } from '../common.js';
import { KitMesh, paint, type Paint, type V3 } from '../mesh.js';
import { BLACK } from '../pieces.js';

const mod = (id: string, at: Module['at'], w: number, d: number, h: number, build: Module['build']): Module => ({ id: `rugs-${id}`, trade: 'rugs', w, d, h, at, build });
const WOOL = paint('#f0e4cb'), JUTE = paint('#c9ab78'), WOOD = paint(2, { gloss: true });
const wall = (m: KitMesh): void => { m.rect([0.6, 0.012, 0], [-1.2, 0, 0], [0, 0, 2.3], SOFT, 0.3); };
/** A roll standing on its end, or lying along x: its backing shows where the weave ends in a spiral. */
function roll(m: KitMesh, a: V3, b: V3, r: number, c: Paint): void {
  m.tube([a, b], r, c, { seg: [14, 8, 5][m.lod], caps: true }); if (m.lod === 2) return; const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), at = (k: number): V3 => [b[0] + d[0] / l * k, b[1] + d[1] / l * k, b[2] + d[2] / l * k];
  for (const [i, q] of [0.93, 0.68, 0.6, 0.36, 0.28].entries()) m.tube([at(i * 0.0012 - 0.004), at(0.002 + i * 0.0012)], r * q, i % 2 ? c : JUTE, { seg: [14, 8, 5][m.lod], caps: true });
}
/** A woven rug over the parallelogram o, u, v: borders, a field, a medallion and its corner pieces, each a hair over the last along n. */
function rug(m: KitMesh, o: V3, u: V3, v: V3, n: V3, cols: readonly [number, number, number, number], kind = 0): void {
  let lift = 0; const at = (s: number, t: number): V3 => [0, 1, 2].map(k => o[k] + u[k] * s + v[k] * t + n[k] * lift) as V3, mul = (p: V3, k: number): V3 => [p[0] * k, p[1] * k, p[2] * k], sheet = (a: number, b: number, w: number, h: number, c: Paint): void => { m.rect(at(a, b), mul(u, w), mul(v, h), c, 9); };
  const U = Math.hypot(...u), V = Math.hypot(...v), e = 1 / U, f = 1 / V, step = (): void => { lift += 0.003; }, gem = (s: number, t: number, w: number, h: number, c: Paint): void => { const p: V3 = [0, 1, 2].map(k => u[k] * w / 2 + v[k] * h / 2) as V3, q: V3 = [0, 1, 2].map(k => -u[k] * w / 2 + v[k] * h / 2) as V3; m.rect(at(s, t - h / 2), p, q, c, 9); };
  const [A, B, C, D] = cols.map(i => g(i)); sheet(0, 0, 1, 1, A); step(); sheet(0.06 * e, 0.06 * f, 1 - 0.12 * e, 1 - 0.12 * f, WOOL); step(); sheet(0.085 * e, 0.085 * f, 1 - 0.17 * e, 1 - 0.17 * f, B); step(); if (m.lod === 2) { gem(0.5, 0.5, 0.5, 0.5, C); return; }
  // Small gems run round the border.
  const nu = Math.max(3, Math.round(U / 0.16)), nv = Math.max(3, Math.round(V / 0.16)); if (m.lod === 0) { for (let i = 0; i < nu; i++) for (const t of [0.13 * f, 1 - 0.13 * f]) gem((i + 0.5) / nu, t, 0.07 * e, 0.06 * f, i % 2 ? WOOL : D); for (let i = 1; i < nv - 1; i++) for (const s of [0.13 * e, 1 - 0.13 * e]) gem(s, (i + 0.5) / nv, 0.06 * e, 0.07 * f, i % 2 ? WOOL : D); }
  sheet(0.18 * e, 0.18 * f, 1 - 0.36 * e, 1 - 0.36 * f, WOOL); step(); sheet(0.2 * e, 0.2 * f, 1 - 0.4 * e, 1 - 0.4 * f, C); step();
  if (kind % 2) { const rows = Math.max(3, Math.round((V - 0.4) / 0.22)); for (let i = 0; i < rows; i++) for (let j = 0; j < 3; j++) { const s = 0.5 + (j - 1) * 0.24, t = 0.2 * f + (1 - 0.4 * f) * (i + 0.5) / rows; gem(s, t, 0.2, (1 - 0.4 * f) / rows * 0.86, (i + j) % 2 ? B : D); if (m.lod === 0) { step(); gem(s, t, 0.09, (1 - 0.4 * f) / rows * 0.36, WOOL); lift -= 0.003; } } return; }
  gem(0.5, 0.5, 0.56, 0.6, WOOL); step(); gem(0.5, 0.5, 0.5, 0.54, A); step(); gem(0.5, 0.5, 0.32, 0.36, D); step(); gem(0.5, 0.5, 0.16, 0.18, WOOL); for (const s of [0.3, 0.7]) for (const t of [0.24, 0.76]) gem(s, t, 0.13, 0.1, D);
}
const fringe = (m: KitMesh, x0: number, x1: number, y: number, z: number): void => { if (m.lod === 0) for (let i = 0, n = Math.round((x1 - x0) / 0.045); i < n; i++) { const x = x0 + (i + 0.5) * (x1 - x0) / n; m.box(x - 0.008, x + 0.008, y - 0.002, y + 0.002, z - 0.05, z, WOOL, { skip: '-y' }); } };
export const RUGS: Module[] = [
  // Rolls on end behind a bar, no two heights the same.
  mod('wall-rolls', 'wall', 1.2, 0.5, 2.3, lod => { const m = new KitMesh(lod); wall(m); for (let i = 0; i < 6; i++) { const x = -0.5 + i * 0.2, r = 0.088 + (i % 3) * 0.008, h = 1.72 + ((i * 5) % 7) * 0.065; roll(m, [x, 0.2, 0.02], [x, 0.14, h], r, g(i)); } for (let i = 0; i < 5; i++) { const x = -0.41 + i * 0.205, h = 1.1 + ((i * 3) % 5) * 0.09; roll(m, [x, 0.39, 0.02], [x, 0.34, h], 0.09, g(i * 3 + 2)); } for (const x of [-0.59, 0.59]) m.box(x - 0.014, x + 0.014, 0.02, 0.5, 0, 0.95, WOOD, { skip: '-z' }); m.box(-0.6, 0.6, 0.485, 0.51, 0.62, 0.68, WOOD, { r: 0.006 }); return m; }),
  mod('wall-woven', 'wall', 1.2, 0.1, 2.3, lod => { const m = new KitMesh(lod); wall(m); m.tube([[-0.56, 0.05, 2.18], [0.56, 0.05, 2.18]], 0.018, BLACK, { caps: true, seg: 6 }); m.box(-0.5, 0.5, 0.03, 0.045, 0.42, 2.18, g(0), { skip: '-y' }); rug(m, [0.5, 0.047, 0.42], [-1, 0, 0], [0, 0, 1.76], [0, 1, 0], [0, 4, 1, 3]); fringe(m, -0.5, 0.5, 0.045, 0.42); return m; }),
  mod('wall-kelim', 'wall', 1.2, 0.1, 2.3, lod => { const m = new KitMesh(lod); wall(m); m.tube([[-0.56, 0.05, 2.18], [0.56, 0.05, 2.18]], 0.018, BLACK, { caps: true, seg: 6 }); m.box(-0.5, 0.5, 0.03, 0.045, 0.42, 2.18, g(5), { skip: '-y' }); rug(m, [0.5, 0.047, 0.42], [-1, 0, 0], [0, 0, 1.76], [0, 1, 0], [5, 2, 6, 0], 1); fringe(m, -0.5, 0.5, 0.045, 0.42); return m; }),
  // Rolls lying in a rack, three high.
  mod('wall-rack', 'wall', 1.2, 0.62, 2.3, lod => { const m = new KitMesh(lod); wall(m); for (const x of [-0.585, 0.585]) for (const y of [0.05, 0.58]) m.box(x - 0.015, x + 0.015, y - 0.02, y + 0.02, 0, 2.2, BLACK, { skip: '-z' }); for (let r = 0; r < 3; r++) { const z = 0.12 + r * 0.72; for (const y of [0.05, 0.58]) m.box(-0.59, 0.59, y - 0.02, y + 0.02, z - 0.05, z, BLACK); for (let i = 0; i < 3; i++) roll(m, [-0.54, 0.13 + i * 0.185, z + 0.1], [0.54, 0.13 + i * 0.185, z + 0.1], 0.09, g(r * 3 + i)); for (let i = 0; i < 2; i++) roll(m, [-0.5, 0.31 + i * 0.185, z + 0.255], [0.53, 0.31 + i * 0.185, z + 0.255], 0.088, g(r * 3 + i + 4)); } return m; }),
  mod('pile', 'floor', 1.6, 1.05, 0.5, lod => { const m = new KitMesh(lod), n = lod === 2 ? 4 : 13, H = 0.42; for (let i = 0; i < n; i++) { const e = ((i * 7) % 5) * 0.008; m.box(-0.78 + e, 0.78 - ((i * 3) % 4) * 0.01, 0.02 + e, 1.03 - ((i * 5) % 4) * 0.012, i * H / n, (i + 1) * H / n - 0.003, i % 4 === 3 ? WOOL : g(i), { r: lod ? 0 : 0.008, skip: '-z' }); } rug(m, [-0.76, 0.05, H + 0.002], [1.52, 0, 0], [0, 0.96, 0], [0, 0, 1], [2, 5, 0, 3]);
    // The corner is folded back.
    if (lod < 2) { m.loft([[[0.76, 0.62, H + 0.03], [0.4, 1.01, H + 0.03]], [[0.6, 0.55, H + 0.085], [0.33, 0.85, H + 0.085]], [[0.42, 0.56, H + 0.03], [0.36, 0.63, H + 0.03]]], JUTE, { open: true }); } return m; }),
  mod('bunch', 'floor', 1.1, 0.9, 1.5, lod => { const m = new KitMesh(lod); m.box(-0.5, 0.5, 0.06, 0.84, 0, 0.1, FIX, { r: 0.01, skip: '-z' }); for (let i = 0; i < 9; i++) roll(m, [-0.34 + (i % 3) * 0.34, 0.2 + Math.floor(i / 3) * 0.25, 0.1], [-0.34 + (i % 3) * 0.34 + 0.02, 0.2 + Math.floor(i / 3) * 0.25 - 0.02, 1.0 + ((i * 5) % 7) * 0.075], 0.098, g(i * 3 + 1)); return m; }),
  // At the glass: a rug spread over a slant toward the street, rolls on end beside it.
  mod('window', 'window', 1.6, 0.6, 1.25, lod => { const m = new KitMesh(lod); m.box(-0.78, 0.22, 0.03, 0.1, 0, 0.9, FIX, { skip: '-z' }); m.loft([[[0.22, 0.56, 0], [-0.78, 0.56, 0]], [[0.22, 0.08, 0.98], [-0.78, 0.08, 0.98]]], g(0), { open: true }); rug(m, [0.22, 0.563, 0.0], [-1, 0, 0], [0, -0.48, 0.98], [0, 0.9, 0.44], [0, 4, 1, 3]); for (let i = 0; i < 4; i++) roll(m, [0.36 + i * 0.125, 0.22 + (i % 2) * 0.2, 0], [0.36 + i * 0.125, 0.2 + (i % 2) * 0.2, 0.84 + ((i * 3) % 4) * 0.11], 0.075, g(i * 2 + 1)); return m; }),
];
