// The lamp Amsterdam hangs over its streets, a pale half dome with its light in a dark flat underside, and the wire it hangs
// on (lane street-realism, 2026-12-23), after the street panoramas. Metres, z up; 0 is the wire at the lamp.
import type { CarMesh, V3 } from '../parkedCars/carModels.js';
import { SAG_M } from './extract.js';

const lin = (hex: string): V3 => [1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2) as unknown as V3;
const SHELL = lin('#c3c8c7'), UNDER = lin('#3a3d3f'), PANEL = lin('#8f9390'), HOOK = lin('#6d7274'), WIRE = lin('#3c4043');
const RADIUS = 0.3, DOME = 0.24, HANG = 0.1, WIRE_R = 0.011;
const cache = new Map<string, CarMesh>();
/** `lamp`, `wire-<metres>` (along +x, rising to where it is fixed) or `level-<metres>`. */
export function lightMesh(id: string, lo = false): CarMesh {
  const key = `${id}${lo}`, hit = cache.get(key); if (hit) return hit;
  const p: number[] = [], n: number[] = [], c: number[] = [], v = (q: V3, m: V3, col: V3): void => { p.push(...q); n.push(...m); c.push(...col); };
  if (id === 'lamp') {
    const sides = lo ? 8 : 14, rings = lo ? 2 : 4, base = -HANG - DOME, ring = (j: number, k: number): { q: V3; m: V3 } => { const e = j / rings * Math.PI / 2, a = k / sides * 2 * Math.PI, r = Math.cos(e), m: V3 = [Math.cos(a) * r, Math.sin(a) * r, Math.sin(e)]; return { q: [m[0] * RADIUS, m[1] * RADIUS, base + m[2] * DOME], m }; };
    for (let k = 0; k < sides; k++) {
      for (let j = 0; j < rings; j++) { const a = ring(j, k), b = ring(j, k + 1), d = ring(j + 1, k + 1), e = ring(j + 1, k); for (const q of j === rings - 1 ? [a, b, d] : [a, b, d, a, d, e]) v(q.q, q.m, SHELL); }
      const a = ring(0, k).q, b = ring(0, k + 1).q, down: V3 = [0, 0, -1]; v([0, 0, base], down, UNDER); v(b, down, UNDER); v(a, down, UNDER);
    }
    if (!lo) { const s = 0.13, z = base - 0.004, down: V3 = [0, 0, -1]; for (const q of [[-s, -s], [s, s], [s, -s], [-s, -s], [-s, s], [s, s]] as const) v([q[0], q[1], z], down, PANEL); }
    const h = 0.02; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4, b = a + Math.PI / 2, m: V3 = [Math.cos(a + Math.PI / 4), Math.sin(a + Math.PI / 4), 0], A = (z: number): V3 => [Math.cos(a) * h, Math.sin(a) * h, z], B = (z: number): V3 => [Math.cos(b) * h, Math.sin(b) * h, z]; for (const q of [A(-HANG - 0.01), B(-HANG - 0.01), B(0), A(-HANG - 0.01), B(0), A(0)]) v(q, m, HOOK); }
  } else {
    const [kind, m] = id.split('-'), length = Number(m), steps = kind === 'level' ? 1 : 2, z = (x: number) => kind === 'level' ? 0 : SAG_M * (0.7 * x / length + 0.3 * (x / length) ** 2);
    for (let i = 0; i < steps; i++) { const x0 = length * i / steps, x1 = length * (i + 1) / steps; for (let k = 0; k < 3; k++) { const at = (j: number): [number, number] => { const a = j / 3 * 2 * Math.PI + Math.PI / 2; return [Math.cos(a), Math.sin(a)]; }, a = at(k), b = at(k + 1), A = (x: number): V3 => [x, a[0] * WIRE_R, z(x) + a[1] * WIRE_R], B = (x: number): V3 => [x, b[0] * WIRE_R, z(x) + b[1] * WIRE_R], na: V3 = [0, a[0], a[1]], nb: V3 = [0, b[0], b[1]]; v(A(x0), na, WIRE); v(B(x1), nb, WIRE); v(B(x0), nb, WIRE); v(A(x0), na, WIRE); v(A(x1), na, WIRE); v(B(x1), nb, WIRE); } }
  }
  const mesh: CarMesh = { positions: Float32Array.from(p), normals: Float32Array.from(n), colours: Float32Array.from(c), triangles: p.length / 9 }; cache.set(key, mesh); return mesh;
}
