/**
 * The delivery shift's own things in the street: the oliebollen stall it
 * starts from. Who opens the door is in mascot.ts. Pure geometry (no three.js),
 * flat-shaded triangle soup like the market stalls (markets/stallKit.ts).
 *
 * Local frame (metres): x right, +y the front (toward the rider), z up, origin
 * on the ground. The stall is the ordinary gebakkraam of December: a trailer
 * with a serving hatch, a striped awning, a lit fascia and trays of oliebollen.
 */
import { Soup } from '../markets/stallKit';

/** `normals` only where the shape is round; without them every triangle is flat. */
export interface SceneMesh { positions: Float32Array; colours: Float32Array; normals?: Float32Array; triangles: number }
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

/** Where the seller stands behind the counter (mascot.ts BAKER): on a crate, for he is short, between the heaped trays. */
export const BAKER_AT: V = [0.5, -0.85, 0.9];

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
  return done(s);
}
