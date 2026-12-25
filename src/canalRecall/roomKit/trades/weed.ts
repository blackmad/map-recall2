/** A cannabis coffeeshop (David 2026-12-23, note 047f98e1: "coffeshop means this is probably a weed store, so inside is wrong?"): a dealer's counter with jars and scales under a menu, a leaf in neon, plants, sofas. */
import { ACC, ACC2, FIX, g, SOFT, type Module } from '../common.js';
import { dice, KitMesh, paint, type Paint, type V3 } from '../mesh.js';
import { BLACK, CHROME, DARK, plant, sweetJar, WHITE } from '../pieces.js';

const mod = (id: string, at: Module['at'], w: number, d: number, h: number, build: Module['build']): Module => ({ id: `weed-${id}`, trade: 'weed', w, d, h, at, build });
const WOOD = paint(2, { gloss: true }), LIME = paint('#7dff6a', { glow: true }), LEAF = paint('#3f8f3c', { gloss: true }), BUDS = ['#6f9a3e', '#57863a', '#8aa84c', '#9a8a44'].map(c => paint(c)), CHALK = paint('#efeadb');
/** The seven-fingered leaf, flat on y, its stem at (x, z), `s` to the tip. */
function leaf(m: KitMesh, x: number, y: number, z: number, s: number, c: Paint): void {
  for (const [i, k] of [0.42, 0.74, 0.92, 1, 0.92, 0.74, 0.42].entries()) {
    const a = Math.PI / 2 + (3 - i) * 0.52, l = s * k, w = s * 0.11 * (0.6 + k * 0.4), dx = Math.cos(a), dz = Math.sin(a), n = m.lod === 2 ? 2 : 4;
    const rings = Array.from({ length: n + 1 }, (_, j): V3[] => { const t = j / n, q = Math.sin(Math.PI * Math.min(1, 0.06 + t * 0.92)) * w; return [[x + dx * l * t - dz * q, y + 0.004, z + dz * l * t + dx * q], [x + dx * l * t + dz * q, y + 0.004, z + dz * l * t - dx * q]]; });
    m.loft(rings, c, { open: true }); m.loft(rings.map(r => [...r].reverse()), c, { open: true });
  }
  m.box(x - s * 0.02, x + s * 0.02, y, y + 0.006, z - s * 0.3, z, c);
}
/** A cannabis plant in its pot. */
function hemp(m: KitMesh, x: number, y: number, h: number, roll: () => number): void {
  m.lathe(x, y, [[0.1, 0], [0.13, 0.2], [0.135, 0.22]], ACC, { seg: [14, 8, 5][m.lod] }); m.tube([[x, y, 0.2], [x, y, h * 0.95]], 0.01, LEAF, { seg: 4 });
  const n = [9, 6, 4][m.lod]; for (let i = 0; i < n; i++) { const t = i / (n - 1), a = i * 2.4 + roll(), k = new KitMesh(m.lod); leaf(k, 0, 0, 0, h * (0.3 - t * 0.12), i % 3 ? LEAF : paint('#5aa84c', { gloss: true })); m.add(k, { at: [x + Math.cos(a) * 0.07, y + Math.sin(a) * 0.07, 0.3 + t * (h - 0.42)], yaw: a - Math.PI / 2, tilt: 0.35 }); }
}
export const WEED: Module[] = [
  mod('wall-menu', 'wall', 1.2, 0.36, 2.3, lod => {
    // The menu in two columns over a shelf of jars.
    const m = new KitMesh(lod), roll = dice(23); m.rect([0.6, 0.012, 0], [-1.2, 0, 0], [0, 0, 2.3], SOFT, 0.3); m.box(-0.6, 0.6, 0.012, 0.36, 0, 0.92, FIX, { r: 0.01, skip: '-y-z', step: 0.3 }); m.box(-0.6, 0.6, 0.012, 0.38, 0.92, 0.95, WOOD, { r: 0.008 });
    m.box(-0.56, 0.56, 0.014, 0.045, 1.5, 2.2, BLACK, { r: 0.01, skip: '-y' }); if (lod < 2) for (let c = 0; c < 2; c++) { m.rect([0.5 - c * 0.52, 0.052, 2.08], [-0.3, 0, 0], [0, 0, 0.05], c ? ACC2 : LIME, 9); for (let r = 0; r < 6; r++) { const z = 1.98 - r * 0.076; m.rect([0.5 - c * 0.52, 0.052, z], [-0.16 - roll() * 0.12, 0, 0], [0, 0, 0.022], CHALK, 9); m.rect([0.13 - c * 0.52, 0.052, z], [-0.06, 0, 0], [0, 0, 0.022], CHALK, 9); } }
    m.box(-0.58, 0.58, 0.012, 0.22, 1.16, 1.18, WOOD, { r: 0.005 }); for (let i = 0; i < 5; i++) sweetJar(m, -0.44 + i * 0.22, 0.12, 1.18, 0.062, 0.2, [BUDS[i % 4], BUDS[(i + 1) % 4]], FIX, roll); return m;
  }),
  mod('wall-neon', 'wall', 1.2, 0.1, 2.3, lod => { const m = new KitMesh(lod); m.rect([0.6, 0.012, 0], [-1.2, 0, 0], [0, 0, 2.3], SOFT, 0.3); m.box(-0.6, 0.6, 0.012, 0.04, 0, 1.0, FIX, { skip: '-y', step: 0.3 }); m.box(-0.6, 0.6, 0.012, 0.06, 1.0, 1.04, WOOD, { r: 0.006, skip: '-y' }); m.ball(0, 0.014, 1.66, 0.42, BLACK, { sy: 0.03 }); leaf(m, 0, 0.034, 1.52, 0.42, LIME); return m; }),
  mod('counter', 'floor', 2.3, 0.7, 1.45, lod => {
    // Jars of buds, a scale, papers and a till behind a low pane.
    const m = new KitMesh(lod), roll = dice(29); m.box(-1.15, 1.15, 0.06, 0.6, 0.08, 1.0, FIX, { skip: '-z', step: 0.3 }); m.box(-1.1, 1.1, 0.1, 0.56, 0, 0.08, DARK); if (lod === 0) for (let i = 0; i < 6; i++) m.box(-1.1 + i * 0.37, -0.77 + i * 0.37, 0.6, 0.618, 0.16, 0.92, i % 2 ? ACC : FIX, { r: 0.012, skip: '-y' }); m.box(-1.18, 1.18, 0.02, 0.66, 1.0, 1.04, WOOD, { r: 0.012, step: 0.3 }); if (lod < 2) leaf(m, 0, 0.622, 0.42, 0.3, ACC2);
    for (let i = 0; i < 5; i++) sweetJar(m, -0.98 + i * 0.2, 0.4 - (i % 2) * 0.16, 1.04, 0.075, 0.22, [BUDS[i % 4], BUDS[(i + 2) % 4]], CHROME, roll);
    m.box(0.12, 0.36, 0.28, 0.48, 1.04, 1.07, CHROME, { r: 0.01 }); m.lathe(0.24, 0.38, [[0.08, 1.07], [0.09, 1.085]], CHROME); m.box(0.48, 0.66, 0.36, 0.5, 1.04, 1.12, g(2), { r: 0.004 }); m.box(0.5, 0.64, 0.38, 0.5, 1.12, 1.15, WHITE); m.box(0.82, 1.06, 0.24, 0.27, 1.12, 1.34, BLACK, { r: 0.01 }); m.box(0.92, 0.96, 0.23, 0.26, 1.04, 1.14, CHROME); return m;
  }),
  mod('window', 'window', 1.6, 0.55, 1.6, lod => { const m = new KitMesh(lod), roll = dice(31); hemp(m, -0.52, 0.28, 1.1, roll); m.add(plant(lod, 0.7, ACC2, roll), { at: [0.55, 0.28, 0] }); for (const q of [-0.16, 0.16]) m.tube([[0.08 + q, 0.4, 1.5], [0.08 + q, 0.4, 1.95]], 0.004, DARK, { seg: 3 }); m.box(-0.2, 0.36, 0.385, 0.4, 1.0, 1.52, BLACK, { r: 0.02 }); leaf(m, 0.08, 0.405, 1.17, 0.27, LIME); return m; }),
];
