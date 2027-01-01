/** Four shops that were all furnished as clothes shops: bags and suitcases, second-hand, children's clothes, lingerie. */
import { ACC, ACC2, ALL, backPanel, drawers, FIX, g, GLOW, SOFT, type Module } from '../common.js';
import { dice, KitMesh, paint, type Lod, type Paint } from '../mesh.js';
import { board, CHROME, DARK, hung, mannequin, pendant, plinth, stack, trousers } from '../pieces.js';
import { bag } from './fashion.js';

const mod = (id: string, at: Module['at'], w: number, d: number, h: number, build: Module['build']): Module => ({ id: `wear-${id}`, trade: 'wear', w, d, h, at, build });
const BRASS = paint('#c79a4a', { gloss: true }), WOOD = paint(2, { gloss: true }), CREAM = paint('#f2e8d6'), CLOUD = paint('#fbfaf6'), SKIN = paint('#ecdcc8');

/** A hard suitcase standing on its wheels, its handle up. */
function suitcase(m: KitMesh, x: number, y: number, z: number, c: Paint, s = 1, up = true): void {
  const w = 0.2 * s, d = 0.115 * s, h = 0.62 * s, f = z + 0.05 * s; m.box(x - w, x + w, y - d, y + d, f, f + h, c, { r: 0.045 * s }); if (m.lod === 2) return;
  if (m.lod === 0) for (let i = 0; i < 6; i++) { const px = x - w * 0.72 + i * w * 1.44 / 5; m.box(px - 0.007 * s, px + 0.007 * s, y + d, y + d + 0.006, f + 0.07 * s, f + h - 0.07 * s, c, { r: 0.003, skip: '-y' }); }
  for (const a of [-1, 1]) for (const b of [-1, 1]) m.ball(x + a * w * 0.78, y + b * d * 0.7, z + 0.026 * s, 0.026 * s, DARK);
  if (up) m.tube([[x - 0.085 * s, y - d * 0.6, f + h], [x - 0.085 * s, y - d * 0.6, f + h + 0.3 * s], [x + 0.085 * s, y - d * 0.6, f + h + 0.3 * s], [x + 0.085 * s, y - d * 0.6, f + h]], 0.009 * s, CHROME, { seg: 4 });
}
function backpack(m: KitMesh, x: number, y: number, z: number, c: Paint, c2: Paint): void {
  m.box(x - 0.15, x + 0.15, y - 0.085, y + 0.085, z, z + 0.42, c, { r: 0.06 }); if (m.lod === 2) return;
  m.box(x - 0.115, x + 0.115, y + 0.075, y + 0.13, z + 0.03, z + 0.21, c2, { r: 0.03 }); m.tube([[x - 0.045, y - 0.03, z + 0.41], [x, y - 0.03, z + 0.475], [x + 0.045, y - 0.03, z + 0.41]], 0.009, DARK, { seg: 4 });
}
/** A lamp with a fringed shade, a vase, a stack of books, a wireless: what a second-hand shop has one of. */
function oddment(m: KitMesh, k: number, x: number, y: number, z: number, roll: () => number): void {
  const c = g(k * 3 + 1), d = g(k + 4);
  switch (k % 6) {
    case 0: m.lathe(x, y, [[0.055, z], [0.05, z + 0.02], [0.018, z + 0.05], [0.03, z + 0.12], [0.012, z + 0.2]], BRASS); m.lathe(x, y, [[0.13, z + 0.19], [0.075, z + 0.33]], c, { cap0: false, cap1: false }); break;
    case 1: m.lathe(x, y, [[0.045, z], [0.085, z + 0.1], [0.07, z + 0.18], [0.028, z + 0.24], [0.042, z + 0.28]], paint(6 + (k * 3 + 1) % 8, { gloss: true }), { cap1: false }); break;
    case 2: { let h = z; for (let i = 0; i < 5; i++) { const t = 0.025 + roll() * 0.02, o = (roll() - 0.5) * 0.03; m.box(x - 0.1 + o, x + 0.1 + o, y - 0.075, y + 0.075, h, h + t - 0.002, g(i + k), { r: 0.003 }); h += t; } break; }
    case 3: m.box(x - 0.15, x + 0.15, y - 0.06, y + 0.06, z, z + 0.19, paint('#8a5a38', { gloss: true }), { r: 0.025 }); if (m.lod < 2) { m.rect([x - 0.02, y + 0.061, z + 0.03], [-0.1, 0, 0], [0, 0, 0.13], CREAM); m.ball(x + 0.07, y + 0.062, z + 0.13, 0.026, BRASS, { sy: 0.4 }); m.ball(x + 0.07, y + 0.062, z + 0.06, 0.018, BRASS, { sy: 0.4 }); } break;
    case 4: m.lathe(x, y, [[0.15, z], [0.15, z + 0.006], [0.082, z + 0.012], [0.078, z + 0.1], [0.05, z + 0.115]], d); if (m.lod < 2) m.lathe(x, y, [[0.084, z + 0.014], [0.082, z + 0.04]], DARK, { cap0: false, cap1: false }); break;
    default: m.lathe(x, y, [[0.05, z], [0.06, z + 0.02], [0.02, z + 0.04], [0.06, z + 0.09], [0.065, z + 0.16]], CHROME, { cap1: false }); m.lathe(x + 0.14, y, [[0.032, z], [0.036, z + 0.08]], c, { cap1: false });
  }
}
/** A rail packed with clothes of every colour and length. */
function jammed(m: KitMesh, x0: number, x1: number, y: number, z: number, n: number, seed: number, s = 1, short = false): void {
  const roll = dice(seed), cache = new Map<number, KitMesh>(); m.tube([[x0 - 0.03, y, z], [x1 + 0.03, y, z]], 0.014, CHROME, { seg: 5 });
  for (let i = 0; i < n; i++) { const c = Math.floor(roll() * 8), k = c * 3 + (short ? 0 : Math.floor(roll() * 3)); if (!cache.has(k)) cache.set(k, k % 3 === 2 ? trousers(m.lod, g(c)) : hung(m.lod, g(c), { sleeve: k % 3 ? 'long' : 'short', len: k % 3 ? 0.78 : 0.56 })); m.add(cache.get(k)!, { at: [x0 + (x1 - x0) * i / (n - 1), y, z], yaw: Math.PI / 2 - 0.3 + (roll() - 0.5) * 0.24, s }); }
}
/** A child's figure: a grown one is not a small one, so the head is bigger and the legs shorter. */
const child = (v: string, i: number): Module => mod(`child-${v}`, 'window', 0.7, 0.6, 1.3, lod => {
  const m = new KitMesh(lod), f = i % 2 === 0; m.add(mannequin(lod, i === 1 ? 'stride' : i === 2 ? 'hip' : 'stand', { skin: SKIN, top: g(i * 2), legs: g(i * 2 + 1), feet: g(i + 5), trim: ACC, shorts: i === 1, hoodie: i === 2 }), { at: [0, 0.3, 0], yaw: [0.3, -0.35, 0.15][i], s: [0.68, 0.68, 0.6] });
  m.ball(0, 0.31, 1.045, 0.098, SKIN, { sx: 0.9, sz: 1.08 });
  if (f && lod < 2) { m.lathe(0, 0.3, [[0.21, 0.42], [0.15, 0.56], [0.095, 0.66]], g(i * 2), { cap0: false, cap1: false }); }
  m.lathe(0, 0.305, [[0.106, 1.09], [0.1, 1.14], [0.05, 1.185], [0.001, 1.195]], ACC2); m.ball(0, 0.305, 1.205, 0.028, CLOUD); return m;
});
/** A bra and its briefs on one small hanger. */
function set(m: KitMesh, x: number, y: number, z: number, c: Paint): void {
  if (m.lod === 2) { m.box(x - 0.1, x + 0.1, y - 0.01, y + 0.02, z - 0.27, z - 0.05, c, { skip: '-y' }); return; }
  m.tube([[x - 0.1, y, z - 0.03], [x, y, z], [x + 0.1, y, z - 0.03]], 0.005, BRASS, { seg: 3 });
  for (const s of [-1, 1]) { m.tube([[x + s * 0.085, y, z - 0.03], [x + s * 0.06, y + 0.012, z - 0.09]], 0.005, c, { seg: 3 }); m.ball(x + s * 0.047, y + 0.008, z - 0.12, 0.045, c, { sy: 0.6, sz: 0.8 }); }
  m.box(x - 0.1, x + 0.1, y - 0.004, y + 0.006, z - 0.155, z - 0.14, c); // The briefs: a band dipping in the middle, legs cut in a curve down to a rounded foot.
  const cut = [[-0.092, -0.198], [-0.04, -0.204], [0, -0.207], [0.04, -0.204], [0.092, -0.198], [0.089, -0.226], [0.062, -0.236], [0.04, -0.254], [0.027, -0.277], [0.013, -0.29], [-0.013, -0.29], [-0.027, -0.277], [-0.04, -0.254], [-0.062, -0.236], [-0.089, -0.226]] as const, rim = (q: number, s: number) => cut.map(([a, b]) => [x + a * s, q, z - 0.24 + (b + 0.24) * s] as [number, number, number]);
  m.loft([rim(y - 0.006, 1), rim(y + 0.008, 1), rim(y + 0.016, 0.86)], c, { cap1: true });
}
/** A dressmaker's form on a turned stand: a satin body or a short slip. */
const bust = (v: string, i: number): Module => mod(`bust-${v}`, 'window', 0.6, 0.5, 1.5, lod => {
  const m = new KitMesh(lod), n = [22, 11, 6][lod], el = (z: number, w: number, d: number, fold = 0) => Array.from({ length: n }, (_, k) => { const a = k / n * Math.PI * 2, q = 1 + (lod ? 0 : fold * Math.cos(a * 11)); return [Math.cos(a) * w * q, 0.25 + Math.sin(a) * d * q, z] as [number, number, number]; }), silk = i ? g(3, { gloss: true }) : paint(3, { gloss: true });
  m.lathe(0, 0.25, [[0.16, 0], [0.15, 0.03], [0.03, 0.06], [0.022, 0.4], [0.02, 0.8]], WOOD); m.loft([el(1.2, 0.15, 0.1), el(1.31, 0.165, 0.085), el(1.35, 0.1, 0.062), el(1.39, 0.05, 0.046), el(1.46, 0.046, 0.044)], SKIN, { cap0: false }); m.ball(0, 0.25, 1.475, 0.03, BRASS);
  // One in a short slip, one in a body that ends at the hip.
  m.loft([...(i ? [el(0.66, 0.205, 0.16, 0.05)] : [el(0.76, 0.11, 0.09), el(0.8, 0.165, 0.118)]), el(0.88, 0.176, 0.126, i ? 0.02 : 0), el(1.02, 0.122, 0.096), el(1.14, 0.146, 0.114), el(1.24, 0.156, 0.103), el(1.27, 0.152, 0.092)], silk, { cap0: !i, cap1: false }); m.loft([el(1.0, 0.126, 0.1), el(1.035, 0.126, 0.1)], i ? ACC2 : CREAM, { cap0: false, cap1: false }); return m;
});

export const WEAR: Module[] = [
  mod('bag-shelves', 'wall', 1.2, 0.36, 2.3, lod => {
    const m = new KitMesh(lod); backPanel(m, 1.2, 2.3, SOFT); for (const x of [-0.585, 0.585]) m.box(x - 0.012, x + 0.012, 0.012, 0.34, 0.05, 2.26, FIX, { skip: '-y' });
    for (let r = 0; r < 5; r++) { const z = 0.1 + r * 0.45; board(m, -0.58, 0.58, 0.012, 0.35, z, FIX, GLOW); if (r < 4) for (let i = 0; i < 3; i++) { const x = -0.38 + i * 0.38, k = r * 3 + i; if ((k + r) % 5 === 3) backpack(m, x, 0.19, z, g(k), g(k + 3)); else bag(m, x, 0.19, z, k % 7 === 2 ? ACC : g(k * 3 + r), 1.05 + (k % 3) * 0.12); } } return m;
  }),
  mod('luggage-wall', 'wall', 1.2, 0.5, 2.3, lod => {
    const m = new KitMesh(lod); backPanel(m, 1.2, 2.3, SOFT); board(m, -0.59, 0.59, 0.012, 0.46, 1.06, FIX, GLOW); board(m, -0.59, 0.59, 0.012, 0.4, 1.86, FIX, GLOW);
    for (let i = 0; i < 3; i++) { suitcase(m, -0.39 + i * 0.4, 0.26, 0, g(i * 2 + 1), [1.12, 0.95, 0.78][i]); suitcase(m, -0.4 + i * 0.4, 0.23, 1.06, g(i + 4), [0.72, 0.8, 0.72][i], false); bag(m, -0.38 + i * 0.38, 0.2, 1.86, i === 1 ? ACC2 : g(i * 3), 1.2); } return m;
  }),
  mod('luggage', 'floor', 1.3, 0.9, 1.15, lod => {
    const m = new KitMesh(lod); m.box(-0.65, 0.65, 0, 0.9, 0, 0.12, FIX, { r: 0.012, skip: '-z', step: 0.3 }); suitcase(m, -0.38, 0.3, 0.12, g(0), 1.15); suitcase(m, 0.05, 0.3, 0.12, g(2), 0.95); suitcase(m, 0.42, 0.34, 0.12, g(5), 0.76); bag(m, -0.3, 0.68, 0.12, ACC, 1.3); backpack(m, 0.12, 0.68, 0.12, g(3), g(6)); bag(m, 0.46, 0.7, 0.12, g(7), 1.1); return m;
  }),
  mod('bag-window', 'window', 1.6, 0.6, 1.2, lod => {
    const m = new KitMesh(lod); for (const [x, y, h, k] of [[-0.58, 0.25, 0.62, 0], [-0.2, 0.38, 0.3, 3], [0.2, 0.22, 0.78, 1], [0.58, 0.36, 0.44, 6]] as const) { plinth(m, x, y, 0.34, 0.3, h, k % 2 ? CLOUD : FIX); bag(m, x, y, h, k === 3 ? ACC : g(k), 1.35); } suitcase(m, 0.03, 0.44, 0, g(5), 0.6, false); return m;
  }),
  mod('thrift-rail', 'wall', 1.2, 0.5, 2.3, lod => {
    const m = new KitMesh(lod), roll = dice(71); backPanel(m, 1.2, 2.3, SOFT); jammed(m, -0.52, 0.52, 0.27, 1.02, 15, 5, 0.94, true); jammed(m, -0.52, 0.52, 0.27, 1.86, 15, 8, 0.94, true); board(m, -0.59, 0.59, 0.02, 0.38, 1.98, FIX); for (let i = 0; i < 4; i++) oddment(m, [2, 4, 0, 1][i], -0.42 + i * 0.28, 0.2, 1.98, roll); return m;
  }),
  mod('thrift-shelf', 'wall', 1.2, 0.36, 2.3, lod => {
    const m = new KitMesh(lod), roll = dice(33); backPanel(m, 1.2, 2.3, SOFT); for (const x of [-0.585, 0, 0.585]) m.box(x - 0.014, x + 0.014, 0.012, 0.33, 0, 2.26, WOOD, { skip: '-y' });
    for (let r = 0; r < 6; r++) { const z = 0.08 + r * 0.42; board(m, -0.59, 0.59, 0.012, 0.34, z, WOOD); if (r < 5) for (let i = 0; i < 4; i++) { const x = -0.44 + i * 0.293, k = r * 5 + i * 2 + (r > 2 ? 1 : 0); if ((k + r) % 7 === 3) stack(m, x, 0.18, z, 4, ALL, roll, 0.24, 0.26); else oddment(m, k, x, 0.19, z, roll); } } return m;
  }),
  mod('thrift-crates', 'floor', 1.3, 0.8, 1.05, lod => {
    // Records and books in crates on a trestle, a suitcase of scarves on the floor.
    const m = new KitMesh(lod), roll = dice(4); m.box(-0.65, 0.65, 0, 0.8, 0.68, 0.72, WOOD, { r: 0.01, step: 0.25 }); for (const x of [-0.55, 0.55]) for (const s of [-1, 1]) m.tube([[x, 0.4 - s * 0.05, 0.68], [x, 0.4 + s * 0.3, 0]], 0.02, WOOD, { seg: 4 });
    for (const [x, k] of [[-0.42, 0], [0, 3], [0.42, 5]] as const) { for (const [a, b, c, d] of [[-0.19, 0.19, 0.1, 0.12], [-0.19, 0.19, 0.66, 0.68], [-0.19, -0.17, 0.1, 0.68], [0.17, 0.19, 0.1, 0.68]] as const) m.box(x + a, x + b, c, d, 0.72, 0.92, paint('#c69a62'), { skip: '-z' }); const n = [15, 8, 4][lod]; for (let i = 0; i < n; i++) { const y = 0.15 + i * 0.49 / (n - 1); m.box(x - 0.155, x + 0.155, y, y + 0.4 / n, 0.73, 0.99 + roll() * 0.05, g(Math.floor(roll() * 8) + k), { skip: '-z' }); } }
    suitcase(m, -0.25, 0.4, 0, g(4), 0.62, false); stack(m, 0.3, 0.42, 0, 5, ALL, roll, 0.42, 0.34); return m;
  }),
  mod('thrift-round', 'floor', 1.2, 0.7, 1.5, lod => {
    const m = new KitMesh(lod); for (const x of [-0.56, 0.56]) { m.tube([[x, 0.35, 0.05], [x, 0.35, 1.42]], 0.014, CHROME, { seg: 5 }); m.tube([[x, 0.1, 0.05], [x, 0.6, 0.05]], 0.014, CHROME, { seg: 5 }); } jammed(m, -0.5, 0.5, 0.35, 1.42, 17, 19); return m;
  }),
  mod('thrift-window', 'window', 1.6, 0.6, 1.5, lod => {
    // An armchair, a standard lamp, a chest with a wireless and a vase: one of everything.
    const m = new KitMesh(lod), roll = dice(6), c = ACC; m.box(-0.72, -0.08, 0.06, 0.56, 0.16, 0.42, c, { r: 0.04 }); m.box(-0.72, -0.08, 0.02, 0.16, 0.38, 0.86, c, { r: 0.05 }); for (const x of [-0.72, -0.18]) m.box(x, x + 0.1, 0.08, 0.54, 0.36, 0.58, c, { r: 0.035 }); for (const x of [-0.66, -0.14]) for (const y of [0.12, 0.5]) m.tube([[x, y, 0.17], [x, y, 0]], [0.022, 0.012], WOOD, { seg: 5 }); m.box(-0.56, -0.24, 0.17, 0.25, 0.44, 0.7, ACC2, { r: 0.04 });
    m.lathe(0.1, 0.24, [[0.12, 0], [0.11, 0.025], [0.014, 0.04], [0.012, 1.16]], BRASS); m.lathe(0.1, 0.24, [[0.2, 1.12], [0.12, 1.42]], paint('#f3cf8e', { glow: true }), { cap0: false, cap1: false });
    m.box(0.3, 0.76, 0.08, 0.5, 0, 0.6, WOOD, { r: 0.012, skip: '-z' }); if (lod < 2) for (let i = 0; i < 3; i++) { m.box(0.325, 0.735, 0.5, 0.512, 0.05 + i * 0.18, 0.2 + i * 0.18, WOOD, { r: 0.005, skip: '-y' }); m.ball(0.53, 0.52, 0.125 + i * 0.18, 0.014, BRASS); } oddment(m, 3, 0.45, 0.28, 0.6, roll); oddment(m, 1, 0.68, 0.3, 0.6, roll); return m;
  }),
  mod('kids-wall', 'wall', 1.2, 0.4, 2.3, lod => {
    // Little clothes on two low rails, a cloud on the wall, shoes and boxes over them.
    const m = new KitMesh(lod), roll = dice(27); backPanel(m, 1.2, 2.3, SOFT); for (const [z, seed] of [[0.72, 3], [1.34, 12]] as const) { m.tube([[-0.55, 0.22, z], [0.55, 0.22, z]], 0.013, FIX, { seg: 5 }); const cache = new Map<number, KitMesh>(), r = dice(seed); for (let i = 0; i < 11; i++) { const c = Math.floor(i / 2 + seed) % 8; if (!cache.has(c)) cache.set(c, hung(lod, g(c), { sleeve: c % 2 ? 'long' : 'short', len: 0.6, print: CLOUD })); m.add(cache.get(c)!, { at: [-0.48 + i * 0.096, 0.22, z], yaw: Math.PI / 2 - 0.62 + (r() - 0.5) * 0.1, s: 0.62 }); } }
    board(m, -0.59, 0.59, 0.012, 0.32, 1.46, FIX, GLOW); for (let i = 0; i < 4; i++) stack(m, -0.44 + i * 0.29, 0.17, 1.46, 3 + i % 2, ALL, roll, 0.22, 0.22); for (const [x, z, r] of [[-0.24, 1.98, 0.1], [-0.08, 2.03, 0.14], [0.1, 2.02, 0.12], [0.24, 1.97, 0.09]] as const) m.ball(x, 0.03, z, r, CLOUD, { sy: 0.25 }); return m;
  }),
  mod('kids-house', 'wall', 1.2, 0.4, 2.3, lod => {
    // A set of shelves with a roof, for toys and small shoes.
    const m = new KitMesh(lod), roll = dice(15); backPanel(m, 1.2, 2.3, SOFT); for (const x of [-0.5, 0.5]) m.box(x - 0.018, x + 0.018, 0.012, 0.36, 0, 1.5, FIX, { skip: '-y' }); for (const s of [-1, 1]) m.tube([[s * 0.58, 0.19, 1.44], [0, 0.19, 1.98]], 0.028, ACC, { seg: 4 });
    for (let r = 0; r < 4; r++) { const z = 0.06 + r * 0.46; board(m, -0.5, 0.5, 0.012, 0.36, z, FIX, GLOW); for (let i = 0; i < 3; i++) { const x = -0.33 + i * 0.33, k = r * 3 + i; if (k % 4 === 0) { m.ball(x, 0.2, z + 0.1, 0.1, g(k), { sz: 1.05 }); m.ball(x, 0.21, z + 0.25, 0.08, g(k)); for (const s of [-1, 1]) m.ball(x + s * 0.06, 0.2, z + 0.32, 0.03, g(k)); } else if (k % 4 === 2) for (let b = 0; b < 3; b++) m.box(x - 0.09 + b * 0.025, x + 0.05 + b * 0.02, 0.1, 0.26, z + b * 0.095, z + b * 0.095 + 0.09, g(k + b), { r: 0.012 }); else stack(m, x, 0.19, z, 4, ALL, roll, 0.24, 0.24); } } return m;
  }),
  mod('kids-table', 'floor', 1.2, 0.8, 0.9, lod => {
    const m = new KitMesh(lod), roll = dice(2); m.lathe(0, 0.4, [[0.42, 0.44], [0.42, 0.48]], WOOD, { seg: [26, 12, 7][lod] }); for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.4; m.tube([[Math.cos(a) * 0.26, 0.4 + Math.sin(a) * 0.26, 0.44], [Math.cos(a) * 0.34, 0.4 + Math.sin(a) * 0.34, 0]], [0.026, 0.016], FIX, { seg: 5 }); }
    stack(m, -0.2, 0.34, 0.48, 4, ALL, roll, 0.23, 0.22); stack(m, 0.08, 0.52, 0.48, 3, ALL, roll, 0.23, 0.22); m.ball(0.2, 0.28, 0.57, 0.09, g(1)); m.ball(0.2, 0.29, 0.7, 0.07, g(1)); for (const s of [-1, 1]) m.ball(0.2 + s * 0.05, 0.28, 0.76, 0.026, g(1)); m.lathe(-0.48, 0.66, [[0.13, 0], [0.13, 0.24]], ACC2); m.lathe(0.48, 0.66, [[0.13, 0], [0.13, 0.24]], ACC); return m;
  }),
  child('a', 0), child('b', 1), child('c', 2),
  mod('lingerie-wall', 'wall', 1.2, 0.34, 2.3, lod => {
    const m = new KitMesh(lod), roll = dice(8); backPanel(m, 1.2, 2.3, SOFT); for (let r = 0; r < 3; r++) { const z = 1.16 + r * 0.5; m.tube([[-0.55, 0.13, z], [0.55, 0.13, z]], 0.01, BRASS, { seg: 4 }); m.rect([0.55, 0.03, z + 0.05], [-1.1, 0, 0], [0, 0, 0.012], paint('#fff3d8', { glow: true }), 9); const one = new KitMesh(lod), two = new KitMesh(lod); set(one, 0, 0, 0, g(r * 2)); set(two, 0, 0, 0, g(r * 2 + 1)); for (let i = 0; i < 3; i++) m.add(i === 1 ? two : one, { at: [-0.37 + i * 0.37, 0.13, z], s: 1.5 }); }
    drawers(m, 1.18, 0.62, 0.3, 4, FIX); stack(m, -0.3, 0.16, 0.62, 2, ALL, roll, 0.24, 0.22); return m;
  }),
  // A curtained cubicle with its mirror, a round stool before it.
  mod('lingerie-robes', 'wall', 1.2, 0.5, 2.3, lod => {
    const m = new KitMesh(lod), n = lod === 2 ? 5 : lod ? 15 : 33; backPanel(m, 1.2, 2.3, SOFT); m.tube([[-0.58, 0.1, 2.12], [0.1, 0.1, 2.12]], 0.013, BRASS, { seg: 5 }); const ring = (z: number) => Array.from({ length: n }, (_, k) => { const t = k / (n - 1); return [0.08 - t * 0.64, 0.1 + Math.sin(t * Math.PI * 12) * (lod === 2 ? 0 : 0.032), z] as [number, number, number]; }); m.loft([ring(0.03), ring(2.12)], ACC, { open: true, cap0: false, cap1: false });
    m.box(0.16, 0.56, 0.012, 0.05, 0.3, 2.05, BRASS, { r: 0.02, skip: '-y' }); m.rect([0.53, 0.052, 0.33], [-0.34, 0, 0], [0, 0, 1.69], paint('#c9d5d6', { gloss: true }), 0.5); m.lathe(0.3, 0.32, [[0.18, 0.06], [0.2, 0.12], [0.2, 0.38], [0.17, 0.43], [0.02, 0.44]], ACC2, { seg: [20, 10, 6][lod] }); m.lathe(0.3, 0.32, [[0.15, 0], [0.15, 0.06]], BRASS); return m;
  }),
  // A brass stand at the glass with two sets on its arms over a gift box.
  mod('lingerie-stand', 'window', 0.8, 0.5, 1.5, lod => {
    const m = new KitMesh(lod); m.lathe(0, 0.25, [[0.19, 0], [0.18, 0.02], [0.015, 0.03]], BRASS, { seg: [20, 10, 6][lod] }); m.tube([[0, 0.25, 0.02], [0, 0.25, 1.46]], 0.012, BRASS, { seg: 5 }); m.tube([[-0.34, 0.25, 1.4], [0.34, 0.25, 1.4]], 0.01, BRASS, { seg: 5, caps: true });
    for (const [i, x] of [-0.21, 0.21].entries()) { const s = new KitMesh(lod); set(s, 0, 0, 0, i ? CREAM : ACC); m.add(s, { at: [x, 0.26, 1.38], s: 1.75 }); } m.box(-0.2, 0.2, 0.1, 0.4, 0, 0.16, ACC, { r: 0.01, skip: '-z' }); m.box(-0.205, 0.205, 0.235, 0.265, 0, 0.164, CREAM); return m;
  }),
  mod('lingerie-table', 'floor', 1.2, 0.8, 1.1, lod => {
    const m = new KitMesh(lod), roll = dice(18); m.box(-0.6, 0.6, 0, 0.8, 0.08, 0.74, FIX, { r: 0.02, skip: '-z', step: 0.25 }); m.box(-0.62, 0.62, -0.02, 0.82, 0.74, 0.78, CLOUD, { r: 0.012, step: 0.25 }); for (let i = 0; i < 4; i++) if (i !== 1 || lod === 2) stack(m, -0.42 + i * 0.28, 0.56, 0.78, 3, [g(i), g(i), CREAM], roll, 0.2, 0.22); for (const x of [-0.36, 0.38]) { m.box(x - 0.16, x + 0.16, 0.08, 0.3, 0.78, 0.86, x < 0 ? ACC : CREAM, { r: 0.008 }); m.box(x - 0.165, x + 0.165, 0.175, 0.205, 0.779, 0.863, x < 0 ? CREAM : ACC); } m.lathe(0, 0.4, [[0.045, 0.78], [0.07, 0.86], [0.03, 0.97]], ACC2, { cap1: false }); return m;
  }),
  bust('a', 0), bust('b', 1),
  mod('soft-lamp', 'hang', 0.5, 0.5, 0.7, lod => pendant(lod, 0.6, 0.2, CREAM)),
];
