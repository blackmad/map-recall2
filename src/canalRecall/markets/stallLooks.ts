/**
 * Second and third versions of the common trades, and what else tells one stall from the next: sales trailers, pop-up
 * tents, chalk boards on the ground, bunting (lane stall-variety-20261223). Pure: no three.js, no IO.
 *
 * A look is a close-up model only. Beyond NEAR_M every look of a trade draws the trade's one plain model, so a look costs
 * a draw only while such a stall is near (marketLayer.ts). The placer gives neighbours of one trade different looks.
 */
import { FABRIC_BRIGHT, MARKET_TONES, SLOT, STALL, Soup, shadeOf, skirt, type MarketMesh } from './stallKit.js';
import { card, crate, dome, drum, dress, dressNear, gem, jit, piles, rail } from './stallGoodsNear.js';
import { cloth } from './tradeGoods.js';

type V = [number, number, number];
const S = STALL, L = S.length / 2, T = MARKET_TONES, TOP = S.counterH;
const pick = <X>(list: readonly X[], n: number): X => list[Math.floor(jit(n) * list.length)];

const BOWLED = ['#d2352a', '#ee8a26', '#f0cc3a', '#5b2f58', '#7fb043', '#b8283a', '#e8743a', '#3a3360', '#a9c94c'] as const;
/** Fruit sold by the bowl: ranks of plastic bowls on a green cloth, black and blue crates stepped up behind. */
export function produceBowls(): MarketMesh {
  const b = new Soup();
  cloth(b, '#2f6b3a');
  b.quad([-L + 0.1, -0.62, TOP + 0.012], [L - 0.1, -0.62, TOP + 0.012], [L - 0.1, 0.05, TOP + 0.012], [-L + 0.1, 0.05, TOP + 0.012], '#3f8a4a');
  for (let r = 0; r < 3; r++) for (let i = 0; i < 14; i++) {
    const x = -L + 0.25 + i * 0.27, y = -0.08 - r * 0.21, hex = BOWLED[(Math.floor(i / 2) * 2 + r * 3) % BOWLED.length];
    drum(b, x, y, TOP + 0.01, TOP + 0.075, 0.06, 0.1, 7, i % 4 < 2 ? '#d8433f' : '#5fb0cf', null);
    for (let k = 0; k < 4; k++) { const a = k * 2.1 + i, d = k === 3 ? 0 : 0.048; dome(b, x + d * Math.cos(a), y + d * Math.sin(a), TOP + (k === 3 ? 0.1 : 0.06), 0.044, shadeOf(hex, 0.92 + jit(i * 5 + k) * 0.2), 5); }
    if (r === 2 && i % 3 === 1) card(b, x, y + 0.1, TOP + 0.13, 0.17);
  }
  for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) {
    const xa = -L + 0.16 + i * 0.616, y1 = -0.72 - r * 0.42, bed = crate(b, xa, xa + 0.59, y1 - 0.4, y1, TOP + 0.12 + r * 0.24, 0.16, 0.12, (i + r) % 2 ? '#2f5fa8' : '#2b2d2f'), hex = BOWLED[(i * 4 + r * 3 + 1) % BOWLED.length];
    b.quad([xa, y1 - 0.4, bed(y1 - 0.4) - 0.02], [xa + 0.59, y1 - 0.4, bed(y1 - 0.4) - 0.02], [xa + 0.59, y1, bed(y1) - 0.02], [xa, y1, bed(y1) - 0.02], shadeOf(hex, 0.6));
    for (let k = 0; k < 9; k++) { const y = y1 - 0.08 - Math.floor(k / 3) * 0.13; dome(b, xa + 0.11 + (k % 3) * 0.185, y, bed(y) - 0.02, 0.088, shadeOf(hex, 0.9 + jit(k + i * 9) * 0.2), 5); }
  }
  return b.done('goods-produce');
}
/** Farm produce: greens and roots in wooden boxes, pumpkins on the ground, bunches of carrots, jars at the back. */
export function produceFarm(): MarketMesh {
  const b = new Soup(), GREEN = ['#4f8f45', '#6aa84a', '#3f7a3c', '#8a4a6a', '#e9e2c8'];
  for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) {
    const xa = -L + 0.14 + i * 0.75, y1 = 0.06 - r * 0.52, bed = crate(b, xa, xa + 0.72, y1 - 0.5, y1, TOP + 0.02 + r * 0.2, 0.2, 0.14, i % 2 ? '#c99a5e' : '#a9793f'), k = i + r * 5;
    b.quad([xa, y1 - 0.5, bed(y1 - 0.5) - 0.03], [xa + 0.72, y1 - 0.5, bed(y1 - 0.5) - 0.03], [xa + 0.72, y1, bed(y1) - 0.03], [xa, y1, bed(y1) - 0.03], '#3a4a2c');
    if (k % 3 === 0) for (let n = 0; n < 6; n++) { const x = xa + 0.13 + (n % 3) * 0.23, y = y1 - 0.13 - Math.floor(n / 3) * 0.23; dome(b, x, y, bed(y) - 0.02, 0.125, pick(GREEN, k * 5), 8, 0.85); dome(b, x, y, bed(y) + 0.02, 0.085, shadeOf(pick(GREEN, k * 5), 1.3), 6, 1); }
    else if (k % 3 === 1) for (let n = 0; n < 9; n++) { const x = xa + 0.07 + n * 0.072; for (let m = 0; m < 2; m++) gem(b, x, y1 - 0.12 - m * 0.05, bed(y1 - 0.15) + m * 0.04, 0.03, k % 2 ? '#e8743a' : '#e9e2c8', 0.03); b.box(x - 0.022, y1 - 0.4, bed(y1 - 0.3), x + 0.022, y1 - 0.16, bed(y1 - 0.2) + 0.045, k % 2 ? '#e8743a' : '#c9527a'); b.quad2([x - 0.05, y1 - 0.4, bed(y1 - 0.4) + 0.02], [x + 0.05, y1 - 0.4, bed(y1 - 0.4) + 0.02], [x + 0.06, y1 - 0.49, bed(y1 - 0.4) + 0.2], [x - 0.06, y1 - 0.49, bed(y1 - 0.4) + 0.2], '#5a9a48'); }
    else for (let n = 0; n < 18; n++) { const y = y1 - 0.07 - Math.floor(n / 6) * 0.15; dome(b, xa + 0.07 + (n % 6) * 0.116, y, bed(y) - 0.02, 0.066, shadeOf(k % 2 ? '#c9a36a' : '#8c3f3a', 0.85 + jit(n + k) * 0.25), 5, 0.9); }
    if (r) card(b, xa + 0.36, y1 - 0.02, bed(y1) + 0.03, 0.19);
  }
  for (let i = 0; i < 6; i++) { const x = -L + 0.45 + i * 0.62, r = 0.15 + jit(i) * 0.05; drum(b, x, 0.27, 0, r * 0.6, r * 0.7, r, 9, i % 2 ? '#e2762a' : '#c9a24a', null); dome(b, x, 0.27, r * 0.6, r, i % 2 ? '#e2762a' : '#d8b45a', 9, 0.6); b.box(x - 0.018, 0.255, r * 1.1, x + 0.018, 0.285, r * 1.1 + 0.08, '#5a6b35'); }
  b.box(-L + 0.2, -1.75, 0, L - 0.2, -1.45, 1.5, '#8a6238', true, false, '#a9793f');
  for (let i = 0; i < 15; i++) { const x = -L + 0.35 + i * 0.235; drum(b, x, -1.6, 1.5, 1.68, 0.07, 0.07, 7, pick(['#8c3a30', '#d9a433', '#7f8a35', '#e6cf9e'], i * 3), '#f1ece0'); }
  return b.done('goods-produce');
}

/** Jeans: stacks of folded denim, pairs hung along the canvas edge, a rail of jackets behind. */
export function fabricDenim(): MarketMesh {
  const b = new Soup(), DENIM = ['#3f5f8f', '#2a3f66', '#6f90b5', '#25304a', '#3a3a3f', '#9fb4c9', '#b09a78'];
  for (let i = 0; i < 9; i++) for (const y of [-0.72, -0.25]) { const n = 3 + Math.floor(jit(i * 3 + y * 7) * 4); for (let k = 0; k < n; k++) b.box(-L + 0.18 + i * 0.41, y - 0.19, TOP + k * 0.06, -L + 0.54 + i * 0.41, y + 0.19, TOP + k * 0.06 + 0.053, pick(DENIM, i * 5 + k + (y < -0.5 ? 40 : 0))); }
  b.box(-L + 0.1, 0, 2.12, L - 0.1, 0.025, 2.145, T.steel, true, true);
  for (let i = 0; i < 8; i++) {
    const x = -L + 0.36 + i * 0.47, hex = DENIM[(i * 3) % DENIM.length], z = 2.08, w = 0.15;
    b.quad2([x - w, 0.012, z - 0.22], [x + w, 0.012, z - 0.22], [x + w * 0.85, 0.012, z], [x - w * 0.85, 0.012, z], hex);
    for (const s of [-1, 1]) b.quad2([x + s * w * 1.05, 0.012, z - 0.72], [x + s * w * 0.35, 0.012, z - 0.72], [x + s * 0.01, 0.012, z - 0.22], [x + s * w, 0.012, z - 0.22], shadeOf(hex, s > 0 ? 1.12 : 0.92));
    b.box(x - w * 0.85, 0.008, z - 0.04, x + w * 0.85, 0.02, z, shadeOf(hex, 0.6)); b.box(x + 0.03, 0.013, z - 0.17, x + 0.11, 0.02, z - 0.08, '#c9853a');
  }
  b.box(-L + 0.2, -1.57, 1.95, L - 0.2, -1.54, 1.98, T.steel);
  for (let i = 0; i < 26; i++) b.box(-L + 0.26 + i * 0.135, -1.78, 1.05 + jit(i) * 0.2, -L + 0.36 + i * 0.135, -1.34, 1.93, shadeOf(pick(DENIM, i * 7), 0.9 + jit(i) * 0.2));
  for (const x of [-1, 1]) card(b, x, 0.02, TOP + 0.02, 0.24);
  return b.done('goods-fabric');
}
/** Football shirts and T-shirts: a wall of them flat against the back, more on hangers, folded ones in boxes. */
export function fabricShirts(): MarketMesh {
  const b = new Soup(), TEAM = ['#d8433f', '#f07a2c', '#f1ece0', '#2f5fa8', '#25304a', '#efc33a', '#3a3a3f', '#5fb0cf', '#2f8f7a'];
  b.box(-L + 0.15, -1.32, 0.95, L - 0.15, -1.28, 2.2, '#d9d5ca');
  const shirt = (x: number, y: number, z: number, h: number, hex: string, trim: string): void => {
    const w = h * 0.34;
    b.quad2([x - w, y, z - h], [x + w, y, z - h], [x + w, y, z], [x - w, y, z], hex);
    for (const s of [-1, 1]) b.quad2([x + s * w * 1.7, y, z - h * 0.4], [x + s * w, y, z - h * 0.46], [x + s * w, y, z - h * 0.02], [x + s * w * 1.25, y, z - h * 0.1], shadeOf(hex, 0.85));
    b.quad([x + w * 0.3, y + 0.006, z - h * 0.09], [x - w * 0.3, y + 0.006, z - h * 0.09], [x - w * 0.3, y + 0.006, z], [x + w * 0.3, y + 0.006, z], trim);
    b.quad([x + w * 0.7, y + 0.006, z - h * 0.45], [x - w * 0.7, y + 0.006, z - h * 0.45], [x - w * 0.7, y + 0.006, z - h * 0.3], [x + w * 0.7, y + 0.006, z - h * 0.3], trim);
  };
  for (let r = 0; r < 2; r++) for (let i = 0; i < 8; i++) shirt(-L + 0.42 + i * 0.455, -1.26, 2.14 - r * 0.6, 0.54, TEAM[(i * 2 + r * 3) % TEAM.length], TEAM[(i * 2 + r * 3 + 2) % TEAM.length]);
  b.box(-L + 0.1, 0, 2.14, L - 0.1, 0.02, 2.16, T.steel, true, true);
  for (let i = 0; i < 6; i++) shirt(-L + 0.5 + i * 0.6, 0.01, 2.12, 0.6, TEAM[(i * 4 + 1) % TEAM.length], TEAM[(i * 4 + 3) % TEAM.length]);
  for (let i = 0; i < 6; i++) { const xa = -L + 0.15 + i * 0.62, bed = crate(b, xa, xa + 0.58, -0.75, 0.03, TOP, 0.14, 0.12, i % 2 ? T.cardboard : '#f1ece0'); for (let k = 0; k < 9; k++) { const y = -0.05 - k * 0.077, hex = TEAM[(i * 3 + Math.floor(k / 3)) % TEAM.length]; b.box(xa + 0.04, y - 0.03, bed(y) - 0.08, xa + 0.54, y + 0.03, bed(y) + 0.06, shadeOf(hex, 0.9 + jit(k + i) * 0.2)); } if (i % 2) card(b, xa + 0.29, 0.02, TOP + 0.13, 0.2); }
  return b.done('goods-fabric');
}

/** Long dresses hung shoulder to shoulder over the whole front, scarves on the table, prints behind. */
export function rackDresses(): MarketMesh {
  const b = new Soup();
  skirt(b);
  b.box(-L + 0.1, 0.08, 2.1, L - 0.1, 0.105, 2.125, T.steel, true, true);
  for (let i = 0; i < 7; i++) if (i !== 3) dress(b, -L + 0.38 + i * 0.54, 0.09, 2.09, 1.0 + (i % 2) * 0.16, 0.6, FABRIC_BRIGHT[(i * 3 + 5) % FABRIC_BRIGHT.length], i % 2 ? '#f6ead0' : FABRIC_BRIGHT[(i * 5 + 2) % FABRIC_BRIGHT.length]);
  piles(b, -L + 0.2, L - 0.2, 10, 71);
  for (let i = 0; i < 8; i++) dress(b, -L + 0.4 + i * 0.455, -1.5, 2.15, 1.25, 0.52, FABRIC_BRIGHT[(i * 5 + 1) % FABRIC_BRIGHT.length], i % 3 ? null : '#d8b45a');
  // A half figure in the gap wears one more.
  drum(b, 0, 0.18, 0, 0.03, 0.17, 0.17, 9, '#2b2d2f', '#2b2d2f'); drum(b, 0, 0.18, 0.03, 0.8, 0.016, 0.016, 5, T.steel, null);
  drum(b, 0, 0.18, 0.55, 1.12, 0.26, 0.12, 9, '#a83250', null); drum(b, 0, 0.18, 1.12, 1.46, 0.12, 0.17, 9, '#a83250', shadeOf('#a83250', 0.8)); drum(b, 0, 0.18, 1.46, 1.56, 0.05, 0.045, 7, '#e9d9b8', '#e9d9b8');
  return b.done('goods-rack');
}
/** Winter coats and leather jackets: dark, long and close together, shoes in pairs in front. */
export function rackCoats(): MarketMesh {
  const b = new Soup(), COAT = ['#2b2d31', '#4a3226', '#25304a', '#5a5e4a', '#6b4a30', '#3a3a3f', '#8a7a5c', '#5a1f28'];
  skirt(b);
  for (const [y, z, n, sd] of [[-0.02, 2.02, 24, 3], [-1.6, 2.1, 26, 50]] as const) {
    b.box(-L + 0.1, y - 0.014, z, L - 0.1, y + 0.014, z + 0.028, T.steel);
    for (let i = 0; i < n; i++) { if (y > -1 && i > 7 && i < 16) continue; const x = -L + 0.2 + i * (S.length - 0.4) / (n - 1), hex = pick(COAT, i * 3 + sd); b.box(x - 0.055, y - 0.24, z - 0.95 + jit(i + sd) * 0.2, x + 0.055, y + 0.24, z - 0.05, shadeOf(hex, 0.9 + jit(i) * 0.25)); }
  }
  for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { const x = -0.68 + i * 0.27, y = -0.1 - r * 0.3, z = TOP + r * 0.09, hex = pick(['#2b2d31', '#8a4a2c', '#c9a36a', '#b8322a', '#f1ece0'], i + r * 7); if (r) b.box(-0.85, y - 0.13, TOP, 0.85, y + 0.13, z, '#d9d5ca'); for (const s of [-1, 1]) { b.box(x + s * 0.045 - 0.036, y - 0.11, z, x + s * 0.045 + 0.036, y + 0.11, z + 0.045, hex); b.box(x + s * 0.045 - 0.032, y - 0.11, z + 0.045, x + s * 0.045 + 0.032, y - 0.01, z + 0.11, shadeOf(hex, 1.1)); } }
  for (const x of [-0.4, 0.45]) card(b, x, 0.04, TOP + 0.02, 0.2);
  return b.done('goods-rack');
}

/** Table linen and curtains: folded squares by colour, lengths hung as a wall of stripes and checks. */
export function boltsLinen(): MarketMesh {
  const b = new Soup();
  skirt(b);
  for (let i = 0; i < 8; i++) for (const [r, y] of [[0, -0.74], [1, -0.25]] as const) { const hex = FABRIC_BRIGHT[(i * 3 + r * 5) % FABRIC_BRIGHT.length], n = 4 + Math.floor(jit(i + r * 11) * 4); for (let k = 0; k < n; k++) b.box(-L + 0.16 + i * 0.462, y - 0.2, TOP + k * 0.045, -L + 0.58 + i * 0.462, y + 0.2, TOP + k * 0.045 + 0.04, k % 2 ? shadeOf(hex, 1.35) : hex); }
  b.box(-L + 0.1, -1.32, 2.2, L - 0.1, -1.29, 2.225, T.steel);
  for (let i = 0; i < 6; i++) {
    const xa = -L + 0.16 + i * 0.62, xb = xa + 0.58, hex = FABRIC_BRIGHT[(i * 5 + 3) % FABRIC_BRIGHT.length], check = i % 2 === 0;
    for (let k = 0; k < 6; k++) { const x0 = xa + k * (xb - xa) / 6, x1 = x0 + (xb - xa) / 6, fold = k % 2 ? -1.27 : -1.31, next = k % 2 ? -1.31 : -1.27; b.quad2([x0, fold, 0.98], [x1, next, 0.98], [x1, next, 2.2], [x0, fold, 2.2], check || k % 2 ? hex : '#f1ece0'); }
    if (check) for (let k = 0; k < 5; k++) b.quad([xb, -1.262, 1.05 + k * 0.23], [xa, -1.262, 1.05 + k * 0.23], [xa, -1.262, 1.14 + k * 0.23], [xb, -1.262, 1.14 + k * 0.23], '#f1ece0');
  }
  // One cloth spread over the front with its corners down.
  b.quad2([-0.55, 0.075, 0.42], [0.55, 0.075, 0.42], [0.7, 0.075, TOP + 0.01], [-0.7, 0.075, TOP + 0.01], '#f1ece0'); b.quad([0.4, 0.082, 0.5], [-0.4, 0.082, 0.5], [-0.5, 0.082, 0.72], [0.5, 0.082, 0.72], '#c22a30');
  for (const x of [-1.4, 1.4]) card(b, x, 0.0, TOP + 0.03, 0.2);
  return b.done('goods-bolts');
}

/** Fish in white boxes tipped to the aisle: mussels, prawns, fillets, a whole big one across the middle. */
export function fishBoxes(): MarketMesh {
  const b = new Soup();
  cloth(b, '#1f5a94', '#ffffff');
  for (let r = 0; r < 2; r++) for (let i = 0; i < 7; i++) {
    const xa = -L + 0.14 + i * 0.534, y1 = 0.05 - r * 0.5, bed = crate(b, xa, xa + 0.51, y1 - 0.48, y1, TOP + 0.02 + r * 0.18, 0.13, 0.15, '#f4f7f7'), k = (i * 2 + r * 3) % 5;
    b.quad([xa, y1 - 0.48, bed(y1 - 0.48) - 0.02], [xa + 0.51, y1 - 0.48, bed(y1 - 0.48) - 0.02], [xa + 0.51, y1, bed(y1) - 0.02], [xa, y1, bed(y1) - 0.02], '#dcebf0');
    if (k === 0) for (let n = 0; n < 26; n++) { const y = y1 - 0.05 - jit(n * 3 + i) * 0.38; gem(b, xa + 0.05 + jit(n * 5 + i) * 0.41, y, bed(y) + 0.01, 0.035, n % 5 ? '#2a2f3a' : '#4a5566', 0.022); }
    else if (k === 1) for (let n = 0; n < 26; n++) { const y = y1 - 0.05 - jit(n * 7 + i) * 0.38; gem(b, xa + 0.05 + jit(n * 3 + i) * 0.41, y, bed(y) + 0.01, 0.034, shadeOf('#ee9478', 0.9 + jit(n) * 0.3), 0.022); }
    else if (k === 2) for (let n = 0; n < 5; n++) { const y = y1 - 0.24, x = xa + 0.07 + n * 0.094; b.box(x - 0.04, y1 - 0.44, bed(y) - 0.05, x + 0.04, y1 - 0.05, bed(y) + 0.03, n % 2 ? '#f08a62' : '#f4a07a'); }
    else if (k === 3) for (let n = 0; n < 5; n++) { const x = xa + 0.07 + n * 0.094, y = y1 - 0.24; const h: V = [x, y1 - 0.04, bed(y1 - 0.04) + 0.02], t: V = [x, y1 - 0.45, bed(y1 - 0.45) + 0.02], m: V = [x, y, bed(y) + 0.06], q: V = [x - 0.045, y, bed(y)], p: V = [x + 0.045, y, bed(y)]; b.tri(h, m, p, '#b9c9d2'); b.tri(p, m, t, '#9fb4c0'); b.tri(h, q, m, '#8ba2b0'); b.tri(q, t, m, '#7f97a6'); }
    else for (let n = 0; n < 8; n++) { const x = xa + 0.08 + (n % 4) * 0.115, y = y1 - 0.13 - Math.floor(n / 4) * 0.2; b.box(x - 0.05, y - 0.08, bed(y) - 0.04, x + 0.05, y + 0.08, bed(y) + 0.02, '#f1e6da'); }
    if (r) card(b, xa + 0.25, y1 - 0.01, bed(y1) + 0.03, 0.18);
  }
  // Scales and a stack of empty boxes behind.
  b.box(0.7, -1.35, TOP, 1.05, -1.1, TOP + 0.12, '#c9ccc8'); b.box(0.84, -1.35, TOP + 0.12, 0.9, -1.31, TOP + 0.5, '#aeb3b3'); b.box(0.72, -1.34, TOP + 0.5, 1.02, -1.3, TOP + 0.66, '#2b2d2f');
  for (let i = 0; i < 4; i++) for (let k = 0; k < 4 + (i % 2) * 2; k++) b.box(-L + 0.3 + i * 0.58, -1.85, k * 0.2, -L + 0.84 + i * 0.58, -1.45, k * 0.2 + 0.185, k % 2 ? '#f4f7f7' : '#e2eaea');
  return b.done('goods-fish');
}

/** A wall of whole cheeses on four shelves, cut pieces under a glass front. */
export function cheeseWall(): MarketMesh {
  const b = new Soup(), wax = ['#f0bd3c', '#e8a92f', '#efc65a', '#c93a2c', '#d99a2c', '#7a3a24'];
  cloth(b, '#24365c', '#f2bf36');
  b.box(-L + 0.15, -1.5, 0, L - 0.15, -1.46, 2.25, '#7a5636');
  for (let k = 0; k < 4; k++) { const z = 0.95 + k * 0.32; b.box(-L + 0.15, -1.46, z - 0.03, L - 0.15, -1.12, z, '#a9793f', true, true); for (let i = 0; i < 10; i++) { const x = -L + 0.35 + i * 0.367, hex = wax[(i + k * 2 + (i >> 2)) % wax.length], two = (i + k) % 3 === 0; drum(b, x, -1.29, z, z + 0.1, 0.165, 0.165, 9, hex, shadeOf(hex, 1.1)); if (two) drum(b, x, -1.29, z + 0.1, z + 0.2, 0.165, 0.165, 9, shadeOf(hex, 0.92), shadeOf(hex, 1.1)); } }
  b.box(-L + 0.14, -0.8, TOP, L - 0.14, 0.02, TOP + 0.05, '#f4f1ea');
  for (let r = 0; r < 3; r++) for (let i = 0; i < 13; i++) { const x = -L + 0.28 + i * 0.287, y = -0.12 - r * 0.25, hex = ['#f7dd86', '#f3d272', '#f0b84a', '#f4ead0'][(i + r) % 4], h = 0.07 + jit(i + r * 5) * 0.06; b.box(x - 0.115, y - 0.09, TOP + 0.05, x + 0.115, y + 0.09, TOP + 0.05 + h, hex); b.box(x - 0.118, y - 0.093, TOP + 0.05, x + 0.118, y - 0.075, TOP + 0.052 + h, wax[(i * 2 + r) % wax.length]); if ((i + r) % 4 === 0) card(b, x, y + 0.09, TOP + 0.06 + h * 0.4, 0.11); }
  for (const z of [TOP + 0.38]) b.box(-L + 0.14, 0.0, z, L - 0.14, 0.025, z + 0.02, T.steel, true, true);
  for (const x of [-L + 0.16, 0, L - 0.16]) b.box(x - 0.01, 0.0, TOP, x + 0.01, 0.025, TOP + 0.4, T.steel, false);
  return b.done('goods-cheese');
}

/** Tulips by the crate: bunches laid in white crates, one colour a crate, in two banks down to the ground. */
export function flowersCrates(): MarketMesh {
  const b = new Soup(), TULIP = ['#e2433c', '#f4c531', '#e57fa0', '#fbf3e6', '#a24fc0', '#f07a2c', '#d42d62'];
  for (const [bank, y1, z0, n] of [[0, 0.46, 0.02, 7], [1, 0.0, TOP, 7], [2, -0.5, TOP + 0.24, 7]] as const) for (let i = 0; i < n; i++) {
    const xa = -L + 0.14 + i * 0.534, bed = crate(b, xa, xa + 0.51, y1 - 0.4, y1, z0, 0.2, bank ? 0.12 : 0.08, i % 3 ? '#eef0ec' : '#2b2d2f'), hex = TULIP[(i * 2 + bank * 3) % TULIP.length];
    b.quad([xa, y1 - 0.4, bed(y1 - 0.4)], [xa + 0.51, y1 - 0.4, bed(y1 - 0.4)], [xa + 0.51, y1, bed(y1)], [xa, y1, bed(y1)], '#4f8f45');
    for (let k = 0; k < 15; k++) { const y = y1 - 0.07 - Math.floor(k / 5) * 0.13, x = xa + 0.06 + (k % 5) * 0.098; dome(b, x, y, bed(y) + 0.04 + jit(k + i * 3) * 0.04, 0.045, shadeOf(hex, 0.92 + jit(k * 3 + i) * 0.2), 4, 1.7); if (k % 3 === 1) b.quad2([x + 0.02, y, bed(y)], [x + 0.06, y, bed(y)], [x + 0.08, y - 0.02, bed(y) + 0.13], [x + 0.07, y - 0.02, bed(y) + 0.13], '#6aa84a'); }
    if (bank === 1 && i % 2) card(b, xa + 0.25, y1, bed(y1) + 0.02, 0.22);
  }
  for (let i = 0; i < 5; i++) { const x = -L + 0.5 + i * 0.75; drum(b, x, -1.5, 0, 0.45, 0.17, 0.2, 9, '#cfd6d2', null); for (let k = 0; k < 4; k++) dome(b, x + 0.15 * Math.cos(k * 1.57), -1.5 + 0.15 * Math.sin(k * 1.57), 0.75 + jit(k + i) * 0.25, 0.11, k % 3 ? '#4f8f45' : pick(TULIP, i * 3), 6, 1.2); }
  return b.done('goods-flowers');
}

/** Household things: pans hung in a row, buckets, brushes, plastic tubs in bright stacks. */
export function generalHousehold(): MarketMesh {
  const b = new Soup(), P = ['#d8433f', '#2f8f7a', '#e9a53a', '#5fb0cf', '#e57fa0', '#f1ece0', '#8fbf5a'];
  cloth(b, '#d9a433');
  b.box(-L + 0.1, 0.0, 2.14, L - 0.1, 0.02, 2.16, T.steel, true, true);
  for (let i = 0; i < 9; i++) { const x = -L + 0.36 + i * 0.41, r = 0.12 + (i % 3) * 0.02, z = 1.72, n = 10, hex = i % 3 === 1 ? '#c8683a' : i % 3 ? '#3a3a3f' : '#aeb3b3'; for (let k = 0; k < n; k++) { const at = (q: number, rr: number, y: number): V => [x + rr * Math.cos(q * 2 * Math.PI / n), y, z + rr * Math.sin(q * 2 * Math.PI / n)]; b.tri([x, 0.045, z], at(k + 1, r, 0.045), at(k, r, 0.045), hex); b.tri([x, 0.0, z], at(k, r, 0.0), at(k + 1, r, 0.0), shadeOf(hex, 0.7)); b.quad(at(k, r, 0), at(k, r, 0.045), at(k + 1, r, 0.045), at(k + 1, r, 0), shadeOf(hex, 0.85)); } b.box(x - 0.014, 0.01, z + r, x + 0.014, 0.03, 2.14, '#2b2d2f', false); }
  for (let i = 0; i < 9; i++) { const x = -L + 0.36 + i * 0.41, n = 2 + (i * 5) % 4, hex = P[(i * 3) % P.length]; for (let k = 0; k < n; k++) drum(b, x, -0.72, TOP + k * 0.07, TOP + k * 0.07 + 0.17, 0.12, 0.17, 9, shadeOf(hex, k % 2 ? 0.9 : 1.05), k === n - 1 ? shadeOf(hex, 0.6) : null); }
  for (let i = 0; i < 26; i++) { const x = -L + 0.2 + i * 0.144, hex = P[(Math.floor(i / 3) * 2 + 1) % P.length]; if (Math.floor(i / 3) % 2) { b.box(x - 0.05, -0.42, TOP, x + 0.05, -0.05, TOP + 0.05, hex); b.box(x - 0.045, -0.2, TOP + 0.05, x + 0.045, -0.05, TOP + 0.085, '#f4f1ea'); } else { drum(b, x, -0.15, TOP, TOP + 0.13, 0.05, 0.06, 7, hex, shadeOf(hex, 0.65)); drum(b, x, -0.34, TOP, TOP + 0.13, 0.05, 0.06, 7, shadeOf(hex, 1.2), shadeOf(hex, 0.65)); } }
  for (let i = 0; i < 9; i++) { const x = L - 0.75 + (i % 3) * 0.12, y = -1.3 - Math.floor(i / 3) * 0.12; b.box(x - 0.011, y - 0.011, 0.1, x + 0.011, y + 0.011, 1.65 + jit(i) * 0.15, '#c99a5e'); b.box(x - 0.055, y - 0.03, 1.6 + jit(i) * 0.15, x + 0.055, y + 0.03, 1.72 + jit(i) * 0.15, P[i % P.length]); }
  for (let i = 0; i < 4; i++) drum(b, -L + 0.45 + i * 0.5, 0.27, 0, 0.34, 0.14, 0.18, 10, P[(i * 2 + 3) % P.length], '#5b564f');
  for (const x of [-1.2, 0.3, 1.5]) card(b, x, 0.04, TOP + 0.04, 0.19);
  return b.done('goods-general');
}
/** Toys and gifts: boxes in loud colours stacked to the back, soft animals, balls in a net, windmills. */
export function generalToys(): MarketMesh {
  const b = new Soup(), P = ['#e2433c', '#2f7fd0', '#f4c531', '#3fae5a', '#e57fa0', '#7a4f9e', '#f07a2c'];
  cloth(b, '#2f7fd0', '#f4c531');
  for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { const xa = -L + 0.16 + i * 0.41, y = -0.95 - (r > 1 ? 0.15 : 0), h = 0.2 + jit(i + r * 9) * 0.07, hex = pick(P, i * 7 + r * 5); b.box(xa, y - 0.22, TOP + r * 0.27, xa + 0.38, y, TOP + r * 0.27 + h, hex); b.quad([xa + 0.31, y + 0.004, TOP + r * 0.27 + 0.05], [xa + 0.07, y + 0.004, TOP + r * 0.27 + 0.05], [xa + 0.07, y + 0.004, TOP + r * 0.27 + h - 0.05], [xa + 0.31, y + 0.004, TOP + r * 0.27 + h - 0.05], pick(['#f4f1ea', ...P], i * 3 + r * 11)); }
  for (let i = 0; i < 9; i++) { const x = -L + 0.35 + i * 0.41, hex = ['#c98a52', '#f1ece0', '#e57fa0', '#8f9498'][i % 4], y = -0.5; dome(b, x, y, TOP, 0.12, hex, 8, 1.4); dome(b, x, y + 0.03, TOP + 0.15, 0.085, hex, 8, 1.5); for (const s of [-1, 1]) { dome(b, x + s * 0.065, y + 0.02, TOP + 0.25, 0.034, shadeOf(hex, 0.8), 6, 1.2); gem(b, x + s * 0.03, y + 0.11, TOP + 0.21, 0.01, '#1f2022'); gem(b, x + s * 0.1, y + 0.08, TOP + 0.07, 0.045, hex); } }
  for (let i = 0; i < 26; i++) { const x = -L + 0.22 + (i % 13) * 0.296, y = -0.06 - Math.floor(i / 13) * 0.17, hex = pick(P, i * 5 + 2); b.box(x - 0.1, y - 0.045, TOP, x + 0.1, y + 0.045, TOP + 0.05, hex); b.box(x - 0.05, y - 0.04, TOP + 0.05, x + 0.05, y + 0.04, TOP + 0.09, shadeOf(hex, 1.3)); for (const s of [-1, 1]) b.box(x + s * 0.06 - 0.02, y + 0.045, TOP, x + s * 0.06 + 0.02, y + 0.055, TOP + 0.035, '#1f2022'); }
  for (let i = 0; i < 11; i++) dome(b, L - 0.45 + 0.14 * Math.cos(i * 2.3), 0.02 + 0.12 * Math.sin(i * 2.3), 1.62 + (i % 4) * 0.11, 0.09, P[i % P.length], 7);
  for (let i = 0; i < 6; i++) { const x = -L + 0.4 + i * 0.5, z = 1.86, hex = P[i % P.length]; b.box(x - 0.006, 0.02, TOP, x + 0.006, 0.032, z, '#f4f1ea', false); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, c: V = [x, 0.045, z], p: V = [x + 0.14 * Math.cos(a), 0.045, z + 0.14 * Math.sin(a)], q: V = [x + 0.1 * Math.cos(a + 0.8), 0.045, z + 0.1 * Math.sin(a + 0.8)]; b.tri(c, p, q, k % 2 ? hex : '#f4c531'); b.tri(c, q, p, k % 2 ? hex : '#f4c531'); } }
  return b.done('goods-general');
}

/** Chips and fried snacks: two fryers, paper cones in a rack, sauce pumps, a menu over the back. */
export function snacksFries(): MarketMesh {
  const b = new Soup();
  for (let i = 0; i < 12; i++) b.quad([-L + 0.42 + i * 0.32, 0.056, 0.04], [-L + 0.1 + i * 0.32, 0.056, 0.04], [-L + 0.1 + i * 0.32, 0.056, TOP], [-L + 0.42 + i * 0.32, 0.056, TOP], i % 2 ? '#f4f1ea' : '#f07a2c');
  b.box(-L + 0.2, -1.6, TOP - 0.03, L - 0.2, -0.95, TOP + 0.12, '#c9ccc8');
  for (let i = 0; i < 3; i++) { const xa = -L + 0.4 + i * 0.75; b.box(xa, -1.5, TOP + 0.12, xa + 0.6, -1.05, TOP + 0.13, '#a8742a'); for (let k = 0; k < 46; k++) { const x = xa + 0.06 + jit(k * 3 + i) * 0.45, y = -1.45 + jit(k * 7 + i) * 0.33, z = TOP + 0.13 + jit(k * 5) * 0.09; if (k % 2) b.box(x, y, z, x + 0.09, y + 0.014, z + 0.014, k % 3 ? '#f2cc62' : '#e6b23e'); else b.box(x, y, z, x + 0.014, y + 0.09, z + 0.014, '#f0c452'); } b.box(xa + 0.27, -1.05, TOP + 0.24, xa + 0.33, -0.8, TOP + 0.27, '#2b2d2f', true, true); }
  b.box(-L + 0.2, -0.75, TOP, L - 0.2, 0.0, TOP + 0.04, '#d8dcdc');
  for (let i = 0; i < 9; i++) { const x = -L + 0.4 + i * 0.27, y = -0.22; drum(b, x, y, TOP + 0.04, TOP + 0.24, 0.025, 0.085, 7, i % 2 ? '#f4f1ea' : '#e2433c', '#e6b23e'); for (let k = 0; k < 7; k++) { const a = k * 0.9; b.box(x + 0.05 * Math.cos(a) - 0.008, y + 0.05 * Math.sin(a) - 0.008, TOP + 0.22, x + 0.05 * Math.cos(a) + 0.008, y + 0.05 * Math.sin(a) + 0.008, TOP + 0.31 + jit(k + i) * 0.05, '#f2cc62'); } }
  for (let i = 0; i < 4; i++) { const x = 0.75 + i * 0.27, hex = ['#f4ead0', '#c8342b', '#d9a433', '#7a4326'][i]; drum(b, x, -0.3, TOP + 0.04, TOP + 0.28, 0.085, 0.085, 8, hex, '#f4f1ea'); b.box(x - 0.01, -0.3, TOP + 0.28, x + 0.01, -0.28, TOP + 0.38, '#aeb3b3'); b.box(x - 0.01, -0.3, TOP + 0.36, x + 0.01, -0.16, TOP + 0.38, '#aeb3b3', true, true); }
  b.box(-L + 0.4, -1.72, 1.55, L - 0.4, -1.68, 2.15, '#26282c'); for (let r = 0; r < 4; r++) for (let i = 0; i < 3; i++) { const x = -L + 0.6 + i * 1.05, w = 0.45 + jit(r + i * 5) * 0.25; b.quad([x + w, -1.675, 1.62 + r * 0.13], [x, -1.675, 1.62 + r * 0.13], [x, -1.675, 1.67 + r * 0.13], [x + w, -1.675, 1.67 + r * 0.13], r === 3 ? '#f4c531' : '#f4f1ea'); }
  return b.done('goods-snacks');
}

/** Prints and picture books: flat covers in ranks, posters pegged along the canvas edge. */
export function booksFlat(): MarketMesh {
  const b = new Soup(), C = ['#7a2f2a', '#26456b', '#e9e0c8', '#2f5a45', '#c9963a', '#d9d2c0', '#a8472f', '#5a7f9a', '#efc94c', '#1f2a33'];
  cloth(b, '#5a1f28');
  for (let r = 0; r < 4; r++) for (let i = 0; i < 14; i++) { const x = -L + 0.27 + i * 0.266, y = -0.08 - r * 0.24, z = TOP + 0.01 + r * 0.07, n = 1 + Math.floor(jit(i + r * 13) * 4), hex = pick(C, i * 3 + r * 17); b.box(x - 0.105, y - 0.1, TOP, x + 0.105, y + 0.1, z + n * 0.024, '#e6dcc2', false); b.box(x - 0.108, y - 0.103, z + n * 0.024 - 0.006, x + 0.108, y + 0.103, z + n * 0.024 + 0.004, hex); b.quad([x - 0.06, y - 0.02, z + n * 0.024 + 0.006], [x + 0.06, y - 0.02, z + n * 0.024 + 0.006], [x + 0.06, y + 0.06, z + n * 0.024 + 0.006], [x - 0.06, y + 0.06, z + n * 0.024 + 0.006], pick(['#f1ece0', '#d8b45a', '#b8322a'], i + r * 5)); }
  b.box(-L + 0.1, 0.0, 2.12, L - 0.1, 0.02, 2.14, T.steel, true, true);
  for (let i = 0; i < 7; i++) { const x = -L + 0.4 + i * 0.535, h = i % 2 ? 0.52 : 0.4, w = i % 2 ? 0.19 : 0.23; b.quad2([x - w, 0.01, 2.11 - h], [x + w, 0.01, 2.11 - h], [x + w, 0.01, 2.11], [x - w, 0.01, 2.11], '#efe6cf'); b.quad([x + w * 0.82, 0.016, 2.14 - h], [x - w * 0.82, 0.016, 2.14 - h], [x - w * 0.82, 0.016, 2.07], [x + w * 0.82, 0.016, 2.07], pick(['#7d97a0', '#a8472f', '#5a7f5a', '#d6b878', '#26456b'], i * 3)); b.quad([x + w * 0.6, 0.019, 2.18 - h], [x - w * 0.6, 0.019, 2.18 - h], [x - w * 0.2, 0.019, 2.26 - h], [x + w * 0.5, 0.019, 2.3 - h], '#2f3a3a'); }
  for (let i = 0; i < 5; i++) { const xa = -L + 0.3 + i * 0.72; crate(b, xa, xa + 0.62, -1.8, -1.35, 0.5, 0.3, 0, i % 2 ? T.crateLight : T.cardboard); for (let k = 0; k < 11; k++) b.box(xa + 0.03, -1.78 + k * 0.038, 0.52, xa + 0.59, -1.75 + k * 0.038, 0.9 + jit(k + i) * 0.06, pick(C, k * 3 + i * 7)); b.box(xa, -1.8, 0, xa + 0.62, -1.35, 0.5, '#8a6c46', false); }
  return b.done('goods-books');
}
/** Herbs and small pots in ranks on the counter, olive trees and ferns standing before and behind. */
export function plantsHerbs(): MarketMesh {
  const b = new Soup();
  for (let r = 0; r < 4; r++) for (let i = 0; i < 15; i++) { const x = -L + 0.23 + i * 0.253, y = -0.07 - r * 0.24, z = TOP + r * 0.08, leaf = ['#5a9a48', '#3f7a3c', '#8fae7a', '#6b8f5a'][Math.floor(i / 3 + r) % 4]; if (r) b.box(x - 0.127, y - 0.12, TOP, x + 0.127, y + 0.12, z, '#8a6c46', true); drum(b, x, y, z, z + 0.1, 0.06, 0.08, 6, r % 2 ? '#2b2d2f' : '#b5623c', null); dome(b, x, y, z + 0.09, 0.095, shadeOf(leaf, 0.9 + jit(i + r * 9) * 0.25), 6, 1.3); if (Math.floor(i / 3) % 3 === 1) for (let k = 0; k < 3; k++) gem(b, x + 0.05 * Math.cos(k * 2.1), y + 0.05 * Math.sin(k * 2.1), z + 0.21, 0.022, '#9a7fd0', 0.035); }
  for (let i = 0; i < 5; i++) { const x = -L + 0.45 + i * 0.78, y = 0.24; drum(b, x, y, 0, 0.26, 0.14, 0.19, 9, i % 2 ? '#cfd6d2' : '#b5623c', '#4a3a2c'); if (i % 2) for (let k = 0; k < 9; k++) { const a = k * 0.7; b.quad2([x - 0.02, y, 0.26], [x + 0.02, y, 0.26], [x + 0.17 * Math.cos(a) + 0.02, y + 0.17 * Math.sin(a), 0.62 + jit(k) * 0.12], [x + 0.17 * Math.cos(a) - 0.02, y + 0.17 * Math.sin(a), 0.62 + jit(k) * 0.12], k % 2 ? '#5a9a48' : '#3f7a3c'); } else dome(b, x, y, 0.26, 0.21, '#d8437a', 8, 1); }
  for (let i = 0; i < 6; i++) { const x = -L + 0.4 + i * 0.64, y = -1.6; drum(b, x, y, 0, 0.36, 0.16, 0.2, 8, '#b5623c', '#4a3a2c'); drum(b, x, y, 0.36, 1.3, 0.024, 0.018, 5, '#7a6248', null); for (let k = 0; k < 5; k++) dome(b, x + 0.14 * Math.cos(k * 1.3), y + 0.14 * Math.sin(k * 1.3), 1.25 + jit(k + i) * 0.3, 0.17, k % 2 ? '#8fae7a' : '#6b8f5a', 7, 1); }
  for (const x of [-1.2, 0, 1.2]) card(b, x, 0.03, TOP + 0.1, 0.2);
  return b.done('goods-plants');
}
/** Brocante: china in stacks, a clock, brass, a mirror and a lamp, chairs before the table. */
export function fleaChina(): MarketMesh {
  const b = new Soup();
  for (let i = 0; i < 8; i++) { const x = -L + 0.35 + i * 0.47, n = 3 + (i * 3) % 6; for (let k = 0; k < n; k++) drum(b, x, -0.25, TOP + k * 0.022, TOP + k * 0.022 + 0.018, 0.09, 0.14, 10, k % 2 ? '#f4f1ea' : '#dfe6ea', k === n - 1 ? (i % 2 ? '#cfdcea' : '#f6efe0') : null); for (let k = 0; k < 2; k++) { const y = -0.62 - k * 0.2, hex = pick(['#2f5fa8', '#f1ece0', '#b98a3e', '#7f9a8a', '#a8472f'], i * 5 + k); drum(b, x - 0.08 + k * 0.16, y, TOP, TOP + 0.1, 0.04, 0.09, 8, hex, null); drum(b, x - 0.08 + k * 0.16, y, TOP + 0.1, TOP + 0.24, 0.09, 0.04, 8, hex, null); drum(b, x - 0.08 + k * 0.16, y, TOP + 0.24, TOP + 0.29, 0.04, 0.055, 8, shadeOf(hex, 1.1), '#2b2723'); } }
  // A mantel clock and a gilt mirror stood at the back of the table.
  b.box(0.35, -1.0, TOP, 0.75, -0.86, TOP + 0.36, '#5a3a24'); drum(b, 0.55, -0.93, TOP + 0.36, TOP + 0.44, 0.12, 0.05, 8, '#5a3a24', '#b98a3e'); b.quad([0.66, -0.855, TOP + 0.1], [0.44, -0.855, TOP + 0.1], [0.44, -0.855, TOP + 0.31], [0.66, -0.855, TOP + 0.31], '#f1ece0'); b.box(0.545, -0.856, TOP + 0.2, 0.555, -0.85, TOP + 0.29, '#1f2022');
  b.box(-1.2, -1.0, TOP, -0.55, -0.96, TOP + 0.85, '#c9a04a'); b.quad([-0.63, -0.955, TOP + 0.08], [-1.12, -0.955, TOP + 0.08], [-1.12, -0.955, TOP + 0.77], [-0.63, -0.955, TOP + 0.77], '#b9cdd6');
  for (const x of [-1.35, 1.25]) {
    const y = 0.22, w = 0.2;
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) b.box(x + u * w - 0.018, y + v * 0.17 - 0.018, 0, x + u * w + 0.018, y + v * 0.17 + 0.018, v < 0 ? 0.88 : 0.45, '#7a4a2c');
    b.box(x - w - 0.02, y - 0.19, 0.42, x + w + 0.02, y + 0.19, 0.46, '#c9a36a', true, true); for (const z of [0.6, 0.76]) b.box(x - w, y - 0.18, z, x + w, y - 0.155, z + 0.07, '#7a4a2c', true, true);
  }
  for (let i = 0; i < 3; i++) { b.box(-0.6 + i * 0.42, 0.1, 0, -0.24 + i * 0.42, 0.42, 0.24, T.crateLight, false); for (let k = 0; k < 6; k++) gem(b, -0.52 + i * 0.42 + (k % 3) * 0.1, 0.18 + Math.floor(k / 3) * 0.14, 0.22, 0.06, pick(['#b98a3e', '#8f9498', '#2f5fa8', '#a8472f'], k + i * 7)); }
  return b.done('goods-flea');
}
/** Army surplus and leather: greens and browns on both rails, boots under them. */
export function railsSurplus(): MarketMesh {
  const b = new Soup(), G = ['#5a5e3a', '#4a4f35', '#7a7048', '#3a3a3f', '#5a3a24', '#8a7a5c', '#25304a', '#6b4a30'];
  for (const [y, sd] of [[-0.2, 3], [-1.35, 60]] as const) {
    for (const x of [-L + 0.14, L - 0.14]) { b.box(x - 0.016, y - 0.016, 0.03, x + 0.016, y + 0.016, 1.73, T.steel); b.box(x - 0.02, y - 0.28, 0, x + 0.02, y + 0.28, 0.035, T.steelDark); }
    b.box(-L + 0.14, y - 0.014, 1.7, L - 0.14, y + 0.014, 1.73, T.steel);
    for (let i = 0; i < 34; i++) { const x = -L + 0.24 + i * 0.106; b.box(x - 0.044, y - 0.23, 0.7 + jit(i + sd) * 0.3, x + 0.044, y + 0.23, 1.65, shadeOf(pick(G, i * 3 + sd), 0.88 + jit(i) * 0.3)); }
  }
  for (let i = 0; i < 11; i++) { const x = -L + 0.4 + i * 0.32; for (const s of [-1, 1]) { b.box(x + s * 0.055 - 0.045, 0.02, 0, x + s * 0.055 + 0.045, 0.28, 0.08, i % 3 ? '#2b2723' : '#6b4a30'); b.box(x + s * 0.055 - 0.04, 0.02, 0.08, x + s * 0.055 + 0.04, 0.13, 0.27, i % 3 ? '#3a332d' : '#7a5636'); } }
  card(b, 0.4, 0.05, 1.72, 0.26);
  return b.done('goods-rails');
}

/**
 * Sales trailer: a closed round-roofed box one stall long, its side open over the counter and the flap up as an awning
 * (2021-04-23: a mint coffee trailer, red grill wagons, a white one with a red check, a black one with nuts).
 */
export function trailerModel(): MarketMesh {
  const b = new Soup(), y0 = -S.depth + 0.02, y1 = 0.075, l = L, z0 = 0.36, sill = TOP - 0.03, open = 2.18, inside = '#efece2', n = 5;
  const prof = Array.from({ length: n + 1 }, (_, i): [number, number] => { const a = Math.PI * i / n; return [(y0 + y1) / 2 - Math.cos(a) * (y1 - y0) / 2, open + 0.12 + Math.sin(a) * 0.4]; });
  b.quad([l, y1, z0], [-l, y1, z0], [-l, y1, sill], [l, y1, sill], SLOT);
  b.quad([l, y1 + 0.005, 0.58], [-l, y1 + 0.005, 0.58], [-l, y1 + 0.005, 0.68], [l, y1 + 0.005, 0.68], T.white);
  b.quad([-l, y0, z0], [l, y0, z0], [l, y0, open + 0.12], [-l, y0, open + 0.12], SLOT);
  b.quad([l, y1, open], [-l, y1, open], [-l, y1, open + 0.12], [l, y1, open + 0.12], SLOT);
  for (const s of [-1, 1]) { const x = s * l; const q: V[] = [[x, y0, z0], [x, y1, z0], [x, y1, open + 0.12], [x, y0, open + 0.12]]; if (s > 0) b.quad(q[0], q[1], q[2], q[3], SLOT); else b.quad(q[1], q[0], q[3], q[2], SLOT); for (let i = 0; i < n; i++) { const p: V = [x, (y0 + y1) / 2, open + 0.12], u: V = [x, prof[i][0], prof[i][1]], v: V = [x, prof[i + 1][0], prof[i + 1][1]]; if (s > 0) b.tri(p, v, u, SLOT); else b.tri(p, u, v, SLOT); } }
  for (let i = 0; i < n; i++) b.quad([-l, prof[i][0], prof[i][1]], [l, prof[i][0], prof[i][1]], [l, prof[i + 1][0], prof[i + 1][1]], [-l, prof[i + 1][0], prof[i + 1][1]], T.white);
  const e = 0.04;
  b.quad([l - e, y0 + e, sill], [-l + e, y0 + e, sill], [-l + e, y0 + e, open], [l - e, y0 + e, open], inside);
  b.quad([-l + e, y0 + e, sill], [-l + e, y1, sill], [-l + e, y1, open], [-l + e, y0 + e, open], shadeOf(inside, 0.86));
  b.quad([l - e, y1, sill], [l - e, y0 + e, sill], [l - e, y0 + e, open], [l - e, y1, open], shadeOf(inside, 0.86));
  b.quad([-l, y1, open], [l, y1, open], [l, y0, open], [-l, y0, open], '#fbf6e6');
  b.box(-l, y0 + e, TOP - 0.04, l, y1 + 0.05, TOP, T.steel, true, true);
  // The awning over the aisle, striped, where the board hangs.
  for (let i = 0; i < 8; i++) { const xa = -l + i * l / 4, xb = xa + l / 4, hex = i % 2 ? T.white : SLOT; b.quad2([xa, y1, open + 0.3], [xb, y1, open + 0.3], [xb, S.overhang, open + 0.12], [xa, S.overhang, open + 0.12], hex); b.quad2([xa, S.overhang, open - 0.04], [xb, S.overhang, open - 0.04], [xb, S.overhang, open + 0.12], [xa, S.overhang, open + 0.12], hex); }
  for (const x of [-0.72, 0.1]) b.box(x, y1 - 0.27, 0, x + 0.6, y1 - 0.03, 0.34, T.tyre);
  for (const x of [-l + 0.2, l - 0.28]) b.box(x, y1 - 0.3, 0, x + 0.08, y1 - 0.22, z0, T.steelDark, false);
  return b.done('trailer');
}
/** A pop-up tent: four legs, a pointed canvas, a cut-out valance. Stands over a table. */
export function tentModel(): MarketMesh {
  const b = new Soup(), hw = S.roofLength / 2 - 0.02, y1 = S.overhang - 0.02, y0 = -S.depth - 0.05, z = 2.34, p: V = [0, (y0 + y1) / 2, 3.12], c: V[] = [[-hw, y0, z], [hw, y0, z], [hw, y1, z], [-hw, y1, z]];
  for (let i = 0; i < 4; i++) {
    const q = c[i], r = c[(i + 1) % 4], m = (a: V, d: V, t: number, lift: number): V => [a[0] + (d[0] - a[0]) * t, a[1] + (d[1] - a[1]) * t, a[2] + (d[2] - a[2]) * t + lift], qa = m(q, p, 0.5, -0.1), ra = m(r, p, 0.5, -0.1);
    b.quad2(q, r, ra, qa, SLOT); b.tri(qa, ra, p, SLOT); b.tri(ra, qa, p, SLOT);
    b.quad2(q, r, [r[0], r[1], z - 0.26], [q[0], q[1], z - 0.26], SLOT);
  }
  for (const x of [-L + 0.02, L - 0.02]) for (const y of [-0.02, -S.depth + 0.03]) b.box(x - 0.022, y - 0.022, 0, x + 0.022, y + 0.022, z, '#d8dcdc', false);
  return b.done('roof-tent');
}

/** Folding chalk board on the ground at the stall's end, lettered by hand. Close up only. */
export function chalkBoard(side: 1 | -1, look: number): MarketMesh {
  const b = new Soup(), x = side * (L - 0.32), w = 0.24, h = 0.86, y = 0.46, frame = ['#8a5a34', '#2b2d2f', '#c22a30'][look % 3], back = ['#1f2a26', '#26282c', '#23304a'][look % 3];
  b.quad2([x - w, y, 0], [x + w, y, 0], [x + w, y - 0.12, h], [x - w, y - 0.12, h], frame);
  b.quad2([x - w, y - 0.32, 0], [x + w, y - 0.32, 0], [x + w, y - 0.14, h], [x - w, y - 0.14, h], shadeOf(frame, 0.7));
  const at = (u: number, v: number, o: number): V => [x + u * w, y - 0.12 * v + o, v * h];
  const face = (u0: number, u1: number, v0: number, v1: number, o: number, hex: string): void => b.quad(at(u1, v0, o), at(u0, v0, o), at(u0, v1, o), at(u1, v1, o), hex);
  face(-0.86, 0.86, 0.12, 0.94, 0.006, back);
  face(-0.6, 0.6, 0.8, 0.87, 0.012, '#f4c84a');
  for (let i = 0; i < 5; i++) { const v = 0.69 - i * 0.115; face(-0.7, -0.7 + 0.5 + jit(i + look * 5) * 0.4, v, v + 0.045, 0.012, '#eceee8'); face(0.42, 0.7, v, v + 0.045, 0.012, i % 2 ? '#f0a0a8' : '#eceee8'); }
  return b.done('chalk-board');
}

/** What hangs under the canvas: 0 bulbs and a board of prices, 1 red-white-blue bunting, 2 big lamps, 3 paper lanterns. */
export function dressLook(look: number): MarketMesh {
  if (!look) return dressNear();
  const b = new Soup(), y = 0.3;
  if (look === 1) {
    const C = ['#c22a30', '#f4f1ea', '#2f5fa8'];
    b.box(-L + 0.1, y - 0.004, 2.1, L - 0.1, y + 0.004, 2.108, '#f4f1ea');
    for (let i = 0; i < 15; i++) { const x = -L + 0.24 + i * 0.252, p: V = [x - 0.1, y, 2.1], q: V = [x + 0.1, y, 2.1], t: V = [x, y, 1.9]; b.tri(p, q, t, C[i % 3]); b.tri(q, p, t, C[i % 3]); }
  } else if (look === 2) {
    for (let i = 0; i < 4; i++) { const x = -L + 0.55 + i * 0.97; b.box(x - 0.006, -0.3, 2.12, x + 0.006, -0.288, 2.42, '#2b2d2f', false); drum(b, x, -0.294, 2.0, 2.12, 0.17, 0.04, 10, '#3a3f3c', '#3a3f3c'); drum(b, x, -0.294, 1.985, 2.0, 0.13, 0.13, 10, '#ffeeb8', '#ffeeb8'); dome(b, x, -0.294, 1.985, 0.05, '#fff4cc', 6, 0.5); }
  } else {
    const C = ['#e2433c', '#f4c531', '#f07a2c', '#e57fa0', '#8fbf5a'];
    b.box(-L + 0.1, y - 0.004, 2.12, L - 0.1, y + 0.004, 2.128, '#3a3a3f');
    for (let i = 0; i < 7; i++) { const x = -L + 0.4 + i * 0.53, z = 2.0; drum(b, x, y, z - 0.09, z, 0.05, 0.1, 8, C[i % 5], null); drum(b, x, y, z, z + 0.09, 0.1, 0.05, 8, shadeOf(C[i % 5], 1.12), C[i % 5]); }
  }
  return b.done('stall-dress');
}
