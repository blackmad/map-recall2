/** Whether two convex footprints (lng/lat) share ground, each edge forgiven `slackM`. Separating axes; pure. */
import type { LngLat } from './placer.js';

export function overlaps(a: readonly LngLat[], b: readonly LngLat[], slackM = 0): boolean {
  const kx = 111320 * Math.cos(a[0][1] * Math.PI / 180), loc = (p: LngLat): [number, number] => [(p[0] - a[0][0]) * kx, (p[1] - a[0][1]) * 110540];
  const A = a.map(loc), B = b.map(loc);
  for (const P of [A, B]) for (let i = 0; i < P.length; i++) {
    const [x0, y0] = P[i], [x1, y1] = P[(i + 1) % P.length], len = Math.hypot(x1 - x0, y1 - y0) || 1, nx = (y1 - y0) / len, ny = (x0 - x1) / len;
    const span = (Q: readonly [number, number][]): [number, number] => { const d = Q.map(([x, y]) => x * nx + y * ny); return [Math.min(...d), Math.max(...d)]; };
    const [a0, a1] = span(A), [b0, b1] = span(B);
    if (a1 - slackM <= b0 || b1 - slackM <= a0) return false;
  }
  return true;
}
