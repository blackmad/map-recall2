/** Hair, skin and nails: styling places before lit mirrors, wash basins, product shelves, a nail table, a treatment bed. */
import { ACC, ACC2, backPanel, FIX, g, GLOW, SOFT, type Module } from '../common.js';
import { dice, KitMesh, paint } from '../mesh.js';
import { LABEL } from '../labels.js';
import { BLACK, board, CHROME, DARK, plant, WHITE } from '../pieces.js';

const mod = (id: string, at: Module['at'], w: number, d: number, h: number, build: Module['build']): Module => ({ id: `salon-${id}`, trade: 'salon', w, d, h, at, build });
const MIRROR = paint('#c5d4d6', { gloss: true }), LEATHER = paint(3, { gloss: true }), CHINA = paint('#f7f6f1', { gloss: true }), GOLD = paint('#d0a552', { gloss: true });

/** Bottles, tubes and jars along a shelf. */
export function bottles(m: KitMesh, x0: number, x1: number, y: number, z: number, roll: () => number, step = 0.1, s = 1.08): void {
  // Five or so of one bottle, then five of another: two colours a shelf, one height each.
  const n = Math.floor((x1 - x0) / step), c = Math.floor(roll() * 8), run = Math.max(3, Math.ceil(n / Math.max(1, Math.round(n / 5))));
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * (x1 - x0) / n, k = Math.floor(i / run), h = (0.16 + (k % 2) * 0.03) * s, p = g(c + (k % 2) * 3, { gloss: true });
    if (m.lod === 2) { m.box(x - 0.028 * s, x + 0.028 * s, y - 0.02, y + 0.028, z, z + h, p, { skip: '-y-z' }); continue; }
    m.lathe(x, y, [[0.03 * s, z], [0.032 * s, z + h * 0.74], [0.012 * s, z + h * 0.8], [0.013 * s, z + h]], p, { seg: m.lod ? 4 : 7 });
    m.label([x + 0.028 * s, y + 0.0325 * s, z + h * 0.06], [-0.056 * s, 0, 0], [0, 0, h * 0.64], [LABEL.shampoo, LABEL.douche, LABEL.zeep][(c + k) % 3].cell, p);
    if (m.lod === 0) m.lathe(x, y, [[0.015 * s, z + h * 0.82], [0.015 * s, z + h * 1.01]], k % 2 ? GOLD : DARK, { seg: 5, cap0: false });
  }
}
/** A hydraulic chair facing -y (the mirror), its foot at the origin. */
function barberChair(m: KitMesh, y: number): void {
  m.lathe(0, y, [[0.27, 0], [0.26, 0.03], [0.05, 0.06], [0.045, 0.4]], CHROME); m.box(-0.26, 0.26, y - 0.27, y + 0.23, 0.42, 0.55, LEATHER, { r: 0.045 }); m.box(-0.24, 0.24, y + 0.17, y + 0.28, 0.55, 1.02, LEATHER, { r: 0.045 }); m.box(-0.13, 0.13, y + 0.2, y + 0.27, 1.05, 1.2, LEATHER, { r: 0.03 });
  for (const s of [-1, 1]) { m.box(s * 0.3 - 0.035, s * 0.3 + 0.035, y - 0.2, y + 0.16, 0.68, 0.73, BLACK, { r: 0.015 }); m.tube([[s * 0.3, y - 0.1, 0.5], [s * 0.3, y - 0.1, 0.68]], 0.014, CHROME, { seg: 5 }); } m.box(-0.17, 0.17, y - 0.5, y - 0.36, 0.2, 0.23, CHROME, { r: 0.01 }); m.tube([[0, y - 0.2, 0.42], [0, y - 0.42, 0.22]], 0.02, CHROME, { seg: 5 });
}
export const SALON: Module[] = [
  mod('station', 'wall', 1.2, 1.3, 2.3, lod => {
    // One place: a round-cornered mirror with a lit rim, a shelf with brushes and a dryer, the chair before it.
    const m = new KitMesh(lod), roll = dice(7); m.rect([0.6, 0.012, 0], [-1.2, 0, 0], [0, 0, 2.3], SOFT, 0.3); m.box(-0.4, 0.4, 0.012, 0.04, 0.98, 2.02, GLOW, { r: 0.02, skip: '-y' }); m.box(-0.365, 0.365, 0.03, 0.055, 1.015, 1.985, MIRROR, { r: 0.012, skip: '-y' }); if (lod < 2) for (const [x, w] of [[0.2, 0.06], [0.09, 0.02]] as const) m.rect([x + w, 0.0565, 1.1], [-w, 0, 0], [0, 0, 0.8], WHITE, 9);
    m.box(-0.52, 0.52, 0.012, 0.3, 0.82, 0.87, FIX, { r: 0.012, skip: '-y' }); m.box(-0.5, -0.2, 0.012, 0.28, 0.62, 0.82, FIX, { r: 0.01, skip: '-y' }); bottles(m, -0.5, -0.24, 0.13, 0.87, roll); m.lathe(0.24, 0.15, [[0.036, 0.87], [0.04, 0.98]], ACC2, { cap1: false }); if (lod < 2) for (let i = 0; i < 4; i++) m.tube([[0.24 + (i - 1.5) * 0.012, 0.15, 0.9], [0.24 + (i - 1.5) * 0.03, 0.14, 1.09 + (i % 2) * 0.03]], 0.007, [BLACK, ACC, GOLD, DARK][i], { seg: 3 }); m.tube([[0.4, 0.12, 0.94], [0.4, 0.27, 0.96]], 0.036, BLACK, { caps: true }); m.tube([[0.4, 0.17, 0.92], [0.4, 0.15, 0.8]], 0.016, BLACK, { seg: 4 }); barberChair(m, 0.88); return m;
  }),
  mod('products', 'wall', 1.2, 0.34, 2.3, lod => { const m = new KitMesh(lod), roll = dice(17); backPanel(m, 1.2, 2.3, ACC2); m.box(-0.59, 0.59, 0.02, 0.32, 0.05, 0.62, FIX, { r: 0.01, skip: '-y-z' }); for (let i = 0; i < 2; i++) m.box(-0.56 + i * 0.57, -0.01 + i * 0.57, 0.32, 0.334, 0.1, 0.58, FIX, { r: 0.012, skip: '-y' }); for (let r = 0; r < 5; r++) { const z = 0.86 + r * 0.29; board(m, -0.58, 0.58, 0.02, 0.24, z, WHITE, GLOW); if (r === 4) { m.add(plant(lod, 0.3, SOFT, roll), { at: [-0.4, 0.13, z], s: 0.8 }); bottles(m, -0.2, 0.55, 0.13, z, roll); } else bottles(m, -0.56, 0.56, 0.13, z, roll); } for (let i = 0; i < 4; i++) m.box(-0.5 + i * 0.02, -0.2 + i * 0.01, 0.06, 0.28, 0.62 + i * 0.035, 0.652 + i * 0.035, i % 2 ? ACC : WHITE, { r: 0.014 }); return m; }),
  mod('wash', 'wall', 1.2, 1.35, 2.3, lod => {
    const m = new KitMesh(lod), roll = dice(27); m.rect([0.6, 0.012, 0], [-1.2, 0, 0], [0, 0, 2.3], ACC2, 0.3); m.box(-0.3, 0.3, 0.02, 0.42, 0, 0.82, FIX, { r: 0.012, skip: '-y-z' }); m.lathe(0, 0.4, [[0.12, 0.78], [0.25, 0.86], [0.28, 0.98], [0.24, 0.97], [0.1, 0.86]], CHINA); m.tube([[0, 0.14, 0.98], [0, 0.14, 1.14], [0, 0.26, 1.16], [0, 0.32, 1.08]], 0.013, CHROME, { seg: 6 });
    m.box(-0.28, 0.28, 0.72, 1.24, 0.24, 0.46, LEATHER, { r: 0.05 }); m.box(-0.28, 0.28, 0.62, 0.78, 0.42, 0.92, LEATHER, { r: 0.05 }); for (const s of [-1, 1]) m.box(s * 0.32 - 0.045, s * 0.32 + 0.045, 0.68, 1.2, 0.1, 0.62, LEATHER, { r: 0.03 }); m.box(-0.2, 0.2, 0.8, 1.16, 0.05, 0.24, DARK);
    for (const z of [1.5, 1.86]) { board(m, -0.55, 0.55, 0.02, 0.2, z, FIX, GLOW); bottles(m, -0.52, z > 1.6 ? 0.1 : 0.52, 0.11, z, roll); } for (let i = 0; i < 4; i++) m.tube([[0.18 + (i % 2) * 0.17, 0.04, 1.9 + (i >> 1) * 0.075], [0.18 + (i % 2) * 0.17, 0.2, 1.9 + (i >> 1) * 0.075]], 0.038, i % 2 ? ACC : WHITE, { caps: true }); return m;
  }),
  mod('desk', 'floor', 1.4, 0.6, 1.4, lod => {
    const m = new KitMesh(lod), roll = dice(37); m.box(-0.7, 0.7, 0.04, 0.5, 0.06, 1.0, FIX, { r: 0.03, skip: '-z', step: 0.25 }); if (lod === 0) for (let i = 0; i < 17; i++) m.box(-0.66 + i * 0.0825 - 0.03, -0.66 + i * 0.0825 + 0.03, 0.49, 0.525, 0.1, 0.96, FIX, { r: 0.014, skip: '-y' }); m.box(-0.73, 0.73, 0, 0.56, 1.0, 1.04, WHITE, { r: 0.012 }); m.box(-0.68, 0.68, 0.06, 0.46, 0, 0.06, DARK);
    m.box(-0.1, 0.24, 0.16, 0.18, 1.08, 1.32, BLACK, { r: 0.008 }); m.box(0.05, 0.09, 0.14, 0.17, 1.04, 1.12, CHROME); m.lathe(-0.48, 0.3, [[0.05, 1.04], [0.075, 1.12], [0.045, 1.24], [0.05, 1.26]], ACC, { cap1: false }); for (let i = 0; i < (lod === 2 ? 3 : 8); i++) { const a = i * 0.9, r = 0.05 + (i % 3) * 0.04; m.ball(-0.48 + Math.cos(a) * r, 0.3 + Math.sin(a) * r, 1.33 + (i % 3) * 0.045, 0.045, [g(0), WHITE, g(2)][i % 3]); if (lod === 0) m.tube([[-0.48, 0.3, 1.24], [-0.48 + Math.cos(a) * r, 0.3 + Math.sin(a) * r, 1.32]], 0.004, paint('#5f8f4a'), { seg: 3 }); } bottles(m, 0.36, 0.66, 0.3, 1.04, roll, 0.09); return m;
  }),
  mod('nails', 'floor', 1.1, 1.3, 1.2, lod => {
    // A manicure table: lamp, a row of polish, a towel, two round stools.
    const m = new KitMesh(lod); m.box(-0.5, 0.5, 0.42, 0.86, 0.7, 0.745, WHITE, { r: 0.014 }); for (const s of [-1, 1]) m.box(s * 0.42 - 0.07, s * 0.42 + 0.07, 0.46, 0.82, 0, 0.7, FIX, { r: 0.012, skip: '-z' }); m.box(-0.16, 0.16, 0.54, 0.76, 0.745, 0.79, ACC2, { r: 0.02 }); for (let i = 0; i < (lod === 2 ? 5 : 12); i++) { const x = -0.44 + (i % 6) * 0.045, y = 0.48 + (i > 5 ? 0.06 : 0); m.lathe(x, y, [[0.015, 0.745], [0.015, 0.785]], g(i, { gloss: true }), { seg: 6 }); m.lathe(x, y, [[0.009, 0.785], [0.007, 0.835]], DARK, { seg: 5 }); }
    m.lathe(0.36, 0.5, [[0.07, 0.745], [0.06, 0.76]], CHROME); m.tube([[0.36, 0.5, 0.76], [0.36, 0.5, 1.1], [0.18, 0.6, 1.16]], 0.01, CHROME, { seg: 5 }); m.box(0.02, 0.22, 0.56, 0.66, 1.13, 1.16, WHITE, { r: 0.01 }); m.box(0.03, 0.21, 0.57, 0.65, 1.125, 1.131, GLOW); for (const y of [0.16, 1.12]) { m.lathe(0, y, [[0.16, 0.42], [0.18, 0.45], [0.175, 0.5], [0.1, 0.515]], LEATHER); m.tube([[0, y, 0.05], [0, y, 0.42]], 0.02, CHROME); m.lathe(0, y, [[0.18, 0.02], [0.03, 0.06]], CHROME, { seg: 5 }); } return m;
  }),
  mod('bed', 'floor', 1.9, 0.75, 1.2, lod => {
    // A massage table, high enough to be seen over the things at the glass: a pale sheet, a face ring, rolled towels, hot stones.
    const m = new KitMesh(lod), P = paint(14); m.box(-0.86, 0.86, 0.04, 0.71, 0.66, 0.77, LEATHER, { r: 0.045 }); m.box(-0.56, 0.87, 0.02, 0.73, 0.74, 0.79, P, { r: 0.025 }); m.box(0.12, 0.6, 0.015, 0.735, 0.785, 0.815, ACC, { r: 0.014 }); m.box(0.4, 0.88, 0.735, 0.745, 0.5, 0.79, P);
    const n = lod ? 8 : 16; m.tube(Array.from({ length: n + 1 }, (_, k) => { const a = k / n * Math.PI * 2; return [-0.72 + Math.cos(a) * 0.11, 0.375 + Math.sin(a) * 0.13, 0.815] as [number, number, number]; }), 0.05, WHITE, { seg: lod ? 5 : 8 });
    for (const x of [-0.7, 0.7]) for (const y of [0.12, 0.62]) m.box(x - 0.03, x + 0.03, y - 0.03, y + 0.03, 0, 0.66, FIX, { r: 0.006 }); m.box(-0.72, 0.72, 0.1, 0.64, 0.2, 0.23, FIX, { r: 0.008 }); for (let i = 0; i < 5; i++) m.tube([[-0.4 + i * 0.13, 0.14, 0.292], [-0.4 + i * 0.13, 0.58, 0.292]], 0.06, i % 2 ? ACC2 : WHITE, { caps: true }); for (let i = 0; i < 2; i++) m.tube([[-0.3 + i * 0.13, 0.22, 0.845], [-0.3 + i * 0.13, 0.54, 0.845]], 0.055, i ? ACC2 : WHITE, { caps: true }); if (lod < 2) for (let i = 0; i < 4; i++) m.ball(0.2 + i * 0.1, 0.36, 0.83, 0.034, DARK, { sz: 0.5 }); return m;
  }),
  mod('window-low', 'window', 1.6, 0.5, 0.6, lod => {
    // Low things only, so that the room behind them can be seen: a tray of bottles, a bowl, a small plant to one side.
    const m = new KitMesh(lod), roll = dice(48); m.box(-0.34, 0.3, 0.12, 0.42, 0, 0.16, WHITE, { r: 0.014, skip: '-z' }); bottles(m, -0.3, 0.02, 0.27, 0.16, roll, 0.1, 1.1); m.lathe(0.16, 0.27, [[0.05, 0.16], [0.1, 0.22], [0.105, 0.225], [0.085, 0.21]], ACC2, { seg: [14, 8, 5][lod] }); m.add(plant(lod, 0.5, ACC, roll), { at: [0.62, 0.26, 0] }); return m;
  }),
  mod('window', 'window', 1.6, 0.5, 1.3, lod => {
    // At the glass: a low plinth of products between two plants.
    const m = new KitMesh(lod), roll = dice(47); for (const [x, w, h] of [[-0.18, 0.46, 0.5], [0.24, 0.36, 0.3]] as const) { m.box(x - w / 2, x + w / 2, 0.08, 0.44, 0, h, x < 0 ? ACC : WHITE, { r: 0.014, skip: '-z' }); bottles(m, x - w / 2 + 0.03, x + w / 2 - 0.03, 0.3, h, roll, 0.11, 1.35); bottles(m, x - w / 2 + 0.06, x + w / 2 - 0.06, 0.18, h, roll, 0.11, 1.55); } m.add(plant(lod, 1.05, ACC2, roll), { at: [-0.62, 0.26, 0] }); m.add(plant(lod, 0.7, ACC, roll), { at: [0.62, 0.26, 0] }); return m;
  }),
];
