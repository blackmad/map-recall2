/**
 * A daycare (David 2026-12-26 of Fantasieland, Overtoom 215: "I think it might be a daycarE?"): a playroom, not a toy
 * shop. Low cupboards of bins under the children's drawings, a row of small coats, a play kitchen, a low round table,
 * a soft mat with blocks.
 */
import { g, SOFT, type Module } from '../common.js';
import { dice, KitMesh, paint, type Paint, type V3 } from '../mesh.js';
import { CHROME, DARK, hung, WHITE } from '../pieces.js';

const mod = (id: string, at: Module['at'], w: number, d: number, h: number, build: Module['build']): Module => ({ id: `play-${id}`, trade: 'play', w, d, h, at, build });
const BIRCH = paint('#dcbd8c'), BEECH = paint('#c99a63'), PAPER = paint('#fbf8f0'), CORK = paint('#c79a68'), GREEN = paint('#6fa65a'), SKY = paint('#a9d3e6'), LEAF = paint('#4f8f4c'), SUN = paint('#f5c33b'), TRUNK = paint('#8a5a38');
/** Red to violet, as every child paints it. */
const BOW = ['#dc4a3d', '#f08a35', '#f5cb45', '#5fae57', '#4a93cf', '#8a63ae'].map(c => paint(c));

/** A flat disc on the wall, facing +y. */
export function disc(m: KitMesh, x: number, y: number, z: number, r: number, c: Paint, sx = 1): void { const n = [18, 10, 6][m.lod], ring = (yy: number, k: number): V3[] => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [x - Math.cos(a) * r * k * sx, yy, z + Math.sin(a) * r * k]; }); m.loft([ring(y, 1), ring(y + 0.006, 0.985)], c, { cap1: true }); }
/** Half a hoop standing on z, `t` thick from y. */
function arch(m: KitMesh, x: number, y: number, t: number, z: number, r0: number, r1: number, c: Paint): void { const n = [14, 8, 5][m.lod]; m.loft(Array.from({ length: n + 1 }, (_, i): V3[] => { const a = Math.PI * i / n, u = Math.cos(a), v = Math.sin(a); return [[x + u * r1, y, z + v * r1], [x + u * r1, y + t, z + v * r1], [x + u * r0, y + t, z + v * r0], [x + u * r0, y, z + v * r0]]; }), c, { cap0: true, cap1: true }); }
function rainbow(m: KitMesh, x: number, y: number, t: number, z: number, r: number, gap = 0): void { const w = r * 0.115; for (const [i, c] of (m.lod === 2 ? BOW.filter((_, k) => k % 2 === 0) : BOW).entries()) { const k = m.lod === 2 ? 2 : 1; arch(m, x, y, t, z, r - (i + 1) * w * k + gap, r - i * w * k, c); } }
function cloud(m: KitMesh, x: number, y: number, z: number, s: number): void { disc(m, x, y, z, 0.1 * s, WHITE); disc(m, x - 0.11 * s, y - 0.001, z - 0.025 * s, 0.075 * s, WHITE); disc(m, x + 0.115 * s, y - 0.001, z - 0.02 * s, 0.08 * s, WHITE); }
/** A child's drawing pinned up: a sun, a house or a flower on white paper. */
function drawing(m: KitMesh, x: number, y: number, z: number, w: number, h: number, kind: number): void {
  m.box(x - w / 2, x + w / 2, y, y + 0.006, z, z + h, PAPER, { skip: '-y' }); if (m.lod === 2) { m.box(x - w * 0.3, x + w * 0.3, y + 0.006, y + 0.01, z + h * 0.2, z + h * 0.6, BOW[kind % 6], { skip: '-y' }); return; }
  const f = y + 0.006, c = BOW[(kind * 2) % 6];
  if (kind % 3 === 0) { m.box(x - w * 0.26, x + w * 0.12, f, f + 0.005, z + h * 0.12, z + h * 0.48, c, { skip: '-y' }); m.loft([[[x + w * 0.2, f, z + h * 0.48], [x - w * 0.34, f, z + h * 0.48], [x - w * 0.07, f, z + h * 0.78]], [[x + w * 0.2, f + 0.005, z + h * 0.48], [x - w * 0.34, f + 0.005, z + h * 0.48], [x - w * 0.07, f + 0.005, z + h * 0.78]]], BOW[(kind * 2 + 3) % 6], { cap1: true }); disc(m, x + w * 0.33, f, z + h * 0.8, w * 0.1, SUN); }
  else if (kind % 3 === 1) { m.box(x - 0.006, x + 0.006, f, f + 0.004, z + h * 0.1, z + h * 0.6, GREEN, { skip: '-y' }); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + 0.3; disc(m, x + Math.cos(a) * w * 0.17, f, z + h * 0.62 + Math.sin(a) * w * 0.17, w * 0.1, c); } disc(m, x, f + 0.003, z + h * 0.62, w * 0.1, SUN); }
  else rainbow(m, x, f, 0.004, z + h * 0.2, w * 0.4);
}
/** Paper flags on a string across the top. */
function bunting(m: KitMesh, z: number, w = 1.2): void { const n = 7, y = 0.03; for (let i = 0; i < n; i++) { const x = -w / 2 + w * (i + 0.5) / n, t = (i + 0.5) / n * 2 - 1, zz = z - 0.07 * (1 - t * t); m.loft([[[x + 0.065, y, zz], [x - 0.065, y, zz], [x, y, zz - 0.15]], [[x + 0.065, y + 0.004, zz], [x - 0.065, y + 0.004, zz], [x, y + 0.004, zz - 0.15]]], BOW[(i * 2 + (i > 2 ? 1 : 0)) % 6], { cap0: true, cap1: true }); } }
const plain = (m: KitMesh): void => { m.rect([0.6, 0.012, 0], [-1.2, 0, 0], [0, 0, 2.3], SOFT, 0.3); };
/** A small chair, its seat 26 cm up. */
function chair(m: KitMesh, x: number, y: number, yaw: number, c: Paint): void { const k = new KitMesh(m.lod); k.box(-0.13, 0.13, -0.13, 0.13, 0.25, 0.275, c, { r: m.lod ? 0 : 0.008 }); for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(a * 0.11 - 0.012, a * 0.11 + 0.012, b * 0.11 - 0.012, b * 0.11 + 0.012, 0, b < 0 ? 0.5 : 0.25, BEECH, { skip: '-z' }); k.box(-0.13, 0.13, -0.135, -0.11, 0.4, 0.53, c, { r: m.lod ? 0 : 0.01 }); m.add(k, { at: [x, y, 0], yaw }); }
function block(m: KitMesh, x: number, y: number, z: number, s: number, c: Paint, yaw = 0): void { m.add(new KitMesh(m.lod).box(-s / 2, s / 2, -s / 2, s / 2, 0, s, c, { r: m.lod ? 0 : s * 0.08 }), { at: [x, y, z], yaw }); }

export const PLAY: Module[] = [
  // Six bins in a low birch cupboard; the drawings pinned on cork over it, flags along the top.
  mod('wall-drawings', 'wall', 1.2, 0.4, 2.3, lod => { const m = new KitMesh(lod); plain(m);
    m.box(-0.6, 0.6, 0.012, 0.38, 0.76, 0.79, BIRCH, { r: 0.006 }); m.box(-0.6, 0.6, 0.012, 0.38, 0, 0.05, BIRCH); m.box(-0.57, 0.57, 0.012, 0.36, 0.395, 0.42, BIRCH); for (const x of [-0.585, -0.2, 0.2, 0.585]) m.box(x - 0.015, x + 0.015, 0.012, 0.38, 0.05, 0.76, BIRCH); m.rect([0.58, 0.02, 0.05], [-1.16, 0, 0], [0, 0, 0.7], BEECH, 9);
    for (let i = 0; i < 6; i++) { const x = -0.39 + (i % 3) * 0.39, z = i < 3 ? 0.05 : 0.42; m.box(x - 0.16, x + 0.16, 0.05, 0.36, z, z + 0.23, BOW[(i * 2 + (i > 2 ? 1 : 0)) % 6], { r: lod ? 0 : 0.012 }); if (lod < 2) m.box(x - 0.05, x + 0.05, 0.36, 0.366, z + 0.13, z + 0.17, DARK, { skip: '-y' }); }
    m.box(-0.56, 0.56, 0.012, 0.03, 1.02, 1.84, CORK, { skip: '-y' }); for (let i = 0; i < 6; i++) drawing(m, -0.37 + (i % 3) * 0.37, 0.03, i < 3 ? 1.07 : 1.46, 0.3, 0.33, i * 2 + (i > 2 ? 2 : 0)); bunting(m, 2.22);
    block(m, -0.4, 0.2, 0.79, 0.1, BOW[0], 0.2); block(m, -0.28, 0.2, 0.79, 0.1, BOW[4], -0.2); block(m, -0.34, 0.2, 0.89, 0.1, BOW[2], 0.4); rainbow(m, 0.3, 0.14, 0.08, 0.79, 0.17); return m; }),
  // Pegs at a small child's height, coats and bags on them, boots under the bench, painted balloons above.
  mod('wall-coats', 'wall', 1.2, 0.36, 2.3, lod => { const m = new KitMesh(lod); plain(m); m.box(-0.6, 0.6, 0.012, 0.34, 0.26, 0.29, BIRCH, { r: 0.006 }); for (const x of [-0.57, 0, 0.57]) m.box(x - 0.015, x + 0.015, 0.03, 0.32, 0, 0.26, BIRCH); m.box(-0.6, 0.6, 0.012, 0.035, 1.04, 1.14, BIRCH, { r: 0.004 });
    for (let i = 0; i < 5; i++) { const x = -0.46 + i * 0.23, c = [BOW[0], BOW[4], SUN, BOW[3], BOW[5]][i]; m.ball(x, 0.055, 1.08, 0.02, c); if (i !== 3) m.add(hung(lod, c, { sleeve: 'long', hood: i % 2 === 0 }), { at: [x, 0.13, 1.06], yaw: 0.12 * (i - 2), s: 0.46 }); else { m.box(x - 0.07, x + 0.07, 0.05, 0.16, 0.74, 0.94, c, { r: lod ? 0 : 0.03 }); m.tube([[x - 0.03, 0.09, 0.94], [x, 0.06, 1.07], [x + 0.03, 0.09, 0.94]], 0.008, c, { seg: 4 }); }
      for (const q of [-0.035, 0.035]) { m.box(x + q - 0.027, x + q + 0.027, 0.12, 0.27, 0, 0.05, BOW[(i + 2) % 6], { r: lod ? 0 : 0.012, skip: '-z' }); m.box(x + q - 0.027, x + q + 0.027, 0.12, 0.185, 0.05, 0.15, BOW[(i + 2) % 6], { r: lod ? 0 : 0.012, skip: '-z' }); } }
    for (const [i, [x, z]] of ([[-0.3, 1.84], [-0.08, 1.98], [0.12, 1.76]] as const).entries()) { disc(m, x, 0.016, z, 0.11, BOW[[0, 2, 4][i]], 0.86); if (lod < 2) m.tube([[x, 0.02, z - 0.11], [x * 0.6 - 0.02, 0.02, 1.5], [-0.05, 0.02, 1.3]], 0.004, DARK, { seg: 3 }); } cloud(m, 0.42, 0.02, 1.98, 0.9); cloud(m, 0.38, 0.02, 1.48, 0.7); return m; }),
  // A play kitchen before a painted field: hills, a tree, the sun.
  mod('wall-kitchen', 'wall', 1.2, 0.42, 2.3, lod => { const m = new KitMesh(lod); m.rect([0.6, 0.012, 0], [-1.2, 0, 0], [0, 0, 2.3], SKY, 0.3); m.loft([0, 0.004].map((o): V3[] => [[0.6, 0.014 + o, 0], ...Array.from({ length: 9 }, (_, i): V3 => { const t = i / 8; return [0.6 - t * 1.2, 0.014 + o, 0.98 + 0.16 * Math.sin(t * 5.2 + 0.6)]; }), [-0.6, 0.014 + o, 0]]), GREEN, { cap1: true });
    m.box(0.3, 0.38, 0.018, 0.026, 1.0, 1.55, TRUNK, { skip: '-y' }); for (const [x, z, r] of [[0.34, 1.72, 0.2], [0.2, 1.58, 0.14], [0.47, 1.58, 0.13]] as const) disc(m, x, 0.024 + r * 0.02, z, r, LEAF); if (lod < 2) for (const [x, z] of [[0.28, 1.74], [0.42, 1.66], [0.2, 1.56], [0.4, 1.82]] as const) disc(m, x, 0.036, z, 0.025, BOW[0]); disc(m, -0.32, 0.02, 1.9, 0.13, SUN); cloud(m, -0.05, 0.02, 1.98, 0.8);
    m.box(-0.5, 0.42, 0.03, 0.36, 0, 0.5, BIRCH, { r: 0.012, skip: '-z' }); m.box(-0.52, 0.44, 0.03, 0.38, 0.5, 0.53, WHITE, { r: 0.006 }); m.box(-0.5, 0.42, 0.03, 0.08, 0.53, 0.94, BIRCH, { r: 0.008 }); m.box(-0.52, 0.44, 0.03, 0.2, 0.94, 0.965, WHITE, { r: 0.004 });
    m.box(-0.44, -0.1, 0.36, 0.372, 0.08, 0.42, BOW[1], { r: 0.008 }); m.box(-0.39, -0.15, 0.372, 0.378, 0.14, 0.32, DARK, { skip: '-y' }); m.box(0, 0.36, 0.36, 0.372, 0.08, 0.42, BOW[4], { r: 0.008 }); for (const x of [-0.37, -0.17]) m.lathe(x, 0.24, [[0.07, 0.53], [0.07, 0.536]], DARK, { seg: [12, 8, 5][lod] });
    m.lathe(-0.37, 0.24, [[0.05, 0.536], [0.06, 0.6], [0.05, 0.602]], BOW[0], { seg: [12, 8, 5][lod] }); m.box(0.08, 0.32, 0.12, 0.3, 0.53, 0.534, CHROME, { skip: '-z' }); m.tube([[0.2, 0.1, 0.53], [0.2, 0.1, 0.66], [0.2, 0.18, 0.66], [0.2, 0.18, 0.63]], 0.01, CHROME, { seg: 5 }); for (let i = 0; i < 4; i++) m.lathe(-0.36 + i * 0.16, 0.12, [[0.03, 0.965], [0.036, 1.03]], BOW[(i * 2 + 1) % 6], { seg: [10, 6, 4][lod] }); return m; }),
  // A low round table, four small chairs, paper and crayons.
  mod('table', 'floor', 1.4, 1.4, 0.6, lod => { const m = new KitMesh(lod), y = 0.7; m.lathe(0, y, [[0.4, 0.425], [0.42, 0.435], [0.42, 0.455], [0.41, 0.46]], BIRCH, { seg: [22, 12, 8][lod], cap0: true }); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; m.box(Math.cos(a) * 0.27 - 0.02, Math.cos(a) * 0.27 + 0.02, y + Math.sin(a) * 0.27 - 0.02, y + Math.sin(a) * 0.27 + 0.02, 0, 0.43, BEECH, { skip: '-z' }); const b = i * Math.PI / 2 + 0.25; chair(m, Math.cos(b) * 0.54, y + Math.sin(b) * 0.54, b + Math.PI / 2, BOW[[0, 2, 4, 3][i]]); }
    const roll = dice(4); for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.5, k = new KitMesh(lod); k.box(-0.09, 0.09, -0.065, 0.065, 0, 0.004, PAPER, { skip: '-z' }); k.box(-0.05, 0.04, -0.03, 0.03, 0.004, 0.007, BOW[i * 2], { skip: '-z' }); m.add(k, { at: [Math.cos(a) * 0.22, y + Math.sin(a) * 0.22, 0.46], yaw: roll() * 3 }); } m.lathe(0, y, [[0.035, 0.46], [0.04, 0.54]], BOW[4], { seg: 8 }); if (lod < 2) for (let i = 0; i < 5; i++) { const a = i * 1.26; m.tube([[Math.cos(a) * 0.012, y + Math.sin(a) * 0.012, 0.5], [Math.cos(a) * 0.035, y + Math.sin(a) * 0.035, 0.6]], 0.007, BOW[i], { seg: 4 }); } return m; }),
  // Foam tiles with a tower of blocks, a wooden rainbow and a ball.
  mod('mat', 'floor', 1.4, 1.1, 0.5, lod => { const m = new KitMesh(lod); for (let i = 0; i < 6; i++) { const x = -0.7 + (i % 3) * 0.466, y = 0.05 + Math.floor(i / 3) * 0.5; m.box(x + 0.002, x + 0.464, y + 0.002, y + 0.498, 0, 0.025, [BOW[4], SUN, BOW[3], BOW[1], SKY, BOW[0]][i], { r: lod ? 0 : 0.006, skip: '-z' }); }
    rainbow(m, -0.3, 0.42, 0.14, 0.025, 0.28); block(m, 0.32, 0.4, 0.025, 0.14, BOW[0], 0.2); block(m, 0.48, 0.44, 0.025, 0.14, SUN, -0.3); block(m, 0.4, 0.42, 0.165, 0.14, BOW[4], 0.5); block(m, 0.41, 0.42, 0.305, 0.12, BOW[3], 0.1); block(m, 0.1, 0.8, 0.025, 0.1, g(4), 0.6); m.ball(-0.02, 0.62, 0.125, 0.1, BOW[0]); return m; }),
  // On the sill: a big wooden rainbow, stacked blocks, a ring tower.
  mod('window', 'window', 1.6, 0.5, 0.6, lod => { const m = new KitMesh(lod); rainbow(m, 0.02, 0.16, 0.14, 0, 0.36); block(m, -0.6, 0.24, 0, 0.15, BOW[4], 0.2); block(m, -0.44, 0.26, 0, 0.13, SUN, -0.2); block(m, -0.53, 0.24, 0.15, 0.13, BOW[0], 0.5); for (let i = 0; i < 4; i++) m.lathe(0.58, 0.24, [[0.11 - i * 0.02, i * 0.055], [0.13 - i * 0.02, i * 0.055 + 0.025], [0.11 - i * 0.02, i * 0.055 + 0.05]], BOW[[5, 4, 3, 1][i]], { seg: [16, 9, 6][lod] }); m.ball(0.58, 0.24, 0.26, 0.045, BOW[0]); return m; }),
];
