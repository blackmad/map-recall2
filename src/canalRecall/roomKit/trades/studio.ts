/**
 * Shops that stood full of somebody else's goods (David 2026-12-23): the artists' supplier was a bookshop, the tanning
 * studio a wall of bottles, the warung a burger bar. Paint and canvas; wool; sunbeds; a warung's glass case of hot dishes.
 */
import { ACC, ACC2, backPanel, FIX, g, GLOW, SOFT, type Module } from '../common.js';
import { dice, KitMesh, paint, type Paint, type V3 } from '../mesh.js';
import { BLACK, board, CHROME, DARK, heap, plant, WHITE } from '../pieces.js';

const mod = (trade: 'craft' | 'sun' | 'warung') => (id: string, at: Module['at'], w: number, d: number, h: number, build: Module['build']): Module => ({ id: `${trade}-${id}`, trade, w, d, h, at, build });
const craft = mod('craft'), sun = mod('sun'), warung = mod('warung');
const gl = (c: string): Paint => paint(c, { gloss: true });
const WOOD = paint(2, { gloss: true }), CANVAS = paint('#f3eddf'), BEECH = paint('#cf9f66'), STEEL = gl('#b9bec0'), CHINA = gl('#f7f4ec'), PANE = gl('#d3e2e0');
/** Artists' paint in the order it hangs on the rack: a run of the rainbow, then the earths. */
const TUBES = ['#d8322a', '#e8622a', '#f0a02c', '#f2cf3a', '#7ab040', '#2f8a4a', '#2f8a94', '#2f6ab8', '#2a3f8a', '#6a3f94', '#b03a7a', '#8a4a2a', '#4a2f22', '#26262a', '#f4f0e6'].map(gl);

/** A canvas on its stretcher with an abstract of three strokes, standing at (x, y, z), leaning back. */
function picture(m: KitMesh, x: number, y: number, z: number, w: number, h: number, i: number): void {
  m.box(x - w / 2, x + w / 2, y - 0.02, y, z, z + h, CANVAS); if (m.lod === 2) return;
  const c = (k: number): Paint => TUBES[(i * 4 + k * 5) % 13], q = y + 0.006;
  m.box(x - w * 0.42, x + w * 0.42, y, q, z + h * 0.08, z + h * 0.4, c(0)); m.box(x - w * 0.42, x + w * 0.42, y, q, z + h * 0.4, z + h * 0.92, c(1)); m.ball(x + w * (i % 2 ? 0.16 : -0.14), y + 0.006, z + h * 0.62, Math.min(w, h) * 0.17, c(2), { sy: 0.06 });
}
function brushes(m: KitMesh, x: number, y: number, z: number, c: Paint, n: number): void {
  m.lathe(x, y, [[0.045, z], [0.05, z + 0.12], [0.044, z + 0.12]], c, { seg: [12, 7, 5][m.lod], cap1: false });
  for (let k = 0; k < (m.lod === 2 ? 2 : n); k++) { const a = k * 2.4, r = 0.05 + (k % 3) * 0.012, h = 0.24 + (k * 7 % 5) * 0.022, e: V3 = [x + Math.cos(a) * r, y + Math.sin(a) * r, z + h]; m.tube([[x + Math.cos(a) * 0.015, y + Math.sin(a) * 0.015, z + 0.03], e], 0.005, k % 2 ? BEECH : g(k), { seg: 4 }); if (m.lod < 2) m.tube([e, [e[0] + Math.cos(a) * 0.006, e[1] + Math.sin(a) * 0.006, e[2] + 0.022], [e[0] + Math.cos(a) * 0.01, e[1] + Math.sin(a) * 0.01, e[2] + 0.05]], [0.007, 0.011, 0.002], paint('#5a3a24'), { seg: 5 }); }
}
/** A ball of wool, wound: three rings over a sphere. */
function wool(m: KitMesh, x: number, y: number, z: number, r: number, c: Paint, dark: Paint): void {
  m.ball(x, y, z + r, r, c, { sz: 0.94 }); if (m.lod) return;
  for (const t of r > 0.1 ? [-0.5, 0, 0.5] : [-0.35, 0.35]) m.tube(Array.from({ length: r > 0.1 ? 9 : 6 }, (_, k) => { const a = k / (r > 0.1 ? 8 : 5) * Math.PI; return [x + Math.cos(a) * r * 0.98, y + r * 0.42 * Math.sin(a) + Math.sin(a) * r * 0.5 * (1 - Math.abs(t)), z + r + (t + Math.sin(a) * 0.25) * r * 0.9] as V3; }), r * 0.06, dark, { seg: r > 0.1 ? 4 : 3 });
}
function palm(m: KitMesh, x: number, y: number, h: number, roll: () => number): void {
  m.lathe(x, y, [[0.12, 0], [0.15, 0.24], [0.155, 0.26]], CHINA, { seg: [16, 9, 6][m.lod] }); m.tube([[x, y, 0.2], [x + 0.03, y, h * 0.4], [x - 0.02, y, h * 0.68]], [0.035, 0.028, 0.02], paint('#9a7248'), { seg: [7, 5, 4][m.lod] });
  const n = [9, 6, 4][m.lod], green = ['#4f9a4a', '#3f8242', '#6ab055'].map(gl); for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + roll() * 0.3, l = h * (0.3 + roll() * 0.1), up = h * (0.1 + roll() * 0.1), p: V3[][] = []; for (let j = 0; j <= 4; j++) { const t = j / 4, w = 0.055 * Math.sin(Math.PI * Math.min(1, 0.1 + t * 0.9)) + 0.002, o = l * t, z = h * 0.68 + up * Math.sin(t * 2.6) - h * 0.12 * t * t; p.push([[x + Math.cos(a) * o - Math.sin(a) * w, y + Math.sin(a) * o * 0.8 + Math.cos(a) * w, z], [x + Math.cos(a) * o + Math.sin(a) * w, y + Math.sin(a) * o * 0.8 - Math.cos(a) * w, z]]); } m.loft(p, green[k % 3], { open: true }); m.loft(p.map(q => [...q].reverse()), green[k % 3], { open: true }); }
}
const base = (m: KitMesh, h: number): void => { m.box(-0.59, 0.59, 0.012, 0.36, 0.04, h, FIX, { r: 0.012, skip: '-y-z', step: 0.3 }); m.box(-0.6, 0.6, 0.012, 0.38, h, h + 0.035, WOOD, { r: 0.008 }); };

export const STUDIO: Module[] = [
  // ---- Artists' supplies
  craft('wall-paint', 'wall', 1.2, 0.36, 2.3, lod => {
    // Tubes in runs of one colour, light to dark down the rack; pots and brushes on the worktop.
    const m = new KitMesh(lod); backPanel(m, 1.2, 2.3, SOFT, 0.7); base(m, 0.72); const n = lod === 2 ? 5 : 15;
    for (let r = 0; r < 5; r++) { const z = 1.06 + r * 0.235; m.box(-0.57, 0.57, 0.02, 0.15, z - 0.016, z, FIX, { skip: '-y' }); m.box(-0.57, 0.57, 0.15, 0.158, z - 0.016, z + 0.02, WHITE, { skip: '-y' }); for (let i = 0; i < n; i++) { const x = -0.55 + (i + 0.5) * 1.1 / n, c = TUBES[lod === 2 ? i * 3 + 1 : i], w = 1.1 / n * 0.36; m.box(x - w, x + w, 0.06, 0.11, z, z + 0.05, WHITE, { skip: '-y-z' }); m.box(x - w, x + w, 0.05, 0.12, z + 0.05, z + 0.165, c, { r: lod ? 0 : 0.008, skip: '-y' }); } }
    for (const [i, x] of [-0.42, -0.14, 0.4].entries()) brushes(m, x, 0.2, 0.756, g(i * 2), 7); for (let i = 0; i < 3; i++) m.lathe(0.08 + i * 0.1, 0.2, [[0.04, 0.756], [0.04, 0.85], [0.043, 0.852], [0.043, 0.88]], k => (k > 1 ? WHITE : TUBES[i * 3 + 1]), { seg: [12, 7, 5][lod] }); m.box(-0.6, 0.6, 0.01, 0.17, 2.25, 2.29, FIX, { r: 0.006, skip: '-y' }); return m;
  }),
  craft('wall-canvas', 'wall', 1.2, 0.4, 2.3, lod => {
    // Blank canvases filed upright by size, a few finished ones above.
    const m = new KitMesh(lod), roll = dice(19); backPanel(m, 1.2, 2.3, SOFT); for (const x of [-0.59, -0.2, 0.2, 0.59]) m.box(x - 0.01, x + 0.01, 0.014, 0.38, 0, 1.12, FIX, { skip: '-y' }); m.box(-0.6, 0.6, 0.014, 0.39, 0.0, 0.05, FIX); m.box(-0.6, 0.6, 0.014, 0.39, 1.12, 1.15, WOOD, { r: 0.006 });
    for (let b = 0; b < 3; b++) for (let i = 0, n = lod === 2 ? 3 : 8; i < n; i++) { const x = -0.57 + b * 0.395 + (i + 0.5) * 0.34 / n, h = [0.62, 0.95, 0.44][b] + (roll() - 0.5) * 0.12; m.box(x - 0.34 / n * 0.34, x + 0.34 / n * 0.34, 0.03, 0.34, 0.05, 0.05 + h, i % 4 === 3 ? BEECH : CANVAS); }
    picture(m, -0.3, 0.06, 1.3, 0.5, 0.66, 1); picture(m, 0.33, 0.06, 1.3, 0.42, 0.42, 3); return m;
  }),
  craft('easel', 'floor', 0.9, 0.8, 1.75, lod => {
    const m = new KitMesh(lod); for (const s of [-1, 1]) m.tube([[s * 0.34, 0.62, 0], [s * 0.06, 0.36, 1.7]], 0.016, BEECH, { seg: 5, caps: true }); m.tube([[0, 0.02, 0], [0, 0.34, 1.5]], 0.016, BEECH, { seg: 5 }); m.box(-0.32, 0.32, 0.5, 0.58, 0.66, 0.69, BEECH, { r: 0.005 }); picture(m, 0, 0.54, 0.69, 0.62, 0.74, 2); m.box(-0.14, 0.14, 0.5, 0.55, 1.43, 1.47, BEECH, { r: 0.005 }); return m;
  }),
  craft('window-art', 'window', 1.6, 0.6, 1.3, lod => {
    // A table easel with a painting, tubes fanned before it, brushes in pots, a wooden figure.
    const m = new KitMesh(lod); m.box(-0.78, 0.78, 0.04, 0.32, 0, 0.16, FIX, { r: 0.01, skip: '-z', step: 0.3 }); for (const s of [-1, 1]) m.tube([[-0.3 + s * 0.2, 0.3, 0.16], [-0.3 + s * 0.05, 0.16, 1.02]], 0.012, BEECH, { seg: 5, caps: true }); m.box(-0.56, -0.04, 0.24, 0.3, 0.27, 0.295, BEECH, { r: 0.004 }); picture(m, -0.3, 0.26, 0.295, 0.5, 0.58, 0);
    picture(m, 0.5, 0.14, 0.16, 0.36, 0.44, 5); brushes(m, 0.14, 0.2, 0.16, ACC, 9); brushes(m, 0.29, 0.24, 0.16, ACC2, 6);
    const n = lod === 2 ? 5 : 11; for (let i = 0; i < n; i++) { const x = -0.68 + i * 1.36 / (n - 1), c = TUBES[lod === 2 ? i * 2 : i]; m.box(x - 0.028, x + 0.028, 0.38, 0.5, 0.0, 0.035, c, { r: lod ? 0 : 0.01 }); m.box(x - 0.026, x + 0.026, 0.355, 0.38, 0, 0.032, STEEL); m.tube([[x, 0.5, 0.017], [x, 0.535, 0.017]], 0.013, WHITE, { caps: true, seg: 6 }); }
    // The lay figure.
    const F = BEECH, x = 0.72; m.lathe(x, 0.4, [[0.05, 0], [0.05, 0.02]], F); m.ball(x, 0.4, 0.36, 0.028, F, { sz: 1.25 }); m.lathe(x, 0.4, [[0.018, 0.2], [0.032, 0.23], [0.022, 0.26], [0.038, 0.31], [0.012, 0.33]], F, { seg: [10, 6, 4][lod] }); if (lod < 2) for (const s of [-1, 1]) { m.tube([[x + s * 0.018, 0.4, 0.21], [x + s * 0.03, 0.41, 0.12], [x + s * 0.02, 0.4, 0.02]], 0.011, F, { seg: 5 }); m.tube([[x + s * 0.036, 0.4, 0.305], [x + s * 0.075, 0.41, 0.25 + s * 0.05], [x + s * 0.06, 0.44, 0.22 + s * 0.14]], 0.009, F, { seg: 5 }); } return m;
  }),
  // ---- Wool
  craft('wall-wool', 'wall', 1.2, 0.36, 2.3, lod => {
    // Square cubbies, one colour each, three balls in most.
    const m = new KitMesh(lod); backPanel(m, 1.2, 2.3, SOFT); m.box(-0.6, 0.6, 0.012, 0.34, 0, 0.12, FIX); for (let r = 0; r <= 6; r++) m.box(-0.6, 0.6, 0.012, 0.33, 0.12 + r * 0.35, 0.138 + r * 0.35, FIX, { skip: '-y' }); for (let i = 0; i <= 3; i++) m.box(-0.6 + i * 0.394, -0.582 + i * 0.394, 0.012, 0.33, 0.12, 2.24, FIX, { skip: '-y' });
    for (let r = 0; r < 6; r++) for (let i = 0; i < 3; i++) { const x = -0.394 + i * 0.394, z = 0.138 + r * 0.35, c = g(r * 3 + i * 2 + (r >> 1)), d = paint(6 + (r * 3 + i * 2 + (r >> 1)) % 8, { k: 0.8 }), k = (r * 5 + i * 3) % 4 === 1 ? 0 : [3, 3, 2][lod]; for (let q = 0; q < k; q++) wool(m, x + (q === 2 ? 0 : (q - 0.5) * 0.15), 0.23, z + (q === 2 ? 0.125 : 0), 0.074, c, d); } return m;
  }),
  craft('window-wool', 'window', 1.6, 0.6, 0.9, lod => {
    // Baskets of wool, needles crossed in the big ball, a scarf half knitted.
    const m = new KitMesh(lod); const at = [[-0.56, 0.3, 0.2], [0.56, 0.32, 0.2]] as const; for (const [b, [x, y, r]] of at.entries()) { m.lathe(x, y, [[r * 0.8, 0], [r, 0.2], [r * 0.95, 0.2], [r * 0.8, 0.12]], paint('#b98a4e'), { seg: [18, 9, 6][lod], cap1: false }); for (let q = 0; q < (lod === 2 ? 3 : 6); q++) { const a = q * 1.05, k = q ? 0.11 : 0; wool(m, x + Math.cos(a) * k, y + Math.sin(a) * k, 0.12 + (q ? 0 : 0.09), 0.075, g(q + b * 3), paint(6 + (q + b * 3) % 8, { k: 0.8 })); } }
    wool(m, -0.06, 0.26, 0, 0.2, ACC, paint(3, { k: 0.8 })); for (const s of [-1, 1]) { m.tube([[-0.06 - s * 0.2, 0.3, 0.12], [-0.06 + s * 0.2, 0.26, 0.62]], 0.009, BEECH, { seg: 5 }); m.ball(-0.06 + s * 0.2, 0.26, 0.63, 0.02, ACC2); } for (let k = 0; k < 7; k++) m.box(0.2, 0.36, 0.1 + k * 0.066, 0.166 + k * 0.066, 0, 0.03, k % 2 ? g(1) : WHITE, { r: lod ? 0 : 0.01 }); return m;
  }),
  // ---- Tanning studio
  sun('bed', 'floor', 2.1, 0.95, 1.35, lod => {
    // A sunbed with its lid up, the tubes alight.
    const m = new KitMesh(lod), n = lod === 2 ? 3 : 8, TUBE = paint('#b9b4ff', { glow: true }), shell = (z: number, s: number): V3[][] => [-1, 1].map(e => Array.from({ length: 7 }, (_, k) => { const a = k / 6 * Math.PI; return [e * 1.0, 0.46 - Math.cos(a) * 0.4, z - s * Math.sin(a) * 0.24] as V3; }));
    m.box(-0.8, 0.8, 0.16, 0.76, 0, 0.36, DARK, { r: 0.03 }); m.loft(s2(shell(0.62, 1)), WHITE, { open: true }); m.box(-1.0, 1.0, 0.08, 0.84, 0.58, 0.63, WHITE, { r: 0.02 }); for (let i = 0; i < n; i++) { const y = 0.15 + i * 0.62 / (n - 1); m.tube([[-0.9, y, 0.645], [0.9, y, 0.645]], 0.02, TUBE, { seg: 5 }); }
    // The lid, hinged at the back.
    m.box(-1.0, 1.0, 0.0, 0.1, 0.62, 1.28, ACC, { r: 0.04 }); for (let i = 0; i < n - 1; i++) { const z = 0.72 + i * 0.5 / (n - 2); m.tube([[-0.88, 0.115, z], [0.88, 0.115, z]], 0.018, TUBE, { seg: 5 }); } m.box(-0.95, -0.62, 0.3, 0.62, 0.63, 0.72, ACC2, { r: 0.04 }); return m;
  }),
  sun('wall', 'wall', 1.2, 0.3, 2.3, lod => {
    // A big sun, half set, on a plain wall; one short shelf of lotion.
    const m = new KitMesh(lod), n = lod === 0 ? 28 : 12, SUN = paint('#ffc23a', { glow: true, k: 0.92 }), disc = (r: number, y: number, c: Paint): void => { m.loft([Array.from({ length: n + 1 }, (_, k) => { const a = k / n * Math.PI; return [Math.cos(a) * r, y, 1.16 + Math.sin(a) * r] as V3; }), Array.from({ length: n + 1 }, () => [0, y, 1.16] as V3)], c, { open: true }); };
    m.rect([0.6, 0.012, 0], [-1.2, 0, 0], [0, 0, 2.3], SOFT, 0.3); m.box(-0.6, 0.6, 0.012, 0.03, 0, 1.0, ACC, { r: 0.006, skip: '-y' }); disc(0.5, 0.02, ACC2); disc(0.4, 0.034, SUN); m.box(-0.5, 0.5, 0.012, 0.2, 1.12, 1.15, WOOD, { r: 0.006 });
    for (let i = 0; i < 5; i++) m.lathe(-0.36 + i * 0.18, 0.12, [[0.032, 1.15], [0.034, 1.29], [0.016, 1.31], [0.016, 1.34]], k => (k > 1 ? WHITE : i % 2 ? gl('#8a4a24') : gl('#e89a3a')), { seg: [10, 6, 4][lod] }); return m;
  }),
  sun('wall-doors', 'wall', 1.2, 0.2, 2.3, lod => {
    // The cabins: a closed door with a number and a light over it.
    const m = new KitMesh(lod); m.rect([0.6, 0.012, 0], [-1.2, 0, 0], [0, 0, 2.3], SOFT, 0.3); m.box(-0.46, 0.46, 0.012, 0.05, 0, 2.12, WHITE, { r: 0.008, skip: '-y' }); m.box(-0.4, 0.4, 0.05, 0.075, 0.02, 2.06, FIX, { r: 0.01, skip: '-y' }); m.box(-0.36, -0.33, 0.075, 0.11, 0.98, 1.14, CHROME, { r: 0.006 }); m.ball(0, 0.078, 1.6, 0.12, ACC2, { sy: 0.1 }); m.box(-0.3, 0.3, 0.012, 0.06, 2.17, 2.22, GLOW); return m;
  }),
  sun('window', 'window', 1.6, 0.6, 1.4, lod => {
    // A palm, a deckchair with a towel, a beach ball.
    const m = new KitMesh(lod), roll = dice(61), seg = [18, 9, 6][lod]; palm(m, -0.58, 0.3, 1.35, roll);
    for (const y of [0.1, 0.52]) { m.tube([[-0.18, y, 0], [0.46, y, 0.62]], 0.014, BEECH, { seg: 5, caps: true }); m.tube([[0.42, y, 0], [-0.22, y, 0.34]], 0.014, BEECH, { seg: 5, caps: true }); } const cloth: V3[][] = [[-0.21, 0.33], [-0.04, 0.2], [0.16, 0.25], [0.45, 0.61]].map(([x, z]) => [[x, 0.13, z], [x, 0.49, z]] as V3[]); m.loft(cloth, (r) => (r % 2 ? ACC : WHITE), { open: true, crisp: true }); m.loft(cloth.map(r => [...r].reverse()), (r) => (r % 2 ? ACC : WHITE), { open: true, crisp: true });
    m.lathe(0.62, 0.38, Array.from({ length: lod === 2 ? 5 : 11 }, (_, k) => { const a = -Math.PI / 2 + k / (lod === 2 ? 4 : 10) * Math.PI; return [Math.max(0.001, Math.cos(a) * 0.13), 0.13 + Math.sin(a) * 0.13] as const; }), (_, k) => [ACC, WHITE, ACC2, WHITE][Math.floor(k / (seg / 6)) % 4], { seg }); return m;
  }),
  // ---- Warung
  warung('window', 'window', 1.6, 0.6, 1.0, lod => {
    // At the glass: a warm case of dishes in steel pans, spekkoek and a jar of kroepoek beside it, boxes ready to be filled.
    const m = new KitMesh(lod), roll = dice(52), HOT = paint('#ffd9a0', { glow: true }), dishes = [['#b5482a', '#8f3420'], ['#d9a23a', '#e8c25a'], ['#4f7f35', '#6f9a45'], ['#6a3a22', '#824a2c'], ['#e8e0c8', '#f4eedd'], ['#d8702f', '#c4552a']].map(p => p.map(gl));
    m.box(-0.78, 0.3, 0.06, 0.56, 0, 0.16, STEEL, { r: 0.01, skip: '-z' }); for (let i = 0; i < 6; i++) { const x = -0.62 + (i % 3) * 0.36, y = 0.19 + (i > 2 ? 0.24 : 0), z = i > 2 ? 0.17 : 0.23; m.box(x - 0.165, x + 0.165, y - 0.11, y + 0.11, 0.16, z + 0.03, STEEL); m.box(x - 0.152, x + 0.152, y - 0.098, y + 0.098, z + 0.03, z + 0.046, dishes[i][0], { skip: '-z' }); if (lod < 2) for (let k = 0; k < (lod ? 6 : 15); k++) m.ball(x - 0.13 + ((k * 7) % 15) * 0.0186, y - 0.075 + (k % 4) * 0.05, z + 0.046, lod ? 0.036 : 0.017 + roll() * 0.012, dishes[i][k % 3 ? 1 : 0], { sx: 1.35, sz: 0.55 }); }
    m.box(-0.78, 0.3, 0.06, 0.42, 0.62, 0.65, STEEL, { r: 0.006 }); m.box(-0.74, 0.26, 0.34, 0.38, 0.608, 0.62, HOT); for (const x of [-0.775, 0.295]) m.box(x - 0.007, x + 0.007, 0.06, 0.54, 0.16, 0.62, PANE); if (lod < 2) for (const x of [-0.775, 0.295]) m.tube([[x, 0.55, 0.16], [x, 0.52, 0.42], [x, 0.41, 0.64]], 0.007, CHROME, { seg: 4 });
    // Kroepoek in a tall jar, a stack of boxes, a layered cake.
    m.lathe(0.46, 0.24, [[0.1, 0], [0.105, 0.3], [0.085, 0.34]], gl('#f3dcc0'), { seg: [14, 8, 5][lod] }); m.lathe(0.46, 0.24, [[0.09, 0.34], [0.09, 0.38]], ACC, { seg: [14, 8, 5][lod] }); if (!lod) for (let k = 0; k < 16; k++) m.ball(0.46 + Math.cos(k * 2.4) * 0.092, 0.24 + Math.abs(Math.sin(k * 2.4)) * 0.092, 0.04 + k * 0.017, 0.028, k % 3 ? gl('#fbeeda') : gl('#f0b8a0'), { sz: 0.6 });
    for (let k = 0; k < 4; k++) m.box(0.6, 0.76, 0.14, 0.34, k * 0.075, 0.07 + k * 0.075, WHITE, { r: 0.004 }); for (let k = 0; k < (lod === 2 ? 1 : 5); k++) m.box(0.42, 0.7, 0.42, 0.52, k * 0.018, 0.018 + k * (lod === 2 ? 0 : 0.018), k % 2 ? gl('#8a5228') : gl('#e6b765')); return m;
  }),
  warung('counter', 'floor', 2.5, 0.72, 1.5, lod => {
    // The glass case of a warung: bami, rice, sateh, roti, beans and egg in steel trays under the lamp.
    const m = new KitMesh(lod), roll = dice(67), DISH: Paint[][] = [['#d8a24a', '#c98a34', '#7a9a3a'], ['#f4efdf', '#ece4cc', '#f8f4ea'], ['#8a4a24', '#a85a2c', '#6a3418'], ['#e0b04a', '#c8782c', '#d89a3a'], ['#5a8a34', '#7aa444', '#c83a2a'], ['#c8402a', '#d85a34', '#a83022']].map(p => p.map(c => paint(c, { gloss: true })));
    m.box(-1.25, 1.25, 0.08, 0.6, 0.08, 0.92, FIX, { skip: '-z', step: 0.3 }); m.box(-1.2, 1.2, 0.12, 0.56, 0, 0.08, DARK); if (lod === 0) for (let i = 0; i < 32; i++) m.box(-1.235 + i * 0.0775, -1.18 + i * 0.0775, 0.6, 0.616, 0.12, 0.88, i % 8 === 7 ? ACC : FIX, { r: 0.008, skip: '-y' }); m.box(-1.28, 1.28, 0.02, 0.66, 0.92, 0.96, WOOD, { r: 0.012, step: 0.3 });
    m.box(-1.15, 0.45, 0.14, 0.62, 0.96, 0.985, STEEL); for (let i = 0; i < 6; i++) { const x = -1.02 + i * 0.262; m.box(x - 0.118, x + 0.118, 0.2, 0.58, 0.985, 1.02, STEEL); heap(m, x - 0.108, x + 0.108, 0.21, 0.57, 1.0, 1.05, DISH[i], roll, 0.02); } if (lod < 2) for (let k = 0; k < 4; k++) m.tube([[-0.58 + k * 0.05, 0.26, 1.08], [-0.58 + k * 0.05, 0.54, 1.06]], 0.005, BEECH, { seg: 4 });
    m.box(-1.15, 0.45, 0.14, 0.5, 1.34, 1.365, WOOD, { r: 0.006 }); m.box(-1.12, 0.42, 0.44, 0.47, 1.325, 1.34, GLOW); for (const x of [-1.145, 0.445]) m.box(x - 0.006, x + 0.006, 0.14, 0.62, 0.985, 1.34, PANE);
    for (let i = 0; i < 3; i++) { const x = 0.62 + i * 0.13; m.lathe(x, 0.34, [[0.04, 0.96], [0.042, 1.08], [0.036, 1.1], [0.036, 1.13]], k => (k > 1 ? gl('#d8b04a') : [gl('#b8302a'), gl('#7a3a1c'), gl('#e0902c')][i]), { seg: [10, 6, 5][lod] }); } m.box(1.0, 1.2, 0.26, 0.29, 1.02, 1.2, BLACK, { r: 0.01 }); m.box(1.08, 1.12, 0.25, 0.28, 0.96, 1.04, CHROME); return m;
  }),
  warung('wall', 'wall', 1.2, 0.36, 2.3, lod => {
    // Woven bamboo to the shoulder, a batik in its frame, one shelf of kroepoek tins and sambal.
    const m = new KitMesh(lod); m.rect([0.6, 0.012, 0], [-1.2, 0, 0], [0, 0, 2.3], SOFT, 0.3); const A = paint('#d8b478'), B = paint('#c49a5c'); m.box(-0.6, 0.6, 0.012, 0.02, 0, 1.1, A, { skip: '-y' }); if (lod < 2) { const s = lod ? 0.24 : 0.12; for (let r = 0; r * s < 1.05; r++) for (let i = 0; i < 1.2 / s; i++) if ((r + i) % 2) m.rect([0.6 - i * s, 0.026, r * s], [-s, 0, 0], [0, 0, s * 0.96], B, 9); } m.box(-0.6, 0.6, 0.012, 0.04, 1.1, 1.14, WOOD, { r: 0.006, skip: '-y' });
    board(m, -0.55, 0.55, 0.02, 0.24, 1.86, FIX, GLOW); for (let i = 0; i < 3; i++) { const x = -0.42 + i * 0.27; m.box(x - 0.09, x + 0.09, 0.05, 0.2, 1.86, 2.08, i % 2 ? gl('#e8c04a') : ACC, { r: 0.012 }); if (lod < 2) m.ball(x, 0.2, 1.97, 0.055, CHINA, { sy: 0.06 }); } for (let i = 0; i < 2; i++) m.lathe(0.32 + i * 0.12, 0.14, [[0.04, 1.86], [0.042, 1.98], [0.036, 2.0], [0.036, 2.03]], k => (k > 1 ? gl('#d8b04a') : gl('#b8302a')), { seg: [10, 6, 5][lod] });
    m.box(-0.34, 0.34, 0.014, 0.04, 1.28, 1.72, WOOD, { r: 0.008, skip: '-y' }); m.rect([0.31, 0.046, 1.31], [-0.62, 0, 0], [0, 0, 0.38], ACC2, 9); if (lod < 2) for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) { m.ball(-0.23 + i * 0.153, 0.052, 1.405 + r * 0.19, 0.062, (r + i) % 2 ? ACC : gl('#e8c04a'), { sy: 0.06 }); m.ball(-0.23 + i * 0.153, 0.057, 1.405 + r * 0.19, 0.026, CHINA, { sy: 0.1 }); } return m;
  }),
  warung('wall-menu', 'wall', 1.2, 0.36, 2.3, lod => {
    // A long chalkboard over the pass, pots and a rice cooker beneath.
    const m = new KitMesh(lod), roll = dice(71); m.rect([0.6, 0.012, 0], [-1.2, 0, 0], [0, 0, 2.3], SOFT, 0.3); base(m, 0.9); m.box(-0.57, 0.57, 0.014, 0.045, 1.42, 2.12, FIX, { r: 0.008, skip: '-y' }); m.rect([0.535, 0.051, 1.455], [-1.07, 0, 0], [0, 0, 0.63], paint('#26302c'), 0.3); if (lod < 2) for (let c = 0; c < 2; c++) for (let r = 0; r < 6; r++) { const z = 1.97 - r * 0.092, w = 0.15 + roll() * 0.13; m.rect([0.48 - c * 0.52, 0.0565, z], [-w, 0, 0], [0, 0, r ? 0.024 : 0.04], r ? paint('#ece8da') : ACC2, 9); if (r) m.rect([0.13 - c * 0.52, 0.0565, z], [-0.07, 0, 0], [0, 0, 0.024], paint('#ece8da'), 9); }
    m.lathe(-0.36, 0.2, [[0.13, 0.936], [0.15, 1.0], [0.15, 1.12], [0.1, 1.17], [0.03, 1.19]], CHINA, { seg: [16, 9, 6][lod] }); m.lathe(0.0, 0.2, [[0.12, 0.936], [0.13, 1.1], [0.135, 1.11]], STEEL, { seg: [16, 9, 6][lod] }); m.add(plant(lod, 0.34, ACC, roll), { at: [0.38, 0.2, 0.936] }); return m;
  }),
];
/** The rings of a loft the other way round, so its outside faces out. */
function s2(r: V3[][]): V3[][] { return r.map(q => [...q].reverse()); }
