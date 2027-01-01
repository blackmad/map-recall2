/** A brown cafe: a panelled bar with taps and stools, small tables under Persian rugs, beer, globes of light, old prints. */
import { ACC, ACC2, FIX, g, GLOW, SOFT, type Module } from '../common.js';
import { dice, KitMesh, paint, type Lod } from '../mesh.js';
import { BLACK, board, DARK } from '../pieces.js';
import { POSTER } from '../shopArt.js';
import { poster } from './posters.js';
import { chair } from './restaurant.js';

const WOOD = paint(2, { gloss: true }), BRASS = paint('#cda04c', { gloss: true }), BEER = paint('#e8a92e', { gloss: true }), FOAM = paint('#fdf6e4'), CHINA = paint('#f7f4ec', { gloss: true }), MIRROR = paint('#c9d1c8', { gloss: true });
const mod = (id: string, at: Module['at'], w: number, d: number, h: number, build: Module['build']): Module => ({ id: `bar-${id}`, trade: 'bar', w, d, h, at, build });

export function beer(m: KitMesh, x: number, y: number, z: number): void {
  if (m.lod === 2) { m.lathe(x, y, [[0.028, z], [0.036, z + 0.14]], BEER, { seg: 4 }); return; }
  m.lathe(x, y, [[0.028, z], [0.036, z + 0.115]], BEER, { cap1: false }); m.lathe(x, y, [[0.037, z + 0.113], [0.038, z + 0.135], [0.026, z + 0.147]], FOAM);
}
function wainscot(m: KitMesh): void {
  m.rect([0.6, 0.012, 1.2], [-1.2, 0, 0], [0, 0, 1.1], SOFT, 0.3); m.box(-0.6, 0.6, 0, 0.035, 0, 1.2, FIX, { skip: '-y-z', step: 0.3 }); m.box(-0.6, 0.6, 0, 0.075, 1.2, 1.235, FIX, { r: 0.008, skip: '-y' });
  if (m.lod === 0) for (let i = 0; i < 3; i++) m.box(-0.565 + i * 0.4, -0.235 + i * 0.4, 0.035, 0.05, 0.16, 1.1, FIX, { r: 0.012, skip: '-y' });
}
function picture(m: KitMesh, x: number, z: number, w: number, h: number, c: number, frame = FIX): void {
  m.box(x - w / 2, x + w / 2, 0.012, 0.045, z, z + h, frame, { r: 0.008, skip: '-y' }); m.rect([x + w / 2 - 0.035, 0.047, z + 0.035], [0.07 - w, 0, 0], [0, 0, h - 0.07], paint('#efe3c6'), 9);
  if (m.lod < 2) { m.rect([x + w / 2 - 0.06, 0.049, z + 0.06], [0.12 - w, 0, 0], [0, 0, (h - 0.12) * 0.4], g(c), 9); m.rect([x + w / 2 - 0.06, 0.049, z + 0.06 + (h - 0.12) * 0.4], [0.12 - w, 0, 0], [0, 0, (h - 0.12) * 0.6], g(c + 2), 9); m.box(x - 0.03, x + 0.02, 0.05, 0.052, z + 0.06 + (h - 0.12) * 0.3, z + h * 0.75, g(c + 5)); }
}
/** The rug that covers a brown cafe's table: bands of colour, fringed ends. */
function rug(m: KitMesh, w: number, d: number, z: number): void {
  const bands: Array<[number, ReturnType<typeof paint>]> = [[1, ACC], [0.86, ACC2], [0.76, g(0)], [0.5, g(4)], [0.36, ACC]];
  bands.forEach(([k, c], i) => m.rect([w / 2 * k, -d / 2 * k, z + 0.004 + i * 0.0016], [0, d * k, 0], [-w * k, 0, 0], c, 9));
  m.box(-w / 2, w / 2, -d / 2, d / 2, z - 0.09, z + 0.003, ACC, { skip: '-z' }); if (m.lod === 0) for (const s of [-1, 1]) for (let i = 0; i < 16; i++) m.box(-w / 2 + (i + 0.3) * w / 16, -w / 2 + (i + 0.7) * w / 16, s * d / 2 - 0.004, s * d / 2 + 0.004, z - 0.12, z - 0.09, CHINA, { skip: '+z' });
}
function stool(m: KitMesh, x: number, y: number): void {
  const n = m.lod ? 3 : 5; m.lathe(x, y, [[0.15, 0.7], [0.17, 0.715], [0.165, 0.75], [0.08, 0.765]], ACC, { seg: [14, 8, 5][m.lod] });
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) m.tube([[x + a * 0.09, y + b * 0.09, 0.71], [x + a * 0.15, y + b * 0.15, 0]], 0.014, FIX, { seg: n }); if (m.lod === 0) for (const [a, b, c, d] of [[-1, 1, 1, 1], [1, -1, 1, 1], [-1, -1, -1, 1], [-1, -1, 1, -1]]) m.tube([[x + a * 0.128, y + b * 0.128, 0.26], [x + c * 0.128, y + d * 0.128, 0.26]], 0.009, FIX, { seg: 4 });
}
function tableFor(lod: Lod, w: number, seats: ReadonlyArray<readonly [number, number]>, window = false): KitMesh {
  const m = new KitMesh(lod), h = 0.75, d = 0.7, cy = window ? 0.35 : 0.775, t = new KitMesh(lod); t.box(-w / 2, w / 2, -d / 2, d / 2, h - 0.04, h, WOOD, { r: 0.012, step: 0.25 }); for (const s of [-1, 1]) for (const q of [-1, 1]) t.tube([[s * (w / 2 - 0.06), q * (d / 2 - 0.06), h - 0.04], [s * (w / 2 - 0.05), q * (d / 2 - 0.05), 0]], [0.028, 0.02], FIX, { seg: lod ? 4 : 6 });
  rug(t, w * 0.94, d * 0.92, h); const z = h + 0.013;
  seats.forEach(([x, s], i) => { const gx = window ? s * 0.17 : x, gy = window ? 0.05 : s * 0.17; beer(t, gx + 0.05, gy, z); if (i % 2 === 0) { t.lathe(gx - 0.09, gy, [[0.05, z], [0.052, z + 0.004]], CHINA); } });
  t.lathe(0, 0, [[0.05, z], [0.075, z + 0.035], [0.066, z + 0.035]], CHINA, { cap1: false }); t.ball(0, 0, z + 0.035, 0.055, paint('#c98a3e'), { sz: 0.45 }); t.lathe(-0.16, 0.02, [[0.026, z], [0.034, z + 0.06]], g(3, { gloss: true })); t.ball(-0.16, 0.02, z + 0.075, 0.013, paint('#ffd48a', { glow: true }), { sz: 1.7 });
  m.add(t, { at: [0, cy, 0] });
  for (const [x, s] of seats) m.add(chair(lod, ACC, FIX), window ? { at: [s * (w / 2 + 0.2), cy, 0], yaw: s * Math.PI / 2 } : { at: [x, cy + s * (d / 2 + 0.2), 0], yaw: s > 0 ? Math.PI : 0 });
  return m;
}

export const BAR: Module[] = [
  mod('shelves', 'wall', 1.2, 0.3, 2.3, lod => {
    // Bottles on glass before an old mirror, casks on top.
    const m = new KitMesh(lod), roll = dice(3); wainscot(m); m.rect([0.54, 0.04, 1.27], [-1.08, 0, 0], [0, 0, 0.72], MIRROR, 0.4); for (const s of [-1, 1]) { m.box(s * 0.57 - 0.03, s * 0.57 + 0.03, 0, 0.24, 1.0, 2.05, FIX, { r: 0.01, skip: '-y' }); }
    m.box(-0.6, 0.6, 0, 0.3, 2.02, 2.08, FIX, { r: 0.01, skip: '-y' }); for (const z of [1.02, 1.36, 1.7]) { board(m, -0.54, 0.54, 0.03, 0.22, z, FIX, GLOW); for (let i = 0; i < 11; i++) { if (roll() < 0.1) continue; const x = -0.48 + i * 0.096, s = 0.75 + roll() * 0.2, c = g(Math.floor(roll() * 8), { gloss: true }); m.lathe(x, 0.13, [[0.036 * s, z], [0.037 * s, z + 0.17 * s], [0.014 * s, z + 0.225 * s], [0.014 * s, z + 0.29 * s]], c, lod === 2 ? { seg: 4 } : {}); if (lod === 0) m.lathe(x, 0.13, [[0.0385 * s, z + 0.05], [0.0385 * s, z + 0.11]], CHINA, { cap0: false, cap1: false }); } }
    for (const x of [-0.38, 0, 0.38]) { m.tube([[x, 0.02, 2.2], [x, 0.14, 2.2], [x, 0.26, 2.2]], [0.1, 0.12, 0.1], WOOD, { caps: true }); if (lod < 2) { m.tube([[x, 0.06, 2.2], [x, 0.075, 2.2]], 0.117, BRASS); m.tube([[x, 0.2, 2.2], [x, 0.215, 2.2]], 0.117, BRASS); m.ball(x, 0.265, 2.14, 0.018, BRASS); } } return m;
  }),
  mod('prints', 'wall', 1.2, 0.08, 2.3, lod => { const m = new KitMesh(lod); wainscot(m); poster(m, -0.33, 1.36, 0.38, POSTER.jazz, g(1), BLACK); poster(m, 0.08, 1.4, 0.32, POSTER.wijn, g(3)); poster(m, 0.41, 1.36, 0.26, POSTER.theater, g(5), BLACK); picture(m, 0.38, 1.84, 0.36, 0.28, 2); return m; }),
  mod('clock', 'wall', 1.2, 0.2, 2.3, lod => {
    // An enamel beer sign, a wall clock and a row of coats.
    const m = new KitMesh(lod); wainscot(m); m.box(-0.5, 0.06, 0.012, 0.04, 1.72, 2.08, ACC2, { r: 0.012, skip: '-y' }); m.box(-0.46, 0.02, 0.04, 0.043, 1.76, 2.04, ACC, { skip: '-y' }); beer(m, -0.22, 0.07, 1.8); m.box(-0.5, 0.06, 0.012, 0.04, 1.5, 1.6, FIX, { r: 0.006, skip: '-y' });
    const k = [20, 10, 6][lod], ring = (r: number, y: number) => Array.from({ length: k }, (_, i) => [0.34 - Math.cos(i / k * Math.PI * 2) * r, y, 1.84 + Math.sin(i / k * Math.PI * 2) * r] as [number, number, number]); m.loft([ring(0.19, 0.012), ring(0.19, 0.06), ring(0.165, 0.07)], FIX, { cap1: false }); m.loft([ring(0.166, 0.05), ring(0.165, 0.062)], CHINA, { cap1: true }); m.box(0.333, 0.347, 0.064, 0.068, 1.83, 1.96, BLACK); m.box(0.26, 0.345, 0.064, 0.068, 1.834, 1.848, BLACK);
    for (let i = 0; i < 4; i++) { const x = -0.43 + i * 0.14; m.tube([[x, 0.03, 1.56], [x, 0.09, 1.54], [x, 0.1, 1.57]], 0.008, BRASS, { seg: 4 }); if (i % 3 !== 1) m.lathe(x, 0.12, [[0.075, 1.0], [0.09, 1.1], [0.07, 1.42], [0.02, 1.54]], g(i + 2)); } return m;
  }),
  mod('counter', 'floor', 2.5, 0.62, 1.45, lod => {
    // The bar itself: panelled oak, a brass rail, the beer engine, glasses; four stools on the street side.
    const m = new KitMesh(lod); m.box(-1.25, 1.25, 0.02, 0.5, 0.08, 1.04, FIX, { skip: '-z', step: 0.3 }); m.box(-1.2, 1.2, 0.05, 0.46, 0, 0.08, DARK, { skip: '-z+z' }); if (lod < 2) for (let i = 0; i < 6; i++) m.box(-1.2 + i * 0.405, -0.83 + i * 0.405, 0.5, 0.518, 0.2, 0.94, FIX, { r: 0.014, skip: '-y' });
    m.box(-1.3, 1.3, -0.02, 0.6, 1.04, 1.09, WOOD, { r: 0.016, step: 0.3 }); m.tube([[-1.2, 0.58, 0.18], [1.2, 0.58, 0.18]], 0.018, BRASS, { seg: lod ? 4 : 6 });
    m.box(-0.5, 0.1, 0.18, 0.34, 1.09, 1.11, BRASS, { r: 0.004 }); for (const x of [-0.4, 0.0]) m.lathe(x, 0.26, [[0.035, 1.1], [0.028, 1.13], [0.028, 1.34]], BRASS); m.tube([[-0.46, 0.26, 1.36], [0.06, 0.26, 1.36]], 0.038, BRASS, { caps: true }); for (const x of [-0.36, -0.2, -0.04]) { m.tube([[x, 0.3, 1.36], [x, 0.32, 1.27]], 0.01, BRASS, { seg: 4 }); m.lathe(x, 0.28, [[0.012, 1.38], [0.02, 1.46], [0.012, 1.52]], BLACK); }
    for (let i = 0; i < 8; i++) { const x = 0.4 + (i % 4) * 0.09, y = 0.16 + (i >> 2) * 0.09; m.lathe(x, y, [[0.03, 1.09], [0.037, 1.23]], paint('#d9e4e0', { gloss: true }), lod === 2 ? { seg: 4 } : {}); } beer(m, -0.85, 0.44, 1.09); beer(m, 0.95, 0.42, 1.09); beer(m, 0.82, 0.46, 1.09); m.box(-1.12, -0.98, 0.1, 0.26, 1.09, 1.2, g(1), { r: 0.01 });
    for (const x of [-0.95, -0.35, 0.3, 0.9]) stool(m, x, 0.92); return m;
  }),
  mod('table', 'floor', 0.8, 1.55, 1, lod => tableFor(lod, 0.75, [[0, -1], [0, 1]])),
  mod('table-four', 'floor', 1.2, 1.55, 1, lod => tableFor(lod, 1.15, [[-0.3, -1], [0.3, -1], [-0.3, 1], [0.3, 1]])),
  mod('window-table', 'window', 1.6, 0.72, 1, lod => tableFor(lod, 0.7, [[0, -1], [0, 1]], true)),
  mod('globe', 'hang', 0.4, 0.4, 0.8, lod => { const m = new KitMesh(lod), z = -0.62; m.tube([[0, 0, 0], [0, 0, z + 0.14]], 0.009, BRASS, { seg: 4 }); m.lathe(0, 0, [[0.07, z + 0.1], [0.05, z + 0.15], [0.015, z + 0.18]], BRASS); m.ball(0, 0, z, 0.13, GLOW); return m; }),
];
