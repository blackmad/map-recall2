// The shop props (lane shop-goods-20261116): low-poly builders in the kit's local frame (x along the wall, y out towards
// the street, z up, origin on the ground at the prop's centre). Each states its triangle cost (PROP_COST, tested), its
// footprint along the wall and its depth, so a layout can fit it and a budget can be read off the table.
import { hash01, K, Mesh, shade, type PropTri, type V3 } from './kit.js';
import { barberMirrorBarsOn } from './flags.js';
import { BIKE_RACK, BIKE_RACK_PERP, BIKE_RACK_PERP_TRIS, BIKE_RACK_TRIS, OMAFIETS_LOW, OMAFIETS_LOW_TRIS, OMAFIETS_PERP, OMAFIETS_PERP_TRIS, OMAFIETS_WINDOW, OMAFIETS_WINDOW_TRIS } from './bikeMeshes.generated.js';

/** Lane shop-bikes: frame colours of Dutch city bikes, a palette with weights (black dominates; matte navy, dark green,
 *  cream, burgundy; the occasional pastel). A rental fleet's bikes are recoloured from any of these. */
export const BIKE_PALETTE = [
  { hex: '#161616', w: 5 }, { hex: '#1f2a3d', w: 2.5 }, { hex: '#29402f', w: 2 }, { hex: '#d6cbae', w: 1.5 }, { hex: '#6b1e2a', w: 1.5 },
  { hex: '#3a3d40', w: 1 }, { hex: '#a9cfc6', w: 0.5 }, { hex: '#e4b9c2', w: 0.4 }, { hex: '#b8c8e0', w: 0.4 },
] as const;
export const BIKE_HEXES = BIKE_PALETTE.map(c => c.hex);
/** A frame colour from the palette for 0 <= u < 1. */
export function bikeHex(u: number): string {
  const total = BIKE_PALETTE.reduce((t, c) => t + c.w, 0);
  let pick = u * total;
  for (const c of BIKE_PALETTE) if ((pick -= c.w) < 0) return c.hex;
  return BIKE_PALETTE[0].hex;
}
const TYRE = '#141414', DARK = '#202020', STEEL = '#8d9396';

/** A bike side-on, rear axle at x = -L/2, front axle at +L/2: 8-sided tyres, a diamond or step-through frame, the
 *  fork, a rear carrier, saddle and a handlebar across. 2 x 16 + 7 x 2 + 4 + 2 + 2 = 54 tris. */
export function bike(frameHex: string, step = false): PropTri[] {
  const m = new Mesh(), R = 0.33, L = 1.08, x0 = -L / 2, t = 0.04, n: V3 = [0, 1, 0];
  const P = (x: number, z: number): V3 => [x0 + x, 0, z];
  m.ring(x0, R, 0, R - 0.025, 0.05, 8, TYRE);
  m.ring(x0 + L, R, 0, R - 0.025, 0.05, 8, TYRE);
  const bb = P(0.42, 0.3), seat = P(0.3, 0.88), head = P(0.92, 0.86), headLow = P(0.95, 0.68), rear = P(0, R), front = P(L, R);
  m.strip(bb, seat, t, frameHex, n);
  m.strip(step ? P(0.36, 0.42) : seat, step ? headLow : head, t, frameHex, n);
  m.strip(bb, headLow, t, frameHex, n);
  m.strip(rear, bb, t * 0.8, frameHex, n);
  m.strip(rear, seat, t * 0.8, frameHex, n);
  m.strip(headLow, front, t * 0.8, frameHex, n);
  m.strip(head, P(0.88, 1.0), t, DARK, n);
  // The saddle: its top and its side; the carrier over the rear wheel; the bar across, seen from above.
  m.box(x0 + 0.2, x0 + 0.42, -0.06, 0.06, 0.92, 0.97, DARK, { ends: false });
  m.strip(P(-0.08, 0.76), P(0.3, 0.8), 0.12, shade(frameHex, 0.8), [0, 0.3, 1]);
  m.strip([x0 + 0.86, -0.28, 1.02], [x0 + 0.86, 0.28, 1.02], 0.035, DARK, [0, 0, 1]);
  return m.tris;
}

const GROUP_HEX = { dark: '#222222', saddle: '#2e241c', tyre: '#141414', chrome: '#a9b0b4' } as const;
const fromFlat = (m: Mesh, flat: readonly number[], hex: string) => {
  for (let i = 0; i < flat.length; i += 9) m.tri([flat[i], flat[i + 1], flat[i + 2]], [flat[i + 3], flat[i + 4], flat[i + 5]], [flat[i + 6], flat[i + 7], flat[i + 8]], hex);
};

/** Lane shop-bikes: the player's omafiets baked low (bikeMeshes.generated.ts, scripts/shop-props/bake-shop-bikes.ts),
 *  side-on with its chain case to the street (+y), front wheel at -x; its frame and fork in `frameHex`, mudguards,
 *  carrier, chain case and bars dark, rims and stem chrome. `perp` (David 2026-11-16: "bikes should face perpendicular to
 *  the storefront") is parked nose to the wall, both flanks drawn, the faces turned to the wall culled; `shop` is side-on
 *  for a narrow pavement; `window` is the outline LOD for behind the glass. */
export function omafiets(frameHex: string, lod: 'perp' | 'shop' | 'window' = 'shop'): PropTri[] {
  const m = new Mesh(), src = lod === 'perp' ? OMAFIETS_PERP : lod === 'shop' ? OMAFIETS_LOW : OMAFIETS_WINDOW;
  fromFlat(m, src.frame, frameHex);
  for (const g of ['dark', 'saddle', 'tyre', 'chrome'] as const) fromFlat(m, src[g], GROUP_HEX[g]);
  return m.tris;
}

/** The baked omafiets's length (tyre to tyre, with its mudguards) and its bars' width across. */
export const OMAFIETS_SIZE = (() => {
  const all = Object.values(OMAFIETS_LOW).flatMap(a => [...a]), xs = all.filter((_, i) => i % 3 === 0), ys = all.filter((_, i) => i % 3 === 1);
  return { lengthM: Math.max(...xs) - Math.min(...xs), widthM: Math.max(...ys) - Math.min(...ys) };
})();

/** Lane shop-bikes: the street-furniture bike rack (models/street-furniture/bike-rack.glb), an inverted U across x. */
export function bikeRack(hex = STEEL, perp = false): PropTri[] {
  const m = new Mesh();
  fromFlat(m, perp ? BIKE_RACK_PERP : BIKE_RACK, hex);
  return m.tris;
}

/** A bakfiets: the rider's half of a bike behind a timber box over a small front wheel. 58 tris, 2.3 m long. */
export function bakfiets(boxHex: string, frameHex = '#1a1a1a'): PropTri[] {
  const m = new Mesh(), R = 0.33, r = 0.24, x0 = -1.0, n: V3 = [0, 1, 0], t = 0.04;
  const P = (x: number, z: number): V3 => [x0 + x, 0, z];
  m.ring(x0, R, 0, R - 0.025, 0.05, 8, TYRE);
  m.ring(x0 + 1.95, r, 0, r - 0.025, 0.05, 8, TYRE);
  const bb = P(0.42, 0.3), seat = P(0.3, 0.88), head = P(0.85, 0.95), low = P(1.05, 0.22);
  m.strip(bb, seat, t, frameHex, n); m.strip(P(0, R), bb, t * 0.8, frameHex, n); m.strip(P(0, R), seat, t * 0.8, frameHex, n);
  m.strip(bb, low, t, frameHex, n); m.strip(low, P(1.95, r), t, frameHex, n); m.strip(head, P(0.95, 0.45), t, DARK, n);
  // The box: its front and ends; inside, a darker floor seen over the rim.
  m.box(x0 + 1.05, x0 + 1.8, -0.32, 0.32, 0.22, 0.72, boxHex, { top: false });
  m.quad([x0 + 1.07, -0.3, 0.66], [x0 + 1.78, -0.3, 0.66], [x0 + 1.78, 0.3, 0.66], [x0 + 1.07, 0.3, 0.66], shade(boxHex, 0.55), [0, 0, 1]);
  m.box(x0 + 0.2, x0 + 0.42, -0.06, 0.06, 0.92, 0.97, DARK, { ends: false });
  m.strip([x0 + 0.85, -0.3, 1.0], [x0 + 0.85, 0.3, 1.0], 0.035, DARK, [0, 0, 1]);
  return m.tris;
}

/** A pavement bike rail along the wall: a tube on two posts, `w` long. 6 tris. */
export function rail(w: number): PropTri[] {
  const m = new Mesh();
  m.strip([-w / 2, 0, 0.55], [w / 2, 0, 0.55], 0.045, STEEL, [0, 1, 0]);
  for (const x of [-w / 2 + 0.05, w / 2 - 0.05]) m.strip([x, 0, 0], [x, 0, 0.55], 0.045, STEEL, [0, 1, 0]);
  return m.tris;
}

/** Produce by colour: a main and a second tone, and the bump height (bananas lie low, cabbages stand up). */
export const PRODUCE = {
  apples: { hex: '#b8232b', hex2: '#d8452f', h: 0.05 },
  oranges: { hex: '#ee8a1c', hex2: '#f2a23a', h: 0.05 },
  greens: { hex: '#4f8a2e', hex2: '#7cb342', h: 0.05 },
  bananas: { hex: '#f2d23a', hex2: '#d9c22e', h: 0.03 },
  purple: { hex: '#4e2350', hex2: '#6a2f6e', h: 0.04 },
  tomatoes: { hex: '#d8452f', hex2: '#c0392b', h: 0.04 },
  lemons: { hex: '#f4e04d', hex2: '#e8cf2a', h: 0.04 },
  potatoes: { hex: '#b8955f', hex2: '#a07f4c', h: 0.04 },
} as const;
export type Produce = keyof typeof PRODUCE;

/** A display crate 0.5 x 0.4 m filled with one produce: the crate's front and ends, a produce bed and six bumps, and
 *  (when `card`) a price card at its front edge. 6 + 2 + 24 + 2 = 34 tris (32 without a card). */
export function crate(produce: Produce, card = true, crateHex = '#8a6a44'): PropTri[] {
  const m = new Mesh(), p = PRODUCE[produce];
  m.box(-0.25, 0.25, -0.2, 0.2, 0, 0.16, crateHex, { top: false });
  m.quad([-0.24, -0.19, 0.13], [0.24, -0.19, 0.13], [0.24, 0.19, 0.13], [-0.24, 0.19, 0.13], shade(p.hex, 0.7), [0, 0, 1]);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
    const x = -0.24 + i * 0.16, y = -0.19 + j * 0.19;
    m.bump(x, x + 0.16, y, y + 0.19, 0.13, p.h + 0.015 * ((i + j) % 2), (i + j) % 2 ? p.hex2 : p.hex, p.hex);
  }
  if (card) m.quad([-0.07, 0.205, 0.12], [0.07, 0.205, 0.12], [0.07, 0.205, 0.22], [-0.07, 0.205, 0.22], '#f6f3ea', [0, 1, 0]);
  return m.tris;
}

export const BLOOMS = ['#e85a8c', '#f2c21b', '#f4efe2', '#c8262d', '#8a4fb0', '#f08a2a', '#f7a8c4', '#ffffff', '#d63a6a'] as const;
const LEAF = ['#3d6b35', '#4f7a3a', '#2f5a30'] as const;

/** A florist's stepped stand, `w` wide, three steps of zinc buckets of cut flowers: each step's front and top, each
 *  bucket a tapered zinc front, a stem mass and a two-colour bloom. 12 + 8 per bucket tris. */
export function bucketTier(w: number, seed: string): PropTri[] {
  const m = new Mesh(), per = Math.max(1, Math.floor(w / 0.27)), r = (k: string) => hash01(`${seed}:${k}`);
  for (let s = 0; s < 3; s++) {
    const y = 0.32 - s * 0.26, z = 0.22 + s * 0.24;
    m.box(-w / 2, w / 2, y - 0.26, y, 0, z, s % 2 ? '#5a4632' : '#6b5238', { ends: false });
    for (let k = 0; k < per; k++) {
      const x = -w / 2 + (k + 0.5) * (w / per) + (r(K(`x${s}${k}`, `${s}:${k}:x`)) - 0.5) * 0.04, yb = y - 0.1, h = 0.18 + r(K(`h${s}${k}`, `${s}:${k}:h`)) * 0.12;
      m.quad([x - 0.08, yb + 0.06, z], [x + 0.08, yb + 0.06, z], [x + 0.1, yb + 0.06, z + 0.24], [x - 0.1, yb + 0.06, z + 0.24], STEEL, [0, 1, 0]);
      m.quad([x - 0.07, yb + 0.05, z + 0.24], [x + 0.07, yb + 0.05, z + 0.24], [x + 0.1, yb + 0.05, z + 0.24 + h], [x - 0.1, yb + 0.05, z + 0.24 + h], LEAF[k % LEAF.length], [0, 1, 0]);
      const c1 = BLOOMS[Math.floor(r(K(`c${s}${k}`, `${s}:${k}:c`)) * BLOOMS.length)], c2 = r(K(`m${s}${k}`, `${s}:${k}:m`)) < 0.5 ? c1 : BLOOMS[Math.floor(r(K(`d${s}${k}`, `${s}:${k}:d`)) * BLOOMS.length)];
      m.bump(x - 0.13, x + 0.13, yb - 0.08, yb + 0.12, z + 0.2 + h, 0.1, c1, c2);
    }
  }
  return m.tris;
}

/** A potted plant: the pot's front and a leafy (or flowering) mass over it. 6 tris; `tall` adds a stem (8). */
export function plant(leafHex: string, potHex = '#a0522d', tall = false): PropTri[] {
  const m = new Mesh(), h = tall ? 0.55 : 0.25;
  m.quad([-0.1, 0.1, 0], [0.1, 0.1, 0], [0.12, 0.1, 0.2], [-0.12, 0.1, 0.2], potHex, [0, 1, 0]);
  if (tall) m.strip([0, 0.05, 0.2], [0, 0.05, h], 0.03, '#4a3a22', [0, 1, 0]);
  m.bump(-0.22, 0.22, -0.12, 0.18, tall ? h - 0.05 : 0.18, tall ? 0.2 : 0.14, leafHex, shade(leafHex, 1.15));
  return m.tris;
}

/** A barber's station seen from the street: a mirror on the back with its counter, and the chair before it, its back
 *  to the street (headrest, backrest, seat, arms, a chrome pedestal and footrest). 18 + 38 = 56 tris (50 with
 *  `?barberMirror=0`). */
export function barberStation(chairHex: string): PropTri[] {
  const m = new Mesh(), CHROME = '#a9b0b4';
  // Mirror and counter at the back (y -0.8).
  // The frame as four bars round the glass, in its plane (flags.ts barberMirrorBarsOn, feedback 91f17bb1/586ae05c): a
  // frame panel 1 cm behind the glass is 0.12 mm in the window relief and z-fought from the air.
  if (barberMirrorBarsOn()) {
    for (const [x0, x1, z0, z1] of [[-0.32, 0.32, 1.0, 1.05], [-0.32, 0.32, 1.8, 1.85], [-0.32, -0.27, 1.05, 1.8], [0.27, 0.32, 1.05, 1.8]]) m.quad([x0, -0.8, z0], [x1, -0.8, z0], [x1, -0.8, z1], [x0, -0.8, z1], '#2b2724', [0, 1, 0]);
    m.quad([-0.27, -0.8, 1.05], [0.27, -0.8, 1.05], [0.27, -0.8, 1.8], [-0.27, -0.8, 1.8], '#cfd9dd', [0, 1, 0]);
  } else {
    m.quad([-0.32, -0.8, 1.0], [0.32, -0.8, 1.0], [0.32, -0.8, 1.85], [-0.32, -0.8, 1.85], '#2b2724', [0, 1, 0]);
    m.quad([-0.27, -0.79, 1.05], [0.27, -0.79, 1.05], [0.27, -0.79, 1.8], [-0.27, -0.79, 1.8], '#cfd9dd', [0, 1, 0]);
  }
  m.box(-0.38, 0.38, -0.8, -0.55, 0.82, 0.88, '#e8e4dc', { ends: false });
  m.bump(0.1, 0.2, -0.75, -0.65, 0.88, 0.12, '#3a6ea5', '#d9302f');
  // The chair, back to the street.
  m.box(-0.08, 0.08, -0.08, 0.08, 0, 0.42, CHROME, { top: false });
  m.box(-0.26, 0.26, -0.26, 0.2, 0.42, 0.56, chairHex, {});
  m.box(-0.25, 0.25, 0.14, 0.24, 0.56, 1.12, chairHex, { back: true });
  m.box(-0.12, 0.12, 0.16, 0.22, 1.16, 1.32, shade(chairHex, 0.9), { ends: false });
  for (const x of [-0.29, 0.25]) m.box(x, x + 0.04, -0.22, 0.14, 0.62, 0.68, CHROME, { ends: false });
  m.strip([-0.16, -0.36, 0.18], [0.16, -0.36, 0.18], 0.06, CHROME, [0, 0, 1]);
  return m.tris;
}

/** A rounded crown (a low-poly dome): a hexagonal waist ring at 45 % of `h`, a narrower foot ring, an apex; only the
 *  faces turned to the street (+y) or up are drawn. 9-12 tris. */
function dome(m: Mesh, cx: number, cy: number, z: number, r: number, h: number, hex: string, hex2: string): void {
  const ring = (rr: number, zz: number, k: number): V3 => { const a = (k / 6) * Math.PI * 2 + Math.PI / 6; return [cx + rr * Math.cos(a), cy + rr * Math.sin(a), zz]; };
  const top: V3 = [cx, cy, z + h];
  for (let k = 0; k < 6; k++) {
    const a = (k + 0.5) / 6 * Math.PI * 2 + Math.PI / 6, ny = Math.sin(a);
    if (ny < -0.35) continue;
    const w0 = ring(r, z + h * 0.45, k), w1 = ring(r, z + h * 0.45, k + 1), f0 = ring(r * 0.55, z, k), f1 = ring(r * 0.55, z, k + 1);
    m.tri(w0, w1, top, k % 2 ? hex : hex2, [Math.cos(a), ny, 0.9]);
    m.quad(f0, f1, w1, w0, shade(k % 2 ? hex2 : hex, 0.85), [Math.cos(a), ny, -0.2]);
  }
}

/** Lane retail-pass round 3 (`?shopPass=1`; the single pyramid read as an umbrella): a potted plant with a full, rounded
 *  crown of two tones, a smaller second crown beside it, flowering ones with blooms on top (`bloomHex`), over a pot.
 *  4 + two domes (9-12 each) tris, at most 30 (32 `tall`, the crown lifted on a stem). */
export function plantFull(leafHex: string, potHex = '#a0522d', tall = false, bloomHex?: string): PropTri[] {
  const m = new Mesh(), z0 = tall ? 0.5 : 0.17;
  m.box(-0.11, 0.11, -0.1, 0.1, 0, 0.2, potHex, { ends: false });
  if (tall) m.strip([0, 0.04, 0.2], [0, 0.04, z0], 0.03, '#4a3a22', [0, 1, 0]);
  dome(m, -0.04, 0, z0, 0.22, 0.38, leafHex, shade(leafHex, 1.2));
  dome(m, 0.12, 0.06, z0 - 0.02, 0.13, 0.24, bloomHex ?? shade(leafHex, 0.85), bloomHex ? shade(bloomHex, 1.15) : leafHex);
  return m.tris;
}

/** Lane retail-pass (David 2026-11-16: the stations "read as small dark-red blocks at gallery size"): a styling station
 *  at the size a salon has it. At the back (y -0.8) a 0.8 x 1.25 m mirror in its frame, its glass pale and its lamp bar
 *  over it lit (what the photos show through dark salon glass: the lit mirrors), a shelf under it with three bottles; the
 *  chair before it, back to the street, as big as a real hydraulic chair (0.6 m seat, back to 1.12 m, headrest to
 *  1.3 m), on a chrome column and base. `frameHex` the mirror's frame, `shelfHex` the shelf. 78 tris. */
export function stylingStation(chairHex: string, frameHex = '#1a1a1a', shelfHex = '#ece8e0', bottles: readonly string[] = ['#2f6fb0', '#e8e2d2', '#c0392b']): PropTri[] {
  const m = new Mesh(), CHROME = '#a9b0b4', yb = -0.8;
  // Mirror: frame, glass (lit: it shows the lit room), lamp bar over it.
  // The frame as four bars round the glass, never a panel behind it: glass 1 cm before a frame panel z-fought into
  // hatched streaks at ride distance (blind round 2), and the relief squashes depth to nothing.
  for (const [x0, x1, z0, z1] of [[-0.4, 0.4, 0.8, 0.85], [-0.4, 0.4, 1.98, 2.05], [-0.4, -0.35, 0.85, 1.98], [0.35, 0.4, 0.85, 1.98]]) m.quad([x0, yb, z0], [x1, yb, z0], [x1, yb, z1], [x0, yb, z1], frameHex, [0, 1, 0]);
  m.quad([-0.35, yb, 0.85], [0.35, yb, 0.85], [0.35, yb, 1.98], [-0.35, yb, 1.98], '#c9d3d8', [0, 1, 0], true);
  m.quad([-0.3, yb, 2.06], [0.3, yb, 2.06], [0.3, yb, 2.12], [-0.3, yb, 2.12], '#ffe9b8', [0, 1, 0], true);
  // The shelf under it and three bottles on it.
  m.box(-0.42, 0.42, yb, yb + 0.2, 0.74, 0.8, shelfHex, { ends: false });
  bottles.forEach((hex, k) => m.bump(-0.3 + k * 0.12, -0.22 + k * 0.12, yb + 0.05, yb + 0.13, 0.8, 0.14 + 0.03 * (k % 2), hex, shade(hex, 1.15)));
  // The chair: base plate, column, seat, back, headrest on its stem, arms, footrest.
  m.quad([-0.28, -0.28, 0.02], [0.28, -0.28, 0.02], [0.28, 0.28, 0.02], [-0.28, 0.28, 0.02], shade(CHROME, 0.7), [0, 0, 1]);
  m.box(-0.07, 0.07, -0.07, 0.07, 0.02, 0.4, CHROME, { top: false });
  m.box(-0.3, 0.3, -0.3, 0.22, 0.4, 0.56, chairHex, {});
  m.box(-0.28, 0.28, 0.16, 0.28, 0.56, 1.08, chairHex, {});
  // The headrest sits on the back (a gap between them read as a monitor on a desk at gallery size).
  m.box(-0.17, 0.17, 0.17, 0.29, 1.08, 1.3, shade(chairHex, 1.12), {});
  for (const x of [-0.37, 0.3]) m.box(x, x + 0.07, -0.26, 0.18, 0.58, 0.7, chairHex, {});
  m.strip([-0.18, -0.38, 0.16], [0.18, -0.38, 0.16], 0.07, CHROME, [0, 0, 1]);
  return m.tris;
}

/** A backwash basin unit: the cabinet, the basin's dark bowl and a reclined seat before it. 24 tris. */
export function washBasin(): PropTri[] {
  const m = new Mesh();
  m.box(-0.3, 0.3, -0.2, 0.15, 0, 0.82, '#1f1f1f', {});
  m.quad([-0.22, -0.15, 0.83], [0.22, -0.15, 0.83], [0.22, 0.1, 0.83], [-0.22, 0.1, 0.83], '#e8e8e4', [0, 0, 1]);
  m.box(-0.28, 0.28, 0.15, 0.7, 0.35, 0.5, '#2a2a2a', {});
  m.box(-0.26, 0.26, 0.6, 0.72, 0.5, 0.95, '#2a2a2a', { top: false });
  return m.tris;
}

/** A shop counter with a till on it: 8 + 6 = 14 tris. */
export function counter(w: number, hex: string): PropTri[] {
  const m = new Mesh();
  m.box(-w / 2, w / 2, -0.3, 0.3, 0, 0.95, hex, {});
  m.box(w / 2 - 0.4, w / 2 - 0.12, -0.15, 0.1, 0.95, 1.15, '#2a2a2a', { ends: false });
  m.quad([w / 2 - 0.38, 0.105, 1.0], [w / 2 - 0.14, 0.105, 1.0], [w / 2 - 0.14, 0.105, 1.12], [w / 2 - 0.38, 0.105, 1.12], '#7fb2c8', [0, 1, 0]);
  return m.tris;
}

/** A shelf unit `w` wide against the back: two uprights, three shelves (front and top) and goods on each as bumps in the
 *  palette's colours, seeded. 4 + 12 + 4 per item tris. */
export function shelfUnit(w: number, palette: readonly string[], seed: string, frameHex = '#d9d4c8'): PropTri[] {
  const m = new Mesh(), r = (k: string) => hash01(`${seed}:${k}`), items = Math.max(1, Math.floor(w / 0.3));
  for (const x of [-w / 2, w / 2 - 0.04]) m.strip([x + 0.02, 0.2, 0], [x + 0.02, 0.2, 1.7], 0.04, frameHex, [0, 1, 0]);
  for (let s = 0; s < 3; s++) {
    const z = 0.45 + s * 0.45;
    m.box(-w / 2, w / 2, -0.15, 0.2, z - 0.03, z, frameHex, { ends: false });
    for (let k = 0; k < items; k++) {
      if (r(K(`e${s}${k}`, `${s}:${k}:e`)) < 0.12) continue; // a gap on the shelf
      const x = -w / 2 + (k + 0.15) * (w / items), c = palette[Math.floor(r(K(`c${s}${k}`, `${s}:${k}:c`)) * palette.length)];
      m.bump(x, x + (w / items) * 0.7, -0.1, 0.15, z, 0.12 + r(K(`h${s}${k}`, `${s}:${k}:h`)) * 0.12, c, shade(c, 1.2));
    }
  }
  return m.tris;
}

/** Muted canal-house postcards: a sky tone over a building hue (blues, ochres, brick reds, a green, a slate). */
const CARD_SKY = ['#bcd0e0', '#d9e2e8', '#e6dcc3', '#a9c1d6'] as const;
const CARD_HOUSE = ['#4f739c', '#36567f', '#7d9bb8', '#c79a3f', '#b9863a', '#a8452f', '#b5562f', '#6b8a5a', '#4a5560', '#8f3b34'] as const;
const SPIN_APOTHEM = 0.24, SPIN_TIERS = 5;
/** Faces of the octagonal drum that face the street (cos of the angle off +y above this); the rest are never seen. */
const spinFaces = (turn: number) => [0, 1, 2, 3, 4, 5, 6, 7].filter(k => Math.cos(turn + (k * Math.PI) / 4) > -0.2);

/** A pavement postcard spinner (David 2026-11-16: the flat card grid "looks bad"): an octagonal base plate, a pole
 *  about 1.65 m tall, an octagonal drum with five tiers of cards, each card a white border round a canal-house picture
 *  (sky over a building hue) leaning back a little at the top. `turn` is the drum's turn about its pole; only the faces
 *  towards the street are drawn: 22 tris (plate 8, pole 8, cap 8) + 32 per face (backing 2, five cards of 6). */export function postcardSpinner(r: (k: string) => number, turn = 0): PropTri[] {
  const m = new Mesh(), A = SPIN_APOTHEM, Rc = A / Math.cos(Math.PI / 8), steel = '#7d8387', dark = '#2c2f33';
  // Base plate (an octagon, seen from above) and the pole below the drum and above it.
  for (let k = 0; k < 8; k++) {
    const a0 = (k / 8) * Math.PI * 2, a1 = ((k + 1) / 8) * Math.PI * 2;
    m.tri([0, 0, 0.03], [0.3 * Math.sin(a0), 0.3 * Math.cos(a0), 0.03], [0.3 * Math.sin(a1), 0.3 * Math.cos(a1), 0.03], shade(steel, 0.9), [0, 0, 1]);
  }
  m.strip([0, 0, 0.03], [0, 0, 0.5], 0.04, steel, [0, 1, 0]); m.strip([0, 0, 0.03], [0, 0, 0.5], 0.04, steel, [1, 0, 0]);
  m.strip([0, 0, 1.58], [0, 0, 1.65], 0.04, steel, [0, 1, 0]); m.strip([0, 0, 1.58], [0, 0, 1.65], 0.04, steel, [1, 0, 0]);
  // The drum's cap: an octagon seen from above.
  const V = (k: number, z: number): V3 => { const a = turn + (k - 0.5) * (Math.PI / 4); return [Rc * Math.sin(a), Rc * Math.cos(a), z]; };
  for (let k = 0; k < 8; k++) m.tri([0, 0, 1.58], V(k, 1.58), V(k + 1, 1.58), shade(dark, 1.4), [0, 0, 1]);
  for (const k of spinFaces(turn)) {
    const phi = turn + (k * Math.PI) / 4, d: [number, number] = [Math.sin(phi), Math.cos(phi)], t: [number, number] = [Math.cos(phi), -Math.sin(phi)];
    const nrm: V3 = [d[0], d[1], 0.12];
    // The drum's face behind the cards.
    m.quad(V(k, 0.5), V(k + 1, 0.5), V(k + 1, 1.58), V(k, 1.58), dark, [d[0], d[1], 0]);
    for (let i = 0; i < SPIN_TIERS; i++) {
      const z0 = 0.56 + i * 0.2, h = 0.17, lean = 0.035, w = 0.17, wp = 0.145, hp = 0.12;
      // A point on the card plane: `u` along the face, `v` up the card (0..h), `o` out from the drum (bottom out, top back).
      const P = (u: number, v: number, o: number): V3 => {
        const rad = A + 0.03 + o - lean * (v / h);
        return [d[0] * rad + t[0] * u, d[1] * rad + t[1] * u, z0 + v];
      };
      m.quad(P(-w / 2, 0, 0), P(w / 2, 0, 0), P(w / 2, h, 0), P(-w / 2, h, 0), '#f4f1e8', nrm);
      const g = (a: string) => r(K(`${a}${k}:${i}`, `${k}:${i}:${a}`)), hv = CARD_HOUSE[Math.floor(g('h') * CARD_HOUSE.length)], sky = CARD_SKY[Math.floor(g('s') * CARD_SKY.length)];
      const vb = (h - hp) / 2, vm = vb + hp * 0.42;
      m.quad(P(-wp / 2, vb, 0.004), P(wp / 2, vb, 0.004), P(wp / 2, vm, 0.004), P(-wp / 2, vm, 0.004), hv, nrm);
      m.quad(P(-wp / 2, vm, 0.004), P(wp / 2, vm, 0.004), P(wp / 2, vb + hp, 0.004), P(-wp / 2, vb + hp, 0.004), sky, nrm);
    }
  }
  return m.tris;
}
/** Most the spinner costs (a turn that shows five faces); one showing four costs 32 less. */
export const POSTCARD_SPINNER_TRIS = 24 + 5 * 32;

/** Duck store 3D display: 2-tier shelving + front plinth with chunky low-poly 3D rubber ducks (bodies, heads, orange beaks). */
export function duckDisplay(w: number, seed: string): PropTri[] {
  const m = new Mesh(), r = (k: string) => hash01(`${seed}:${k}`), cols = ['#f6c915', '#f6c915', '#2a6fb0', '#e85a8c', '#222222'];
  const duck = (x: number, y: number, z: number, s: number, hex: string) => {
    m.box(x - 0.1 * s, x + 0.1 * s, y - 0.08 * s, y + 0.08 * s, z, z + 0.12 * s, hex, { ends: false });
    m.box(x - 0.06 * s, x + 0.06 * s, y - 0.05 * s, y + 0.06 * s, z + 0.12 * s, z + 0.21 * s, shade(hex, 1.06), { ends: false });
    m.quad([x + 0.06 * s, y - 0.025 * s, z + 0.14 * s], [x + 0.12 * s, y - 0.025 * s, z + 0.16 * s], [x + 0.12 * s, y + 0.025 * s, z + 0.16 * s], [x + 0.06 * s, y + 0.025 * s, z + 0.14 * s], '#e86a1c', [0, 1, 0]);
  };
  const n = Math.max(2, Math.floor(w / 0.42));
  for (let s = 0; s < 2; s++) {
    const z = 0.55 + s * 0.48;
    m.box(-w / 2, w / 2, -0.18, 0.16, z - 0.03, z, '#efe8dc', { ends: false });
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + (i + 0.5) * (w / n);
      duck(x, 0.02, z, 0.85, cols[Math.floor(r(`d${s}:${i}`) * cols.length)]);
    }
  }
  // Hero front plinth duck
  m.box(-w * 0.34, w * 0.34, 0.18, 0.46, 0, 0.28, '#d8ccb8', { ends: false });
  duck(0, 0.32, 0.28, 1.35, '#f6c915');
  return m.tris;
}

/** Cheese shop 3D oak rack stacked with golden/red/black wax Gouda & Edam wheels. */
export function cheeseRack(w: number, seed: string): PropTri[] {
  const m = new Mesh(), r = (k: string) => hash01(`${seed}:${k}`), wax = ['#f2c230', '#e0a21c', '#c8262d', '#5f8c3a', '#2c2a28'];
  const n = Math.max(2, Math.floor(w / 0.42));
  for (let s = 0; s < 3; s++) {
    const z = 0.36 + s * 0.45;
    m.box(-w / 2, w / 2, -0.2, 0.2, z - 0.04, z, '#6b4728', { ends: false });
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + (i + 0.5) * (w / n), c = wax[Math.floor(r(`w${s}:${i}`) * wax.length)];
      m.box(x - 0.15, x + 0.15, -0.14, 0.14, z, z + 0.14, c, { ends: false });
    }
  }
  return m.tris;
}

/** Doner / snackbar 3D vertical grill + roasted meat spit + stainless bain-marie counter with colourful trays. */
export function donerSpit(): PropTri[] {
  const m = new Mesh();
  // Stainless counter + 3 colourful salad/sauce trays
  m.box(-0.62, 0.62, 0.02, 0.42, 0, 0.72, '#8a8f94', { ends: false });
  m.box(-0.64, 0.64, 0, 0.44, 0.72, 0.76, '#bcc2c6', { ends: false });
  const trays = ['#c83e28', '#4c8a38', '#e8a832'];
  for (let i = 0; i < 3; i++) m.box(-0.48 + i * 0.36, -0.22 + i * 0.36, 0.08, 0.36, 0.76, 0.84, trays[i], { ends: false });
  // Vertical grill housing + roasted meat cone on chrome spit
  m.box(-0.46, -0.02, -0.34, -0.04, 0.64, 1.56, '#2c2e30', { ends: false });
  m.box(-0.36, -0.12, -0.18, 0.04, 0.82, 1.44, '#8e4c24', { ends: false });
  m.strip([-0.24, 0.06, 0.76], [-0.24, 0.06, 1.54], 0.025, '#c8ced2', [0, 1, 0]);
  // Lit menu board beside grill
  m.quad([0.08, -0.3, 1.05], [0.58, -0.3, 1.05], [0.58, -0.3, 1.48], [0.08, -0.3, 1.48], '#ffe6a8', [0, 1, 0], true);
  return m.tris;
}

/** Bakery / gelato 3D vitrine counter with 3D loaves & colourful pastry/gelato tubs (varied counter & pastry moods per pand). */
export function bakeryVitrine(w: number, seed: string): PropTri[] {
  const m = new Mesh(), r = (k: string) => hash01(`${seed}:${k}`), crust = ['#c48238', '#9e5c24', '#dca04e'];
  const bases = ['#e6dcc8', '#6e4a2c', '#243a2a', '#6e1e26'] as const;
  const shelves = ['#7c5230', '#5a381e', '#c8a46c', '#3a2c24'] as const;
  const tubs = ['#f2d8b8', '#e890aa', '#6e3a20', '#f6e690', '#8cc870', '#e87848'];
  const mi = Math.floor(r('mood') * bases.length);
  // Back loaf shelf
  m.box(-w / 2, w / 2, -0.22, 0.06, 1.08, 1.12, shelves[mi], { ends: false });
  const n = Math.max(2, Math.floor(w / 0.36));
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (i + 0.5) * (w / n);
    m.bump(x - 0.12, x + 0.12, -0.16, 0.04, 1.12, 0.12 + r(`lh${i}`) * 0.05, crust[Math.floor(r(`l${i}`) * crust.length)], '#dca04e');
  }
  // Front vitrine counter with pastries/gelato
  m.box(-w / 2, w / 2, 0.08, 0.44, 0, 0.62, bases[mi], { ends: false });
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (i + 0.5) * (w / n), c = tubs[Math.floor(r(`p${i}`) * tubs.length)];
    m.box(x - 0.11, x + 0.11, 0.14, 0.38, 0.62, 0.72 + r(`ph${i}`) * 0.05, c, { ends: false });
  }
  return m.tris;
}

/** Bookshop 3D bookcase packed with varied-height colourful book blocks (varied wood/painted shelf finish & spine moods per pand). */
export function bookcase(w: number, seed: string): PropTri[] {
  const m = new Mesh(), r = (k: string) => hash01(`${seed}:${k}`);
  const frames = ['#5a3c22', '#3a2014', '#1f3828', '#263c58', '#8a643c'] as const;
  const palettes = [
    ['#8a2a24', '#284a6e', '#c8a23c', '#3a6a44', '#6e3a68', '#d8ceb8'],
    ['#d84838', '#f2be28', '#2c78b8', '#4ca058', '#f2ece0', '#323842'],
    ['#5c3c24', '#8c5838', '#c8a878', '#3c5244', '#7c2c24', '#e6dcc8'],
  ] as const;
  const frameHex = frames[Math.floor(r('frame') * frames.length)];
  const spines = palettes[Math.floor(r('pal') * palettes.length)];
  const n = Math.max(3, Math.floor(w / 0.24));
  for (let s = 0; s < 3; s++) {
    const z = 0.36 + s * 0.44;
    m.box(-w / 2, w / 2, -0.18, 0.14, z - 0.03, z, frameHex, { ends: false });
    for (let i = 0; i < n; i++) {
      if (r(`gap${s}:${i}`) < 0.1) continue;
      const x = -w / 2 + (i + 0.5) * (w / n), h = 0.19 + r(`bh${s}:${i}`) * 0.12;
      m.box(x - 0.09, x + 0.09, -0.12, 0.12, z, z + h, spines[Math.floor(r(`bc${s}:${i}`) * spines.length)], { ends: false });
    }
  }
  return m.tris;
}

/** Supermarket / drugstore 3D stocked grocery gondola with brand-coloured header valance, yellow price strips, and colourful packs. */
export function gondolaAisle(w: number, accentHex: string, seed: string): PropTri[] {
  const m = new Mesh(), r = (k: string) => hash01(`${seed}:${k}`), packs = ['#d03828', '#1f6bb0', '#3f8c46', '#eab224', '#f0ece2', '#8a4898', '#e67222'];
  // Brand-coloured header valance
  m.box(-w / 2, w / 2, -0.2, 0.18, 1.56, 1.74, accentHex, { ends: false });
  const n = Math.max(3, Math.floor(w / 0.28));
  for (let s = 0; s < 3; s++) {
    const z = 0.36 + s * 0.38;
    m.box(-w / 2, w / 2, -0.2, 0.18, z - 0.03, z, '#ebe7df', { ends: false });
    m.quad([-w / 2, 0.185, z - 0.03], [w / 2, 0.185, z - 0.03], [w / 2, 0.185, z], [-w / 2, 0.185, z], '#f4c830', [0, 1, 0]);
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + (i + 0.5) * (w / n), h = 0.18 + r(`gh${s}:${i}`) * 0.08;
      m.box(x - 0.1, x + 0.1, -0.14, 0.14, z, z + h, packs[Math.floor(r(`gc${s}:${i}`) * packs.length)], { ends: false });
    }
  }
  return m.tris;
}

/** Café / bar 3D bistro table with glowing table lamp + two side chairs (deterministically varied wood/marble/chair tones per pand). */
export function cafeTable(seed = 'ct'): PropTri[] {
  const m = new Mesh(), r = (k: string) => hash01(`${seed}:${k}`);
  const moods = [
    { top: '#6e4a2c', chair: '#3a2416', lamp: '#ffd480' }, // Classic Dutch brown café
    { top: '#f2eee6', chair: '#c8a46c', lamp: '#ffe4b0' }, // Parisian marble & rattan
    { top: '#d8bc90', chair: '#3a5a44', lamp: '#fff0c8' }, // Nordic birch & sage
    { top: '#4a2e1c', chair: '#7a2824', lamp: '#ffc468' }, // Warm bistro walnut & burgundy
  ] as const;
  const md = moods[Math.floor(r('mood') * moods.length)];
  m.box(-0.34, 0.34, -0.34, 0.34, 0.72, 0.76, md.top, { ends: false });
  m.box(-0.04, 0.04, -0.04, 0.04, 0, 0.72, '#1e1c1a', { ends: false });
  m.box(-0.07, 0.07, -0.07, 0.07, 0.76, 0.94, md.lamp, { ends: false });
  m.quad([-0.07, 0.071, 0.76], [0.07, 0.071, 0.76], [0.07, 0.071, 0.94], [-0.07, 0.071, 0.94], md.lamp, [0, 1, 0], true);
  for (const sx of [-0.52, 0.52]) {
    m.box(sx - 0.16, sx + 0.16, -0.16, 0.16, 0.42, 0.47, md.chair, { ends: false });
    m.box(sx - 0.16, sx + 0.16, sx < 0 ? -0.16 : 0.12, sx < 0 ? -0.12 : 0.16, 0.47, 0.84, md.chair, { ends: false });
  }
  return m.tris;
}

/** Boutique / clothing 3D garment rail with hanging colourful coats & dresses (5 curated Amsterdam fashion moods + varied rail finishes & hem lengths). */
export function garmentRack(w: number, seed: string): PropTri[] {
  const m = new Mesh(), r = (k: string) => hash01(`${seed}:${k}`);
  const moods = [
    { rail: '#c8a248', cloth: ['#2c3442', '#9a3c36', '#c8b496', '#3a5244', '#524842', '#c88a48'] }, // Warm Linen & Terracotta
    { rail: '#202024', cloth: ['#1c1e22', '#e8e4dc', '#7c7872', '#2c323c', '#c8b8a0', '#424448'] }, // Minimalist Monochrome
    { rail: '#282a2e', cloth: ['#244674', '#3a6498', '#1c2c46', '#b8864c', '#d8cdb8', '#7a3a2c'] }, // Raw Indigo Denim & Tan
    { rail: '#d4ae52', cloth: ['#d46a88', '#7c2a44', '#f0dcd8', '#3a2834', '#c89a68', '#a84862'] }, // Blush & Velvet
    { rail: '#3a4a3e', cloth: ['#d89828', '#2e6e5c', '#b84428', '#4a3868', '#c8b278', '#3a5c3a'] }, // Eclectic Vintage
  ] as const;
  const md = moods[Math.floor(r('mood') * moods.length)];
  m.strip([-w / 2, 0, 1.48], [w / 2, 0, 1.48], 0.035, md.rail, [0, 1, 0]);
  for (const x of [-w / 2, w / 2]) m.strip([x, 0, 0], [x, 0, 1.48], 0.035, md.rail, [0, 1, 0]);
  const n = Math.max(2, Math.floor((w - 0.2) / 0.26));
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + 0.1 + (i + 0.5) * ((w - 0.2) / n);
    const zBot = 0.52 + r(`hl${i}`) * 0.3;
    m.box(x - 0.09, x + 0.09, -0.08, 0.08, zBot, 1.44, md.cloth[Math.floor(r(`cl${i}`) * md.cloth.length)], { ends: false });
  }
  return m.tris;
}

/** HEMA Bakkerij 3D vitrine with red brand trim and iconic pink-glazed Tompouce pastries. */
export function hemaVitrine(w: number): PropTri[] {
  const m = new Mesh();
  m.box(-w / 2, w / 2, -0.18, 0.22, 0, 0.64, '#f6f4f0', { ends: false });
  m.box(-w / 2, w / 2, -0.2, 0.24, 0.64, 0.72, '#e01e26', { ends: false });
  const n = Math.max(2, Math.floor(w / 0.36));
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (i + 0.5) * (w / n);
    m.box(x - 0.1, x + 0.1, -0.06, 0.14, 0.72, 0.81, '#f4e4b4', { ends: false });
    m.box(x - 0.1, x + 0.1, -0.06, 0.14, 0.81, 0.84, '#f498b4', { ends: false });
  }
  return m.tris;
}

/** FEBO 3D glowing automatiek snack wall above blonde-oak lower counter. */
export function feboAutomatiek(w: number): PropTri[] {
  const m = new Mesh();
  m.box(-w / 2, w / 2, -0.24, 0.14, 0, 0.72, '#d8bc90', { ends: false });
  m.box(-w / 2, w / 2, -0.26, -0.04, 0.72, 1.76, '#c8ced4', { ends: false });
  const cols = Math.max(3, Math.floor(w / 0.36));
  for (let r = 0; r < 3; r++) {
    const z = 0.82 + r * 0.3;
    for (let i = 0; i < cols; i++) {
      const x = -w / 2 + (i + 0.5) * (w / cols);
      m.quad([x - 0.12, -0.03, z], [x + 0.12, -0.03, z], [x + 0.12, -0.03, z + 0.2], [x - 0.12, -0.03, z + 0.2], '#ffe498', [0, 1, 0], true);
      m.box(x - 0.08, x + 0.08, -0.02, 0.05, z + 0.03, z + 0.11, i % 2 === 0 ? '#c47a2c' : '#a85e24', { ends: false });
    }
  }
  return m.tris;
}

/** Wok to Walk 3D electric magenta & black wok counter with glowing flames & takeaway noodle boxes. */
export function wokBar(w: number): PropTri[] {
  const m = new Mesh();
  m.box(-w / 2, w / 2, -0.22, 0.24, 0, 0.72, '#1c1a1e', { ends: false });
  m.box(-w / 2, w / 2, -0.23, 0.25, 0.1, 0.24, '#e01868', { ends: false });
  m.box(-w / 2, w / 2, -0.24, 0.26, 0.72, 0.77, '#c8ced4', { ends: false });
  for (const wx of [-w * 0.24, w * 0.04]) {
    m.box(wx - 0.16, wx + 0.16, -0.1, 0.14, 0.77, 0.86, '#1c1a1e', { ends: false });
    m.box(wx - 0.08, wx + 0.08, -0.04, 0.08, 0.86, 0.96, '#ff6818', { ends: false });
    m.quad([wx - 0.08, 0.081, 0.86], [wx + 0.08, 0.081, 0.86], [wx + 0.08, 0.081, 0.96], [wx - 0.08, 0.081, 0.96], '#ff6818', [0, 1, 0], true);
  }
  for (let b = 0; b < 2; b++) {
    m.box(w * 0.28, w * 0.42, -0.06, 0.1, 0.77 + b * 0.16, 0.91 + b * 0.16, '#f6f4f0', { ends: false });
    m.box(w * 0.28, w * 0.42, -0.06, 0.1, 0.81 + b * 0.16, 0.86 + b * 0.16, '#e01868', { ends: false });
  }
  return m.tris;
}

/** Rituals / Luxury Cosmetics 3D amber-backlit flacon shelves & dark slate water-island sink. */
export function ritualsSanctuary(w: number, seed: string): PropTri[] {
  const m = new Mesh(), r = (k: string) => hash01(`${seed}:${k}`), cols = ['#d8a848', '#a8384c', '#2e5842', '#e8d8bc', '#9c6028'];
  m.quad([-w / 2, -0.22, 0.35], [w / 2, -0.22, 0.35], [w / 2, -0.22, 1.65], [-w / 2, -0.22, 1.65], '#8a5a24', [0, 1, 0], true);
  const n = Math.max(3, Math.floor(w / 0.28));
  for (let s = 0; s < 3; s++) {
    const z = 0.4 + s * 0.4;
    m.box(-w / 2, w / 2, -0.2, 0.08, z - 0.03, z, '#201c1a', { ends: false });
    for (let i = 0; i < n; i++) m.box(-w / 2 + (i + 0.3) * (w / n), -w / 2 + (i + 0.7) * (w / n), -0.1, 0.05, z, z + 0.18, cols[Math.floor(r(`f${s}:${i}`) * cols.length)], { ends: false });
  }
  m.box(-w * 0.38, w * 0.28, 0.14, 0.46, 0, 0.68, '#343230', { ends: false });
  m.box(-w * 0.16, w * 0.06, 0.2, 0.4, 0.68, 0.8, '#22201e', { ends: false });
  return m.tris;
}

/** Pizzeria 3D domed oven with glowing fire + stacked pizza boxes. */
export function pizzaOven(w: number, accentHex: string): PropTri[] {
  const m = new Mesh();
  m.box(-w * 0.46, w * 0.06, -0.22, 0.26, 0, 0.72, '#6e3624', { ends: false });
  m.box(-w * 0.42, w * 0.02, -0.18, 0.2, 0.72, 1.24, '#a64e34', { ends: false });
  m.quad([-w * 0.3, 0.21, 0.78], [-w * 0.1, 0.21, 0.78], [-w * 0.1, 0.21, 1.02], [-w * 0.3, 0.21, 1.02], '#ff7218', [0, 1, 0], true);
  for (let i = 0; i < 5; i++) m.box(w * 0.14, w * 0.44, -0.06, 0.24, 0.74 + i * 0.055, 0.79 + i * 0.055, i % 2 === 0 ? '#f4f0e8' : accentHex, { ends: false });
  return m.tris;
}

/** Fast-food / Telecom 3D counter + glowing menu/promo screen & standing self-order kiosk. */
export function fastFoodKiosks(w: number, accentHex: string): PropTri[] {
  const m = new Mesh();
  m.box(-w / 2, w / 2, -0.2, 0.18, 0, 0.74, '#222428', { ends: false });
  m.box(-w / 2, w / 2, -0.21, 0.19, 0.1, 0.24, accentHex, { ends: false });
  m.quad([-w * 0.42, -0.18, 1.15], [w * 0.42, -0.18, 1.15], [w * 0.42, -0.18, 1.68], [-w * 0.42, -0.18, 1.68], '#ffe4a8', [0, 1, 0], true);
  for (const kx of [-w * 0.28, w * 0.28]) {
    m.box(kx - 0.16, kx + 0.16, 0.22, 0.36, 0, 1.24, '#1c2026', { ends: false });
    m.quad([kx - 0.12, 0.37, 0.64], [kx + 0.12, 0.37, 0.64], [kx + 0.12, 0.37, 1.12], [kx - 0.12, 0.37, 1.12], '#78c8f8', [0, 1, 0], true);
  }
  return m.tris;
}

/** Pharmacy 3D glowing green/blue cross + OTC shelves & oak consultation counter. */
export function pharmacyCross(w: number, accentHex: string): PropTri[] {
  const m = new Mesh();
  m.box(-w / 2, w / 2, -0.22, 0.06, 0.36, 1.48, '#f2f4f2', { ends: false });
  m.quad([-0.18, 0.07, 1.16], [0.18, 0.07, 1.16], [0.18, 0.07, 1.28], [-0.18, 0.07, 1.28], accentHex, [0, 1, 0], true);
  m.quad([-0.06, 0.07, 1.04], [0.06, 0.07, 1.04], [0.06, 0.07, 1.4], [-0.06, 0.07, 1.4], accentHex, [0, 1, 0], true);
  m.box(-w * 0.42, w * 0.42, 0.12, 0.44, 0, 0.78, '#9c7c56', { ends: false });
  return m.tris;
}

/** Hardware / Bouwmarkt 3D vertical lumber planks + stacked white 10L paint buckets. */
export function hardwareRack(w: number): PropTri[] {
  const m = new Mesh();
  m.box(-w / 2, w / 2, -0.2, 0.16, 1.54, 1.72, '#1e4c8a', { ends: false });
  for (let i = 0; i < 4; i++) {
    const x = -w * 0.42 + i * 0.14;
    m.box(x, x + 0.08, -0.1, 0.06, 0, 1.48, i % 2 === 0 ? '#d2ae78' : '#be945c', { ends: false });
  }
  for (let i = 0; i < 3; i++) {
    const x = w * 0.06 + i * 0.24;
    m.box(x - 0.09, x + 0.09, -0.06, 0.14, 0, 0.48, '#f4f2ee', { ends: false });
    m.box(x - 0.095, x + 0.095, -0.065, 0.145, 0.2, 0.34, i % 2 === 0 ? '#e86418' : '#1e4c8a', { ends: false });
  }
  return m.tris;
}

/** Bistro / Bruin Café 3D banquette or panelled mahogany bar with brass footrail & lit candles. */
export function bistroBooth(w: number, seed: string): PropTri[] {
  const m = new Mesh(), r = (k: string) => hash01(`${seed}:${k}`);
  const bench = ['#8c3830', '#3a5a44', '#b87a24', '#2c3c58'][Math.floor(r('b') * 4)];
  m.box(-w / 2, w / 2, -0.24, 0.12, 0, 0.44, bench, { ends: false });
  m.box(-w / 2, w / 2, -0.24, -0.08, 0.44, 0.88, bench, { ends: false });
  for (const tx of [-w * 0.26, w * 0.26]) {
    m.box(tx - 0.24, tx + 0.24, 0.14, 0.46, 0.68, 0.74, '#f6f2ea', { ends: false });
    m.box(tx - 0.04, tx + 0.04, 0.26, 0.34, 0, 0.68, '#22201e', { ends: false });
    m.box(tx - 0.04, tx + 0.04, 0.26, 0.34, 0.74, 0.88, '#ffd480', { ends: false });
    m.quad([tx - 0.04, 0.341, 0.74], [tx + 0.04, 0.341, 0.74], [tx + 0.04, 0.341, 0.88], [tx - 0.04, 0.341, 0.88], '#ffd480', [0, 1, 0], true);
  }
  return m.tris;
}

/** Classic Amsterdam wall-hugging wooden slat café bench (gevelbankje): 1.15 m wide, 0.36 m deep, 0.78 m tall. 32 tris. */
export function cafeBench(woodHex = '#6e4c2e', ironHex = '#222426'): PropTri[] {
  const m = new Mesh();
  // Cast-iron side legs/armrest frames
  for (const x of [-0.52, 0.52]) {
    m.box(x - 0.03, x + 0.03, -0.16, 0.16, 0, 0.44, ironHex);
    m.box(x - 0.025, x + 0.025, -0.16, -0.1, 0.44, 0.78, ironHex);
  }
  // Wooden seat slab and backrest slat
  m.box(-0.56, 0.56, -0.15, 0.17, 0.41, 0.46, woodHex);
  m.box(-0.56, 0.56, -0.15, -0.1, 0.58, 0.76, shade(woodHex, 0.92));
  return m.tris;
}

/** Doorway planter box: tapered architectural pot with collar rim, woody stem, and sculpted multi-tone boxwood/olive
 *  topiary crown with secondary side cluster. 6 + 8 + 4 + 15 + 3 = 36 tris. */
export function planterBox(potHex = '#383432', leafHex = '#3d6636'): PropTri[] {
  const m = new Mesh();
  // Tapered pot body (front + both sides; back faces the wall) and projecting collar rim.
  m.quad([-0.115, 0.105, 0], [0.115, 0.105, 0], [0.155, 0.145, 0.33], [-0.155, 0.145, 0.33], potHex, [0, 1, -0.12]);
  m.quad([-0.115, -0.105, 0], [-0.115, 0.105, 0], [-0.155, 0.145, 0.33], [-0.155, -0.145, 0.33], shade(potHex, 0.84), [-1, 0, -0.12]);
  m.quad([0.115, 0.105, 0], [0.115, -0.105, 0], [0.155, -0.145, 0.33], [0.155, 0.145, 0.33], shade(potHex, 0.84), [1, 0, -0.12]);
  m.box(-0.175, 0.175, -0.165, 0.165, 0.33, 0.39, shade(potHex, 1.14));
  // Crossed woody stem rising from the pot into the crown.
  m.strip([0, 0, 0.39], [0, 0, 0.56], 0.044, '#5a3f28', [0, 1, 0]);
  m.strip([0, 0, 0.39], [0, 0, 0.56], 0.044, '#47301d', [1, 0, 0]);
  // Sculpted 3-tier faceted boxwood/olive crown across a 220° street-facing arc (3 sectors x 5 tris = 15 tris).
  const a0 = -Math.PI / 9, da = (Math.PI + (2 * Math.PI) / 9) / 3;
  const pt = (r: number, z: number, k: number): V3 => {
    const a = a0 + k * da;
    return [r * Math.cos(a), r * Math.sin(a), z];
  };
  const apex: V3 = [0, 0.02, 0.86];
  const darkG = shade(leafHex, 0.8), midG = leafHex, lightG = shade(leafHex, 1.18), tipG = shade(leafHex, 1.24);
  for (let k = 0; k < 3; k++) {
    const mid = a0 + (k + 0.5) * da, nx = Math.cos(mid), ny = Math.sin(mid);
    const b0 = pt(0.105, 0.49, k), b1 = pt(0.105, 0.49, k + 1);
    const w0 = pt(0.185, 0.61, k), w1 = pt(0.185, 0.61, k + 1);
    const s0 = pt(0.145, 0.76, k), s1 = pt(0.145, 0.76, k + 1);
    m.quad(b0, b1, w1, w0, k === 1 ? shade(darkG, 1.06) : darkG, [nx, ny, -0.35]);
    m.quad(w0, w1, s1, s0, k === 1 ? shade(midG, 1.08) : midG, [nx, ny, 0.25]);
    m.tri(s0, s1, apex, k === 1 ? tipG : lightG, [nx, ny, 0.85]);
  }
  // Asymmetric lower side foliage cluster (3 tris) so the silhouette reads organically from street angles.
  const sx = -0.085, sy = 0.055, sr = 0.095, sTop: V3 = [sx, sy, 0.67];
  const sRing = (k: number): V3 => {
    const a = -Math.PI / 12 + (k / 3) * (Math.PI + Math.PI / 6);
    return [sx + sr * Math.cos(a), sy + sr * Math.sin(a), 0.51];
  };
  for (let k = 0; k < 3; k++) {
    const mid = -Math.PI / 12 + ((k + 0.5) / 3) * (Math.PI + Math.PI / 6);
    m.tri(sRing(k), sRing(k + 1), sTop, k === 1 ? shade(leafHex, 1.14) : shade(leafHex, 0.92), [Math.cos(mid), Math.sin(mid), 0.75]);
  }
  return m.tris;
}

/** Cost of each fixed-size prop (tested against its builder). */
export const PROP_COST = { omafietsPerp: OMAFIETS_PERP_TRIS, bikeRackPerp: BIKE_RACK_PERP_TRIS, omafiets: OMAFIETS_LOW_TRIS, omafietsWindow: OMAFIETS_WINDOW_TRIS, bikeRack: BIKE_RACK_TRIS, bike: 54, bakfiets: 58, rail: 6, crate: 34, crateNoCard: 32, plant: 6, plantTall: 8, barberStation: 56, washBasin: 24, counter: 14, postcardSpinner: POSTCARD_SPINNER_TRIS, stylingStation: 78, plantFull: 30, plantFullTall: 32, cafeBench: 48, planterBox: 36 } as const;
/** A bucket tier's cost for `w`. */
export const bucketTierCost = (w: number) => 3 * (4 + Math.max(1, Math.floor(w / 0.27)) * 8);
