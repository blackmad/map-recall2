/**
 * What a food shop puts at the glass, so that a rider can say what it sells: hams on a rail, fish on ice, a cut cheese beside
 * the oil and the pasta, wine in its cases, nuts in their bins. All of them had one window of plain coloured jars, which
 * nobody could name (David 2026-12-23: "what is in the front of the rum baba window?").
 */
import { ACC, ACC2, backPanel, FIX, g, GLOW, SOFT, type Module } from '../common.js';
import { dice, KitMesh, paint, type Paint, type V3 } from '../mesh.js';
import { BLACK, board, CHROME, DARK, heap, sweetJar } from '../pieces.js';

const mod = (id: string, at: Module['at'], w: number, d: number, h: number, build: Module['build'], trade: 'larder' | 'nuts' = 'larder'): Module => ({ id: `${trade}-${id}`, trade, w, d, h, at, build });
const gl = (c: string): Paint => paint(c, { gloss: true });
const CHINA = gl('#f7f4ec'), STEEL = gl('#b9bec0'), LABEL = paint('#f6efdd'), TWINE = paint('#e6d8b8'), BONE = paint('#f0e6d2'), OAK = paint('#b98a4e'), OAK_DARK = paint('#9a6f3c'), LEAF = paint('#4f8f45'), LEMON = gl('#f2cf3a'), GOLD = gl('#c79a45');
const HAM = ['#9c4a34', '#b4583c', '#8a3c2c'].map(gl), SALAMI = ['#8f2f28', '#a8402f', '#74261f'].map(gl), CUT = gl('#c8574a'), FAT = paint('#f3ddcf'), ICE = ['#e4f0f4', '#cfe2ea', '#f4f9fa'].map(gl);
/** What each bin holds: almonds, pistachios, cashews, apricots, hazelnuts, cranberries, walnuts, raisins. */
const NUTS = [['#a8683a', '#8f5630', '#b97a48'], ['#a8b465', '#c8b88a', '#8f9f4e'], ['#ecd9ae', '#e0c892', '#f3e4c2'], ['#e8923a', '#d97e2c', '#f0a850'], ['#8a5230', '#a06a3c', '#75431f'], ['#a8283a', '#8c1f30', '#bf3a48'], ['#c09460', '#a87c4a', '#d2ac78'], ['#4a2c2a', '#5e3a34', '#38201f']].map(p => p.map(gl));

/** Something hung by its string from (x, y, top): a leg of ham, a salami, a string of sausages. */
function hanging(m: KitMesh, kind: 'ham' | 'salami' | 'links', x: number, y: number, top: number, i: number): void {
  if (m.lod < 2) m.tube([[x, y, top], [x, y, top - 0.08]], 0.006, TWINE, { seg: 3 });
  const z = top - 0.07;
  if (kind === 'ham') { m.lathe(x, y, [[0.012, z - 0.5], [0.075, z - 0.47], [0.115, z - 0.36], [0.105, z - 0.24], [0.055, z - 0.12], [0.032, z - 0.05], [0.036, z]], HAM[i % 3], { seg: [14, 8, 5][m.lod] }); if (m.lod === 0) { for (const k of [0.4, 0.26]) m.lathe(x, y, [[0.114 - (k < 0.3 ? 0.006 : 0), z - k - 0.006], [0.114 - (k < 0.3 ? 0.006 : 0), z - k + 0.006]], TWINE, { seg: 14 }); m.box(x - 0.035, x + 0.035, y + 0.09, y + 0.118, z - 0.36, z - 0.24, LABEL, { r: 0.004 }); } return; }
  if (kind === 'salami') { m.tube([[x, y, z], [x, y, z - 0.03], [x, y, z - 0.38], [x, y, z - 0.42]], [0.012, 0.043, 0.043, 0.012], SALAMI[i % 3], { caps: true, seg: [10, 7, 4][m.lod] }); if (m.lod === 0) for (let k = 0; k < 5; k++) m.lathe(x, y, [[0.0445, z - 0.07 - k * 0.07], [0.0445, z - 0.062 - k * 0.07]], TWINE, { seg: 10 }); return; }
  for (let k = 0, n = m.lod === 2 ? 2 : 5; k < n; k++) m.ball(x, y, z - 0.05 - k * 0.42 / n, m.lod === 2 ? 0.07 : 0.036, SALAMI[1], { sz: 1.45 });
}
/** A whole fish lying along x, its nose to -x (or +x), belly pale. */
function fish(m: KitMesh, x: number, y: number, z: number, l: number, back: Paint, belly: Paint, dir = 1): void {
  const p = (t: number, dy = 0, dz = 0): V3 => [x + dir * t * l, y + dy, z + dz], r = l * 0.13;
  m.tube([p(-0.5), p(-0.4), p(-0.12), p(0.2), p(0.4)], [r * 0.2, r * 0.75, r, r * 0.62, r * 0.22], back, { caps: true, flat: 0.8 });
  if (m.lod < 2) { m.tube([p(-0.42, r * 0.3, -r * 0.1), p(-0.1, r * 0.4, -r * 0.1), p(0.2, r * 0.25, -r * 0.05)], [r * 0.4, r * 0.75, r * 0.4], belly, { caps: true, flat: 0.8 }); m.box(...((a: number, b: number): [number, number] => [Math.min(a, b), Math.max(a, b)])(x + dir * 0.02 * l, x + dir * 0.2 * l), y - r * 1.25, y - r * 0.7, z, z + 0.008, back); }
  m.loft([[p(0.37, -r * 0.2, 0.004), p(0.37, r * 0.2, 0.004)], [p(0.52, -r * 0.95, 0.012), p(0.52, r * 0.95, 0.012)]], back, { open: true }); m.loft([[p(0.52, -r * 0.95, 0.012), p(0.52, r * 0.95, 0.012)], [p(0.37, -r * 0.2, 0.004), p(0.37, r * 0.2, 0.004)]], back, { open: true });
  if (m.lod === 0) { m.ball(x - dir * 0.41 * l, y + r * 0.45, z + r * 0.42, r * 0.17, CHINA); m.ball(x - dir * 0.413 * l, y + r * 0.52, z + r * 0.5, r * 0.1, BLACK); }
}
const GLASS = ['#24402c', '#3b1f26', '#5a6a34', '#e2d08a'].map(gl);
/** A wine bottle standing: shoulders, a foil neck, a label to the street. */
function bottle(m: KitMesh, x: number, y: number, z: number, i: number, s = 1): void {
  const c = GLASS[i % 4], foil = [gl('#8a2434'), GOLD, gl('#2a2a2e'), gl('#e8e0cc')][(i >> 1) % 4];
  m.lathe(x, y, [[0.036, 0], [0.038, 0.19], [0.014, 0.235], [0.0145, 0.236], [0.0145, 0.305]].map(([r, h]) => [r * s, z + h * s] as const), k => (k >= 3 ? foil : c), { seg: [12, 7, 4][m.lod] });
  if (m.lod < 2) m.lathe(x, y, [[0.0388 * s, z + 0.06 * s], [0.0388 * s, z + 0.15 * s]], i % 3 ? LABEL : ACC, { seg: [12, 7, 4][m.lod], cap1: false });
}
/** An open box of slats, its front lower than its back, the goods heaped in it. */
function bin(m: KitMesh, x0: number, x1: number, y0: number, y1: number, z: number, front: number, back: number, fill: Paint[], roll: () => number, r = 0.017): void {
  m.box(x0, x1, y1 - 0.016, y1, z, z + front, OAK, { r: 0.004 }); m.box(x0, x1, y0, y0 + 0.016, z, z + back, OAK_DARK); for (const x of [x0, x1 - 0.014]) m.box(x, x + 0.014, y0, y1, z, z + front, OAK);
  heap(m, x0 + 0.014, x1 - 0.014, y0 + 0.016, y1 - 0.016, z + front - 0.006, z + back - 0.01, fill, roll, r);
  if (m.lod === 0) m.rect([(x0 + x1) / 2 + 0.045, y1 + 0.002, z + front * 0.25], [-0.09, 0, 0], [0, 0, front * 0.5], LABEL, 9);
}

export const LARDER: Module[] = [
  mod('window-meat', 'window', 1.6, 0.6, 1.4, lod => {
    const m = new KitMesh(lod); for (const x of [-0.74, 0.74]) m.tube([[x, 0.2, 0], [x, 0.2, 1.36]], 0.014, STEEL, { seg: 5 }); m.tube([[-0.76, 0.2, 1.34], [0.76, 0.2, 1.34]], 0.014, STEEL, { seg: 5, caps: true });
    for (const [i, k] of (['ham', 'salami', 'links', 'salami', 'ham', 'links', 'salami', 'ham'] as const).entries()) hanging(m, k, -0.63 + i * 0.18, 0.2, 1.33, i);
    // A marble slab with the cuts: chops with their rim of fat, a tied roast, parsley between.
    m.box(-0.78, 0.78, 0.04, 0.58, 0, 0.14, CHINA, { r: 0.012, skip: '-z', step: 0.3 });
    for (let i = 0; i < 4; i++) { const x = -0.57 + i * 0.38; if (i % 2) { m.tube([[x - 0.13, 0.34, 0.225], [x - 0.1, 0.34, 0.225], [x + 0.1, 0.34, 0.225], [x + 0.13, 0.34, 0.225]], [0.045, 0.08, 0.08, 0.045], CUT, { caps: true, seg: [12, 7, 5][lod] }); if (lod < 2) for (const k of [-0.07, 0, 0.07]) m.tube([[x + k - 0.005, 0.34, 0.225], [x + k + 0.005, 0.34, 0.225]], 0.0835, TWINE, { seg: [12, 7, 5][lod] }); } else for (let k = 0; k < (lod === 2 ? 1 : 3); k++) { const y = 0.2 + k * 0.13; m.box(x - 0.13, x + 0.13, y, y + 0.1, 0.14 + k * 0.004, 0.185, CUT, { r: lod ? 0 : 0.016 }); if (lod < 2) { m.box(x - 0.132, x + 0.132, y - 0.004, y + 0.022, 0.142, 0.188, FAT, { r: lod ? 0 : 0.01 }); if (!lod) m.ball(x + 0.07, y + 0.06, 0.186, 0.018, BONE, { sz: 0.3 }); } } }
    if (lod < 2) for (const x of [-0.38, 0, 0.38]) for (let k = 0; k < 6; k++) m.ball(x + (k % 2) * 0.02 - 0.01, 0.16 + k * 0.075, 0.165, 0.03, LEAF, { sz: 0.8 }); return m;
  }),
  mod('window-fish', 'window', 1.6, 0.6, 0.6, lod => {
    // A steel tray of crushed ice sloping to the street, the catch laid across it.
    const m = new KitMesh(lod), roll = dice(71), at = (y: number): number => 0.42 - (y - 0.04) * 0.5; m.box(-0.79, 0.79, 0.02, 0.6, 0, 0.12, STEEL, { r: 0.01, skip: '-z', step: 0.3 }); m.box(-0.79, 0.79, 0.02, 0.05, 0.1, 0.45, STEEL); m.loft([[[-0.78, 0.6, 0.1], [-0.78, 0.6, 0.16], [-0.78, 0.04, 0.42]], [[0.78, 0.6, 0.1], [0.78, 0.6, 0.16], [0.78, 0.04, 0.42]]].map(r => r as V3[]), ICE[1], { open: true });
    for (let k = 0; k < [150, 40, 8][lod]; k++) { const y = 0.06 + roll() * 0.51; m.ball(-0.76 + roll() * 1.52, y, at(y) + 0.004, [0.016, 0.026, 0.06][lod], ICE[k % 3], { sx: 1.3, sz: 0.7 }); } for (const s of [-1, 1]) m.box(s * 0.785 - 0.008, s * 0.785 + 0.008, 0.03, 0.6, 0.1, 0.2, STEEL);
    const SILVER = gl('#7f95a3'), PALE = gl('#dfe7e8'), RED = gl('#d8604a'), PINK = gl('#f3c4b2'), SALMON = gl('#f0825a');
    for (const [x, y, l, c, b, d] of [[-0.5, 0.13, 0.46, SILVER, PALE, 1], [0.02, 0.12, 0.46, RED, PINK, 1], [0.53, 0.13, 0.44, gl('#5f7a72'), PALE, 1], [-0.52, 0.27, 0.42, gl('#8fa3ad'), PALE, -1], [0.5, 0.28, 0.44, SILVER, PALE, -1]] as const) fish(m, x, y, at(y) + 0.055, l * 1.1, c, b, d);
    // A side of salmon on its board, prawns, a crab, lemons.
    for (let k = 0; k < (lod === 2 ? 1 : 4); k++) { m.box(-0.2 + k * 0.1, -0.11 + k * 0.1 + (lod === 2 ? 0.3 : 0), 0.22, 0.38, at(0.3) + 0.0, at(0.3) + 0.07, SALMON, { r: lod ? 0 : 0.014 }); if (!lod) for (const q of [0.03, 0.06]) m.box(-0.2 + k * 0.1 + q, -0.196 + k * 0.1 + q, 0.225, 0.383, at(0.3) + 0.068, at(0.3) + 0.0715, PINK); }
    if (lod < 2) for (let k = 0; k < (lod ? 5 : 14); k++) { const x = -0.68 + (k % 7) * 0.055 * (lod ? 1.6 : 1), y = 0.42 + (k > 6 ? 0.08 : 0); m.tube([[x, y - 0.03, at(y) + 0.05], [x + 0.025, y, at(y) + 0.062], [x + 0.012, y + 0.035, at(y) + 0.04]], [0.016, 0.014, 0.005], SALMON, { caps: true }); }
    const cx = 0.0, cy = 0.48, cz = at(cy) + 0.06, CRAB = gl('#c8432c'); m.ball(cx, cy, cz, 0.085, CRAB, { sy: 0.7, sz: 0.45 }); if (lod < 2) for (const s of [-1, 1]) { for (let k = 0; k < 3; k++) m.tube([[cx + s * 0.07, cy - 0.02 + k * 0.02, cz], [cx + s * 0.13, cy - 0.04 + k * 0.035, cz + 0.02], [cx + s * 0.16, cy - 0.05 + k * 0.05, cz - 0.03]], [0.012, 0.01, 0.005], CRAB); m.tube([[cx + s * 0.06, cy + 0.03, cz], [cx + s * 0.13, cy + 0.07, cz + 0.01]], [0.014, 0.016], CRAB); m.ball(cx + s * 0.145, cy + 0.085, cz + 0.01, 0.032, CRAB, { sx: 1.2, sz: 0.7 }); }
    for (const [i, x] of [0.3, 0.38, 0.46, 0.62, 0.7].entries()) { const y = i % 2 ? 0.5 : 0.43; m.ball(x, y, at(y) + 0.055, 0.04, LEMON, { sx: 1.2 }); } if (lod < 2) for (const x of [-0.24, 0.22, 0.54]) for (let k = 0; k < 5; k++) m.ball(x + (k % 2) * 0.03, 0.4 + k * 0.035, at(0.4 + k * 0.035) + 0.045, 0.026, LEAF); return m;
  }),
  mod('window-deli', 'window', 1.6, 0.6, 0.95, lod => {
    const m = new KitMesh(lod), seg = [18, 9, 6][lod], RIND = gl('#d9a53a'), PASTE = gl('#f3d98a'), OIL = gl('#8a9a2c');
    m.box(-0.78, 0.78, 0.02, 0.28, 0, 0.3, FIX, { r: 0.01, skip: '-z', step: 0.3 }); m.box(-0.78, 0.78, 0.28, 0.58, 0, 0.1, FIX, { r: 0.01, skip: '-z', step: 0.3 });
    // The leg on its stand, half carved, over the back step.
    m.box(-0.76, -0.2, 0.08, 0.24, 0.3, 0.33, OAK_DARK, { r: 0.006 }); m.tube([[-0.28, 0.16, 0.33], [-0.28, 0.16, 0.6]], 0.012, BLACK, { seg: 5 });
    m.tube([[-0.74, 0.16, 0.44], [-0.68, 0.16, 0.44], [-0.55, 0.16, 0.48], [-0.4, 0.16, 0.56], [-0.28, 0.16, 0.62], [-0.18, 0.16, 0.67]], [0.05, 0.095, 0.11, 0.07, 0.034, 0.03], HAM[1], { caps: true, seg: [14, 8, 5][lod] }); m.box(-0.2, -0.13, 0.13, 0.19, 0.65, 0.7, BLACK, { r: 0.008 }); m.ball(-0.58, 0.225, 0.5, 0.09, CUT, { sy: 0.55, sz: 0.85 }); if (lod < 2) m.ball(-0.585, 0.262, 0.5, 0.03, BONE, { sy: 0.4 });
    // Oil, then pasta in its bags, on the back step.
    for (let i = 0; i < 4; i++) { const x = -0.06 + i * 0.1; m.lathe(x, 0.15, [[0.034, 0.3], [0.036, 0.5], [0.012, 0.56], [0.0125, 0.561], [0.0125, 0.62]], k => (k >= 3 ? GOLD : i % 2 ? OIL : gl('#d8b43a')), { seg: [10, 7, 4][lod] }); if (lod < 2) m.lathe(x, 0.15, [[0.0368, 0.36], [0.0368, 0.45]], LABEL, { seg: [10, 7, 4][lod], cap1: false }); }
    for (let i = 0; i < 3; i++) { const x = 0.42 + i * 0.135; m.box(x - 0.058, x + 0.058, 0.09, 0.19, 0.3, 0.52, gl(['#e8c060', '#d86a4a', '#eac878'][i]), { r: 0.018 }); if (lod < 2) { m.box(x - 0.045, x + 0.045, 0.188, 0.1925, 0.35, 0.44, [ACC, CHINA, ACC2][i]); m.box(x - 0.056, x + 0.056, 0.13, 0.15, 0.51, 0.565, [ACC, ACC2, ACC][i]); } }
    // In front: the big cheese with a quarter out, tomatoes, olives, bread.
    const cx = -0.02, cy = 0.42; for (let k = 0, n = lod === 2 ? 3 : 9; k < n; k++) { const q = Math.PI * 1.5 / n, a = Math.PI * 0.75 + k * q, b = a + q, R = 0.15, P = (t: number, r: number, z: number): V3 => [cx + Math.cos(t) * r, cy + Math.sin(t) * r, z]; m.loft([[P(a, R, 0.1), P(b, R, 0.1)], [P(a, R, 0.27), P(b, R, 0.27)]], RIND, { open: true }).loft([[P(a, R, 0.27), P(b, R, 0.27)], [P(a, 0.001, 0.27), P(b, 0.001, 0.27)]], RIND, { open: true }); }
    for (const [t, s] of [[Math.PI * 0.75, 1], [Math.PI * 0.25, -1]] as const) { const e: V3 = [cx + Math.cos(t) * 0.15, cy + Math.sin(t) * 0.15, 0.1], c: V3 = [cx, cy, 0.1], [a, b] = s > 0 ? [c, e] : [e, c]; for (const [u, v] of [[a, b], [b, a]]) m.loft([[u, v], [[u[0], u[1], 0.27], [v[0], v[1], 0.27]]], PASTE, { open: true }); }
    m.lathe(-0.6, 0.43, [[0.09, 0.1], [0.13, 0.19], [0.122, 0.19], [0.09, 0.15]], OAK, { seg, cap1: false }); for (let k = 0; k < (lod === 2 ? 2 : 5); k++) m.tube([[-0.66 + k * 0.03, 0.4 + (k % 3) * 0.03, 0.15], [-0.67 + k * 0.035, 0.41 + (k % 3) * 0.03, 0.42 + (k % 2) * 0.05]], [0.03, 0.026], paint(['#c9853f', '#b8742e'][k % 2]), { caps: true });
    for (const [i, x] of [-0.36, 0.3, 0.55].entries()) { m.lathe(x, 0.43, [[0.05, 0.1], [0.11, 0.15], [0.105, 0.155]], CHINA, { seg, cap1: false }); const c = [gl('#6f8a34'), gl('#d43a2a'), gl('#3a2a3a')][i], r = i === 1 ? 0.036 : 0.021; m.lathe(x, 0.43, [[0.1, 0.145], [0.02, 0.17]], c, { seg }); if (lod < 2) for (let k = 0, n = i === 1 ? 7 : lod ? 6 : 18; k < n; k++) { const a = k * 2.4, q = Math.sqrt((k + 0.4) / n) * 0.082; m.ball(x + Math.cos(a) * q, 0.43 + Math.sin(a) * q, 0.182 - q * 0.2, r, c); } }
    return m;
  }),
  mod('window-wine', 'window', 1.6, 0.6, 0.95, lod => {
    // A barrel with the week's bottles, cases beside it: one with its bottles lying in straw, one with them standing.
    const m = new KitMesh(lod), rows = lod === 0 ? 8 : 3, seg = [20, 10, 6][lod]; m.lathe(0, 0.3, Array.from({ length: rows + 1 }, (_, j) => [0.2 * (0.86 + 0.16 * Math.sin(j / rows * Math.PI)), 0.44 * j / rows] as const), (_, k) => (k % 2 ? OAK : OAK_DARK), { seg }); for (const t of [0.12, 0.3, 0.7, 0.88]) m.lathe(0, 0.3, [[0.203 * (0.86 + 0.16 * Math.sin(t * Math.PI)), 0.44 * t - 0.012], [0.203 * (0.86 + 0.16 * Math.sin(t * Math.PI)), 0.44 * t + 0.012]], DARK, { seg, cap1: false });
    bottle(m, -0.07, 0.24, 0.44, 0, 1.25); bottle(m, 0.075, 0.25, 0.44, 5, 1.25); bottle(m, 0.0, 0.36, 0.44, 3, 1.15);
    for (const s of [-1, 1]) { const x = s * 0.53, standing = s > 0; m.box(x - 0.23, x + 0.23, 0.08, 0.1, 0, standing ? 0.3 : 0.36, OAK_DARK); for (const e of [-1, 1]) m.box(x + e * 0.222 - 0.01, x + e * 0.222 + 0.01, 0.08, 0.5, 0, 0.3, OAK, { r: lod ? 0 : 0.003 }); m.box(x - 0.23, x + 0.23, 0.08, 0.5, 0, 0.05, OAK_DARK);
      if (standing) { m.box(x - 0.232, x + 0.232, 0.49, 0.508, 0, 0.24, OAK, { r: 0.004 }); if (lod < 2) { m.box(x - 0.1, x + 0.1, 0.508, 0.511, 0.07, 0.17, ACC); m.box(x - 0.2, x + 0.2, 0.508, 0.5105, 0.2, 0.208, OAK_DARK); } for (let i = 0; i < (lod === 2 ? 4 : 8); i++) bottle(m, x - 0.16 + (i % 4) * 0.107, i > 3 ? 0.4 : 0.22, 0.12 + (i > 3 ? 0 : 0.05), i * 3 + 1, 1.2); continue; }
      // Lying with their ends to the street.
      m.box(x - 0.21, x + 0.21, 0.1, 0.46, 0.05, 0.07, paint('#e2c67a')); for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - (r % 2); i++) { const bx = x - 0.156 + i * 0.104 + (r % 2) * 0.052, bz = 0.115 + r * 0.088, c = GLASS[(i + r * 2) % 3]; m.tube([[bx, 0.14, bz], [bx, 0.42, bz]], 0.046, c, { caps: true, seg: [12, 7, 4][lod] }); if (lod < 2) { m.tube([[bx, 0.42, bz], [bx, 0.46, bz], [bx, 0.53, bz]], [0.04, 0.018, 0.017], [gl('#8a2434'), GOLD, gl('#8a2434')][(i + r) % 3], { caps: true }); } } }
    // Glasses poured for tasting, a bunch of grapes.
    if (lod < 2) for (const [i, x] of [-0.16, 0.17].entries()) { m.lathe(x, 0.52, [[0.04, 0], [0.006, 0.012], [0.006, 0.11], [0.036, 0.15], [0.043, 0.19]], CHROME, { seg: [12, 7, 5][lod], cap1: false }); m.lathe(x, 0.52, [[0.03, 0.142], [0.0405, 0.18], [0.001, 0.181]], gl(i ? '#e8cf78' : '#7a1f30'), { seg: [12, 7, 5][lod] }); }
    for (let k = 0; k < (lod === 2 ? 3 : 14); k++) m.ball(-0.02 + ((k * 5) % 4 - 1.5) * 0.028, 0.53 + (k % 3 - 1) * 0.02, 0.03 + Math.floor(k / 5) * 0.03, lod === 2 ? 0.045 : 0.021, gl(k % 3 ? '#4a2250' : '#5e2f66')); return m;
  }),
  mod('window', 'window', 1.6, 0.6, 0.85, lod => {
    // Bins heaped to the brim at the glass, tall jars of the same behind them.
    const m = new KitMesh(lod), roll = dice(83); m.box(-0.78, 0.78, 0.02, 0.24, 0, 0.34, FIX, { r: 0.01, skip: '-z', step: 0.3 });
    for (let i = 0; i < 6; i++) sweetJar(m, -0.65 + i * 0.26, 0.13, 0.34, 0.088, i % 2 ? 0.27 : 0.33, NUTS[(i * 3 + 4) % 8], i % 2 ? ACC : OAK, roll);
    for (let i = 0; i < 4; i++) { const x = -0.78 + i * 0.39; bin(m, x + 0.006, x + 0.384, 0.25, 0.59, 0, 0.14, 0.28, NUTS[i], roll); if (i % 2) { m.box(x + 0.13, x + 0.23, 0.38, 0.48, 0.225, 0.262, STEEL, { r: 0.012 }); m.tube([[x + 0.18, 0.48, 0.25], [x + 0.18, 0.56, 0.29]], 0.012, OAK_DARK, { caps: true }); } } return m;
  }, 'nuts'),
  mod('wall', 'wall', 1.2, 0.46, 2.3, lod => {
    // Three tiers of open bins, jars along the top, a cupboard under.
    const m = new KitMesh(lod), roll = dice(89); backPanel(m, 1.2, 2.3, SOFT, 0.5); m.box(-0.59, 0.59, 0.012, 0.42, 0.04, 0.56, FIX, { r: 0.012, skip: '-y-z', step: 0.3 });
    for (let r = 0; r < 3; r++) { const z = 0.58 + r * 0.36, d = 0.45 - r * 0.05; for (let i = 0; i < 3; i++) { const x = -0.59 + i * 0.3934; bin(m, x + 0.004, x + 0.389, 0.02, d, z, 0.1, 0.24, NUTS[(i + r * 3) % 8], roll, 0.027); } }
    board(m, -0.6, 0.6, 0.02, 0.3, 1.74, FIX, GLOW); for (let i = 0; i < 5; i++) sweetJar(m, -0.47 + i * 0.235, 0.16, 1.74, 0.09, 0.3, NUTS[(i * 3 + 1) % 8], i % 2 ? ACC : OAK, roll); return m;
  }, 'nuts'),
  mod('wall-pantry', 'wall', 1.2, 0.36, 2.3, lod => {
    // Oil, pasta, tins and small labelled jars in blocks of one thing, as a delicatessen stacks them.
    const m = new KitMesh(lod); backPanel(m, 1.2, 2.3, SOFT, 0.7); m.box(-0.59, 0.59, 0.012, 0.34, 0.04, 0.72, FIX, { r: 0.012, skip: '-y-z', step: 0.3 }); m.box(-0.6, 0.6, 0.012, 0.36, 0.72, 0.755, FIX, { r: 0.008 });
    for (let r = 0; r < 4; r++) { const z = 0.78 + r * 0.37; if (r) board(m, -0.58, 0.58, 0.02, 0.27, z, FIX, GLOW); for (let half = 0; half < 2; half++) { const kind = (r + half * 2) % 4, x0 = -0.56 + half * 0.57;
      for (let i = 0, n = [5, 4, 3, 5][kind]; i < n; i++) { const x = x0 + (i + 0.5) * 0.55 / n, y = 0.17; if (kind === 0) { m.lathe(x, y, [[0.034, z], [0.036, z + 0.17], [0.012, z + 0.22], [0.0125, z + 0.221], [0.0125, z + 0.27]], k => (k >= 3 ? DARK : [gl('#8a9a2c'), gl('#d8b43a')][half]), { seg: [9, 6, 4][lod] }); if (lod < 2) m.box(x - 0.024, x + 0.024, y + 0.028, y + 0.038, z + 0.06, z + 0.13, LABEL, { skip: '-y' }); }
        else if (kind === 1) { m.box(x - 0.055, x + 0.055, 0.1, 0.22, z, z + 0.21, gl(['#e8c060', '#eac878'][i % 2]), { r: lod ? 0 : 0.016 }); if (lod < 2) m.box(x - 0.045, x + 0.045, 0.218, 0.2225, z + 0.05, z + 0.13, i % 2 ? ACC : ACC2, { skip: '-y' }); }
        else if (kind === 2) for (let q = 0; q < 3 - (i % 2); q++) { m.lathe(x, y, [[0.062, z + q * 0.095], [0.062, z + q * 0.095 + 0.09]], g(i + r, { gloss: true }), { seg: [12, 7, 4][lod] }); if (lod === 0) m.lathe(x, y, [[0.0628, z + q * 0.095 + 0.024], [0.0628, z + q * 0.095 + 0.064]], LABEL, { seg: 12, cap1: false }); }
        else for (let q = 0; q < 2; q++) { const zz = z + q * 0.135, c = gl(['#d43a2a', '#6f8a34', '#e8923a'][(r + half) % 3]); m.lathe(x, y, [[0.04, zz], [0.043, zz + 0.085], [0.036, zz + 0.1]], c, { seg: [9, 6, 4][lod] }); m.lathe(x, y, [[0.039, zz + 0.1], [0.039, zz + 0.124]], GOLD, { seg: [9, 6, 4][lod] }); if (lod === 0) m.box(x - 0.026, x + 0.026, y + 0.034, y + 0.0445, zz + 0.025, zz + 0.072, LABEL, { skip: '-y' }); } } } }
    return m;
  }),
];
