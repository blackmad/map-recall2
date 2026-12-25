/**
 * Goods and stands of the markets on the squares (lane square-markets-20261222). Pure: no three.js, no IO.
 *
 * The street markets sell from frames in a row; the squares add three things those rows do not have. A sales wagon with
 * its side open (Nieuwmarkt's fruit wagon, Buikslotermeerplein's grill, Van Eesterenlaan's fish). The flea market's
 * tables and clothes rails without any canvas (Waterlooplein). And the single-trade markets: books on the Spui, plants
 * on the Amstelveld. Each kind of goods has a plain far model and a close-up one, like stallKit.ts and stallGoodsNear.ts.
 */
import { FABRIC, FABRIC_BRIGHT, MARKET_TONES, SLOT, STALL, Soup, WAGON, shadeOf, type MarketMesh } from './stallKit.js';
import { card, crate, dome, drum, gem, jit, rail } from './stallGoodsNear.js';

const S = STALL, L = S.length / 2, T = MARKET_TONES, TOP = S.counterH;

/**
 * Sales wagon: a closed box whose long side opens over the aisle. The flap stands out level with a lettered fascia on
 * its edge (where `sign-top` hangs), the counter runs the whole length, the inside is pale. Paint takes the instance tone.
 */
export function wagonModel(): MarketMesh {
  const b = new Soup(), l = WAGON.length / 2, y1 = 0.06, y0 = y1 - WAGON.width, z0 = 0.32, zr = WAGON.height, open = 2.42, inside = '#e9e6dc', out = S.overhang;
  // Outside: apron under the counter, back, ends, roof, and the panel over the opening.
  b.box(-l, y0, z0, l, y1, TOP - 0.03, SLOT, false, true);
  b.quad([-l, y0, TOP - 0.03], [l, y0, TOP - 0.03], [l, y0, zr], [-l, y0, zr], SLOT);
  b.quad([l, y0, TOP - 0.03], [l, y1, TOP - 0.03], [l, y1, zr], [l, y0, zr], SLOT);
  b.quad([-l, y1, TOP - 0.03], [-l, y0, TOP - 0.03], [-l, y0, zr], [-l, y1, zr], SLOT);
  b.quad([-l, y0, zr], [l, y0, zr], [l, y1, zr], [-l, y1, zr], T.white);
  b.quad([l, y1, open], [-l, y1, open], [-l, y1, zr], [l, y1, zr], SLOT);
  // Inside: back, ends, ceiling, floor at counter height behind the goods.
  const e = 0.05;
  b.quad([l - e, y0 + e, TOP], [-l + e, y0 + e, TOP], [-l + e, y0 + e, open], [l - e, y0 + e, open], inside);
  b.quad([-l + e, y0 + e, TOP], [-l + e, y1, TOP], [-l + e, y1, open], [-l + e, y0 + e, open], shadeOf(inside, 0.86));
  b.quad([l - e, y1, TOP], [l - e, y0 + e, TOP], [l - e, y0 + e, open], [l - e, y1, open], shadeOf(inside, 0.86));
  b.quad([-l, y1, open], [l, y1, open], [l, y0, open], [-l, y0, open], '#f7f3e4');
  for (const x of [-l + e / 2, l - e / 2]) b.box(x - e / 2, y1 - e, TOP - 0.03, x + e / 2, y1, open, T.steel, false);
  b.box(-l, y0 + e, TOP - 0.05, l, y1 + 0.05, TOP, T.steel, true, true);
  // The flap: a thin slab from the roof edge out over the aisle, its fascia, two struts.
  b.quad2([-l, y1, zr - 0.04], [l, y1, zr - 0.04], [l, out, 2.6], [-l, out, 2.6], T.white);
  b.quad2([-l, out, 2.27], [l, out, 2.27], [l, out, 2.65], [-l, out, 2.65], SLOT);
  // Wheels under a skirt, the drawbar's jockey wheel at one end.
  for (const x of [-0.75, 0.15]) b.box(x, y1 - 0.3, 0, x + 0.62, y1 - 0.08, 0.6, T.tyre, true);
  for (const x of [-l + 0.3, l - 0.4]) for (const y of [y0 + 0.2, y1 - 0.3]) b.box(x, y, 0, x + 0.08, y + 0.08, z0, T.steelDark, false);
  return b.done('wagon');
}

const TRINKET = ['#b98a3e', '#3f6f8f', '#e8e2d2', '#8c3a30', '#4d6b4a', '#c9b79a', '#2f3236', '#d9a441'] as const;
/** A tablecloth to the ground and a jumble on top: far away only the lumps count. */
export function fleaModel(): MarketMesh {
  const b = new Soup();
  for (let i = 0; i < 9; i++) {
    const x = -L + 0.2 + i * 0.4, h = 0.1 + jit(i) * 0.28;
    b.box(x, -0.92 + jit(i + 9) * 0.25, TOP, x + 0.2 + jit(i + 4) * 0.16, -0.1 - jit(i + 2) * 0.2, TOP + h, TRINKET[i % TRINKET.length], true);
  }
  for (let i = 0; i < 3; i++) b.box(-L + 0.2 + i * 1.3, 0.1, 0, -L + 0.75 + i * 1.3, 0.45, 0.3, i % 2 ? T.cardboard : T.crate, true);
  return b.done('goods-flea');
}
/** Boxes of records and books, lamps, vases, frames leaning on the table's foot. */
export function fleaNear(): MarketMesh {
  const b = new Soup();
  // Two crates of records at one end: sleeves on edge.
  for (let k = 0; k < 2; k++) {
    const xa = -L + 0.16 + k * 0.42, xb = xa + 0.38;
    crate(b, xa, xb, -0.62, 0.02, TOP, 0.22, 0, k ? T.crateLight : T.cardboard);
    for (let i = 0; i < 16; i++) b.box(xa + 0.03, -0.58 + i * 0.036, TOP + 0.02, xb - 0.03, -0.572 + i * 0.036, TOP + 0.29 + jit(i + k * 5) * 0.03, FABRIC_BRIGHT[Math.floor(jit(i * 3 + k * 11) * FABRIC_BRIGHT.length)]);
  }
  // Vases, bowls, candlesticks and lamps down the rest of the table, in two loose rows.
  for (let i = 0; i < 17; i++) {
    const x = -L + 1.12 + i * 0.163, y = i % 2 ? -0.2 : -0.62, hex = TRINKET[Math.floor(jit(i * 5) * TRINKET.length)], k = i % 5;
    if (k === 0) { drum(b, x, y, TOP, TOP + 0.13, 0.04, 0.085, 7, hex, null); drum(b, x, y, TOP + 0.13, TOP + 0.24, 0.085, 0.035, 7, shadeOf(hex, 1.1), '#2b2723'); }
    else if (k === 1) { drum(b, x, y, TOP, TOP + 0.03, 0.06, 0.05, 6, '#b98a3e', '#d8b465'); drum(b, x, y, TOP + 0.03, TOP + 0.24, 0.014, 0.014, 5, '#b98a3e', null); drum(b, x, y, TOP + 0.24, TOP + 0.42, 0.13, 0.075, 8, '#e9d9b0', '#f3e7c6'); }
    else if (k === 2) drum(b, x, y, TOP, TOP + 0.075, 0.05, 0.12, 8, hex, shadeOf(hex, 0.6));
    else if (k === 3) { b.box(x - 0.07, y - 0.05, TOP, x + 0.07, y + 0.05, TOP + 0.2, hex); b.box(x - 0.045, y + 0.05, TOP + 0.05, x + 0.045, y + 0.055, TOP + 0.16, '#efe8d4'); }
    else dome(b, x, y, TOP, 0.09, hex, 7, 1.2);
  }
  // On the ground: a box of books, a suitcase, framed pictures against the cloth.
  b.box(-L + 0.2, 0.1, 0, -L + 0.75, 0.46, 0.26, T.cardboard, false);
  for (let i = 0; i < 13; i++) b.box(-L + 0.215 + i * 0.041, 0.13, 0.05, -L + 0.25 + i * 0.041, 0.43, 0.25 + jit(i) * 0.09, FABRIC_BRIGHT[(i * 5) % FABRIC_BRIGHT.length]);
  b.box(-0.35, 0.12, 0, 0.35, 0.3, 0.46, '#7a4a2c'); for (const x of [-0.2, 0.17]) b.box(x, 0.3, 0.02, x + 0.03, 0.306, 0.44, '#c9a25a', false); b.box(-0.08, 0.17, 0.46, 0.08, 0.22, 0.5, '#4a2d1c');
  for (let i = 0; i < 3; i++) {
    const xa = 0.62 + i * 0.4, xb = xa + 0.36, h = 0.5 + jit(i) * 0.16, y = 0.3 - i * 0.015;
    b.quad2([xb, y, 0], [xa, y, 0], [xa, 0.1, h], [xb, 0.1, h], '#a67c3c');
    b.quad([xb - 0.05, y - 0.012, 0.05], [xa + 0.05, y - 0.012, 0.05], [xa + 0.05, 0.13, h - 0.05], [xb - 0.05, 0.13, h - 0.05], ['#5f86a8', '#7f9a5a', '#d6c39a'][i]);
  }
  return b.done('goods-flea');
}

/** A free-standing clothes rail: feet, uprights, the bar. */
function standingRail(b: Soup, y: number, top: number): void {
  for (const x of [-L + 0.14, L - 0.14]) { b.box(x - 0.016, y - 0.016, 0.03, x + 0.016, y + 0.016, top + 0.03, T.steel, true); b.box(x - 0.02, y - 0.28, 0, x + 0.02, y + 0.28, 0.035, T.steelDark, true); }
}
/** Waterlooplein's second-hand clothes: two standing rails, no table and no canvas. */
export function railsModel(): MarketMesh {
  const b = new Soup();
  for (const [k, y] of [[0, -0.2], [1, -1.35]] as const) {
    standingRail(b, y, 1.7);
    b.box(-L + 0.14, y - 0.014, 1.7, L - 0.14, y + 0.014, 1.73, T.steel, true);
    for (let i = 0; i < 7; i++) b.box(-L + 0.22 + i * 0.51, y - 0.2, 0.68 + jit(i + k * 7) * 0.25, -L + 0.7 + i * 0.51, y + 0.2, 1.66, FABRIC[(i * 3 + k * 4) % FABRIC.length], true);
  }
  return b.done('goods-rails');
}
export function railsNear(): MarketMesh {
  const b = new Soup();
  for (const [k, y] of [[0, -0.2], [1, -1.35]] as const) { standingRail(b, y, 1.7); rail(b, -L + 0.2, L - 0.2, y, 1.7, 44, 61 + k * 17); }
  // A box of odd shoes and a price card.
  b.box(-0.6, -0.95, 0, 0.1, -0.55, 0.32, T.cardboard, false);
  for (let i = 0; i < 10; i++) gem(b, -0.52 + (i % 5) * 0.135, -0.84 + Math.floor(i / 5) * 0.17, 0.33, 0.06, ['#3b2a20', '#8a4a2c', '#25272a', '#b8322a', '#e6dfd0'][i % 5], 0.05);
  card(b, 0.9, 0.0, 1.72, 0.24);
  return b.done('goods-rails');
}

/** Books on edge in shallow boxes, three rows deep (the Friday book market on the Spui). */
export function booksModel(): MarketMesh {
  const b = new Soup();
  for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) {
    const x = -L + 0.16 + i * 0.74;
    b.box(x, -0.96 + r * 0.33, TOP, x + 0.7, -0.68 + r * 0.33, TOP + 0.32 - r * 0.07, FABRIC[(i * 3 + r * 4) % FABRIC.length], true, false, '#cfc3a6');
  }
  b.box(-L + 0.3, -S.depth + 0.2, 0, L - 0.3, -S.depth + 0.5, 1.5, T.counter, true);
  return b.done('goods-books');
}
const SPINES = ['#7a2f2a', '#26456b', '#e9e0c8', '#2f5a45', '#c9963a', '#4a3a5e', '#d9d2c0', '#a8472f', '#1f2a33', '#8a9a6a', '#efc94c', '#5a7f9a'] as const;
export function booksNear(): MarketMesh {
  const b = new Soup();
  const shelf = (x0: number, x1: number, y0: number, y1: number, z: number, seed: number, h = 0.2): void => {
    // Spines to the aisle, tops lit pale: a box of paperbacks.
    let x = x0;
    for (let i = 0; x < x1 - 0.02; i++) {
      const w = Math.min(x1 - x, 0.034 + jit(seed + i * 3) * 0.04), hh = h * (0.78 + jit(seed + i) * 0.3), hex = SPINES[Math.floor(jit(seed * 3 + i * 7) * SPINES.length)];
      b.box(x, y0, z, x + w - 0.003, y1, z + hh, hex, true, false, '#e6dcc2');
      x += w;
    }
  };
  for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) {
    const xa = -L + 0.14 + i * 0.935, xb = xa + 0.9, y1 = 0.02 - r * 0.34, z = TOP + r * 0.1;
    b.box(xa, y1 - 0.3, z, xb, y1, z + 0.09, r % 2 ? T.crateLight : T.cardboard, false);
    shelf(xa + 0.02, xb - 0.02, y1 - 0.24, y1 - 0.02, z + 0.02, r * 41 + i * 13);
  }
  // Bookcase at the trader's back.
  b.box(-L + 0.3, -S.depth + 0.12, 0, L - 0.3, -S.depth + 0.18, 1.86, T.crate, true);
  for (let k = 0; k < 4; k++) { b.box(-L + 0.3, -S.depth + 0.18, 0.62 + k * 0.31, L - 0.3, -S.depth + 0.42, 0.645 + k * 0.31, T.crateLight, true, true); shelf(-L + 0.33, L - 0.33, -S.depth + 0.2, -S.depth + 0.38, 0.645 + k * 0.31, 300 + k * 29, 0.23); }
  // A tray of prints with one stood up, and cards.
  b.quad2([0.5, 0.05, TOP + 0.12], [0.16, 0.05, TOP + 0.12], [0.16, -0.05, TOP + 0.56], [0.5, -0.05, TOP + 0.56], '#e9dfc4');
  b.quad([0.47, 0.056, TOP + 0.17], [0.19, 0.056, TOP + 0.17], [0.19, -0.034, TOP + 0.51], [0.47, -0.034, TOP + 0.51], '#7d97a0');
  for (const x of [-1.4, -0.4, 1.2]) card(b, x, 0.04, TOP + 0.1, 0.16);
  return b.done('goods-books');
}

const PETAL = ['#d8437a', '#f4c531', '#a24fc0', '#fbf3e6', '#e2542f', '#6f7fe0'] as const;
/** Trays of bedding plants stepped from the ground to the counter, shrubs behind (Amstelveld). */
export function plantsModel(): MarketMesh {
  const b = new Soup();
  for (let i = 0; i < 6; i++) {
    const x = -L + 0.12 + i * 0.63;
    b.box(x, 0.06, 0, x + 0.58, 0.48, 0.3, '#4f8a42', true, false, i % 2 ? PETAL[i % PETAL.length] : '#6aa84a');
    b.box(x, -0.9, TOP, x + 0.58, -0.1, TOP + 0.28, '#5b9a4a', true, false, i % 2 ? '#6aa84a' : PETAL[(i + 2) % PETAL.length]);
  }
  for (let i = 0; i < 4; i++) b.box(-L + 0.3 + i * 0.95, -S.depth + 0.2, 0, -L + 0.75 + i * 0.95, -S.depth + 0.65, 1.2 + jit(i) * 0.5, i % 2 ? '#3f7a3c' : '#558f45', true);
  return b.done('goods-plants');
}
export function plantsNear(): MarketMesh {
  const b = new Soup();
  const pot = (x: number, y: number, z: number, k: number, s: number): void => {
    drum(b, x, y, z, z + 0.11 * s, 0.055 * s, 0.075 * s, 6, k % 3 ? '#b5623c' : '#3b3f3c', null);
    const leaf = k % 2 ? '#4f8f45' : '#6aa84a';
    dome(b, x, y, z + 0.1 * s, 0.11 * s, leaf, 6, 1.1);
    if (k % 4 !== 3) for (let i = 0; i < 3; i++) { const a = i * 2.1 + k; gem(b, x + 0.06 * s * Math.cos(a), y + 0.06 * s * Math.sin(a), z + 0.2 * s, 0.038 * s, PETAL[k % PETAL.length], 0.03 * s); }
  };
  for (let i = 0; i < 6; i++) {
    const xa = -L + 0.1 + i * 0.635;
    b.box(xa, 0.05, 0, xa + 0.6, 0.48, 0.07, '#2d302e', true);
    for (let k = 0; k < 6; k++) pot(xa + 0.1 + (k % 3) * 0.2, 0.16 + Math.floor(k / 3) * 0.21, 0.05, i, 1.15);
    b.box(xa, -0.92, TOP, xa + 0.6, -0.06, TOP + 0.05, i % 2 ? '#2d302e' : T.crateLight, true);
    for (let k = 0; k < 6; k++) pot(xa + 0.12 + (k % 3) * 0.18, -0.26 - Math.floor(k / 3) * 0.38, TOP + 0.04, i * 5 + 2, 1.4);
  }
  // Shrubs and young trees in tubs behind.
  for (let i = 0; i < 6; i++) {
    const x = -L + 0.35 + i * 0.66, y = -S.depth + 0.45, tall = 0.7 + jit(i) * 0.6;
    drum(b, x, y, 0, 0.32, 0.15, 0.19, 8, '#3b3f3c', '#4a3a2c');
    drum(b, x, y, 0.3, tall, 0.02, 0.016, 5, '#6b4a30', null);
    for (let k = 0; k < 4; k++) dome(b, x + (jit(k + i) - 0.5) * 0.2, y + (jit(k * 3 + i) - 0.5) * 0.2, tall - 0.1 + k * 0.12, 0.2 - k * 0.025, k % 2 ? '#4f8f45' : '#3f7a3c', 7, 1.1);
  }
  for (const x of [-1.5, 0, 1.5]) card(b, x, 0.03, TOP + 0.2, 0.17);
  return b.done('goods-plants');
}

/** Hot food: a glass case on the counter with a spit of chickens behind it. */
export function snacksModel(): MarketMesh {
  const b = new Soup();
  b.box(-L + 0.2, -0.7, TOP, L - 0.2, -0.05, TOP + 0.34, '#c9ced0', true, false, '#b9824a');
  b.box(-L + 0.4, -1.6, TOP, L - 0.4, -1.1, TOP + 1.2, '#4a4744', true);
  for (let r = 0; r < 2; r++) b.box(-L + 0.5, -1.1, TOP + 0.25 + r * 0.45, L - 0.5, -0.98, TOP + 0.5 + r * 0.45, '#b8692e', true, true);
  return b.done('goods-snacks');
}
export function snacksNear(): MarketMesh {
  const b = new Soup(), y0 = -1.65, y1 = -1.05;
  // The spit oven: a dark open box, glowing at the back, four spits of birds.
  b.box(-L + 0.3, y0, TOP, L - 0.3, y0 + 0.04, TOP + 1.3, '#3a3431', true);
  b.quad([L - 0.34, y0 + 0.05, TOP + 0.05], [-L + 0.34, y0 + 0.05, TOP + 0.05], [-L + 0.34, y0 + 0.05, TOP + 1.25], [L - 0.34, y0 + 0.05, TOP + 1.25], '#7a3416');
  for (const x of [-L + 0.28, L - 0.34]) b.box(x, y0, TOP, x + 0.06, y1, TOP + 1.3, T.steel, true);
  b.box(-L + 0.28, y0, TOP + 1.3, L - 0.28, y1, TOP + 1.36, T.steel, true, true);
  for (let r = 0; r < 3; r++) {
    const z = TOP + 0.24 + r * 0.38;
    b.box(-L + 0.3, y1 - 0.2, z - 0.012, L - 0.3, y1 - 0.176, z + 0.012, T.steel, true, true);
    for (let i = 0; i < 11; i++) {
      const x = -L + 0.52 + i * 0.296, hex = shadeOf('#c4712c', 0.86 + jit(i * 3 + r) * 0.32);
      gem(b, x, y1 - 0.19, z, 0.135, hex, 0.12); gem(b, x + 0.09, y1 - 0.06, z - 0.05, 0.05, shadeOf(hex, 0.9), 0.05); gem(b, x - 0.09, y1 - 0.06, z - 0.05, 0.05, shadeOf(hex, 0.9), 0.05);
    }
  }
  // The counter case: trays of fried things behind a low glass edge.
  b.box(-L + 0.18, -0.72, TOP, L - 0.18, -0.04, TOP + 0.12, '#dfe3e3', true);
  for (let i = 0; i < 6; i++) {
    const xa = -L + 0.24 + i * 0.595, hex = ['#d99a3c', '#b8692e', '#e0b04e', '#8c4a24', '#d98a34', '#c97a30'][i];
    b.box(xa, -0.66, TOP + 0.12, xa + 0.54, -0.1, TOP + 0.15, '#8e9294', true);
    for (let k = 0; k < 10; k++) gem(b, xa + 0.08 + (k % 5) * 0.095, -0.5 + Math.floor(k / 5) * 0.25, TOP + 0.18, 0.055, shadeOf(hex, 0.9 + jit(k + i * 7) * 0.2), 0.04);
    if (i % 2) card(b, xa + 0.27, -0.06, TOP + 0.13, 0.15);
  }
  b.box(-L + 0.18, -0.04, TOP, L - 0.18, -0.03, TOP + 0.1, T.steel, true);
  b.box(-L + 0.18, -0.045, TOP + 0.33, L - 0.18, -0.03, TOP + 0.345, T.steel, true, true);
  return b.done('goods-snacks');
}
