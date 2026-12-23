/** What sets one kitchen apart from another, stood among the restaurant's tables: an oven, a sushi bar, lanterns, tiles. */
import { ACC, ACC2, FIX, g, GLOW, SOFT, type Module } from '../common.js';
import { dice, KitMesh, paint, type Lod } from '../mesh.js';
import { BLACK, board, CHROME, DARK, plant } from '../pieces.js';

const CHINA = paint('#f7f4ec', { gloss: true }), WOOD = paint(2, { gloss: true }), EMBER = paint('#ff9a3c', { glow: true }), FLAME = paint('#ffd27a', { glow: true }), STEEL = paint('#b9bec0', { gloss: true }), BRASS = paint('#c79a4a', { gloss: true });
const mod = (id: string, at: Module['at'], w: number, d: number, h: number, build: Module['build']): Module => ({ id: `cuisine-${id}`, trade: 'cuisine', w, d, h, at, build });
const wall = (m: KitMesh, z0 = 0): void => { m.rect([0.6, 0.012, z0], [-1.2, 0, 0], [0, 0, 2.3 - z0], SOFT, 0.3); };
const half = (n: number, r: number, cz: number): Array<[number, number]> => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * i / n; return [Math.cos(a) * r, cz + Math.sin(a) * r]; });
function pizza(m: KitMesh, x: number, y: number, z: number): void {
  m.lathe(x, y, [[0.13, z], [0.145, z + 0.012], [0.12, z + 0.014]], paint('#d99a4e'), { cap1: false }); m.lathe(x, y, [[0.122, z + 0.013], [0.12, z + 0.015]], paint('#c8452c', { gloss: true }));
  if (m.lod < 2) for (let i = 0; i < 6; i++) m.ball(x + Math.cos(i * 1.1) * 0.07, y + Math.sin(i * 1.1) * 0.07, z + 0.017, 0.02, i % 3 ? paint('#f6edd2') : paint('#4f8f47'), { sz: 0.3 });
}
/** A run of 0.15 m tiles, each a square with a turned square inside in two of the shop's colours. */
function patterned(m: KitMesh, z0: number, rows: number): void {
  if (m.lod === 2) { m.rect([0.6, 0.016, z0], [-1.2, 0, 0], [0, 0, rows * 0.15], ACC2, 9); return; }
  m.rect([0.6, 0.014, z0], [-1.2, 0, 0], [0, 0, rows * 0.15], CHINA, 0.3);
  for (let r = 0; r < rows; r++) for (let i = 0; i < 8; i++) { const x = 0.525 - i * 0.15, z = z0 + (r + 0.5) * 0.15, c = (i + r) % 2 ? ACC : ACC2; m.rect([x, 0.017, z - 0.062], [-0.062, 0, 0.062], [0.062, 0, 0.062], c, 9); if (m.lod === 0) m.rect([x, 0.019, z - 0.028], [-0.028, 0, 0.028], [0.028, 0, 0.028], CHINA, 9); }
}

export const CUISINE: Module[] = [
  mod('oven', 'wall', 1.2, 0.8, 2.3, lod => {
    // A domed oven of small tiles, its fire going, logs beneath and a peel beside it.
    const m = new KitMesh(lod), roll = dice(5), n = [18, 9, 5][lod]; wall(m, 0.8); m.box(-0.6, 0.6, 0.02, 0.7, 0, 0.92, paint('#b0674a'), { skip: '-y-z', step: 0.25 }); m.box(-0.6, 0.6, 0.02, 0.76, 0.92, 0.98, paint('#d8cfbf'), { r: 0.01, step: 0.25 });
    m.box(-0.3, 0.3, 0.66, 0.705, 0.1, 0.68, DARK); if (lod < 2) for (let r = 0; r < 4; r++) for (let i = 0; i < 4 - (r % 2); i++) m.tube([[-0.21 + i * 0.14 + (r % 2) * 0.07, 0.5, 0.17 + r * 0.12], [-0.21 + i * 0.14 + (r % 2) * 0.07, 0.72, 0.17 + r * 0.12]], 0.058, paint('#a5713f', { k: 0.85 + roll() * 0.3 }), { caps: true });
    const rings = [0.02, 0.35, 0.55, 0.66].map((y, k) => [...half(n, [0.56, 0.55, 0.47, 0.36][k], 0.98), [-0.1, 0.98]].map(([x, z]) => [x, y, z] as [number, number, number]).reverse());
    m.loft(rings, (r, k) => paint(COLS[(r * 3 + k) % 3], { gloss: true }), { cap1: true, crisp: true });
    m.loft([half(n, 0.25, 1.0), half(n, 0.25, 1.0)].map((h, k) => h.map(([x, z]) => [x, 0.664 + k * 0.05, z] as [number, number, number]).reverse()), paint('#8c4a35'), { cap1: true });
    m.loft([half(n, 0.2, 1.0), half(n, 0.2, 1.0)].map((h, k) => h.map(([x, z]) => [x, 0.715 + k * 0.004, z] as [number, number, number]).reverse()), paint('#3a1d14'), { cap1: true });
    for (const [x, s, c] of [[-0.09, 0.05, EMBER], [0.0, 0.075, FLAME], [0.08, 0.05, EMBER], [0.03, 0.045, EMBER]] as const) m.ball(x, 0.722, 1.03 + s * 0.6, s, c, { sy: 0.2, sz: 1.3 });
    m.tube([[0, 0.25, 1.5], [0, 0.25, 2.3]], 0.09, STEEL); pizza(m, -0.42, 0.66, 0.98); m.box(0.38, 0.52, 0.68, 0.71, 1.0, 1.02, WOOD); return m;
  }),
  ...(['tiles', 'spices'] as const).map(id => mod(id, 'wall', 1.2, 0.5, 2.3, lod => {
    // Patterned tiles over a counter of small dishes and hanging hams and peppers, or copper pots and bowls of spice.
    const m = new KitMesh(lod), roll = dice(8); wall(m, 1.9); patterned(m, 1.0, 6); m.box(-0.6, 0.6, 0.02, 0.42, 0, 0.96, FIX, { skip: '-y-z', step: 0.3 }); m.box(-0.61, 0.61, 0.012, 0.48, 0.96, 1.0, WOOD, { r: 0.01, step: 0.3 });
    if (lod < 2) for (let i = 0; i < 8; i++) m.box(-0.585 + i * 0.147, -0.455 + i * 0.147, 0.42, 0.43, 0.3, 0.43, i % 2 ? ACC : ACC2, { skip: '-y' });
    for (let i = 0; i < 6; i++) { const x = -0.5 + i * 0.2; m.lathe(x, 0.3, [[0.045, 1.0], [0.075, 1.03], [0.066, 1.03]], CHINA, { cap1: false }); for (let k = 0; k < (lod ? 1 : 4); k++) m.ball(x + (roll() - 0.5) * 0.06, 0.3 + (roll() - 0.5) * 0.06, 1.035, lod ? 0.05 : 0.024, (id === 'tiles' ? [paint('#6f8f3a'), paint('#d2502e'), paint('#e8b44c')] : [paint('#d8a01f'), paint('#b8391f'), paint('#7d5a2a')])[i % 3], { sz: 0.7 }); }
    m.tube([[-0.56, 0.2, 2.12], [0.56, 0.2, 2.12]], 0.014, BLACK, { seg: 4 });
    if (id === 'spices') { for (let i = 0; i < 4; i++) { const x = -0.42 + i * 0.28, s = i % 2 ? 0.8 : 1; m.tube([[x, 0.2, 2.12], [x, 0.2, 1.98]], 0.005, BLACK, { seg: 3 }); m.lathe(x, 0.2, [[0.05 * s, 1.72], [0.1 * s, 1.78], [0.11 * s, 1.86], [0.07 * s, 1.95], [0.085 * s, 1.98]], i % 2 ? BRASS : paint('#c26f3e', { gloss: true })); } return m; }
    for (let i = 0; i < 3; i++) m.lathe(-0.4 + i * 0.36, 0.2, [[0.03, 1.55], [0.085, 1.68], [0.06, 1.84], [0.02, 1.98], [0.014, 2.12]], paint(['#a2492f', '#8f3d2a', '#b0573a'][i], { gloss: true }));
    for (let i = 0; i < 2; i++) for (let k = 0; k < (lod === 0 ? 9 : 4); k++) m.ball(-0.22 + i * 0.36 + (k % 2 ? 0.022 : -0.022), 0.2, 2.07 - k * (lod === 0 ? 0.045 : 0.1), lod === 0 ? 0.028 : 0.05, paint('#c9301f', { gloss: true }), { sz: 1.4 }); return m;
  })),
  mod('sushi', 'wall', 1.2, 0.75, 2.3, lod => {
    // A pale wooden bar with a glass case of fish, a slatted wall and short curtains over the kitchen door.
    const m = new KitMesh(lod); wall(m); const n = [16, 8, 0][lod]; for (let i = 0; i < n; i++) { const x = -0.6 + (i + 0.5) * 1.2 / n; m.box(x - 0.018, x + 0.018, 0.012, 0.04, 1.1, 2.3, FIX, { skip: '-y-z+z' }); }
    m.box(-0.56, 0.56, 0.05, 0.07, 1.62, 2.06, ACC, { skip: '-y' }); m.box(-0.6, 0.6, 0.05, 0.075, 2.06, 2.09, DARK); for (const x of [-0.19, 0.19]) m.box(x - 0.007, x + 0.007, 0.071, 0.073, 1.62, 1.98, SOFT); for (const x of [-0.375, 0, 0.375]) m.lathe(x, 0.071, [[0.001, 1.84], [0.001, 1.841]], CHINA);
    if (lod < 2) for (const x of [-0.375, 0, 0.375]) { const k = 12, o = Array.from({ length: k }, (_, i) => [x - Math.cos(i / k * Math.PI * 2) * 0.09, 0, 1.84 + Math.sin(i / k * Math.PI * 2) * 0.09]); m.loft([0.07, 0.074].map(y => o.map(p => [p[0], y, p[2]] as [number, number, number])), CHINA, { cap1: true }); }
    m.box(-0.6, 0.6, 0.18, 0.62, 0, 1.0, FIX, { skip: '-y-z', step: 0.3 }); m.box(-0.61, 0.61, 0.16, 0.74, 1.0, 1.04, WOOD, { r: 0.01, step: 0.3 }); m.box(-0.5, 0.5, 0.26, 0.5, 1.04, 1.09, STEEL, { r: 0.006 });
    const fish = ['#f0825a', '#c8374a', '#f3d9c4', '#f0a45a', '#8a3048', '#f4e6d8'].map(c => paint(c, { gloss: true })); for (let i = 0; i < 6; i++) for (let k = 0; k < (lod === 2 ? 1 : 3); k++) m.box(-0.47 + i * 0.16, -0.36 + i * 0.16, 0.29 + k * 0.07, (lod === 2 ? 0.47 : 0.34) + k * 0.07, 1.09, 1.125, fish[(i + k) % 6], { r: 0.012 });
    m.box(-0.54, 0.54, 0.22, 0.54, 1.27, 1.285, paint('#cfe0de', { gloss: true })); for (const x of [-0.53, 0.53]) m.box(x - 0.008, x + 0.008, 0.23, 0.53, 1.04, 1.27, STEEL);
    for (const x of [-0.4, 0.05, 0.42]) { m.box(x - 0.1, x + 0.1, 0.6, 0.7, 1.05, 1.062, DARK, { r: 0.004 }); if (lod < 2) for (let i = 0; i < 4; i++) { m.box(x - 0.085 + i * 0.045, x - 0.053 + i * 0.045, 0.62, 0.68, 1.062, 1.08, CHINA, { r: 0.006 }); m.box(x - 0.087 + i * 0.045, x - 0.051 + i * 0.045, 0.615, 0.685, 1.08, 1.09, fish[i % 3]); } } return m;
  }),
  mod('wok', 'wall', 1.2, 0.62, 2.3, lod => {
    // An open kitchen: steel range, woks over flames, bamboo steamers, a red shelf of jars.
    const m = new KitMesh(lod), roll = dice(12); wall(m); m.rect([0.6, 0.015, 0.98], [-1.2, 0, 0], [0, 0, 0.72], STEEL, 0.3); m.box(-0.6, 0.6, 0.02, 0.56, 0, 0.92, STEEL, { skip: '-y-z', step: 0.3 }); if (lod < 2) for (let i = 0; i < 3; i++) m.lathe(-0.4 + i * 0.4, 0.57, [[0.028, 0.72], [0.02, 0.74]], BLACK);
    for (const [i, x] of [-0.38, 0.02].entries()) { m.lathe(x, 0.32, [[0.1, 0.92], [0.12, 0.96]], BLACK); m.ball(x, 0.32, 0.965, 0.09, EMBER, { sz: 0.35 }); m.lathe(x, 0.32, [[0.06, 0.99], [0.14, 1.03], [0.19, 1.09], [0.17, 1.08]], DARK, { cap1: false }); m.tube([[x + 0.16, 0.38, 1.08], [x + 0.26, 0.5, 1.13]], 0.014, WOOD); m.ball(x, 0.32, 1.06, 0.13, i ? paint('#e0a23c') : paint('#5f9a3f'), { sz: 0.35 }); for (let k = 0; k < (lod === 0 ? 7 : 0); k++) m.ball(x + (roll() - 0.5) * 0.18, 0.32 + (roll() - 0.5) * 0.18, 1.1, 0.024, [paint('#d2412e'), paint('#8cbf4a'), paint('#f3e2b8')][k % 3], { sz: 0.6 }); }
    for (let i = 0; i < 3; i++) { m.lathe(0.42, 0.3, [[0.13, 0.92 + i * 0.09], [0.13, 1.0 + i * 0.09]], paint('#d9b070')); m.lathe(0.42, 0.3, [[0.134, 0.985 + i * 0.09], [0.134, 1.005 + i * 0.09]], paint('#a87a42')); } m.ball(0.42, 0.3, 1.19, 0.12, paint('#e2bd7e'), { sz: 0.35 });
    for (const z of [1.72, 2.02]) { board(m, -0.6, 0.6, 0.02, 0.24, z, ACC, GLOW); for (let i = 0; i < 9; i++) { const x = -0.52 + i * 0.13, h = 0.12 + roll() * 0.08; m.lathe(x, 0.13, [[0.038, z], [0.045, z + h * 0.8], [0.03, z + h]], g(Math.floor(roll() * 8), { gloss: true })); } } return m;
  }),
  mod('grill', 'wall', 1.2, 0.62, 2.3, lod => {
    // A brick hearth with meat on the grill, knives on the wall, crates of charcoal.
    const m = new KitMesh(lod), roll = dice(15); wall(m, 1.9); m.rect([0.6, 0.012, 0.9], [-1.2, 0, 0], [0, 0, 1], paint('#8f4b38'), 0.3);
    if (lod === 0) for (let r = 0; r < 13; r++) for (let i = 0; i < 6; i++) { const x = -0.6 + i * 0.21 + (r % 2 ? 0.1 : 0); if (x > 0.42) continue; m.rect([x + 0.2, 0.016, 0.92 + r * 0.075], [-0.19, 0, 0], [0, 0, 0.065], paint('#a5583f', { k: 0.85 + roll() * 0.28 }), 9); }
    m.box(-0.6, 0.6, 0.02, 0.56, 0, 0.9, FIX, { skip: '-y-z', step: 0.3 }); m.box(-0.61, 0.61, 0.02, 0.6, 0.9, 0.95, BLACK, { r: 0.01 }); m.box(-0.5, 0.5, 0.12, 0.46, 0.95, 0.99, EMBER); if (lod < 2) for (let i = 0; i < 15; i++) m.box(-0.5 + i * 0.0714 - 0.006, -0.5 + i * 0.0714 + 0.006, 0.1, 0.5, 1.02, 1.03, BLACK);
    for (let i = 0; i < 5; i++) { m.ball(-0.4 + i * 0.2, 0.3 + (i % 2) * 0.06, 1.05, 0.075, paint(['#7a3524', '#8f452c', '#6b2c20'][i % 3], { gloss: true }), { sz: 0.38, sx: 1.15 }); }
    m.box(-0.6, 0.6, 0.012, 0.5, 1.9, 2.3, paint('#4a3c34'), { skip: '-y', step: 0.3 }); m.box(-0.61, 0.61, 0.012, 0.52, 1.88, 1.92, BRASS); m.box(-0.5, 0.2, 0.02, 0.04, 1.6, 1.63, BLACK); if (lod < 2) for (let i = 0; i < 5; i++) { const x = -0.44 + i * 0.14; m.box(x - 0.022, x + 0.022, 0.04, 0.045, 1.38 + i * 0.02, 1.6, CHROME); m.box(x - 0.014, x + 0.014, 0.036, 0.054, 1.6, 1.71, WOOD, { r: 0.005 }); } return m;
  }),
  mod('lantern', 'hang', 0.4, 0.4, 1, lod => {
    // A paper lantern, ribbed, with a tassel.
    const m = new KitMesh(lod), z = -0.66, k = [14, 8, 4][lod]; m.tube([[0, 0, 0], [0, 0, z + 0.3]], 0.006, DARK, { seg: 4 });
    m.lathe(0, 0, Array.from({ length: k + 1 }, (_, i) => { const t = i / k * 2 - 1; return [0.07 + 0.13 * Math.sqrt(Math.max(0, 1 - t * t)) + (i % 2 ? 0.006 : 0), z + 0.15 + t * 0.15] as [number, number]; }), paint(3, { glow: true }), { seg: [18, 9, 6][lod] });
    m.lathe(0, 0, [[0.075, z - 0.02], [0.075, z + 0.004]], BRASS); m.lathe(0, 0, [[0.075, z + 0.296], [0.075, z + 0.32]], BRASS); m.lathe(0, 0, [[0.03, z - 0.18], [0.012, z - 0.04], [0.02, z - 0.02]], ACC2); return m;
  }),
  mod('palm', 'floor', 0.7, 0.7, 1.6, lod => new KitMesh(lod).add(plant(lod, 1.6, ACC2, dice(44)), { at: [0, 0.35, 0] })),
];
const COLS = ['#e8dcc6', '#d9c8aa', '#efe6d4'];
