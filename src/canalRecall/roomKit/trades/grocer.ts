/** Supermarkets, corner shops, tokos and greengrocers: shelves of packs, lit fridges, crates of fruit, a checkout. */
import { ACC, ACC2, backPanel, FIX, g, GLOW, SOFT, type Module } from '../common.js';
import { dice, KitMesh, paint, type Paint } from '../mesh.js';
import { BLACK, board, CHROME, DARK, heap, WHITE } from '../pieces.js';

const mod = (id: string, at: Module['at'], w: number, d: number, h: number, build: Module['build']): Module => ({ id: `grocer-${id}`, trade: 'grocer', w, d, h, at, build });
const PAPER = paint('#faf7ee'), COOL = paint('#e8f6fb', { glow: true }), PALE = paint('#e9ebe8'), CRATE = paint('#c79a5e');
const FRUIT: Paint[][] = [['#d2352b', '#e04a34'], ['#f08a24', '#f59a34'], ['#7ab03c', '#93c24a'], ['#f4cf3a', '#f7da5a'], ['#7a3a6a', '#93487e'], ['#e8562f', '#c83a2a'], ['#4f8f3a', '#3f7a34'], ['#f3e3b8', '#d8b878']].map(p => p.map(c => paint(c, { gloss: true })));

/** A shelf of packets, tins and bottles, each product two or three wide. */
function packs(m: KitMesh, x0: number, x1: number, y: number, z: number, h: number, roll: () => number, glow = false): void {
  for (let x = x0; x < x1 - 0.05;) {
    const w = 0.07 + roll() * 0.06, k = Math.min(m.lod === 2 ? 1 : 2 + Math.floor(roll() * 2), Math.max(1, Math.floor((x1 - x) / w))), ww = m.lod === 2 ? Math.min(0.24, x1 - x) : w, c = g(Math.floor(roll() * 8), { gloss: true, glow: glow && m.lod === 2 }), hh = h * (0.55 + roll() * 0.4), type = roll();
    for (let i = 0; i < k; i++) { const cx = x + (i + 0.5) * ww; if (type < 0.6 || m.lod === 2) { m.box(cx - ww * 0.47, cx + ww * 0.47, y - 0.09, y + 0.05, z, z + hh, c, { skip: '-y-z' }); if (m.lod === 0) m.rect([cx + ww * 0.3, y + 0.0515, z + hh * 0.35], [-ww * 0.6, 0, 0], [0, 0, hh * 0.35], i % 5 ? PAPER : ACC2, 9); }
      else { m.lathe(cx, y, [[ww * 0.44, z], [ww * 0.44, z + hh * 0.72], [ww * 0.18, z + hh * 0.84], [ww * 0.18, z + hh]], c, { seg: m.lod ? 5 : 8 }); if (m.lod === 0) m.lathe(cx, y, [[ww * 0.45, z + hh * 0.2], [ww * 0.45, z + hh * 0.5]], PAPER, { cap0: false, cap1: false, seg: 8 }); } }
    x += k * ww + 0.008;
  }
}
function crate(m: KitMesh, x: number, y: number, z: number, w: number, d: number, i: number, roll: () => number): void {
  m.box(x - w / 2, x + w / 2, y + d / 2 - 0.02, y + d / 2, z, z + 0.13, CRATE, { r: 0.004 }); for (const s of [-1, 1]) m.box(x + s * w / 2 - 0.008, x + s * w / 2 + 0.008, y - d / 2, y + d / 2, z, z + 0.13, CRATE); const f = FRUIT[i % 8];
  if (m.lod === 2) { m.box(x - w / 2 + 0.01, x + w / 2 - 0.01, y - d / 2, y + d / 2 - 0.02, z, z + 0.16, f[0], { skip: '-z' }); return; } const big = i % 3 === 0; const r = big ? 0.052 : 0.036, nx = Math.max(2, Math.floor(w / (r * 2.05))), ny = Math.max(2, Math.floor(d / (r * 2.05)));
  if (m.lod === 1) { heap(m, x - w / 2 + 0.01, x + w / 2 - 0.01, y - d / 2, y + d / 2 - 0.02, z + 0.02, z + 0.19, f, roll, r); return; }
  // A hundred fruits a crate: the plainer ball is round enough.
  const o = new KitMesh(1); m.box(x - w / 2 + 0.01, x + w / 2 - 0.01, y - d / 2, y + d / 2 - 0.02, z, z + 0.1, f[1], { skip: '-z' }); for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) o.ball(x - w / 2 + (a + 0.5) * w / nx, y - d / 2 + (b + 0.4) * d / ny, z + 0.11 + r * 0.4 + ((a + b) % 2) * 0.012, r * 0.98, f[Math.floor(roll() * f.length)], { sx: i % 4 === 2 ? 0.8 : 1, sz: i % 4 === 2 ? 1.2 : 0.95 });
  m.add(o); m.box(x - 0.05, x + 0.05, y + d / 2 - 0.004, y + d / 2 + 0.006, z + 0.1, z + 0.2, PAPER); m.rect([x + 0.032, y + d / 2 + 0.008, z + 0.13], [-0.064, 0, 0], [0, 0, 0.03], ACC, 9);
}
const shelves = (id: string, seed: number): Module => mod(id, 'wall', 1.2, 0.4, 2.3, lod => { const m = new KitMesh(lod), roll = dice(seed); backPanel(m, 1.2, 2.3, SOFT); m.box(-0.59, 0.59, 0.02, 0.38, 0, 0.12, DARK, { skip: '-y-z' }); for (let r = 0; r < 6; r++) { const z = 0.14 + r * 0.36; board(m, -0.59, 0.59, 0.02, r ? 0.32 : 0.38, z, FIX, r ? GLOW : undefined); packs(m, -0.57, 0.57, r ? 0.24 : 0.3, z, 0.29, roll); if (lod === 0) for (let i = 0; i < 5; i++) m.rect([0.5 - i * 0.24, (r ? 0.32 : 0.38) + 0.003, z - 0.024], [-0.07, 0, 0], [0, 0, 0.022], i % 3 ? PAPER : ACC2, 9); } return m; });

export const GROCER: Module[] = [
  shelves('shelves', 3), shelves('shelves-b', 14),
  mod('fridge', 'wall', 1.2, 0.6, 2.3, lod => {
    // Two glass doors, lit white inside, bottles and cartons in rows.
    const m = new KitMesh(lod), roll = dice(5); m.box(-0.6, 0.6, 0.02, 0.56, 0, 0.16, DARK, { skip: '-y-z' }); m.box(-0.6, 0.6, 0.02, 0.58, 2.06, 2.3, ACC, { r: 0.012, skip: '-y' }); m.rect([0.57, 0.03, 0.16], [-1.14, 0, 0], [0, 0, 1.9], COOL, 9); for (const x of [-0.585, 0, 0.585]) m.box(x - 0.017, x + 0.017, 0.03, 0.57, 0.16, 2.06, PALE);
    for (let r = 0; r < 5; r++) { const z = 0.18 + r * 0.375; m.box(-0.57, 0.57, 0.04, 0.46, z - 0.014, z, PALE); for (const x of [-0.56, 0.025]) packs(m, x, x + 0.53, 0.38, z, 0.29, roll); } for (const x of [-0.04, 0.04]) m.box(x - 0.009, x + 0.009, 0.57, 0.6, 0.85, 1.4, CHROME, { r: 0.004 }); return m;
  }),
  mod('fruit', 'wall', 1.2, 0.95, 2.3, lod => {
    // Crates in three rising tiers under an awning stripe and hanging scales.
    const m = new KitMesh(lod), roll = dice(9); m.rect([0.6, 0.012, 0.9], [-1.2, 0, 0], [0, 0, 1.4], SOFT, 0.3); for (let r = 0; r < 3; r++) { const z = 0.34 + r * 0.25, y1 = 0.93 - r * 0.29; m.box(-0.59, 0.59, y1 - 0.3, y1, r ? z - 0.24 : 0, z, FIX, { skip: '-y-z', step: 0.3 }); for (let i = 0; i < 3; i++) crate(m, -0.39 + i * 0.39, y1 - 0.155, z, 0.36, 0.28, r * 3 + i, roll); }
    for (const z of [1.42, 1.78]) { board(m, -0.58, 0.58, 0.02, 0.24, z, FIX, GLOW); packs(m, -0.56, 0.56, 0.15, z, 0.26, roll); } return m;
  }),
  mod('gondola', 'floor', 1.5, 0.75, 1.4, lod => {
    const m = new KitMesh(lod), roll = dice(11); m.box(-0.74, 0.74, 0.34, 0.41, 0, 1.36, PALE, { r: 0.01 }); m.box(-0.75, 0.75, 0.02, 0.73, 0, 0.12, DARK, { skip: '-z' }); m.box(-0.75, 0.75, 0.28, 0.47, 1.36, 1.42, ACC, { r: 0.01 }); for (let r = 0; r < 4; r++) { const z = 0.14 + r * 0.31; m.box(-0.74, 0.74, 0.41, 0.72, z - 0.02, z, FIX); packs(m, -0.72, 0.72, 0.64, z, 0.25, roll); m.box(-0.74, 0.74, 0.03, 0.34, z - 0.02, z, FIX); if (lod < 2) m.box(-0.72, 0.72, 0.08, 0.3, z, z + 0.2, g(r + 2)); } return m;
  }),
  mod('checkout', 'floor', 1.7, 0.75, 1.4, lod => {
    const m = new KitMesh(lod); m.box(-0.85, 0.85, 0.08, 0.68, 0.08, 0.86, FIX, { r: 0.016, skip: '-z', step: 0.3 }); m.box(-0.81, 0.81, 0.12, 0.64, 0, 0.08, DARK); m.box(-0.86, 0.86, 0.67, 0.7, 0.3, 0.55, ACC, { r: 0.008 }); m.box(-0.87, 0.87, 0.05, 0.71, 0.86, 0.9, WHITE, { r: 0.012 }); m.box(-0.8, 0.1, 0.18, 0.58, 0.9, 0.912, BLACK); for (const [i, x] of [-0.66, -0.44, -0.2].entries()) m.box(x - 0.06, x + 0.06, 0.3, 0.44, 0.912, 1.04 + (i % 2) * 0.07, g(i * 2, { gloss: true }), { r: 0.01 });
    m.tube([[0.45, 0.24, 0.9], [0.45, 0.24, 1.2]], 0.018, CHROME); m.box(0.28, 0.62, 0.2, 0.23, 1.14, 1.38, BLACK, { r: 0.01 }); m.box(0.4, 0.58, 0.46, 0.6, 0.9, 0.95, BLACK, { r: 0.012 }); m.tube([[0.78, 0.6, 0.9], [0.78, 0.6, 1.5]], 0.012, CHROME); m.box(0.7, 0.86, 0.57, 0.63, 1.5, 1.66, ACC2, { r: 0.02 }); m.box(-0.8, -0.3, 0.71, 0.86, 0.06, 0.62, FIX, { r: 0.01 }); for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) m.box(-0.77 + i * 0.09, -0.7 + i * 0.09, 0.84, 0.875, 0.14 + r * 0.16, 0.26 + r * 0.16, g(i + r * 2, { gloss: true })); return m;
  }),
  mod('window', 'window', 1.6, 0.6, 1, lod => { const m = new KitMesh(lod), roll = dice(15); m.box(-0.78, 0.78, 0.02, 0.32, 0, 0.32, FIX, { skip: '-z', step: 0.3 }); m.box(-0.78, 0.78, 0.32, 0.6, 0, 0.1, FIX, { skip: '-z', step: 0.3 }); for (const [y, z, o] of [[0.17, 0.32, 0], [0.45, 0.1, 4]] as const) for (let i = 0; i < 4; i++) crate(m, -0.585 + i * 0.39, y, z, 0.365, 0.27, i + o, roll); return m; }),
  // Tins and packets in stepped rows, for shops that sell no fruit.
  mod('window-packs', 'window', 1.6, 0.5, 1, lod => { const m = new KitMesh(lod), roll = dice(16); for (let r = 0; r < 3; r++) { m.box(-0.78, 0.78, 0.02, 0.48 - r * 0.15, r * 0.14, 0.1 + r * 0.14, FIX, { skip: '-z' }); packs(m, -0.76, 0.76, 0.42 - r * 0.15, 0.1 + r * 0.14, 0.24, roll); } return m; }),
];
