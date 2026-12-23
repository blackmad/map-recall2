/**
 * The trades the first kit left out (lane stall-variety-20261223): bread, nuts, olives, stroopwafels, juice, spices,
 * toiletries, socks, phone cases, sausages, hot food, wool, bags, jewellery. Pure: no three.js, no IO.
 *
 * Read off the one full market-day drive down the Albert Cuypstraat (Gemeente Amsterdam panoramas, 2021-04-23, CC BY
 * 4.0), both rows, every ten metres. As in stallKit.ts and stallGoodsNear.ts, each trade has a plain far model (blocks
 * whose colours carry at 40 m) and a close-up one.
 */
import { FABRIC_BRIGHT, MARKET_TONES, SLOT, STALL, Soup, shadeOf, type MarketMesh } from './stallKit.js';
import { card, crate, dome, drum, gem, jit } from './stallGoodsNear.js';

type V = [number, number, number];
const S = STALL, L = S.length / 2, T = MARKET_TONES, TOP = S.counterH;
const pick = <X>(list: readonly X[], n: number): X => list[Math.floor(jit(n) * list.length)];

/** A cloth of the trader's own over the counter's front, a hand's width proud of the frame's. */
export function cloth(b: Soup, hex: string, hem: string | null = null): void {
  b.quad2([-L + 0.08, 0.055, 0.04], [L - 0.08, 0.055, 0.04], [L - 0.08, 0.055, TOP], [-L + 0.08, 0.055, TOP], hex);
  if (hem) b.quad([L - 0.08, 0.062, 0.12], [-L + 0.08, 0.062, 0.12], [-L + 0.08, 0.062, 0.2], [L - 0.08, 0.062, 0.2], hem);
}
/** Shelves behind the counter, front to the aisle: a back board and `n` boards. */
function shelves(b: Soup, n: number, z0: number, dz: number, hex: string, y = -1.45): void {
  b.box(-L + 0.2, y - 0.3, 0, L - 0.2, y - 0.26, z0 + n * dz, shadeOf(hex, 0.72));
  for (let k = 0; k < n; k++) b.box(-L + 0.2, y - 0.26, z0 + k * dz - 0.03, L - 0.2, y, z0 + k * dz, hex, true, true);
}
/** A pegboard behind the counter hung with a grid of small flat goods. */
function pegboard(b: Soup, cols: number, rows: number, seed: number, hexes: readonly string[], board: string, w = 0.7, h = 0.72): void {
  const x0 = -L + 0.2, x1 = L - 0.2, z0 = 1.02, z1 = 2.12, y = -1.12, dx = (x1 - x0) / cols, dz = (z1 - z0) / rows;
  b.box(x0, y - 0.04, z0 - 0.06, x1, y, z1 + 0.04, board);
  for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) { const x = x0 + (i + 0.5) * dx, z = z0 + r * dz; b.box(x - dx * w / 2, y, z, x + dx * w / 2, y + 0.03, z + dz * h, pick(hexes, seed + r * 37 + i * 5)); }
}
/** Far version of a grid of goods: a board and a few coloured strips. */
function farBoard(b: Soup, hexes: readonly string[], board: string, rows = 3): void {
  b.box(-L + 0.2, -1.16, 0.96, L - 0.2, -1.12, 2.16, board);
  for (let r = 0; r < rows; r++) for (let i = 0; i < 4; i++) { const x = -L + 0.28 + i * 0.88, z = 1.06 + r * 0.36; b.quad([x + 0.78, -1.11, z], [x, -1.11, z], [x, -1.11, z + 0.26], [x + 0.78, -1.11, z + 0.26], hexes[(i * 3 + r * 2) % hexes.length]); }
}
/** A block on the counter without its ends: neighbours hide them. */
function farBlock(b: Soup, x0: number, y0: number, x1: number, y1: number, z: number, side: string, lid: string): void {
  b.quad([x1, y1, TOP], [x0, y1, TOP], [x0, y1, z], [x1, y1, z], side);
  b.quad([x0, y0, TOP], [x1, y0, TOP], [x1, y0, z], [x0, y0, z], side);
  b.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], lid);
}
/** Far version of a counter of heaps: `rows` stepped rows of blocks. */
function farHeaps(b: Soup, hexes: readonly string[], cols: number, rows: number, tub: string | null, h = 0.16): void {
  const w = (S.length - 0.4) / cols, d = 0.9 / rows;
  for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) {
    const xa = -L + 0.2 + i * w, yb = -0.06 - r * d;
    farBlock(b, xa + 0.03, yb - d + 0.04, xa + w - 0.03, yb, TOP + h + r * 0.1, tub ?? hexes[(i * 3 + r * 5) % hexes.length], hexes[(i * 3 + r * 5) % hexes.length]);
  }
}

const CRUST = ['#c98a45', '#b3702f', '#dba85e', '#9a5a28', '#e3bd7c'] as const;
/** A loaf lying along x: a low arched bar with cut ends. */
function loaf(b: Soup, x: number, y: number, z: number, len: number, r: number, hex: string, alongY = false): void {
  const prof: [number, number][] = [[-r, 0], [-r * 0.8, r * 0.8], [0, r * 1.15], [r * 0.8, r * 0.8], [r, 0]], h = len / 2;
  const at = (u: number, [v, w]: [number, number]): V => alongY ? [x + v, y + u, z + w] : [x + u, y - v, z + w];
  for (let i = 0; i < 4; i++) b.quad(at(-h, prof[i + 1]), at(-h, prof[i]), at(h, prof[i]), at(h, prof[i + 1]), shadeOf(hex, i === 1 || i === 2 ? 1.12 : 0.9));
  for (const s of [-1, 1]) for (let i = 1; i < 4; i++) { const p = at(s * h, prof[0]), q = at(s * h, prof[i]), t = at(s * h, prof[i + 1]); if (s > 0) b.tri(p, t, q, shadeOf(hex, 1.2)); else b.tri(p, q, t, shadeOf(hex, 1.2)); }
}
export function breadModel(): MarketMesh {
  const b = new Soup();
  farHeaps(b, CRUST, 5, 2, '#8a6238', 0.2);
  b.box(-L + 0.3, -1.6, 0, L - 0.3, -1.3, 1.5, '#7a5a38', true, false, '#c98a45');
  return b.done('goods-bread');
}
/** Round and long loaves in baskets, a tray of rolls, baguettes stood in a basket at the end. */
export function breadNear(): MarketMesh {
  const b = new Soup();
  cloth(b, '#5a4030');
  for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) {
    const xa = -L + 0.15 + i * 0.66, y1 = 0.02 - r * 0.5, bed = crate(b, xa, xa + 0.62, y1 - 0.47, y1, TOP + r * 0.14, 0.13, 0.08, i % 2 ? '#a9793f' : '#8a6238'), k = i + r * 5, hex = pick(CRUST, k * 7 + 2);
    b.quad([xa, y1 - 0.47, bed(y1 - 0.47) - 0.03], [xa + 0.62, y1 - 0.47, bed(y1 - 0.47) - 0.03], [xa + 0.62, y1, bed(y1) - 0.03], [xa, y1, bed(y1) - 0.03], '#efe5cf');
    if (k % 3 === 0) for (let u = 0; u < 2; u++) for (let v = 0; v < 2; v++) dome(b, xa + 0.17 + u * 0.29, y1 - 0.13 - v * 0.22, bed(y1 - 0.13 - v * 0.22) - 0.02, 0.13, shadeOf(hex, 0.9 + jit(k + u + v * 3) * 0.2), 7, 0.75);
    else if (k % 3 === 1) for (let v = 0; v < 4; v++) loaf(b, xa + 0.1 + v * 0.14, y1 - 0.23, bed(y1 - 0.23) - 0.02, 0.4, 0.062, shadeOf(hex, 0.92 + jit(k + v) * 0.18), true);
    else for (let u = 0; u < 4; u++) for (let v = 0; v < 3; v++) dome(b, xa + 0.09 + u * 0.147, y1 - 0.09 - v * 0.14, bed(y1 - 0.09 - v * 0.14) - 0.01, 0.068, shadeOf(hex, 0.95 + jit(k + u * 3 + v) * 0.15), 5, 0.8);
    if (r === 1) card(b, xa + 0.31, y1, bed(y1) + 0.05, 0.14);
  }
  drum(b, L - 0.3, -0.3, TOP, TOP + 0.34, 0.16, 0.2, 9, '#a9793f', '#6b4a28');
  for (let i = 0; i < 9; i++) { const a = i * 0.7, r = i ? 0.11 : 0; b.box(L - 0.3 + r * Math.cos(a) - 0.026, -0.3 + r * Math.sin(a) - 0.026, TOP + 0.3, L - 0.3 + r * Math.cos(a) + 0.026, -0.3 + r * Math.sin(a) + 0.026, TOP + 0.7 + jit(i) * 0.1, pick(CRUST, i * 3)); }
  shelves(b, 3, 0.95, 0.4, '#8a6238');
  for (let k = 0; k < 3; k++) for (let i = 0; i < 9; i++) loaf(b, -L + 0.42 + i * 0.395, -1.58, 0.95 + k * 0.4, 0.33, 0.1, pick(CRUST, i + k * 11));
  return b.done('goods-bread');
}

const NUT = ['#b57a42', '#d9b27a', '#8a5230', '#e6cf9e', '#6b3a24', '#a83a2c', '#c9953f', '#7a8a3a'] as const;
/** A round tub with its goods heaped over the rim and a few pieces lying on the heap. */
function tub(b: Soup, x: number, y: number, z: number, r: number, side: string, hex: string, seed: number, bits = 5): void {
  drum(b, x, y, z, z + 0.13, r * 0.86, r, 8, side, null);
  dome(b, x, y, z + 0.1, r * 0.95, hex, 8, 0.62);
  for (let i = 0; i < bits; i++) { const a = i * 2.4 + seed, d = r * (0.2 + jit(seed + i) * 0.55); gem(b, x + d * Math.cos(a), y + d * Math.sin(a), z + 0.1 + r * 0.62 * (1 - (d / r) ** 2) + 0.005, r * 0.17, shadeOf(hex, 0.75 + jit(seed * 3 + i) * 0.5), r * 0.12); }
}
export function nutsModel(): MarketMesh {
  const b = new Soup();
  farHeaps(b, NUT, 6, 2, '#2f2a28');
  farBoard(b, ['#c9953f', '#8a5230', '#d9b27a'], '#5a2420', 2);
  return b.done('goods-nuts');
}
/** Roasted nuts and dried fruit in steel tubs on a black cloth, bagged portions hung behind. */
export function nutsNear(): MarketMesh {
  const b = new Soup();
  cloth(b, '#26242a', '#b8322a');
  for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) {
    const x = -L + 0.32 + i * 0.42, y = -0.14 - r * 0.33, z = TOP + 0.02 + r * 0.12;
    if (r) b.box(x - 0.2, y - 0.16, TOP, x + 0.2, y + 0.16, z, '#4a3f3a', false);
    tub(b, x, y, z, 0.165, i % 4 === 3 ? '#a07a4c' : '#aeb3b3', NUT[(i * 3 + r * 5) % NUT.length], i + r * 9, 6);
    if ((i + r) % 3 === 0) card(b, x, y + 0.15, z + 0.12, 0.12);
  }
  pegboard(b, 13, 3, 5, NUT, '#6b2a24', 0.72, 0.68);
  drum(b, L - 0.42, -1.4, TOP, TOP + 0.5, 0.2, 0.2, 10, '#c9ccc8', '#3a3431');
  return b.done('goods-nuts');
}

const OLIVE = ['#7f8a35', '#2f2a30', '#a5a542', '#b8482c', '#5f3a48', '#e9dfc0', '#d8a03a'] as const;
export function olivesModel(): MarketMesh {
  const b = new Soup();
  farHeaps(b, OLIVE, 6, 2, '#e9e6dc');
  for (let i = 0; i < 5; i++) b.box(-L + 0.3 + i * 0.7, -1.55, 0.95, -L + 0.85 + i * 0.7, -1.3, 1.35, OLIVE[(i * 2) % OLIVE.length], true, false, '#d8b45a');
  return b.done('goods-olives');
}
/** Olives and tapas in white bowls, feta and dried tomatoes, jars of oil and preserves on shelves behind. */
export function olivesNear(): MarketMesh {
  const b = new Soup();
  cloth(b, '#2f4a35');
  for (let r = 0; r < 2; r++) for (let i = 0; i < 7; i++) {
    const x = -L + 0.36 + i * 0.548, y = -0.2 - r * 0.48, z = TOP + 0.01 + r * 0.12, hex = OLIVE[(i * 3 + r * 4) % OLIVE.length];
    if (r) b.box(x - 0.26, y - 0.23, TOP, x + 0.26, y + 0.23, z, '#8b7457', true);
    drum(b, x, y, z, z + 0.14, 0.15, 0.23, 10, '#f3f0e6', shadeOf(hex, 0.6));
    for (let k = 0; k < 17; k++) { const a = k * 2.4, d = 0.19 * Math.sqrt((k + 0.5) / 17); gem(b, x + d * Math.cos(a), y + d * Math.sin(a), z + 0.145 + 0.05 * (1 - (d / 0.2) ** 2), 0.034, shadeOf(hex, 0.85 + jit(k + i * 3) * 0.35), 0.03); }
    b.box(x + 0.1, y - 0.02, z + 0.18, x + 0.27, y, z + 0.2, '#a07a4c', true, true);
    if (r) card(b, x - 0.12, y + 0.22, z + 0.06, 0.13);
  }
  shelves(b, 3, 1.0, 0.36, '#a07a4c');
  for (let k = 0; k < 3; k++) for (let i = 0; i < 14; i++) { const x = -L + 0.35 + i * 0.253, z = 1.0 + k * 0.36, tall = k === 2; drum(b, x, -1.55, z, z + (tall ? 0.24 : 0.17), tall ? 0.045 : 0.075, tall ? 0.045 : 0.075, 6, pick(tall ? ['#a9a13a', '#5a6b2a', '#c9a93a'] : OLIVE, i + k * 17), tall ? null : '#d8b45a'); if (tall) drum(b, x, -1.55, z + 0.24, z + 0.31, 0.02, 0.016, 5, '#3a2a20', '#2a2020'); }
  return b.done('goods-olives');
}

const WAFFLE = ['#c98a3c', '#b8742c', '#d99c4a'] as const;
export function wafflesModel(): MarketMesh {
  const b = new Soup();
  cloth(b, '#b8262a');
  for (let i = 0; i < 6; i++) b.box(-L + 0.25 + i * 0.6, -0.5, TOP, -L + 0.65 + i * 0.6, -0.12, TOP + 0.16 + (i % 3) * 0.09, WAFFLE[i % 3]);
  b.box(-L + 0.5, -1.3, TOP, L - 0.5, -0.9, TOP + 0.35, '#3a3633', true, false, '#8e9294');
  return b.done('goods-waffles');
}
/** Stroopwafels: stacks of waffles, tied packs, two round irons and the bowl of syrup, all over a red cloth. */
export function wafflesNear(): MarketMesh {
  const b = new Soup();
  cloth(b, '#c22a30', '#f6ead0');
  for (let i = 0; i < 9; i++) for (let r = 0; r < 2; r++) {
    const x = -L + 0.27 + i * 0.29, y = -0.12 - r * 0.29, n = 4 + Math.floor(jit(i * 3 + r) * 6);
    for (let k = 0; k < n; k++) drum(b, x + (jit(i + k) - 0.5) * 0.014, y, TOP + k * 0.024, TOP + k * 0.024 + 0.019, 0.115, 0.115, 8, WAFFLE[(k + i) % 3], k === n - 1 ? '#e0ac5c' : null);
    // The syrup's lattice on the top one, a ribbon round every third stack.
    const z = TOP + n * 0.024; for (const o of [-0.05, 0, 0.05]) { b.box(x - 0.09, y + o - 0.004, z - 0.005, x + 0.09, y + o + 0.004, z + 0.001, '#9a5a24', true); b.box(x + o - 0.004, y - 0.09, z - 0.005, x + o + 0.004, y + 0.09, z + 0.001, '#9a5a24', true); }
    if ((i + r) % 3 === 0) { b.box(x - 0.012, y - 0.12, TOP, x + 0.012, y + 0.12, z + 0.006, '#d8433f', true); gem(b, x, y, z + 0.02, 0.04, '#d8433f', 0.025); }
  }
  for (let i = 0; i < 2; i++) {
    const x = 0.98 + i * 0.52, y = -0.42;
    b.box(x - 0.22, y - 0.2, TOP, x + 0.22, y + 0.2, TOP + 0.16, '#aeb3b3');
    drum(b, x, y, TOP + 0.16, TOP + 0.2, 0.17, 0.17, 10, '#2b2927', '#4a4642');
    drum(b, x, y, TOP + 0.2, TOP + 0.206, 0.14, 0.14, 10, '#d99c4a', '#d99c4a');
    b.quad2([x - 0.16, y - 0.17, TOP + 0.2], [x + 0.16, y - 0.17, TOP + 0.2], [x + 0.16, y - 0.27, TOP + 0.5], [x - 0.16, y - 0.27, TOP + 0.5], '#35312e');
    b.box(x + 0.16, y - 0.01, TOP + 0.18, x + 0.27, y + 0.015, TOP + 0.205, '#1f1d1c');
  }
  drum(b, 0.72, -0.82, TOP, TOP + 0.24, 0.16, 0.18, 10, '#c9ccc8', '#7a3f14');
  for (const x of [-1.5, -0.4, 0.55]) card(b, x, 0.03, TOP + 0.02, 0.2);
  shelves(b, 2, 1.05, 0.42, '#f1ead8');
  for (let k = 0; k < 2; k++) for (let i = 0; i < 12; i++) { const x = -L + 0.4 + i * 0.29; drum(b, x, -1.58, 1.05 + k * 0.42, 1.27 + k * 0.42, 0.1, 0.1, 8, i % 3 ? '#d99c4a' : '#2f5fa8', i % 3 ? '#e8c07a' : '#f1ece0'); }
  return b.done('goods-waffles');
}

const JUICE = ['#f08a24', '#e2433c', '#7fb043', '#f2cf3f', '#d84a86', '#8a3f7a'] as const;
export function juiceModel(): MarketMesh {
  const b = new Soup();
  for (let i = 0; i < 6; i++) b.box(-L + 0.3 + i * 0.6, -0.5, TOP, -L + 0.68 + i * 0.6, -0.14, TOP + 0.46, JUICE[i], true, false, '#d8dcdc');
  for (let i = 0; i < 4; i++) b.box(-L + 0.2 + i * 0.92, -1.75, 0, -L + 1.0 + i * 0.92, -1.3, 1.1, i % 2 ? '#f08a24' : T.crateLight);
  for (let i = 0; i < 8; i++) b.quad([-L + 0.6 + i * 0.475, 0.05, 0.05], [-L + 0.12 + i * 0.475, 0.05, 0.05], [-L + 0.12 + i * 0.475, 0.05, TOP], [-L + 0.6 + i * 0.475, 0.05, TOP], i % 2 ? '#4f9a45' : '#f08a24');
  return b.done('goods-juice');
}
/** Fresh juice: coolers of juice with taps, cups in ice, cut fruit, a wall of orange crates, a striped front. */
export function juiceNear(): MarketMesh {
  const b = new Soup();
  for (let i = 0; i < 16; i++) { const xa = -L + 0.08 + i * 0.24; b.quad([xa + 0.24, 0.055, 0.04], [xa, 0.055, 0.04], [xa, 0.055, TOP], [xa + 0.24, 0.055, TOP], i % 2 ? '#4f9a45' : '#f08a24'); }
  for (let i = 0; i < 6; i++) {
    const x = -L + 0.45 + i * 0.44, y = -0.55, hex = JUICE[i];
    drum(b, x, y, TOP, TOP + 0.09, 0.15, 0.15, 10, '#aeb3b3', null);
    drum(b, x, y, TOP + 0.09, TOP + 0.45, 0.165, 0.165, 10, hex, shadeOf(hex, 1.25));
    drum(b, x, y, TOP + 0.45, TOP + 0.53, 0.165, 0.165, 10, '#e4f0f2', null); drum(b, x, y, TOP + 0.53, TOP + 0.57, 0.175, 0.12, 10, '#d8dcdc', '#eef1f0');
    b.box(x - 0.018, y + 0.16, TOP + 0.13, x + 0.018, y + 0.24, TOP + 0.17, '#2b2d2f', true, true);
    for (let k = 0; k < 3; k++) { const xx = x - 0.13 + k * 0.13; drum(b, xx, -0.12, TOP, TOP + 0.17, 0.036, 0.05, 7, k === 1 ? pick(JUICE, i * 3) : hex, '#fbf7ec'); b.box(xx + 0.008, -0.13, TOP + 0.15, xx + 0.02, -0.118, TOP + 0.27, '#e2433c', false); }
  }
  // Pineapples, melons and a press at the far end.
  for (let i = 0; i < 4; i++) { const x = L - 0.75 + (i % 2) * 0.27, y = -0.25 - Math.floor(i / 2) * 0.32; drum(b, x, y, TOP, TOP + 0.24, 0.08, 0.085, 7, '#c9882f', null); for (let k = 0; k < 6; k++) { const a = k * 1.05; b.quad2([x - 0.02 * Math.sin(a), y + 0.02 * Math.cos(a), TOP + 0.22], [x + 0.02 * Math.sin(a), y - 0.02 * Math.cos(a), TOP + 0.22], [x + 0.1 * Math.cos(a), y + 0.1 * Math.sin(a), TOP + 0.42], [x + 0.1 * Math.cos(a), y + 0.1 * Math.sin(a), TOP + 0.42], k % 2 ? '#3f7a3c' : '#5a9a48'); } }
  for (let i = 0; i < 5; i++) for (let k = 0; k < 3; k++) {
    const xa = -L + 0.2 + i * 0.73, z = k * 0.34, y1 = -1.3;
    crate(b, xa, xa + 0.68, y1 - 0.4, y1, z, 0.26, 0, k % 2 ? T.crateBright : T.crateLight);
    if (k === 2) for (let u = 0; u < 5; u++) for (let v = 0; v < 3; v++) dome(b, xa + 0.09 + u * 0.125, y1 - 0.07 - v * 0.13, z + 0.2, 0.066, i % 3 === 1 ? '#7fb043' : '#f08a24', 5);
  }
  for (const x of [-1.2, 0.2]) card(b, x, 0.03, TOP + 0.02, 0.22);
  return b.done('goods-juice');
}

const SPICE = ['#c8412a', '#e0a02c', '#d9752a', '#8a9a3f', '#7a4326', '#e6cf6a', '#a82f2a', '#5f6b35'] as const;
export function spicesModel(): MarketMesh {
  const b = new Soup();
  farHeaps(b, SPICE, 8, 2, '#a07a4c');
  farBoard(b, SPICE, '#cdb487', 2);
  return b.done('goods-spices');
}
/** Spices, seeds and tea: cones of powder in wooden bins, scoops, packets on a board behind. */
export function spicesNear(): MarketMesh {
  const b = new Soup();
  for (let r = 0; r < 3; r++) for (let i = 0; i < 11; i++) {
    const xa = -L + 0.14 + i * 0.339, y1 = 0.04 - r * 0.33, z = TOP + 0.01 + r * 0.13, hex = SPICE[(i * 3 + r * 5 + (i >> 2)) % SPICE.length], x = xa + 0.16, y = y1 - 0.15;
    b.box(xa, y1 - 0.31, TOP, xa + 0.325, y1, z + 0.09, i % 2 ? '#a07a4c' : '#b98d58', true, false, '#5a4028');
    const n = 7, tip: V = [x, y, z + 0.27], ring = Array.from({ length: n }, (_, k): V => [x + 0.145 * Math.cos(k * 2 * Math.PI / n), y + 0.14 * Math.sin(k * 2 * Math.PI / n), z + 0.095]);
    for (let k = 0; k < n; k++) b.tri(ring[k], ring[(k + 1) % n], tip, shadeOf(hex, 0.86 + 0.3 * Math.max(0, Math.sin((k + 0.5) * 2 * Math.PI / n))));
    if ((i + r) % 4 === 1) { b.box(x + 0.02, y + 0.02, z + 0.16, x + 0.09, y + 0.09, z + 0.2, '#c9ccc8', false); b.box(x + 0.08, y + 0.05, z + 0.18, x + 0.18, y + 0.065, z + 0.195, '#a07a4c', true, true); }
    if ((i + r * 2) % 3 === 0) card(b, x, y1 - 0.02, z + 0.07, 0.11);
  }
  pegboard(b, 16, 4, 3, [...SPICE, '#f1ece0', '#efe5cf'], '#d9c39a', 0.74, 0.72);
  return b.done('goods-spices');
}

const BOTTLE = ['#f4f1ea', '#5fb0cf', '#e57fa0', '#8fbf5a', '#e9a53a', '#7a4f9e', '#2f5fa8', '#f0d04a', '#d8433f', '#bfe3e0'] as const;
export function careModel(): MarketMesh {
  const b = new Soup();
  for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { const hex = BOTTLE[(i * 3 + r * 4) % BOTTLE.length]; farBlock(b, -L + 0.2 + i * 0.6, -0.36 - r * 0.32, -L + 0.74 + i * 0.6, -0.12 - r * 0.32, TOP + 0.24 + r * 0.16, hex, hex); }
  b.box(-L + 0.25, -1.62, 0, L - 0.25, -1.4, 1.75, '#dfe6ea');
  return b.done('goods-care');
}
/** Shampoo, soap and cleaning things: bottles in ranks on stepped boards, boxes of soap in front. */
export function careNear(): MarketMesh {
  const b = new Soup();
  const bottle = (x: number, y: number, z: number, k: number): void => {
    const hex = BOTTLE[k % BOTTLE.length], w = 0.032, h = 0.17 + (k % 3) * 0.025;
    b.box(x - w, y - 0.022, z, x + w, y + 0.022, z + h, hex); b.box(x - 0.013, y - 0.013, z + h, x + 0.013, y + 0.013, z + h + 0.035, k % 2 ? '#f4f1ea' : '#33363a');
    b.quad([x + w * 0.75, y + 0.024, z + h * 0.25], [x - w * 0.75, y + 0.024, z + h * 0.25], [x - w * 0.75, y + 0.024, z + h * 0.7], [x + w * 0.75, y + 0.024, z + h * 0.7], shadeOf(hex, k % 2 ? 0.6 : 1.5));
  };
  for (let r = 0; r < 4; r++) {
    const y = -0.3 - r * 0.21, z = TOP + 0.02 + r * 0.13;
    if (r) b.box(-L + 0.12, y - 0.1, TOP, L - 0.12, y + 0.1, z, '#dfe6ea');
    // Six bottles of a kind together, as they come out of the box.
    for (let i = 0; i < 42; i++) bottle(-L + 0.2 + i * 0.0878, y, z, Math.floor(i / 6) * 3 + r * 4);
  }
  for (let i = 0; i < 24; i++) { const x = -L + 0.21 + (i % 24) * 0.156; for (let k = 0; k < 2; k++) b.box(x - 0.065, -0.15, TOP + k * 0.05, x + 0.065, 0.02, TOP + 0.046 + k * 0.05, BOTTLE[(Math.floor(i / 4) * 3 + k) % BOTTLE.length]); }
  for (const x of [-1.3, 0, 1.3]) card(b, x, 0.04, TOP + 0.05, 0.18);
  // Rolls and packs stacked on the trader's side.
  for (let i = 0; i < 6; i++) for (let k = 0; k < 3; k++) b.box(-L + 0.25 + i * 0.6, -1.75, k * 0.36, -L + 0.8 + i * 0.6, -1.4, k * 0.36 + 0.33, pick(['#f4f1ea', '#5fb0cf', '#e57fa0', '#8fbf5a'], i * 5 + k));
  return b.done('goods-care');
}

const SOCK = ['#f1ece0', '#3a3a3f', '#d8433f', '#2f5fa8', '#8f9498', '#e9a53a', '#e57fa0', '#25304a', '#8fbf5a'] as const;
export function socksModel(): MarketMesh {
  const b = new Soup();
  farHeaps(b, SOCK, 5, 3, null, 0.08);
  for (let i = 0; i < 7; i++) b.box(-L + 0.3 + i * 0.49, -1.15, 1.45, -L + 0.68 + i * 0.49, -1.08, 2.0, SOCK[(i * 2 + 1) % SOCK.length], false, true);
  return b.done('goods-socks');
}
/** Socks and underwear: packs in ranks on a sloping rack, pairs hung in rows above. */
export function socksNear(): MarketMesh {
  const b = new Soup(), z = (y: number): number => TOP + 0.03 + (0.06 - y) * 0.42;
  b.quad([-L + 0.12, -0.98, z(-0.98)], [L - 0.12, -0.98, z(-0.98)], [L - 0.12, 0.06, z(0.06)], [-L + 0.12, 0.06, z(0.06)], '#d9d5ca');
  for (const x of [-L + 0.12, L - 0.12]) b.quad2([x, -0.98, TOP], [x, 0.06, TOP], [x, 0.06, z(0.06)], [x, -0.98, z(-0.98)], '#b9b4a8');
  for (let r = 0; r < 5; r++) for (let i = 0; i < 17; i++) {
    const x = -L + 0.26 + i * 0.217, y = -0.05 - r * 0.2, hex = SOCK[(Math.floor(i / 2) * 2 + r * 3) % SOCK.length], n = 1 + Math.floor(jit(i + r * 17) * 3);
    b.box(x - 0.09, y - 0.08, z(y) - 0.05, x + 0.09, y + 0.08, z(y) + 0.02 + n * 0.022, hex);
    b.box(x - 0.095, y - 0.015, z(y) - 0.05, x + 0.095, y + 0.03, z(y) + 0.024 + n * 0.022, r % 2 ? '#f4f1ea' : '#c8342b');
  }
  // Pairs on hooks from the front rail and along the back.
  for (const [y, z0, n] of [[0.0, 2.1, 19], [-1.3, 2.05, 21]] as const) { b.box(-L + 0.1, y - 0.012, z0, L - 0.1, y + 0.012, z0 + 0.024, T.steel, true, true); for (let i = 0; i < n; i++) { const x = -L + 0.2 + i * (S.length - 0.4) / (n - 1), hex = pick(SOCK, i * 7 + n), k = 0.26 + jit(i) * 0.06; b.box(x - 0.05, y - 0.012, z0 - k, x + 0.05, y + 0.012, z0 - 0.03, hex, false, true); b.box(x - 0.05, y - 0.012, z0 - k - 0.045, x + 0.085, y + 0.013, z0 - k + 0.02, shadeOf(hex, 0.85), true, true); } }
  for (const x of [-1.5, -0.5, 0.5, 1.5]) card(b, x, 0.05, z(0.05) + 0.02, 0.16);
  return b.done('goods-socks');
}

const CASE = ['#e57fa0', '#2b2d31', '#5fb0cf', '#f1ece0', '#7a4f9e', '#8fd0b0', '#e9a53a', '#d8433f', '#c9ccc8', '#25304a'] as const;
export function phonesModel(): MarketMesh {
  const b = new Soup();
  cloth(b, '#d84a86');
  farBoard(b, CASE, '#e9e6dc');
  farHeaps(b, CASE, 6, 2, '#f1ece0', 0.07);
  return b.done('goods-phones');
}
/** Phone cases by the hundred: a full board of them, trays of more, cables in loops, over a pink cloth. */
export function phonesNear(): MarketMesh {
  const b = new Soup();
  cloth(b, '#d84a86');
  pegboard(b, 26, 6, 9, CASE, '#efece4', 0.68, 0.82);
  for (let i = 0; i < 6; i++) {
    const xa = -L + 0.15 + i * 0.62, bed = crate(b, xa, xa + 0.58, -0.55, 0.05, TOP, 0.05, 0.16, '#f4f1ea');
    // Cases on edge like cards in a box.
    for (let r = 0; r < 3; r++) for (let k = 0; k < 9; k++) { const y = -0.03 - r * 0.18 - (k % 3) * 0.045, x = xa + 0.1 + Math.floor(k / 3) * 0.19; b.quad2([x - 0.075, y, bed(y) - 0.03], [x + 0.075, y, bed(y) - 0.03], [x + 0.075, y - 0.05, bed(y) + 0.12], [x - 0.075, y - 0.05, bed(y) + 0.12], pick(CASE, i * 31 + r * 7 + k)); }
    if (i % 2) card(b, xa + 0.29, 0.05, TOP + 0.06, 0.18);
  }
  for (let i = 0; i < 14; i++) { const x = -L + 0.35 + i * 0.25, hex = pick(CASE, i * 11 + 3), z = 2.0; for (const s of [-1, 1]) b.quad2([x + s * 0.045, 0.02, z - 0.28], [x + s * 0.03, 0.02, z - 0.28], [x + s * 0.005, 0.02, z], [x + s * 0.02, 0.02, z], hex); b.box(x - 0.045, 0.01, z - 0.3, x + 0.045, 0.03, z - 0.27, hex, true, true); }
  b.box(-L + 0.1, 0.01, 2.0, L - 0.1, 0.03, 2.02, T.steel, true, true);
  return b.done('goods-phones');
}

const MEAT = ['#8c3a30', '#a84a38', '#6b2a28', '#c2705a', '#7a3a2c'] as const;
export function sausageModel(): MarketMesh {
  const b = new Soup();
  farHeaps(b, MEAT, 5, 2, null, 0.14);
  for (let i = 0; i < 9; i++) b.box(-L + 0.35 + i * 0.4, -1.12, 1.4 + (i % 3) * 0.08, -L + 0.52 + i * 0.4, -1.0, 1.98, MEAT[i % MEAT.length], false, true);
  return b.done('goods-sausage');
}
/** Dried sausages: rows hung from two rails, more piled by kind on boards, hams, jars of mustard. */
export function sausageNear(): MarketMesh {
  const b = new Soup();
  cloth(b, '#f1ead8', '#a8322c');
  for (const [y, z, n, sd] of [[-0.02, 2.12, 22, 1], [-1.1, 2.1, 26, 7]] as const) {
    b.box(-L + 0.1, y - 0.012, z, L - 0.1, y + 0.012, z + 0.024, T.steel, true, true);
    for (let i = 0; i < n; i++) { const x = -L + 0.2 + i * (S.length - 0.4) / (n - 1), len = 0.13 + jit(i + sd) * 0.05, hex = pick(MEAT, i * 3 + sd); b.box(x - 0.004, y - 0.004, z - 0.06, x + 0.004, y + 0.004, z, '#e8e0cc', false); gem(b, x, y, z - 0.05 - len, 0.04, hex, len); }
  }
  for (let i = 0; i < 8; i++) {
    const xa = -L + 0.14 + i * 0.468, hex = pick(MEAT, i * 5 + 2), dusty = i % 3 === 1;
    b.box(xa, -0.62, TOP, xa + 0.44, 0.02, TOP + 0.03, '#b98d58');
    for (let k = 0; k < 11; k++) { const row = k < 6 ? 0 : 1; loaf(b, xa + 0.06 + (k - row * 6 + row * 0.5) * 0.064, -0.3, TOP + 0.03 + row * 0.055, 0.52, 0.034, dusty ? shadeOf('#d8c9b4', 0.85 + jit(k) * 0.2) : shadeOf(hex, 0.85 + jit(k + i) * 0.35), true); }
    card(b, xa + 0.22, 0.03, TOP + 0.03, 0.15);
  }
  for (let i = 0; i < 5; i++) { drum(b, -L + 0.4 + i * 0.36, -0.82, TOP, TOP + 0.16, 0.13, 0.11, 9, i % 2 ? '#8a4a32' : '#c2705a', '#e6a890'); }
  for (let i = 0; i < 9; i++) drum(b, 0.35 + i * 0.17, -0.82, TOP, TOP + 0.13, 0.055, 0.055, 7, i % 2 ? '#d9a433' : '#7a5a2a', '#b8322a');
  return b.done('goods-sausage');
}

const DISH = ['#d98a2c', '#c8412a', '#7f8a35', '#e6cf6a', '#8a4a24'] as const;
export function hotfoodModel(): MarketMesh {
  const b = new Soup();
  cloth(b, '#26282c');
  for (let i = 0; i < 4; i++) b.box(-L + 0.25 + i * 0.92, -0.75, TOP, -L + 0.98 + i * 0.92, -0.1, TOP + 0.2, '#2b2927', true, false, DISH[i]);
  b.box(-L + 0.3, -1.7, 0, L - 0.3, -1.3, 1.3, '#aeb3b3');
  return b.done('goods-hotfood');
}
/** Hot food: wide steel pans of curry and noodles over burners, a griddle with skewers, stacked boxes, a menu. */
export function hotfoodNear(): MarketMesh {
  const b = new Soup();
  cloth(b, '#26282c', '#e9a53a');
  for (let i = 0; i < 4; i++) {
    const x = -L + 0.52 + i * 0.76, y = -0.42, hex = DISH[i];
    drum(b, x, y, TOP, TOP + 0.08, 0.2, 0.2, 8, '#3a3633', null); drum(b, x, y, TOP + 0.06, TOP + 0.2, 0.27, 0.36, 14, '#4a4744', '#1f1d1c'); drum(b, x, y, TOP + 0.2, TOP + 0.206, 0.33, 0.33, 14, hex, hex);
    for (let k = 0; k < 34; k++) { const a = k * 2.4, d = 0.31 * Math.sqrt((k + 0.5) / 34); gem(b, x + d * Math.cos(a), y + d * Math.sin(a), TOP + 0.215, 0.035 + jit(k) * 0.02, pick([shadeOf(hex, 1.2), shadeOf(hex, 0.75), '#6aa84a', '#d8433f', '#efe0b0'], k * 3 + i), 0.03); }
    b.box(x + 0.1, y - 0.04, TOP + 0.21, x + 0.62, y - 0.015, TOP + 0.235, '#c9ccc8', true, true);
    card(b, x, 0.04, TOP + 0.03, 0.2);
  }
  // The griddle: skewers and dumplings on black steel.
  b.box(L - 0.84, -0.72, TOP, L - 0.14, -0.08, TOP + 0.13, '#55534f', true, false, '#2b2927');
  for (let i = 0; i < 8; i++) { const x = L - 0.77 + i * 0.08; b.box(x - 0.005, -0.66, TOP + 0.15, x + 0.005, -0.1, TOP + 0.16, '#d9c39a'); for (let k = 0; k < 4; k++) gem(b, x, -0.6 + k * 0.1, TOP + 0.16, 0.034, k % 2 ? '#a85a28' : '#c97a30', 0.028); }
  // Boxes and bowls behind, two gas bottles, a pan rack.
  for (let i = 0; i < 6; i++) { const x = -L + 0.45 + i * 0.32; for (let k = 0; k < 5 + (i * 3) % 4; k++) b.box(x - 0.1, -1.55, TOP + k * 0.05, x + 0.1, -1.35, TOP + k * 0.05 + 0.044, k % 2 ? '#f4f1ea' : '#e9e2d0'); }
  b.box(-L + 0.25, -1.7, TOP - 0.05, L - 0.25, -1.2, TOP, '#aeb3b3', true, true);
  for (const x of [0.8, 1.2]) { drum(b, x, -1.45, 0, 0.62, 0.15, 0.15, 9, '#4f7a94', '#6a93ab'); }
  for (let i = 0; i < 3; i++) drum(b, 0.55 + i * 0.42, -1.45, TOP, TOP + 0.24, 0.17, 0.17, 10, '#c9ccc8', '#e4e8e8');
  return b.done('goods-hotfood');
}

export function woolModel(): MarketMesh {
  const b = new Soup();
  farHeaps(b, FABRIC_BRIGHT, 8, 2, null, 0.13);
  farBoard(b, FABRIC_BRIGHT, '#e9d9a8');
  return b.done('goods-wool');
}
/** Wool, buttons and ribbon: balls of yarn in pigeonholes and heaps, spools in ranks, trays of buttons. */
export function woolNear(): MarketMesh {
  const b = new Soup();
  cloth(b, '#efc33a');
  shelves(b, 4, 0.95, 0.29, '#d9b878', -1.05);
  for (let k = 0; k < 4; k++) for (let i = 0; i < 9; i++) { const xa = -L + 0.24 + i * 0.39, hex = FABRIC_BRIGHT[(i * 3 + k * 5) % FABRIC_BRIGHT.length]; b.box(xa - 0.012, -1.31, 0.95 + k * 0.29, xa + 0.012, -1.05, 1.21 + k * 0.29, '#c9a566', false); for (let n = 0; n < 5; n++) dome(b, xa + 0.08 + (n % 3) * 0.115 + (n > 2 ? 0.055 : 0), -1.15, 0.95 + k * 0.29 + (n > 2 ? 0.09 : 0), 0.066, shadeOf(hex, 0.9 + jit(n + i) * 0.2), 5, 1.4); }
  for (let i = 0; i < 5; i++) { const xa = -L + 0.15 + i * 0.5, bed = crate(b, xa, xa + 0.46, -0.6, 0.04, TOP, 0.1, 0.12, T.crateLight), hex = FABRIC_BRIGHT[(i * 5 + 1) % FABRIC_BRIGHT.length]; for (let k = 0; k < 12; k++) { const y = -0.08 - Math.floor(k / 3) * 0.14; dome(b, xa + 0.09 + (k % 3) * 0.14, y, bed(y) - 0.03, 0.078, pick([hex, shadeOf(hex, 1.25), shadeOf(hex, 0.75), FABRIC_BRIGHT[(i * 5 + 4) % FABRIC_BRIGHT.length]], k + i * 7), 5, 1.1); } card(b, xa + 0.23, 0.05, TOP + 0.08, 0.13); }
  for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { const x = 0.75 + i * 0.13, y = -0.04 - r * 0.16, z = TOP + r * 0.05, hex = FABRIC_BRIGHT[(i + r * 4) % FABRIC_BRIGHT.length]; drum(b, x, y, z, z + 0.1, 0.052, 0.052, 7, hex, '#f4f1ea'); }
  for (let i = 0; i < 2; i++) { b.box(0.72 + i * 0.58, -0.95, TOP + 0.2, 1.24 + i * 0.58, -0.7, TOP + 0.25, '#f4f1ea'); for (let k = 0; k < 12; k++) gem(b, 0.77 + i * 0.58 + (k % 8) * 0.06, -0.9 + Math.floor(k / 8) * 0.07, TOP + 0.255, 0.024, pick(FABRIC_BRIGHT, k + i * 40), 0.012); }
  return b.done('goods-wool');
}

const TRUNK = ['#25304a', '#a83250', '#2b2d31', '#2f8f7a', '#c96a3a', '#8f9498', '#7a4f9e'] as const;
/** A cabin case stood up: shell, ribs, wheels, pull-out handle; its face to the aisle. */
function trolley(b: Soup, x: number, y: number, z: number, h: number, hex: string): void {
  const w = h * 0.34;
  b.box(x - w, y - 0.12, z + 0.04, x + w, y + 0.12, z + h, hex);
  for (const u of [-0.55, 0, 0.55]) b.box(x + u * w - 0.012, y + 0.12, z + 0.08, x + u * w + 0.012, y + 0.128, z + h - 0.05, shadeOf(hex, 1.3), false);
  for (const s of [-1, 1]) { b.box(x + s * w * 0.7 - 0.02, y - 0.1, z, x + s * w * 0.7 + 0.02, y + 0.1, z + 0.04, '#1f2022', false); b.box(x + s * w * 0.5 - 0.008, y - 0.1, z + h, x + s * w * 0.5 + 0.008, y - 0.085, z + h + 0.2, '#aeb3b3', false); }
  b.box(x - w * 0.5, y - 0.105, z + h + 0.19, x + w * 0.5, y - 0.08, z + h + 0.215, '#2b2d31', true, true);
}
export function bagsModel(): MarketMesh {
  const b = new Soup();
  for (let i = 0; i < 6; i++) { b.box(-L + 0.25 + i * 0.62, -0.7, TOP, -L + 0.68 + i * 0.62, -0.42, TOP + 0.62, TRUNK[i % TRUNK.length]); b.box(-L + 0.3 + i * 0.6, -1.2, 1.55, -L + 0.68 + i * 0.6, -1.0, 2.05, TRUNK[(i * 3 + 2) % TRUNK.length], false, true); }
  for (let i = 0; i < 3; i++) b.box(-L + 0.5 + i * 1.2, 0.08, 0, -L + 0.95 + i * 1.2, 0.36, 0.62, TRUNK[(i * 2 + 1) % TRUNK.length]);
  return b.done('goods-bags');
}
/** Suitcases in a rank on the counter and the ground, backpacks hung above, belts at the end. */
export function bagsNear(): MarketMesh {
  const b = new Soup();
  for (let i = 0; i < 8; i++) trolley(b, -L + 0.36 + i * 0.44, -0.62, TOP, 0.56 + (i % 3) * 0.05, TRUNK[(i * 3) % TRUNK.length]);
  for (let i = 0; i < 6; i++) trolley(b, -L + 0.42 + i * 0.63, 0.26, 0, 0.55 + (i % 2) * 0.14, TRUNK[(i * 2 + 3) % TRUNK.length]);
  b.box(-L + 0.1, -0.06, 2.12, L - 0.1, -0.035, 2.145, T.steel, true, true);
  for (let i = 0; i < 8; i++) {
    const x = -L + 0.35 + i * 0.47, hex = FABRIC_BRIGHT[(i * 5 + 3) % FABRIC_BRIGHT.length], z = 1.68;
    b.box(x - 0.14, -0.13, z, x + 0.14, 0.02, z + 0.3, hex, true, true); dome(b, x, -0.055, z + 0.3, 0.135, hex, 8, 0.6);
    b.box(x - 0.1, 0.02, z + 0.03, x + 0.1, 0.055, z + 0.15, shadeOf(hex, 0.75), true, true); b.box(x - 0.008, -0.06, z + 0.36, x + 0.008, -0.04, 2.12, '#2b2d31', false);
  }
  for (let i = 0; i < 12; i++) b.box(L - 0.28, -0.2 - i * 0.055, 1.15, L - 0.25, -0.17 - i * 0.055, 2.05, pick(['#3a2a20', '#8a4a2c', '#1f2022', '#b98a5a'], i), false, true);
  for (const x of [-1.1, 0.5]) card(b, x, 0.02, TOP + 0.02, 0.22);
  for (let i = 0; i < 5; i++) b.box(-L + 0.3 + i * 0.72, -1.85, 0, -L + 0.95 + i * 0.72, -1.4, 0.5 + jit(i) * 0.5, T.cardboard);
  return b.done('goods-bags');
}

const VELVET = ['#2b2440', '#5a1f34', '#1f3a4a'] as const;
export function jewelsModel(): MarketMesh {
  const b = new Soup();
  for (let i = 0; i < 6; i++) b.quad2([-L + 0.2 + i * 0.61, -0.1, TOP + 0.02], [-L + 0.76 + i * 0.61, -0.1, TOP + 0.02], [-L + 0.76 + i * 0.61, -0.6, TOP + 0.42], [-L + 0.2 + i * 0.61, -0.6, TOP + 0.42], VELVET[i % 3]);
  farBoard(b, ['#d8b45a', '#c9ccc8', '#5fb0cf', '#2b2d31'], '#e9e2d0', 2);
  return b.done('goods-jewels');
}
/** Sunglasses and jewellery: pairs in ranks on sloping boards, busts with necklaces, rings on velvet. */
export function jewelsNear(): MarketMesh {
  const b = new Soup(), z = (y: number): number => TOP + 0.03 + (0.02 - y) * 0.75;
  for (let i = 0; i < 6; i++) {
    const xa = -L + 0.14 + i * 0.622, xb = xa + 0.59, shades = i % 2 === 0;
    b.quad([xa, -0.62, z(-0.62)], [xb, -0.62, z(-0.62)], [xb, 0.02, z(0.02)], [xa, 0.02, z(0.02)], shades ? '#efece4' : VELVET[(i >> 1) % 3]);
    b.quad([xb, 0.022, TOP], [xa, 0.022, TOP], [xa, 0.022, z(0.02) + 0.01], [xb, 0.022, z(0.02) + 0.01], '#a07a4c');
    for (const x of [xa, xb]) b.quad2([x, -0.62, TOP], [x, 0.02, TOP], [x, 0.02, z(0.02)], [x, -0.62, z(-0.62)], '#a07a4c');
    if (shades) for (let r = 0; r < 5; r++) for (let k = 0; k < 3; k++) { const x = xa + 0.11 + k * 0.187, y = -0.05 - r * 0.125, hex = pick(['#1f2022', '#6b3a1c', '#a83250', '#25304a', '#d8b45a'], i * 17 + r * 3 + k), lens = pick(['#3a3a4a', '#5a3a24', '#2f6b8a'], i + r + k); for (const s of [-1, 1]) { gem(b, x + s * 0.036, y, z(y) + 0.02, 0.034, lens, 0.018); } b.box(x - 0.075, y - 0.012, z(y) + 0.026, x + 0.075, y + 0.004, z(y) + 0.036, hex); }
    else for (let r = 0; r < 5; r++) for (let k = 0; k < 7; k++) { const y = -0.05 - r * 0.125; gem(b, xa + 0.06 + k * 0.078, y, z(y) + 0.012, 0.02, pick(['#d8b45a', '#d9dcdc', '#5fb0cf', '#d84a86', '#d8b45a'], i * 13 + r * 7 + k), 0.018); }
  }
  for (let i = 0; i < 7; i++) {
    const x = -L + 0.42 + i * 0.53, y = -0.82, v = VELVET[i % 3];
    drum(b, x, y, TOP, TOP + 0.4, 0.06, 0.13, 8, v, null); drum(b, x, y, TOP + 0.4, TOP + 0.62, 0.13, 0.045, 8, v, shadeOf(v, 1.2));
    for (let k = 0; k < 11; k++) { const a = Math.PI * (k / 10), r = 0.1; gem(b, x + r * Math.cos(a), y + 0.115, TOP + 0.52 - 0.12 * Math.sin(a), 0.014 + (k === 5 ? 0.014 : 0), i % 2 ? '#d8b45a' : pick(['#5fb0cf', '#d84a86', '#8fbf5a'], i), 0.016); }
  }
  // Scarves over a rail behind.
  b.box(-L + 0.2, -1.42, 1.95, L - 0.2, -1.39, 1.975, T.steel, true, true);
  for (let i = 0; i < 17; i++) { const x = -L + 0.32 + i * 0.21, hex = FABRIC_BRIGHT[(i * 3 + 1) % FABRIC_BRIGHT.length]; b.box(x - 0.08, -1.43, 1.1 + jit(i) * 0.25, x + 0.08, -1.38, 1.99, hex); }
  for (const x of [-0.9, 0.9]) card(b, x, 0.03, TOP + 0.03, 0.18);
  return b.done('goods-jewels');
}

/** Coffee from a cart (2021-04-23: a wooden cart, a mint trailer): no frame, a parasol of its own in the instance tone. */
function cart(b: Soup): void {
  const wood = '#9a6a3c', x0 = -1.05, x1 = 1.05, y0 = -1.0, y1 = 0.0;
  b.box(x0, y0, 0.42, x1, y1, TOP + 0.08, wood, true, true, '#c9995e');
  for (const x of [x0 + 0.12, x1 - 0.18]) b.box(x, y0 + 0.1, 0, x + 0.06, y0 + 0.16, 0.42, shadeOf(wood, 0.6), false);
  b.box(x0 + 0.06, y1, 0.5, x1 - 0.06, y1 + 0.012, TOP, shadeOf(wood, 1.12), false);
  // The canopy on two posts.
  for (const x of [x0 + 0.06, x1 - 0.1]) b.box(x, y0 + 0.06, TOP, x + 0.045, y0 + 0.105, 2.3, shadeOf(wood, 0.7), false);
  const c: V[] = [[-1.45, -1.5, 2.25], [1.45, -1.5, 2.25], [1.45, 0.45, 2.25], [-1.45, 0.45, 2.25]], p: V = [0, -0.52, 2.72];
  for (let i = 0; i < 4; i++) { const q = c[i], r = c[(i + 1) % 4]; b.tri(q, r, p, SLOT); b.tri(q, p, r, SLOT); b.quad2(q, r, [r[0], r[1], 2.08], [q[0], q[1], 2.08], i % 2 ? '#f1ece0' : SLOT); }
}
export function coffeeModel(): MarketMesh {
  const b = new Soup();
  cart(b);
  for (const x of [-0.7, 0.7]) b.box(x - 0.3, 0.02, 0.02, x + 0.3, 0.08, 0.62, '#2b2927');
  b.box(-0.45, -0.7, TOP + 0.08, 0.35, -0.25, TOP + 0.5, '#aeb3b3', true, false, '#d8dcdc');
  return b.done('goods-coffee');
}
export function coffeeNear(): MarketMesh {
  const b = new Soup(), top = TOP + 0.08;
  cart(b);
  // Spoked wheels.
  for (const x of [-0.7, 0.7]) for (let k = 0; k < 14; k++) {
    const a = k * 2 * Math.PI / 14, e = (k + 1) * 2 * Math.PI / 14, at = (r: number, t: number): V => [x + r * Math.cos(t), 0.05, 0.36 + r * Math.sin(t)];
    b.quad2(at(0.3, a), at(0.35, a), at(0.35, e), at(0.3, e), '#26282a');
    if (k % 2) b.quad2(at(0.02, a - 0.4), at(0.31, a - 0.02), at(0.31, a + 0.02), at(0.02, a + 0.4), '#c22a30');
  }
  // The machine, cups, a cake stand, a grinder.
  b.box(-0.45, -0.72, top, 0.35, -0.3, top + 0.12, '#c9ccc8'); b.box(-0.45, -0.72, top + 0.12, 0.35, -0.5, top + 0.4, '#d8dcdc'); b.box(-0.45, -0.72, top + 0.4, 0.35, -0.28, top + 0.52, '#c22a30', true, true, '#e4e8e8');
  for (const x of [-0.25, 0.14]) { drum(b, x, -0.38, top + 0.32, top + 0.4, 0.045, 0.045, 7, '#2b2d2f', null); b.box(x - 0.012, -0.38, top + 0.33, x + 0.012, -0.18, top + 0.35, '#1f2022', true, true); drum(b, x, -0.38, top + 0.12, top + 0.2, 0.03, 0.04, 7, '#f4f1ea', '#4a2c18'); }
  for (let i = 0; i < 12; i++) drum(b, -0.38 + (i % 6) * 0.13, -0.62 + Math.floor(i / 6) * 0.12, top + 0.52, top + 0.6, 0.032, 0.042, 7, '#f4f1ea', '#d9d3c4');
  drum(b, 0.58, -0.5, top, top + 0.24, 0.08, 0.08, 7, '#2b2d2f', null); drum(b, 0.58, -0.5, top + 0.24, top + 0.44, 0.05, 0.1, 8, '#6b4a30', '#3a2418');
  drum(b, -0.76, -0.32, top, top + 0.14, 0.035, 0.035, 7, '#d8dcdc', null); drum(b, -0.76, -0.32, top + 0.14, top + 0.16, 0.19, 0.19, 10, '#f4f1ea', '#fbf7ec');
  for (let i = 0; i < 6; i++) dome(b, -0.76 + 0.11 * Math.cos(i * 1.05), -0.32 + 0.11 * Math.sin(i * 1.05), top + 0.16, 0.052, pick(['#8a4a24', '#d9a35a', '#4a2c18'], i), 6, 1.2);
  for (let i = 0; i < 6; i++) b.box(0.78 + (i % 2) * 0.11, -0.4 + Math.floor(i / 2) * 0.12, top, 0.87 + (i % 2) * 0.11, -0.32 + Math.floor(i / 2) * 0.12, top + 0.2, pick(['#8a5a34', '#2f4a35', '#c22a30'], i));
  // A bistro table and two stools beside it.
  drum(b, 1.6, -0.45, 0, 0.03, 0.2, 0.2, 9, '#2b2d2f', '#2b2d2f'); drum(b, 1.6, -0.45, 0.03, 0.72, 0.022, 0.022, 6, '#2b2d2f', null); drum(b, 1.6, -0.45, 0.72, 0.75, 0.3, 0.3, 12, '#c9995e', '#dcb078');
  for (const y of [-1.15, 0.12]) { drum(b, 1.6, y, 0.42, 0.46, 0.16, 0.16, 9, '#c22a30', '#d8433f'); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.box(1.6 + u * 0.1 - 0.01, y + v * 0.1 - 0.01, 0, 1.6 + u * 0.1 + 0.01, y + v * 0.1 + 0.01, 0.42, '#2b2d2f', false); }
  for (const y of [-0.52, -0.36]) drum(b, 1.6, y, 0.75, 0.82, 0.03, 0.04, 7, '#f4f1ea', '#4a2c18');
  card(b, 0.1, 0.0, top + 0.02, 0.2);
  return b.done('goods-coffee');
}
