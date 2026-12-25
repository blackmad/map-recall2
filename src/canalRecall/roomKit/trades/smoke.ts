/** The tobacconist (cigars in their boxes, pipes, a wall of packs) and the smartshop (mushrooms, cactuses, seed packets). Both sold books and jars. */
import { ACC, ACC2, backPanel, FIX, g, GLOW, SOFT, type Module } from '../common.js';
import { dice, KitMesh, paint, type Paint } from '../mesh.js';
import { BLACK, board, CHROME, DARK, plinth, WHITE } from '../pieces.js';

const mod = (id: string, at: Module['at'], w: number, d: number, h: number, build: Module['build']): Module => ({ id: `smoke-${id}`, trade: 'smoke', w, d, h, at, build });
const gl = (c: string): Paint => paint(c, { gloss: true });
const CIGAR = ['#6a3f22', '#7a4a2a', '#5a3218'].map(c => paint(c)), CEDAR = paint('#c08a52'), CEDAR_IN = paint('#d8a870'), GOLD = gl('#d0a23c'), BRIAR = [gl('#8a3f22'), gl('#5a2a1a'), gl('#a85a2c')], LABEL = paint('#f6efdd'), STEM = paint('#efe3c8'), SPOT = paint('#fbf6ea'), CACTUS = ['#4f8f4a', '#3f7a52', '#6aa04a'].map(c => paint(c)), CLAY = paint('#c4683f'), SOIL = paint('#4a3424');

/** A cedar box standing open, lid up behind, cigars side by side with their bands in line. */
function cigars(m: KitMesh, x: number, y: number, z: number, w: number, i: number): void {
  m.box(x - w / 2, x + w / 2, y, y + 0.2, z, z + 0.055, CEDAR, { r: m.lod ? 0 : 0.004 }); m.box(x - w / 2, x + w / 2, y - 0.012, y, z, z + 0.24, CEDAR, { r: m.lod ? 0 : 0.004 }); m.box(x - w / 2 + 0.012, x + w / 2 - 0.012, y, y + 0.003, z + 0.075, z + 0.225, [ACC, ACC2, WHITE][i % 3]); if (m.lod === 0) { m.box(x - w * 0.22, x + w * 0.22, y + 0.003, y + 0.005, z + 0.11, z + 0.19, GOLD); m.box(x - w * 0.17, x + w * 0.17, y + 0.005, y + 0.007, z + 0.125, z + 0.175, LABEL); }
  const n = m.lod === 2 ? 1 : Math.round(w / 0.036); if (m.lod === 2) { m.box(x - w / 2 + 0.01, x + w / 2 - 0.01, y + 0.01, y + 0.19, z + 0.055, z + 0.075, CIGAR[1]); return; }
  for (let k = 0; k < n; k++) { const cx = x - w / 2 + (k + 0.5) * w / n; m.tube([[cx, y + 0.012, z + 0.062], [cx, y + 0.17, z + 0.062], [cx, y + 0.19, z + 0.062]], [0.0155, 0.0155, 0.008], CIGAR[(k + i) % 3], { caps: true, seg: m.lod ? 4 : 7 }); m.box(cx - 0.0162, cx + 0.0162, y + 0.13, y + 0.148, z + 0.06, z + 0.079, i % 2 ? GOLD : ACC); }
}
/** A briar pipe seen from the side, bowl to -x. */
function pipe(m: KitMesh, x: number, y: number, z: number, i: number, s = 1): void {
  const t = new KitMesh(m.lod), c = BRIAR[i % 3]; t.lathe(-0.06, 0, [[0.012, 0], [0.027, 0.018], [0.029, 0.05], [0.025, 0.075]], c); if (m.lod < 2) t.lathe(-0.06, 0, [[0.018, 0.0755], [0.002, 0.076]], BLACK); t.tube([[-0.05, 0, 0.014], [0.0, 0, 0.03], [0.04, 0, 0.05]], [0.015, 0.011, 0.01], c); t.tube([[0.04, 0, 0.05], [0.08, 0, 0.066], [0.115, 0, 0.066]], [0.0095, 0.008, 0.006], BLACK, { caps: true }); m.add(t, { at: [x, y, z], s });
}
/** A mushroom, its cap red with white spots or plain brown. */
function mushroom(m: KitMesh, x: number, y: number, z: number, h: number, cap: Paint, spots: boolean): void {
  const r = h * 0.42, seg = [18, 9, 6][m.lod]; m.lathe(x, y, [[h * 0.13, z], [h * 0.09, z + h * 0.3], [h * 0.08, z + h * 0.7]], STEM, { seg: [12, 7, 5][m.lod] }); m.lathe(x, y, [[h * 0.08, z + h * 0.66], [r, z + h * 0.6]], STEM, { seg, cap0: false, cap1: false }); m.lathe(x, y, [[r, z + h * 0.6], [r * 0.97, z + h * 0.7], [r * 0.72, z + h * 0.87], [r * 0.36, z + h * 0.97], [0.002, z + h]], cap, { seg });
  if (spots && m.lod < 2) for (let k = 0, n = m.lod ? 6 : 12; k < n; k++) { const a = k * 2.4, q = Math.sqrt((k + 0.6) / n) * 0.92; m.ball(x + Math.cos(a) * r * q, y + Math.sin(a) * r * q, z + h * (0.99 - 0.33 * q ** 2.6), h * 0.045 * (1 + (k % 3) * 0.25), SPOT, { sz: 0.6 }); }
}
function cactus(m: KitMesh, x: number, y: number, z: number, h: number, i: number): void {
  const r = h * 0.16, c = CACTUS[i % 3], seg = [14, 8, 5][m.lod], dark = paint(['#3f7a3c', '#326544', '#568a3a'][i % 3]); m.lathe(x, y, [[r * 0.95, z], [r * 1.35, z + h * 0.24], [r * 1.45, z + h * 0.24], [r * 1.45, z + h * 0.29]], CLAY, { seg }); m.lathe(x, y, [[r * 1.3, z + h * 0.27], [r * 0.4, z + h * 0.28]], SOIL, { seg });
  const col = (px: number, z0: number, z1: number, rr: number): void => { m.lathe(px, y, [[rr * 0.85, z0], [rr, z0 + (z1 - z0) * 0.3], [rr, z0 + (z1 - z0) * 0.75], [rr * 0.7, z1 - rr * 0.3], [0.002, z1]], (_, k) => (k % 2 ? c : dark), { seg }); };
  if (i % 3 === 2) { m.ball(x, y, z + h * 0.46, r * 1.35, c, { sz: 0.95 }); m.ball(x, y, z + h * 0.66, r * 0.32, gl('#e85a8a')); return; } col(x, z + h * 0.26, z + h, r * 0.85); if (m.lod < 2) for (const s of [-1, 1]) { m.tube([[x + s * r * 0.6, y, z + h * (s > 0 ? 0.5 : 0.6)], [x + s * r * 1.7, y, z + h * (s > 0 ? 0.52 : 0.62)], [x + s * r * 1.8, y, z + h * (s > 0 ? 0.76 : 0.84)]], [r * 0.4, r * 0.42, r * 0.36], c, { caps: true }); }
}
const lower = (m: KitMesh): void => { m.box(-0.59, 0.59, 0.012, 0.36, 0.04, 0.78, FIX, { r: 0.012, skip: '-y-z', step: 0.3 }); m.box(-0.6, 0.6, 0.012, 0.38, 0.78, 0.815, FIX, { r: 0.008 }); };

export const SMOKE: Module[] = [
  mod('window-cigars', 'window', 1.6, 0.6, 0.9, lod => {
    const m = new KitMesh(lod); m.box(-0.78, 0.78, 0.02, 0.28, 0, 0.36, FIX, { r: 0.01, skip: '-z', step: 0.3 }); m.box(-0.78, 0.78, 0.28, 0.58, 0, 0.1, FIX, { r: 0.01, skip: '-z', step: 0.3 });
    for (let i = 0; i < 4; i++) cigars(m, -0.57 + i * 0.38, 0.05, 0.36, 0.33, i); cigars(m, -0.55, 0.33, 0.1, 0.36, 1); cigars(m, 0.56, 0.33, 0.1, 0.36, 2);
    // Pipes on their rail between the boxes, an ashtray, two lighters.
    m.box(-0.3, 0.3, 0.34, 0.42, 0.1, 0.125, BRIAR[1], { r: 0.006 }); for (let i = 0; i < 3; i++) pipe(m, -0.19 + i * 0.2, 0.38, 0.125, i, 1.35); m.lathe(-0.12, 0.51, [[0.05, 0.1], [0.075, 0.135], [0.062, 0.135], [0.05, 0.115]], gl('#7a9aa8'), { seg: [16, 8, 6][lod] }); if (lod < 2) for (const x of [0.06, 0.13, 0.2]) { m.box(x - 0.018, x + 0.018, 0.49, 0.51, 0.1, 0.165, g(Math.round(x * 30), { gloss: true }), { r: 0.004 }); m.box(x - 0.018, x + 0.018, 0.49, 0.51, 0.166, 0.185, CHROME); } return m;
  }),
  mod('wall-packs', 'wall', 1.2, 0.38, 2.3, lod => {
    // Packs edge to edge in their racks, tins of rolling tobacco under them, a cupboard below.
    const m = new KitMesh(lod), roll = dice(97); backPanel(m, 1.2, 2.3, SOFT, 0.7); lower(m); for (let i = 0; i < 6; i++) m.lathe(-0.48 + i * 0.19, 0.2, [[0.07, 0.816], [0.07, 0.94], [0.074, 0.94], [0.074, 0.965]], k => (k > 1 ? GOLD : g(i >> 1, { gloss: true })), { seg: [12, 7, 5][lod] });
    for (let r = 0; r < 7; r++) { const z = 1.06 + r * 0.17; m.box(-0.58, 0.58, 0.02, 0.17, z - 0.014, z, DARK, { skip: '-y' }); const n = lod === 2 ? 5 : 15; for (let i = 0, c = 0; i < n; i++) { if (i % (lod === 2 ? 1 : 3) === 0) c = Math.floor(roll() * 9); const x = -0.57 + (i + 0.5) * 1.14 / n, w = 1.14 / n * 0.47; m.box(x - w, x + w, 0.06, 0.15, z, z + 0.115, c === 8 ? WHITE : g(c), { skip: '-y-z' }); if (lod === 0) m.box(x - w, x + w, 0.15, 0.1515, z + 0.07, z + 0.1, c % 2 ? WHITE : DARK, { skip: '-y' }); } }
    m.box(-0.6, 0.6, 0.01, 0.19, 2.25, 2.3, FIX, { r: 0.008, skip: '-y' }); m.rect([0.57, 0.186, 2.248], [0, -0.1, 0], [-1.14, 0, 0], GLOW); return m;
  }),
  mod('wall-humidor', 'wall', 1.2, 0.38, 2.3, lod => {
    // A lit cedar cabinet, box upon box, some open to show the cigars.
    const m = new KitMesh(lod); backPanel(m, 1.2, 2.3, CEDAR, 0.7); lower(m); for (let i = 0; i < 3; i++) cigars(m, -0.38 + i * 0.38, 0.13, 0.816, 0.32, i); for (let r = 0; r < 3; r++) { const z = 1.2 + r * 0.36; board(m, -0.58, 0.58, 0.02, 0.27, z, CEDAR_IN, GLOW); for (let i = 0; i < 4; i++) { const x = -0.43 + i * 0.287; if ((i + r) % 2) cigars(m, x, 0.04, z, 0.25, i + r); else for (let q = 0; q < 3; q++) { m.box(x - 0.115, x + 0.115, 0.05, 0.23, z + q * 0.072, z + q * 0.072 + 0.068, q % 2 ? CEDAR : BRIAR[2], { r: lod ? 0 : 0.004 }); if (lod < 2) m.box(x - 0.045, x + 0.045, 0.23, 0.2325, z + q * 0.072 + 0.012, z + q * 0.072 + 0.056, [ACC, LABEL, ACC2][(q + i) % 3], { skip: '-y' }); } } } return m;
  }),
  mod('window-smart', 'window', 1.6, 0.6, 1, lod => {
    // A great red mushroom among smaller ones, cactuses in pots, grow kits stacked behind.
    const m = new KitMesh(lod), RED = gl('#d8362c'), TAN = paint('#c08a4e'); for (const [x, y, h] of [[-0.6, 0.18, 0.3], [0.2, 0.18, 0.24], [0.62, 0.18, 0.38]] as const) plinth(m, x, y, 0.32, 0.28, h, FIX); mushroom(m, -0.2, 0.28, 0, 0.72, RED, true); mushroom(m, 0.02, 0.44, 0, 0.32, RED, true); mushroom(m, -0.38, 0.47, 0, 0.26, RED, true);
    cactus(m, -0.6, 0.18, 0.3, 0.46, 0); cactus(m, 0.62, 0.18, 0.38, 0.4, 1); cactus(m, 0.4, 0.46, 0, 0.3, 2); cactus(m, -0.65, 0.46, 0, 0.26, 2);
    for (let q = 0; q < 2; q++) { m.box(0.07, 0.33, 0.08, 0.28, 0.24 + q * 0.155, 0.39 + q * 0.155, q ? ACC : ACC2, { r: 0.004 }); if (lod < 2) m.box(0.12, 0.28, 0.28, 0.2825, 0.27 + q * 0.155, 0.36 + q * 0.155, LABEL, { skip: '-y' }); }
    // The kit itself: a clear tub of soil with a flush of brown caps.
    m.box(0.56, 0.78, 0.4, 0.56, 0, 0.09, gl('#dfe8e4'), { r: 0.008 }); m.box(0.57, 0.77, 0.41, 0.55, 0.09, 0.1, SOIL); for (let k = 0; k < (lod === 2 ? 3 : 9); k++) mushroom(m, 0.6 + (k % 3) * 0.07, 0.44 + Math.floor(k / 3) * 0.04, 0.095, 0.1 + ((k * 7) % 4) * 0.018, TAN, false); return m;
  }),
  mod('wall-smart', 'wall', 1.2, 0.38, 2.3, lod => {
    // Seed packets on pegs, kits and little bottles on lit shelves, mushrooms along the top.
    const m = new KitMesh(lod), RED = gl('#d8362c'); backPanel(m, 1.2, 2.3, SOFT, 0.7); lower(m); for (let r = 0; r < 2; r++) for (let i = 0, n = lod === 2 ? 4 : 8; i < n; i++) { const x = -0.57 + (i + 0.5) * 1.14 / n, z = 0.9 + r * 0.27, w = 0.052 * 8 / n; m.box(x - w, x + w, 0.02, 0.06, z, z + 0.2, g((i >> 1) + r * 3), { skip: '-y' }); if (lod < 2) { m.box(x - w * 0.75, x + w * 0.75, 0.06, 0.0615, z + 0.03, z + 0.11, LABEL, { skip: '-y' }); m.ball(x, 0.062, z + 0.072, 0.02, CACTUS[(i + r) % 3], { sy: 0.2 }); } }
    board(m, -0.58, 0.58, 0.02, 0.27, 1.5, FIX, GLOW); for (let i = 0; i < 4; i++) { const x = -0.43 + i * 0.287; m.box(x - 0.11, x + 0.11, 0.05, 0.22, 1.5, 1.66, i % 2 ? ACC : ACC2, { r: lod ? 0 : 0.004 }); if (lod < 2) m.box(x - 0.07, x + 0.07, 0.22, 0.2225, 1.53, 1.63, LABEL, { skip: '-y' }); if (lod === 0) m.ball(x, 0.224, 1.585, 0.028, RED, { sy: 0.12, sz: 0.8 }); }
    board(m, -0.58, 0.58, 0.02, 0.27, 1.76, FIX, GLOW); for (let i = 0; i < 9; i++) m.lathe(-0.5 + i * 0.125, 0.15, [[0.032, 1.76], [0.032, 1.85], [0.014, 1.88], [0.014, 1.92]], k => (k > 1 ? BLACK : gl(i % 3 ? '#7a4a22' : '#3f6a7a')), { seg: [9, 6, 4][lod] });
    board(m, -0.58, 0.58, 0.02, 0.27, 2.0, FIX, GLOW); for (let i = 0; i < 5; i++) mushroom(m, -0.46 + i * 0.23, 0.15, 2.0, i % 2 ? 0.2 : 0.27, i % 2 ? paint('#c08a4e') : RED, !(i % 2)); return m;
  }),
];
