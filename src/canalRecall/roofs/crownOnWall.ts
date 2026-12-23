// Does the planned roof put a crown (a gable's or cornice's trim) on this wall?

import type { RoofTri } from '../roofMesh.js';

type WallLine = { x0: number; y0: number; x1: number; y1: number; nx: number; ny: number; len: number };

/** How far above the eaves the crown's trim must reach, and how far off the wall line it may stand (m). */
const ABOVE_M = 0.35, OFF_M = 0.6;

/** True when trim that rises above the eaves (`h0`) stands along the wall over at least half its length. Edge boards of a
 *  roof that merely ends here rise above the eaves as well, but they follow the slope: they do not reach both halves high. */
export function crownOnWall(roof: readonly RoofTri[], wall: WallLine, h0: number): boolean {
  const ux = (wall.x1 - wall.x0) / wall.len, uy = (wall.y1 - wall.y0) / wall.len;
  let lo = Infinity, hi = -Infinity;
  for (const t of roof) {
    if (t.part !== 'trim') continue;
    const on = t.p.every(([x, y]) => Math.abs((x - wall.x0) * wall.nx + (y - wall.y0) * wall.ny) < OFF_M);
    if (!on) continue;
    for (const [x, y, z] of t.p) if (z > h0 + ABOVE_M) { const a = (x - wall.x0) * ux + (y - wall.y0) * uy; if (a > -OFF_M && a < wall.len + OFF_M) { lo = Math.min(lo, a); hi = Math.max(hi, a); } }
  }
  return hi - lo >= wall.len / 2;
}
