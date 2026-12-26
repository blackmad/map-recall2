/**
 * Department and household stores: white shelves on which every stretch holds one product in one colour, low rows across the
 * floor, a bakery case. HEMA, Action and Blokker were furnished from the gift shop's goods (printed shirts, spinners), so
 * they read as souvenir shops (David 2026-12-22 on the HEMA of the Jan Pieter Heijestraat).
 */
import { ACC, ACC2, backPanel, FIX, g, GLOW, SOFT, till, type Module } from '../common.js';
import { dice, KitMesh, paint, type Paint } from '../mesh.js';
import { BLACK, board, CHROME, cup, DARK, heap, hung, plant, WHITE } from '../pieces.js';
import { OWN, product, stock, type Product } from '../stock.js';

const mod = (id: string, at: Module['at'], w: number, d: number, h: number, build: Module['build']): Module => ({ id: `dept-${id}`, trade: 'dept', w, d, h, at, build });
const PAPER = paint('#fbfaf6'), CARTON = paint('#c79c68'), GLASS = paint('#dfeaec', { gloss: true }), WICKER = paint('#c69a62'), PINK = paint('#f08fae', { gloss: true }), PASTRY = paint('#d99a4a'), CREAM = paint('#fdf3dc'), SAUSAGE = paint('#a8452c', { gloss: true }), STEEL = paint('#d2d6d8', { gloss: true });
const gl = (i: number): Paint => g(i, { gloss: true });

type Line = 'mugs' | 'bowls' | 'plates' | 'glasses' | 'jugs' | 'towels' | 'rolled' | 'folded' | 'books' | 'boxes' | 'bottles' | 'baskets' | 'candles' | 'tins';
/** One product across [x0, x1] of a shelf at z, room `h` over it, its front at y: rows of the same thing in the same colour. */
export function line(m: KitMesh, what: Line, x0: number, x1: number, y: number, z: number, h: number, c: Paint, c2: Paint = PAPER): void {
  const w = x1 - x0, at = (n: number, f: (x: number, i: number) => void): void => { for (let i = 0; i < n; i++) f(x0 + (i + 0.5) * w / n, i); };
  // Across the street a line of goods is a block of its colour.
  if (m.lod === 2) { const low = what === 'folded' || what === 'towels' || what === 'boxes' || what === 'tins' || what === 'books' ? 0.8 : 0.55; m.box(x0 + 0.012, x1 - 0.012, y - 0.12, y, z, z + h * low, what === 'baskets' ? WICKER : c, { skip: '-y-z' }); return; }
  const fine = m.lod === 0;
  switch (what) {
    case 'mugs': at(Math.max(2, Math.round(w / 0.105)), x => { for (let k = 0; k < (h > 0.26 ? 2 : 1); k++) cup(m, x, y - 0.05, z + k * 0.075, c, { s: 1.12, yaw: 0.5 }); if (fine) cup(m, x, y - 0.16, z, c, { s: 1.12, yaw: 0.5 }); }); break;
    case 'bowls': at(Math.max(1, Math.round(w / 0.17)), x => { for (let k = 0; k < 4; k++) m.lathe(x, y - 0.08, [[0.03, z + k * 0.032], [0.07, z + 0.05 + k * 0.032], [0.074, z + 0.066 + k * 0.032]], k % 2 ? c : c2, { cap1: k === 3 }); }); break;
    case 'plates': at(Math.max(1, Math.round(w / 0.24)), x => { const n = fine ? 7 : 3; for (let k = 0; k < n; k++) m.lathe(x, y - 0.115, [[0.07, z + k * 0.016 * 7 / n], [0.108, z + 0.012 + k * 0.016 * 7 / n]], k % 3 === 2 ? c2 : c); }); break;
    case 'glasses': at(Math.max(2, Math.round(w / 0.09)), x => { m.lathe(x, y - 0.045, [[0.026, z], [0.034, z + 0.11]], GLASS, { cap1: false }); if (fine) m.lathe(x, y - 0.13, [[0.026, z], [0.034, z + 0.11]], GLASS, { cap1: false }); }); break;
    case 'jugs': at(Math.max(1, Math.round(w / 0.17)), x => { m.lathe(x, y - 0.075, [[0.045, z], [0.066, z + 0.06], [0.045, z + 0.16], [0.05, z + 0.2]], c, { cap1: false }); if (fine) m.tube([[x + 0.05, y - 0.075, z + 0.17], [x + 0.1, y - 0.075, z + 0.14], [x + 0.06, y - 0.075, z + 0.06]], 0.008, c, { seg: 5 }); }); break;
    case 'towels': case 'folded': at(Math.max(1, Math.round(w / 0.28)), x => { const t = 0.042, n = Math.max(2, Math.floor((h - 0.05) / t)); for (let k = 0; k < n; k++) m.box(x - 0.128, x + 0.128, y - 0.26, y - (k % 2 ? 0.004 : 0), z + k * t, z + (k + 1) * t - 0.004, what === 'folded' && k % 4 === 3 ? c2 : c, { r: 0.012, skip: '-y' }); }); break;
    case 'rolled': { const r = 0.05, n = Math.max(2, Math.floor(w / (r * 2.05))), rows = Math.max(1, Math.min(3, Math.floor((h - 0.03) / 0.09))); for (let k = 0; k < rows; k++) for (let i = 0; i < n - k; i++) { const x = x0 + w / 2 + (i - (n - k - 1) / 2) * r * 2.02; m.tube([[x, y - 0.24, z + r + k * 0.087], [x, y, z + r + k * 0.087]], r, c, { seg: fine ? 10 : 6, caps: true }); if (fine) m.tube([[x, y - 0.01, z + r + k * 0.087], [x, y + 0.002, z + r + k * 0.087]], r * 0.45, c2, { seg: 7, caps: true }); } break; }
    case 'books': { const bh = Math.min(0.22, h - 0.04), n = Math.max(3, Math.round(w / (fine ? 0.024 : 0.06))); at(n, (x, i) => { const v = i % 9 === 8 ? c2 : c; m.box(x - w / n * 0.46, x + w / n * 0.46, y - 0.15, y, z, z + bh - (i % 5 === 2 ? 0.02 : 0), v, { skip: '-y-z' }); if (fine) m.rect([x + 0.006, y + 0.001, z + bh * 0.62], [-0.012, 0, 0], [0, 0, bh * 0.2], PAPER, 9); }); break; }
    case 'boxes': { const n = Math.max(1, Math.round(w / 0.19)), rows = Math.max(1, Math.floor((h - 0.03) / 0.13)); at(n, x => { for (let k = 0; k < rows; k++) { m.box(x - w / n * 0.47, x + w / n * 0.47, y - 0.2, y, z + k * 0.13, z + k * 0.13 + 0.125, c, { r: 0.004, skip: '-y' }); if (fine) m.rect([x + 0.045, y + 0.001, z + k * 0.13 + 0.035], [-0.09, 0, 0], [0, 0, 0.055], c2, 9); } }); break; }
    case 'bottles': at(Math.max(2, Math.round(w / 0.072)), x => { m.lathe(x, y - 0.035, [[0.028, z], [0.03, z + 0.12], [0.012, z + 0.15], [0.012, z + 0.18]], c); if (fine) { m.lathe(x, y - 0.035, [[0.0305, z + 0.04], [0.0305, z + 0.09]], c2, { cap0: false, cap1: false }); m.lathe(x, y - 0.11, [[0.028, z], [0.03, z + 0.12], [0.012, z + 0.18]], c); } }); break;
    case 'baskets': at(Math.max(1, Math.round(w / 0.3)), x => { m.box(x - 0.13, x + 0.13, y - 0.24, y, z, z + Math.min(0.2, h - 0.06), WICKER, { r: 0.02 }); if (fine) for (let k = 1; k < 5; k++) m.box(x - 0.133, x + 0.133, y - 0.02, y + 0.004, z + k * 0.037, z + k * 0.037 + 0.008, paint('#a87c48'), { skip: '-y' }); }); break;
    case 'candles': at(Math.max(2, Math.round(w / 0.085)), (x, i) => { const t = 0.08 + (i % 3) * 0.045; m.lathe(x, y - 0.05, [[0.032, z], [0.032, z + t]], c); if (fine) m.tube([[x, y - 0.05, z + t], [x, y - 0.05, z + t + 0.012]], 0.002, DARK, { seg: 3 }); }); break;
    case 'tins': at(Math.max(2, Math.round(w / 0.1)), x => { for (let k = 0; k < Math.max(1, Math.floor((h - 0.03) / 0.1)); k++) { m.lathe(x, y - 0.05, [[0.043, z + k * 0.1], [0.043, z + k * 0.1 + 0.096]], c); if (fine) m.lathe(x, y - 0.05, [[0.0436, z + k * 0.1 + 0.03], [0.0436, z + k * 0.1 + 0.065]], c2, { cap0: false, cap1: false }); } });
  }
}
/** Packs on pegs: socks, pens, kitchen tools; one kind to a column. */
function pegs(m: KitMesh, x0: number, x1: number, z0: number, z1: number, cols: number, rows: number, c: (i: number) => Paint): void {
  const w = (x1 - x0) / cols, h = (z1 - z0) / rows;
  for (let i = 0; i < cols; i++) for (let r = 0; r < rows; r++) { const x = x0 + (i + 0.5) * w, z = z0 + r * h; m.box(x - w * 0.4, x + w * 0.4, 0.05, 0.13, z + 0.015, z + h * 0.68, c(i), { r: 0.012, skip: '-y' }); if (m.lod === 2) continue; m.box(x - w * 0.4, x + w * 0.4, 0.085, 0.133, z + h * 0.66, z + h * 0.88, PAPER, { skip: '-y' }); if (m.lod === 0) m.tube([[x, 0.01, z + h * 0.92], [x, 0.17, z + h * 0.92]], 0.004, CHROME, { seg: 4 }); }
}
/** A wall unit: white uprights, `n` shelves from z0, a header over it that names the department in the chain's colour. */
function unit(lod: 0 | 1 | 2, shelves: readonly number[], fill: (m: KitMesh, z: number, h: number, r: number) => void, header: Paint = FIX): KitMesh {
  const m = new KitMesh(lod); backPanel(m, 1.2, 2.3, SOFT); for (const x of [-0.59, 0.59]) m.box(x - 0.01, x + 0.01, 0.012, 0.36, 0, 2.02, FIX, { skip: '-y' }); m.box(-0.58, 0.58, 0.012, 0.36, 0, 0.1, FIX, { skip: '-y-z' });
  shelves.forEach((z, r) => { board(m, -0.58, 0.58, 0.012, 0.36, z, FIX, GLOW); if (lod === 0) m.box(-0.58, 0.58, 0.361, 0.366, z - 0.03, z + 0.004, PAPER, { skip: '-y' }); fill(m, z, (shelves[r + 1] ?? 2.03) - z - 0.03, r); });
  m.box(-0.6, 0.6, 0.012, 0.4, 2.04, 2.28, header, { r: 0.008, skip: '-y' }); if (lod === 0) m.rect([0.57, 0.405, 2.03], [-1.14, 0, 0], [0, -0.03, 0], GLOW, 9); return m;
}
/** A low double-sided row: end-on and lengthwise it shows full shelves under a clear top. */
function low(m: KitMesh, w: number, h: number, rows: number, f: (r: number, side: number) => readonly [Line, Paint, Paint][]): void {
  m.box(-w / 2, w / 2, 0.02, 0.73, 0, 0.09, FIX, { skip: '-z' }); m.box(-w / 2, w / 2, 0.36, 0.39, 0.09, h, FIX, { skip: '-z' }); for (const x of [-w / 2, w / 2 - 0.02]) m.box(x, x + 0.02, 0.03, 0.72, 0.09, h, FIX, { skip: '-z' }); m.box(-w / 2 - 0.01, w / 2 + 0.01, 0.02, 0.73, h, h + 0.03, FIX, { r: 0.006 });
  const s = new KitMesh(m.lod), dz = (h - 0.1) / rows; for (let r = 0; r < rows; r++) { const z = 0.1 + r * dz, l = f(r, 0), sw = (w - 0.06) / l.length; if (r) board(s, -w / 2 + 0.02, w / 2 - 0.02, 0, 0.34, z, FIX); l.forEach(([k, c, c2], i) => line(s, k, -w / 2 + 0.03 + i * sw, -w / 2 + 0.03 + (i + 1) * sw - 0.03, 0.31, z, dz - 0.03, c, c2)); }
  m.add(s, { at: [0, 0.385, 0] }); if (m.lod < 2) m.add(s, { at: [0, 0.365, 0], yaw: Math.PI });
}
function card(m: KitMesh, x: number, y: number, z: number, c: Paint, w = 0.15, h = 0.21): void { m.box(x - w / 2, x + w / 2, y - 0.006, y + 0.006, z + 0.1, z + 0.1 + h, c, { r: 0.004 }); m.tube([[x, y, z], [x, y, z + 0.1]], 0.006, CHROME, { seg: 4 }); if (m.lod === 0) { m.rect([x + w * 0.3, y + 0.0065, z + 0.1 + h * 0.3], [-w * 0.6, 0, 0], [0, 0, h * 0.34], c === PAPER ? ACC : PAPER, 9); } }
/** The offer sign over a table: a white card with its price in the shop's colour, in a frame on a pole. */
function offer(m: KitMesh, x: number, y: number, z: number, c: Paint): void { m.tube([[x, y, z], [x, y, z + 0.34]], 0.011, STEEL, { seg: 5 }); m.box(x - 0.17, x + 0.17, y - 0.012, y + 0.012, z + 0.34, z + 0.74, STEEL, { r: 0.006 }); for (const s of [-1, 1]) if (m.lod < 2 || s > 0) { m.rect([x + s * 0.152, y + s * 0.0125, z + 0.36], [-s * 0.304, 0, 0], [0, 0, 0.36], c, 9); m.rect([x + s * 0.09, y + s * 0.0135, z + 0.47], [-s * 0.18, 0, 0], [0, 0, 0.11], c === PAPER ? ACC : PAPER, 9); } }
/** A pan and its lid; `y` its middle. */
function pan(m: KitMesh, x: number, y: number, z: number, r: number, h: number, c: Paint): void { m.lathe(x, y, [[r * 0.94, z], [r, z + 0.012], [r, z + h]], c); if (m.lod === 2) return; m.lathe(x, y, [[r * 1.03, z + h], [r * 0.6, z + h + 0.022], [0.001, z + h + 0.03]], STEEL, { cap0: false }); m.ball(x, y, z + h + 0.042, 0.014, BLACK); for (const s of [-1, 1]) m.tube([[x + s * r * 0.98, y - 0.03, z + h * 0.75], [x + s * (r + 0.035), y, z + h * 0.78], [x + s * r * 0.98, y + 0.03, z + h * 0.75]], 0.007, BLACK, { seg: 4 }); }

/** A discounter's wall: detergent, crisps, shampoo and cat food by the metre, a product over two shelves. */
const CHEAP: ReadonlyArray<ReadonlyArray<readonly [Product, number]>> = [
  [[product('was', 0), 3], [product('kat', 3), 2]], [[product('was', 0), 3], [product('kat', 3), 2]], [[product('chips', 4), 2], [product('koekjes', 0), 3]], [[product('chips', 4), 2], [product('koekjes', 0), 3]],
  [[product('shampoo', 2), 3], [product('afwas', 3), 2]], [[product('zeep', 2), 3], [product('luiers', OWN), 2]],
];
export const DEPT: Module[] = [
  mod('table', 'wall', 1.2, 0.4, 2.3, lod => unit(lod, [0.12, 0.52, 0.86, 1.18, 1.5, 1.78], (m, z, h, r) => { const l: Line[][] = [['baskets', 'boxes'], ['plates', 'plates'], ['bowls', 'mugs'], ['mugs', 'mugs'], ['glasses', 'jugs'], ['jugs', 'glasses']]; l[r].forEach((k, i) => line(m, k, -0.55 + i * 0.56, -0.02 + i * 0.56, 0.34, z, h, gl([0, 1, 0, 2, 3, 2][r] + (r === 3 ? i : 0)), PAPER)); }, ACC)),
  mod('linen', 'wall', 1.2, 0.4, 2.3, lod => unit(lod, [0.12, 0.56, 0.96, 1.34, 1.7], (m, z, h, r) => { for (let i = 0; i < 2; i++) line(m, r === 0 ? 'baskets' : r === 3 ? 'rolled' : 'towels', -0.56 + i * 0.57, -0.01 + i * 0.57, 0.33, z, h, g([5, 1, 3, 0][(r + i) % 4]), PAPER); })),
  mod('paper', 'wall', 1.2, 0.4, 2.3, lod => { const m = unit(lod, [0.12, 0.98, 1.28], (k, z, h, r) => { if (r) for (let i = 0; i < 4; i++) line(k, 'books', -0.56 + i * 0.285, -0.3 + i * 0.285, 0.3, z, h, g([3, 0, 1, 4, 2, 5, 3, 6][i + (r - 1) * 4]), PAPER); }); pegs(m, -0.56, 0.56, 1.58, 2.0, 7, 2, i => g([3, 3, 1, 1, 0, 4, 4][i]));
    // Rolls of wrapping paper stand in a bin below.
    m.box(-0.57, 0.57, 0.3, 0.33, 0.12, 0.42, FIX, { skip: '-z' }); const n = [19, 12, 6][lod]; for (let i = 0; i < n; i++) { const x = -0.52 + i * 1.04 / (n - 1); m.tube([[x, 0.24, 0.13], [x, 0.17 + (i % 3) * 0.015, 0.82 + (i % 4) * 0.02]], [0.026, 0.04, 0.085][lod], g(Math.floor(i * 6 / n) + 1), { seg: 7, caps: true }); } return m; }),
  mod('basics', 'wall', 1.2, 0.4, 2.3, lod => { const m = unit(lod, [0.12, 0.44, 0.76, 1.08], (k, z, h, r) => { if (r < 3) for (let i = 0; i < 2; i++) line(k, 'folded', -0.56 + i * 0.57, -0.01 + i * 0.57, 0.33, z, h, g([5, 3, 1, 0, 3, 5][r * 2 + i]), PAPER); }, ACC); pegs(m, -0.56, 0.56, 1.1, 2.0, 6, 3, i => g([5, 5, 3, 3, 1, 0][i])); return m; }),
  mod('bakery', 'wall', 1.2, 0.75, 2.3, lod => {
    // The bakery case: tompouces under pink icing, rolls, smoked sausages in the warm cabinet beside it.
    const m = new KitMesh(lod), roll = dice(4); backPanel(m, 1.2, 2.3, PAPER); m.box(-0.6, 0.6, 0.04, 0.72, 0.06, 0.86, FIX, { r: 0.012, skip: '-y-z', step: 0.3 }); m.box(-0.6, 0.6, 0.05, 0.68, 0, 0.06, DARK, { skip: '-y-z' }); m.box(-0.6, 0.6, 0.722, 0.728, 0.62, 0.78, ACC, { skip: '-y' });
    m.box(-0.6, 0.6, 0.1, 0.7, 0.86, 0.89, STEEL); board(m, -0.6, 0.12, 0.2, 0.6, 1.08, GLASS); for (const x of [-0.6, 0.12, 0.6]) m.box(x - 0.008, x + 0.008, 0.12, 0.7, 0.89, 1.32, STEEL); m.box(-0.61, 0.61, 0.1, 0.71, 1.32, 1.345, STEEL, { r: 0.006 }); m.rect([0.59, 0.66, 1.31], [-1.18, 0, 0], [0, -0.05, 0], GLOW, 9);
    const n = [6, 5, 1][lod]; for (let i = 0; i < n; i++) for (let k = 0; k < (lod ? 1 : 2); k++) { const w = lod === 2 ? 0.32 : 0.05, x = lod === 2 ? -0.24 : -0.54 + i * 0.6 / (n - 1), y = 0.6 - k * 0.16; m.box(x - w, x + w, y - 0.03, y + 0.035, 0.89, 0.905, PASTRY); m.box(x - w, x + w, y - 0.03, y + 0.035, 0.905, 0.935, CREAM); m.box(x - w, x + w, y - 0.03, y + 0.035, 0.935, 0.952, PINK, { r: 0.004 }); }
    for (let i = 0; i < [5, 4, 1][lod]; i++) m.ball(-0.5 + i * 0.13, 0.5, 1.12, lod === 2 ? 0.12 : 0.056, PASTRY, { sz: 0.7, sx: lod === 2 ? 2.4 : 1 });
    for (let i = 0; i < [5, 3, 1][lod]; i++) { const y = 0.26 + i * 0.085; m.tube([[0.18, y, 0.96], [0.36, y + 0.02, 0.925], [0.54, y, 0.96]], lod === 2 ? 0.05 : 0.026, SAUSAGE, { seg: 7, caps: true }); } m.rect([0.57, 0.64, 1.3], [-0.42, 0, 0], [0, -0.3, 0], paint('#ffb45a', { glow: true }), 9);
    // Bread on the wall behind and the menu over it.
    for (const z of [1.5, 1.74]) { board(m, -0.58, 0.58, 0.012, 0.26, z, WICKER); for (let i = 0; i < [6, 4, 2][lod]; i++) { const c = [6, 4, 2][lod], x = -0.5 + i * 1 / (c - 1); m.ball(x, 0.14, z + 0.05, 0.075, i % 2 ? PASTRY : paint('#b9732f'), { sx: 1.1 + roll() * 0.2, sz: 0.75 }); } } m.box(-0.6, 0.6, 0.012, 0.3, 2.04, 2.28, ACC, { r: 0.008, skip: '-y' }); return m;
  }),
  mod('row', 'floor', 1.7, 0.75, 1.85, lod => { const m = new KitMesh(lod); low(m, 1.7, 1.06, 3, r => ([[['folded', g(5), PAPER], ['folded', g(3), PAPER], ['boxes', g(0), PAPER]], [['mugs', gl(1), PAPER], ['bowls', gl(0), PAPER], ['candles', g(4), PAPER]], [['bottles', gl(2), PAPER], ['bottles', gl(1), PAPER], ['tins', g(3), PAPER]]] as [Line, Paint, Paint][][])[r]); line(m, 'candles', -0.7, -0.2, 0.62, 1.09, 0.2, g(1)); if (lod < 2) m.add(plant(lod, 0.3, g(0), dice(8)), { at: [0.5, 0.45, 1.09] }); offer(m, 0.1, 0.38, 1.09, PAPER); return m; }),
  mod('row-home', 'floor', 1.7, 0.75, 1.25, lod => { const m = new KitMesh(lod); low(m, 1.7, 1.06, 3, r => ([[['baskets', g(0), PAPER], ['towels', g(1), PAPER], ['towels', g(5), PAPER]], [['books', g(3), PAPER], ['books', g(4), PAPER], ['tins', g(6), PAPER]], [['candles', g(0), PAPER], ['jugs', gl(2), PAPER], ['bottles', gl(6), PAPER]]] as [Line, Paint, Paint][][])[r]); line(m, 'folded', 0.1, 0.72, 0.64, 1.09, 0.18, g(1)); card(m, -0.4, 0.6, 1.09, PAPER, 0.13, 0.1); return m; }),
  mod('trays', 'floor', 1.6, 0.8, 1.6, lod => {
    // A steel table with two deep trays of folded things in their bags, sorted, a little untidy.
    const m = new KitMesh(lod), roll = dice(17); for (const x of [-0.77, 0.77]) for (const y of [0.03, 0.77]) m.box(x - 0.018, x + 0.018, y - 0.018, y + 0.018, 0, 0.84, STEEL, { skip: '-z' });
    for (const [z, n] of [[0.3, 4], [0.7, 5]] as const) {
      m.box(-0.78, 0.78, 0.02, 0.78, z - 0.03, z, STEEL); for (const [a, b, c, d] of [[-0.78, 0.78, 0.77, 0.785], [-0.78, 0.78, 0.015, 0.03], [-0.785, -0.77, 0.02, 0.78], [0.77, 0.785, 0.02, 0.78]] as const) m.box(a, b, c, d, z, z + 0.09, GLASS, { skip: '-z' });
      const w = 1.52 / n; for (let i = 0; i < n; i++) { const x0 = -0.76 + i * w, c = g(i * 2 + (z > 0.5 ? 1 : 4)); if (lod === 2) { m.box(x0 + 0.01, x0 + w - 0.01, 0.05, 0.75, z, z + 0.13, c, { skip: '-z' }); continue; }
        for (let k = 0; k < (lod ? 3 : 7); k++) { const y = 0.1 + (k % 4) * 0.17, h = z + Math.floor(k / 4) * 0.05 + roll() * 0.012; m.box(x0 + 0.02 + roll() * 0.02, x0 + w - 0.02 - roll() * 0.02, y - 0.06, y + 0.1, h, h + 0.05, k % 5 === 4 ? PAPER : c, { r: 0.014 }); } }
    }
    offer(m, 0, 0.4, 0.78, PAPER); return m;
  }),
  mod('clothes', 'wall', 1.2, 0.5, 2.3, lod => {
    // Children's things: small tops on the wall, a rail of the same below, folded piles at the foot.
    const m = unit(lod, [0.12], (k, z, _h) => { for (let i = 0; i < 2; i++) line(k, 'folded', -0.56 + i * 0.57, -0.01 + i * 0.57, 0.33, z, 0.24, g(i ? 3 : 5), PAPER); }); m.tube([[-0.56, 0.25, 1.24], [0.56, 0.25, 1.24]], 0.012, STEEL, { seg: 5 });
    const tops = [1, 3, 5].map(i => hung(lod, g(i), { sleeve: i === 3 ? 'long' : 'short', len: 0.5 })), n = [13, 9, 5][lod]; for (let i = 0; i < n; i++) m.add(tops[Math.floor(i * 3 / n)], { at: [-0.5 + i / (n - 1), 0.25, 1.24], yaw: Math.PI / 2, s: [0.74, 1, 0.74] });
    for (let i = 0; i < 3; i++) m.add(hung(lod, g([0, 5, 4][i]), { sleeve: i === 1 ? 'long' : 'short', len: 0.5, print: PAPER }), { at: [-0.38 + i * 0.38, 0.08, 1.92], s: [0.72, 0.9, 0.8] }); return m;
  }),
  mod('window', 'window', 1.6, 0.6, 1.2, lod => {
    // Few things, well apart: white steps with a lamp, a stack of plates, mugs, cushions.
    const m = new KitMesh(lod); for (const [x, w, h] of [[-0.52, 0.5, 0.22], [0, 0.5, 0.46], [0.52, 0.5, 0.12]] as const) m.box(x - w / 2, x + w / 2, 0.1, 0.5, 0, h, FIX, { r: 0.01, skip: '-z', step: 0.25 });
    for (const [i, x] of [-0.62, -0.42].entries()) m.box(x - 0.17, x + 0.17, 0.2 + i * 0.08, 0.34 + i * 0.08, 0.22, 0.55 - i * 0.05, g(i ? 1 : 5), { r: 0.06 }); line(m, 'plates', -0.2, 0.04, 0.42, 0.46, 0.2, gl(0)); line(m, 'mugs', 0.05, 0.24, 0.42, 0.46, 0.2, gl(3)); card(m, -0.08, 0.17, 0.46, PAPER, 0.13, 0.1);
    m.lathe(0.42, 0.28, [[0.075, 0.12], [0.07, 0.14], [0.012, 0.16], [0.012, 0.5]], WHITE); m.lathe(0.42, 0.28, [[0.14, 0.46], [0.09, 0.66]], paint('#fff0d0', { glow: true }), { cap0: false, cap1: false }); line(m, 'towels', 0.52, 0.76, 0.44, 0.12, 0.24, g(1)); return m;
  }),
  mod('window-b', 'window', 1.6, 0.6, 1.2, lod => {
    const m = new KitMesh(lod); for (const [x, w, h] of [[-0.5, 0.52, 0.42], [0.1, 0.62, 0.16], [0.6, 0.36, 0.56]] as const) m.box(x - w / 2, x + w / 2, 0.1, 0.5, 0, h, FIX, { r: 0.01, skip: '-z', step: 0.25 });
    line(m, 'jugs', -0.74, -0.42, 0.42, 0.42, 0.3, gl(2)); line(m, 'bowls', -0.4, -0.25, 0.42, 0.42, 0.24, gl(3)); line(m, 'baskets', -0.2, 0.12, 0.46, 0.16, 0.3, g(0)); line(m, 'books', 0.15, 0.4, 0.42, 0.16, 0.28, g(1), g(3)); line(m, 'candles', 0.46, 0.74, 0.42, 0.56, 0.24, g(4)); card(m, 0.02, 0.17, 0.16, PAPER, 0.13, 0.1); if (lod < 2) m.add(plant(lod, 0.42, g(5), dice(12)), { at: [0.32, 0.22, 0.16] }); return m;
  }),
  // ---- The cheap end: open cartons on the shelf, bins and pallets on the floor ---------------------------------------
  mod('cartons', 'wall', 1.2, 0.4, 2.3, lod => unit(lod, [0.12, 0.46, 0.8, 1.12, 1.44, 1.76], (m, z, h, r) => stock(m, -0.57, 0.57, 0.33, z + 0.012, h, CHEAP[r]), ACC)),
  mod('bins', 'floor', 1.6, 0.8, 0.95, lod => {
    const m = new KitMesh(lod), roll = dice(31); for (const [i, x] of [-0.41, 0.41].entries()) { const c = i ? 5 : 1; m.box(x - 0.38, x + 0.38, 0.02, 0.78, 0.08, 0.72, ACC, { r: 0.012, skip: '+z', step: 0.3 }); m.box(x - 0.34, x + 0.34, 0.06, 0.74, 0, 0.08, DARK, { skip: '-z' }); heap(m, x - 0.36, x + 0.36, 0.04, 0.76, 0.7, 0.78, [g(c), g(c + 2), g(c + 4)], roll, 0.045); m.box(x - 0.385, x + 0.385, 0.775, 0.79, 0.66, 0.735, ACC2, { r: 0.004 }); card(m, x, 0.4, 0.76, ACC2, 0.18, 0.13); } return m;
  }),
  mod('pallet', 'floor', 1.6, 0.8, 1.1, lod => {
    const m = new KitMesh(lod); for (const x of [-0.7, 0, 0.7]) m.box(x - 0.05, x + 0.05, 0.02, 0.78, 0, 0.1, CARTON, { skip: '-z' }); m.box(-0.78, 0.78, 0.02, 0.78, 0.1, 0.13, CARTON); for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) { if (r === 3 && i > 1) continue; const x = -0.585 + i * 0.39; m.box(x - 0.188, x + 0.188, 0.05, 0.75, 0.13 + r * 0.23, 0.355 + r * 0.23, r % 2 ? CARTON : g(i < 2 ? 0 : 3), { r: 0.006, skip: '-z' }); if (lod === 0) m.rect([x + 0.1, 0.752, 0.19 + r * 0.23], [-0.2, 0, 0], [0, 0, 0.1], r % 2 ? g(i < 2 ? 0 : 3) : PAPER, 9); }
    card(m, 0.4, 0.45, 0.82, ACC2, 0.22, 0.16); return m;
  }),
  mod('window-cheap', 'window', 1.6, 0.6, 1, lod => { const m = new KitMesh(lod); m.box(-0.78, 0.78, 0.04, 0.3, 0, 0.36, FIX, { skip: '-z' }); line(m, 'boxes', -0.76, -0.1, 0.28, 0.36, 0.42, g(0), PAPER); line(m, 'bottles', -0.05, 0.3, 0.26, 0.36, 0.2, gl(4)); line(m, 'tins', 0.34, 0.76, 0.26, 0.36, 0.32, gl(2)); line(m, 'towels', -0.74, -0.2, 0.54, 0, 0.24, g(5)); line(m, 'baskets', -0.12, 0.22, 0.56, 0, 0.24, g(0)); line(m, 'candles', 0.28, 0.74, 0.5, 0, 0.2, g(1)); card(m, 0.05, 0.36, 0, ACC, 0.26, 0.3); return m; }),
  // ---- Kitchen goods ---------------------------------------------------------------------------------------------------
  mod('pans', 'wall', 1.2, 0.4, 2.3, lod => { const m = unit(lod, [0.12, 0.5, 0.86], (k, z, _h, r) => { for (let i = 0; i < 3; i++) { const x = -0.38 + i * 0.38; if (r === 1 && i === 1) { k.box(x - 0.14, x + 0.14, 0.12, 0.3, z, z + 0.19, gl(4), { r: 0.045 }); if (lod < 2) for (const s of [-1, 1]) k.box(x - 0.1, x + 0.1, 0.21 + s * 0.035 - 0.012, 0.21 + s * 0.035 + 0.012, z + 0.186, z + 0.193, DARK); } else pan(k, x, 0.2, z, 0.12 - r * 0.012, 0.13, r === 0 ? gl(i ? 3 : 0) : i === 2 ? STEEL : gl(0)); } }, ACC);
    m.tube([[-0.56, 0.09, 1.86], [0.56, 0.09, 1.86]], 0.009, CHROME, { seg: 5 }); for (let i = 0; i < 4; i++) { const x = -0.42 + i * 0.28, r = [0.13, 0.115, 0.1, 0.09][i], z = 1.6 - r; m.tube([[x, 0.09, 1.86], [x, 0.09, z + r]], 0.011, BLACK, { seg: 5 }); const d = new KitMesh(lod); d.lathe(0, 0, [[r * 0.8, 0], [r, 0.035]], i % 2 ? BLACK : gl(3)); m.add(d, { at: [x, 0.06, z], tilt: -Math.PI / 2 }); } line(m, 'mugs', -0.56, 0, 0.32, 1.12, 0.2, gl(1)); line(m, 'jugs', 0.04, 0.56, 0.32, 1.12, 0.24, gl(2)); board(m, -0.58, 0.58, 0.012, 0.36, 1.12, FIX, GLOW); return m; }),
  mod('till', 'floor', 1.7, 0.75, 1.35, lod => { const m = new KitMesh(lod); m.box(-0.8, 0.8, 0.05, 0.65, 0.07, 0.98, FIX, { r: 0.02, skip: '-z', step: 0.3 }); m.box(-0.76, 0.76, 0.09, 0.6, 0, 0.07, DARK, { skip: '-z' }); m.box(-0.801, 0.801, 0.652, 0.656, 0.72, 0.9, ACC, { skip: '-y' }); m.box(-0.83, 0.83, 0.03, 0.69, 0.98, 1.02, PAPER, { r: 0.01 }); till(m, -0.3, 0.3); line(m, 'boxes', 0.2, 0.62, 0.5, 1.02, 0.16, g(1)); return m; }),
];
