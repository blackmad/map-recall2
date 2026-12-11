// One draw for every pyramidal cap (pyramidal-roofs-source.js). Each cap was its own mesh, material and draw (plus its
// shadow draw), never frustum-culled: 10 draws for 67 triangles at the Westerkerk frame-counts pose, 7 for 47 on the
// belt (frame counts 2026-12-11). The visible caps merge into one geometry in the first cap's east/north/up metres,
// their colour per vertex, so they draw in one call with the same program family. `?capsMerge=0` restores a mesh each.

type G = { location?: { search?: string }; __canalRecallCapsMerge?: boolean };

/** Default on; `?capsMerge=0` (or the global false) draws a mesh per cap as before. */
export function capsMergeOn(): boolean {
  const g = globalThis as G;
  if (typeof g.__canalRecallCapsMerge === 'boolean') return g.__canalRecallCapsMerge;
  return !/[?&]capsMerge=0\b/.test(g.location?.search ?? '');
}

/** One cap: local east/north/up metres about its mercator origin, scaled by `units` mercator units a metre (north flipped). */
export interface CapPart {
  positions: ArrayLike<number>;
  indices: ArrayLike<number>;
  /** Linear RGB. */
  colour: readonly [number, number, number];
  /** The cap's mercator origin (x, y, z). */
  origin: readonly [number, number, number];
  units: number;
}

export interface MergedCaps {
  positions: Float32Array;
  colours: Float32Array;
  indices: Uint32Array;
  /** The merged geometry's mercator origin and scale: the first part's. */
  origin: [number, number, number];
  units: number;
  triangles: number;
}

/**
 * Merge caps into one geometry about the first cap's origin. A vertex keeps its mercator position exactly (up to
 * float32 of metres a few km from the origin): x' = (o_i.x - o.x) / u + x u_i / u, y' = -(o_i.y - o.y) / u + y u_i / u.
 */
export function mergeCaps(parts: readonly CapPart[]): MergedCaps | null {
  if (!parts.length) return null;
  const o = parts[0].origin, u = parts[0].units;
  let verts = 0, idx = 0;
  for (const p of parts) { verts += p.positions.length / 3; idx += p.indices.length; }
  const positions = new Float32Array(verts * 3), colours = new Float32Array(verts * 3), indices = new Uint32Array(idx);
  let v = 0, k = 0;
  for (const p of parts) {
    const s = p.units / u, dx = (p.origin[0] - o[0]) / u, dy = -(p.origin[1] - o[1]) / u, dz = (p.origin[2] - o[2]) / u;
    const n = p.positions.length / 3;
    for (let i = 0; i < n; i++) {
      const a = (v + i) * 3, b = i * 3;
      positions[a] = dx + p.positions[b] * s;
      positions[a + 1] = dy + p.positions[b + 1] * s;
      positions[a + 2] = dz + p.positions[b + 2] * s;
      colours[a] = p.colour[0]; colours[a + 1] = p.colour[1]; colours[a + 2] = p.colour[2];
    }
    for (let i = 0; i < p.indices.length; i++) indices[k + i] = p.indices[i] + v;
    v += n; k += p.indices.length;
  }
  return { positions, colours, indices, origin: [o[0], o[1], o[2]], units: u, triangles: idx / 3 };
}
