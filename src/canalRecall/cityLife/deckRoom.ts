// Where something can stand on a houseboat: read off the boat the game really draws, so nothing goes through a cabin.
import type { KitTri } from '../landmarkKits';

type P2 = readonly [number, number];
/** The heights a boat stands under, looked at from above in cells; -Infinity where there is no boat. */
export interface DeckMap { x0: number; y0: number; nx: number; ny: number; cell: number; top: Float32Array }
export const CELL_M = 0.15;
/** A deck lies this far over the water, m; higher is a cabin's or a hold's roof (houseboatShape.ts DECK_MAX_M). */
export const DECK = [0.35, 1.35] as const;

export function deckMap(tris: readonly KitTri[], cell = CELL_M): DeckMap {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const t of tris) for (const [x, y] of t.p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const nx = Math.max(1, Math.ceil((x1 - x0) / cell)), ny = Math.max(1, Math.ceil((y1 - y0) / cell)), top = new Float32Array(nx * ny).fill(-Infinity);
  const put = (x: number, y: number, z: number) => { const i = Math.floor((x - x0) / cell), j = Math.floor((y - y0) / cell); if (i >= 0 && j >= 0 && i < nx && j < ny && z > top[j * nx + i]) top[j * nx + i] = z; };
  for (const { p: [a, b, c] } of tris) {
    // Upright faces cover no cell's middle: walk every edge as well, or a railing would not be seen.
    for (const [p, q] of [[a, b], [b, c], [c, a]] as const) { const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / (cell / 2)); for (let k = 0; k <= n; k++) { const t = n ? k / n : 0; put(p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1]), n ? p[2] + t * (q[2] - p[2]) : Math.max(p[2], q[2])); } }
    const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(d) < 1e-9) continue;
    const i0 = Math.floor((Math.min(a[0], b[0], c[0]) - x0) / cell), i1 = Math.floor((Math.max(a[0], b[0], c[0]) - x0) / cell), j0 = Math.floor((Math.min(a[1], b[1], c[1]) - y0) / cell), j1 = Math.floor((Math.max(a[1], b[1], c[1]) - y0) / cell);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = x0 + (i + 0.5) * cell, y = y0 + (j + 0.5) * cell, u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d, v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d;
      if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) put(x, y, u * a[2] + v * b[2] + (1 - u - v) * c[2]);
    }
  }
  return { x0, y0, nx, ny, cell, top };
}
export const heightAt = (m: DeckMap, x: number, y: number): number => { const i = Math.floor((x - m.x0) / m.cell), j = Math.floor((y - m.y0) / m.cell); return i < 0 || j < 0 || i >= m.nx || j >= m.ny ? -Infinity : m.top[j * m.nx + i]; };

/** The height of the level floor under a circle, or null where it is not level, not there, or outside `range`. */
export function floorUnder(m: DeckMap, [x, y]: P2, r: number, range: readonly [number, number] = DECK, slack = 0.05): number | null {
  const z = heightAt(m, x, y);
  if (z < range[0] || z > range[1]) return null;
  for (let dy = -r; dy <= r + 1e-9; dy += m.cell) for (let dx = -r; dx <= r + 1e-9; dx += m.cell) if (dx * dx + dy * dy <= r * r && Math.abs(heightAt(m, x + dx, y + dy) - z) > slack) return null;
  return z;
}
export interface WallSpot { at: P2; /** The deck's height. */ floor: number; /** The way out from the wall, radians. */ out: number }
/** Places against a wall at least `tall` m high, with room `r` in front; the wall as wide as the thing. */
export function wallSpots(m: DeckMap, r: number, half: number, tall: number): WallSpot[] {
  const spots: WallSpot[] = [];
  for (let j = 1; j < m.ny - 1; j += 2) for (let i = 1; i < m.nx - 1; i += 2) {
    const x = m.x0 + (i + 0.5) * m.cell, y = m.y0 + (j + 0.5) * m.cell, floor = floorUnder(m, [x, y], r);
    if (floor === null) continue;
    for (let k = 0; k < 24; k++) {
      const a = k * Math.PI / 12, c = Math.cos(a), s = Math.sin(a), wall = (d: number, t: number) => heightAt(m, x + c * d - s * t, y + s * d + c * t) >= floor + tall;
      // The wall begins at the same distance at the thing's middle and at both its ends.
      let d = r; while (d < r + 0.5 && !wall(d, 0)) d += 0.03;
      if (d >= r + 0.5 || ![-half, half].every(t => wall(d + 0.1, t) && !wall(d - 0.12, t))) continue;
      spots.push({ at: [x + c * d, y + s * d], floor, out: a + Math.PI }); break;
    }
  }
  return spots;
}
