/**
 * A sit-down restaurant: laid tables with chairs, a buttoned bench along the wall under mirrors and pictures, a back bar,
 * a kitchen hatch, wine. No order counter, no till and no lit menu: guests are served at the table.
 */
import { ACC, ACC2, backPanel, FIX, g, GLOW, SOFT, type Module } from '../common.js';
import { dice, KitMesh, paint, type Lod, type Paint } from '../mesh.js';
import { BLACK, board, CHROME, DARK, plant, WHITE } from '../pieces.js';
import { POSTER } from '../shopArt.js';
import { poster } from './posters.js';

const CHINA = paint('#f7f4ec', { gloss: true }), CRYSTAL = paint('#d5e1e0', { gloss: true }), WINE = paint('#7d1f2f', { gloss: true }), LEAF = paint('#5f8f4a');
const BRASS = paint('#c79a4a', { gloss: true }), FLAME = paint('#ffd48a', { glow: true }), MIRROR = paint('#c3cfcd', { gloss: true }), STEEL = paint('#b9bec0', { gloss: true });
const WOOD = paint(2, { gloss: true });

/** A dining chair facing +y, its seat's middle at the origin. */
export function chair(lod: Lod, seat: Paint, frame: Paint): KitMesh {
  const m = new KitMesh(lod), h = 0.46;
  m.box(-0.2, 0.2, -0.2, 0.2, h - 0.05, h, seat, { r: 0.022, skip: lod ? '-z' : '' });
  for (const s of [-1, 1]) {
    m.tube([[s * 0.17, 0.17, 0], [s * 0.18, 0.17, h - 0.04]], 0.015, frame, { seg: lod ? 3 : 5 });
    m.tube([[s * 0.18, -0.23, 0], [s * 0.18, -0.18, h - 0.03], [s * 0.18, -0.25, 0.9]], 0.016, frame, { seg: lod ? 3 : 5 });
  }
  if (lod === 2) { m.box(-0.18, 0.18, -0.25, -0.21, 0.62, 0.9, frame); return m; }
  m.box(-0.19, 0.19, -0.258, -0.232, 0.8, 0.91, frame, { r: 0.01 }); m.box(-0.18, 0.18, -0.236, -0.214, 0.6, 0.65, frame, { r: 0.008 });
  if (lod === 0) for (let i = 0; i < 4; i++) m.box(-0.12 + i * 0.08 - 0.011, -0.12 + i * 0.08 + 0.011, -0.24, -0.225, 0.64, 0.81, frame);
  return m;
}
export function wineGlass(m: KitMesh, x: number, y: number, z: number, wine: Paint | null): void {
  if (m.lod === 2) { m.lathe(x, y, [[0.008, z], [0.03, z + 0.12], [0.026, z + 0.19]], CRYSTAL, { seg: 4 }); return; }
  m.lathe(x, y, [[0.032, z], [0.03, z + 0.004], [0.005, z + 0.01], [0.005, z + 0.085], [0.03, z + 0.115]], CRYSTAL, { cap1: false });
  m.lathe(x, y, [[0.03, z + 0.115], [0.036, z + 0.145]], wine ?? CRYSTAL, { cap1: !!wine }); m.lathe(x, y, [[0.036, z + 0.145], [0.03, z + 0.195]], CRYSTAL);
}
/** One place at the table: plate, folded napkin, cutlery, a glass; the guest sits at -y. */
function place(lod: Lod, napkin: Paint, wine: Paint | null): KitMesh {
  const m = new KitMesh(lod);
  m.lathe(0, 0, [[0.07, 0], [0.125, 0.012], [0.122, 0.015], [0.08, 0.008]], CHINA, { seg: [16, 8, 5][lod] });
  if (lod === 2) { wineGlass(m, 0.13, 0.14, 0, wine); return m; }
  m.lathe(0, 0, [[0.05, 0.01], [0.034, 0.045], [0.012, 0.115]], napkin, { seg: 4 });
  for (const [x, w] of [[-0.155, 0.012], [0.155, 0.008], [0.175, 0.01]] as const) m.box(x - w, x + w, -0.09, 0.09, 0, 0.004, CHROME, { skip: '-z' });
  wineGlass(m, 0.13, 0.15, 0, wine);
  return m;
}
function candle(m: KitMesh, x: number, y: number, z: number): void {
  m.lathe(x, y, [[0.03, z], [0.036, z + 0.05], [0.034, z + 0.062]], ACC2, { cap1: true }); m.ball(x, y, z + 0.078, 0.014, FLAME, { sz: 1.7 });
}
function posy(m: KitMesh, x: number, y: number, z: number, i: number): void {
  m.lathe(x, y, [[0.024, z], [0.034, z + 0.04], [0.016, z + 0.09], [0.02, z + 0.1]], g(i, { gloss: true }), { cap1: false });
  if (m.lod < 2) for (let k = 0; k < 3; k++) { const dx = (k - 1) * 0.035; m.tube([[x, y, z + 0.09], [x + dx, y, z + 0.2]], 0.0025, LEAF, { seg: 3 }); m.ball(x + dx * 1.05, y, z + 0.21, 0.02, g(i + k + 1)); }
}
/** A square of cloth falling over a table's edge, its hem a little wavy. */
function cloth(m: KitMesh, x0: number, x1: number, y0: number, y1: number, z: number, c: Paint, drop = 0.24): void {
  if (m.lod === 2) { m.box(x0, x1, y0, y1, z - drop, z, c, { skip: '-z' }); return; }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, a = (x1 - x0) / 2, b = (y1 - y0) / 2, n = m.lod ? 16 : 40;
  const ring = (out: number, zz: number, wave: number) => Array.from({ length: n }, (_, i) => {
    const t = i / n * Math.PI * 2, c0 = Math.cos(t), s0 = Math.sin(t), k = 1 / Math.max(Math.abs(c0), Math.abs(s0)) ** 0.94, o = 1 + out + wave * Math.sin(i * Math.PI / 2.5);
    return [cx + c0 * k * a * o, cy + s0 * k * b * o, zz] as [number, number, number];
  });
  m.loft([ring(0.05, z - drop, 0.022), ring(0.03, z - drop * 0.5, 0.012), ring(0.012, z - 0.012, 0), ring(-0.004, z, 0)], c, { cap1: true });
}
/** Buttoned bench, back at y = 0. */
function banquette(m: KitMesh, w: number, c: Paint): void {
  m.box(-w / 2, w / 2, 0.02, 0.5, 0.06, 0.34, FIX, { skip: '-y-z', step: 0.3 }); m.box(-w / 2 + 0.02, w / 2 - 0.02, 0.04, 0.45, 0, 0.06, DARK, { skip: '-y-z+z' });
  const n = 3;
  for (let i = 0; i < n; i++) { const x0 = -w / 2 + w * i / n + 0.004, x1 = -w / 2 + w * (i + 1) / n - 0.004; m.box(x0, x1, 0.1, 0.54, 0.34, 0.46, c, { r: 0.035, skip: '-y-z' }); m.box(x0, x1, 0.02, 0.15, 0.46, 0.96, c, { r: 0.04, skip: '-y-z' }); }
  if (m.lod === 0) for (let i = 0; i < 6; i++) for (let r = 0; r < 2; r++) m.ball(-w / 2 + (i + 0.5) * w / 6, 0.153, 0.62 + r * 0.17, 0.011, BRASS, { sy: 0.6 });
  m.box(-w / 2, w / 2, 0.012, 0.17, 0.96, 1.0, FIX, { r: 0.008, skip: '-y' });
}
function wall(m: KitMesh): void { m.rect([0.6, 0.012, 1], [-1.2, 0, 0], [0, 0, 1.3], SOFT, 0.3); }
function framed(m: KitMesh, x: number, z: number, w: number, h: number, draw: (x0: number, z0: number, w: number, h: number) => void): void {
  m.box(x - w / 2, x + w / 2, 0.012, 0.045, z, z + h, FIX, { r: 0.008, skip: '-y' }); draw(x - w / 2 + 0.035, z + 0.035, w - 0.07, h - 0.07);
}
const sheet = (m: KitMesh, x0: number, z0: number, w: number, h: number, c: Paint, y = 0.047): void => { m.rect([x0 + w, y, z0], [-w, 0, 0], [0, 0, h], c, 9); };
function sconce(m: KitMesh, x: number, z: number): void {
  m.box(x - 0.025, x + 0.025, 0.012, 0.03, z - 0.05, z + 0.05, BRASS); m.tube([[x, 0.03, z], [x, 0.09, z - 0.01], [x, 0.1, z + 0.03]], 0.007, BRASS, { seg: 4 });
  m.lathe(x, 0.1, [[0.055, z + 0.03], [0.036, z + 0.13]], GLOW, { seg: [12, 7, 4][m.lod] });
}
function bottle(m: KitMesh, x: number, y: number, z: number, c: Paint, s = 1): void {
  if (m.lod === 2) { m.lathe(x, y, [[0.034 * s, z], [0.034 * s, z + 0.19 * s], [0.012 * s, z + 0.3 * s]], c, { seg: 4 }); return; }
  m.lathe(x, y, [[0.036 * s, z], [0.037 * s, z + 0.17 * s], [0.014 * s, z + 0.225 * s], [0.014 * s, z + 0.29 * s]], c);
  if (m.lod === 0) m.lathe(x, y, [[0.0382 * s, z + 0.05 * s], [0.0382 * s, z + 0.13 * s]], CHINA, { cap0: false, cap1: false });
}
const GLASSES = [WINE, null, paint('#e6c766', { gloss: true }), null];
/** A table for two or four, laid; its middle at y = d / 2. */
function table(lod: Lod, w: number, seats: ReadonlyArray<readonly [number, number, number]>, d: number, top: 'cloth' | 'wood', seed: number, chairs = true): KitMesh {
  const m = new KitMesh(lod), h = 0.75, hw = w / 2, cy = d / 2, half = 0.36;
  if (top === 'cloth') { cloth(m, -hw, hw, cy - half, cy + half, h, CHINA); } else m.box(-hw, hw, cy - half, cy + half, h - 0.04, h, WOOD, { r: 0.012, step: 0.25 });
  for (const s of w > 1 ? [-1, 1] : [0]) { const x = s * (hw - 0.22); m.lathe(x, cy, [[0.2, 0], [0.19, 0.02], [0.03, 0.04], [0.028, h - 0.04]], BLACK, { cap1: false }); }
  seats.forEach(([x, side, turn], i) => {
    m.add(place(lod, i % 2 ? ACC2 : ACC, GLASSES[(i + seed) % 4]), { at: [x, cy + side * 0.21, h], yaw: side > 0 ? Math.PI : 0 });
    if (chairs) m.add(chair(lod, ACC, FIX), { at: [x, cy + side * (half + 0.2), 0], yaw: (side > 0 ? Math.PI : 0) + turn });
  });
  candle(m, w > 1 ? 0 : 0.2, cy + 0.02, h); posy(m, w > 1 ? 0.12 : -0.22, cy - 0.01, h, seed);
  return m;
}
const mod = (id: string, at: Module['at'], w: number, d: number, h: number, build: Module['build']): Module => ({ id: `restaurant-${id}`, trade: 'restaurant', w, d, h, at, build });

export const RESTAURANT: Module[] = [
  mod('bench-mirror', 'wall', 1.2, 0.55, 2.3, lod => { const m = new KitMesh(lod); wall(m); banquette(m, 1.2, ACC); framed(m, 0.12, 1.18, 0.8, 0.86, (x, z, w, h) => { sheet(m, x, z, w, h, MIRROR); if (lod < 2) sheet(m, x + 0.05, z + 0.08, 0.05, h - 0.16, WHITE, 0.0475); }); sconce(m, -0.45, 1.58); return m; }),
  mod('bench-prints', 'wall', 1.2, 0.55, 2.3, lod => {
    const m = new KitMesh(lod); wall(m); banquette(m, 1.2, ACC); poster(m, -0.36, 1.2, 0.42, POSTER.sea, g(1)); poster(m, 0.36, 1.3, 0.4, POSTER.bloemen, g(2));
    for (const [x, z, w, h, c] of [[0.02, 1.34, 0.24, 0.3, 4]] as const) framed(m, x, z, w, h, (x0, z0, ww, hh) => {
      sheet(m, x0, z0, ww, hh, CHINA); sheet(m, x0 + 0.03, z0 + 0.03, ww - 0.06, (hh - 0.06) * 0.45, g(c), 0.048); sheet(m, x0 + 0.03, z0 + 0.03 + (hh - 0.06) * 0.45, ww - 0.06, (hh - 0.06) * 0.55, g(c + 3), 0.048);
      if (lod === 0) m.ball(x0 + ww * 0.62, 0.048, z0 + hh * 0.62, 0.045, g(c + 1), { sy: 0.03 });
    });
    return m;
  }),
  // The bar where drinks are poured: bottles before a mirror over a panelled counter with taps; nobody orders here.
  mod('back-bar', 'wall', 1.2, 0.62, 2.3, lod => {
    const m = new KitMesh(lod), roll = dice(19); wall(m); m.rect([0.56, 0.02, 1.16], [-1.12, 0, 0], [0, 0, 1], MIRROR, 0.4);
    for (const z of [1.2, 1.56, 1.9]) { board(m, -0.6, 0.6, 0.02, 0.2, z, FIX, GLOW); for (let i = 0, n = 11; i < n; i++) { if (roll() < 0.12) continue; const x = -0.52 + i * 1.04 / (n - 1), s = 0.84 + roll() * 0.2; if (z > 1.8 && i % 2) wineGlass(m, x, 0.11, z, null); else bottle(m, x, 0.11, z, g(Math.floor(roll() * 8), { gloss: true }), s); } }
    for (const s of [-1, 1]) m.box(s * 0.6 - 0.025, s * 0.6 + 0.025, 0, 0.22, 1.05, 2.3, FIX, { r: 0.008, skip: '-y-z' });
    m.box(-0.6, 0.6, 0.1, 0.55, 0.05, 1.02, FIX, { skip: '-y-z', step: 0.3 }); for (let i = 0; i < 3; i++) m.box(-0.56 + i * 0.38, -0.22 + i * 0.38, 0.55, 0.568, 0.16, 0.9, FIX, { r: 0.014, skip: '-y' });
    m.box(-0.61, 0.61, 0.06, 0.62, 1.02, 1.065, WOOD, { r: 0.012, step: 0.3 });
    m.lathe(0.22, 0.34, [[0.05, 1.065], [0.03, 1.09], [0.03, 1.3], [0.036, 1.33]], BRASS); m.tube([[0.12, 0.34, 1.29], [0.32, 0.34, 1.29]], 0.022, BRASS); if (lod < 2) for (const x of [0.15, 0.29]) m.tube([[x, 0.36, 1.3], [x, 0.36, 1.41]], 0.012, BLACK);
    for (let i = 0; i < 4; i++) wineGlass(m, -0.44 + i * 0.09, 0.4, 1.065, null);
    return m;
  }),
  // The kitchen behind its hatch: white tiles, steel hood, plates waiting under warm lamps.
  mod('kitchen', 'wall', 1.2, 0.5, 2.3, lod => {
    const m = new KitMesh(lod), roll = dice(29), TILE = paint('#f3efe4', { gloss: true }), HOT = paint('#ffdf9e', { glow: true });
    m.rect([0.6, 0.012, 1.95], [-1.2, 0, 0], [0, 0, 0.35], SOFT, 9); m.rect([0.52, 0.015, 1.0], [-1.04, 0, 0], [0, 0, 0.95], TILE, 0.3);
    if (lod === 0) for (let r = 0; r < 8; r++) for (let i = 0; i < 7; i++) { const x = -0.52 + i * 0.15 + (r % 2 ? 0.07 : 0); if (x > 0.38) continue; m.box(x + 0.004, x + 0.142, 0.015, 0.021, 1.03 + r * 0.11, 1.03 + r * 0.11 + 0.1, paint('#f6f2e8', { gloss: true, k: 0.94 + roll() * 0.08 }), { skip: '-y' }); }
    m.box(-0.6, 0.6, 0.02, 0.42, 0, 0.98, FIX, { skip: '-y-z', step: 0.3 }); for (let i = 0; i < 2; i++) m.box(-0.54 + i * 0.56, -0.02 + i * 0.56, 0.42, 0.436, 0.12, 0.88, FIX, { r: 0.014, skip: '-y' }); m.box(-0.6, 0.6, 0.02, 0.5, 0.98, 1.02, STEEL, { r: 0.008, step: 0.3 });
    for (const s of [-1, 1]) m.box(s * 0.56 - 0.04, s * 0.56 + 0.04, 0.012, 0.36, 1.02, 2.02, FIX, { r: 0.01, skip: '-y' }); m.box(-0.6, 0.6, 0.012, 0.4, 1.95, 2.06, FIX, { r: 0.012, skip: '-y' });
    // Pans on a rail, plates on the pass, two heat lamps.
    m.tube([[-0.5, 0.07, 1.78], [0.5, 0.07, 1.78]], 0.008, STEEL, { seg: 4 }); for (let i = 0; i < 4; i++) { const x = -0.36 + i * 0.24, r = 0.075 + (i % 2) * 0.02; m.tube([[x, 0.07, 1.78], [x, 0.07, 1.62]], 0.008, BLACK, { seg: 3 }); m.tube([[x, 0.05, 1.62 - r], [x, 0.09, 1.62 - r]], [r * 0.85, r], i % 2 ? BRASS : BLACK, { caps: true }); }
    for (const x of [-0.26, 0.26]) { m.tube([[x, 0.3, 1.95], [x, 0.3, 1.62]], 0.006, DARK, { seg: 3 }); m.lathe(x, 0.3, [[0.085, 1.5], [0.07, 1.56], [0.02, 1.63]], BRASS, { cap0: false }); m.ball(x, 0.3, 1.52, 0.04, HOT); }
    for (const [i, x] of [-0.36, -0.08, 0.2].entries()) { m.lathe(x, 0.33, [[0.07, 1.02], [0.12, 1.034], [0.09, 1.028]], CHINA); m.ball(x - 0.02, 0.33, 1.045, 0.045, [paint('#b9602f'), paint('#e2b04a'), paint('#a33f35')][i], { sz: 0.6 }); m.ball(x + 0.045, 0.34, 1.04, 0.026, LEAF, { sz: 0.7 }); }
    for (let i = 0; i < 6; i++) m.lathe(0.44, 0.3, [[0.06, 1.022 + i * 0.016], [0.1, 1.034 + i * 0.016]], CHINA);
    return m;
  }),
  mod('wine', 'wall', 1.2, 0.36, 2.3, lod => {
    // Wine in its rack, bottle ends out, over a waiter's dresser with folded cloths and glasses.
    const m = new KitMesh(lod), roll = dice(37); backPanel(m, 1.2, 2.3, SOFT, 0.9);
    m.box(-0.6, 0.6, 0, 0.36, 0.05, 0.9, FIX, { skip: '-y-z', step: 0.3 }); for (let i = 0; i < 2; i++) { m.box(-0.57 + i * 0.58, -0.01 + i * 0.58, 0.36, 0.374, 0.1, 0.66, FIX, { r: 0.012, skip: '-y' }); m.box(-0.57 + i * 0.58, -0.01 + i * 0.58, 0.36, 0.374, 0.69, 0.86, FIX, { r: 0.01, skip: '-y' }); m.ball(-0.29 + i * 0.58, 0.385, 0.775, 0.014, BRASS); }
    m.box(-0.61, 0.61, 0, 0.38, 0.9, 0.93, WOOD, { r: 0.008 });
    for (let r = 0; r <= 5; r++) m.box(-0.58, 0.58, 0.012, 0.28, 1.28 + r * 0.18, 1.295 + r * 0.18, FIX, { skip: '-y' }); for (let i = 0; i <= 4; i++) m.box(-0.59 + i * 0.29, -0.57 + i * 0.29, 0.012, 0.28, 1.28, 2.195, FIX, { skip: '-y' });
    for (let r = 0; r < 5; r++) for (let i = 0; i < 12; i++) { if (roll() < 0.18) continue; const x = -0.535 + i * 0.0972, z = 1.342 + r * 0.18, c = [paint('#28382c', { gloss: true }), paint('#3b1f22', { gloss: true }), paint('#4d5a34', { gloss: true })][Math.floor(roll() * 3)]; if (lod === 2) { m.box(x - 0.03, x + 0.03, 0.2, 0.27, z - 0.03, z + 0.03, c, { skip: '-y-z' }); continue; } m.tube([[x, 0.1, z], [x, 0.27, z]], 0.036, c, { caps: true }); m.tube([[x, 0.27, z], [x, 0.345, z]], 0.013, i % 3 ? WINE : BRASS, { caps: true }); }
    for (let i = 0; i < 5; i++) m.box(-0.5, -0.24, 0.08, 0.3, 0.93 + i * 0.022, 0.95 + i * 0.022, i % 2 ? ACC : CHINA, { r: 0.006 }); for (let i = 0; i < 5; i++) wineGlass(m, -0.1 + i * 0.09, 0.2, 0.93, null); m.add(plant(lod, 0.3, ACC2, roll), { at: [0.45, 0.19, 0.93], s: 0.9 });
    return m;
  }),
  mod('table-two', 'floor', 0.8, 1.55, 1, lod => table(lod, 0.76, [[0, -1, 0.06], [0, 1, -0.1]], 1.55, 'cloth', 1)),
  mod('table-two-wood', 'floor', 0.8, 1.55, 1, lod => table(lod, 0.76, [[0, -1, -0.05], [0, 1, 0.1]], 1.55, 'wood', 3)),
  mod('table-four', 'floor', 1.35, 1.55, 1, lod => table(lod, 1.3, [[-0.33, -1, 0], [0.33, -1, 0.12], [-0.33, 1, 0.08], [0.33, 1, -0.05]], 1.55, 'cloth', 4)),
  mod('table-wood', 'floor', 1.35, 1.55, 1, lod => table(lod, 1.3, [[-0.33, -1, 0.05], [0.33, -1, 0], [-0.33, 1, -0.12], [0.33, 1, 0.04]], 1.55, 'wood', 6)),
  // A two-seater before a wall bench: the table and the chair on its open side (+y).
  mod('table-bench', 'floor', 0.8, 1.15, 1, lod => {
    const m = new KitMesh(lod), t = table(lod, 0.64, [[0, -1, 0], [0, 1, 0]], 0.72, 'wood', 2, false); m.add(t); m.add(chair(lod, ACC2, FIX), { at: [0, 0.9, 0], yaw: Math.PI + 0.08 }); return m;
  }),
  // At the glass: a table seen side on, a chair at either end, so guests sit in the window.
  ...(['cloth', 'wood'] as const).map(top => mod(top === 'cloth' ? 'window-table' : 'window-wood', 'window', 1.6, 0.72, 1, lod => {
    const m = new KitMesh(lod), h = 0.75; if (top === 'cloth') cloth(m, -0.36, 0.36, 0, 0.72, h, CHINA); else m.box(-0.36, 0.36, 0, 0.72, h - 0.04, h, WOOD, { r: 0.012, step: 0.25 }); m.lathe(0, 0.36, [[0.22, 0], [0.2, 0.02], [0.03, 0.04], [0.028, h - 0.04]], BLACK, { cap1: false });
    for (const s of [-1, 1]) { m.add(place(lod, s < 0 ? ACC : ACC2, s < 0 ? WINE : null), { at: [s * 0.21, 0.36, h], yaw: s * Math.PI / 2 }); m.add(chair(lod, ACC, FIX), { at: [s * 0.56, 0.36, 0], yaw: s * Math.PI / 2 }); }
    candle(m, 0, 0.5, h); posy(m, 0, 0.2, h, 3); return m;
  })),
  // A wide shade hung low over a table.
  mod('lamp', 'hang', 0.6, 0.6, 1, lod => {
    const m = new KitMesh(lod), z = -0.82, n = { seg: [20, 9, 6][lod] }; m.tube([[0, 0, 0], [0, 0, z + 0.2]], 0.006, DARK, { seg: 4 });
    m.lathe(0, 0, [[0.24, z], [0.235, z + 0.02], [0.17, z + 0.12], [0.05, z + 0.19], [0.03, z + 0.24]], ACC2, { ...n, cap0: false }); m.lathe(0, 0, [[0.225, z + 0.012], [0.22, z + 0.02]], GLOW, n); return m;
  }),
];
