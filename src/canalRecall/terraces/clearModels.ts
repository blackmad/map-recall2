/**
 * Terrace units clear of what a building model stands on the ground (note 3fee40d1 "floating tables, blocked doors": the
 * Beurs van Berlage got its real steps on Beursplein, and a row of cafe tables was left on them before the doors). The
 * permits know nothing of a model's steps, stoops and plinths, so a unit that lands on them goes; the rest stay put.
 */
import { UNIT_SIZE, type TerraceModelId } from './kit.js';
import type { UnitRow, Vec2 } from './extract.js';

/** Heights (m above the model's own ground) of the parts a table cannot stand in. Under 0.4 m is a low cafe deck, where a
 *  set sinks a little but belongs (Vondeltuin); over 1.9 m is an awning or a wall. */
export const LOW_PART_M = [0.4, 1.9] as const;

/** The flat triangles of a model under the top of LOW_PART_M: the treads of steps, landings and decks. A wall's foot does
 *  not count, or the tables along a front would go (Hans en Grietje, Spiegelgracht). */
export function lowTriangles(positions: ArrayLike<number>, indices: ArrayLike<number>): number[] {
  const out: number[] = [];
  for (let t = 0; t + 2 < indices.length; t += 3) {
    const [a, b, c] = [indices[t] * 3, indices[t + 1] * 3, indices[t + 2] * 3], y = [positions[a + 1], positions[b + 1], positions[c + 1]];
    if (Math.max(...y) <= LOW_PART_M[1] && Math.max(...y) - Math.min(...y) < 0.05) out.push(indices[t], indices[t + 1], indices[t + 2]);
  }
  return out;
}

/** The points a unit stands on, in decimetres off the terrace's anchor: its middle, then the middles of its four sides. */
export function unitPoints(row: UnitRow, model: string): Vec2[] {
  const [, x, y, yawDeg] = row, size = UNIT_SIZE[model as keyof typeof UNIT_SIZE], a = yawDeg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  const hx = (size?.halfX ?? 0.3) * 8, hy = (size?.halfY ?? 0.3) * 8; // 80 % of the half size: touching a step is not standing on it
  return [[0, 0], [hx, 0], [-hx, 0], [0, hy], [0, -hy]].map(([u, v]) => [x + u * c - v * s, y + u * s + v * c] as Vec2);
}

/** Whether a unit stands on a low part: its middle does, or two of its sides do. */
export function standsOnModel(row: UnitRow, model: TerraceModelId | string, low: (p: Vec2) => boolean): boolean {
  const [middle, ...sides] = unitPoints(row, model);
  return low(middle) || sides.filter(low).length >= 2;
}
