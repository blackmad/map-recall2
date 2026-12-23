/**
 * Wall-aligned metre UVs for the shader window grid (feedback 4c7e50dc, David 12-11, Overtoom 283 / Reade: "what's
 * happening with the texture/windows on this building?").
 *
 * Cause: an unlisted wall of a large recipe (`otherWalls` unphotographed → `windowGrid`, 103 of the 179 installed
 * large GLBs) is painted by `cityWindowGrid` from the GLB's metre UVs, and the exporter gave those walls box UVs
 * (export-glb `metreBoxUvs`): u is world x or world z, whichever axis the triangle faces most. A wall that is not
 * aligned to the GLB axes therefore drew its 3 m bays stretched by 1/cos of its angle, and at every jog where the
 * 3DBAG wall turns through 45° the projection flipped axis, so the two faces of one wall drew two unrelated grids
 * (windows doubled and cut at the seam).
 *
 * The fix: u runs along the wall (the horizontal tangent of the triangle's normal, quantised to 0.05° so coplanar
 * triangles share one exactly and weld), v is height. Parallel faces of one stepped wall share one phase, so the bays
 * line up across a jog. Only the `_grid` buckets take these UVs; `GRID_WALL_UVS=0` (or
 * `globalThis.__canalRecallGridWallUvs = false`) exports exactly the bytes of before.
 */

/** Default on; `GRID_WALL_UVS=0` or `globalThis.__canalRecallGridWallUvs = false` turns it off. */
export function gridWallUvsOn(): boolean {
  const g = (globalThis as {__canalRecallGridWallUvs?: boolean}).__canalRecallGridWallUvs;
  if (typeof g === 'boolean') return g;
  const env = (globalThis as {process?: {env?: Record<string, string | undefined>}}).process?.env;
  return env?.GRID_WALL_UVS !== '0';
}

/** Tangent quantum (radians): 0.05°. */
const QUANT = (0.05 * Math.PI) / 180;
/** Faces steeper than this (|normal.y|) are walls; the rest keep the box projection (x by z). */
const WALL_MAX_NY = 0.7;

/** Per-vertex (u, v) metres for a non-indexed triangle list (glTF frame: y up). */
export function wallGridUvs(positions: ArrayLike<number>): number[] {
  const uv: number[] = [];
  for (let i = 0; i < positions.length; i += 9) {
    const ax = positions[i], ay = positions[i + 1], az = positions[i + 2];
    const e1 = [positions[i + 3] - ax, positions[i + 4] - ay, positions[i + 5] - az];
    const e2 = [positions[i + 6] - ax, positions[i + 7] - ay, positions[i + 8] - az];
    const nx = e1[1] * e2[2] - e1[2] * e2[1], ny = e1[2] * e2[0] - e1[0] * e2[2], nz = e1[0] * e2[1] - e1[1] * e2[0];
    const len = Math.hypot(nx, ny, nz) || 1;
    if (Math.abs(ny) / len > WALL_MAX_NY) {
      for (let k = 0; k < 3; k++) uv.push(positions[i + 3 * k], positions[i + 3 * k + 2]);
      continue;
    }
    // viewer outside facing the wall: right = (n.z, 0, -n.x)
    const a = Math.round(Math.atan2(nz, nx) / QUANT) * QUANT;
    const rx = Math.sin(a), rz = -Math.cos(a);
    for (let k = 0; k < 3; k++) {
      const px = positions[i + 3 * k], py = positions[i + 3 * k + 1], pz = positions[i + 3 * k + 2];
      uv.push(px * rx + pz * rz, py);
    }
  }
  return uv;
}

/**
 * A triangle list split into flat wall faces: triangles in one plane (0.5° and 3 cm) that touch. Each face is a list of triangle
 * numbers. Roofs and flats are left out.
 */
export function wallFaces(positions: ArrayLike<number>): number[][] {
  const planes = new Map<string, number[]>(), n = positions.length / 9;
  const normal = (t: number): [number, number, number] => {
    const p = (k: number) => positions[t * 9 + k], a = [p(3) - p(0), p(4) - p(1), p(5) - p(2)], b = [p(6) - p(0), p(7) - p(1), p(8) - p(2)];
    const x = a[1] * b[2] - a[2] * b[1], y = a[2] * b[0] - a[0] * b[2], z = a[0] * b[1] - a[1] * b[0], l = Math.hypot(x, y, z) || 1;
    return [x / l, y / l, z / l];
  };
  const known: { nx: number; nz: number; d: number; key: string }[] = [];
  for (let t = 0; t < n; t++) {
    const [nx, ny, nz] = normal(t); if (Math.abs(ny) > WALL_MAX_NY || !(nx || nz)) continue;
    const l = Math.hypot(nx, nz), x = nx / l, z = nz / l, d = x * positions[t * 9] + z * positions[t * 9 + 2];
    let k = known.find(q => q.nx * x + q.nz * z > 0.99996 && [0, 3, 6].every(i => Math.abs(q.nx * positions[t * 9 + i] + q.nz * positions[t * 9 + i + 2] - q.d) < 0.03));
    if (!k) known.push(k = { nx: x, nz: z, d, key: String(known.length) });
    (planes.get(k.key) ?? planes.set(k.key, []).get(k.key)!).push(t);
  }
  const out: number[][] = [];
  for (const [key, tris] of planes) {
    const { nx, nz } = known[Number(key)], to = (t: number, k: number): [number, number] => [positions[t * 9 + k * 3] * nz - positions[t * 9 + k * 3 + 2] * nx, positions[t * 9 + k * 3 + 1]];
    const parent = tris.map((_, i) => i), find = (i: number): number => parent[i] === i ? i : (parent[i] = find(parent[i]));
    const p2 = tris.map(t => [to(t, 0), to(t, 1), to(t, 2)]), bb = p2.map(p => [Math.min(p[0][0], p[1][0], p[2][0]), Math.max(p[0][0], p[1][0], p[2][0]), Math.min(p[0][1], p[1][1], p[2][1]), Math.max(p[0][1], p[1][1], p[2][1])]);
    // two triangles touch when a stretch of an edge is shared, also where a corner of one lies half way along the other's edge
    const touch = (i: number, j: number): boolean => {
      for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
        const p = p2[i][a], q = p2[i][(a + 1) % 3], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 0.02) continue;
        const ux = (q[0] - p[0]) / l, uy = (q[1] - p[1]) / l, r = p2[j][b], s = p2[j][(b + 1) % 3];
        if (Math.abs((r[0] - p[0]) * uy - (r[1] - p[1]) * ux) > 0.01 || Math.abs((s[0] - p[0]) * uy - (s[1] - p[1]) * ux) > 0.01) continue;
        const m = (r[0] - p[0]) * ux + (r[1] - p[1]) * uy, o = (s[0] - p[0]) * ux + (s[1] - p[1]) * uy;
        if (Math.min(l, Math.max(m, o)) - Math.max(0, Math.min(m, o)) > 0.02) return true;
      }
      return false;
    };
    for (let i = 0; i < tris.length; i++) for (let j = i + 1; j < tris.length; j++) {
      if (bb[i][0] > bb[j][1] + 0.01 || bb[j][0] > bb[i][1] + 0.01 || bb[i][2] > bb[j][3] + 0.01 || bb[j][2] > bb[i][3] + 0.01 || find(i) === find(j)) continue;
      if (touch(i, j)) parent[find(i)] = find(j);
    }
    const groups = new Map<number, number[]>(); tris.forEach((t, i) => { const r = find(i); (groups.get(r) ?? groups.set(r, []).get(r)!).push(t); });
    out.push(...groups.values());
  }
  return out;
}
