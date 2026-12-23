/**
 * Tea, coffee and herbs sold loose: walls of tins and little labelled drawers, bean silos over a counter, a drum roaster,
 * sacks with their tops rolled down. They were filed as a deli and stood full of cheese and wine.
 */
import { ACC, ACC2, backPanel, COL, counter, FIX, g, GLOW, SOFT, till, type Module } from '../common.js';
import { dice, KitMesh, paint, type Paint } from '../mesh.js';
import { BLACK, board, CHROME, DARK, heap, plinth, sweetJar, WHITE } from '../pieces.js';

const mod = (id: string, at: Module['at'], w: number, d: number, h: number, build: Module['build']): Module => ({ id: `brew-${id}`, trade: 'brew', w, d, h, at, build });
const BRASS = paint('#c79a45', { gloss: true }), BEAN = ['#4a2a1a', '#5c3520', '#3a2016'].map(c => paint(c, { gloss: true })), JUTE = paint('#c8a878'), JUTE_IN = paint('#d8bc90'), LABEL = paint('#f6efdd');
const LEAVES = [['#5a6a34', '#7a8444'], ['#7a4a26', '#9a6436'], ['#b8503a', '#d88a4a'], ['#3f4a2c', '#55633a'], ['#c8983a', '#e0b860'], ['#8a5a7a', '#6a3f5c']].map(p => p.map(c => paint(c)));
const FIX_IN = paint(COL.fixture, { k: 0.82 });

/** A tea tin: a drum with a domed lid and a pale label to the shop. */
function tin(m: KitMesh, x: number, y: number, z: number, r: number, h: number, c: Paint): void {
  m.lathe(x, y, [[r, z], [r, z + h * 0.8], [r * 1.04, z + h * 0.81], [r * 1.04, z + h * 0.93], [r * 0.6, z + h]], k => (k >= 2 ? BRASS : c), { seg: [12, 7, 5][m.lod] });
  if (m.lod === 0) m.box(x - r * 0.55, x + r * 0.55, y + r * 0.84, y + r * 1.02, z + h * 0.26, z + h * 0.58, LABEL, { skip: '-y' });
}
/** A cabinet of little drawers, each with a label and a knob. */
function chest(m: KitMesh, w: number, d: number, z0: number, z1: number, cols: number, rows: number): void {
  m.box(-w / 2, w / 2, 0.012, d, z0, z1, FIX_IN, { r: 0.008, skip: '-y', step: 0.3 });
  if (m.lod === 2) return;
  const cw = w / cols, rh = (z1 - z0) / rows;
  for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) {
    const x = -w / 2 + (i + 0.5) * cw, z = z0 + r * rh; m.box(x - cw / 2 + 0.008, x + cw / 2 - 0.008, d, d + 0.014, z + 0.008, z + rh - 0.008, FIX, { skip: '-y', r: m.lod ? 0 : 0.004 });
    if (m.lod === 0) { m.rect([x + cw * 0.27, d + 0.0155, z + rh * 0.52], [-cw * 0.54, 0, 0], [0, 0, rh * 0.26], LABEL, 9); m.ball(x, d + 0.02, z + rh * 0.3, 0.011, BRASS); }
  }
}
/** A jute sack with its top rolled down over what it holds. */
function sack(m: KitMesh, x: number, y: number, r: number, h: number, fill: Paint[], roll: () => number): void {
  m.lathe(x, y, [[r * 0.82, 0], [r * 1.04, h * 0.25], [r, h * 0.7], [r * 0.93, h * 0.86], [r * 1.07, h * 0.92], [r * 1.04, h], [r * 0.86, h * 0.98]], k => (k >= 4 ? JUTE_IN : JUTE), { seg: [16, 9, 6][m.lod], cap1: false });
  m.lathe(x, y, [[r * 0.88, h * 0.95], [r * 0.5, h * 1.06], [r * 0.12, h * 1.1]], fill[0], { seg: [14, 8, 5][m.lod] });
  if (m.lod === 0) for (let k = 0; k < 34; k++) { const a = k * 2.4, q = Math.sqrt((k + 0.5) / 34); m.ball(x + Math.cos(a) * q * r * 0.8, y + Math.sin(a) * q * r * 0.8, h * (1.1 - 0.15 * q * q) + 0.004, 0.016, fill[Math.floor(roll() * fill.length)], { sx: 1.35, sz: 0.75 }); }
  if (m.lod < 2) m.box(x - r * 0.4, x + r * 0.4, y + r * 0.9, y + r * 1.08, h * 0.34, h * 0.62, ACC, { r: 0.008, skip: '-y' });
}
/** A bag of coffee or tea with a folded top. */
function bag(m: KitMesh, x: number, y: number, z: number, h: number, c: Paint): void {
  m.box(x - 0.055, x + 0.055, y - 0.035, y + 0.035, z, z + h, c, { r: 0.012 }); if (m.lod < 2) m.box(x - 0.056, x + 0.056, y - 0.012, y + 0.012, z + h, z + h + 0.03, c); if (m.lod === 0) m.rect([x + 0.035, y + 0.037, z + h * 0.28], [-0.07, 0, 0], [0, 0, h * 0.38], LABEL, 9);
}
function teapot(m: KitMesh, x: number, y: number, z: number, s: number, c: Paint, turn = 1): void {
  m.lathe(x, y, [[0.045 * s, z], [0.085 * s, z + 0.04 * s], [0.088 * s, z + 0.075 * s], [0.05 * s, z + 0.115 * s], [0.045 * s, z + 0.12 * s], [0.012 * s, z + 0.135 * s], [0.016 * s, z + 0.155 * s]], c, { seg: [14, 8, 5][m.lod] });
  if (m.lod === 2) return;
  m.tube([[x + turn * 0.075 * s, y, z + 0.045 * s], [x + turn * 0.125 * s, y, z + 0.07 * s], [x + turn * 0.145 * s, y, z + 0.115 * s]], [0.02 * s, 0.013 * s, 0.009 * s], c);
  m.tube([[x - turn * 0.075 * s, y, z + 0.1 * s], [x - turn * 0.135 * s, y, z + 0.1 * s], [x - turn * 0.135 * s, y, z + 0.045 * s], [x - turn * 0.08 * s, y, z + 0.035 * s]], 0.008 * s, c, { seg: 5 });
}

export const BREW: Module[] = [
  mod('wall-tins', 'wall', 1.2, 0.4, 2.3, lod => {
    const m = new KitMesh(lod); backPanel(m, 1.2, 2.3, SOFT, 0.7); chest(m, 1.2, 0.36, 0.06, 0.74, 5, 4); m.box(-0.6, 0.6, 0.012, 0.4, 0.74, 0.775, FIX, { r: 0.008 });
    // Runs of one colour, so the wall reads as a wall of tins from the street.
    for (let r = 0; r < 4; r++) { const z = 0.8 + r * 0.37; if (r) board(m, -0.58, 0.58, 0.02, 0.27, z, FIX, GLOW); for (let i = 0; i < 6; i++) tin(m, -0.485 + i * 0.194, 0.15, r ? z : 0.776, 0.077, 0.27, g((r + (i >> 1)) % 4 * 2 + (r % 2), { gloss: true })); }
    return m;
  }),
  mod('wall-drawers', 'wall', 1.2, 0.4, 2.3, lod => {
    // The herbalist's cabinet: drawers to the shoulder, big stoppered jars above.
    const m = new KitMesh(lod), roll = dice(5); backPanel(m, 1.2, 2.3, SOFT, 1.4); chest(m, 1.2, 0.34, 0.06, 1.44, 6, 9); m.box(-0.61, 0.61, 0.012, 0.38, 1.44, 1.48, FIX, { r: 0.008 });
    for (const [r, z] of [1.48, 1.88].entries()) { if (r) board(m, -0.58, 0.58, 0.02, 0.28, z, FIX, GLOW); for (let i = 0; i < 5; i++) sweetJar(m, -0.47 + i * 0.235, 0.16, z, 0.09, 0.29, LEAVES[(i + r * 2) % 6], r ? BRASS : FIX, roll); }
    return m;
  }),
  mod('wall-silos', 'wall', 1.2, 0.42, 2.3, lod => {
    // Bean silos with a chute each, bags of the roast below and above.
    const m = new KitMesh(lod); backPanel(m, 1.2, 2.3, SOFT, 0.7); m.box(-0.59, 0.59, 0.012, 0.4, 0.06, 0.74, FIX, { r: 0.012, skip: '-y-z', step: 0.3 }); m.box(-0.6, 0.6, 0.012, 0.43, 0.74, 0.775, FIX, { r: 0.008 });
    for (let i = 0; i < 9; i++) bag(m, -0.52 + i * 0.13, 0.2, 0.776, 0.2, g(i >> 1));
    m.box(-0.58, 0.58, 0.03, 0.09, 1.2, 1.24, DARK); m.box(-0.58, 0.58, 0.03, 0.09, 1.78, 1.82, DARK);
    for (let i = 0; i < 4; i++) { const x = -0.435 + i * 0.29, seg = [14, 8, 5][lod]; m.lathe(x, 0.2, [[0.03, 1.12], [0.05, 1.2], [0.115, 1.32], [0.115, 1.7]], k => (k < 2 ? BRASS : BEAN[i % 3]), { seg }); m.lathe(x, 0.2, [[0.116, 1.7], [0.116, 1.8], [0.125, 1.8], [0.125, 1.84], [0.02, 1.88]], k => (k < 2 ? WHITE : BRASS), { seg }); if (lod === 0) { m.box(x - 0.05, x + 0.05, 0.312, 0.32, 1.44, 1.56, LABEL); m.tube([[x + 0.03, 0.22, 1.14], [x + 0.06, 0.3, 1.13]], 0.008, BLACK); } }
    board(m, -0.58, 0.58, 0.02, 0.27, 1.98, FIX, GLOW); for (let i = 0; i < 8; i++) bag(m, -0.49 + i * 0.14, 0.15, 1.98, 0.2, g(4 + (i >> 1)));
    return m;
  }),
  mod('counter', 'floor', 1.6, 0.7, 1.5, lod => {
    // A shop scale with a brass pan, a grinder, a row of tins to smell from.
    const m = new KitMesh(lod); counter(m, 1.6, 0.62, FIX, paint(COL.fixture, { k: 0.7, gloss: true }), true);
    m.box(-0.72, -0.44, 0.2, 0.44, 1.02, 1.1, ACC, { r: 0.02 }); m.box(-0.6, -0.56, 0.3, 0.34, 1.1, 1.19, CHROME); m.lathe(-0.58, 0.32, [[0.03, 1.19], [0.13, 1.22], [0.14, 1.245]], BRASS, { seg: [16, 8, 6][lod], cap1: false }); m.lathe(-0.58, 0.32, [[0.11, 1.225], [0.03, 1.25]], LEAVES[1][0], { seg: [12, 7, 5][lod] });
    m.box(-0.3, -0.12, 0.2, 0.42, 1.02, 1.2, DARK, { r: 0.015 }); m.lathe(-0.21, 0.31, [[0.035, 1.2], [0.095, 1.3], [0.1, 1.42], [0.03, 1.44]], k => (k === 1 ? BEAN[0] : CHROME), { seg: [14, 8, 5][lod] });
    for (let i = 0; i < 3; i++) tin(m, 0.08 + i * 0.15, 0.42, 1.02, 0.058, 0.17, g(i * 2, { gloss: true })); till(m, 0.6, 0.2); return m;
  }),
  mod('roaster', 'floor', 1.3, 0.95, 1.75, lod => {
    // A shop roaster: the drum with its round door, hopper over it, the cooling pan in front, a flue going up.
    const m = new KitMesh(lod), seg = [20, 10, 6][lod]; m.box(-0.2, 0.55, 0.06, 0.62, 0.1, 0.62, DARK, { r: 0.02 }); for (const x of [-0.14, 0.49]) for (const y of [0.12, 0.56]) m.box(x - 0.025, x + 0.025, y - 0.025, y + 0.025, 0, 0.1, BLACK);
    m.tube([[0.17, 0.08, 0.92], [0.17, 0.62, 0.92]], 0.31, ACC, { seg, caps: true }); m.tube([[0.17, 0.62, 0.92], [0.17, 0.655, 0.92]], 0.22, BRASS, { seg, caps: true }); m.tube([[0.17, 0.655, 0.92], [0.17, 0.665, 0.92]], 0.1, paint('#2a1a14', { gloss: true }), { seg, caps: true });
    m.lathe(0.17, 0.32, [[0.07, 1.2], [0.08, 1.3], [0.23, 1.52], [0.235, 1.56]], BRASS, { seg, cap1: false }); m.lathe(0.17, 0.32, [[0.21, 1.53], [0.05, 1.57]], BEAN[1], { seg });
    m.tube([[0.44, 0.2, 1.1], [0.52, 0.18, 1.5], [0.52, 0.18, 1.75]], 0.05, CHROME, { seg: [8, 6, 4][lod] });
    m.lathe(-0.28, 0.6, [[0.05, 0], [0.05, 0.5], [0.33, 0.54], [0.34, 0.68], [0.32, 0.68]], k => (k > 1 ? BRASS : DARK), { seg, cap1: false }); m.lathe(-0.28, 0.6, [[0.318, 0.63], [0.04, 0.655]], BEAN[0], { seg });
    if (lod === 0) { m.tube([[-0.56, 0.6, 0.68], [0, 0.6, 0.68]], 0.012, CHROME); m.lathe(-0.28, 0.6, [[0.03, 0.65], [0.03, 0.74]], CHROME); m.ball(0.3, 0.68, 1.02, 0.03, BLACK); }
    return m;
  }),
  ...(['beans', 'leaves'] as const).map((k, v) => mod(`sacks-${k}`, 'floor', 1.4, 0.7, 0.7, lod => {
    const m = new KitMesh(lod), roll = dice(17 + v); for (const [i, [x, y, r, h]] of ([[-0.46, 0.34, 0.21, 0.52], [0, 0.4, 0.2, 0.42], [0.46, 0.34, 0.21, 0.56]] as const).entries()) sack(m, x, y, r, h, v ? LEAVES[i * 2] : [BEAN[i], BEAN[(i + 1) % 3]], roll); return m;
  })),
  // At the glass: teapots and tins on steps; bags, a silver pot and an open sack of beans.
  mod('window-tea', 'window', 1.6, 0.6, 0.95, lod => {
    const m = new KitMesh(lod); for (const [i, [x, y, h]] of ([[-0.58, 0.3, 0.34], [-0.2, 0.24, 0.5], [0.2, 0.32, 0.26], [0.58, 0.26, 0.42]] as const).entries()) { plinth(m, x, y, 0.35, 0.4, h, i % 2 ? ACC : FIX); if (i % 2) for (let k = 0; k < 3; k++) tin(m, x - 0.1 + k * 0.1, y + (k === 1 ? 0.06 : -0.06), h, 0.055, k === 1 ? 0.17 : 0.23, g(i + k * 2, { gloss: true })); else teapot(m, x, y, h, 1.5, [ACC2, WHITE][i >> 1], i ? -1 : 1); }
    for (const x of [-0.38, 0.02, 0.4]) { m.lathe(x, 0.48, [[0.075, 0.0], [0.09, 0.03], [0.085, 0.03]], WHITE, { seg: [12, 7, 5][lod] }); m.lathe(x, 0.48, [[0.075, 0.03], [0.02, 0.06]], LEAVES[Math.round(x * 5 + 6) % 6][0], { seg: [10, 6, 5][lod] }); }
    return m;
  }),
  mod('window-coffee', 'window', 1.6, 0.6, 0.95, lod => {
    const m = new KitMesh(lod), roll = dice(29); sack(m, -0.55, 0.32, 0.2, 0.44, [BEAN[0], BEAN[1]], roll);
    m.box(-0.28, 0.76, 0.04, 0.3, 0, 0.36, FIX, { r: 0.01, skip: '-z', step: 0.3 }); m.box(-0.28, 0.76, 0.3, 0.56, 0, 0.14, FIX, { r: 0.01, skip: '-z', step: 0.3 });
    for (let i = 0; i < 6; i++) bag(m, -0.18 + i * 0.165, 0.17, 0.36, i % 2 ? 0.22 : 0.27, g(i >> 1)); for (let i = 0; i < 3; i++) { m.box(-0.2 + i * 0.36, 0.02 + i * 0.36, 0.33, 0.53, 0.14, 0.2, ACC, { r: 0.01 }); heap(m, -0.185 + i * 0.36, 0.005 + i * 0.36, 0.345, 0.515, 0.2, 0.24, [BEAN[i], BEAN[(i + 1) % 3]], roll); }
    return m;
  }),
];
