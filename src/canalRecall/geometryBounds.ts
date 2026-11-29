// Plain-array geometry bounds for the streaming installs (docs/perf-motion-stutter-20261016.md).

/** three.js `computeBoundingSphere` for a plain xyz Float32Array: the same box centre and radius, without attribute accessors. */
export function boundingSphereOf(positions: ArrayLike<number>): { center: [number, number, number]; radius: number } {
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
  const n = positions.length;
  for (let i = 0; i < n; i += 3) {
    const x = positions[i], y = positions[i + 1], z = positions[i + 2];
    if (x < x0) x0 = x; if (y < y0) y0 = y; if (z < z0) z0 = z;
    if (x > x1) x1 = x; if (y > y1) y1 = y; if (z > z1) z1 = z;
  }
  // Box3.getCenter: (min + max) * 0.5, in doubles as three does.
  const cx = (x0 + x1) * 0.5, cy = (y0 + y1) * 0.5, cz = (z0 + z1) * 0.5;
  let r2 = 0;
  for (let i = 0; i < n; i += 3) {
    const dx = cx - positions[i], dy = cy - positions[i + 1], dz = cz - positions[i + 2];
    const d = dx * dx + dy * dy + dz * dz;
    if (d > r2) r2 = d;
  }
  return { center: [cx, cy, cz], radius: Math.sqrt(r2) };
}

/**
 * `?fastBounds` (lane r25-f, 2026-11-29; default on, `=0` or `window.__canalRecallFastBounds = false` off): the streaming
 * installs (baked coarse cells, far shells, a chunk's ground lift) measure their bounding sphere from the plain position
 * array instead of three's `computeBoundingSphere`, whose per-vertex `getX/getY/getZ` accessors were 160 of a free ride's
 * 230 ms of baked-cell installs (11.6 ms an install at p50, 21 ms worst, each one frame). Off: three's own call.
 */
export function fastBoundsFlag(): boolean {
  const g = globalThis as { __canalRecallFastBounds?: boolean | string; location?: { search?: string } };
  const m = /[?&]fastBounds=([^&]*)/.exec(g.location?.search ?? '');
  const asked = g.__canalRecallFastBounds ?? (m ? m[1] : null);
  return !(asked === false || asked === '0' || asked === 'false' || asked === 'off');
}

type SphereGeometry = {
  attributes?: { position?: { array?: ArrayLike<number> | null; itemSize?: number; normalized?: boolean; isInterleavedBufferAttribute?: boolean } };
  morphAttributes?: { position?: unknown[] };
  boundingSphere: { center?: { set(x: number, y: number, z: number): unknown }; radius: number } | null;
  computeBoundingSphere(): void;
};

/**
 * `geometry.computeBoundingSphere()`, from the plain array when the position attribute is a plain, non-normalized xyz
 * array without morph targets (the same box centre and radius as three: boundingSphereOf). Anything else, an empty
 * array, a NaN radius (three logs it) or `fast` false: three's own call.
 */
export function computeBoundingSphereFast(THREE: { Sphere?: new () => any }, geometry: SphereGeometry, fast = true): void {
  const p = geometry.attributes?.position;
  // Not a full three geometry (test stand-ins: no attributes, no Sphere, a sphere without a centre): three's own call.
  const reuse = geometry.boundingSphere;
  if (reuse ? typeof reuse.center?.set !== 'function' : typeof THREE.Sphere !== 'function') { geometry.computeBoundingSphere(); return; }
  const array = p?.array;
  if (!fast || !p || !array || !array.length || p.itemSize !== 3 || p.normalized || p.isInterleavedBufferAttribute || geometry.morphAttributes?.position?.length) { geometry.computeBoundingSphere(); return; }
  const s = boundingSphereOf(array as Float32Array);
  if (Number.isNaN(s.radius)) { geometry.computeBoundingSphere(); return; }
  const sphere = geometry.boundingSphere ??= new THREE.Sphere!();
  sphere.center!.set(s.center[0], s.center[1], s.center[2]);
  sphere.radius = s.radius;
}
