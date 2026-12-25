// An area drawn far past its cell must bring its own shoreline.
//
// An OSM park or square is drawn whole by the one cell that owns it, and the water it lies over is cut out by that
// cell's mask in the shader (gameGround.ts CUT). The mask ends a margin past the cell; beyond it the texture repeats its
// last texel, so the Sloterpark (owned by -6_-1) laid half a kilometre of grass over the Sloterplas and the lake was
// gone from its south shore (found 2026-12-22 behind the I amsterdam letters; 36 cells, 39 areas, 72 ha of water in the
// city). Past the mask the triangles themselves are cut to the water's outline here.
import polygonClipping, { type Polygon } from 'polygon-clipping';
import earcut from 'earcut';
import { emptyMesh, vertex, type MeshArrays } from './drape.js';
import type { Vec2 } from './surface.js';
import type { WaterGeometry } from './water.js';

type Box = readonly [number, number, number, number];

interface Pool { rings: Vec2[][]; box: Box }

const boxOf = (r: readonly Vec2[]): Box => r.reduce<[number, number, number, number]>((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [Infinity, Infinity, -Infinity, -Infinity]);
const meets = (a: Box, b: Box): boolean => a[0] <= b[2] && b[0] <= a[2] && a[1] <= b[3] && b[1] <= a[3];
const closed = (r: readonly Vec2[]): [number, number][] => [...r, r[0]].map(p => [p[0], p[1]]);

function within(pool: Pool, x: number, y: number): boolean {
  let c = false;
  for (const r of pool.rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
  return c;
}

/**
 * `m` without its parts over `water` outside `mask` (the box the shader's water mask covers; null: no mask at all).
 * The same mesh comes back when nothing lies out there. `cut`: triangles dropped or trimmed.
 */
export function cutPastMask(m: MeshArrays, mask: Box | null, water: readonly WaterGeometry[]): { mesh: MeshArrays; cut: number } {
  const p = m.positions, out = (b: Box) => !mask || b[0] < mask[0] || b[1] < mask[1] || b[2] > mask[2] || b[3] > mask[3];
  let all: Box = [Infinity, Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i += 3) all = [Math.min(all[0], p[i]), Math.min(all[1], p[i + 1]), Math.max(all[2], p[i]), Math.max(all[3], p[i + 1])];
  if (!m.indices.length || !out(all)) return { mesh: m, cut: 0 };
  const pools: Pool[] = water.flatMap(w => w.polygons).filter(r => r.length && r[0].length > 2).map(rings => ({ rings, box: boxOf(rings[0]) })).filter(q => meets(q.box, all));
  if (!pools.length) return { mesh: m, cut: 0 };
  const mesh: MeshArrays = { positions: m.positions.slice(), uvs: m.uvs.slice(), indices: [], ...(m.colors ? { colors: m.colors.slice() } : {}) };
  let cut = 0;
  for (let t = 0; t < m.indices.length; t += 3) {
    const [i, j, k] = [m.indices[t], m.indices[t + 1], m.indices[t + 2]], tri: Vec2[] = [i, j, k].map(v => [p[3 * v], p[3 * v + 1]]), box = boxOf(tri);
    const near = out(box) ? pools.filter(q => meets(q.box, box)) : [];
    // A shore line through the triangle's box: cut exactly. None: the triangle is all wet or all dry.
    const shore = near.filter(q => q.rings.some(r => r.some((a, n) => meets(boxOf([a, r[(n + 1) % r.length]]), box))));
    const cx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3, cy = (tri[0][1] + tri[1][1] + tri[2][1]) / 3;
    if (near.some(q => !shore.includes(q) && within(q, cx, cy))) { cut++; continue; }
    if (!shore.length) { mesh.indices.push(i, j, k); continue; }
    let left: Polygon[];
    try { left = polygonClipping.difference([closed(tri)], ...shore.map(q => q.rings.map(closed) as Polygon)); } catch { mesh.indices.push(i, j, k); continue; }
    const [a, b, c] = tri, d = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (Math.abs(d) < 1e-9) continue;
    cut++;
    for (const poly of left) {
      const rings = poly.map(r => r.slice(0, -1)), flat: number[] = [], holes: number[] = [];
      for (const r of rings) { if (flat.length) holes.push(flat.length / 2); for (const q of r) flat.push(q[0], q[1]); }
      const base = mesh.positions.length / 3, idx = earcut(flat, holes.length ? holes : undefined, 2);
      for (let n = 0; n < flat.length; n += 2) {
        const x = flat[n], y = flat[n + 1], v = ((x - a[0]) * (c[1] - a[1]) - (y - a[1]) * (c[0] - a[0])) / d, w = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / d, u = 1 - v - w;
        const mix = (arr: readonly number[], size: number, at: number) => u * arr[size * i + at] + v * arr[size * j + at] + w * arr[size * k + at];
        mesh.positions.push(x, y, mix(p, 3, 2)); mesh.uvs.push(mix(m.uvs, 2, 0), mix(m.uvs, 2, 1));
        if (m.colors && mesh.colors) mesh.colors.push(mix(m.colors, 3, 0), mix(m.colors, 3, 1), mix(m.colors, 3, 2));
      }
      for (let n = 0; n < idx.length; n += 3) {
        const [e, f, g] = [idx[n], idx[n + 1], idx[n + 2]], turn = (flat[2 * f] - flat[2 * e]) * (flat[2 * g + 1] - flat[2 * e + 1]) - (flat[2 * f + 1] - flat[2 * e + 1]) * (flat[2 * g] - flat[2 * e]);
        // The same way round as the triangle it came from.
        if (turn * d >= 0) mesh.indices.push(base + e, base + f, base + g); else mesh.indices.push(base + e, base + g, base + f);
      }
    }
  }
  if (!cut) return { mesh: m, cut };
  // Drop the vertices nothing uses any more.
  const packed = emptyMesh(!!m.colors), at = new Map<number, number>();
  for (const v of mesh.indices) {
    let n = at.get(v);
    if (n === undefined) {
      const col = mesh.colors; n = vertex(packed, mesh.positions[3 * v], mesh.positions[3 * v + 1], mesh.positions[3 * v + 2], col ? [col[3 * v], col[3 * v + 1], col[3 * v + 2]] : undefined);
      packed.uvs[2 * n] = mesh.uvs[2 * v]; packed.uvs[2 * n + 1] = mesh.uvs[2 * v + 1]; at.set(v, n);
    }
    packed.indices.push(n);
  }
  return { mesh: packed, cut };
}
