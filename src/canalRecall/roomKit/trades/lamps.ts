/** A lamp shop (David 2026-12-25: "more lights fewer chairs"): shades hung close over the whole room, lamps standing on steps, sconces up the wall. */
import { ACC, ACC2, FIX, g, GLOW, SOFT, type Module } from '../common.js';
import { KitMesh, paint, type Paint, type V3 } from '../mesh.js';
import { BLACK, WHITE } from '../pieces.js';

const mod = (id: string, at: Module['at'], w: number, d: number, h: number, build: Module['build']): Module => ({ id: `lamps-${id}`, trade: 'lamps', w, d, h, at, build });
const BRASS = paint('#c79a4a', { gloss: true }), COPPER = paint('#b8693f', { gloss: true }), OPAL = paint('#fff1d2', { glow: true }), PAPER = paint('#fbe6bd', { glow: true }), CANE = paint('#cda05c');
const wall = (m: KitMesh): void => { m.rect([0.6, 0.012, 0], [-1.2, 0, 0], [0, 0, 2.3], SOFT, 0.3); };
/** A shade on its flex: a dome, a globe, a cone, a drum, a paper lantern, a cage of cane. `z` is the shade's middle. */
function hangs(m: KitMesh, x: number, y: number, z: number, k: number, s = 1, top = 0): void {
  const seg = [20, 10, 6][m.lod], c = [ACC, BRASS, g(2, { gloss: true }), g(0, { gloss: true }), COPPER, ACC2][k % 6]; m.tube([[x, y, top], [x, y, z + 0.1 * s]], 0.004, BLACK, { seg: 3 });
  switch (k % 6) {
    case 0: m.lathe(x, y, [[0.17 * s, z - 0.07 * s], [0.155 * s, z + 0.01 * s], [0.1 * s, z + 0.08 * s], [0.03 * s, z + 0.11 * s]], c, { seg, cap0: false }); m.lathe(x, y, [[0.001, z - 0.055 * s], [0.162 * s, z - 0.054 * s]].reverse() as [number, number][], OPAL, { seg, cap1: false }); break;
    case 1: m.ball(x, y, z, 0.13 * s, OPAL); m.lathe(x, y, [[0.05 * s, z + 0.11 * s], [0.045 * s, z + 0.16 * s]], BRASS); break;
    case 2: m.lathe(x, y, [[0.2 * s, z - 0.08 * s], [0.03 * s, z + 0.1 * s]], c, { seg, cap0: false }); m.ball(x, y, z - 0.06 * s, 0.05 * s, OPAL); break;
    case 3: m.lathe(x, y, [[0.16 * s, z - 0.09 * s], [0.16 * s, z + 0.09 * s]], paint('#f7d9a4', { glow: true }), { seg }); for (const q of [-0.09, 0.09]) m.lathe(x, y, [[0.163 * s, z + q * s - 0.008], [0.163 * s, z + q * s + 0.008]], c, { seg, cap0: false, cap1: false }); break;
    case 4: { const n = [10, 6, 4][m.lod]; m.lathe(x, y, Array.from({ length: n + 1 }, (_, i) => { const a = (i / n - 0.5) * 2.95; return [Math.cos(a) * 0.19 * s * (i % 2 ? 1 : 0.97), z + Math.sin(a) * 0.17 * s] as const; }), PAPER, { seg }); break; }
    default: { m.ball(x, y, z, 0.055 * s, OPAL); const n = [12, 7, 0][m.lod]; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, p = (r: number, h: number): V3 => [x + Math.cos(a) * r * s, y + Math.sin(a) * r * s, z + h * s]; m.tube([p(0.04, 0.12), p(0.15, 0.04), p(0.17, -0.04), p(0.1, -0.12)], 0.006, CANE, { seg: 3 }); } if (m.lod === 2) m.lathe(x, y, [[0.1 * s, z - 0.12 * s], [0.16 * s, z], [0.04 * s, z + 0.12 * s]], CANE, { seg }); }
  }
}
/** A lamp on a foot: a pleated shade on a turned base, a mushroom, a desk lamp on its arm, a lit globe. */
function table(m: KitMesh, x: number, y: number, z: number, k: number, s = 1): void {
  const seg = [18, 9, 6][m.lod], c = g(k * 3 + 1, { gloss: true }), L = (r: ReadonlyArray<readonly [number, number]>, p: Paint, o = {}): void => { m.lathe(x, y, r.map(([a, b]) => [a * s, z + b * s] as const), p, { seg, ...o }); };
  if (k % 4 === 0) { L([[0.06, 0], [0.095, 0.06], [0.09, 0.13], [0.03, 0.2], [0.018, 0.26]], c); L([[0.16, 0.23], [0.1, 0.42]], paint('#ffe9bd', { glow: true }), { cap0: false, cap1: false }); L([[0.162, 0.225], [0.161, 0.238]], ACC, { cap0: false, cap1: false }); }
  else if (k % 4 === 1) { L([[0.08, 0], [0.05, 0.05], [0.035, 0.18]], c); L([[0.15, 0.17], [0.145, 0.23], [0.09, 0.29], [0.01, 0.31]], paint('#ffcf8a', { glow: true })); }
  else if (k % 4 === 2) { L([[0.085, 0], [0.08, 0.02], [0.012, 0.025]], c); m.tube([[x, y, z + 0.02], [x + 0.1 * s, y, z + 0.24 * s], [x - 0.06 * s, y, z + 0.44 * s]], 0.009, c, { seg: 5 }); m.lathe(x - 0.08 * s, y, [[0.085 * s, z + 0.33 * s], [0.03 * s, z + 0.46 * s]], c, { cap0: false, seg }); m.ball(x - 0.08 * s, y, z + 0.35 * s, 0.045 * s, OPAL); }
  else { L([[0.07, 0], [0.065, 0.03], [0.03, 0.05]], BRASS); m.ball(x, y, z + 0.16 * s, 0.12 * s, OPAL); }
}
function standing(m: KitMesh, x: number, y: number, k: number): void {
  const seg = [18, 9, 6][m.lod], c = k % 2 ? BRASS : BLACK; m.lathe(x, y, [[0.15, 0], [0.14, 0.02], [0.015, 0.03]], c, { seg }); if (k % 3 === 0) { m.tube([[x, y, 0.02], [x, y, 1.5]], 0.011, c, { seg: 5 }); m.lathe(x, y, [[0.21, 1.38], [0.14, 1.66]], PAPER, { seg, cap0: false }); return; }
  if (k % 3 === 1) { m.tube([[x, y, 0.02], [x, y, 1.3], [x + 0.06, y, 1.52], [x + 0.2, y, 1.58], [x + 0.28, y, 1.5]], 0.011, c, { seg: 5 }); m.lathe(x + 0.28, y, [[0.14, 1.34], [0.1, 1.45], [0.02, 1.5]], ACC, { seg, cap0: false }); m.ball(x + 0.28, y, 1.37, 0.06, OPAL); return; }
  m.tube([[x, y, 0.02], [x, y, 1.42]], 0.011, c, { seg: 5 }); for (let i = 0; i < 3; i++) { const a = i * 2.1; m.tube([[x, y, 1.0 + i * 0.18], [x + Math.cos(a) * 0.13, y + Math.sin(a) * 0.13, 1.06 + i * 0.18]], 0.008, c, { seg: 4 }); m.ball(x + Math.cos(a) * 0.15, y + Math.sin(a) * 0.15, 1.1 + i * 0.18, 0.07, OPAL); }
}
const cluster = (ids: readonly number[], drop: readonly number[]) => (lod: 0 | 1 | 2): KitMesh => { const m = new KitMesh(lod); ids.forEach((k, i) => hangs(m, -0.4 + i * 0.4, (i % 2) * 0.26 - 0.13, -drop[i], k, 0.95)); return m; };
export const LAMPS: Module[] = [
  mod('wall-tables', 'wall', 1.2, 0.36, 2.3, lod => { const m = new KitMesh(lod); wall(m); for (const [r, z] of [0.34, 1.0, 1.64].entries()) { m.box(-0.59, 0.59, 0.012, 0.34, z - 0.03, z, FIX, { r: 0.006, skip: '-y' }); for (let i = 0; i < 3; i++) table(m, -0.38 + i * 0.38, 0.18, z, i + r, 1.12); } return m; }),
  // Sconces: up-and-down lights, globes on arms, each on its own plate.
  mod('wall-sconces', 'wall', 1.2, 0.5, 2.3, lod => { const m = new KitMesh(lod); wall(m); for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) { const x = -0.38 + i * 0.38, z = 1.28 + r * 0.6, k = (i + r) % 3, c = [BRASS, BLACK, ACC][k]; m.box(x - 0.05, x + 0.05, 0.012, 0.03, z - 0.08, z + 0.08, c, { r: 0.008, skip: '-y' }); if (k === 0) { m.tube([[x, 0.03, z], [x, 0.14, z - 0.03], [x, 0.17, z + 0.04]], 0.008, c, { seg: 4 }); m.ball(x, 0.17, z + 0.12, 0.085, OPAL); } else if (k === 1) { m.lathe(x, 0.08, [[0.045, z - 0.13], [0.045, z + 0.13]], c); for (const s of [-1, 1]) m.lathe(x, 0.08, s < 0 ? [[0.05, z - 0.142], [0.05, z - 0.13]] : [[0.05, z + 0.13], [0.05, z + 0.142]], OPAL); } else { m.tube([[x, 0.03, z], [x, 0.16, z + 0.05]], 0.008, BLACK, { seg: 4 }); m.lathe(x, 0.16, [[0.12, z - 0.07], [0.04, z + 0.06]], c, { cap0: false }); m.ball(x, 0.16, z - 0.03, 0.045, OPAL); } } m.box(-0.58, 0.58, 0.012, 0.42, 0.42, 0.46, FIX, { r: 0.008 }); for (const x of [-0.55, 0.55]) m.box(x - 0.015, x + 0.015, 0.02, 0.4, 0, 0.42, FIX, { skip: '-z' }); table(m, -0.34, 0.22, 0.46, 0, 1.2); table(m, 0.06, 0.24, 0.46, 3, 1.1); table(m, 0.4, 0.22, 0.46, 1, 1.15); return m; }),
  mod('steps', 'floor', 1.6, 0.95, 1.7, lod => { const m = new KitMesh(lod); m.box(-0.3, 0.78, 0.05, 0.85, 0, 0.3, WHITE, { r: 0.008, skip: '-z' }); m.box(0.1, 0.78, 0.05, 0.45, 0.3, 0.62, WHITE, { r: 0.008, skip: '-z' }); table(m, -0.08, 0.35, 0.3, 1, 1.2); table(m, 0.2, 0.65, 0.3, 3, 1.15); table(m, 0.58, 0.66, 0.3, 2, 1.1); table(m, 0.28, 0.25, 0.62, 0, 1.25); table(m, 0.6, 0.25, 0.62, 1, 1.1); standing(m, -0.58, 0.45, 0); return m; }),
  mod('standing', 'floor', 1.6, 0.7, 1.7, lod => { const m = new KitMesh(lod); m.lathe(0, 0.35, [[0.72, 0], [0.7, 0.02]], ACC2, { seg: [24, 12, 7][lod] }); standing(m, -0.45, 0.35, 1); standing(m, 0.1, 0.25, 2); standing(m, 0.5, 0.42, 3); return m; }),
  mod('window', 'window', 1.6, 0.6, 1.7, lod => { const m = new KitMesh(lod); standing(m, -0.62, 0.3, 1); m.box(-0.2, 0.28, 0.12, 0.5, 0, 0.42, FIX, { r: 0.008, skip: '-z' }); m.box(0.34, 0.78, 0.12, 0.5, 0, 0.2, FIX, { r: 0.008, skip: '-z' }); table(m, 0.04, 0.3, 0.42, 0, 1.45); table(m, 0.56, 0.3, 0.2, 1, 1.4); return m; }),
  mod('cluster-a', 'hang', 1.2, 0.5, 1.1, cluster([0, 4, 1], [0.42, 0.72, 0.5])), mod('cluster-b', 'hang', 1.2, 0.5, 1.1, cluster([3, 5, 2], [0.62, 0.42, 0.76])),
];
