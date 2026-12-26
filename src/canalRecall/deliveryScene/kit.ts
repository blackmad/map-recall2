/**
 * The delivery shift's own things in the street: the oliebollen stall it
 * starts from and the customer waiting at a door. Pure geometry (no three.js),
 * flat-shaded triangle soup like the market stalls (markets/stallKit.ts).
 *
 * Local frame (metres): x right, +y the front (toward the rider), z up, origin
 * on the ground. The stall is the ordinary gebakkraam of December: a trailer
 * with a serving hatch, a striped awning, a lit fascia and trays of oliebollen.
 */
import { Soup } from '../markets/stallKit';

export interface SceneMesh { positions: Float32Array; colours: Float32Array; triangles: number }
type V = [number, number, number];

const done = (s: Soup): SceneMesh => ({ positions: Float32Array.from(s.p), colours: Float32Array.from(s.c), triangles: s.p.length / 9 });

export const STALL_SIZE = { length: 4.4, depth: 2.1, height: 2.75, awning: 1.0 } as const;
/** The fascia board's face, for the lettering (deliveryLayer.ts paints "OLIEBOLLEN" on it). */
export const FASCIA = { width: 3.9, height: 0.56, z: 2.98, y: 0.07 } as const;

const RED = '#b8322a', CREAM = '#f4e8cf', WARM = '#f2c879', STEEL = '#8d9294', DARK = '#33302c', BULB = '#fff1b8';
const DOUGH = ['#b9772f', '#c98a3c', '#a9682a'], SUGAR = '#f3ead9', PAPER = '#efe4cc';

/** Stacked rings of `sides` points: `rows` are [z, radiusX, radiusY, centreX?, centreY?], closed at both ends. */
function lathe(s: Soup, rows: readonly (readonly number[])[], hex: string, sides = 8): void {
  const ring = ([z, rx, ry, cx = 0, cy = 0]: readonly number[]): V[] => Array.from({ length: sides }, (_, k) => {
    const a = ((k + 0.5) / sides) * Math.PI * 2;
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, z];
  });
  const rings = rows.map(ring);
  for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < sides; k++) {
    const n = (k + 1) % sides;
    s.quad(rings[i][k], rings[i][n], rings[i + 1][n], rings[i + 1][k], hex);
  }
  for (let k = 1; k + 1 < sides; k++) {
    s.tri(rings[0][0], rings[0][k + 1], rings[0][k], hex);
    const top = rings[rings.length - 1];
    s.tri(top[0], top[k], top[k + 1], hex);
  }
}

/** A round thing: a head, an oliebol. */
function ball(s: Soup, x: number, y: number, z: number, r: number, hex: string, sides = 8, squash = 1): void {
  lathe(s, [[-0.95, 0.3], [-0.6, 0.8], [0, 1], [0.6, 0.8], [0.95, 0.3]].map(([h, k]) => [z + h * r * squash, k * r, k * r, x, y]), hex, sides);
}

/** A limb: a tapered six-sided bar between two points. */
function limb(s: Soup, a: V, b: V, ra: number, rb: number, hex: string): void {
  const d: V = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1;
  const n: V = [d[0] / l, d[1] / l, d[2] / l], ref: V = Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  const cross = (p: V, q: V): V => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  const u0 = cross(n, ref), ul = Math.hypot(...u0), u: V = [u0[0] / ul, u0[1] / ul, u0[2] / ul], v = cross(n, u);
  const at = (c: V, r: number, k: number): V => { const t = (k / 6) * Math.PI * 2; return [0, 1, 2].map(i => c[i] + (u[i] * Math.cos(t) + v[i] * Math.sin(t)) * r) as V; };
  for (let k = 0; k < 6; k++) s.quad(at(a, ra, k), at(a, ra, k + 1), at(b, rb, k + 1), at(b, rb, k), hex);
}

export interface PersonLook { coat: string; trousers: string; skin: string; hat: string; scarf: string; apron?: boolean }
/** Who may be at the door; the shift goes round them in turn. */
export const CUSTOMERS: readonly PersonLook[] = [
  { coat: '#2f6f73', trousers: '#33384a', skin: '#e2b08c', hat: '#d98a2b', scarf: '#f0d9a0' },
  { coat: '#a63d40', trousers: '#2c2f36', skin: '#8a5a3c', hat: '#ece2cf', scarf: '#3f5d8a' },
  { coat: '#d9a441', trousers: '#4a5a4a', skin: '#c98d66', hat: '#35506b', scarf: '#b34b3c' },
  { coat: '#4c5f94', trousers: '#5a4a3c', skin: '#efc6a4', hat: '#7a3b52', scarf: '#e6dcc8' },
];
const VENDOR: PersonLook = { coat: '#f3efe6', trousers: '#33302c', skin: '#e2b08c', hat: '#f8f5ee', scarf: '#b8322a', apron: true };

/** Shoulder height of the raised arm, where it swings when waving. */
export const SHOULDER: V = [0.23, 0, 1.36];

function personBody(s: Soup, p: PersonLook, x = 0, y = 0, z = 0): void {
  const at = (a: V): V => [a[0] + x, a[1] + y, a[2] + z];
  for (const side of [-1, 1]) {
    limb(s, at([side * 0.1, 0, 0.06]), at([side * 0.1, 0, 0.78]), 0.075, 0.1, p.trousers);
    s.box(x + side * 0.1 - 0.07, y - 0.09, z, x + side * 0.1 + 0.07, y + 0.19, z + 0.1, DARK, true, true);
  }
  // A winter coat: flared at the hem, square at the shoulders.
  lathe(s, [[0.66, 0.25, 0.19], [0.95, 0.22, 0.165], [1.25, 0.235, 0.155], [1.42, 0.2, 0.13], [1.47, 0.09, 0.08]].map(([h, rx, ry]) => [h + z, rx, ry, x, y]), p.coat, 10);
  if (p.apron) s.box(x - 0.16, y + 0.15, z + 0.66, x + 0.16, y + 0.2, z + 1.24, RED, true, true);
  lathe(s, [[1.42, 0.13, 0.12], [1.47, 0.145, 0.135], [1.53, 0.12, 0.11]].map(([h, rx, ry]) => [h + z, rx, ry, x, y]), p.scarf, 10);
  ball(s, x, y, z + 1.65, 0.135, p.skin, 10, 1.08);
  // Hat, eyes and a smile: enough of a face at three metres.
  lathe(s, [[1.68, 0.143, 0.143], [1.74, 0.148, 0.148], [1.84, 0.1, 0.1], [1.87, 0.03, 0.03]].map(([h, rx, ry]) => [h + z, rx, ry, x, y - 0.006]), p.hat, 10);
  if (!p.apron) ball(s, x, y - 0.006, z + 1.9, 0.04, p.scarf, 6);
  for (const side of [-1, 1]) s.box(x + side * 0.05 - 0.012, y + 0.12, z + 1.635, x + side * 0.05 + 0.012, y + 0.14, z + 1.665, DARK, true, true);
  s.box(x - 0.035, y + 0.115, z + 1.585, x + 0.035, y + 0.135, z + 1.597, '#7c2f26', true, true);
  for (const side of [-1, 1]) s.box(x + side * 0.041 - 0.009, y + 0.11, z + 1.592, x + side * 0.041 + 0.009, y + 0.133, z + 1.61, '#7c2f26', true, true);
  // The left arm is at rest.
  limb(s, at([-0.23, 0, 1.36]), at([-0.28, 0.05, 1.06]), 0.06, 0.055, p.coat);
  limb(s, at([-0.28, 0.05, 1.06]), at([-0.24, 0.16, 0.86]), 0.055, 0.045, p.coat);
  ball(s, x - 0.235, y + 0.175, z + 0.82, 0.05, p.skin, 6);
}

/** The customer: the body, and the right arm apart (origin at SHOULDER) so it can wave. */
export function customerModel(look: PersonLook): { body: SceneMesh; arm: SceneMesh } {
  const body = new Soup(), arm = new Soup();
  personBody(body, look);
  limb(arm, [0, 0, 0], [0.16, 0.03, 0.2], 0.06, 0.055, look.coat);
  limb(arm, [0.16, 0.03, 0.2], [0.12, 0.05, 0.48], 0.055, 0.045, look.coat);
  ball(arm, 0.115, 0.05, 0.54, 0.055, look.skin, 6);
  return { body: done(body), arm: done(arm) };
}

/** The oliebollen stall, front at y = 0. */
export function stallModel(): SceneMesh {
  const s = new Soup(), { length, depth, height, awning } = STALL_SIZE, L = length / 2;
  const floor = 0.38, sill = 1.08, hatch = 2.3, w = 0.08;
  // Shell: back, ends, the panel under the hatch and the header over it; the inside is open and warm.
  s.box(-L, -depth, floor, L, -depth + w, height, RED);
  for (const x of [-L, L - w]) s.box(x, -depth, floor, x + w, 0, height, RED);
  s.box(-L, -w, floor, L, 0, sill, RED);
  s.box(-L, -w, hatch, L, 0, height, RED);
  s.box(-L, -0.005, 0.62, L, 0.012, 0.86, CREAM, true, true);
  s.box(-L, -depth, floor, L, 0, floor + 0.05, DARK, true, true);
  s.box(-L - 0.05, -depth - 0.05, height, L + 0.05, 0.05, height + 0.09, CREAM, true, true);
  s.box(-L + w, -depth + w, floor, L - w, -depth + w + 0.02, height, WARM, true, true);
  // Wheels and the drawbar.
  for (const x of [-0.5, 0.5]) lathe(s, [[0.0, 0.05, 0.12], [0.1, 0.28, 0.12], [0.3, 0.34, 0.12], [0.5, 0.28, 0.12], [0.6, 0.05, 0.12]].map(r => [...r, x, -0.12]), DARK, 8);
  for (const x of [-L + 0.2, L - 0.2]) for (const y of [-0.2, -depth + 0.2]) s.box(x - 0.04, y - 0.04, 0, x + 0.04, y + 0.04, floor, STEEL);
  // Counter board and its glass guard.
  s.box(-L + 0.15, -0.5, sill, L - 0.15, 0.32, sill + 0.05, CREAM, true, true);
  // Awning: red and cream stripes down to a scalloped valance.
  const stripes = 11, dx = (length + 0.1) / stripes, z0 = hatch + 0.32, z1 = hatch - 0.02;
  for (let i = 0; i < stripes; i++) {
    const a = -L - 0.05 + i * dx, b = a + dx, hex = i % 2 ? CREAM : RED;
    s.quad2([a, awning, z1], [b, awning, z1], [b, 0.02, z0], [a, 0.02, z0], hex);
    s.quad2([a, awning, z1 - 0.12], [b, awning, z1 - 0.12], [b, awning, z1], [a, awning, z1], hex);
    s.tri([a, awning, z1 - 0.12], [(a + b) / 2, awning, z1 - 0.2], [b, awning, z1 - 0.12], hex);
    s.tri([a, awning, z1 - 0.12], [b, awning, z1 - 0.12], [(a + b) / 2, awning, z1 - 0.2], hex);
  }
  // Fascia board with a row of bulbs above and below the lettering.
  const f = FASCIA, zf = f.z;
  s.box(-f.width / 2 - 0.08, -0.05, zf - f.height / 2 - 0.08, f.width / 2 + 0.08, f.y - 0.01, zf + f.height / 2 + 0.08, CREAM, true, true);
  for (let i = 0; i <= 16; i++) for (const z of [zf - f.height / 2 - 0.05, zf + f.height / 2 + 0.05]) {
    ball(s, -f.width / 2 + (i / 16) * f.width, f.y, z, 0.035, BULB, 5);
  }
  // Trays heaped with oliebollen, sugared ones on the right, and folded bags.
  for (const [tray, x0] of [[0, -1.7], [1, -0.72], [2, 0.98]] as const) {
    s.box(x0 - 0.04, -0.3, sill + 0.05, x0 + 0.78, 0.26, sill + 0.09, STEEL, true, true);
    for (let layer = 0; layer < 3; layer++) {
      const n = 5 - layer, m = 3 - layer;
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
        const x = x0 + 0.08 + layer * 0.075 + i * 0.15, y = -0.2 + layer * 0.08 + j * 0.17;
        const z = sill + 0.16 + layer * 0.11;
        ball(s, x, y, z, 0.083, DOUGH[(i * 2 + j + layer) % 3], 6, 0.9);
        if (tray === 2) ball(s, x, y, z + 0.022, 0.071, SUGAR, 6, 0.9);
      }
    }
  }
  for (let i = 0; i < 3; i++) s.box(0.3 + i * 0.17, -0.12, sill + 0.05, 0.43 + i * 0.17, -0.02, sill + 0.33, PAPER, false);
  // The stallholder behind the counter, standing on the trailer's floor.
  personBody(s, VENDOR, 0.42, -0.85, floor + 0.05);
  return done(s);
}
