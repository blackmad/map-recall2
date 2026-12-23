// Which squares of a grid does an edge of any ring run through? Pure; a box that none does lies wholly inside or wholly
// outside every ring, so one point answers for all of it (groundCell's land under the green fills).

import type { Vec2 } from './surface.js';

/** `(x0, y0, x1, y1)`: true when a ring's edge may run through that box (never false when one does). Rings are open or closed. */
export function edgeSquares(rings: readonly (readonly Vec2[])[], size: number): (x0: number, y0: number, x1: number, y1: number) => boolean {
  const hit = new Set<number>();
  const key = (i: number, j: number) => (i + 0x100000) * 0x200000 + (j + 0x100000);
  const cell = (v: number) => Math.floor(v / size);
  for (const ring of rings) for (let k = 0, p = ring.length - 1; k < ring.length; p = k++) {
    const [ax, ay] = ring[p], [bx, by] = ring[k];
    // Column by column: the rows the edge passes within each.
    const lo = cell(Math.min(ax, bx)), hi = cell(Math.max(ax, bx));
    for (let i = lo; i <= hi; i++) {
      let y0 = Math.min(ay, by), y1 = Math.max(ay, by);
      if (hi > lo) {
        const at = (x: number) => ay + (by - ay) * Math.max(0, Math.min(1, (x - ax) / (bx - ax)));
        const u = at(i * size), v = at((i + 1) * size);
        y0 = Math.min(u, v); y1 = Math.max(u, v);
      }
      for (let j = cell(y0); j <= cell(y1); j++) hit.add(key(i, j));
    }
  }
  return (x0, y0, x1, y1) => {
    for (let i = cell(x0); i <= cell(x1); i++) for (let j = cell(y0); j <= cell(y1); j++) if (hit.has(key(i, j))) return true;
    return false;
  };
}
