/** The rubber duck shop (David 2026-12-25: "not enough ducks"): ducks on every shelf, a bathtub of them, one as big as a dog. */
import { ACC, ACC2, backPanel, FIX, g, GLOW, SOFT, type Module } from '../common.js';
import { dice, KitMesh, paint, type Lod, type Paint } from '../mesh.js';
import { BLACK, board, CHROME, WHITE } from '../pieces.js';

const mod = (id: string, at: Module['at'], w: number, d: number, h: number, build: Module['build']): Module => ({ id: `duck-${id}`, trade: 'duck', w, d, h, at, build });
const gl = (c: string): Paint => paint(c, { gloss: true }), YELLOW = gl('#fbd02c'), BEAK = gl('#f07a22'), GOLD = gl('#d8a636');
/** A bath duck 1 unit tall, bill to +y. `as`: what it is dressed up as. */
function duck(lod: Lod, body: Paint, as: number): KitMesh {
  const m = new KitMesh(lod); m.ball(0, -0.06, 0.29, 0.38, body, { sx: 0.92, sy: 1.18, sz: 0.76 }); m.ball(0, 0.16, 0.71, 0.255, body); m.lathe(0, 0.27, [[0.1, 0.58], [0.1, 0.6]], body);
  m.tube([[0, -0.36, 0.36], [0, -0.5, 0.5], [0, -0.55, 0.6]], [0.2, 0.11, 0.03], body, { seg: [8, 5, 4][lod], caps: true }); m.ball(0, 0.42, 0.66, 0.12, BEAK, { sx: 1.05, sy: 0.85, sz: 0.36 }); if (lod === 2) return m;
  for (const s of [-1, 1]) { m.ball(s * 0.33, -0.08, 0.33, 0.2, body, { sx: 0.35, sy: 1.15, sz: 0.68 }); m.ball(s * 0.115, 0.37, 0.77, 0.045, BLACK); }
  switch (as % 8) {
    case 1: m.lathe(0, 0.14, [[0.27, 0.9], [0.27, 0.92], [0.17, 0.925], [0.18, 1.16]], BLACK); m.lathe(0, 0.14, [[0.176, 0.93], [0.177, 0.98]], ACC2, { cap0: false, cap1: false }); break;
    case 2: m.lathe(0, 0.14, [[0.17, 0.9], [0.2, 1.08], [0.18, 1.08], [0.16, 0.92]], GOLD); for (let i = 0; i < 5; i++) m.ball(Math.cos(i * 1.257) * 0.19, 0.14 + Math.sin(i * 1.257) * 0.19, 1.1, 0.035, GOLD); break;
    case 3: m.box(-0.23, 0.23, 0.36, 0.42, 0.72, 0.83, BLACK, { r: 0.02 }); break;
    case 4: m.lathe(0, 0.15, [[0.245, 0.84], [0.24, 0.94], [0.12, 1.02], [0.01, 1.04]], ACC); m.ball(0, 0.15, 1.07, 0.06, WHITE); break;
    case 5: m.lathe(0, 0.13, [[0.2, 0.88], [0.24, 0.96], [0.22, 1.0], [0.01, 1.01]], WHITE); m.box(-0.14, 0.14, 0.3, 0.42, 0.88, 0.905, BLACK, { r: 0.008 }); break;
    case 6: m.tube(Array.from({ length: 9 }, (_, i) => [Math.cos(i * 0.785) * 0.22, 0.12 + Math.sin(i * 0.785) * 0.22, 0.52] as [number, number, number]), 0.055, g(0), { seg: 6 }); m.box(0.08, 0.18, 0.28, 0.33, 0.24, 0.5, g(0), { r: 0.012 }); break;
    case 7: for (let i = 0; i < 6; i++) m.ball(Math.cos(i) * 0.2, 0.14 + Math.sin(i) * 0.2, 0.9, 0.05, g(i, { gloss: true })); break;
    default:
  }
  return m;
}
const coat = (i: number): Paint => (i % 3 ? YELLOW : g(i * 5 + 1, { gloss: true }));
/** A row of ducks on a shelf, `s` tall. */
function flock(m: KitMesh, x0: number, x1: number, y: number, z: number, n: number, s: number, seed: number): void { const roll = dice(seed), lod = (m.lod === 0 ? 1 : 2) as Lod, k = m.lod === 2 ? Math.ceil(n / 2) : n; for (let i = 0; i < k; i++) { const c = i + seed; m.add(duck(lod, coat(c), c * 3 + 1), { at: [x0 + (i + 0.5) * (x1 - x0) / k, y, z], yaw: (roll() - 0.5) * 0.7, s: s * (m.lod === 2 ? 1.3 : 1) }); } }
export const DUCK: Module[] = [
  mod('wall-a', 'wall', 1.2, 0.34, 2.3, lod => { const m = new KitMesh(lod); backPanel(m, 1.2, 2.3, SOFT); for (let r = 0; r < 6; r++) { const z = 0.16 + r * 0.35; board(m, -0.59, 0.59, 0.012, 0.3, z, FIX, GLOW); flock(m, -0.57, 0.57, 0.17, z, r < 2 ? 5 : 6, r < 2 ? 0.2 : 0.165, r * 5); } return m; }),
  mod('wall-b', 'wall', 1.2, 0.4, 2.3, lod => { const m = new KitMesh(lod); backPanel(m, 1.2, 2.3, ACC2); for (const [r, z] of [0.14, 0.62, 1.0, 1.38, 1.76].entries()) { board(m, -0.59, 0.59, 0.012, 0.36, z, FIX, GLOW); flock(m, -0.57, 0.57, 0.19, z, r ? 5 : 3, r ? 0.2 : 0.32, r * 7 + 2); } return m; }),
  // A bath on feet, brimming.
  mod('bath', 'floor', 1.6, 0.8, 1.0, lod => { const m = new KitMesh(lod), n = [22, 12, 7][lod], ring = (a: number, b: number, z: number): [number, number, number][] => Array.from({ length: n }, (_, i) => { const t = i / n * Math.PI * 2; return [Math.cos(t) * a, 0.4 + Math.sin(t) * b, z]; }); m.loft([ring(0.52, 0.22, 0.14), ring(0.66, 0.32, 0.3), ring(0.74, 0.38, 0.62), ring(0.79, 0.42, 0.64), ring(0.76, 0.39, 0.67), ring(0.7, 0.34, 0.62)], WHITE, { cap0: true }); m.loft([ring(0.7, 0.34, 0.58), ring(0.01, 0.01, 0.59)], paint('#bfe3ee', { gloss: true })); for (const a of [-1, 1]) for (const b of [-1, 1]) m.lathe(a * 0.4, 0.4 + b * 0.16, [[0.03, 0], [0.045, 0.05], [0.03, 0.18]], GOLD);
    m.tube([[-0.72, 0.4, 0.62], [-0.72, 0.4, 0.84], [-0.58, 0.4, 0.86], [-0.56, 0.4, 0.78]], 0.02, CHROME, { seg: 6 }); const roll = dice(3), q = (lod === 0 ? 1 : 2) as Lod, k = lod === 2 ? 5 : 12; for (let i = 0; i < k; i++) { const a = i * 2.4, r = Math.sqrt((i + 0.4) / k); m.add(duck(q, coat(i + 1), i * 3), { at: [Math.cos(a) * r * 0.54 + 0.04, 0.4 + Math.sin(a) * r * 0.24, 0.56], yaw: roll() * 1.6 - 0.8, s: 0.24 }); } return m; }),
  mod('window', 'window', 1.6, 0.6, 1.0, lod => { const m = new KitMesh(lod); m.add(duck(lod, YELLOW, 0), { at: [-0.42, 0.28, 0], yaw: -0.25, s: [0.82, 0.62, 0.82] }); m.box(0.02, 0.78, 0.02, 0.22, 0, 0.34, FIX, { r: 0.008, skip: '-z' }); flock(m, 0.02, 0.78, 0.13, 0.34, 3, 0.25, 1); flock(m, 0.06, 0.78, 0.42, 0, 4, 0.19, 4); return m; }),
];
