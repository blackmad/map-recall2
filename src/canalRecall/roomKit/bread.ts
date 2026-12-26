/**
 * Bread (David 2026-12-25: "brood looks bad", "couldn't those come from free 3d resources?", and of loaves that kept one
 * colour a corner, "do these look like bread?"). Each kind is a smooth shape with a photo of its crust over it, both from
 * scripts/room-kit/scan-bread.ts; breadSheet.ts has how the two fit. Every piece lies along y, its foot at z = 0.
 */
import SHAPES from './breadShapes.json' with { type: 'json' };
import { BREAD_COL, breadBytes, BREADS, type BreadName } from './breadSheet.js';
import { KitMesh, paint, unit, type Lod, type V3 } from './mesh.js';
import { ART_BITS } from './shopArt.js';

export type { BreadName } from './breadSheet.js';
const CELL = Object.fromEntries(BREADS.map((n, i) => [n, i])) as Record<typeof BREADS[number], number>;
const CRUST = paint(BREAD_COL), CANE = paint('#c08e4c'), CANE_DARK = paint('#6b451f');

/** A vertex on the crust sheet: its place (a, b) on a kind's picture. */
function crustVert(m: KitMesh, p: V3, n: V3, cell: number, a: number, b: number): number {
  const [u, v] = breadBytes(cell, a, b), i = m.vert(p, n, { ...CRUST, rgb: [1, u / 255, v / 255] }); m.slot[i] |= ART_BITS; return i;
}

/** A loaf or roll at the mesh's level, or `coarser` ones for goods behind other goods. */
export function bake(lod: Lod, name: BreadName, coarser = 0): KitMesh {
  const m = new KitMesh(lod), level = Math.min(2, lod + coarser), shape = SHAPES[name], pos = shape.pos[level], n = Math.sqrt(pos.length / 3), nor = pos.map(() => 0), at = (i: number): V3 => [pos[i * 3] / 1e4, pos[i * 3 + 1] / 1e4, pos[i * 3 + 2] / 1e4], tris: number[] = [];
  // The square is folded along both its diagonals: a cell is cut along the one it lies nearer to, so no fold is bridged.
  for (let j = 0; j + 1 < n; j++) for (let i = 0; i + 1 < n; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; tris.push(...((i + 0.5 - (n - 1) / 2) * (j + 0.5 - (n - 1) / 2) >= 0 ? [a, b, d, a, d, c] : [a, b, c, b, d, c])); }
  for (let t = 0; t < tris.length; t += 3) {
    const [a, b, c] = [tris[t], tris[t + 1], tris[t + 2]], p = at(a), q = at(b), r = at(c), u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]], f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    for (const i of [a, b, c]) for (let k = 0; k < 3; k++) nor[i * 3 + k] += f[k];
  }
  for (let i = 0; i < n * n; i++) {
    const e = unit([nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]]);
    if (lod === 2) m.vert(at(i), e, paint(shape.tone[i])); else crustVert(m, at(i), e, CELL[name], i % n / (n - 1), Math.floor(i / n) / (n - 1));
  }
  m.idx.push(...tris); return m;
}
/** A tin loaf with its heel cut off: the crumb looks out to the shop. */
export function cutTin(lod: Lod, name: BreadName = 'tinWhite', coarser = 0): KitMesh {
  const m = bake(lod, name, coarser), y = Math.max(...m.pos.filter((_, i) => i % 3 === 1)) * 0.62, rim: V3[] = [];
  if (lod === 2) return m;
  for (let t = 0; t < m.idx.length; t += 3) for (let k = 0; k < 3; k++) { // where the skin's edges cross the cut
    const a = m.idx[t + k] * 3, b = m.idx[t + (k + 1) % 3] * 3, p = m.pos[a + 1], q = m.pos[b + 1]; if (p > y || q <= y) continue;
    const s = (y - p) / (q - p); rim.push([m.pos[a] + (m.pos[b] - m.pos[a]) * s, y, m.pos[a + 2] + (m.pos[b + 2] - m.pos[a + 2]) * s]);
  }
  const top = Math.max(...rim.map(p => p[2])), wide = Math.max(...rim.map(p => Math.abs(p[0]))), turn = (p: V3): number => (Math.atan2(p[2] - top * 0.45, p[0]) + 2.5 * Math.PI) % (2 * Math.PI); rim.sort((a, b) => turn(a) - turn(b));
  // Round from the foot's right to its left, and down to the shelf at both.
  rim.unshift([rim[0][0], y, 0]); rim.push([rim[rim.length - 1][0], y, 0]);
  // The skin past the cut goes back to it, inside the crumb.
  for (let i = 0; i < m.pos.length; i += 3) if (m.pos[i + 1] > y) { const s = y / m.pos[i + 1]; m.pos[i] *= s; m.pos[i + 1] = y - 0.004; m.pos[i + 2] *= s; }
  const face = (k: number, dy: number, cell: number, dark: boolean): void => {
    const pts = rim.map(([x, , z]): V3 => [x * k, y + dy, top * 0.48 + (z - top * 0.48) * k]), up: V3 = [0, 1, 0], v = (p: V3): number => dark ? m.vert(p, up, paint('#b5793a')) : crustVert(m, p, up, cell, 0.5 - p[0] / wide * 0.48, 1 - p[2] / top * 0.96), mid = v([0, y + dy, top * 0.48]), ring = pts.map(v);
    for (let i = 0; i < ring.length; i++) m.idx.push(mid, ring[(i + 1) % ring.length], ring[i]);
  };
  face(1, 0, 0, true); face(0.93, 0.005, CELL.crumb, false); return m;
}
/** A wicker basket, oval: `rx` along the shop window, `ry` deep, open at the top. Its bottom is filled by what lies in it. */
export function basket(m: KitMesh, x: number, y: number, z: number, rx: number, ry: number, h: number): void {
  const n = [20, 10, 6][m.lod], ring = (k: number, up: number): V3[] => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [x + rx * k * Math.cos(a), y + ry * k * Math.sin(a), z + up]; });
  if (m.lod === 2) { m.loft([ring(0.84, 0), ring(1, h)], CANE); m.loft([ring(0.98, h), ring(0.9, h * 0.5)], CANE_DARK, { cap1: true }); return; }
  // Each stretch of wall is a cell of its own on the sheet, so that the weave goes round without a seam.
  for (let i = 0; i < n; i++) {
    const c = [i, i + 1].map(q => { const a = q / n * Math.PI * 2; return { x: Math.cos(a), y: Math.sin(a) }; }), per = 40 / n / 8 * (n === 20 ? 1 : 0.5), from = (i % Math.round(1 / per)) * per;
    const at = (s: number, up: number): number => { const k = 0.84 + 0.16 * up, q = c[s]; return crustVert(m, [x + rx * k * q.x, y + ry * k * q.y, z + h * up], unit([q.x / rx, q.y / ry, 1.5]), CELL.weave, from + s * per, 1 - up); };
    const a = at(0, 0), b = at(1, 0), d = at(1, 1), e = at(0, 1); m.idx.push(a, b, d, a, d, e);
  }
  m.loft([ring(1, h), ring(0.9, h * 0.35)], CANE_DARK, { cap1: true });
  if (m.lod === 0) { const path = ring(1, h); m.tube([...path, path[0]], 0.008, CANE, { seg: 5 }); }
}
/** How one basket is heaped with one kind: [across, deep, up, turn] in metres and radians, the first ones at the foot. */
const HEAPS = {
  loaf: [[0.004, 0.05, 0.034, 1.53], [-0.004, -0.062, 0.03, 1.61]], long: [[0, 0.075, 0.03, 1.5], [0, 0.015, 0.03, 1.62], [0, -0.05, 0.03, 1.55], [0.02, 0.045, 0.075, 1.66], [-0.01, -0.02, 0.075, 1.5]],
  small: [[-0.105, 0.03, 0, 0.3], [0, 0.065, 0, 1.9], [0.105, 0.03, 0, 1.1], [-0.055, -0.05, 0.005, 2.2], [0.06, -0.05, 0.005, 0.7], [-0.045, 0.02, 0.05, 1.4], [0.05, 0.015, 0.052, 2.6]],
  curl: [[-0.075, 0.032, 0.022, 1.3], [0.075, 0.03, 0.022, 1.85], [-0.075, -0.045, 0.02, 1.8], [0.075, -0.045, 0.02, 1.3], [0, 0.045, 0.05, 1.62], [0.005, -0.02, 0.066, 1.4]],
} as const;
export function pile(m: KitMesh, name: BreadName, x: number, y: number, z: number, seed: number, coarser = 0): void {
  const heap = HEAPS[name === 'baguette' ? 'long' : name === 'croissant' ? 'curl' : /Roll|bun/.test(name) ? 'small' : 'loaf'], one = bake(m.lod, name, coarser), flip = seed % 2 ? -1 : 1;
  for (const [dx, dy, dz, yaw] of m.lod === 2 ? heap.slice(-2) : heap) m.add(one, { at: [x + dx * flip, y + dy, z + dz], yaw: yaw * flip, s: heap === HEAPS.loaf ? 0.93 : 1 });
}
