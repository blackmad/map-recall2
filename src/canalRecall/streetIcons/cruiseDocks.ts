// The canal cruise companies' landings in the centre: Damrak (six finger piers), Rokin, Prins Hendrikkade and
// Stadhouderskade. Each stands where the 2026 aerial (PDOK) shows it; how it looks is read off the 2025 street panoramas
// and the 2021 canal panoramas (Gemeente Amsterdam, CC BY 4.0). Boats under way on the aerial are left out.
// A landing's own frame is x east, y north of `at` in metres and z up from the water. A part's frame has +x at its bearing
// and +y to the left of it. The planks of a pier OpenStreetMap has are the ground's (ownGround/piers.ts); `deck` adds one
// where it has none.
import { cruiseBoat, LOVERS_BOAT, type BoatLook } from './cruiseMooring';
import { IconSoup, yawOf, type IconArrays, type V } from './soup';

export type DockOperator = 'plas' | 'stromma' | 'kooij' | 'blueboat' | 'lovers';
type P = readonly [east: number, north: number];
export interface DockBoat { /** A glass roof, an open boat with seats round the sides, or a closed salon boat. */ kind: 'glass' | 'open' | 'salon'; bow: P; stern: P; width?: number }
export interface DockSign { face: string; corners: [V, V, V, V] }
export interface CruiseDock {
  id: string; operator: DockOperator; at: readonly [lng: number, lat: number];
  /** Register boxes this landing's own cabin replaces. */ pands: readonly string[];
  boats: readonly DockBoat[]; build(k: DockKit): void;
}
export interface DockModel { solid: IconArrays; glass: IconArrays | null; signs: DockSign[] }

/** Top of a fixed pier's planks over the water (ownGround/piers.ts PIER_FREEBOARD_M.fixed). */
const DECK = 0.9;
const WHITE = '#f3f1ea', BLACK = '#25282b', STEEL = '#aeb4b6', GLASS = '#4f6a76', PLANK = '#9c8767', PLANK_B = '#8d795b', POST = '#5d4f3f', GREEN = '#5d8f4e', RED = '#c93a35', CREAM = '#f0e6c4';
const YELLOW = '#f2c31c', PLAS_BLUE = '#1f66b0', NAVY = '#262f66', LOVERS = '#e8782f';
export const BOAT_LOOKS: Record<DockOperator, BoatLook> = {
  plas: { hull: WHITE, band: PLAS_BLUE, frame: '#dfe6e6', frameTop: '#f4f6f4', seat: '#2f62a0' },
  stromma: { hull: WHITE, band: YELLOW, frame: '#eceae2', frameTop: '#f8f7f2', seat: '#a33b36' },
  kooij: { hull: CREAM, band: '#b7473d', frame: '#e6d9b2', frameTop: '#c8463e', seat: '#b8433b' },
  blueboat: { hull: NAVY, band: RED, frame: '#33407e', frameTop: '#e9ecef', seat: '#a93a3a' },
  lovers: LOVERS_BOAT,
};

/** One part in its own frame, with the small things every landing shares. */
export class DockPart {
  readonly s = new IconSoup(); readonly g = new IconSoup(); readonly signs: DockSign[] = [];
  /** A board across the part, read from -x (`way` -1) or +x (1). */
  signX(face: string, x: number, half: number, z0: number, z1: number, way: 1 | -1, y = 0): void {
    const a = y - way * half, b = y + way * half; this.signs.push({ face, corners: [[x, a, z0], [x, b, z0], [x, b, z1], [x, a, z1]] });
  }
  /** A board along the part, read from +y (`way` 1) or -y (-1). */
  signY(face: string, y: number, half: number, z0: number, z1: number, way: 1 | -1, x = 0): void {
    const a = x + way * half, b = x - way * half; this.signs.push({ face, corners: [[a, y, z0], [b, y, z0], [b, y, z1], [a, y, z1]] });
  }
  /** Planks from x0 to x1 with an edge beam and piles, or the black steel of a floating pontoon. */
  deck(x0: number, x1: number, half: number, z = DECK, steel = false): void {
    const { s } = this, side = steel ? BLACK : POST;
    for (let x = x0, i = 0; x < x1 - 0.01; x += 0.9, i++) s.quad([x, -half, z], [Math.min(x + 0.9, x1), -half, z], [Math.min(x + 0.9, x1), half, z], [x, half, z], steel ? (i % 4 ? '#4b5054' : '#54595d') : i % 2 ? PLANK : PLANK_B);
    s.box(x0, -half, steel ? -0.3 : z - 0.35, x1, half, z - 0.01, side);
    if (!steel) for (let x = x0 + 0.5; x < x1; x += 4.5) for (const y of [-half + 0.2, half - 0.2]) s.bar([x, y, -0.6], [x, y, z - 0.3], 0.28, POST, 6);
  }
  /** Planks sloping from the quay's height down to the deck, with rails. */
  ramp(x0: number, z0: number, x1: number, z1: number, half: number, hex = PLANK, rail = BLACK): void {
    const { s } = this;
    s.quad([x0, -half, z0], [x1, -half, z1], [x1, half, z1], [x0, half, z0], hex); s.quad([x0, half, z0 - 0.15], [x1, half, z1 - 0.15], [x1, -half, z1 - 0.15], [x0, -half, z0 - 0.15], POST);
    for (const y of [-1, 1]) {
      const h = y * half, e = (a: number, b: number): void => s.sheet([x0, h, z0 + a], [x1, h, z1 + a], [x1, h, z1 + b], [x0, h, z0 + b], a < 0 ? POST : rail);
      e(-0.15, 0); s.bar([x0, h, z0 + 1.05], [x1, h, z1 + 1.05], 0.06, rail); s.bar([x0, h, z0 + 0.55], [x1, h, z1 + 0.55], 0.04, rail);
      const n = Math.max(1, Math.round((x1 - x0) / 1.8)); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; s.bar([x, h, z], [x, h, z + 1.05], 0.05, rail); }
    }
  }
  rail(pts: readonly (readonly [number, number])[], hex: string, z = DECK, post = 0.07): void {
    for (let k = 1; k < pts.length; k++) {
      const [ax, ay] = pts[k - 1], [bx, by] = pts[k], n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 1.9));
      for (let i = k > 1 ? 1 : 0; i <= n; i++) { const x = ax + (bx - ax) * i / n, y = ay + (by - ay) * i / n; this.s.bar([x, y, z], [x, y, z + 1.02], post, hex); }
      for (const h of [0.5, 0.98]) this.s.bar([ax, ay, z + h], [bx, by, z + h], 0.045, hex);
    }
  }
  /** The entrance: two posts a side, the company's board over them, a fence beside the opening. */
  gate(x: number, half: number, z: number, board: string, frame: string, low = 2.45, high = 3.15): void {
    const { s } = this;
    for (const y of [-half + 0.1, half - 0.1]) s.bar([x, y, z - 0.6], [x, y, z + high], 0.16, frame);
    s.box(x - 0.09, -half, z + low, x + 0.09, half, z + high, frame);
    for (const w of [-1, 1] as const) this.signX(board, x + w * 0.1, half - 0.04, z + low + 0.04, z + high - 0.04, w);
    for (const y of [-1, 1]) { for (let i = 0; i <= 5; i++) s.bar([x, y * (half - 0.15 - i * 0.2), z], [x, y * (half - 0.15 - i * 0.2), z + 1.7], 0.035, frame, 3); s.bar([x, y * (half - 0.1), z + 1.7], [x, y * (half - 1.2), z + 1.7], 0.05, frame); }
  }
  /** A timber cabin in the middle of the part: a darker foot, a strip of windows all round, a flat roof with an eave. */
  cabin(l: number, w: number, h: number, z: number, wall: string, foot: string, roof: string, o: { glass?: [number, number]; frame?: string; eave?: number; door?: 1 | -1 } = {}): void {
    const { s } = this, a = l / 2, b = w / 2, frame = o.frame ?? WHITE, e = o.eave ?? 0.25;
    s.box(-a, -b, z, a, b, z + 0.75, foot); s.box(-a, -b, z + 0.75, a, b, z + h, wall); s.box(-a - e, -b - e, z + h, a + e, b + e, z + h + 0.16, WHITE, roof);
    if (o.glass) {
      const [lo, hi] = [z + o.glass[0], z + o.glass[1]], t = 0.03, strip = (p: V, q: V): void => {
        const n = Math.max(2, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.15)), at = (f: number, up: number): V => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, up];
        s.quad(at(0, lo), at(1, lo), at(1, hi), at(0, hi), GLASS);
        for (let i = 0; i <= n; i++) s.bar(at(i / n, lo), at(i / n, hi), 0.09, frame);
        for (const up of [lo, hi]) s.bar(at(0, up), at(1, up), 0.09, frame);
      };
      strip([-a + 0.35, -b - t, 0], [a - 0.35, -b - t, 0]); strip([a - 0.35, b + t, 0], [-a + 0.35, b + t, 0]); strip([a + t, -b + 0.35, 0], [a + t, b - 0.35, 0]); strip([-a - t, b - 0.35, 0], [-a - t, -b + 0.35, 0]);
    }
    if (o.door) { const x = o.door * (a + 0.05); s.box(Math.min(x, o.door * a), -0.5, z, Math.max(x, o.door * a), 0.5, z + 2.1, foot); s.box(Math.min(x, x + o.door * 0.02), -0.36, z + 1, Math.max(x, x + o.door * 0.02), 0.36, z + 1.95, GLASS); }
  }
  /** Windows with a coloured shutter each side, as on the Rokin house. `way`: the wall faces +y or -y. */
  shuttered(y: number, way: 1 | -1, xs: readonly number[], z0: number, z1: number): void {
    const out = (d: number): number => y + way * d, slab = (x0: number, x1: number, a: number, b: number, d: number, hex: string): void => this.s.box(x0, Math.min(y, out(d)), a, x1, Math.max(y, out(d)), b, hex);
    for (const x of xs) { slab(x - 0.44, x + 0.44, z0 - 0.06, z1 + 0.06, 0.05, WHITE); slab(x - 0.36, x + 0.36, z0, z1, 0.07, GLASS); for (const d of [-0.66, 0.66]) { slab(x + d - 0.2, x + d + 0.2, z0 - 0.06, z1 + 0.06, 0.05, WHITE); slab(x + d - 0.09, x + d + 0.09, z0 + 0.12, z1 - 0.12, 0.07, RED); } }
  }
  parasol(x: number, y: number, z: number, hex: string, r = 1.5): void {
    this.s.bar([x, y, z], [x, y, z + 2.5], 0.07, '#8a7a60'); this.s.bar([x, y, z + 2.15], [x, y, z + 2.75], r * 2, hex, 8, 0.08); this.s.drum(x, y, z + 2.12, z + 2.16, r, hex, 8);
    this.s.drum(x, y, z + 0.7, z + 0.75, 0.42, WHITE, 8); for (const [dx, dy] of [[0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]]) this.s.box(x + dx - 0.2, y + dy - 0.2, z + 0.42, x + dx + 0.2, y + dy + 0.2, z + 0.47, '#6d665c');
  }
  /** A pole with a long flag hanging beside it, or the red-white-blue. */
  flag(x: number, y: number, z: number, h: number, hex: string | null, face?: string): void {
    const { s } = this; s.bar([x, y, z], [x, y, z + h], 0.09, WHITE, 6, 0.05);
    if (face) { s.sheet([x + 0.06, y, z + h - 3], [x + 0.86, y, z + h - 3], [x + 0.86, y, z + h - 0.15], [x + 0.06, y, z + h - 0.15], hex ?? WHITE); for (const w of [-1, 1] as const) this.signY(face, y + w * 0.02, 0.4, z + h - 3, z + h - 0.15, w, x + 0.46); return; }
    const top = z + h - 0.1, f = (i: number, a: number, b: number, c: string): void => s.sheet([x + i * 0.6, y + (i % 2) * 0.18, a - i * 0.12], [x + i * 0.6 + 0.6, y + ((i + 1) % 2) * 0.18, a - i * 0.12 - 0.12], [x + i * 0.6 + 0.6, y + ((i + 1) % 2) * 0.18, b - i * 0.12 - 0.12], [x + i * 0.6, y + (i % 2) * 0.18, b - i * 0.12], c);
    for (let i = 0; i < 3; i++) if (hex) f(i, top - 1, top, hex); else [RED, WHITE, '#2a52a0'].forEach((c, k) => f(i, top - (k + 1) / 3, top - k / 3, c));
  }
  buoy(x: number, y: number, z: number, way: 1 | -1 = 1): void {
    const at = (k: number): V => { const t = k / 8 * Math.PI * 2; return [x + way * 0.06, y + Math.cos(t) * 0.3, z + Math.sin(t) * 0.3]; };
    for (let k = 0; k < 8; k++) this.s.bar(at(k), at(k + 1), 0.13, k % 2 ? '#e8542c' : WHITE, 4);
  }
  /** A trough of red geraniums on a rail, along x. */
  flowers(x0: number, x1: number, y: number, z: number, box = CREAM): void {
    this.s.box(x0, y - 0.16, z - 0.14, x1, y + 0.16, z + 0.12, box, '#5a4a38');
    for (let x = x0 + 0.2, i = 0; x < x1; x += 0.36, i++) this.s.blob([x, y + (i % 2 ? 0.06 : -0.06), z + 0.2], [0.2, 0.17, 0.13], i % 3 ? '#d0312f' : GREEN, 5);
  }
  tree(x: number, y: number, z: number): void { this.s.box(x - 0.35, y - 0.35, z, x + 0.35, y + 0.35, z + 0.55, '#6b4a34'); this.s.bar([x, y, z + 0.5], [x, y, z + 1.1], 0.1, '#6d5a41'); this.s.blob([x, y, z + 1.6], [0.75, 0.75, 0.7], '#5b9750', 10); }
}

/** Collects the parts of one landing. */
export class DockKit {
  private readonly s = new IconSoup(); private readonly g = new IconSoup(); private readonly signs: DockSign[] = [];
  at(east: number, north: number, bearing: number, build: (p: DockPart) => void): void {
    const p = new DockPart(), yaw = yawOf(bearing), c = Math.cos(yaw), n = Math.sin(yaw); build(p);
    this.s.add(p.s, east, north, 0, yaw); this.g.add(p.g, east, north, 0, yaw);
    for (const { face, corners } of p.signs) this.signs.push({ face, corners: corners.map(([x, y, z]): V => [east + x * c - y * n, north + x * n + y * c, z]) as [V, V, V, V] });
  }
  boat(b: DockBoat, look: BoatLook): void {
    const e = b.bow[0] - b.stern[0], n = b.bow[1] - b.stern[1], length = Math.hypot(e, n), yaw = Math.atan2(n, e), c = Math.cos(yaw), q = Math.sin(yaw), x = (b.bow[0] + b.stern[0]) / 2, y = (b.bow[1] + b.stern[1]) / 2;
    const width = b.width ?? 4;
    if (b.kind !== 'glass') { this.s.add(b.kind === 'open' ? openBoat(length, width, look) : salonBoat(length, width, look), x, y, 0, yaw); return; }
    const m = cruiseBoat(look, { length, width });
    this.s.arrays(m.solid, x, y, 0, yaw); if (m.glass) this.g.arrays(m.glass, x, y, 0, yaw);
    for (const l of m.lettering) this.signs.push({ face: 'side', corners: l.corners.map(([a, d, z]): V => [x + a * c - d * q, y + a * q + d * c, z]) as [V, V, V, V] });
  }
  done(): DockModel { const g = this.g.done(); return { solid: this.s.done(), glass: g.triangles ? g : null, signs: this.signs }; }
}

/** Rings of a hull from stern to bow: x, half width, height of the rim. */
const hullRings = (l: number, w: number, rim: number): number[][] => [[-l / 2, w * 0.4, rim], [-l * 0.36, w * 0.5, rim - 0.06], [l * 0.2, w * 0.5, rim - 0.04], [l * 0.38, w * 0.36, rim + 0.1], [l / 2, 0.05, rim + 0.28]];
function hull(s: IconSoup, rings: number[][], look: BoatLook): void {
  const at = (r: number[], y: number, k: number): V => k === 0 ? [r[0] * 0.96, y * r[1] * 0.8, -0.4] : k === 1 ? [r[0] * 0.99, y * r[1] * 0.99, r[2] - 0.2] : [r[0], y * r[1], r[2]];
  rings.slice(1).forEach((n, i) => { for (const y of [-1, 1]) for (const k of [0, 1]) { const [a, b] = y < 0 ? [rings[i], n] : [n, rings[i]]; s.quad(at(a, y, k), at(b, y, k), at(b, y, k + 1), at(a, y, k + 1), k ? look.band : look.hull); } });
  const a = rings[0], b = rings[rings.length - 1]; for (const k of [0, 1]) { s.quad(at(b, -1, k), at(b, 1, k), at(b, 1, k + 1), at(b, -1, k + 1), k ? look.band : look.hull); s.quad(at(a, 1, k), at(a, -1, k), at(a, -1, k + 1), at(a, 1, k + 1), k ? look.band : look.hull); }
}
/** An open tour boat: cushioned seats round the sides, low tables, the helm at the stern. */
export function openBoat(l: number, w: number, look: BoatLook): IconSoup {
  const s = new IconSoup(), rings = hullRings(l, w, 0.85); hull(s, rings, look);
  rings.slice(1).forEach((n, i) => {
    const r = rings[i], q = (a: V, b: V, c: V, d: V, hex: string): void => s.quad(a, b, c, d, hex), k = 0.82;
    q([r[0], -r[1] * k, 0.25], [n[0], -n[1] * k, 0.25], [n[0], n[1] * k, 0.25], [r[0], r[1] * k, 0.25], '#b59a72');
    for (const y of [-1, 1]) { const [a, b] = y < 0 ? [r, n] : [n, r], top = (p: number[], f: number): V => [p[0], y * p[1] * f, p[2]], low = (p: number[]): V => [p[0], y * p[1] * k, 0.25]; q(top(a, 1), top(b, 1), top(b, k), top(a, k), '#8d6f4c'); q(top(a, k), top(b, k), low(b), low(a), WHITE); }
  });
  for (const y of [-1, 1]) s.box(-l * 0.3, y > 0 ? w * 0.2 : -w * 0.4, 0.25, l * 0.24, y > 0 ? w * 0.4 : -w * 0.2, 0.62, look.seat);
  for (const x of [-l * 0.14, l * 0.06]) s.box(x - 0.7, -0.22, 0.72, x + 0.7, 0.22, 0.78, '#a5713f');
  s.box(-l * 0.42, -0.3, 0.25, -l * 0.36, 0.3, 1.25, WHITE); s.bar([-l * 0.44, 0, 1.2], [-l * 0.44, 0, 1.26], 0.5, BLACK, 8);
  s.box(l * 0.3, -w * 0.3, 0.72, l * 0.4, w * 0.3, 0.8, '#8d6f4c'); for (const x of [-l * 0.25, l * 0.05]) for (const y of [-1, 1]) s.bar([x, y * (w / 2 + 0.06), 0.1], [x, y * (w / 2 + 0.06), 0.65], 0.2, WHITE, 6);
  return s;
}
/** A closed salon boat under a flat coloured deck, portholes along the hull. */
export function salonBoat(l: number, w: number, look: BoatLook): IconSoup {
  const s = new IconSoup(), rings = hullRings(l, w, 1.35); hull(s, rings, look);
  rings.slice(1).forEach((n, i) => { const r = rings[i]; s.quad([r[0], -r[1], r[2] - 0.02], [n[0], -n[1], n[2] - 0.02], [n[0], n[1], n[2] - 0.02], [r[0], r[1], r[2] - 0.02], look.frameTop); });
  for (let x = -l * 0.33; x < l * 0.2; x += 1.6) for (const y of [-1, 1]) s.box(x, y > 0 ? w * 0.49 : -w * 0.49 - 0.03, 0.55, x + 0.9, y > 0 ? w * 0.49 + 0.03 : -w * 0.49, 0.9, GLASS);
  const p = new DockPart(); p.rail([[-l * 0.46, -w * 0.36], [-l * 0.36, -w * 0.46], [l * 0.2, -w * 0.46]], WHITE, 1.3, 0.05); p.rail([[-l * 0.46, w * 0.36], [-l * 0.36, w * 0.46], [l * 0.2, w * 0.46]], WHITE, 1.3, 0.05); s.add(p.s, 0, 0);
  s.box(l * 0.22, -0.7, 1.3, l * 0.32, 0.7, 1.75, look.hull);
  return s;
}

/** A Damrak finger pier: gate on the quay, a terrace, the company's cabin at the end. Its planks are the ground's. */
function fingerPier(k: DockKit, e: number, n: number, bearing: number, o: { length: number; quay: number; operator: 'plas' | 'stromma'; cabin?: [along: number, length: number]; parasols?: readonly string[]; flag: string | null; tickets?: boolean }): void {
  const blue = o.operator === 'plas', half = 2.8, rail = blue ? PLAS_BLUE : WHITE;
  k.at(e, n, bearing, p => {
    p.ramp(-0.6, o.quay, 3, DECK + 0.03, half - 0.3, PLANK, blue ? PLAS_BLUE : BLACK);
    p.gate(3.3, 2.75, DECK, 'gate', blue ? PLAS_BLUE : WHITE, 2.6, 3.4);
    const L = o.length - 0.3; p.rail([[3.4, half], [L, half], [L, -half], [3.4, -half]], rail);
    p.flag(2.6, half + 0.1, DECK, 7.5, o.flag);
    if (o.tickets) { p.s.bar([2.4, half + 0.5, DECK], [2.4, half + 0.5, DECK + 2.2], 0.08, BLACK); p.s.box(2.34, half + 0.1, DECK + 1.5, 2.46, half + 1.1, DECK + 2.2, BLACK); p.signX('tickets', 2.33, 0.48, DECK + 1.6, DECK + 2.1, -1, half + 0.6); }
    if (o.parasols) [[6, 1.2], [8.2, -1.2], [9.6, 1.4]].forEach(([x, y], i) => p.parasol(x, y, DECK, o.parasols![i % o.parasols!.length], 1.35));
    else for (const x of [6, 9]) p.s.box(x - 0.9, -half + 0.35, DECK + 0.4, x + 0.9, -half + 0.8, DECK + 0.48, '#7a6248');
    for (const y of [-half + 0.5, half - 0.5]) p.tree(4.4, y, DECK);
  });
  if (!o.cabin) return;
  const [along, l] = o.cabin, a = yawOf(bearing), z = DECK, h = 2.7;
  k.at(e + Math.cos(a) * along, n + Math.sin(a) * along, bearing, p => {
    p.cabin(l, 4.5, h, z, blue ? PLAS_BLUE : WHITE, blue ? '#1a4f8a' : BLACK, '#3d4246', { glass: [1, 2.3], door: -1 });
    // The company's board stands on the roof in an A of struts.
    const zr = z + h + 0.16; for (const y of [-1.7, 1.7]) p.s.bar([1.2, y, zr], [-l / 2 + 0.5, y, zr + 0.9], 0.07, STEEL);
    p.s.box(-l / 2 + 0.4, -2.2, zr + 0.15, -l / 2 + 0.52, 2.2, zr + 0.85, blue ? PLAS_BLUE : YELLOW); p.signX('gate', -l / 2 + 0.38, 2.16, zr + 0.18, zr + 0.82, -1); p.signX('gate', -l / 2 + 0.54, 2.16, zr + 0.18, zr + 0.82, 1);
    p.buoy(l / 2, 1.4, z + 1.5); for (const y of [-1.4, -0.5]) p.s.box(l / 2 + 0.5, y - 0.35, z, l / 2 + 1.2, y + 0.35, z + 1.15, BLACK, y < -1 ? RED : '#e0b528');
  });
}

const DAMRAK: readonly [number, number] = [4.8977, 52.37615], ROKIN: readonly [number, number] = [4.8927, 52.36915];
const PHK: readonly [number, number] = [4.8993, 52.3773], PHK_WEST: readonly [number, number] = [4.8973, 52.3788];
const BLUE: readonly [number, number] = [4.883, 52.36175], RIJKS: readonly [number, number] = [4.8866, 52.36045];
const glass = (bow: P, stern: P, width = 4): DockBoat => ({ kind: 'glass', bow, stern, width }), open = (bow: P, stern: P, width = 2.9): DockBoat => ({ kind: 'open', bow, stern, width });

export const CRUISE_DOCKS: readonly CruiseDock[] = [
  { id: 'dock-damrak-1', operator: 'plas', at: DAMRAK, pands: ['NL.IMBAG.Pand.0363100012252174'], boats: [glass([-47.3, -39.2], [-32.7, -51.7], 4.2)],
    build: k => fingerPier(k, -47.1, -32.75, 129.4, { length: 23.3, quay: 1.35, operator: 'plas', cabin: [16.4, 9.5], flag: '#c62f3a' }) },
  { id: 'dock-damrak-2', operator: 'plas', at: DAMRAK, pands: [], boats: [glass([-33.5, -19.8], [-16, -34.6], 4.2)],
    build: k => fingerPier(k, -31.9, -14.3, 129, { length: 25, quay: 1.35, operator: 'plas', flag: null, parasols: ['#6a5a78'] }) },
  { id: 'dock-damrak-3', operator: 'plas', at: DAMRAK, pands: ['NL.IMBAG.Pand.0363100012178823'], boats: [glass([-10.4, 6.8], [4.3, -5.4]), glass([-16.9, -1.3], [-2.7, -13.3])],
    build: k => fingerPier(k, -16.1, 4.3, 127.6, { length: 23.4, quay: 1.35, operator: 'plas', cabin: [16, 11], flag: null, parasols: ['#7c5a62'] }) },
  // Its boats were out on the aerial; the 2025 panorama has one each side.
  { id: 'dock-damrak-4', operator: 'stromma', at: DAMRAK, pands: ['NL.IMBAG.Pand.0363100012178821'], boats: [glass([0.6, 19.6], [14.6, 8.2]), glass([-6, 11.6], [8, 0.2])],
    build: k => fingerPier(k, -5.25, 17.8, 129.2, { length: 26, quay: 1.35, operator: 'stromma', cabin: [18.7, 9.3], flag: '#c62f3a', tickets: true }) },
  { id: 'dock-damrak-5', operator: 'stromma', at: DAMRAK, pands: ['NL.IMBAG.Pand.0363100012178822'], boats: [glass([12.9, 30], [26.2, 19.2]), open([4.6, 24.1], [15.3, 15.7], 3.3)],
    build: k => fingerPier(k, 4.85, 30.15, 130.4, { length: 26.4, quay: 1.35, operator: 'stromma', cabin: [18.3, 9.3], flag: '#c62f3a', parasols: ['#f0913a', '#6e7276', '#6e7276'] }) },
  { id: 'dock-damrak-6', operator: 'stromma', at: DAMRAK, pands: ['NL.IMBAG.Pand.0363100012178820'], boats: [open([15.8, 36.5], [23.7, 29.8]), open([25.4, 28.6], [33.3, 21.9]), open([32.5, 35.2], [40.4, 28.7])],
    build: k => fingerPier(k, 15.2, 42.75, 128.5, { length: 26.3, quay: 1.45, operator: 'stromma', cabin: [18.1, 9.3], flag: '#c62f3a', tickets: true }) },

  { id: 'dock-rokin', operator: 'kooij', at: ROKIN, pands: ['NL.IMBAG.Pand.0363100012175264', 'NL.IMBAG.Pand.0363100012175263'],
    boats: [glass([8, -74.2], [2.2, -57.5], 3.8), { kind: 'salon', bow: [5.6, -55.4], stern: [12, -71.4], width: 4.5 }],
    build: k => {
      // The house stands in the water: a low storey at the landing stage, the ticket office on the quay's level.
      k.at(-6.8, -18.9, 157.8, p => {
        const { s } = p, a = 3.55, z = 0.75, mid = 2.45, top = 5.2;
        s.box(-a - 1.4, -a - 1.7, 0.35, a + 1.6, a + 0.2, z, PLANK, PLANK_B); s.box(-a, -a, z, a, a, mid - 0.12, '#3a322c'); s.box(-a - 1.1, -a - 1.3, mid - 0.14, a + 1.1, a, mid, PLANK);
        for (let u = mid; u < top - 0.05; u += 0.25) s.box(-a, -a, u, a, a, Math.min(top, u + 0.23), CREAM); s.box(-a + 0.02, -a + 0.02, mid, a - 0.02, a - 0.02, top, '#d8cb9f');
        s.box(-a - 0.18, -a - 0.18, top, a + 0.18, a + 0.18, top + 0.55, '#2c3532', '#6f8f7d');
        for (const w of [-1, 1] as const) { p.signY('fascia', w * (a + 0.2), a + 0.14, top + 0.04, top + 0.5, w); p.signX('fascia', w * (a + 0.2), a + 0.14, top + 0.04, top + 0.5, w); }
        for (const w of [-1, 1] as const) { p.signY('letters', w * (a + 0.02), 3, top + 0.58, top + 1.2, w); p.signY('letters', w * (a + 0.02) - w * 0.04, 3, top + 0.58, top + 1.2, w === 1 ? -1 : 1); }
        for (let i = 0; i <= 12; i++) for (const w of [-1, 1]) s.blob([-a + i * 7.1 / 12, w * (a + 0.24), top - 0.04], [0.06, 0.06, 0.07], '#ffe9a6', 4);
        // The hipped roof with its little lantern.
        const r: V = [0, 0, top + 1.35], c: V[] = [[-a, -a, top + 0.56], [a, -a, top + 0.56], [a, a, top + 0.56], [-a, a, top + 0.56]]; c.forEach((v, i) => s.tri(v, c[(i + 1) % 4], r, '#6f8f7d')); s.box(-0.35, -0.35, top + 1.1, 0.35, 0.35, top + 1.75, '#2c3532');
        // Water side: shuttered windows on both storeys. Quay side: a tall window, a wide one with the map, the door.
        p.shuttered(-a, -1, [-2.4, 0, 2.4], mid + 1, mid + 2.1); p.shuttered(-a, -1, [-2.4, 0, 2.4], z + 0.45, z + 1.35);
        for (const [x0, x1, lo] of [[-2.9, -2.1, 0.8], [-1.2, 1.1, 0.9], [1.8, 2.6, 0.05]] as const) { s.box(x0 - 0.1, a, mid + lo, x1 + 0.1, a + 0.05, mid + 2.35, WHITE); s.box(x0, a, mid + lo + 0.1, x1, a + 0.07, mid + 2.25, lo < 0.1 ? '#26332f' : GLASS); }
        for (const w of [-1, 1]) { const x = w * a; s.box(Math.min(x, x + w * 0.05), -1, mid + 0.8, Math.max(x, x + w * 0.05), 1, mid + 2.2, WHITE); s.box(Math.min(x, x + w * 0.07), -0.88, mid + 0.92, Math.max(x, x + w * 0.07), 0.88, mid + 2.08, GLASS); }
        s.quad([a, -1.7, mid + 2.5], [a + 1.3, -1.7, mid + 2.05], [a + 1.3, 1.7, mid + 2.05], [a, 1.7, mid + 2.5], RED); s.quad([a, 1.7, mid + 2.48], [a + 1.3, 1.7, mid + 2.03], [a + 1.3, -1.7, mid + 2.03], [a, -1.7, mid + 2.48], '#a92f2c');
        p.rail([[-a - 1, -a], [-a - 1, -a - 1.2], [a + 1, -a - 1.2], [a + 1, -a]], WHITE, mid, 0.05); p.flowers(-a, a, -a - 1.25, mid + 1);
        p.flag(-a - 1, a - 0.6, mid, 6.5, '#c62f3a');
      });
      // The terrace barge: cream with a red deck, a white awning down its middle, trees in tubs.
      k.at(-1.6, -39.9, 162.2, p => {
        const L = 11, W = 2.75; p.s.box(-L, -W, -0.4, L, W, 1.15, CREAM, '#c9433c'); p.s.box(-L - 0.05, -W - 0.05, 0.95, L + 0.05, W + 0.05, 1.08, RED); p.s.box(-L, -W, 1.15, L, W, 1.17, '#c9433c');
        p.rail([[-L + 0.2, W - 0.1], [L - 0.2, W - 0.1], [L - 0.2, -W + 0.1], [-L + 0.2, -W + 0.1], [-L + 0.2, W - 0.1]], CREAM, 1.17, 0.05);
        for (const x of [0.6, 5, 9.4]) p.s.bar([x, 0, 1.17], [x, 0, 3.8], 0.09, WHITE); p.s.box(0, -1.35, 3.8, 10, 1.35, 3.92, WHITE);
        for (const [x, y] of [[-9.4, 1.6], [-8.6, -1.7], [-5.2, 1.7], [-4.6, -1.7], [-1, 1.8], [9.6, -1.6]]) p.tree(x, y, 1.17);
        for (const x of [-7, -2.8, 1.8, 4, 6.2, 8.4]) for (const y of [-1, 1]) { p.s.drum(x, y * 1.5, 1.85, 1.9, 0.4, WHITE, 8); p.s.bar([x, y * 1.5, 1.17], [x, y * 1.5, 1.85], 0.07, BLACK); for (const d of [-0.7, 0.7]) p.s.box(x + d - 0.2, y * 1.5 - 0.2, 1.55, x + d + 0.2, y * 1.5 + 0.2, 1.6, '#7a5a3c'); }
        for (const x of [-8, -4, 0, 4, 8]) p.flowers(x - 1.1, x + 1.1, -W - 0.05, 2.0);
      });
      // Bent-glass wind shelters and flower troughs along the quay.
      for (const [e, n] of [[-0.9, -26.4], [0.7, -31], [2.3, -35.6]]) k.at(e, n, 160.5, p => {
        const arc = (i: number): V => { const t = i / 5 * Math.PI / 2; return [0, 0.8 - (1 - Math.cos(t)) * 1.7, 1.95 + Math.sin(t) * 1.6]; };
        for (const x of [-1.9, 0, 1.9]) for (let i = 0; i < 5; i++) p.s.bar([x, arc(i)[1], arc(i)[2]], [x, arc(i + 1)[1], arc(i + 1)[2]], 0.07, BLACK);
        for (let i = 0; i < 5; i++) p.g.sheet([-1.9, arc(i)[1], arc(i)[2]], [1.9, arc(i)[1], arc(i)[2]], [1.9, arc(i + 1)[1], arc(i + 1)[2]], [-1.9, arc(i + 1)[1], arc(i + 1)[2]], '#cfe6ee');
        p.s.box(-1.95, 0.6, 1.25, 1.95, 0.9, 1.95, '#6b4128'); p.flowers(-1.9, 1.9, 1.02, 1.95); p.s.box(-1.7, -0.2, 1.7, 1.7, 0.25, 1.76, '#7a6248');
      });
      for (const [e, n] of [[4.9, -42.4], [6.1, -45.9]]) k.at(e, n, 161, p => { p.rail([[-1.6, 0], [1.6, 0]], CREAM, 1.25, 0.07); p.flowers(-1.5, 1.5, 0.05, 1.85); });
      // The kiosk by the bridge, under its curved copper roof.
      k.at(-7.9, 1.1, 10, p => {
        p.s.box(-1.45, -0.8, 1.6, 1.45, 0.8, 3.9, '#3b423f'); p.s.box(-1.2, 0.8, 2.5, 1.2, 0.84, 3.6, GLASS); p.s.box(-1.2, -0.84, 2.5, 1.2, -0.8, 3.6, GLASS);
        barrel(p.s, 1.7, 1.1, 3.9, 0.45, '#7fae98');
      });
    } },

  { id: 'dock-phk-kooij', operator: 'kooij', at: PHK, pands: [], boats: [glass([14.5, 37.3], [18.2, 20.2], 3.9), glass([24.5, 39.7], [30, 22.5], 3.9)],
    build: k => k.at(17.2, 53.4, 167.4, p => {
      p.ramp(-0.5, 3.35, 6, 1.0, 1.35, PLANK); p.deck(5, 35, 2.6);
      p.gate(-0.2, 1.9, 3.35, 'gate', '#23262a', 2.5, 4.1); p.rail([[6, 2.5], [9.5, 2.5]], BLACK); p.rail([[6, -2.5], [9.5, -2.5]], BLACK);
      p.s.box(6.6, -1.4, DECK, 10.2, 1.5, DECK + 2.5, CREAM, '#c9433c'); p.s.box(6.4, -1.6, DECK + 2.5, 10.4, 1.7, DECK + 2.7, '#c9433c'); p.s.box(6.55, -0.9, DECK + 1.1, 6.6, 1, DECK + 2.1, GLASS); p.signX('fascia', 6.38, 1.6, DECK + 2.5, DECK + 2.71, -1);
      for (const [x, y, c] of [[17.5, 1, '#4b5673'], [18.6, -1.4, '#7c5a62'], [20.6, 1.4, '#8a6a86'], [21.6, -1, '#4b5673'], [24.4, 0.8, '#7c5a62']] as const) p.parasol(x, y, DECK, c, 1.35);
      for (const x of [14, 28]) for (const y of [-2.4, 2.4]) p.s.bar([x, y * 1.12, -0.5], [x, y * 1.12, 2.4], 0.4, POST, 7);
      p.flowers(33.2, 34.8, -1.6, DECK + 0.3); p.flowers(33.2, 34.8, 1.6, DECK + 0.3); p.flag(33.8, 0, DECK, 6, null);
    }) },
  { id: 'dock-phk-bridge', operator: 'stromma', at: PHK, pands: [], boats: [glass([-30, -4.1], [-42.7, -21.4], 4.2), glass([-37.9, -22.3], [-26.8, -7.7], 4.2)],
    build: k => {
      k.at(-32.3, 1.4, 91.5, p => {
        p.deck(0, 31, 3.1, DECK, true); p.rail([[4, 3], [30.8, 3], [30.8, -3], [6, -3]], BLACK);
        // The ticket cabin with TICKETS over every window, the stairs down from the quay behind it.
        p.s.box(14.6, -1.4, DECK, 17.6, 1.4, DECK + 2.4, WHITE); p.s.box(14.2, -1.8, DECK + 2.4, 18, 1.8, DECK + 2.55, YELLOW);
        for (const [x0, x1, y0, y1] of [[14.56, 14.6, -1.1, 1.1], [17.6, 17.64, -1.1, 1.1], [14.9, 17.3, 1.4, 1.44], [14.9, 17.3, -1.44, -1.4]]) p.s.box(x0, y0, DECK + 1, x1, y1, DECK + 2.1, GLASS);
        p.s.box(14.7, -1.3, DECK + 2.55, 17.5, 1.3, DECK + 3.1, YELLOW);
        for (const w of [-1, 1] as const) { p.signY('tickets', w * 1.32, 1.38, DECK + 2.57, DECK + 3.08, w, 16.1); p.signX('tickets', 16.1 + w * 1.42, 1.28, DECK + 2.57, DECK + 3.08, w); }
        for (const x of [23, 25.5, 28]) { p.s.box(x - 0.9, -0.35, DECK + 0.7, x + 0.9, 0.35, DECK + 0.76, '#7a6248'); for (const y of [-0.75, 0.75]) p.s.box(x - 0.9, y - 0.14, DECK + 0.42, x + 0.9, y + 0.14, DECK + 0.47, '#7a6248'); }
        for (const [x, y] of [[20.4, 1.4], [11, -1.2]]) p.parasol(x, y, DECK, WHITE, 1.4); p.flag(30, 2.4, DECK, 6, YELLOW, 'flag'); p.buoy(14.5, 1.1, DECK + 0.6, -1);
      });
      k.at(-38.8, 1.1, 91.5, p => { p.ramp(-0.8, 2.95, 7.2, 1.0, 1.1, '#5a5f63'); p.gate(-0.6, 2.7, 2.95, 'gate', '#2b2f33', 2.7, 3.7); });
    } },
  { id: 'dock-phk-hall', operator: 'stromma', at: PHK, pands: ['NL.IMBAG.Pand.0363100012252703'], boats: [glass([16.8, -32.7], [33.6, -30], 4), glass([15.3, -37.7], [-2.3, -39.4], 4), glass([15.3, -42.1], [-2.5, -44.1], 4)],
    build: k => {
      k.at(36.4, -36.8, 82.2, p => { p.deck(-20, 20, 4.9, DECK - 0.1, true); p.rail([[-19.8, 4.8], [19.8, 4.8], [19.8, -4.8]], WHITE, DECK - 0.1); p.tree(-18.6, 3.6, DECK - 0.1); p.tree(-13.6, 3.8, DECK - 0.1); p.s.box(-19, -2.6, DECK, -15.6, 0.8, DECK + 2.6, CREAM, WHITE); p.buoy(-19.05, -0.8, DECK + 1.4, -1); });
      // The long black boarded hall under a white pitched roof.
      k.at(38.6, -37.9, 82.2, p => {
        const { s } = p, a = 12.3, b = 3, z = DECK - 0.1, h = z + 2.7, r = h + 0.75; s.box(-a, -b, z, a, b, h, '#2f383d');
        for (let x = -a + 0.4; x < a; x += 0.8) for (const y of [-1, 1]) s.box(x - 0.03, Math.min(y * b, y * (b + 0.03)), z, x + 0.03, Math.max(y * b, y * (b + 0.03)), h, '#3a454b');
        for (const y of [-1, 1]) s.sheet(y < 0 ? [-a - 0.3, -b - 0.35, h] : [a + 0.3, b + 0.35, h], y < 0 ? [a + 0.3, -b - 0.35, h] : [-a - 0.3, b + 0.35, h], y < 0 ? [a + 0.3, 0, r] : [-a - 0.3, 0, r], y < 0 ? [-a - 0.3, 0, r] : [a + 0.3, 0, r], WHITE);
        s.tri([a, -b, h], [a, b, h], [a, 0, r], '#2f383d'); s.tri([-a, b, h], [-a, -b, h], [-a, 0, r], '#2f383d');
        for (const [x, w] of [[-10, 1.1], [-7.4, 1.1], [-4, 1.1], [1.6, 3], [7, 1.1], [10, 2]]) for (const y of [-1, 1]) { s.box(x - w / 2 - 0.1, Math.min(y * b, y * (b + 0.06)), z + 1.15, x + w / 2 + 0.1, Math.max(y * b, y * (b + 0.06)), z + 2.25, WHITE); s.box(x - w / 2, Math.min(y * b, y * (b + 0.09)), z + 1.25, x + w / 2, Math.max(y * b, y * (b + 0.09)), z + 2.15, GLASS); }
        s.box(-a - 0.05, -0.55, z, -a, 0.55, z + 2.1, WHITE);
      });
      k.at(54, -33.2, 82.2, p => { p.s.box(-2.1, -2.6, 0.8, 2.1, 2.6, 3.1, '#e7e4da'); const r: V = [0, 0, 4.1], c: V[] = [[-2.3, -2.8, 3.1], [2.3, -2.8, 3.1], [2.3, 2.8, 3.1], [-2.3, 2.8, 3.1]]; c.forEach((v, i) => p.s.tri(v, c[(i + 1) % 4], r, WHITE)); });
      k.at(23.6, -50.2, 351, p => { p.ramp(-0.4, 2.8, 8, 0.85, 1.2, '#5a5f63'); p.gate(-0.2, 2.6, 2.8, 'gate', '#2b2f33', 2.6, 3.5); p.flag(-0.4, 2.9, 2.8, 7, '#c62f3a'); });
    } },
  // The register's older boxes here went with the new quay of 2018.
  { id: 'dock-phk-lovers', operator: 'lovers', at: PHK_WEST, pands: ['NL.IMBAG.Pand.0363100012178496', 'NL.IMBAG.Pand.0363100012178498', 'NL.IMBAG.Pand.0363100012178499', 'NL.IMBAG.Pand.0363100012178500', 'NL.IMBAG.Pand.0363100012178501', 'NL.IMBAG.Pand.0363100012178502'], boats: [glass([4.2, -17.1], [-12.9, -1.7], 4.4), glass([-33, 15.8], [-50.7, 31], 4.1), glass([-32.7, 20.7], [-43.5, 30.4], 4), glass([-52.1, 32.3], [-66, 45], 4.2)],
    build: k => {
      // The ticket booth on the quay: a glass box, a black slab roof on posts, a model of a boat lying on top.
      k.at(0, -23.8, 37.6, p => {
        const { s } = p, z = 2.85; s.box(-3, -1.5, z, 1.4, 1.5, z + 1, '#a9adae'); s.box(-2.9, -1.4, z + 1, 1.3, 1.4, z + 2.3, GLASS); s.box(-3.1, -1.6, z + 2.3, 1.5, 1.6, z + 2.75, BLACK);
        for (const w of [-1, 1] as const) { p.signY('fascia', w * 1.62, 2.2, z + 2.33, z + 2.72, w, -0.8); p.signY('fascia', w * 1.72, 2.4, z + 3.92, z + 4.18, w); }
        for (const x of [-3.2, 1.6]) s.bar([x, 0, z], [x, 0, z + 3.9], 0.22, BLACK); s.box(-4.2, -1.7, z + 3.9, 4.2, 1.7, z + 4.2, BLACK);
        for (let i = 0; i <= 9; i++) { const x = -3.4 + i * 0.75; for (const y of [-1, 1]) { s.bar([x, y * 0.85, z + 4.2], [x, y * 0.7, z + 4.65], 0.05, LOVERS); s.bar([x, y * 0.7, z + 4.65], [x, 0, z + 4.8], 0.05, LOVERS); } } for (const y of [-0.7, 0, 0.7]) s.bar([-3.4, y, y ? z + 4.65 : z + 4.8], [3.35, y, y ? z + 4.65 : z + 4.8], 0.06, LOVERS);
      });
      // The glass pavilion along the quay, black over orange frames.
      k.at(-31.2, -0.2, 131, p => {
        const { s } = p, a = 11.8, b = 2.9, z = 0.7, mid = 2.85, top = 6.1; s.box(-a, -b, z, a, b, mid, '#2b2e31'); s.box(-a + 0.06, -b + 0.06, mid, a - 0.06, b - 0.06, top, GLASS); s.box(-a - 0.5, -b - 0.5, top, a + 0.5, b + 0.5, top + 0.55, BLACK, '#4a4f52');
        for (let i = 0; i <= 12; i++) for (const y of [-b, b]) s.bar([-a + i * a / 6, y, mid], [-a + i * a / 6, y, top], 0.12, LOVERS); for (const x of [-a, a]) for (const y of [-b, 0, b]) s.bar([x, y, mid], [x, y, top], 0.12, LOVERS);
        for (const h of [mid + 0.06, mid + 0.95, top - 0.06]) for (const y of [-b, b]) s.bar([-a, y, h], [a, y, h], 0.12, LOVERS);
        for (const w of [-1, 1] as const) for (const x of [-5.5, 5.5]) p.signY('fascia', w * (b + 0.52), 2.6, top + 0.06, top + 0.49, w, x);
      });
      k.at(-18.6, -4.6, 131, p => { p.s.box(-2, -1.4, DECK, 2, 1.4, DECK + 2.5, '#2b2e31'); p.s.box(-2.2, -1.7, DECK + 2.5, 2.2, 1.7, DECK + 2.68, LOVERS); for (const w of [-1, 1] as const) p.signY('fascia', w * 1.43, 1.9, DECK + 2.05, DECK + 2.4, w); p.s.box(-1.4, 1.4, DECK + 0.95, 1.4, 1.44, DECK + 1.95, GLASS); p.flag(2.6, 1.6, DECK, 6.5, '#d9512c', 'flag'); });
      k.at(-16.3, -13.3, 131, p => p.parasol(0, 0, DECK, WHITE, 1.9));
      k.at(-6.5, -14, 132, p => { for (const x of [-4, 0, 4]) p.tree(x, 0, DECK); });
    } },

  { id: 'dock-blueboat', operator: 'blueboat', at: BLUE, pands: ['NL.IMBAG.Pand.0363100012215801'], boats: [glass([-55, 22], [-36.3, 17.5], 4.2), glass([-33, 17.1], [-13.2, 15.8], 4.2), glass([-8.2, 16], [13, 15], 4.2), glass([52.9, 9.6], [39.3, 10.8], 4)],
    build: k => {
      k.at(-21.2, 8.4, 93.5, p => {
        const { s } = p, z = 0.85, a = 2.95, b = 1.75; s.box(-a, -b, z - 0.1, a, b, z + 1, NAVY); s.box(-a + 0.05, -b + 0.05, z + 1, a - 0.05, b - 0.05, z + 2.35, GLASS);
        for (const x of [-a, -1, 1, a]) for (const y of [-b, b]) s.box(Math.max(-a, x - 0.09), Math.max(-b, y - 0.09), z + 1, Math.min(a, x + 0.09), Math.min(b, y + 0.09), z + 2.35, NAVY);
        s.box(-a - 0.7, -b - 0.7, z + 2.35, a + 0.7, b + 0.7, z + 2.62, NAVY, '#3a4270');
        p.signY('logo', -b - 0.02, 0.8, z + 0.25, z + 0.8, -1, -2); p.signY('logo', -b - 0.02, 0.8, z + 0.25, z + 0.8, -1, 2); p.signY('poster', -b - 0.02, 0.9, z + 0.05, z + 0.98, -1, 0);
        // A round band with the words, four grey sails over it.
        s.drum(0.8, 0, z + 2.62, z + 3.3, 1.45, NAVY, 8); for (const w of [-1, 1] as const) { p.signY('band', w * 1.5, 1.5, z + 2.68, z + 3.24, w, 0.8); p.signX('band', 0.8 + w * 1.5, 1.4, z + 2.68, z + 3.24, w); }
        const tip: V = [0.8, 0, z + 4.7]; for (let i = 0; i < 4; i++) { const t = i * Math.PI / 2 + Math.PI / 4, c = (d: number, r: number, h: number): V => [0.8 + Math.cos(t + d) * r, Math.sin(t + d) * r, z + h]; s.tri(c(0, 2.5, 3.85), c(Math.PI / 4, 0.75, 3.4), tip, '#c9c5b6'); s.tri(c(-Math.PI / 4, 0.75, 3.4), c(0, 2.5, 3.85), tip, '#b9b5a6'); s.tri(tip, c(Math.PI / 4, 0.75, 3.4), c(0, 2.5, 3.85), '#a5a193'); s.tri(tip, c(0, 2.5, 3.85), c(-Math.PI / 4, 0.75, 3.4), '#a5a193'); }
      });
      k.at(-32.3, 8.9, 93.5, p => { for (const x of [-2.9, 0, 2.9]) p.s.bar([x, 0.05, 0.6], [x, 0.05, 3.6], 0.12, BLACK); p.s.box(-3.1, -0.02, 1.45, 3.1, 0.1, 3.65, WHITE); p.signY('billboard', -0.04, 3.05, 1.5, 3.6, -1); });
      // White canopies over the gangways, blue parasols and lamps along the jetty.
      for (const [e, n] of [[-28.4, 11.4], [-1.8, 9.6]]) k.at(e, n, 4, p => { p.ramp(-2.2, 0.85, 1.6, 0.55, 0.7, '#7d7f7c', BLACK); for (const x of [-1.8, 1.6]) for (const y of [-0.7, 0.7]) p.s.bar([x, y, 0.5], [x, y, 3.1], 0.07, WHITE); p.s.box(-2.4, -0.8, 3.1, 1.9, 0.8, 3.2, WHITE); });
      for (const [e, n] of [[-47.3, 16.4], [-40.6, 15.2], [-32.9, 13.7], [-14.6, 11.8], [-9.1, 11.6]]) k.at(e, n, 94, p => { p.s.bar([0, 0, 0.45], [0, 0, 2.7], 0.07, WHITE); p.s.bar([0, 0, 2.2], [0, 0, 2.8], 2.7, '#2f4fa8', 8, 0.08); p.s.drum(0, 0, 2.17, 2.21, 1.35, '#2f4fa8', 8); });
      for (const [e, n] of [[-24, 12.4], [-5.5, 11], [5, 10.4], [16, 9.5]]) k.at(e, n, 94, p => { p.s.bar([0, 0, 0.45], [0, 0, 2.3], 0.05, BLACK); p.s.bar([0, 0, 2.2], [0, 0, 2.75], 0.6, WHITE, 8, 0.4); });
      k.at(1, 11, 94.5, p => { p.rail([[-46, -0.75], [-31, -0.75]], BLACK, 0.45, 0.05); p.rail([[-27, -0.75], [-0.5, -0.75]], BLACK, 0.45, 0.05); p.rail([[2.5, -0.75], [28, -0.75]], BLACK, 0.45, 0.05); for (const x of [-20, -11, 6, 12, 18]) p.flowers(x - 1.2, x + 1.2, -0.75, 1.4, '#5a4032'); });
    } },
  { id: 'dock-rijksmuseum', operator: 'stromma', at: RIJKS, pands: ['NL.IMBAG.Pand.0363100012193147'], boats: [glass([-19, 25], [-4.3, 13.5], 4), { kind: 'salon', bow: [33.3, -27], stern: [25.4, -14.3], width: 4 }],
    build: k => {
      // Two storeys from the water, one from the street, under a low curved roof.
      k.at(-9.2, 7.5, 130.7, p => {
        const { s } = p, a = 4.2, b = 2.8, z0 = 0.5, z1 = 2.45, z2 = 5.1; s.box(-a, -b, z0, a, b, z1, '#59605f'); s.box(-a + 0.08, -b + 0.08, z1, a - 0.08, b - 0.08, z2, GLASS); s.box(-a - 0.1, -b - 0.1, z1 - 0.12, a + 0.1, b + 0.1, z1 + 0.08, '#3c4346');
        for (let i = 0; i <= 5; i++) for (const y of [-b, b]) s.bar([-a + i * 1.68, y, z0], [-a + i * 1.68, y, z2], 0.14, '#3c4346'); for (const x of [-a, a]) for (const y of [-b / 3, b / 3]) s.bar([x, y, z1], [x, y, z2], 0.12, '#3c4346');
        s.box(-a - 0.06, -b - 0.06, z2 - 0.75, a + 0.06, b + 0.06, z2, YELLOW); barrel(s, a + 0.9, b + 0.9, z2, 0.8, '#7f8a90');
        for (const w of [-1, 1] as const) { p.signY('gate', w * (b + 0.08), 3.1, z2 - 0.71, z2 - 0.04, w); p.signX('gate', w * (a + 0.08), 2.75, z2 - 0.68, z2 - 0.08, w); }
        s.box(-0.8, -b - 0.12, z1 + 0.02, 0.8, -b - 0.04, z2 - 0.8, '#2b2f33'); s.box(-0.65, -b - 0.14, z1 + 0.15, 0.65, -b - 0.1, z2 - 0.95, '#8fb0bd');
      });
      k.at(-16.6, 11.6, 130.7, p => { for (const y of [-1.7, 1.7]) p.s.bar([0, y, 1.9], [0, y, 4.7], 0.1, BLACK); p.s.box(-0.06, -1.95, 2.95, 0.06, 1.95, 4.75, YELLOW); p.signX('billboard', -0.08, 1.9, 3, 4.7, -1); p.ramp(0.8, 2.4, 6, 0.6, 0.8, '#6b6f70'); });
      for (const [e, n] of [[-19.4, 17.6], [-4, 5], [3.5, -0.6]]) k.at(e, n, 130.7, p => p.flag(0, 0, 0.5, 8, YELLOW, 'flag'));
      k.at(0, 0, 130.7, p => { p.s.box(-23, 6.2, 0.2, -1.5, 9.6, 0.62, PLANK, PLANK_B); p.rail([[-23, 6.3], [-14, 6.3]], BLACK, 0.6, 0.05); });
    } },
];

/** A low curved roof along x, `half` across, `rise` high in the middle. */
function barrel(s: IconSoup, a: number, half: number, z: number, rise: number, hex: string): void {
  const n = 8, at = (i: number, x: number): V => { const f = i / n * 2 - 1; return [x, f * half, z + rise * (1 - f * f)]; };
  for (let i = 0; i < n; i++) { s.quad(at(i, -a), at(i, a), at(i + 1, a), at(i + 1, -a), hex); s.tri(at(i, a), [a, 0, z], at(i + 1, a), hex); s.tri(at(i + 1, -a), [-a, 0, z], at(i, -a), hex); }
  s.quad([-a, half, z], [a, half, z], [a, -half, z], [-a, -half, z], hex);
}

export function dockModel(d: CruiseDock): DockModel {
  const k = new DockKit(); d.build(k); for (const b of d.boats) k.boat(b, BOAT_LOOKS[d.operator]);
  return k.done();
}

export function* dockModelSteps(d: CruiseDock): Generator<void, DockModel> {
  const k = new DockKit();
  d.build(k);
  yield;
  for (const b of d.boats) {
    k.boat(b, BOAT_LOOKS[d.operator]);
    yield;
  }
  return k.done();
}
