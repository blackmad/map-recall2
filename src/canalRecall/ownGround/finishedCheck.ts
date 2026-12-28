/** Compares a cell read back from its finished file with the cell as built: every triangle, in any order. Pure; for the builder and tests. */
import type { BuiltCell } from './groundCell.js';
import type { CompactMesh } from './compactMesh.js';
import { GRID_XY } from './finishedCell.js';

/** Half a grid step in x and y, half a millimetre in z, and what Float32 loses this far from the origin. */
const NEAR = [0.5 / GRID_XY + 1e-3, 0.5 / GRID_XY + 1e-3, 0.5e-3 + 1e-3];
const NORMAL_OFF = 3;
/** Half a millimetre of a texture place `u`, and Float32's own rounding: road paint has its place in the city there, and 9 km out Float32 steps by a millimetre. */
export const uvOff = (u: number): number => 0.5e-3 + 1e-4 + Math.abs(u) * 2 ** -24;

/** A triangle's three corners in one fixed order of its places, as [place key, vertex]. */
function triangles(m: CompactMesh, step: readonly number[]): Map<string, number[][]> {
  const out = new Map<string, number[][]>(), at = (v: number): string => [0, 1, 2].map(k => Math.round(m.positions[v * 3 + k] * step[k])).join();
  for (let t = 0; t < m.indices.length; t += 3) {
    const v = [m.indices[t], m.indices[t + 1], m.indices[t + 2]], p = v.map(at);
    if (p[0] === p[1] || p[1] === p[2] || p[0] === p[2]) continue;
    // Turned so the smallest place comes first: the winding stays.
    const first = p[0] < p[1] && p[0] < p[2] ? 0 : p[1] < p[2] ? 1 : 2, turned = [0, 1, 2].map(k => v[(first + k) % 3]), key = [0, 1, 2].map(k => p[(first + k) % 3]).join('|');
    const l = out.get(key); if (l) l.push(turned); else out.set(key, [turned]);
  }
  return out;
}

/** What differs, one line each; empty when the two draw the same ground. */
export function compareCells(built: BuiltCell, read: BuiltCell): string[] {
  const wrong: string[] = [], step = [GRID_XY, GRID_XY, 1000], layers = built.layers as unknown as Record<string, CompactMesh | undefined>, back = read.layers as unknown as Record<string, CompactMesh | undefined>;
  for (const name of new Set([...Object.keys(layers), ...Object.keys(back)])) {
    const a = layers[name], b = back[name], ta = a ? triangles(a, step) : new Map<string, number[][]>(), tb = b ? triangles(b, step) : new Map<string, number[][]>();
    let missing = 0, moved = 0, bent = 0, painted = 0;
    for (const [key, list] of ta) {
      const others = tb.get(key) ?? [];
      if (others.length !== list.length) { missing += Math.abs(list.length - others.length); continue; }
      list.forEach((tri, i) => tri.forEach((v, c) => {
        const w = others[i][c], near = (x: ArrayLike<number> | undefined, y: ArrayLike<number> | undefined, n: number, by: number | ((x: number) => number)): boolean => !x === !y && (!x || Array.from({ length: n }, (_, k) => Math.abs(x[v * n + k] - y![w * n + k]) <= (typeof by === 'number' ? by : by(x[v * n + k]))).every(Boolean));
        if (![0, 1, 2].every(k => Math.abs(a!.positions[v * 3 + k] - b!.positions[w * 3 + k]) <= NEAR[k])) moved++;
        if (!near(a!.normals, b!.normals, 3, NORMAL_OFF)) bent++;
        if (!near(a!.colors, b!.colors, 3, 0) || !near(a!.look, b!.look, a!.look ? a!.look.length / (a!.positions.length / 3) : 0, 0) || !near(a!.uvs, b!.uvs, 2, uvOff)) painted++;
      }));
    }
    for (const [key, list] of tb) if (!ta.has(key)) missing += list.length;
    if (missing || moved || bent || painted) wrong.push(`${name}: ${missing} triangles missing or added, corners moved ${moved}, normals off ${bent}, colour or look off ${painted}`);
  }
  if (!built.mask !== !read.mask || built.mask && (built.mask.texels.length !== read.mask!.texels.length || built.mask.texels.some((t, i) => t !== read.mask!.texels[i]))) wrong.push('mask');
  return wrong;
}
