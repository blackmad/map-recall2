/** Clothes: rails, folded shelves, a fitting room, a round rail, dressed figures in the window. */
import { ACC, ACC2, ALL, backPanel, FIX, g, GLOW, SOFT, type Module } from '../common.js';
import { dice, KitMesh, paint, type Lod, type Paint } from '../mesh.js';
import { board, CHROME, DARK, hung, mannequin, stack, trousers } from '../pieces.js';

const mod = (id: string, at: Module['at'], w: number, d: number, h: number, build: Module['build']): Module => ({ id: `fashion-${id}`, trade: 'fashion', w, d, h, at, build });
const MIRROR = paint('#c9d5d6', { gloss: true }), BRASS = paint('#c79a4a', { gloss: true }), WOOD = paint(2, { gloss: true });

/** A dress on its hanger, hook at z = 0. */
function dress(lod: Lod, c: Paint, len = 1.02): KitMesh {
  const m = new KitMesh(lod); if (lod === 2) return m.box(-0.17, 0.17, -0.05, 0.05, -len, -0.12, c, { skip: '-y' });
  const n = lod ? 7 : 14, el = (z: number, w: number, d: number, wave = 0) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, k = 1 + wave * Math.cos(a * 5); return [Math.cos(a) * w * k, Math.sin(a) * d * k, z] as [number, number, number]; });
  m.loft([el(-len, 0.24, 0.075, 0.1), el(-0.62, 0.17, 0.055, 0.05), el(-0.46, 0.125, 0.042), el(-0.27, 0.16, 0.05), el(-0.12, 0.13, 0.03), el(-0.1, 0.05, 0.02)], c, { cap0: true });
  m.tube([[-0.1, 0, -0.12], [0, 0, -0.06], [0.1, 0, -0.12]], 0.007, DARK, { seg: 3 }); m.tube([[0, 0, -0.07], [0, 0, 0]], 0.004, CHROME, { seg: 3 }); return m;
}
export function bag(m: KitMesh, x: number, y: number, z: number, c: Paint, s = 1): void {
  m.box(x - 0.13 * s, x + 0.13 * s, y - 0.055 * s, y + 0.055 * s, z, z + 0.19 * s, c, { r: 0.022 * s }); if (m.lod === 2) return;
  m.box(x - 0.132 * s, x + 0.132 * s, y - 0.057 * s, y + 0.06 * s, z + 0.11 * s, z + 0.193 * s, c, { r: 0.022 * s }); m.box(x - 0.018 * s, x + 0.018 * s, y + 0.058 * s, y + 0.068 * s, z + 0.09 * s, z + 0.125 * s, BRASS);
  m.tube([-1, -0.6, 0, 0.6, 1].map(t => [x + t * 0.075 * s, y, z + (0.19 + 0.12 * Math.sqrt(1 - t * t)) * s] as [number, number, number]), 0.007 * s, c, { seg: 4 });
}
function rail(kind: 'dress' | 'mixed' | 'men', seed: number) {
  return (lod: Lod): KitMesh => {
    const m = new KitMesh(lod), roll = dice(seed); backPanel(m, 1.2, 2.24, SOFT); m.tube([[-0.58, 0.27, 1.72], [0.58, 0.27, 1.72]], 0.013, BRASS, { seg: 6 }); for (const x of [-0.56, 0.56]) m.tube([[x, 0.02, 1.72], [x, 0.27, 1.72]], 0.011, BRASS, { seg: 5 });
    const n = 11, base = Math.floor(roll() * 8), cache = new Map<string, KitMesh>();
    for (let i = 0; i < n; i++) { const c = (base + Math.floor(i / 2.4)) % 8, long = kind === 'dress' || i > 6, key = `${c}${long}`; if (!cache.has(key)) cache.set(key, long && kind === 'men' ? trousers(lod, g(c)) : long ? dress(lod, g(c), kind === 'dress' ? 1.05 : 0.92) : hung(lod, g(c), { sleeve: 'long', len: 0.64 })); m.add(cache.get(key)!, { at: [-0.5 + i * 1.0 / (n - 1), 0.27, 1.72], yaw: Math.PI / 2 - 0.42 + (roll() - 0.5) * 0.1 }); }
    board(m, -0.59, 0.59, 0.02, 0.36, 1.98, FIX, GLOW); for (let i = 0; i < 3; i++) if (i === 1) bag(m, -0.02, 0.19, 1.98, ACC, 0.95); else stack(m, -0.39 + i * 0.39, 0.19, 1.98, 4, ALL, roll, 0.29, 0.28);
    m.box(-0.59, 0.59, 0.02, 0.36, 0.08, 0.34, FIX, { r: 0.01, skip: '-y-z' }); m.box(-0.56, 0.56, 0.02, 0.3, 0, 0.08, DARK, { skip: '-y-z+z' }); bag(m, -0.36, 0.2, 0.34, g(5)); bag(m, 0.02, 0.2, 0.34, g(1), 0.85); stack(m, 0.38, 0.19, 0.34, 3, ALL, roll, 0.29, 0.28); return m;
  };
}
/** A figure in a dress or a coat. */
const figure = (v: 'a' | 'b' | 'c' | 'd', i: number): Module => mod(`figure-${v}`, 'window', 0.75, 0.6, 1.85, lod => {
  const m = new KitMesh(lod), skin = paint('#e3d5c2'), f = i % 2 === 0, t = new KitMesh(lod).add(mannequin(lod, (['stand', 'hip', 'stand', 'stride'] as const)[i], { skin, top: g(i * 2), legs: f ? skin : g(i + 3), feet: g(7), trim: g(i * 2), build: f ? 'f' : 'm', jacket: i === 1 || i === 3 ? g(i * 2 + 1) : undefined }));
  if (f) { const n = lod ? 8 : 18, el = (z: number, r: number, w: number) => Array.from({ length: n }, (_, k) => { const a = k / n * Math.PI * 2, q = 1 + w * Math.cos(a * 6); return [Math.cos(a) * r * q, Math.sin(a) * r * 0.78 * q, z] as [number, number, number]; }); t.loft([el(i ? 0.32 : 0.55, i ? 0.27 : 0.27, 0.07), el(0.8, 0.2, 0.03), el(1.0, 0.155, 0), el(1.1, 0.125, 0)], g(i * 2), { cap0: false }); t.lathe(0, 0, [[0.128, 1.07], [0.128, 1.1]], ACC, { seg: n }); bag(t, 0.27, 0.03, 0.62, g(i + 4), 0.8); }
  return m.add(t, { at: [0, 0.3, 0], yaw: [0.25, -0.3, 0.1, -0.2][i] });
});

export const FASHION: Module[] = [
  mod('rail', 'wall', 1.2, 0.5, 2.24, rail('mixed', 21)), mod('dresses', 'wall', 1.2, 0.5, 2.24, rail('dress', 34)), mod('men', 'wall', 1.2, 0.5, 2.24, rail('men', 27)),
  mod('shelves', 'wall', 1.2, 0.36, 2.24, lod => {
    const m = new KitMesh(lod), roll = dice(9); backPanel(m, 1.2, 2.24, SOFT); for (const x of [-0.585, -0.2, 0.2, 0.585]) m.box(x - 0.012, x + 0.012, 0.012, 0.34, 0.05, 2.2, FIX, { skip: '-y' });
    for (let r = 0; r < 6; r++) { const z = 0.08 + r * 0.42; board(m, -0.59, 0.59, 0.012, 0.35, z, FIX, GLOW); if (r < 5) for (let i = 0; i < 3; i++) { const x = -0.39 + i * 0.39; if ((i + r) % 4 === 1) bag(m, x, 0.18, z, g(i + r)); else stack(m, x, 0.18, z, 4 + Math.floor(roll() * 3), ALL, roll, 0.3, 0.28); } } return m;
  }),
  mod('fitting', 'wall', 1.2, 0.8, 2.24, lod => {
    // A curtained fitting room beside a tall mirror.
    const m = new KitMesh(lod); m.rect([0.6, 0.012, 0], [-1.2, 0, 0], [0, 0, 2.24], SOFT, 0.3); const n = lod === 2 ? 4 : lod ? 14 : 34, ring = (z: number) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return [0.56 - t * 0.62, 0.62 + Math.sin(t * Math.PI * 11) * (lod === 2 ? 0 : 0.03), z] as [number, number, number]; });
    m.loft([ring(0.1), ring(1.0), ring(2.02)], ACC, { open: true, cap0: false, cap1: false }); m.tube([[-0.1, 0.62, 2.04], [0.6, 0.62, 2.04]], 0.013, BRASS); m.box(-0.12, -0.08, 0.012, 0.66, 0, 2.2, FIX, { r: 0.008, skip: '-y-z' }); m.box(-0.12, 0.6, 0.012, 0.66, 2.2, 2.24, FIX, { r: 0.008, skip: '-y' });
    m.box(-0.56, -0.16, 0.012, 0.05, 0.12, 2.05, BRASS, { r: 0.01, skip: '-y' }); m.rect([-0.19, 0.052, 0.15], [-0.34, 0, 0], [0, 0, 1.87], MIRROR, 0.5); m.box(-0.5, -0.2, 0.12, 0.4, 0.42, 0.48, ACC2, { r: 0.02 }); for (const x of [-0.46, -0.24]) for (const y of [0.15, 0.37]) m.tube([[x, y, 0], [x, y, 0.42]], 0.012, FIX, { seg: 4 }); return m;
  }),
  mod('table', 'floor', 1.3, 0.8, 1.1, lod => {
    const m = new KitMesh(lod), roll = dice(14); m.box(-0.65, 0.65, 0, 0.8, 0.72, 0.77, WOOD, { r: 0.014, step: 0.2 }); for (const x of [-0.58, 0.58]) for (const y of [0.07, 0.73]) m.tube([[x, y, 0.72], [x * 1.03, y, 0]], [0.03, 0.02], FIX, { seg: 6 }); board(m, -0.55, 0.55, 0.08, 0.72, 0.26, FIX); stack(m, -0.3, 0.4, 0.26, 5, ALL, roll, 0.32, 0.3); bag(m, 0.24, 0.4, 0.26, ACC2, 1.2);
    for (const [x, y, n] of [[-0.45, 0.22, 5], [-0.45, 0.58, 4], [-0.09, 0.58, 6], [0.27, 0.58, 4]] as const) stack(m, x, y, 0.77, n, ALL, roll, 0.29, 0.28); bag(m, 0.42, 0.24, 0.77, g(2)); m.lathe(0.02, 0.22, [[0.06, 0.77], [0.085, 0.84], [0.04, 0.95], [0.046, 0.97]], ACC, { cap1: false }); if (lod < 2) for (let i = 0; i < 6; i++) { const a = i * 1.05; m.tube([[0.02, 0.22, 0.95], [0.02 + Math.cos(a) * 0.1, 0.22 + Math.sin(a) * 0.1, 1.2 + (i % 3) * 0.05]], 0.004, paint('#5f8f4a'), { seg: 3 }); m.ball(0.02 + Math.cos(a) * 0.105, 0.22 + Math.sin(a) * 0.105, 1.22 + (i % 3) * 0.05, 0.04, g(i)); } return m;
  }),
  mod('round-rail', 'floor', 1.1, 1.1, 1.45, lod => {
    const m = new KitMesh(lod), k = lod === 2 ? 8 : 16, r = 0.36; m.tube(Array.from({ length: k + 1 }, (_, i) => [Math.cos(i / k * Math.PI * 2) * r, 0.55 + Math.sin(i / k * Math.PI * 2) * r, 1.36] as [number, number, number]), 0.013, BRASS, { seg: 4 }); m.tube([[0, 0.55, 0], [0, 0.55, 1.36]], 0.018, BRASS); m.lathe(0, 0.55, [[0.3, 0], [0.28, 0.03], [0.03, 0.05]], DARK);
    for (const a of [0, Math.PI / 2]) m.tube([[Math.cos(a) * r, 0.55 + Math.sin(a) * r, 1.36], [-Math.cos(a) * r, 0.55 - Math.sin(a) * r, 1.36]], 0.009, BRASS, { seg: 4 }); const cache: KitMesh[] = [0, 1, 2, 3].map(c => c % 2 ? trousers(lod, g(c + 2)) : hung(lod, g(c), { sleeve: 'long', len: 0.7 }));
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; m.add(cache[Math.floor(i / 3.5)], { at: [Math.cos(a) * r, 0.55 + Math.sin(a) * r, 1.36], yaw: a }); } return m;
  }),
  figure('a', 0), figure('b', 1), figure('c', 2), figure('d', 3),
];
