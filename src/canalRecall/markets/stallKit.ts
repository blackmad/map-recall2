/**
 * Market-stall kit (lane markets-20261114): the Albert Cuypmarkt and Ten Katemarkt stalls as street furniture.
 * Pure: no three.js, no IO. Every part is its own small mesh drawn as ONE instanced draw for every stall that uses
 * it (marketLayer.ts), so a market is a handful of draws however many stalls it has.
 *
 * Local frame of a stall (metres): x along the row, +y toward the aisle the stall serves (its front), z up; origin on
 * the ground at the middle of the front post line. Faces coloured SLOT (#ff00ff) take the instance colour (the
 * awning's canvas tone, a van's paint, a goods block's tone), like street-furniture-source.js furnitureMaterial.
 *
 * Measurements (panoramas, Gemeente Amsterdam, CC BY 4.0; the bike hoop 0.9 m apart and the 0.95 m counter scale
 * them; read off the 2022-03-21 and 2020-01-06 Albert Cuypstraat captures and the 2024-12-11 / 2025-07-31 Ten
 * Katestraat ones): the standard Amsterdam marktkraam frame is ~4 m along the row and ~2.2 m deep; galvanised square
 * posts; a counter at ~0.9 m one metre deep at the front; a canvas roof ~2.35 m over the aisle falling to ~2.1 m
 * at the back (from the 2.44 m panorama eye the canvas tops read lit and near the horizon, so they sit about eye height
 * and slope away from the aisle), overhanging
 * the front posts by ~0.5 m with a short valance; canvas back and end sheets down to the counter (the 2020-01-06 rows).
 */

export const SLOT = '#ff00ff';

export const STALL = {
  length: 4.0,
  /** The canvas is as long as the frame pitch (frame + placer.ts STALL_GAP_M): neighbouring roofs butt into one tunnel. */
  roofLength: 4.3,
  depth: 2.2,
  post: 0.05,
  counterH: 0.9,
  counterDepth: 1.0,
  counterT: 0.06,
  roofFrontZ: 2.4,
  roofBackZ: 2.8,
  overhang: 0.5,
  valance: 0.28,
  backSheetBottom: 0.9,
  /** Ten Kate parasol: a rectangular pyramid over the table, its pole at the table's back edge. */
  parasolW: 4.1,
  parasolD: 2.8,
  parasolEdgeZ: 2.35,
  parasolPeakZ: 2.95,
  parasolValance: 0.16,
} as const;

/** Van / food truck at a row end (the 2021 Albert Cuypstraat west-end capture: a coffee trailer and a white van). */
export const VAN = { length: 5.4, width: 2.05, height: 2.55, cabLength: 1.25, wheelR: 0.36 } as const;

/** Sales wagon with one long side open over the aisle (Nieuwmarkt, Buikslotermeerplein): squareGoods.ts builds it. */
export const WAGON = { length: 7.2, width: 2.4, height: 2.8 } as const;
/** A wagon's counter holds two stalls' goods, their middles this far from its own; its apron hides the cloths they bring. */
export const WAGON_GOODS_M = 1.7;

export const MARKET_TONES = {
  steel: '#9a9d9b',
  steelDark: '#6d706f',
  counter: '#8b7457',
  counterCloth: '#3f4f45',
  crate: '#a07a4c',
  crateGreen: '#4d6b3a',
  ice: '#e6ecee',
  fish: '#a9b2b6',
  fishPink: '#d39a86',
  rack: '#5b5e60',
  boxDark: '#4a4744',
  cheese: '#e2b94e',
  cheeseRind: '#b8862f',
  bucket: '#3b3f3c',
  /** Ten Kate (2025-07-31): black tarps hung on the backs and ends of the white-roofed frames. */
  tarp: '#2a2c2e',
  /** The traders' bright green crates and wheelie bins (2025-07-31, 2024-12-11), cardboard boxes. */
  crateBright: '#2f8a43',
  bin: '#3d6e3f',
  cardboard: '#b08a5c',
  glass: '#3a4a52',
  tyre: '#26282a',
  /** Fresh softwood crates; pale flower buckets. */
  crateLight: '#c99a5e',
  bucketPale: '#cfd6d2',
  white: '#ece9e1',
} as const;

/**
 * Produce tones read from the Ten Katemarkt 2024-12-11 capture and the Cuyp 2020 shot (oranges, apples, greens, lemons,
 * aubergines), toned down after round 1's sheets: in the photos the heaps sit in the canvas shade and read muted.
 */
export const PRODUCE = ['#c27a45', '#a24a3e', '#6b8a47', '#c4ad52', '#4e3d4c', '#93a85e', '#b05c40', '#b89a50', '#7d9a52', '#8c3f3a'] as const;
export const FABRIC = ['#3a4660', '#7a4046', '#c9c2b4', '#4a6458', '#a89058', '#5e5068', '#2e2f33', '#8e6450', '#b0a89a', '#56606a'] as const;
/** Clothes and cloth close up (stallGoodsNear.ts), brighter than the far blocks. */
export const FABRIC_BRIGHT = ['#d8433f', '#2f5fa8', '#f1ece0', '#2f8f7a', '#e9a53a', '#7a4f9e', '#25304a', '#e57fa0', '#8fbf5a', '#c96a3a', '#5fb0cf', '#3a3a3f', '#efd06a', '#a83250'] as const;
export const FLOWERS = ['#c4486e', '#d9b444', '#cf6a35', '#9a5aa8', '#ece6d8', '#b0405e'] as const;
/** A tone scaled toward black (shade < 1) or white (shade > 1): the sunlit and shaded sides of one heap. */
export function shadeOf(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const out = c.map(v => Math.round(k <= 1 ? v * k : v + (255 - v) * (k - 1)));
  return `#${out.map(v => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('')}`;
}

export type MarketPartId =
  | 'stall-frame' | 'stall-table' | 'roof-plain' | 'roof-striped' | 'roof-parasol'
  | 'goods-produce' | 'goods-fabric' | 'goods-fish' | 'goods-general' | 'goods-cheese' | 'goods-flowers'
  | 'van' | 'stall-bare' | 'roof-open' | 'roof-open-striped' | 'goods-rack' | 'goods-bolts'
  | 'roof-flat' | 'stall-crates' | 'flag-feather'
  | 'stall-dress' | 'sign-top' | 'sign-skirt' | 'poffertjes' | 'hallen-gate' | 'hallen-sign'
  | 'wagon' | 'goods-flea' | 'goods-rails' | 'goods-books' | 'goods-plants' | 'goods-snacks' | 'shed' | 'shed-clothes' | 'shed-books'
  | 'goods-bread' | 'goods-nuts' | 'goods-olives' | 'goods-waffles' | 'goods-juice' | 'goods-spices' | 'goods-care' | 'goods-socks' | 'goods-phones' | 'goods-sausage' | 'goods-hotfood' | 'goods-wool' | 'goods-bags' | 'goods-jewels' | 'goods-coffee'
  | 'trailer' | 'roof-tent' | 'chalk-board';
/** `roof-flat`, `stall-crates`, `flag-feather` (lane tenkatemarkt-20261211): the Ten Katemarkt's own stall fronts. */
export const MARKET_PART_IDS: readonly MarketPartId[] = ['stall-frame', 'stall-table', 'roof-plain', 'roof-striped', 'roof-parasol', 'goods-produce', 'goods-fabric', 'goods-fish', 'goods-general', 'goods-cheese', 'goods-flowers', 'van', 'stall-bare', 'roof-open', 'roof-open-striped', 'goods-rack', 'goods-bolts', 'roof-flat', 'stall-crates', 'flag-feather', 'stall-dress', 'sign-top', 'sign-skirt', 'poffertjes', 'hallen-gate', 'hallen-sign', 'wagon', 'goods-flea', 'goods-rails', 'goods-books', 'goods-plants', 'goods-snacks', 'shed', 'shed-clothes', 'shed-books',
  'goods-bread', 'goods-nuts', 'goods-olives', 'goods-waffles', 'goods-juice', 'goods-spices', 'goods-care', 'goods-socks', 'goods-phones', 'goods-sausage', 'goods-hotfood', 'goods-wool', 'goods-bags', 'goods-jewels', 'goods-coffee', 'trailer', 'roof-tent', 'chalk-board'];
/** `flea` on (lane square-markets-20261222): the squares' own trades, squareGoods.ts. */
/** `rack` and `bolts` (lane market-stalls-20261120): the Dappermarkt's clothes rails and the Westerstraat's fabric piles. */
/** `bread` on (lane stall-variety-20261223): the trades of the Cuyp's 2021-04-23 market day, tradeGoods.ts. */
export type GoodsKind = 'produce' | 'fabric' | 'fish' | 'general' | 'cheese' | 'flowers' | 'rack' | 'bolts' | 'flea' | 'rails' | 'books' | 'plants' | 'snacks'
  | 'bread' | 'nuts' | 'olives' | 'waffles' | 'juice' | 'spices' | 'care' | 'socks' | 'phones' | 'sausage' | 'hotfood' | 'wool' | 'bags' | 'jewels' | 'coffee';
export const GOODS_KINDS: readonly GoodsKind[] = ['produce', 'fabric', 'fish', 'general', 'cheese', 'flowers', 'rack', 'bolts', 'flea', 'rails', 'books', 'plants', 'snacks',
  'bread', 'nuts', 'olives', 'waffles', 'juice', 'spices', 'care', 'socks', 'phones', 'sausage', 'hotfood', 'wool', 'bags', 'jewels', 'coffee'];

/** The part that stands on the ground of a trading stall, one per stall: a frame, a table, a trailer or a coffee cart. */
export const STAND_PARTS: ReadonlySet<MarketPartId> = new Set<MarketPartId>(['stall-frame', 'stall-table', 'trailer', 'goods-coffee']);

/**
 * Per-part triangle caps (the street-furniture rule: one instanced draw per part, so a part's triangles multiply by
 * every stall; Albert Cuyp places ~250 stalls). A whole stall (frame + roof + goods) stays under STALL_TRI_CAP.
 */
export const MARKET_TRI_CAPS: Readonly<Record<MarketPartId, number>> = {
  'stall-frame': 72, 'stall-table': 72, 'roof-plain': 40, 'roof-striped': 140, 'roof-parasol': 40,
  'goods-produce': 140, 'goods-fabric': 160, 'goods-fish': 120, 'goods-general': 140, 'goods-cheese': 140, 'goods-flowers': 140,
  van: 160, 'stall-bare': 120, 'roof-open': 140, 'roof-open-striped': 140, 'goods-rack': 160, 'goods-bolts': 144,
  'roof-flat': 48, 'stall-crates': 80, 'flag-feather': 48,
  // One of each in the city, or (`stall-dress`, `chalk-board`) no far model: stallGoodsNear.ts draws it on near stalls only.
  'stall-dress': 0, 'sign-top': 2, 'sign-skirt': 2, poffertjes: 1800, 'hallen-gate': 900, 'hallen-sign': 4, shed: 360, 'shed-clothes': 1000, 'shed-books': 1900,
  wagon: 140, 'goods-flea': 144, 'goods-rails': 240, 'goods-books': 160, 'goods-plants': 160, 'goods-snacks': 48,
  'goods-bread': 160, 'goods-nuts': 160, 'goods-olives': 160, 'goods-waffles': 160, 'goods-juice': 160, 'goods-spices': 160, 'goods-care': 160, 'goods-socks': 160, 'goods-phones': 160, 'goods-sausage': 160, 'goods-hotfood': 160, 'goods-wool': 160, 'goods-bags': 160, 'goods-jewels': 160, 'goods-coffee': 160,
  trailer: 152, 'roof-tent': 72, 'chalk-board': 0,
};
export const STALL_TRI_CAP = 360;
/**
 * Per-market triangle budget (all instances of every part, before culling; lane market-stalls-20261120). The Cuyp, the
 * longest market (~250 stalls), places ~65 k; any market over this needs fewer goods triangles, not fewer stalls.
 */
export const MARKET_TRI_BUDGET = 90_000;

export type MarketMesh = { id: MarketPartId; positions: Float32Array; colours: Float32Array; triangles: number; heightM: number };

type V = [number, number, number];
const hexToRgb = (hex: string): [number, number, number] => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const srgbToLinear = (c: number): number => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
/** Linear RGB 0-1 of an sRGB hex (three.js vertex colours are linear). SLOT stays exactly (1, 0, 1). */
export const linearOf = (hex: string): [number, number, number] => hexToRgb(hex).map(v => srgbToLinear(v / 255)) as [number, number, number];
export const isSlot = (r: number, g: number, b: number): boolean => r > 0.98 && g < 0.02 && b > 0.98;

/** Minimal triangle-soup builder (flat shading: the material computes normals from the faces). */
export class Soup {
  readonly p: number[] = []; readonly c: number[] = [];
  tri(a: V, b: V, d: V, hex: string): void { const col = linearOf(hex); for (const v of [a, b, d]) { this.p.push(...v); this.c.push(...col); } }
  quad(a: V, b: V, d: V, e: V, hex: string): void { this.tri(a, b, d, hex); this.tri(a, d, e, hex); }
  /** Both windings: thin canvas seen from above and below. */
  quad2(a: V, b: V, d: V, e: V, hex: string): void { this.quad(a, b, d, e, hex); this.quad(a, e, d, b, hex); }
  /** Axis-aligned box; `bottom` false leaves the base open, `top` false the lid (posts). */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, hex: string, top = true, bottom = false, topHex = hex): void {
    if (top) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], topHex);
    if (bottom) this.quad([x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0], hex);
    this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], hex);
    this.quad([x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], hex);
    this.quad([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], hex);
    this.quad([x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], hex);
  }
  done(id: MarketPartId): MarketMesh {
    let h = 0; for (let i = 2; i < this.p.length; i += 3) h = Math.max(h, this.p[i]);
    return { id, positions: Float32Array.from(this.p), colours: Float32Array.from(this.c), triangles: this.p.length / 9, heightM: h };
  }
}

const S = STALL, L = S.length / 2;
/** Roof height at y (front posts at y = 0, back at y = -depth), extended over the overhang. */
export const roofZ = (y: number): number => S.roofFrontZ + (S.roofBackZ - S.roofFrontZ) * (-y / S.depth);

/**
 * Skirts (David, 2026-12-25: "gaps in the skirt look bad"). They used to stop 2 to 5 cm above the stall's own foot, short
 * of the corner posts and without ends, so on a street that falls away along or across the stall the paving showed under
 * them. Now a skirt runs from the counter to SKIRT_FOOT, under the paving, so the street's own slope trims its hem, and
 * round both ends. SKIRT_X: the counters run on to half the frame pitch, a centimetre short, so neighbours close up.
 */
export const SKIRT_FOOT = -0.3, SKIRT_X = STALL.roofLength / 2 - 0.01;
/** A cloth round the front and both ends of a counter, `y` proud of the posts; `inset` keeps one cloth behind another. */
export function drape(b: Soup, hex: string, y: number, top: number, inset = 0, back = -STALL.counterDepth): void {
  const x = SKIRT_X - inset, z = SKIRT_FOOT;
  b.quad2([-x, y, z], [x, y, z], [x, y, top], [-x, y, top], hex);
  for (const e of [-x, x]) b.quad2([e, back, z], [e, y, z], [e, y, top], [e, back, top], hex);
}
/** A skirt of upright stripes, laid over the counter's own: `n` along the front, a third as many round each end. */
export function stripedDrape(b: Soup, hexes: readonly string[], n: number, top: number, y = 0.056): void {
  const x = SKIRT_X + 0.002, z = SKIRT_FOOT, w = 2 * x / n, e = Math.max(2, Math.round(n / 4)), d = (y + STALL.counterDepth) / e;
  for (let i = 0; i < n; i++) { const xa = -x + i * w; b.quad([xa + w, y, z], [xa, y, z], [xa, y, top], [xa + w, y, top], hexes[i % hexes.length]); }
  for (let i = 0; i < e; i++) {
    const ya = y - i * d, yb = ya - d;
    b.quad([-x, ya, z], [-x, yb, z], [-x, yb, top], [-x, ya, top], hexes[(i + 1) % hexes.length]);
    b.quad([x, yb, z], [x, ya, z], [x, ya, top], [x, yb, top], hexes[(n + i) % hexes.length]);
  }
}

/** Counter: a board on trestles at the front, the cloth skirt hiding the crates under it (frame and table stalls). */
function counter(b: Soup, cloth: string = MARKET_TONES.counterCloth): void {
  const T = MARKET_TONES;
  b.box(-SKIRT_X, -S.counterDepth, S.counterH - S.counterT, SKIRT_X, 0.02, S.counterH, T.counter, true, true);
  // Both windings: until 2026-12-22 only the trader saw the cloth, and riders looked through under every counter.
  drape(b, cloth, 0.03, S.counterH - 0.012, 0.012);
}

/** Frame: four posts up to the canvas, the front roof rail, the counter. */
export function frameModel(): MarketMesh {
  const b = new Soup(), p = S.post / 2, T = MARKET_TONES;
  for (const x of [-L + p, L - p]) for (const y of [-p, -S.depth + p]) b.box(x - p, y - p, SKIRT_FOOT, x + p, y + p, roofZ(y), T.steel, false);
  b.box(-L, -p, roofZ(0) - 0.19, L, p, roofZ(0) - 0.14, T.steel, true, true); // clear of the canvas where it hangs (openRoof)
  counter(b, SLOT);
  return b.done('stall-frame');
}

/** Table stall (under a parasol, Ten Kate): the counter on four trestle legs, crates stacked behind. */
export function tableModel(): MarketMesh {
  const b = new Soup(), T = MARKET_TONES;
  for (const x of [-L + 0.15, L - 0.2]) for (const y of [-0.08, -S.counterDepth + 0.05]) b.box(x, y, SKIRT_FOOT, x + 0.05, y + 0.04, S.counterH - S.counterT, T.steelDark, false);
  counter(b, SLOT);
  b.box(-L + 0.3, -S.depth + 0.3, 0, -L + 1.0, -S.depth + 0.85, 0.75, T.crate);
  return b.done('stall-table');
}

/**
 * Canvas roof (the Cuyp, 2020-01-06 and 2022-03-21 rows): one slab as long as the frame pitch, so neighbours butt into
 * a continuous covered tunnel, low over the aisle (2.4 m) and rising to 2.8 m at the back; a deep valance on the
 * street side; the back sheet down to the counter; the back half of each end closed.
 */
function roof(stripes: number): MarketMesh {
  const b = new Soup(), y0 = S.overhang, y1 = -S.depth - 0.05, z0 = roofZ(y0), z1 = roofZ(y1), R = S.roofLength / 2;
  const n = Math.max(1, stripes), w = S.roofLength / n;
  for (let i = 0; i < n; i++) {
    // Stripes run front-to-back (the Cuyp red-and-white awnings); odd stripes white.
    const hex = n > 1 && i % 2 === 1 ? MARKET_TONES.white : SLOT, xa = -R + i * w, xb = xa + w;
    b.quad2([xa, y1, z1], [xb, y1, z1], [xb, y0, z0], [xa, y0, z0], hex);
    b.quad2([xa, y0, z0], [xb, y0, z0], [xb, y0, z0 - S.valance], [xa, y0, z0 - S.valance], hex);
  }
  b.quad2([-R, -S.depth, S.backSheetBottom], [R, -S.depth, S.backSheetBottom], [R, -S.depth, z1], [-R, -S.depth, z1], SLOT);
  for (const x of [-L, L]) b.quad2([x, -S.depth, S.backSheetBottom], [x, -S.counterDepth, S.backSheetBottom], [x, -S.counterDepth, roofZ(-S.counterDepth)], [x, -S.depth, z1], SLOT);
  return b.done(n > 1 ? 'roof-striped' : 'roof-plain');
}
/**
 * Open-sided canvas (lane market-stalls-20261120; Dappermarkt 2022-06-13 and 2025-09-26, Westerstraat 2019-05-13): the
 * same slab and street valance, but no back or end sheets, only a short valance all round: the sides stay open to the
 * racks and skirted tables. A closed end seen from the next stall read as a billboard.
 */
function openRoof(stripes: number): MarketMesh {
  // Eight strips along the row; the cloth hangs a little between the frames and between the front and back rails, and
  // the street valance is scalloped, one tongue a strip.
  const b = new Soup(), n = 8, R = S.roofLength / 2, w = S.roofLength / n, y0 = S.overhang, y1 = -S.depth - 0.05, ym = (y0 + y1) / 2, v = S.valance;
  const dip = (x: number): number => 0.07 * (1 - (x / R) ** 2), z = (x: number, y: number): number => roofZ(y) - dip(x) - (y === ym ? 0.07 : 0);
  for (let i = 0; i < n; i++) {
    const hex = stripes > 1 && i % 2 === 1 ? MARKET_TONES.white : SLOT, xa = -R + i * w, xb = xa + w, xm = (xa + xb) / 2;
    b.quad2([xa, y1, z(xa, y1)], [xb, y1, z(xb, y1)], [xb, ym, z(xb, ym)], [xa, ym, z(xa, ym)], hex);
    b.quad2([xa, ym, z(xa, ym)], [xb, ym, z(xb, ym)], [xb, y0, z(xb, y0)], [xa, y0, z(xa, y0)], hex);
    const za = z(xa, y0), zb = z(xb, y0), lip = Math.min(za, zb) - v * 0.62, q: V[] = [[xa, y0, za], [xb, y0, zb], [xb, y0, lip], [xa, y0, lip]], tip: V = [xm, y0, roofZ(y0) - v];
    b.quad2(q[0], q[1], q[2], q[3], hex); b.tri(q[3], q[2], tip, hex); b.tri(q[2], q[3], tip, hex);
  }
  const zb = roofZ(y1), zf = roofZ(y0);
  b.quad2([-R, y1, zb - v * 0.7], [R, y1, zb - v * 0.7], [R, y1, zb - 0.02], [-R, y1, zb - 0.02], SLOT);
  for (const x of [-R, R]) b.quad2([x, y1, zb - v * 0.7], [x, y0, zf - v * 0.7], [x, y0, zf], [x, y1, zb], SLOT);
  return b.done(stripes > 1 ? 'roof-open-striped' : 'roof-open');
}
export const roofOpenModel = (): MarketMesh => openRoof(1);
export const roofOpenStripedModel = (): MarketMesh => openRoof(8);
export const roofPlainModel = (): MarketMesh => roof(1);
/** Eight stripes across the roof, as on the Cuyp's red-and-white and green-and-white awnings. */
export const STRIPES = 8;
export const roofStripedModel = (): MarketMesh => roof(STRIPES);

/**
 * Parasol (the Ten Katemarkt's lime- and dark-green market umbrellas, 2024-12-11): a square-cornered pyramid over the
 * table and the trader's space, centred over the back of the counter, a short valance all round, the pole.
 */
export function parasolModel(): MarketMesh {
  // The canopy's front edge reaches the roof overhang line; the pole (and the peak) stands just behind the counter.
  const b = new Soup(), T = MARKET_TONES, hw = S.parasolW / 2, hd = S.parasolD / 2, cy = S.overhang - hd, py = -S.counterDepth - 0.1, ze = S.parasolEdgeZ, zp = S.parasolPeakZ;
  const c: V[] = [[-hw, cy - hd, ze], [hw, cy - hd, ze], [hw, cy + hd, ze], [-hw, cy + hd, ze]], peak: V = [0, py, zp];
  for (let i = 0; i < 4; i++) {
    const p0 = c[i], p1 = c[(i + 1) % 4];
    b.tri(p0, p1, peak, SLOT); b.tri(p0, peak, p1, SLOT);
    b.quad2(p0, p1, [p1[0], p1[1], ze - S.parasolValance], [p0[0], p0[1], ze - S.parasolValance], SLOT);
  }
  b.box(-0.025, py - 0.025, 0, 0.025, py + 0.025, zp, T.steel, false);
  return b.done('roof-parasol');
}

/** Goods sit on the counter top (z = counterH) between x ±(L - 0.15), y in [-counterDepth + 0.05, -0.05]. */
const top = S.counterH, gx0 = -L + 0.2, gx1 = L - 0.2, gy0 = -S.counterDepth + 0.08, gy1 = -0.06;

/**
 * Produce: three rows of crates stepped up toward the trader (the sloped display), each heaped in one fruit or
 * vegetable with a sunlit front slope and a shaded back slope (two shades per crate), crates stacked behind.
 */
export function produceModel(): MarketMesh {
  const b = new Soup(), cols = 6, rows = 3, w = (gx1 - gx0) / cols, dRow = (gy1 - gy0) / rows, T = MARKET_TONES;
  for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) {
    const xa = gx0 + i * w + 0.02, xb = xa + w - 0.04, yb = gy1 - r * dRow, ya = yb - dRow + 0.03, zc = top + r * 0.13;
    const fruit = PRODUCE[(r * 7 + i * 3 + (i >> 1)) % PRODUCE.length], ym = (ya + yb) / 2, zm = zc + 0.17;
    // Wound to face up and out: until 2026-12-23 they faced down, and a fruit stall beyond NEAR_M was a bare counter.
    b.quad([xb, yb, zc - 0.02], [xa, yb, zc - 0.02], [xa, yb, zc + 0.09], [xb, yb, zc + 0.09], T.crate); // crate front
    b.quad([xb, yb, zc + 0.09], [xa, yb, zc + 0.09], [xa, ym, zm], [xb, ym, zm], shadeOf(fruit, 1.12)); // heap, aisle side
    b.quad([xb, ym, zm], [xa, ym, zm], [xa, ya, zc + 0.1], [xb, ya, zc + 0.1], shadeOf(fruit, 0.78)); // heap, back
  }
  b.box(-L + 0.3, -S.depth + 0.15, 0, -L + 0.9, -S.depth + 0.6, 0.85, T.crateGreen);
  b.box(L - 0.9, -S.depth + 0.15, 0, L - 0.3, -S.depth + 0.6, 0.55, T.crate);
  return b.done('goods-produce');
}

/** Textiles: two rails of hanging garments (one over the counter's back, one behind), folded stacks on the counter. */
export function fabricModel(): MarketMesh {
  const b = new Soup(), T = MARKET_TONES, n = 6, w = (S.length - 0.6) / n;
  for (const [k, y, zTop] of [[0, -S.counterDepth - 0.3, 2.05], [1, -S.depth + 0.35, 2.2]] as const) {
    b.box(-L + 0.25, y - 0.02, zTop, L - 0.25, y + 0.02, zTop + 0.04, T.rack, true, true);
    for (let i = 0; i < n; i++) {
      const xa = -L + 0.3 + i * w + 0.015, xb = xa + w - 0.03, hex = FABRIC[(i * 3 + k * 5) % FABRIC.length], z0 = (k ? 1.1 : 1.0) + ((i + k) % 3) * 0.14;
      b.box(xa, y - 0.17, z0, xb, y + 0.17, zTop - 0.03, hex, false, false);
    }
  }
  for (let i = 0; i < 3; i++) {
    const xa = gx0 + i * (gx1 - gx0) / 3 + 0.05, xb = xa + (gx1 - gx0) / 3 - 0.1;
    b.box(xa, gy0 + 0.1, top, xb, gy1 - 0.1, top + 0.14 + (i % 2) * 0.08, FABRIC[(i * 5 + 2) % FABRIC.length], true, false);
  }
  return b.done('goods-fabric');
}

/** Fish: a white ice tray sloping to the aisle, rows of silver and salmon fillets, the tray's low front (a dark guard hid the fish). */
export function fishModel(): MarketMesh {
  const b = new Soup(), T = MARKET_TONES;
  b.box(gx0, gy0, top, gx1, gy1, top + 0.12, T.ice);
  b.quad([gx0, gy0, top + 0.3], [gx1, gy0, top + 0.3], [gx1, gy1, top + 0.13], [gx0, gy1, top + 0.13], T.ice);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) {
    const xa = gx0 + 0.08 + i * (gx1 - gx0 - 0.16) / 6, xb = xa + (gx1 - gx0 - 0.16) / 6 - 0.08, ya = gy0 + 0.06 + r * 0.28, yb = ya + 0.2;
    const zr = top + 0.3 - (0.17 * (ya - gy0) / (gy1 - gy0));
    b.quad([xa, ya, zr + 0.03], [xb, ya, zr + 0.03], [xb, yb, zr - 0.02], [xa, yb, zr - 0.02], (r + i) % 3 === 0 ? T.fishPink : T.fish);
  }
  b.quad2([gx0, gy1 + 0.04, top + 0.15], [gx1, gy1 + 0.04, top + 0.15], [gx1, gy1 - 0.1, top + 0.26], [gx0, gy1 - 0.1, top + 0.26], T.ice);
  return b.done('goods-fish');
}

/** General goods (phone cases, bags, household): stacked boxes in the instance tone and dark cartons, a pegboard behind. */
export function generalModel(): MarketMesh {
  const b = new Soup(), T = MARKET_TONES;
  for (let i = 0; i < 5; i++) {
    const xa = gx0 + i * (gx1 - gx0) / 5 + 0.04, xb = xa + (gx1 - gx0) / 5 - 0.08;
    b.box(xa, gy0 + 0.05, top, xb, gy1 - 0.05, top + 0.1 + ((i * 7) % 3) * 0.07, i % 2 ? SLOT : T.boxDark);
  }
  // Hung goods on a rail at the back of the counter (bags, cases): small blocks, no backing board.
  b.box(-L + 0.3, -S.counterDepth - 0.12, 1.78, L - 0.3, -S.counterDepth - 0.08, 1.81, T.rack, true, true);
  for (let i = 0; i < 6; i++) {
    const xa = -L + 0.45 + i * 0.55;
    b.box(xa, -S.counterDepth - 0.14, 1.32 + (i % 2) * 0.12, xa + 0.38, -S.counterDepth - 0.06, 1.76, i % 2 ? SLOT : FABRIC[(i * 3) % FABRIC.length], false, true);
  }
  b.box(-L + 0.4, -S.depth + 0.2, 0, -L + 1.1, -S.depth + 0.7, 0.7, T.boxDark);
  return b.done('goods-general');
}

/** Cheese / nuts: wheels as octagonal drums stacked on the counter, a tall glass-fronted tier behind. */
export function cheeseModel(): MarketMesh {
  const b = new Soup(), T = MARKET_TONES, n = 6, r = 0.17;
  const drum = (cx: number, cy: number, z0: number, h: number): void => {
    const ring = (z: number) => Array.from({ length: n }, (_, i): V => [cx + r * Math.cos((i + 0.5) * 2 * Math.PI / n), cy + r * Math.sin((i + 0.5) * 2 * Math.PI / n), z]);
    const a = ring(z0), c = ring(z0 + h);
    for (let i = 0; i < n; i++) b.quad(a[i], a[(i + 1) % n], c[(i + 1) % n], c[i], T.cheeseRind);
    for (let i = 1; i < n - 1; i++) b.tri(c[0], c[i], c[i + 1], T.cheese);
  };
  for (let i = 0; i < 5; i++) drum(gx0 + 0.25 + i * (gx1 - gx0 - 0.5) / 4, (gy0 + gy1) / 2, top, 0.1 + (i % 2) * 0.1);
  b.box(-L + 0.4, -S.counterDepth - 0.5, 0, L - 0.4, -S.counterDepth - 0.1, 1.5, T.counter, true, false, T.cheese);
  return b.done('goods-cheese');
}

/** Flowers: two tiers of bucket troughs on the counter with bunches as coloured blocks (the Ten Katemarkt flower stalls). */
export function flowersModel(): MarketMesh {
  const b = new Soup(), T = MARKET_TONES, n = 6;
  for (let r = 0; r < 2; r++) {
    const ya = r ? gy0 : (gy0 + gy1) / 2, yb = r ? (gy0 + gy1) / 2 - 0.04 : gy1, z0 = top + r * 0.2;
    b.box(gx0, ya, z0, gx1, yb, z0 + 0.22, T.bucket, false);
    for (let i = 0; i < n; i++) {
      const xa = gx0 + i * (gx1 - gx0) / n + 0.03, xb = xa + (gx1 - gx0) / n - 0.06;
      b.box(xa, ya, z0 + 0.22, xb, yb, z0 + 0.42, FLOWERS[(i + r * 2) % FLOWERS.length]);
    }
  }
  return b.done('goods-flowers');
}

/** Van / food truck: box body in the instance tone, a darker cab, a serving hatch on the aisle side, four wheels. */
export function vanModel(): MarketMesh {
  const b = new Soup(), T = MARKET_TONES, V0 = VAN, l = V0.length / 2, w = V0.width / 2, r = V0.wheelR;
  b.box(-l + V0.cabLength, -w, r, l, w, V0.height, SLOT, true);
  b.box(-l, -w, r, -l + V0.cabLength, w, V0.height - 0.55, SLOT, true);
  b.quad([-l - 0.005, w - 0.15, 1.3], [-l - 0.005, -w + 0.15, 1.3], [-l - 0.005, -w + 0.15, V0.height - 0.65], [-l - 0.005, w - 0.15, V0.height - 0.65], T.glass);
  // Serving hatch: the aisle side (+y) of the body, its flap propped up.
  b.quad([-l + V0.cabLength + 0.5, w + 0.005, 1.1], [l - 0.4, w + 0.005, 1.1], [l - 0.4, w + 0.005, 2.05], [-l + V0.cabLength + 0.5, w + 0.005, 2.05], T.boxDark);
  b.quad2([-l + V0.cabLength + 0.5, w, 2.1], [l - 0.4, w, 2.1], [l - 0.4, w + 0.6, 2.3], [-l + V0.cabLength + 0.5, w + 0.6, 2.3], SLOT);
  for (const x of [-l + 0.75, l - 0.9]) for (const y of [-w, w - 0.22]) b.box(x - r, y, 0, x + r, y + 0.22, 2 * r, T.tyre, true);
  return b.done('van');
}

/** A cloth skirt from the counter top to the ground on the aisle side, in the instance colour (red, blue, black). */
export function skirt(b: Soup): void {
  drape(b, SLOT, 0.05, S.counterH - 0.006, 0.006);
}

/**
 * Clothes rails (Dappermarkt 2022-06-13 13:32, Westerstraat 2019-05-13): a rail at the counter's aisle end of each side,
 * running front to back, hung with garments from ~1.85 m down to 0.6-1.1 m, plus a rail across the back; a skirted table
 * with folded piles between. The racks stand open to the aisle: the stall reads as clothes, not as a wall.
 */
export function rackModel(): MarketMesh {
  const b = new Soup(), T = MARKET_TONES, top = 1.85;
  skirt(b);
  for (let i = 0; i < 3; i++) {
    const xa = gx0 + 0.6 + i * (gx1 - gx0 - 1.2) / 3 + 0.04, xb = xa + (gx1 - gx0 - 1.2) / 3 - 0.08;
    b.box(xa, gy0 + 0.1, S.counterH, xb, gy1 - 0.1, S.counterH + 0.1 + (i % 2) * 0.06, FABRIC[(i * 4 + 1) % FABRIC.length], true, false);
  }
  // Side rails along y (front to back) at each end, and one across the back.
  for (const [k, x] of [[0, -L + 0.18], [1, L - 0.18]] as const) {
    b.box(x - 0.02, -S.counterDepth - 0.4, top, x + 0.02, 0.15, top + 0.04, T.rack, true, true);
    for (let i = 0; i < 3; i++) {
      const ya = 0.12 - i * 0.46, yb = ya - 0.4, hex = FABRIC[(i * 3 + k * 5 + 2) % FABRIC.length], z0 = 0.6 + ((i + k) % 3) * 0.22;
      b.box(x - 0.16, yb, z0, x + 0.16, ya, top - 0.03, hex, false, false);
    }
  }
  b.box(-L + 0.3, -S.depth + 0.33, top + 0.1, L - 0.3, -S.depth + 0.37, top + 0.14, T.rack, true, true);
  for (let i = 0; i < 4; i++) {
    const xa = -L + 0.35 + i * 0.85, xb = xa + 0.77;
    b.box(xa, -S.depth + 0.2, 0.9 + (i % 2) * 0.2, xb, -S.depth + 0.5, top + 0.07, FABRIC[(i * 7 + 3) % FABRIC.length], false, false);
  }
  return b.done('goods-rack');
}

/** Fabric piles (the Westerstraat lapjes, 2019-05-13): bolts laid front to back on a skirted table, a second layer on top, rolls stood up behind. */
export function boltsModel(): MarketMesh {
  const b = new Soup(), n = 6, w = (gx1 - gx0) / n;
  skirt(b);
  for (let i = 0; i < n; i++) {
    const xa = gx0 + i * w + 0.01, xb = xa + w - 0.03;
    b.box(xa, gy0, S.counterH, xb, gy1, S.counterH + 0.13, FABRIC[(i * 3 + 1) % FABRIC.length], true, false);
    if (i % 2 === 0) b.box(xa + 0.04, gy0 + 0.1, S.counterH + 0.13, xb + w * 0.5, gy1 - 0.15, S.counterH + 0.24, FABRIC[(i * 5 + 4) % FABRIC.length], true, false);
  }
  for (let i = 0; i < 4; i++) {
    const xa = -L + 0.4 + i * 0.85;
    b.box(xa, -S.depth + 0.25, 0, xa + 0.22, -S.depth + 0.47, 1.35 + (i % 3) * 0.12, FABRIC[(i * 2 + 6) % FABRIC.length], true, false);
  }
  return b.done('goods-bolts');
}

/**
 * Closed / setting-up stall (lane market-stalls-20261120): the Dappermarkt at 08:40-08:46 on Wed 2022-08-31, before
 * trading: the four posts, the roof rails with the canvas still rolled on the back rail and a plain sheet laid flat over
 * the rails (grey-white), the counter as bare plywood boards on the trestles, a stack of boards leaning behind. No
 * goods, no valance, no end sheets. Drawn instead of frame + roof + goods when the market is not trading.
 */
export function bareModel(): MarketMesh {
  const b = new Soup(), p = S.post / 2, T = MARKET_TONES, ply = '#b08d5e', plyDark = '#8a6c46', sheet = '#c9ccc8';
  for (const x of [-L + p, L - p]) for (const y of [-p, -S.depth + p]) b.box(x - p, y - p, SKIRT_FOOT, x + p, y + p, roofZ(y), T.steel, false);
  // Roof rails: front and back along the row, both ends front-to-back (sloped with the roof).
  for (const y of [0, -S.depth]) b.box(-L, y - p, roofZ(y) - 0.05, L, y + p, roofZ(y), T.steel, false, true);
  for (const x of [-L, L]) b.quad2([x, 0, roofZ(0) - 0.02], [x, -S.depth, roofZ(-S.depth) - 0.02], [x, -S.depth, roofZ(-S.depth) - 0.07], [x, 0, roofZ(0) - 0.07], T.steel);
  // The sheet laid over the rails, short of the front by 0.3 m (it sags between them: two facets).
  const ym = -S.depth / 2, sag = 0.06;
  b.quad2([-L, -0.3, roofZ(-0.3) + 0.01], [L, -0.3, roofZ(-0.3) + 0.01], [L, ym, roofZ(ym) - sag], [-L, ym, roofZ(ym) - sag], sheet);
  b.quad2([-L, ym, roofZ(ym) - sag], [L, ym, roofZ(ym) - sag], [L, -S.depth, roofZ(-S.depth) + 0.01], [-L, -S.depth, roofZ(-S.depth) + 0.01], sheet);
  // Canvas rolled on the back rail: a square-section roll.
  const zr = roofZ(-S.depth) + 0.02;
  b.box(-L + 0.1, -S.depth - 0.09, zr, L - 0.1, -S.depth + 0.09, zr + 0.16, T.white, true, true);
  // Bare boards on two trestles; a stack of boards leaning on the back posts.
  b.box(-L + 0.08, -S.counterDepth, S.counterH - S.counterT, L - 0.08, 0.02, S.counterH, ply, true, true, ply);
  for (const x of [-L + 0.4, L - 0.45]) b.box(x, -S.counterDepth + 0.1, 0, x + 0.05, -0.1, S.counterH - S.counterT, plyDark, false);
  b.quad2([-L + 0.3, -S.depth + 0.6, 0], [L - 0.3, -S.depth + 0.6, 0], [L - 0.3, -S.depth + 0.12, 1.25], [-L + 0.3, -S.depth + 0.12, 1.25], plyDark);
  return b.done('stall-bare');
}

/**
 * Flat-roofed frame (lane tenkatemarkt-20261211; the Ten Katemarkt 2025-07-31 Bellamystraat end and 2024-12-11 Kinkerstraat
 * end): a level white canvas over the frame with a deep white header board along the aisle, the trader's black tarps
 * hung down the back and the back half of both ends. Canvas and board take the instance tone.
 */
export function flatRoofModel(): MarketMesh {
  // The canvas follows the frame's rails (roofZ: 2.4 m at the front posts, 2.8 m at the back), which from the aisle reads
  // level behind the deep header board.
  const b = new Soup(), T = MARKET_TONES, R = S.roofLength / 2, y0 = S.overhang * 0.7, y1 = -S.depth - 0.05, z0 = roofZ(y0) + 0.03, z1 = roofZ(y1) + 0.03, board = 0.36;
  b.quad2([-R, y1, z1], [R, y1, z1], [R, y0, z0], [-R, y0, z0], SLOT);
  // Header board: front face and its lip under the canvas edge.
  b.quad2([-R, y0, z0 + 0.06], [R, y0, z0 + 0.06], [R, y0, z0 - board], [-R, y0, z0 - board], SLOT);
  b.quad2([-R, y0, z0 - board], [R, y0, z0 - board], [R, y0 - 0.12, z0 - board], [-R, y0 - 0.12, z0 - board], T.steel);
  // Tarps: the back down to 0.45 m, the back half of each end.
  const yh = -S.counterDepth - 0.1;
  b.quad2([-L, -S.depth, 0.45], [L, -S.depth, 0.45], [L, -S.depth, roofZ(-S.depth)], [-L, -S.depth, roofZ(-S.depth)], T.tarp);
  for (const x of [-L, L]) b.quad2([x, -S.depth, 0.45], [x, yh, 0.6], [x, yh, roofZ(yh)], [x, -S.depth, roofZ(-S.depth)], T.tarp);
  return b.done('roof-flat');
}

/**
 * The trader's kit beside the counter (Ten Katemarkt 2025-07-31, 2024-12-11): stacks of bright green crates and a green
 * wheelie bin behind one end of the counter, a cardboard box on top. Stands inside the frame (behind the counter).
 */
export function cratesModel(): MarketMesh {
  const b = new Soup(), T = MARKET_TONES, y0 = -S.depth + 0.12, y1 = -S.counterDepth - 0.08;
  const x0 = L - 1.25;
  // Two stacks of crates (0.4 x 0.6 x 0.24 each), one four high, one three high.
  for (const [k, n] of [[0, 4], [1, 3]] as const) b.box(x0 + k * 0.45, y1 - 0.62, 0, x0 + k * 0.45 + 0.4, y1, n * 0.24, T.crateBright, true);
  b.box(x0 + 0.47, y1 - 0.58, 0.72, x0 + 0.85, y1 - 0.08, 0.98, T.cardboard, true);
  // Wheelie bin (0.58 x 0.72 x 1.07) at the back corner, lid slightly proud.
  b.box(L - 0.68, y0, 0, L - 0.1, y0 + 0.62, 1.0, T.bin, false);
  b.box(L - 0.7, y0 - 0.03, 1.0, L - 0.08, y0 + 0.66, 1.07, T.bin, true);
  return b.done('stall-crates');
}

/**
 * Feather flag (the Ten Katemarkt's "Onze Vis" teardrop banner, 2024-12-11): a 3 m pole with a curved sail, printed band
 * across it. Stands just clear of the canvas edge at the stall's end. The sail takes the instance tone.
 */
export function featherFlagModel(): MarketMesh {
  const b = new Soup(), T = MARKET_TONES, x = -L + 0.15, y = S.overhang + 0.12, H0 = 0.35, H1 = 3.1, n = 8;
  b.box(x - 0.015, y - 0.015, 0, x + 0.015, y + 0.015, H1, T.rack, false);
  // Sail: the pole edge and a bowed outer edge, widest (0.75 m) two-thirds up, curling to the pole at the top.
  const edge = (t: number): V => { const z = H0 + (H1 - H0) * t, w = 0.75 * Math.sin(Math.PI * Math.min(1, t * 1.05)) ** 0.8 * (t < 0.9 ? 1 : 1 - (t - 0.9) * 6); return [x + Math.max(0.04, w), y, z]; };
  for (let i = 0; i < n; i++) {
    const ta = i / n, tb = (i + 1) / n, a = edge(ta), c = edge(tb), za = H0 + (H1 - H0) * ta, zb = H0 + (H1 - H0) * tb;
    b.quad2([x, y, za], a, c, [x, y, zb], i === 3 || i === 5 ? MARKET_TONES.white : SLOT);
  }
  return b.done('flag-feather');
}

/** Models built in their own modules (stallSigns.ts, poffertjesStand.ts, hallenEntrance.ts, squareGoods.ts, tradeGoods.ts, stallLooks.ts) join in marketModels.ts. */
export const KIT_MODELS: Readonly<Record<Exclude<MarketPartId, 'stall-dress' | 'sign-top' | 'sign-skirt' | 'poffertjes' | 'hallen-gate' | 'hallen-sign'
  | 'wagon' | 'goods-flea' | 'goods-rails' | 'goods-books' | 'goods-plants' | 'goods-snacks' | 'shed' | 'shed-clothes' | 'shed-books'
  | 'goods-bread' | 'goods-nuts' | 'goods-olives' | 'goods-waffles' | 'goods-juice' | 'goods-spices' | 'goods-care' | 'goods-socks' | 'goods-phones' | 'goods-sausage' | 'goods-hotfood' | 'goods-wool' | 'goods-bags' | 'goods-jewels' | 'goods-coffee' | 'trailer' | 'roof-tent' | 'chalk-board'>, () => MarketMesh>> = {
  'stall-frame': frameModel, 'stall-table': tableModel, 'roof-plain': roofPlainModel, 'roof-striped': roofStripedModel, 'roof-parasol': parasolModel,
  'goods-produce': produceModel, 'goods-fabric': fabricModel, 'goods-fish': fishModel, 'goods-general': generalModel,
  'goods-cheese': cheeseModel, 'goods-flowers': flowersModel, van: vanModel, 'stall-bare': bareModel,
  'roof-open': roofOpenModel, 'roof-open-striped': roofOpenStripedModel, 'goods-rack': rackModel, 'goods-bolts': boltsModel,
  'roof-flat': flatRoofModel, 'stall-crates': cratesModel, 'flag-feather': featherFlagModel,
};
export const goodsPart = (k: GoodsKind): MarketPartId => `goods-${k}` as MarketPartId;
