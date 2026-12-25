/**
 * Stalls the city's layout decisions name that the kit had no look for (lane market-real-pitches-20261225): fried fish,
 * churros and oliebollen, souvenirs. Placed only by pitchPlan.ts, never by chance. Pure: no three.js, no IO.
 */
import { MARKET_TONES, STALL, Soup, stripedDrape, shadeOf, type MarketMesh } from './stallKit.js';
import { card, dome, drum, gem, jit } from './stallGoodsNear.js';
import { cloth } from './tradeGoods.js';

type V = [number, number, number];
const L = STALL.length / 2, T = MARKET_TONES, TOP = STALL.counterH;
const pick = <X>(list: readonly X[], n: number): X => list[Math.floor(jit(n) * list.length)];

/** A steel frying range along the back: `n` vats of oil with their baskets, and a hood over them. */
function fryers(b: Soup, n: number, food: string): void {
  b.box(-L + 0.2, -1.62, TOP - 0.03, L - 0.2, -0.98, TOP + 0.12, '#c9ccc8');
  for (let i = 0; i < n; i++) {
    const w = (STALL.length - 0.7) / n, xa = -L + 0.35 + i * w, xb = xa + w - 0.14;
    b.box(xa, -1.52, TOP + 0.12, xb, -1.08, TOP + 0.13, '#9a6420');
    for (let k = 0; k < 9; k++) gem(b, xa + 0.08 + jit(k * 3 + i) * (xb - xa - 0.16), -1.46 + jit(k * 7 + i) * 0.32, TOP + 0.15, 0.05, shadeOf(food, 0.85 + jit(k + i) * 0.3), 0.03);
    b.box((xa + xb) / 2 - 0.02, -1.08, TOP + 0.24, (xa + xb) / 2 + 0.02, -0.82, TOP + 0.27, '#2b2d2f', true, true);
  }
  b.box(-L + 0.25, -1.66, 1.95, L - 0.25, -1.1, 2.14, '#aeb3b3', true, true);
}
/** The glass-fronted counter with steel trays; `fill` heaps each one. */
function trays(b: Soup, n: number, fill: (i: number, xa: number, xb: number) => void): void {
  b.box(-L + 0.16, -0.74, TOP, L - 0.16, -0.02, TOP + 0.08, '#dfe3e3');
  const w = (STALL.length - 0.44) / n;
  for (let i = 0; i < n; i++) { const xa = -L + 0.22 + i * w; b.box(xa, -0.68, TOP + 0.08, xa + w - 0.06, -0.1, TOP + 0.1, '#8e9294', true); fill(i, xa, xa + w - 0.06); }
  for (let i = 0; i <= n; i += 2) b.box(-L + 0.19 + i * w, -0.05, TOP + 0.08, -L + 0.21 + i * w, -0.03, TOP + 0.4, T.steel);
  b.box(-L + 0.16, -0.06, TOP + 0.4, L - 0.16, -0.02, TOP + 0.42, T.steel, true, true);
}

/** Kibbeling, whole fried fillets, mussels and prawns in trays, lemons between them, sauce tubs, fryers behind. */
export function friedFish(): MarketMesh {
  const b = new Soup(), gold = ['#d9983a', '#c9822c', '#e2ab52'];
  cloth(b, '#2c86a8', '#ffffff');
  fryers(b, 4, '#d9983a');
  trays(b, 6, (i, xa, xb) => {
    const w = xb - xa;
    if (i % 3 === 0) for (let k = 0; k < 24; k++) gem(b, xa + 0.05 + jit(k * 5 + i) * (w - 0.1), -0.62 + jit(k * 3 + i) * 0.46, TOP + 0.13 + jit(k) * 0.07, 0.042, shadeOf(pick(gold, k + i), 0.9 + jit(k * 2) * 0.2), 0.034);
    else if (i % 3 === 1) for (let k = 0; k < 6; k++) { const x = xa + 0.07 + k * (w - 0.14) / 5, z = TOP + 0.13, hex = pick(gold, k * 3 + i), h: V = [x, -0.62, z], t: V = [x, -0.14, z], m: V = [x, -0.36, z + 0.05], p: V = [x + 0.045, -0.36, z], q: V = [x - 0.045, -0.36, z]; b.tri(h, p, m, hex); b.tri(m, p, t, shadeOf(hex, 0.85)); b.tri(h, m, q, shadeOf(hex, 1.1)); b.tri(q, m, t, shadeOf(hex, 0.95)); }
    else for (let k = 0; k < 20; k++) gem(b, xa + 0.05 + jit(k * 5 + i) * (w - 0.1), -0.62 + jit(k * 3 + i) * 0.46, TOP + 0.13, 0.036, i === 2 ? '#e58a5c' : '#e9d3a6', 0.024);
    if (i % 2 === 0) card(b, (xa + xb) / 2, -0.04, TOP + 0.11, 0.16);
  });
  for (let i = 0; i < 9; i++) gem(b, -0.5 + (i % 3) * 0.08, -0.86 + Math.floor(i / 3) * 0.05, TOP + 0.06 + (i % 2) * 0.05, 0.04, '#f2d23a', 0.034);
  for (let i = 0; i < 4; i++) drum(b, 0.6 + i * 0.26, -0.86, TOP, TOP + 0.2, 0.09, 0.1, 8, '#e9ecea', ['#f4ead0', '#e9a53a', '#c8342b', '#f1f0e4'][i]);
  return b.done('goods-fish');
}

/** Oliebollen in heaps, churros stood in paper cones and laid in loops, icing sugar and chocolate, fryers behind. */
export function churrosStand(): MarketMesh {
  const b = new Soup(), dough = ['#b0702c', '#c58238', '#99591f'];
  stripedDrape(b, ['#d8437a', '#fff3da'], 12, TOP);
  fryers(b, 3, '#c58238');
  trays(b, 5, (i, xa, xb) => {
    const w = xb - xa, mid = (xa + xb) / 2;
    if (i === 2) { for (let k = 0; k < 7; k++) { const x = xa + 0.09 + (k % 4) * (w - 0.18) / 3, y = k < 4 ? -0.5 : -0.24; drum(b, x, y, TOP + 0.1, TOP + 0.3, 0.02, 0.07, 7, k % 2 ? '#fff3da' : '#d8437a', '#7a4326'); for (let c = 0; c < 4; c++) { const a = c * 1.6; b.box(x + 0.03 * Math.cos(a) - 0.011, y + 0.03 * Math.sin(a) - 0.011, TOP + 0.28, x + 0.03 * Math.cos(a) + 0.011, y + 0.03 * Math.sin(a) + 0.011, TOP + 0.42 + jit(k + c) * 0.07, pick(dough, k + c)); } } }
    else if (i % 2) for (let k = 0; k < 14; k++) b.box(xa + 0.05, -0.65 + k * 0.038, TOP + 0.1, xb - 0.05, -0.626 + k * 0.038, TOP + 0.125 + (k % 3) * 0.02, pick(dough, k * 3 + i));
    else for (let r = 0; r < 3; r++) for (let k = 0; k < 12 - r * 4; k++) { const cols = 4 - r; if (Math.floor(k / cols) >= 3 - Math.min(r, 1)) continue; const x = mid + ((k % cols) - (cols - 1) / 2) * 0.14, y = -0.55 + Math.floor(k / cols) * 0.16 + r * 0.05; dome(b, x, y, TOP + 0.1 + r * 0.09, 0.072, shadeOf(pick(dough, k * 3 + r), r === 2 ? 1.3 : 1), 6, 1.2); if (r === 2) gem(b, x, y, TOP + 0.38, 0.03, '#fff8ec', 0.012); }
    if (i % 2 === 0) card(b, mid, -0.04, TOP + 0.11, 0.17);
  });
  for (let i = 0; i < 3; i++) drum(b, 0.5 + i * 0.3, -0.86, TOP, TOP + 0.26, 0.08, 0.08, 8, ['#f7f3ea', '#5a2f1c', '#d9a433'][i], '#c9ccc8');
  return b.done('goods-waffles');
}

const DELFT = '#2f5fa8', KLOMP = ['#f0c22c', '#e07a2c', '#d8342c', '#2f5fa8', '#3f8a4a'] as const, TULIP = ['#d8342c', '#f0c22c', '#e57fa0', '#e8862e', '#7a4f9e', '#f4f1ea'] as const;
/** One wooden shoe, its nose toward the aisle, turned up at the tip. */
function clog(b: Soup, x: number, y: number, z: number, len: number, hex: string): void {
  const w = len * 0.19, h = len * 0.32, tip: V = [x, y, z + h * 0.95], heel = y - len, waist = y - len * 0.45, dark = shadeOf(hex, 0.8);
  b.box(x - w, heel, z, x + w, waist, z + h, dark, false);
  b.quad([x - w * 0.7, heel + 0.01, z + h + 0.001], [x + w * 0.7, heel + 0.01, z + h + 0.001], [x + w * 0.7, waist, z + h + 0.001], [x - w * 0.7, waist, z + h + 0.001], '#6b4526');
  b.tri([x - w, waist, z + h], [x + w, waist, z + h], tip, shadeOf(hex, 1.12));
  b.tri([x + w, waist, z], tip, [x + w, waist, z + h], hex); b.tri([x - w, waist, z], [x - w, waist, z + h], tip, hex);
  b.tri([x - w, waist, z], tip, [x + w, waist, z], dark);
}
/** Wooden shoes, wooden tulips, Delft tiles and windmills on the counter; caps, shirts and key rings on a board behind. */
export function souvenirs(): MarketMesh {
  const b = new Soup();
  cloth(b, '#e07a2c', '#f4f1ea');
  // Shoes in pairs along the front, small ones first.
  for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) { const x = -L + 0.32 + i * 0.4, hex = KLOMP[(i * 2 + r) % 5]; for (const s of [-1, 1]) clog(b, x + s * 0.075, 0.02 - r * 0.31, TOP + r * 0.09, r ? 0.26 : 0.2, hex); }
  b.box(-L + 0.14, -0.58, TOP, L - 0.14, -0.27, TOP + 0.085, '#8a6238', true, false);
  // Buckets of wooden tulips.
  for (let i = 0; i < 4; i++) {
    const x = -L + 0.4 + i * 0.36, y = -0.76;
    drum(b, x, y, TOP, TOP + 0.2, 0.1, 0.13, 8, i % 2 ? '#f4f1ea' : DELFT, '#3f5a3a');
    for (let k = 0; k < 9; k++) { const a = k * 2.4, d = 0.03 + (k % 3) * 0.04, tx = x + d * 1.5 * Math.cos(a), ty = y + d * 1.5 * Math.sin(a), z = TOP + 0.42 + jit(k + i * 9) * 0.1; b.box(tx - 0.005, ty - 0.005, TOP + 0.18, tx + 0.005, ty + 0.005, z, '#4f8a42'); gem(b, tx, ty, z + 0.03, 0.03, TULIP[(k + i) % 6], 0.045); }
  }
  // Three windmills of Delft ware.
  for (let i = 0; i < 3; i++) {
    const x = 0.12 + i * 0.36, y = -0.76, z = TOP + 0.3;
    drum(b, x, y, TOP, z, 0.1, 0.06, 8, '#f4f6f8', DELFT); b.box(x - 0.012, y + 0.075, TOP + 0.02, x + 0.03, y + 0.09, TOP + 0.1, DELFT);
    for (let k = 0; k < 4; k++) { const a = 0.5 + i * 0.4 + k * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), f = y + 0.085; b.quad2([x, f, z - 0.02], [x + 0.17 * c, f, z - 0.02 + 0.17 * s], [x + 0.17 * c - 0.04 * s, f, z - 0.02 + 0.17 * s + 0.04 * c], [x - 0.04 * s, f, z - 0.02 + 0.04 * c], k % 2 ? DELFT : '#dfe8f2'); }
  }
  // Tiles stood on a rack at the end.
  for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) { const x = 1.26 + i * 0.22, z = TOP + 0.02 + r * 0.22, y = -0.74 - r * 0.05; b.box(x - 0.1, y - 0.015, z, x + 0.1, y, z + 0.2, '#f4f6f8'); b.quad([x + 0.05, y + 0.003, z + 0.05], [x - 0.05, y + 0.003, z + 0.05], [x - 0.06, y + 0.003, z + 0.13], [x + 0.02, y + 0.003, z + 0.16], DELFT); }
  // The board behind: orange shirts, caps, rows of key rings and magnets.
  b.box(-L + 0.2, -1.2, 0.98, L - 0.2, -1.16, 2.18, '#e9e2d0');
  for (let i = 0; i < 4; i++) { const x = -L + 0.55 + i * 0.5, hex = ['#e8862e', '#26282c', '#f4f1ea', '#c8322b'][i], y = -1.13; b.box(x - 0.15, y - 0.02, 1.5, x + 0.15, y, 2.1, hex, false); for (const s of [-1, 1]) b.quad2([x + s * 0.15, y, 2.1], [x + s * 0.24, y, 1.9], [x + s * 0.2, y, 1.84], [x + s * 0.15, y, 1.92], hex); for (let k = 0; k < 3; k++) b.quad([x + 0.07, y + 0.004, 1.76 + k * 0.08], [x - 0.07, y + 0.004, 1.76 + k * 0.08], [x - 0.07, y + 0.004, 1.81 + k * 0.08], [x + 0.07, y + 0.004, 1.81 + k * 0.08], i === 2 ? '#c8322b' : '#f4f1ea'); }
  for (let r = 0; r < 5; r++) for (let i = 0; i < 9; i++) { const x = 0.22 + i * 0.17, z = 1.34 + r * 0.16; b.box(x - 0.05, -1.16, z, x + 0.05, -1.14, z + 0.1, pick([...KLOMP, DELFT, '#f4f1ea'], i * 5 + r * 11)); }
  for (let i = 0; i < 8; i++) { const x = -L + 0.4 + i * 0.21; dome(b, x, -1.06, 1.22, 0.085, ['#e8862e', '#26282c', '#2f5fa8', '#c8322b'][i % 4], 7, 1); b.box(x - 0.06, -1.0, 1.215, x + 0.06, -0.9, 1.23, shadeOf(['#e8862e', '#26282c', '#2f5fa8', '#c8322b'][i % 4], 0.85), true, true); }
  // Little flags along the canvas edge.
  for (let i = 0; i < 10; i++) { const x = -L + 0.35 + i * 0.37; (['#c8322b', '#f4f1ea', DELFT] as const).forEach((hex, k) => b.quad2([x + 0.11, 0.03, 2.04 - k * 0.05], [x - 0.11, 0.03, 2.04 - k * 0.05], [x - 0.11, 0.03, 2.09 - k * 0.05], [x + 0.11, 0.03, 2.09 - k * 0.05], hex)); }
  return b.done('goods-general');
}
