/**
 * The five-sided concrete tiles of the Funenpark (lane weird-ground-20261225, David: "is the path really this ragged?"): one
 * tile of 0.63 m2 in eight positions, in three greys, joined like camouflage. Read off a street panorama laid flat
 * (TMX7316010203-001908_pano_0000_003258, 2020), its size from the outlines of the paths in the survey, which run along the
 * tiles. Drawn in the packed-scan form of scannedSurfaces.ts: tone, normal x, normal y, warmth; the tone averages 1 and the
 * colour comes from the surface's look. Nothing to download. Pure.
 */
import { SCAN_TONE_ONE } from './scannedSurfaces.js';

/** Between two tiles in the same position, metres; the positions lie on a lattice of 60 degrees. */
export const PENTAGON_LATTICE_M = 2.42;
/** Four lattice steps along and four rows up before the greys repeat. */
const ACROSS = 4, ROWS = 4;
export const PENTAGON_SCAN = { px: 512, metres: ACROSS * PENTAGON_LATTICE_M, across: ROWS * PENTAGON_LATTICE_M * Math.sqrt(3) / 2 } as const;
/** The eight tiles, corners in lattice steps (a along, b at 120 degrees). */
const TILES: readonly (readonly (readonly [number, number])[])[] = [
  [[0.669, -0.141], [0.712, -0.25], [0.368, -0.796], [0.264, -0.671], [0.357, -0.367]],
  [[0.712, -0.25], [1.023, -0.024], [1.246, -0.116], [1.132, -0.277], [0.565, -0.492]],
  [[1.246, -0.116], [1.781, 0.056], [1.669, -0.141], [1.357, -0.367], [1.132, -0.277]],
  [[1.132, -0.277], [1.357, -0.367], [1.264, -0.671], [1.115, -0.718], [0.895, -0.377]],
  [[0.565, -0.492], [0.895, -0.377], [0.924, -0.432], [0.463, -0.945], [0.368, -0.796]],
  [[0.924, -0.432], [1.012, -0.595], [0.823, -0.89], [0.482, -1.017], [0.463, -0.945]],
  [[1.012, -0.595], [1.115, -0.718], [1.023, -1.024], [0.712, -1.25], [0.669, -1.141]],
  [[0.264, -0.671], [0.482, -1.017], [0.246, -1.116], [0.023, -1.024], [0.115, -0.718]],
];
/** The upright tiles are the pale ones wherever the photos show them; the others are mid or dark without a pattern. */
const PALE: ReadonlySet<number> = new Set([0, 6]);
/** The three greys against their mean, as the scan's tone. On the photo the pale tile is 1.7 times the dark one; the game's light spreads tones wider, so they lie closer here and the picture has the photo's step. */
const TONES = { pale: 1.14, mid: 0.99, dark: 0.875 } as const, JOINT_TONE = 0.7, JOINT_M = 0.012, GRAIN = 0.02;

type P = readonly [number, number];
/** How far (x, y) lies inside a tile whose corners run round it, metres; negative outside. */
const depth = (t: readonly P[], x: number, y: number, turn: number): number => {
  let d = Infinity;
  for (let i = 0; i < t.length; i++) { const a = t[i], b = t[(i + 1) % t.length], ex = b[0] - a[0], ey = b[1] - a[1]; d = Math.min(d, turn * (ex * (y - a[1]) - ey * (x - a[0])) / Math.hypot(ex, ey)); }
  return d;
};

export function pentagonScan(px: number = PENTAGON_SCAN.px): Uint8Array {
  let seed = 11;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const W = PENTAGON_SCAN.metres, H = PENTAGON_SCAN.across, n = px * px, best = new Float32Array(n).fill(-Infinity), next = new Float32Array(n).fill(-Infinity), tone = new Float32Array(n);
  for (let b = 0; b < ROWS; b++) for (let a = 0; a < ACROSS; a++) TILES.forEach((tile, k) => {
    const own = (PALE.has(k) ? TONES.pale : rnd() < 0.5 ? TONES.mid : TONES.dark) + (rnd() - 0.5) * 0.05;
    const t = tile.map(([u, v]): P => [(u + a - (v + b) / 2) * PENTAGON_LATTICE_M, (v + b) * PENTAGON_LATTICE_M * Math.sqrt(3) / 2]);
    const area = t.reduce((s, p, i) => { const q = t[(i + 1) % t.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), xs = t.map(p => p[0]), ys = t.map(p => p[1]), pad = 0.1;
    const i0 = Math.floor((Math.min(...xs) - pad) / W * px), i1 = Math.ceil((Math.max(...xs) + pad) / W * px), j0 = Math.floor((Math.min(...ys) - pad) / H * px), j1 = Math.ceil((Math.max(...ys) + pad) / H * px);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const d = depth(t, (i + 0.5) / px * W, (j + 0.5) / px * H, Math.sign(area));
      if (d < -pad) continue;
      const at = ((j % px + px) % px) * px + (i % px + px) % px;
      if (d > best[at]) { next[at] = best[at]; best[at] = d; tone[at] = own; } else if (d > next[at]) next[at] = d;
    }
  });
  const light = new Float32Array(n), out = new Uint8Array(n * 4), texel = W / px;
  let sum = 0;
  for (let i = 0; i < n; i++) {
    // Half-way between two tiles both are equally deep: the joint, as wide as the texel lets it be.
    const joint = Math.max(0, Math.min(1, (JOINT_M / 2 + texel / 2 - (best[i] - next[i]) / 2) / texel)) * Math.min(1, JOINT_M / texel + 0.35);
    light[i] = (tone[i] + (rnd() - 0.5) * 2 * GRAIN) * (1 - joint * (1 - JOINT_TONE)); sum += light[i];
  }
  for (let i = 0; i < n; i++) { out[i * 4] = Math.max(0, Math.min(255, Math.round(light[i] / (sum / n) * SCAN_TONE_ONE))); out[i * 4 + 1] = out[i * 4 + 2] = out[i * 4 + 3] = 128; }
  return out;
}
