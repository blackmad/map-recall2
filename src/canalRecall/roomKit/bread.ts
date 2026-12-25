/**
 * Bread (David 2026-12-25 of the supermarket's bakery corner: "brood looks bad"; it was a row of five-sided brown balls).
 * Loaves, rolls and croissants are a free photo scan ("couldn't those come from free 3d resources?"); what it lacks is
 * modelled here: baguettes and sliced tin loaves, by their outline, a pale foot, a browned top and the baker's cuts.
 * Every piece lies along y with its end to the shop, its foot at z = 0.
 */
import SCANS from './breadScans.json' with { type: 'json' };
import { KitMesh, paint, type Paint, type V3 } from './mesh.js';

const CUT = paint('#f1d9a8'), CRUMB = paint('#f3dfb4'), RYE_CRUMB = paint('#b98a58');
/** Crust from the foot up: pale, golden, browned. */
type Crust = readonly [Paint, Paint, Paint];
const crust = (a: string, b: string, c: string): Crust => [paint(a), paint(b), paint(c)];
export const CRUSTS = { white: crust('#e2b673', '#cf9248', '#b87332'), golden: crust('#d9a561', '#bd7a35', '#9c5a24'), dark: crust('#a06a38', '#7d4a22', '#5f3518') } as const;
export type CrustName = keyof typeof CRUSTS;

/** An arched body from -l to l along y: half width `w`, height `h` at its fullest, drawn in to its ends by `end` (1 square, 0 a point). */
function body(m: KitMesh, l: number, w: number, h: number, c: Crust, ends: ReadonlyArray<readonly [number, number]>): void {
  const n = [9, 6, 4][m.lod];
  m.loft(ends.map(([t, k]) => Array.from({ length: n }, (_, i): V3 => { const a = -0.35 + (Math.PI + 0.7) * i / (n - 1); return [-w * k * Math.cos(a), t * l, Math.max(0, h * k * (0.28 + 0.72 * Math.sin(a)))]; })),
    (_r, i) => { const a = Math.sin(-0.35 + (Math.PI + 0.7) * i / (n - 1)); return c[a > 0.75 ? 2 : a > 0.2 ? 1 : 0]; });
}
/** A cut that sprang open: a pale leaf on top of the crust from (x0, y0) to (x1, y1). */
function cut(m: KitMesh, x0: number, y0: number, x1: number, y1: number, z: (x: number, y: number) => number, wide: number, c: Paint = CUT): void {
  const d = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / d * wide, ny = (x1 - x0) / d * wide, mx = (x0 + x1) / 2, my = (y0 + y1) / 2, up = 0.0035;
  const at = (x: number, y: number): V3 => [x, y, z(x, y) + up], p = [at(x0, y0), at(mx + nx, my + ny), at(x1, y1), at(mx - nx, my - ny)], mid = at(mx, my), base = m.vertexCount;
  for (const v of [...p, mid]) m.vert(v, [0, 0, 1], c);
  // Wound to face up whichever way the cut runs.
  const e = [p[1][0] - p[0][0], p[1][1] - p[0][1]], f = [p[2][0] - p[0][0], p[2][1] - p[0][1]], ccw = e[0] * f[1] - e[1] * f[0] > 0;
  for (let k = 0; k < 4; k++) m.idx.push(base + 4, base + (ccw ? k : (k + 1) % 4), base + (ccw ? (k + 1) % 4 : k));
}
const arch = (l: number, w: number, h: number, pow: number) => (x: number, y: number): number => { const k = Math.sqrt(Math.max(0, 1 - Math.abs(y / l) ** pow)), u = Math.min(1, Math.abs(x) / Math.max(1e-4, w * k)); return h * k * (0.28 + 0.72 * Math.sqrt(1 - u * u)); };
const ROUND: ReadonlyArray<readonly [number, number]> = [[-1, 0], [-0.93, 0.42], [-0.7, 0.76], [-0.3, 0.97], [0.3, 0.97], [0.7, 0.76], [0.93, 0.42], [1, 0]], FEW: typeof ROUND = [[-1, 0], [-0.75, 0.7], [0, 1], [0.75, 0.7], [1, 0]];

/** A baguette. */
export function baguette(m: KitMesh, name: CrustName, l = 0.28): void {
  const w = 0.031, h = 0.05; body(m, l, w, h, CRUSTS[name], m.lod ? FEW : ROUND); if (m.lod) return;
  const z = arch(l, w, h, 6); for (let k = -2; k <= 2; k++) cut(m, -w * 0.45, l * (0.34 * k - 0.15), w * 0.45, l * (0.34 * k + 0.15), z, 0.008);
}
/** A tin loaf, cut: the slice with its bulging top faces the shop. */
export function tinLoaf(m: KitMesh, name: CrustName, l = 0.14): void {
  const c = CRUSTS[name], s: Array<[number, number]> = m.lod === 2 ? [[-0.058, 0], [-0.062, 0.1], [0.062, 0.1], [0.058, 0]] : [[-0.054, 0], [-0.056, 0.072], [-0.068, 0.092], [-0.06, 0.12], [-0.028, 0.136], [0.028, 0.136], [0.06, 0.12], [0.068, 0.092], [0.056, 0.072], [0.054, 0]];
  const ring = (y: number, k = 1): V3[] => s.map(([x, z]) => [x * k, y, 0.066 + (z - 0.066) * k]);
  m.loft([ring(-l), ring(l)], (_r, i) => c[s[i][1] > 0.11 ? 2 : s[i][1] > 0.08 ? 1 : 0]);
  m.loft([ring(l + 0.0005), ring(l + 0.001, 0.88)], c[1]); m.loft([ring(l + 0.001, 0.88), ring(l + 0.001, 0.86)], name === 'dark' ? RYE_CRUMB : CRUMB, { cap1: true });
}
/** A loaf or roll of the free photo scan (scripts/room-kit/scan-bread.ts), at the mesh's level or `coarser` ones. */
export type ScanName = keyof typeof SCANS;
export function scanned(lod: 0 | 1 | 2, name: ScanName, coarser = 0): KitMesh {
  const m = new KitMesh(lod), s = SCANS[name][Math.min(2, lod + coarser)], n = s.pos.map(() => 0);
  const at = (i: number): V3 => [s.pos[i * 3] / 1e4, s.pos[i * 3 + 1] / 1e4, s.pos[i * 3 + 2] / 1e4];
  for (let t = 0; t < s.idx.length; t += 3) {
    const [a, b, c] = [s.idx[t], s.idx[t + 1], s.idx[t + 2]], p = at(a), q = at(b), r = at(c), u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]], f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    for (const i of [a, b, c]) for (let k = 0; k < 3; k++) n[i * 3 + k] += f[k];
  }
  for (let i = 0; i < s.pos.length / 3; i++) { const l = Math.hypot(n[i * 3], n[i * 3 + 1], n[i * 3 + 2]) || 1; m.vert(at(i), [n[i * 3] / l, n[i * 3 + 1] / l, n[i * 3 + 2] / l], { rgb: [s.rgb[i * 3] / 255, s.rgb[i * 3 + 1] / 255, s.rgb[i * 3 + 2] / 255], col: 0, gloss: false, glow: false }); }
  m.idx.push(...s.idx); return m;
}
