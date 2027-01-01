/** Bakers, cheesemongers, butchers, fishmongers and their like: a glazed counter, a wall of the goods, the goods at the glass. */
import { ACC, ACC2, backPanel, FIX, g, GLOW, SOFT, type Module } from '../common.js';
import { bake, basket, cutTin, pile, type BreadName } from '../bread.js';
import { dice, KitMesh, paint, type Paint } from '../mesh.js';
import { BLACK, board, CHROME, croissant, DARK, heap, muffin, plant, WHITE } from '../pieces.js';

const mod = (id: string, at: Module['at'], w: number, d: number, h: number, build: Module['build']): Module => ({ id: `food-${id}`, trade: 'food', w, d, h, at, build });
const glossy = (c: string, k?: number): Paint => paint(c, { gloss: true, k });
const WOOD = paint(2, { gloss: true }), CHINA = glossy('#f7f4ec'), STEEL = glossy('#b9bec0'), PANE = glossy('#d3e2e0'), CHEESE = ['#f0c24a', '#eab13a', '#f4d57a', '#e89a34'].map(c => glossy(c)), RIND = ['#d9502e', '#f0b52e', '#8a5a2c', '#2f3a2c'].map(c => glossy(c)), MEAT = ['#b4584c', '#c8776a', '#93463f', '#d79486'].map(c => glossy(c)), FAT = paint('#f3ddcf'), HAM = glossy('#b06a4c'), SAUSAGE = glossy('#8f4336'), LEAF = paint('#5f9a45'), LINEN = paint('#efe6d2'), CHALK = paint('#33363a'), ICE = glossy('#e6f1f3');
type Kind = 'bread' | 'cheese' | 'meat' | 'fish' | 'pastry' | 'salad';

/** What lies on a baker's shelf from left to right, and in the baskets at the glass: one kind a place, as a baker lays it out. */
const SHELVES: BreadName[][] = [['tiger', 'tiger', 'farmer', 'farmer'], ['tinWhite', 'tinWhite', 'tinBrown', 'tinBrown'], ['sesame', 'sesame', 'oat', 'oat'], ['baguette', 'baguette']];
const BASKETS: BreadName[] = ['tiger', 'tinWhite', 'farmer', 'sesame', 'croissant', 'baguette', 'bun'];
function wheel(m: KitMesh, x: number, y: number, z: number, r: number, i: number, cut = false): void {
  const h = r * 0.62; m.lathe(x, y, [[r * 0.86, z], [r, z + h * 0.25], [r, z + h * 0.75], [r * 0.86, z + h]], RIND[i % 4], { seg: [16, 8, 6][m.lod] });
  if (cut && m.lod < 2) m.lathe(x, y, [[r * 0.84, z + h + 0.001], [r * 0.5, z + h + 0.004]], CHEESE[i % 4]); else if (m.lod === 0) m.lathe(x, y, [[r * 0.4, z + h + 0.001], [r * 0.38, z + h + 0.003]], CHINA, { seg: 10 });
}
function wedge(m: KitMesh, x: number, y: number, z: number, i: number): void { m.box(x - 0.07, x + 0.07, y - 0.055, y + 0.055, z, z + 0.075, CHEESE[i % 4], { r: 0.008 }); m.box(x - 0.071, x + 0.071, y + 0.045, y + 0.058, z, z + 0.076, RIND[i % 4]); }
function fish(m: KitMesh, x: number, y: number, z: number, c: Paint): void { m.tube([-1, -0.6, 0, 0.6, 0.85].map(t => [x + t * 0.03, y + t * 0.13, z + 0.022] as [number, number, number]), [0.014, 0.036, 0.042, 0.02, 0.01], c, { caps: true, flat: 0.55 }); m.box(x + 0.0, x + 0.055, y + 0.105, y + 0.15, z + 0.018, z + 0.026, c); if (m.lod === 0) m.ball(x - 0.03, y - 0.1, z + 0.045, 0.007, BLACK); }

/** What lies on one tray of the counter, 0.36 m wide and 0.42 deep. */
function tray(m: KitMesh, kind: Kind, x: number, y0: number, z: number, i: number, roll: () => number): void {
  const lo = m.lod === 2, y = y0 + 0.2;
  if (kind === 'bread' || kind === 'pastry') {
    if (kind === 'pastry' && i % 3 === 0) { for (let k = 0; k < (lo ? 2 : 6); k++) muffin(m, x - 0.1 + (k % 3) * 0.1, y0 + 0.1 + Math.floor(k / 3) * 0.14, z, [paint('#5a3524'), g(0), CHINA][k % 3], ACC2); return; }
    if (i % 3 === 1) { const c = croissant(m.lod); for (let k = 0; k < (lo ? 2 : 6); k++) m.add(c, { at: [x - 0.1 + (k % 3) * 0.1, y0 + 0.1 + Math.floor(k / 3) * 0.16, z], yaw: 0.3, s: 1.15 }); return; }
    if (kind === 'pastry') { m.lathe(x, y, [[0.12, z], [0.125, z + 0.07]], [g(0), paint('#5a3524'), g(3)][i % 3], { seg: [16, 8, 5][m.lod] }); if (!lo) for (let k = 0; k < 7; k++) m.ball(x + Math.cos(k * 0.9) * 0.09, y + Math.sin(k * 0.9) * 0.09, z + 0.08, 0.018, k % 2 ? CHINA : glossy('#c9302f')); return; }
    const one = (['tiger', 'farmer', 'sesame', 'tinWhite'] as const)[i % 4]; for (let k = 0; k < (lo ? 1 : 2); k++) m.add(bake(m.lod, one, 1), { at: [x, y0 + 0.11 + k * 0.18, z], yaw: Math.PI / 2 + (k - 0.5) * 0.1 }); return;
  }
  if (kind === 'cheese') { if (i % 2) for (let k = 0; k < (lo ? 1 : 4); k++) wedge(m, x - 0.075 + (k % 2) * 0.16, y0 + 0.11 + (k >> 1) * 0.17, z, i + k); else wheel(m, x, y, z, 0.14, i >> 1, true); return; }
  if (kind === 'fish') { m.box(x - 0.17, x + 0.17, y0, y0 + 0.42, z, z + 0.02, ICE); const c = [glossy('#8fa3ad'), glossy('#e8805a'), glossy('#c9b8a0'), glossy('#6f8796')][i % 4]; if (i % 3 === 1) { for (let k = 0; k < (lo ? 1 : 3); k++) m.box(x - 0.12, x + 0.12, y0 + 0.05 + k * 0.12, y0 + 0.14 + k * 0.12, z + 0.02, z + 0.05, glossy('#f0825a', 0.95 + k * 0.05), { r: 0.012 }); return; } for (let k = 0; k < (lo ? 2 : 4); k++) fish(m, x - 0.12 + k * (lo ? 0.2 : 0.08), y0 + 0.2, z + 0.02, c); return; }
  if (kind === 'meat') { if (i % 3 === 0) { for (let k = 0; k < (lo ? 1 : 3); k++) { m.box(x - 0.11, x + 0.11, y0 + 0.05 + k * 0.12, y0 + 0.14 + k * 0.12, z, z + 0.035, MEAT[(i + k) % 4], { r: 0.014 }); if (!lo) m.box(x - 0.112, x - 0.06, y0 + 0.052 + k * 0.12, y0 + 0.138 + k * 0.12, z + 0.002, z + 0.037, FAT, { r: 0.012 }); } } else if (i % 3 === 1) for (let k = 0; k < (lo ? 2 : 6); k++) m.tube([[x - 0.12 + k * (lo ? 0.15 : 0.048), y0 + 0.06, z + 0.02], [x - 0.12 + k * (lo ? 0.15 : 0.048), y0 + 0.36, z + 0.02]], 0.021, MEAT[k % 2 ? 1 : 3], { caps: true }); else heap(m, x - 0.15, x + 0.15, y0 + 0.03, y0 + 0.4, z, z + 0.09, [MEAT[0], MEAT[3], FAT], roll, 0.022); return; }
  m.box(x - 0.16, x + 0.16, y0 + 0.02, y0 + 0.4, z, z + 0.035, CHINA, { r: 0.012 }); heap(m, x - 0.145, x + 0.145, y0 + 0.035, y0 + 0.385, z + 0.03, z + 0.09, [[LEAF, paint('#d2412e'), paint('#f3e2a8')], [paint('#e0a23c'), paint('#c8703a'), LEAF], [paint('#7a9a3a'), paint('#3d2f3a'), paint('#e6d3a0')], [paint('#d86a4a'), paint('#f2c14e'), LEAF]][i % 4], roll, 0.024);
}
/** The glazed counter: lit shelf behind glass, slab on top; customers at +y. */
const counter = (kind: Kind, seed: number) => mod(`counter-${kind}`, 'floor', 1.5, 0.8, 1.35, lod => {
  const m = new KitMesh(lod), roll = dice(seed); m.box(-0.75, 0.75, 0.08, 0.72, 0.08, 0.66, FIX, { r: 0.012, skip: '-z', step: 0.25 }); m.box(-0.71, 0.71, 0.12, 0.66, 0, 0.08, DARK); if (lod === 0) for (let i = 0; i < 6; i++) m.box(-0.72 + i * 0.242, -0.49 + i * 0.242, 0.72, 0.732, 0.12, 0.62, i % 2 ? ACC : FIX, { r: 0.008, skip: '-y' });
  m.box(-0.75, 0.75, 0.2, 0.74, 0.66, 0.7, STEEL); for (let i = 0; i < 4; i++) tray(m, kind, -0.555 + i * 0.37, 0.28, 0.7, i, roll);
  m.box(-0.74, 0.74, 0.26, 0.56, 0.97, 0.982, PANE); for (let i = 0; i < 4; i++) if (kind !== 'fish') { const t = new KitMesh(lod); tray(t, kind, 0, 0, 0, i + 1, roll); m.add(t, { at: [-0.555 + i * 0.37, 0.28, 0.982], s: 0.62 }); }
  for (const x of [-0.745, 0.745]) m.box(x - 0.008, x + 0.008, 0.2, 0.7, 0.7, 1.26, PANE); m.box(-0.76, 0.76, 0.12, 0.6, 1.26, 1.3, WOOD, { r: 0.01 }); m.box(-0.74, 0.74, 0.56, 0.58, 1.245, 1.26, GLOW); if (lod < 2) for (const x of [-0.74, 0, 0.74]) m.tube([[x, 0.73, 0.7], [x, 0.58, 1.26]], 0.006, CHROME, { seg: 4 });
  m.box(0.3, 0.55, 0.26, 0.4, 1.3, 1.34, BLACK, { r: 0.008 }); m.box(0.32, 0.53, 0.3, 0.33, 1.36, 1.5, BLACK, { r: 0.008 }); for (let i = 0; i < 3; i++) m.box(-0.6 + i * 0.12, -0.52 + i * 0.12, 0.44, 0.45, 1.3, 1.38, CHINA); return m;
});
const wallBase = (m: KitMesh, h = 0.72): void => { backPanel(m, 1.2, 2.3, SOFT, h); m.box(-0.59, 0.59, 0.02, 0.4, 0.06, h, FIX, { r: 0.012, skip: '-y-z', step: 0.3 }); m.box(-0.6, 0.6, 0.012, 0.43, h, h + 0.035, WOOD, { r: 0.008 }); };

export const FOOD: Module[] = [
  counter('bread', 3), counter('cheese', 5), counter('fish', 9), counter('pastry', 11), counter('salad', 13),
  mod('wall-bread', 'wall', 1.2, 0.42, 2.3, lod => {
    // Slatted oak shelves tilted to the shop, loaves on every one, long breads standing in a basket.
    const m = new KitMesh(lod); wallBase(m); for (let r = 0; r < 4; r++) { const z = 0.98 + r * 0.33; for (let k = 0; k < (lod ? 1 : 4); k++) m.box(-0.58, 0.58, 0.04 + k * 0.075, (lod ? 0.33 : 0.1) + k * 0.075, z - 0.018, z, FIX, { skip: '-y' }); m.box(-0.58, 0.58, 0.33, 0.345, z - 0.02, z + 0.03, FIX, { r: 0.005 }); if (lod === 0) m.rect([0.58, 0.346, z - 0.018], [-1.16, 0, 0], [0, 0, 0.012], GLOW); const row = SHELVES[r], n = row.length; for (let i = 0; i < n; i++) for (let k = 0; k < (lod === 2 ? 1 : n === 2 ? 4 : 2); k++) m.add(bake(lod, row[i], 1), { at: [-0.58 + (i + 0.5) * 1.16 / n, n === 2 ? 0.3 - k * 0.075 : 0.24 - k * 0.15, z], yaw: Math.PI / 2 + ((i + k) % 3 - 1) * 0.05 }); }
    for (const [i, x] of [-0.38, 0, 0.38].entries()) { basket(m, x, 0.24, 0.755, 0.16, 0.12, 0.08); pile(m, (['seedRoll', 'whiteRoll', 'bun'] as const)[i], x, 0.24, 0.79, i, 1); } return m;
  }),
  mod('wall-cheese', 'wall', 1.2, 0.42, 2.3, lod => { const m = new KitMesh(lod); wallBase(m); for (let r = 0; r < 4; r++) { const z = 0.94 + r * 0.34; board(m, -0.58, 0.58, 0.02, 0.36, z, FIX, GLOW); const big = r % 2 === 0; for (let i = 0; i < (big ? 3 : 4); i++) { const n = big ? 3 : 4, x = -0.58 + (i + 0.5) * 1.16 / n, rr = big ? 0.165 : 0.125; wheel(m, x, 0.2, z, rr, i + r); wheel(m, x, 0.2, z + rr * 0.63, rr, i + r + (big ? 0 : 1), !big); } } for (let i = 0; i < 4; i++) wheel(m, -0.44 + i * 0.29, 0.22, 0.755, 0.11, i, true); return m; }),
  mod('wall-meat', 'wall', 1.2, 0.42, 2.3, lod => {
    // White tiles and a scrubbed block; a short rail with two sausages and a ham, the knives on their strip (David: the wall full of red was "a bit intense").
    const m = new KitMesh(lod); wallBase(m); m.rect([0.6, 0.014, 0.76], [-1.2, 0, 0], [0, 0, 1.54], CHINA, 0.3); if (lod === 0) { const grout = glossy('#dcdcd4'); for (let r = 1; r < 10; r++) m.rect([0.6, 0.0155, 0.756 + r * 0.154], [-1.2, 0, 0], [0, 0, 0.005], grout, 9); for (let i = 1; i < 8; i++) m.rect([0.6 - i * 0.15, 0.0155, 0.76], [-0.005, 0, 0], [0, 0, 1.54], grout, 9); }
    m.tube([[-0.5, 0.16, 2.04], [0.1, 0.16, 2.04]], 0.012, STEEL, { seg: 5, caps: true }); m.lathe(-0.38, 0.16, [[0.02, 1.5], [0.07, 1.58], [0.062, 1.72], [0.024, 1.86], [0.018, 1.98]], HAM); for (const [i, x] of [-0.16, 0].entries()) m.tube([[x, 0.16, 1.97], [x, 0.16, 1.62 + i * 0.05]], 0.03, SAUSAGE, { caps: true }); for (const x of [-0.38, -0.16, 0]) m.tube([[x, 0.16, 2.04], [x, 0.16, 1.96]], 0.004, STEEL, { seg: 3 });
    m.box(0.18, 0.56, 0.014, 0.035, 1.62, 1.66, WOOD, { r: 0.004 }); if (lod < 2) for (let i = 0; i < 4; i++) { const x = 0.23 + i * 0.09, l = 0.2 - i * 0.025; m.box(x - 0.012, x + 0.012, 0.036, 0.056, 1.64, 1.75, BLACK, { r: 0.005 }); m.box(x - 0.017, x + 0.013, 0.04, 0.045, 1.64 - l, 1.64, STEEL); }
    m.box(-0.45, 0.02, 0.08, 0.38, 0.755, 0.8, WOOD, { r: 0.01 }); m.box(-0.3, -0.1, 0.16, 0.3, 0.8, 0.87, MEAT[0], { r: 0.03 }); m.box(0.16, 0.46, 0.1, 0.34, 0.755, 0.79, STEEL, { r: 0.006 }); m.box(0.22, 0.4, 0.14, 0.3, 0.79, 0.98, STEEL, { r: 0.02 }); return m;
  }),
  mod('coldcase-meat', 'floor', 2.5, 0.85, 1.35, lod => {
    // The butcher's cold case: white enamel, a lit well under bent glass, two rows of steel trays with a strip of parsley between.
    const m = new KitMesh(lod), roll = dice(21), W = 1.25; m.box(-W, W, 0.08, 0.76, 0.1, 0.7, CHINA, { r: 0.02, skip: '-z', step: 0.3 }); m.box(-W + 0.05, W - 0.05, 0.12, 0.7, 0, 0.1, DARK); m.box(-W, W, 0.755, 0.77, 0.56, 0.62, ACC, { r: 0.004, skip: '-y' }); m.box(-W, W, 0.1, 0.8, 0.7, 0.74, STEEL, { r: 0.008 });
    for (let i = 0; i < 6; i++) { const t = new KitMesh(lod); t.box(-0.18, 0.18, 0.0, 0.42, 0, 0.018, STEEL, { r: 0.004 }); tray(t, 'meat', 0, 0.0, 0.018, i, roll); m.add(t, { at: [-1.03 + i * 0.412, 0.34, 0.76], tilt: 0.12 }); if (lod < 2) m.box(-1.07 + i * 0.412, -0.99 + i * 0.412, 0.772, 0.777, 0.79, 0.84, CHINA); }
    if (lod < 2) for (let i = 1; i < 6; i++) for (let k = 0; k < (lod ? 3 : 7); k++) m.ball(-1.236 + i * 0.412, 0.36 + k * (lod ? 0.14 : 0.06), 0.785, 0.022, LEAF, { sz: 0.8 });
    m.box(-W, W, 0.1, 0.46, 1.24, 1.28, CHINA, { r: 0.012, step: 0.3 }); m.box(-W + 0.04, W - 0.04, 0.4, 0.44, 1.225, 1.24, GLOW); for (const x of [-W + 0.01, W - 0.01]) m.box(x - 0.008, x + 0.008, 0.12, 0.74, 0.74, 1.24, PANE); if (lod < 2) for (const x of [-W + 0.01, 0, W - 0.01]) m.tube([[x, 0.79, 0.74], [x, 0.74, 1.0], [x, 0.46, 1.25]], 0.007, CHROME, { seg: 4 });
    m.box(0.5, 0.86, 0.16, 0.42, 1.28, 1.36, STEEL, { r: 0.01 }); m.box(0.54, 0.82, 0.18, 0.4, 1.36, 1.375, CHROME, { r: 0.004 }); m.box(-0.9, -0.62, 0.22, 0.25, 1.3, 1.5, BLACK, { r: 0.01 }); return m;
  }),
  mod('wall-fish', 'wall', 1.2, 0.42, 2.3, lod => {
    const m = new KitMesh(lod); wallBase(m); m.rect([0.6, 0.014, 0.76], [-1.2, 0, 0], [0, 0, 1.54], CHINA, 0.3); if (lod < 2) for (let r = 0; r < 4; r++) for (let i = 0; i < 8; i++) if ((r + i) % 2) m.rect([0.592 - i * 0.15, 0.016, 0.79 + r * 0.15], [-0.142, 0, 0], [0, 0, 0.142], ACC, 9);
    m.tube([-1, -0.5, 0, 0.5, 0.8].map(t => [t * 0.36, 0.06, 1.8] as [number, number, number]), [0.03, 0.11, 0.13, 0.06, 0.025], ACC2, { caps: true, flat: 0.5 }); m.box(0.28, 0.42, 0.04, 0.07, 1.7, 1.9, ACC2, { r: 0.012 }); m.ball(-0.27, 0.115, 1.83, 0.018, BLACK); for (const [i, x] of [-0.42, 0.42].entries()) { const k = 14, ring = (r: number) => Array.from({ length: k + 1 }, (_, q) => [x + Math.cos(q / k * Math.PI * 2) * r, 0.07, 1.55 + Math.sin(q / k * Math.PI * 2) * r] as [number, number, number]); if (!i) m.tube(ring(0.13), 0.032, CHINA, { seg: 5 }); else m.ball(x, 0.08, 1.55, 0.09, glossy('#e8702e')); }
    for (let i = 0; i < 6; i++) { const x = -0.48 + i * 0.19; m.lathe(x, 0.22, [[0.045, 0.755], [0.048, 0.87], [0.03, 0.9]], g(i, { gloss: true })); } return m;
  }),
  mod('wall-choc', 'wall', 1.2, 0.42, 2.3, lod => {
    // A chocolatier's wall: three shelves with air between ribboned boxes, a jar or two, one tall stand of bars.
    const m = new KitMesh(lod); wallBase(m); const box = (x: number, z: number, w: number, h: number, c: Paint, r: Paint): void => { m.box(x - w / 2, x + w / 2, 0.06, 0.06 + Math.min(0.2, w), z, z + h, c, { r: 0.004, skip: '-y-z' }); if (lod < 2) { m.box(x - 0.011, x + 0.011, 0.058, 0.063 + Math.min(0.2, w), z, z + h + 0.003, r, { skip: '-y-z' }); m.ball(x - 0.018, 0.16, z + h + 0.01, 0.018, r, { sz: 0.6 }); m.ball(x + 0.018, 0.16, z + h + 0.01, 0.018, r, { sz: 0.6 }); } };
    for (let r = 0; r < 3; r++) { const z = 1.04 + r * 0.42; board(m, -0.58, 0.58, 0.02, 0.28, z, FIX, GLOW); if (r === 1) { for (const [i, x] of [-0.4, -0.2, 0.36].entries()) { m.lathe(x, 0.15, [[0.055, z], [0.06, z + 0.13], [0.05, z + 0.15]], [paint('#5a3524'), CHINA, paint('#7a4a2e')][i], { seg: [12, 7, 5][lod] }); m.lathe(x, 0.15, [[0.052, z + 0.15], [0.052, z + 0.175]], WOOD, { seg: [12, 7, 5][lod] }); } } else { box(-0.36, z, 0.26, 0.08, r ? ACC : g(3), r ? CHINA : ACC); if (!r) box(-0.35, z + 0.083, 0.18, 0.07, ACC, CHINA); box(0.12, z, 0.16, 0.16, r ? g(3) : ACC2, r ? ACC : CHINA); if (r) box(0.42, z, 0.16, 0.07, ACC2, CHINA); } }
    for (let i = 0; i < 5; i++) m.box(-0.42 + i * 0.09, -0.35 + i * 0.09, 0.2, 0.22, 0.755, 0.9, [paint('#5a3524'), ACC, CHINA, ACC2, paint('#5a3524')][i], { r: 0.003 }); return m;
  }),
  mod('wall-jars', 'wall', 1.2, 0.42, 2.3, lod => { const m = new KitMesh(lod), roll = dice(6); wallBase(m); for (let r = 0; r < 5; r++) { const z = 0.93 + r * 0.28; board(m, -0.58, 0.58, 0.02, 0.26, z, FIX, GLOW); for (let i = 0; i < 8; i++) { const x = -0.505 + i * 0.144, c = g((r * 3 + (i >> 1)) % 8, { gloss: true }), h = 0.12 + ((i >> 1) + r) % 3 * 0.03; if ((r + (i >> 2)) % 3 === 2) { m.box(x - 0.055, x + 0.055, 0.06, 0.2, z, z + h + 0.03, c, { r: 0.008, skip: '-y' }); if (lod === 0) m.rect([x + 0.035, 0.202, z + 0.05], [-0.07, 0, 0], [0, 0, 0.06], CHINA, 9); } else { m.lathe(x, 0.14, [[0.05, z], [0.054, z + h * 0.85], [0.04, z + h * 0.92]], c, { seg: [9, 6, 4][lod] }); if (lod < 2) { m.lathe(x, 0.14, [[0.045, z + h * 0.9], [0.045, z + h * 1.08]], [WOOD, ACC, DARK][(i >> 1) % 3], { seg: lod ? 6 : 9 }); if (!lod) m.lathe(x, 0.14, [[0.0545, z + h * 0.25], [0.0555, z + h * 0.65]], CHINA, { cap0: false, cap1: false, seg: 9 }); } } } } for (let i = 0; i < 3; i++) m.box(-0.5 + i * 0.36, -0.24 + i * 0.36, 0.1, 0.36, 0.755, 0.86, g(i + 4), { r: 0.012 }); void roll; return m; }),
  // At the glass: baskets on a stepped wooden stand.
  ...(['bread', 'cheese', 'pastry'] as const).map((k, n) => mod(`window-${k}`, 'window', 1.6, 0.6, 1, lod => {
    const m = new KitMesh(lod), roll = dice(30 + n); m.box(-0.78, 0.78, 0.02, 0.3, 0, 0.34, FIX, { r: 0.01, skip: '-z', step: 0.3 }); m.box(-0.78, 0.78, 0.3, 0.58, 0, 0.12, FIX, { r: 0.01, skip: '-z', step: 0.3 });
    // A linen runner over each step, so that brown bread does not lie on brown wood, and a price card at each basket.
    if (k === 'bread') for (const [y0, y1, z] of [[0.03, 0.303, 0.34], [0.31, 0.583, 0.12]] as const) { m.box(-0.75, 0.75, y0, y1, z, z + 0.006, LINEN, { skip: '-y-z' }); m.box(-0.75, 0.75, y1 - 0.002, y1 + 0.003, z - 0.05, z + 0.006, LINEN, { skip: '-y' }); if (lod < 2) for (let i = 0; i < (z > 0.2 ? 4 : 3); i++) m.box((z > 0.2 ? -0.58 + i * 0.387 : (i - 1) * 0.52) - 0.035, (z > 0.2 ? -0.58 + i * 0.387 : (i - 1) * 0.52) + 0.035, y1 + 0.004, y1 + 0.009, z - 0.042, z - 0.002, CHALK, { skip: '-y' }); }
    for (const [y, z] of [[0.16, 0.34], [0.44, 0.12]] as const) for (let i = 0; i < 4; i++) { const x = -0.58 + i * 0.387; if (k === 'cheese') { wheel(m, x, y, z, 0.14, i + (z > 0.2 ? 0 : 2), false); wheel(m, x + 0.01, y, z + 0.09, 0.13, i + 1, i % 2 === 0); continue; }
      if (k === 'pastry') { m.lathe(x, y, [[0.05, z], [0.012, z + 0.02], [0.012, z + 0.1], [0.15, z + 0.12], [0.15, z + 0.13]], CHINA, { seg: [14, 8, 5][lod] }); const t = new KitMesh(lod); tray(t, 'pastry', 0, 0, 0, i + (z > 0.2 ? 0 : 1), roll); m.add(t, { at: [x, y - 0.12, z + 0.13], s: 0.62 }); continue; }
      const kind = BASKETS[i + (z > 0.2 ? 0 : 4)]; if (!kind) continue; const front = z < 0.2, bx = front ? (i - 1) * 0.52 : x; basket(m, bx, y, z, kind === 'baguette' ? 0.27 : 0.18, 0.125, 0.09);
      if (kind === 'tinWhite') { m.add(bake(lod, kind), { at: [x - 0.072, y - 0.005, z + 0.06], yaw: 0.05, s: 0.92 }); m.add(cutTin(lod), { at: [x + 0.072, y - 0.005, z + 0.06], yaw: -0.06, s: 0.92 }); } else pile(m, kind, bx, y, z + 0.045, i); } return m;
  })),
  mod('plant', 'floor', 0.7, 0.7, 1.3, lod => new KitMesh(lod).add(plant(lod, 1.3, WHITE, dice(4)), { at: [0, 0.35, 0] })),
];

