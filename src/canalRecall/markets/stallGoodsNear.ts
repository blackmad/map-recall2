/**
 * Close-up stall goods (lane markets-always-20261222): what a rider sees from the aisle. Each model here stands in for
 * the plain `goods-*` part of stallKit.ts on the stalls near the rider (marketLayer.ts swaps them, NEAR_M), so a long
 * market pays for the detail on a few dozen stalls and draws plain blocks beyond. Pure: no three.js, no IO.
 *
 * Read off the market-day panoramas (Gemeente Amsterdam, CC BY 4.0): fruit heaped in slanted crates with price cards and
 * flowers in buckets on the ground before the counter (Ten Katestraat 2024-12-11), whole cheeses stacked on shelves
 * (Albert Cuyp 2021-04-23), rails packed with clothes and dresses hung from the canvas edge (Dappermarkt 2022-06-13).
 */
import { FABRIC_BRIGHT, MARKET_TONES, SLOT, STALL, Soup, roofZ, shadeOf, skirt, type MarketMesh, type MarketPartId } from './stallKit.js';

type V = [number, number, number];
const S = STALL, L = S.length / 2, T = MARKET_TONES, TOP = S.counterH;

/** Repeatable 0-1 jitter: the kit has no dice, every stall of a kind is the same mesh. */
const jit = (n: number): number => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

/** Upper half of a ball: a cap over a skirt of `n` faces (3n triangles); its lower half sits in the heap. */
function dome(b: Soup, x: number, y: number, z: number, r: number, hex: string, n = 5, squash = 1): void {
  const ring = (rr: number, zz: number, off: number): V[] => Array.from({ length: n }, (_, i) => { const a = (i + off) * 2 * Math.PI / n; return [x + rr * Math.cos(a), y + rr * Math.sin(a), zz]; });
  const low = ring(r, z, 0), high = ring(r * 0.66, z + r * 0.72 * squash, 0.5), top: V = [x, y, z + r * squash];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    b.tri(low[i], low[j], high[i], hex); b.tri(high[i], low[j], high[j], hex); b.tri(high[i], high[j], top, shadeOf(hex, 1.12));
  }
}
/** Octahedron: a blossom, a lemon, a bulb. */
function gem(b: Soup, x: number, y: number, z: number, r: number, hex: string, h = r): void {
  const e: V[] = [[x + r, y, z], [x, y + r, z], [x - r, y, z], [x, y - r, z]];
  for (let i = 0; i < 4; i++) { const p = e[i], q = e[(i + 1) % 4]; b.tri(p, q, [x, y, z + h], shadeOf(hex, 1.1)); b.tri(q, p, [x, y, z - h], shadeOf(hex, 0.8)); }
}
/** Upright prism of `n` sides, `r0` at the foot and `r1` at the rim. */
function drum(b: Soup, x: number, y: number, z0: number, z1: number, r0: number, r1: number, n: number, side: string, lid: string | null): void {
  const ring = (r: number, z: number): V[] => Array.from({ length: n }, (_, i) => { const a = (i + 0.5) * 2 * Math.PI / n; return [x + r * Math.cos(a), y + r * Math.sin(a), z]; });
  const lo = ring(r0, z0), hi = ring(r1, z1);
  for (let i = 0; i < n; i++) b.quad(lo[i], lo[(i + 1) % n], hi[(i + 1) % n], hi[i], side);
  if (lid) for (let i = 1; i < n - 1; i++) b.tri(hi[0], hi[i], hi[i + 1], lid);
}
/** A price card on a stick: white, with the chalk figure as a dark bar and a red one under it. */
function card(b: Soup, x: number, y: number, z: number, w = 0.15): void {
  const h = w * 0.72, z0 = z + 0.09, yy = y - 0.02;
  b.box(x - 0.006, y - 0.012, z - 0.04, x + 0.006, y, z0, T.crate, false);
  b.quad2([x - w / 2, yy, z0], [x + w / 2, yy, z0], [x + w / 2, yy - 0.03, z0 + h], [x - w / 2, yy - 0.03, z0 + h], T.white);
  const bar = (u0: number, u1: number, v0: number, v1: number, hex: string) => { const at = (u: number, v: number): V => [x - w / 2 + u * w, yy - 0.03 * v + 0.006, z0 + v * h]; b.quad(at(u1, v0), at(u0, v0), at(u0, v1), at(u1, v1), hex); };
  bar(0.2, 0.8, 0.5, 0.82, '#25282b'); bar(0.3, 0.7, 0.2, 0.34, '#c8342b');
}
/** An open crate, tilted toward the aisle: back edge `lift` higher than the front. Returns the bed's height at y. */
function crate(b: Soup, x0: number, x1: number, y0: number, y1: number, z: number, h: number, lift: number, hex: string): (y: number) => number {
  const zAt = (y: number): number => z + lift * (y1 - y) / (y1 - y0), dark = shadeOf(hex, 0.72);
  b.quad([x1, y1, z - 0.02], [x0, y1, z - 0.02], [x0, y1, z + h], [x1, y1, z + h], hex);
  b.quad([x1, y1 + 0.004, z + h * 0.42], [x0, y1 + 0.004, z + h * 0.42], [x0, y1 + 0.004, z + h * 0.56], [x1, y1 + 0.004, z + h * 0.56], dark);
  for (const [x, s] of [[x0, -1], [x1, 1]] as const) {
    const q: V[] = [[x, y0, zAt(y0) - 0.02], [x, y1, z - 0.02], [x, y1, z + h], [x, y0, zAt(y0) + h]];
    b.quad2(q[0], q[1], q[2], q[3], s > 0 ? hex : dark);
  }
  return y => zAt(y) + h * 0.62;
}

const FRUIT: readonly { hex: string; r: number; leaf?: boolean; long?: boolean }[] = [
  { hex: '#ee8a26', r: 0.068 }, { hex: '#d2352a', r: 0.06 }, { hex: '#f0cc3a', r: 0.056 }, { hex: '#7fb043', r: 0.066 }, { hex: '#4f9a45', r: 0.1, leaf: true },
  { hex: '#e2542f', r: 0.056 }, { hex: '#5b2f58', r: 0.062, long: true }, { hex: '#a9c94c', r: 0.066 }, { hex: '#f3b23c', r: 0.07 }, { hex: '#6aa84a', r: 0.09, leaf: true },
  { hex: '#b8283a', r: 0.064 }, { hex: '#e8743a', r: 0.05, long: true },
];

/** Fruit and vegetables: three tiers of tilted crates, each heaped in one kind, a card per column, a scale at the end. */
export function produceNear(): MarketMesh {
  const b = new Soup(), cols = 6, rows = 3, x0 = -L + 0.16, w = (S.length - 0.32) / cols, y1 = 0.12, dRow = 0.36;
  for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) {
    const kind = FRUIT[(i * 5 + r * 3 + (i >> 1)) % FRUIT.length], xa = x0 + i * w + 0.015, xb = xa + w - 0.03, yb = y1 - r * dRow, ya = yb - dRow + 0.02;
    const bed = crate(b, xa, xb, ya, yb, TOP + 0.03 + r * 0.17, 0.12, 0.09, (i + r) % 4 === 0 ? T.crateBright : T.crateLight);
    b.quad([xa, ya, bed(ya)], [xb, ya, bed(ya)], [xb, yb, bed(yb)], [xa, yb, bed(yb)], shadeOf(kind.hex, 0.62));
    const nx = kind.leaf ? 3 : 5, ny = kind.leaf ? 2 : 3;
    for (let v = 0; v < ny; v++) for (let u = 0; u < nx; u++) {
      const k = r * 97 + i * 31 + v * 7 + u, x = xa + (u + 0.5 + (v % 2 ? 0.18 : -0.12)) * (xb - xa) / nx, y = ya + (v + 0.5) * (yb - ya) / ny;
      const crown = 0.05 * (1 - ((u + 0.5) / nx * 2 - 1) ** 2), hex = shadeOf(kind.hex, 0.92 + jit(k) * 0.18);
      if (kind.long) gem(b, x, y, bed(y) + crown + 0.02, kind.r, hex, kind.r * 0.8);
      else dome(b, x, y, bed(y) + crown - 0.01, kind.r, hex, 5, kind.leaf ? 0.8 : 1);
    }
    if (r === 1 && i % 2 === 0 || r === 2 && i % 2 === 1) card(b, (xa + xb) / 2, yb - 0.02, bed(yb) + 0.06);
  }
  // Bananas and a hand scale hung from the front rail; crates of stock behind.
  for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) gem(b, -L + 0.5 + i * 0.2 + k * 0.035, -0.12, 1.86 - (k % 2) * 0.05, 0.03, '#f2cf3f', 0.12);
  drum(b, L - 0.45, -0.95, 1.36, 1.4, 0.16, 0.16, 8, T.steel, T.white);
  b.box(L - 0.6, -1.12, 1.16, L - 0.3, -0.86, 1.36, '#d8dcdc');
  for (let i = 0; i < 3; i++) b.box(-L + 0.3 + i * 0.62, -S.depth + 0.15, 0, -L + 0.86 + i * 0.62, -S.depth + 0.55, 0.3 + jit(i) * 0.6, i % 2 ? T.crateBright : T.crateLight);
  return b.done('goods-produce');
}

/** Whole cheeses: Goudas in yellow, red and black wax stacked on two shelves, cut wedges and small wheels in front. */
export function cheeseNear(): MarketMesh {
  const b = new Soup(), wax = ['#f0bd3c', '#e8a92f', '#c93a2c', '#f0bd3c', '#3a3230', '#efc65a'];
  // Stepped shelves behind the counter's front half.
  for (let s = 0; s < 2; s++) b.box(-L + 0.15, -0.95 + s * -0.32, TOP + 0.12 + s * 0.3, L - 0.15, -0.55 + s * -0.36, TOP + 0.16 + s * 0.3, T.crateLight, true, true);
  for (let s = 0; s < 2; s++) for (let i = 0; i < 9; i++) {
    const x = -L + 0.38 + i * 0.405, y = -0.75 - s * 0.36, z = TOP + 0.16 + s * 0.3, n = 1 + Math.floor(jit(i * 3 + s) * 2.4), hex = wax[(i * 2 + s * 3) % wax.length];
    for (let k = 0; k < n; k++) drum(b, x + (jit(i + k) - 0.5) * 0.02, y, z + k * 0.115, z + k * 0.115 + 0.11, 0.17, 0.17, 8, shadeOf(hex, k % 2 ? 0.94 : 1), shadeOf(hex, 1.12));
  }
  for (let i = 0; i < 10; i++) {
    const x = -L + 0.3 + i * 0.375, hex = i % 3 === 1 ? '#c93a2c' : '#f0bd3c';
    if (i % 2) { drum(b, x, -0.22, TOP, TOP + 0.09, 0.13, 0.13, 8, hex, '#f7dd86'); continue; }
    // A wedge: rind at the back, the pale cut faces to the aisle.
    const a: V = [x - 0.14, -0.36, TOP], c: V = [x + 0.14, -0.36, TOP], d: V = [x, -0.06, TOP], up = (p: V): V => [p[0], p[1], p[2] + 0.13];
    b.quad(c, d, up(d), up(c), '#f7dd86'); b.quad(d, a, up(a), up(d), '#f3d272'); b.quad(a, c, up(c), up(a), hex); b.tri(up(a), up(d), up(c), '#fae6a2'); b.tri(up(a), up(c), up(d), '#fae6a2');
    card(b, x, -0.02, TOP + 0.02, 0.13);
  }
  return b.done('goods-cheese');
}

const BLOOM = ['#e6456f', '#f4c531', '#f07a2c', '#a24fc0', '#fbf3e6', '#d42d42', '#f49ac0', '#6f7fe0'] as const;
/** Buckets of bunches in three steps: on the ground before the counter, on the counter, and on a rack behind. */
export function flowersNear(): MarketMesh {
  const b = new Soup();
  const bunch = (x: number, y: number, z: number, k: number, size: number): void => {
    const hex = BLOOM[k % BLOOM.length];
    drum(b, x, y, z, z + 0.24 * size, 0.1 * size, 0.135 * size, 6, k % 3 ? T.bucket : T.bucketPale, null);
    drum(b, x, y, z + 0.2 * size, z + 0.44 * size, 0.07 * size, 0.17 * size, 5, k % 2 ? '#4f8f45' : '#6aa84a', '#3f7a3c');
    for (let i = 0; i < 6; i++) { const a = i * 2 * Math.PI / 5, rr = i === 5 ? 0 : 0.125 * size; dome(b, x + rr * Math.cos(a), y + rr * Math.sin(a), z + (i === 5 ? 0.49 : 0.42 + jit(k * 7 + i) * 0.05) * size, 0.078 * size, shadeOf(hex, 0.94 + jit(k + i) * 0.16), 5, 1.25); }
  };
  for (let i = 0; i < 10; i++) bunch(-L + 0.22 + i * 0.395, 0.27, 0, i * 3 + 1, 1.1);
  for (let i = 0; i < 9; i++) bunch(-L + 0.35 + i * 0.41, -0.2, TOP, i * 5 + 2, 0.95);
  b.box(-L + 0.15, -0.95, TOP, L - 0.15, -0.5, TOP + 0.26, T.crateLight);
  for (let i = 0; i < 9; i++) bunch(-L + 0.3 + i * 0.42, -0.72, TOP + 0.26, i * 3, 1);
  for (let i = 0; i < 4; i++) card(b, -L + 0.75 + i * 0.85, 0.02, TOP + 0.12, 0.17);
  return b.done('goods-flowers');
}

/** Fish on ice: whole fish and salmon sides in rows, lemons and herbs between, the tray's white front. */
export function fishNear(): MarketMesh {
  const b = new Soup(), x0 = -L + 0.14, x1 = L - 0.14, y0 = -0.98, y1 = 0.06, z = (y: number) => TOP + 0.1 + 0.26 * (y1 - y) / (y1 - y0);
  b.box(x0, y0, TOP, x1, y1, TOP + 0.1, '#f2f5f5', false);
  b.quad([x0, y0, z(y0)], [x1, y0, z(y0)], [x1, y1, z(y1)], [x0, y1, z(y1)], '#dff0f5');
  b.quad([x1, y1 + 0.005, TOP + 0.02], [x0, y1 + 0.005, TOP + 0.02], [x0, y1 + 0.005, TOP + 0.05], [x1, y1 + 0.005, TOP + 0.05], '#2d6fb0');
  for (let i = 0; i < 60; i++) { const y = y0 + 0.04 + jit(i * 3) * (y1 - y0 - 0.08), x = x0 + 0.05 + jit(i * 5 + 1) * (x1 - x0 - 0.1); gem(b, x, y, z(y), 0.03, '#f6fbfc', 0.022); }
  const fish = (x: number, y: number, len: number, hex: string): void => {
    // Lies front to back, head to the aisle: back, belly, two tail fins.
    const zz = (yy: number, h: number) => z(yy) + h, h = 0.055, w = len * 0.17, head: V = [x, y + len / 2, zz(y + len / 2, 0.02)], tail: V = [x, y - len / 2, zz(y - len / 2, 0.02)];
    const ridge: V = [x, y + len * 0.1, zz(y, h)], le: V = [x - w, y + len * 0.08, zz(y, 0.01)], ri: V = [x + w, y + len * 0.08, zz(y, 0.01)];
    b.tri(head, ridge, ri, shadeOf(hex, 1.15)); b.tri(ri, ridge, tail, hex); b.tri(head, le, ridge, shadeOf(hex, 0.86)); b.tri(le, tail, ridge, shadeOf(hex, 0.78));
    b.tri([x, y - len * 0.42, zz(y - len / 2, 0.03)], [x - w, y - len * 0.64, zz(y - len / 2, 0.03)], [x + w, y - len * 0.64, zz(y - len / 2, 0.03)], shadeOf(hex, 0.7));
  };
  for (let i = 0; i < 15; i++) {
    const x = x0 + 0.17 + i * 0.246, group = Math.floor(i / 3);
    if (group % 2) { for (const y of [-0.72, -0.26]) { b.box(x - 0.09, y - 0.18, z(y) - 0.02, x + 0.09, y + 0.18, z(y) + 0.05, '#f08a62'); b.box(x - 0.012, y - 0.17, z(y) + 0.05, x + 0.012, y + 0.17, z(y) + 0.054, '#f8bfa2'); } }
    else { fish(x, -0.7, 0.42, group === 2 ? '#e0766a' : '#9fb4c0'); fish(x, -0.24, 0.4, group === 4 ? '#7f97a6' : '#b4c6cf'); }
    if (i % 3 === 2 && i < 14) for (const y of [-0.85, -0.5, -0.12]) { gem(b, x + 0.123, y, z(y) + 0.04, 0.042, '#f2d23c'); gem(b, x + 0.123, y + 0.12, z(y) + 0.02, 0.05, '#4f9a45', 0.04); }
  }
  for (let i = 0; i < 5; i++) card(b, x0 + 0.42 + i * 0.74, 0.03, TOP + 0.13, 0.16);
  return b.done('goods-fish');
}

/** One hanging garment seen from the front (facing the aisle): shoulders, sleeves, a flared or straight body. */
function dress(b: Soup, x: number, y: number, z: number, len: number, w: number, hex: string, trim: string | null): void {
  const at = (u: number, v: number): V => [x + u * w, y, z - v * len];
  b.quad2(at(-0.42, 1), at(0.42, 1), at(0.27, 0.42), at(-0.27, 0.42), hex);
  b.quad2(at(-0.27, 0.42), at(0.27, 0.42), at(0.32, 0.06), at(-0.32, 0.06), hex);
  b.quad2(at(-0.5, 0.3), at(-0.3, 0.26), at(-0.12, 0), at(-0.32, 0.05), shadeOf(hex, 0.86));
  b.quad2(at(0.3, 0.26), at(0.5, 0.3), at(0.32, 0.05), at(0.12, 0), shadeOf(hex, 0.86));
  b.quad2(at(-0.12, 0.08), at(0.12, 0.08), at(0.12, 0), at(-0.12, 0), shadeOf(hex, 0.7));
  if (trim) for (const v of [0.55, 0.78]) { const e = 0.27 + 0.15 * (v - 0.42) / 0.58; for (const o of [0.006, -0.006]) { const q: V[] = [[x - e * w, y + o, z - (v + 0.08) * len], [x + e * w, y + o, z - (v + 0.08) * len], [x + e * w, y + o, z - v * len], [x - e * w, y + o, z - v * len]]; if (o > 0) b.quad(q[1], q[0], q[3], q[2], trim); else b.quad(q[0], q[1], q[2], q[3], trim); } }
}
/** A rail packed with clothes edge-on: thin slabs of many colours and lengths. Runs along x (or y when `alongY`). */
function rail(b: Soup, a0: number, a1: number, c: number, z: number, n: number, seed: number, alongY = false): void {
  const put = (p0: number, q0: number, z0: number, p1: number, q1: number, z1: number, hex: string, top = true) => alongY ? b.box(q0, p0, z0, q1, p1, z1, hex, top) : b.box(p0, q0, z0, p1, q1, z1, hex, top);
  put(a0 - 0.05, c - 0.014, z, a1 + 0.05, c + 0.014, z + 0.028, T.steel);
  const w = (a1 - a0) / n;
  for (let i = 0; i < n; i++) {
    const hex = FABRIC_BRIGHT[Math.floor(jit(seed + i * 3) * FABRIC_BRIGHT.length)], drop = 0.62 + jit(seed + Math.floor(i / 4)) * 0.4 + jit(seed + i) * 0.07, d = 0.19 + jit(i + seed * 2) * 0.05;
    put(a0 + i * w + 0.006, c - d, z - drop, a0 + (i + 1) * w - 0.012, c + d, z - 0.05, shadeOf(hex, 0.92 + jit(i) * 0.16));
  }
}
/** Folded piles of T-shirts and scarves along the counter. */
function piles(b: Soup, x0: number, x1: number, n: number, seed: number): void {
  const w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) for (const [r, y] of [[0, -0.72], [1, -0.27]] as const) {
    const layers = 2 + Math.floor(jit(seed + i * 2 + r) * 3);
    for (let k = 0; k < layers; k++) { const o = (jit(i + k * 5 + r) - 0.5) * 0.03; b.box(x0 + i * w + 0.03 + o, y - 0.19, TOP + k * 0.055, x0 + (i + 1) * w - 0.03 + o, y + 0.19, TOP + k * 0.055 + 0.05, FABRIC_BRIGHT[Math.floor(jit(seed + i * 7 + k * 3 + r) * FABRIC_BRIGHT.length)]); }
  }
}
export function fabricNear(): MarketMesh {
  const b = new Soup();
  piles(b, -L + 0.15, L - 0.15, 8, 3);
  rail(b, -L + 0.2, L - 0.2, -1.55, 1.98, 30, 11);
  for (let i = 0; i < 5; i++) dress(b, -L + 0.55 + i * 0.73, 0.02, 2.06, 0.62 + (i % 2) * 0.12, 0.56, FABRIC_BRIGHT[(i * 4 + 1) % FABRIC_BRIGHT.length], i % 2 ? T.white : null);
  return b.done('goods-fabric');
}
export function rackNear(): MarketMesh {
  const b = new Soup();
  skirt(b);
  piles(b, -L + 0.65, L - 0.65, 6, 23);
  for (const [k, x] of [[0, -L + 0.24], [1, L - 0.24]] as const) rail(b, -1.35, 0.3, x, 1.85, 15, 31 + k * 9, true);
  rail(b, -L + 0.5, L - 0.5, -1.8, 2.0, 26, 47);
  for (let i = 0; i < 3; i++) dress(b, -0.95 + i * 0.95, 0.02, 2.06, 0.9, 0.62, FABRIC_BRIGHT[(i * 5 + 3) % FABRIC_BRIGHT.length], i === 1 ? null : '#f4d06a');
  return b.done('goods-rack');
}

/** Bolts of cloth: rolls laid front to back with their loose ends hung over the counter, more stood up behind. */
export function boltsNear(): MarketMesh {
  const b = new Soup(), n = 13, w = (S.length - 0.36) / n;
  skirt(b);
  const roll = (x: number, z: number, r: number, hex: string): void => {
    const m = 6, y0 = -0.95, y1 = 0.02, at = (i: number, y: number): V => { const a = i * 2 * Math.PI / m; return [x + r * Math.cos(a), y, z + r * Math.sin(a)]; };
    for (let i = 0; i < m; i++) { b.quad(at(i, y1), at(i, y0), at(i + 1, y0), at(i + 1, y1), shadeOf(hex, i < m / 2 ? 1.04 : 0.8)); b.tri([x, y1, z], at(i + 1, y1), at(i, y1), shadeOf(hex, i % 2 ? 1.25 : 0.72)); }
  };
  for (let i = 0; i < n; i++) {
    const hex = FABRIC_BRIGHT[(i * 5 + 2) % FABRIC_BRIGHT.length], x = -L + 0.18 + (i + 0.5) * w;
    roll(x, TOP + 0.12, 0.125, hex);
    if (i % 2 === 0 && i < n - 1) roll(x + w / 2, TOP + 0.34, 0.12, FABRIC_BRIGHT[(i * 3 + 7) % FABRIC_BRIGHT.length]);
    if (i % 3 === 1) b.quad2([x - 0.12, 0.09, TOP - 0.4], [x + 0.12, 0.09, TOP - 0.36], [x + 0.12, 0.06, TOP + 0.14], [x - 0.12, 0.06, TOP + 0.14], hex);
  }
  for (let i = 0; i < 16; i++) drum(b, -L + 0.3 + i * 0.225, -1.72 - (i % 2) * 0.16, 0, 1.25 + jit(i) * 0.4, 0.085, 0.085, 6, FABRIC_BRIGHT[(i * 5 + 1) % FABRIC_BRIGHT.length], T.white);
  return b.done('goods-bolts');
}

/** Bags, hats and household things: handbags hung in a row, hats stacked, trays of small bright goods in front. */
export function generalNear(): MarketMesh {
  const b = new Soup();
  b.box(-L + 0.1, 0.0, 2.2, L - 0.1, 0.025, 2.225, T.steel, true, true);
  for (let i = 0; i < 8; i++) {
    const x = -L + 0.4 + i * 0.46, hex = i % 3 === 1 ? SLOT : FABRIC_BRIGHT[(i * 5) % FABRIC_BRIGHT.length], z = 1.66 + (i % 2) * 0.07, w = 0.14, h = 0.22;
    for (const s of [-1, 1]) b.quad2([x + s * w * 0.7, 0.012, z + h], [x + s * (w * 0.7 - 0.02), 0.012, z + h], [x + s * 0.01, 0.012, 2.2], [x + s * 0.03, 0.012, 2.2], '#4a3a30');
    const f = (y: number): V[] => [[x - w * 1.15, y, z], [x + w * 1.15, y, z], [x + w * 0.85, y, z + h], [x - w * 0.85, y, z + h]], p = f(0.07), q = f(-0.04);
    b.quad(p[1], p[0], p[3], p[2], hex); b.quad(q[0], q[1], q[2], q[3], hex);
    for (let k = 0; k < 4; k++) b.quad(p[k], p[(k + 1) % 4], q[(k + 1) % 4], q[k], hex);
    b.box(x - 0.03, 0.07, z + h * 0.55, x + 0.03, 0.078, z + h * 0.75, '#e9c65a');
  }
  // Trays of small goods, nine to a tray.
  for (let i = 0; i < 6; i++) {
    const xa = -L + 0.15 + i * 0.62, xb = xa + 0.58, bed = crate(b, xa, xb, -0.5, 0.08, TOP, 0.07, 0.1, i % 2 ? T.white : T.crateLight);
    b.quad([xa, -0.5, bed(-0.5) - 0.03], [xb, -0.5, bed(-0.5) - 0.03], [xb, 0.08, bed(0.08) - 0.03], [xa, 0.08, bed(0.08) - 0.03], '#5b564f');
    for (let k = 0; k < 12; k++) { const x = xa + 0.08 + (k % 4) * 0.14, y = -0.4 + Math.floor(k / 4) * 0.18, hex = FABRIC_BRIGHT[Math.floor(jit(i * 13 + (i % 2 ? k : Math.floor(k / 4))) * FABRIC_BRIGHT.length)]; b.box(x - 0.055, y - 0.07, bed(y) - 0.03, x + 0.055, y + 0.07, bed(y) + 0.035 + jit(k + i) * 0.04, hex); }
    if (i % 2 === 0) card(b, xa + 0.29, 0.07, TOP + 0.09, 0.15);
  }
  // Hats, stacked by colour, on the back half.
  for (let i = 0; i < 7; i++) { const x = -L + 0.4 + i * 0.53, hex = ['#e8cf9a', '#c93a3a', '#2f5e9e', '#f2ede0', '#3d8a5a', '#e8cf9a', '#e58a34'][i], n = 1 + (i * 3) % 4; for (let k = 0; k < n; k++) { drum(b, x, -0.76, TOP + 0.02 + k * 0.05, TOP + 0.04 + k * 0.05, 0.21, 0.21, 8, shadeOf(hex, 0.85), hex); } dome(b, x, -0.76, TOP + 0.02 + n * 0.05, 0.12, hex, 7, 0.9); }
  return b.done('goods-general');
}

/**
 * What every trading stall near the rider carries (part `stall-dress`, no far model): a string of warm bulbs under the
 * canvas edge, a roll of paper bags and a chalk board of prices on the front post.
 */
export function dressNear(): MarketMesh {
  const b = new Soup(), y = 0.3, z = 2.02;
  for (let i = 0; i < 9; i++) gem(b, -L + 0.25 + i * 0.4375, y, z - (i % 2 ? 0.05 : 0), 0.036, '#ffe9a8', 0.05);
  for (let i = 0; i < 8; i++) { const xa = -L + 0.25 + i * 0.4375; b.quad2([xa, y, z + 0.05 - (i % 2 ? 0.05 : 0)], [xa + 0.4375, y, z + 0.05 - (i % 2 ? 0 : 0.05)], [xa + 0.4375, y, z + 0.06 - (i % 2 ? 0 : 0.05)], [xa, y, z + 0.06 - (i % 2 ? 0.05 : 0)], '#2b2d2f'); }
  b.box(L - 0.36, 0.03, 1.25, L - 0.06, 0.055, 1.72, '#6b4a30');
  b.quad([L - 0.085, 0.06, 1.28], [L - 0.335, 0.06, 1.28], [L - 0.335, 0.06, 1.69], [L - 0.085, 0.06, 1.69], '#23302b');
  for (let i = 0; i < 4; i++) b.quad([L - 0.12 - jit(i) * 0.05, 0.063, 1.35 + i * 0.08], [L - 0.3, 0.063, 1.35 + i * 0.08], [L - 0.3, 0.063, 1.38 + i * 0.08], [L - 0.12 - jit(i) * 0.05, 0.063, 1.38 + i * 0.08], i === 3 ? '#f2c84a' : '#e8ebe6');
  return b.done('stall-dress');
}

/** Detail that replaces (or, for `stall-dress`, joins) a part on the stalls near the rider. */
export const NEAR_MODELS: Readonly<Partial<Record<MarketPartId, () => MarketMesh>>> = {
  'goods-produce': produceNear, 'goods-cheese': cheeseNear, 'goods-flowers': flowersNear, 'goods-fish': fishNear, 'goods-fabric': fabricNear,
  'goods-rack': rackNear, 'goods-bolts': boltsNear, 'goods-general': generalNear, 'stall-dress': dressNear,
};
/** Triangle cap of one close-up part; a few dozen stalls draw them at once (marketLayer.ts NEAR_M). */
export const NEAR_TRI_CAP = 5000;
