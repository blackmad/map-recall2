/**
 * Terrace units clear of what a building model stands on the ground (note 3fee40d1 "floating tables, blocked doors"). The
 * permits know nothing of a model's steps, landings and decks, so a unit laid inside one is moved or goes (movedClear).
 */
import { UNIT_SIZE, type TerraceModelId } from './kit.js';
import type { UnitRow, Vec2 } from './extract.js';

/** Heights (m above the model's own ground) of the parts a table cannot stand in. Under 0.4 m is a low cafe deck, where a
 *  set sinks a little but belongs (Vondeltuin); over 1.9 m is an awning or a wall. */
export const LOW_PART_M = [0.4, 1.9] as const;

/** The level, upward-facing triangles of a model within LOW_PART_M that rest on the ground: treads, landings and decks. Not a
 *  wall's foot, nor a flower box or sill, which has an underside with air below it (Hans en Grietje, Spiegelgracht). */
export function lowTriangles(positions: ArrayLike<number>, indices: ArrayLike<number>): number[] {
  const up: { t: number; top: number; at: Vec2 }[] = [], under: { y: number; tri: number[] }[] = [];
  for (let t = 0; t + 2 < indices.length; t += 3) {
    const [a, b, c] = [indices[t] * 3, indices[t + 1] * 3, indices[t + 2] * 3], y = [positions[a + 1], positions[b + 1], positions[c + 1]], top = Math.max(...y);
    if (top < 0.25 || top > LOW_PART_M[1] || top - Math.min(...y) >= 0.05) continue;
    const facing = (positions[c] - positions[a]) * (positions[b + 2] - positions[a + 2]) - (positions[b] - positions[a]) * (positions[c + 2] - positions[a + 2]);
    const tri = [a, b, c].flatMap(i => [positions[i], positions[i + 2]]);
    if (facing < -0.002) under.push({ y: top, tri });
    else if (facing > 0.002 && top >= LOW_PART_M[0]) up.push({ t, top, at: [(tri[0] + tri[2] + tri[4]) / 3, (tri[1] + tri[3] + tri[5]) / 3] });
  }
  return up.filter(u => !under.some(d => d.y < u.top && onTriangles(u.at, [d.tri]))).flatMap(({ t }) => [indices[t], indices[t + 1], indices[t + 2]]);
}

/** Whether a point lies on one of a set of flat triangles, each six numbers (x, y three times). */
export function onTriangles(p: Vec2, tris: readonly (readonly number[])[]): boolean {
  return tris.some(([ax, ay, bx, by, cx, cy]) => {
    const s = [(bx - ax) * (p[1] - ay) - (by - ay) * (p[0] - ax), (cx - bx) * (p[1] - by) - (cy - by) * (p[0] - bx), (ax - cx) * (p[1] - cy) - (ay - cy) * (p[0] - cx)];
    return s.every(v => v >= -1e-6) || s.every(v => v <= 1e-6);
  });
}

/** A level part this large (m2) is a raised square or cafe deck that terraces stand on, not a step or a landing. */
export const DECK_MIN_M2 = 40;

/** Marks a model's low parts with their height: [x, y three times, height over the model's ground, 1 when it is a deck]. Parts
 *  at one height (to 5 cm) count together. Papillon's permit (Republica, Papaverweg) lies on a square 1.65 m over the street. */
export function withDecks(tris: readonly (readonly number[])[], heights: readonly number[]): number[][] {
  const area = new Map<number, number>(), key = (h: number) => Math.round(h * 20);
  tris.forEach(([ax, ay, bx, by, cx, cy], i) => area.set(key(heights[i]), (area.get(key(heights[i])) ?? 0) + Math.abs((bx - ax) * (cy - ay) - (by - ay) * (cx - ax)) / 2));
  return tris.map((t, i) => [...t.slice(0, 6), heights[i], area.get(key(heights[i]))! >= DECK_MIN_M2 ? 1 : 0]);
}

/** The height (cm) of the deck a unit stands on with all its points, or 0: a unit half on it, or on a step of it, is in the way. */
export function deckOf(points: readonly Vec2[], tris: readonly (readonly number[])[]): number {
  const tops = points.map(p => tris.reduce((m, t) => t[6] > m && onTriangles(p, [t]) ? t[6] : m, 0));
  const on = tops.every(h => h > 0 && Math.abs(h - tops[0]) < 0.05) && points.every(p => tris.some(t => t[7] === 1 && Math.abs(t[6] - tops[0]) < 0.05 && onTriangles(p, [t])));
  return on ? Math.round(tops[0] * 100) : 0;
}

/** The points a unit stands on, in decimetres off the terrace's anchor: its middle, then the middles of its four sides. */
export function unitPoints(row: UnitRow, model: string): Vec2[] {
  const [, x, y, yawDeg] = row, size = UNIT_SIZE[model as keyof typeof UNIT_SIZE], a = yawDeg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  const hx = (size?.halfX ?? 0.3) * 8, hy = (size?.halfY ?? 0.3) * 8; // 80 % of the half size: touching a step is not standing on it
  return [[0, 0], [hx, 0], [-hx, 0], [0, hy], [0, -hy]].map(([u, v]) => [x + u * c - v * s, y + u * s + v * c] as Vec2);
}

/** Whether a unit stands on a low part: its middle does, and a side each way. A ledge narrower than the set carries none. */
export function standsOnModel(row: UnitRow, model: TerraceModelId | string, low: (p: Vec2) => boolean): boolean {
  const [middle, ax, bx, ay, by] = unitPoints(row, model);
  return low(middle) && (low(ax) || low(bx)) && (low(ay) || low(by));
}

/** How far a set may be moved to clear a door or a step, and the step it is tried in (m). */
export const MOVE_MAX_M = 2.4, MOVE_STEP_M = 0.2;

/** The nearest clear place for a unit, slid either way along `along` (a unit vector) and then across it; null when there is none. */
export function movedClear(row: UnitRow, along: Vec2, clear: (r: UnitRow) => boolean): UnitRow | null {
  for (let d = MOVE_STEP_M; d <= MOVE_MAX_M + 1e-6; d += MOVE_STEP_M) for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const next = [...row] as UnitRow;
    next[1] = Math.round(row[1] + (along[0] * u - along[1] * v) * d * 10); next[2] = Math.round(row[2] + (along[1] * u + along[0] * v) * d * 10);
    if (clear(next)) return next;
  }
  return null;
}
