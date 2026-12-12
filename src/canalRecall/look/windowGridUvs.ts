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
