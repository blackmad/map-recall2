/**
 * Concrete pavement tiles, 30 x 30 cm in half bond (Amsterdam's stoeptegel; six square metres in ten of the city's
 * pavements), drawn in the packed-scan form of scannedSurfaces.ts: tone, normal x, normal y, warmth. Neutral: the
 * tone averages 1 and the colour comes from the surface's look. Nothing to download. Pure.
 */
import { SCAN_TONE_ONE } from './scannedSurfaces.js';

export const TILE_M = 0.3;
/** Eight tiles each way before the pattern repeats. */
export const TILE_SCAN = { px: 512, metres: 2.4 } as const;
const N = 8, JOINT_M = 0.005, EDGE_M = 0.006, JOINT_TONE = 0.8, PER_TILE = 0.055, GRAIN = 0.03;

export function tileScan(px: number = TILE_SCAN.px): Uint8Array {
  let seed = 7;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const tone = Float32Array.from({ length: N * N }, () => (rnd() + rnd() - 1) * PER_TILE), warm = Float32Array.from({ length: N * N }, () => (rnd() - 0.5) * 14);
  const m = TILE_SCAN.metres / px, light = new Float32Array(px * px), out = new Uint8Array(px * px * 4);
  let sum = 0;
  for (let y = 0; y < px; y++) for (let x = 0; x < px; x++) {
    const row = Math.floor((y + 0.5) * m / TILE_M), u = (x + 0.5) * m / TILE_M + (row % 2 ? 0.5 : 0), col = Math.floor(u) % N, k = row * N + col, i = y * px + x;
    const fx = (u % 1) * TILE_M, fy = (y + 0.5) * m - row * TILE_M, dx = Math.min(fx, TILE_M - fx), dy = Math.min(fy, TILE_M - fy), d = Math.min(dx, dy);
    // Coverage of the joint by this texel, so a line thinner than a texel keeps its weight.
    const joint = Math.max(0, Math.min(1, (JOINT_M / 2 + m / 2 - d) / m)), edge = d > JOINT_M / 2 && d < JOINT_M / 2 + EDGE_M;
    light[i] = 1 + (1 - joint) * (tone[k] + (rnd() - 0.5) * 2 * GRAIN) - joint * (1 - JOINT_TONE); sum += light[i];
    out[i * 4 + 1] = 128 + (edge && dx <= dy ? (fx < TILE_M / 2 ? -60 : 60) : 0); out[i * 4 + 2] = 128 + (edge && dy < dx ? (fy < TILE_M / 2 ? -60 : 60) : 0);
    out[i * 4 + 3] = Math.round(128 + (1 - joint) * warm[k]);
  }
  const mean = sum / (px * px);
  for (let i = 0; i < px * px; i++) out[i * 4] = Math.max(0, Math.min(255, Math.round(light[i] / mean * SCAN_TONE_ONE)));
  return out;
}
