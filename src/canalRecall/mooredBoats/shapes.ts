// The shapes of the small moored boats, each at its kind's nominal size (the layer stretches it to the measured one).
// x to the bows, y to port, z up from the water. Two parts take a boat's own colours: the hull, and the "fit" (its cover,
// or its floor and benches); everything else is painted. Pure: no three.js.
import { IconSoup, type V } from '../streetIcons/soup';
import type { BoatKind } from './extract';

export const NOMINAL: Record<BoatKind, { length: number; width: number }> = {
  open: { length: 5.6, width: 2.1 }, covered: { length: 5.4, width: 2.1 }, cabin: { length: 7.6, width: 2.7 }, dinghy: { length: 4, width: 1.6 },
};
/** 0 painted, 1 the hull's colour, 2 the fit's. */
export interface BoatArrays { positions: Float32Array; colours: Float32Array; parts: Float32Array; triangles: number }

const DARK = '#2f3438', WOOD = '#8b6a45', RUBBER = '#4a4c4e', GLASS = '#33454f', WHITE = '#f1f0ea', FENDER = '#e9e6da', STEEL = '#c6cbce';
/** A section across the boat: x and half width as shares of the half length and half width, height of the rim in m. */
type Ring = readonly [x: number, w: number, rim: number];
const SHEER: readonly Ring[] = [[-1, 0.8, 0.6], [-0.45, 1, 0.58], [0.25, 0.97, 0.62], [0.72, 0.62, 0.72], [1, 0.03, 0.84]];
const SQUARE: readonly Ring[] = [[-1, 0.86, 0.44], [-0.2, 1, 0.42], [0.45, 0.86, 0.46], [1, 0.1, 0.58]];
const HIGH: readonly Ring[] = [[-1, 0.86, 0.86], [-0.3, 1, 0.86], [0.35, 0.95, 0.92], [0.75, 0.6, 1.02], [1, 0.03, 1.16]];

class Boat {
  readonly paint = new IconSoup(); readonly hull = new IconSoup(); readonly fit = new IconSoup();
  readonly L: number; readonly W: number;
  constructor(kind: BoatKind, readonly rings: readonly Ring[]) { this.L = NOMINAL[kind].length / 2; this.W = NOMINAL[kind].width / 2; }
  at(r: Ring, side: number, share: number, z: number): V { return [r[0] * this.L * (share < 1 ? 0.96 : 1), side * r[1] * this.W * share, z]; }
  /** The planking outside, the rubbing strake and the transom. */
  shell(strake: boolean): void {
    const { rings } = this, low = -0.25;
    rings.slice(1).forEach((n, i) => {
      const r = rings[i];
      for (const y of [-1, 1]) {
        const [a, b] = y < 0 ? [r, n] : [n, r], d = strake ? 0.11 : 0;
        this.hull.quad(this.at(a, y, 0.74, low), this.at(b, y, 0.74, low), this.at(b, y, 1, b[2] - d), this.at(a, y, 1, a[2] - d), '#ffffff');
        if (strake) this.paint.quad(this.at(a, y, 1, a[2] - d), this.at(b, y, 1, b[2] - d), this.at(b, y, 1.03, b[2]), this.at(a, y, 1.03, a[2]), RUBBER);
      }
    });
    const s = rings[0];
    this.hull.quad(this.at(s, 1, 0.74, low), this.at(s, -1, 0.74, low), this.at(s, -1, 1, s[2]), this.at(s, 1, 1, s[2]), '#e2e2e2');
  }
  /** The rim, the inside of the well and its floor, from the stern to `to` (a ring's number). */
  well(to: number, floor: number, rim: string): void {
    for (let i = 0; i < to; i++) {
      const r = this.rings[i], n = this.rings[i + 1];
      for (const y of [-1, 1]) {
        const [a, b] = y < 0 ? [r, n] : [n, r];
        this.paint.quad(this.at(a, y, 1.03, a[2]), this.at(b, y, 1.03, b[2]), this.at(b, y, 0.86, b[2]), this.at(a, y, 0.86, a[2]), rim);
        this.paint.quad(this.at(a, y, 0.86, a[2]), this.at(b, y, 0.86, b[2]), this.at(b, y, 0.86, floor), this.at(a, y, 0.86, floor), '#cfc8b8');
      }
      this.fit.quad(this.at(r, -1, 0.86, floor), this.at(n, -1, 0.86, floor), this.at(n, 1, 0.86, floor), this.at(r, 1, 0.86, floor), '#d8d8d8');
    }
    const s = this.rings[0];
    this.paint.quad(this.at(s, 1, 1, s[2]), this.at(s, -1, 1, s[2]), this.at(s, -1, 0.86, s[2]), this.at(s, 1, 0.86, s[2]), rim);
    this.paint.quad(this.at(s, -1, 0.86, floor), this.at(s, 1, 0.86, floor), this.at(s, 1, 0.86, s[2]), this.at(s, -1, 0.86, s[2]), '#cfc8b8');
  }
  /** A flat or crowned lid from ring to ring; `crown` lifts its middle line. */
  lid(soup: IconSoup, from: number, to: number, crown: (i: number) => number, hex: string, share = 1.03): void {
    for (let i = from; i < to; i++) {
      const a = this.rings[i], b = this.rings[i + 1], ra: V = [this.at(a, 1, share, 0)[0], 0, a[2] + crown(i)], rb: V = [this.at(b, 1, share, 0)[0], 0, b[2] + crown(i + 1)];
      soup.quad(this.at(a, -1, share, a[2]), this.at(b, -1, share, b[2]), rb, ra, hex); soup.quad(ra, rb, this.at(b, 1, share, b[2]), this.at(a, 1, share, a[2]), hex);
    }
  }
  fenders(xs: readonly number[]): void {
    for (const x of xs) for (const y of [-1, 1]) {
      const r = this.rings.find((_, i) => i && x <= this.rings[i][0])!, w = r[1] * this.W * 0.98 + 0.06;
      this.paint.bar([x * this.L, y * w, 0.1], [x * this.L, y * w, 0.46], 0.15, FENDER, 6); this.paint.bar([x * this.L, y * w, 0.46], [x * this.L, y * (w - 0.08), r[2]], 0.025, WHITE, 3);
    }
  }
  outboard(): void {
    const x = -this.L, z = this.rings[0][2];
    this.paint.box(x - 0.32, -0.14, z - 0.02, x + 0.02, 0.14, z + 0.36, DARK); this.paint.box(x - 0.22, -0.05, -0.25, x - 0.1, 0.05, z, DARK);
    this.paint.bar([x, 0, z + 0.22], [x + 0.55, 0.12, z + 0.28], 0.05, DARK, 4);
  }
  done(): BoatArrays {
    const all = [this.paint, this.hull, this.fit].map(s => s.done()), n = all.reduce((t, a) => t + a.positions.length, 0);
    const out: BoatArrays = { positions: new Float32Array(n), colours: new Float32Array(n), parts: new Float32Array(n / 3), triangles: n / 9 };
    let o = 0;
    all.forEach((a, part) => { out.positions.set(a.positions, o); out.colours.set(a.colours, o); out.parts.fill(part, o / 3, (o + a.positions.length) / 3); o += a.positions.length; });
    return out;
  }
}

function open(near: boolean): BoatArrays {
  const b = new Boat('open', SHEER), { L, W } = b;
  b.shell(near); b.well(3, 0.16, WOOD); b.lid(b.hull, 3, 4, () => 0.03, '#f0f0f0');
  if (!near) { b.fit.box(-L * 0.9, -W * 0.72, 0.3, L * 0.3, W * 0.72, 0.42, '#ffffff'); return b.done(); }
  for (const y of [-1, 1]) b.fit.box(-L * 0.6, y > 0 ? W * 0.44 : -W * 0.82, 0.16, L * 0.4, y > 0 ? W * 0.82 : -W * 0.44, 0.46, '#ffffff');
  b.fit.box(-L * 0.93, -W * 0.68, 0.16, -L * 0.66, W * 0.68, 0.46, '#f0f0f0');
  // The helm: a stand with a sloping dash, a low screen before it, the wheel behind.
  b.hull.box(-L * 0.36, 0.05, 0.16, -L * 0.26, 0.52, 0.86, '#ffffff'); b.paint.sheet([-L * 0.26, 0.02, 0.86], [-L * 0.26, 0.55, 0.86], [-L * 0.2, 0.52, 1.1], [-L * 0.2, 0.05, 1.1], '#8fb3c4');
  const wheel = (k: number): V => [-L * 0.36 - 0.07 + Math.sin(k * Math.PI / 4) * 0.05, 0.285 + Math.cos(k * Math.PI / 4) * 0.18, 0.78 + Math.sin(k * Math.PI / 4) * 0.17];
  for (let k = 0; k < 8; k++) b.paint.bar(wheel(k), wheel(k + 1), 0.035, DARK, 3);
  b.paint.bar(wheel(0), wheel(4), 0.03, STEEL, 3); b.paint.bar(wheel(2), wheel(6), 0.03, STEEL, 3);
  b.paint.drum(L * 0.86, 0, 0.7, 0.92, 0.05, STEEL, 6);
  b.fenders([-0.55, 0.35]); return b.done();
}
function covered(near: boolean): BoatArrays {
  const b = new Boat('covered', SHEER), { L } = b;
  // The cover hangs over the rim and runs up to a pole along the middle.
  const crown = (i: number) => [0.1, 0.42, 0.4, 0.2, 0][i];
  b.shell(false); b.lid(b.fit, 0, 4, crown, '#ffffff', 1.05);
  const s = b.rings[0]; b.fit.tri(b.at(s, 1, 1.05, s[2]), b.at(s, -1, 1.05, s[2]), [-L, 0, s[2] + crown(0)], '#e0e0e0');
  for (let i = 0; i < 4; i++) for (const y of [-1, 1]) {
    const [p, q] = y < 0 ? [b.rings[i], b.rings[i + 1]] : [b.rings[i + 1], b.rings[i]];
    b.fit.quad(b.at(p, y, 1.05, p[2] - 0.16), b.at(q, y, 1.05, q[2] - 0.16), b.at(q, y, 1.05, q[2]), b.at(p, y, 1.05, p[2]), '#dcdcdc');
  }
  if (near) { b.fenders([-0.5, 0.3]); b.paint.box(-L - 0.3, -0.14, 0.5, -L - 0.02, 0.14, 0.88, DARK); b.paint.box(-L - 0.2, -0.05, -0.25, -L - 0.08, 0.05, 0.5, DARK); }
  return b.done();
}
function cabin(near: boolean): BoatArrays {
  const b = new Boat('cabin', HIGH), { L, W } = b;
  b.shell(near); b.lid(b.paint, 1, 4, () => 0.02, '#e4e0d4'); b.well(1, 0.36, WOOD);
  // The cabin: a band of glass between coaming and roof, its front leaning back.
  const x0 = -L * 0.3, x1 = L * 0.52, w = W * 0.72, foot = 0.9, sill = 1.14, head = 1.5, roof = 1.58, lean = 0.42;
  const band = (z0: number, z1: number, f0: number, f1: number, put: (a: V, c: V, d: V, e: V) => void) => {
    const n = 0.62;
    put([x0, -w, z0], [f0, -w * n, z0], [f1, -w * n, z1], [x0, -w, z1]); put([f0, w * n, z0], [x0, w, z0], [x0, w, z1], [f1, w * n, z1]);
    put([f0, -w * n, z0], [f0, w * n, z0], [f1, w * n, z1], [f1, -w * n, z1]); put([x0, w, z0], [x0, -w, z0], [x0, -w, z1], [x0, w, z1]);
  };
  band(foot, sill, x1 + 0.12, x1, (a, c, d, e) => b.paint.quad(a, c, d, e, WHITE));
  band(sill, head, x1, x1 - lean, (a, c, d, e) => b.paint.quad(a, c, d, e, GLASS));
  band(head, roof, x1 - lean + 0.08, x1 - lean + 0.08, (a, c, d, e) => b.paint.quad(a, c, d, e, WHITE));
  b.fit.quad([x0 - 0.1, -w * 1.02, roof], [x1 - lean + 0.08, -w * 0.62, roof], [x1 - lean + 0.08, w * 0.62, roof], [x0 - 0.1, w * 1.02, roof], '#ffffff');
  if (!near) return b.done();
  for (const x of [x0 + 0.05, x0 + 1.05, x0 + 2.0]) for (const y of [-1, 1]) { const k = w * (1 - 0.38 * (x - x0) / (x1 - x0)) + 0.012; b.paint.bar([x, y * k, sill], [x, y * k * 0.995, head], 0.07, WHITE, 4); }
  b.fit.box(-L * 0.94, -W * 0.7, 0.36, -L * 0.74, W * 0.7, 0.74, '#ffffff');
  // A rail round the foredeck and a mast light.
  const rail = [[0.4, 0.86], [0.75, 0.55], [0.97, 0.03]].map(([x, y]) => [x * L, y * W] as const);
  for (const y of [-1, 1]) rail.forEach(([x, k], i) => { b.paint.bar([x, y * k, 0.95], [x, y * k, 1.5], 0.03, STEEL, 3); if (i) b.paint.bar([rail[i - 1][0], y * rail[i - 1][1], 1.5], [x, y * k, 1.5], 0.035, STEEL, 3); });
  b.paint.bar([x0 + 0.5, 0, roof], [x0 + 0.5, 0, roof + 0.7], 0.04, STEEL, 4);
  b.fenders([-0.55, 0.05]); return b.done();
}
function dinghy(near: boolean): BoatArrays {
  const b = new Boat('dinghy', SQUARE), { L, W } = b;
  b.shell(near); b.well(3, 0.1, WOOD);
  for (const x of near ? [-0.86, -0.25, 0.3] : [-0.25]) { const w = x > 0.2 ? 0.72 : x < -0.5 ? 0.74 : 0.84; b.paint.box(x * L - 0.13, -W * w, 0.28, x * L + 0.13, W * w, 0.33, '#a98a62'); }
  if (near) { b.outboard(); for (const y of [-1, 1]) b.paint.bar([-L * 0.55, y * 0.22, 0.37], [L * 0.5, y * 0.12, 0.37], 0.05, '#c9ab7c', 4); }
  return b.done();
}
/** The boat of a kind: `near` with its fittings, else a hull with its lid or well. */
export const boatModel = (kind: BoatKind, near: boolean): BoatArrays => ({ open, covered, cabin, dinghy })[kind](near);
