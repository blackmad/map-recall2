/**
 * Where a hand-built model meets the ground: the lowest point of it in every half-metre square along its outer edge.
 *
 * Why (2026-12-25, David: "floating"): the National Monument on the Dam stood 0.94 m over the square. The height survey
 * holds its round steps as a mound, and a model stands on the ground under its middle, so it stood on the top of its own
 * steps. The floating-parts check looks at the model alone and could not see it. Pure: the staging, the check and the
 * test read it.
 */
import { FOOT } from './modelFoot.ts';

export interface EdgePlacement { northOffsetDegrees?: number; mirror?: boolean; horizontalBasis?: { x: readonly [number, number]; y: readonly [number, number] } }
/** Metres east and north of the anchor, and the model's lowest height there over its own zero. */
export type EdgePoint = readonly [east: number, north: number, low: number];
export interface ModelEdge { points: EdgePoint[]; lowest: number }

const CELL_M = 0.5, SAMPLE_M = 0.3;
/** Parts that start higher than this over the model's zero hang over the pavement by design (an awning, a balcony). */
const OVERHANG_M = 0.35;
/** Triangles wholly over this height say nothing about the foot. */
const LOOK_M = 3;

export function modelEdge(positions: ArrayLike<number>, indices: ArrayLike<number>, at: EdgePlacement = {}): ModelEdge {
  const turn = (at.northOffsetDegrees ?? 0) * Math.PI / 180, c = Math.cos(turn), s = Math.sin(turn), basis = at.horizontalBasis, mirror = at.mirror ? -1 : 1;
  const xv = basis ? basis.x : [c, s], zv = basis ? [-basis.y[0], -basis.y[1]] : [-s, c];
  const cells = new Map<string, [number, number, number]>();
  let lowest = Infinity;
  const put = (x: number, y: number, z: number) => {
    const east = xv[0] * x * mirror + zv[0] * z, south = xv[1] * x * mirror + zv[1] * z, key = `${Math.floor(east / CELL_M)},${Math.floor(south / CELL_M)}`, old = cells.get(key);
    if (!old || y < old[2]) cells.set(key, [east, -south, y]);
  };
  for (let t = 0; t + 2 < indices.length; t += 3) {
    const [p, q, r] = [0, 1, 2].map(k => [0, 1, 2].map(j => positions[indices[t + k] * 3 + j])), low = Math.min(p[1], q[1], r[1]);
    lowest = Math.min(lowest, low);
    if (low > LOOK_M) continue;
    const longest = Math.max(Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), Math.hypot(q[0] - r[0], q[1] - r[1], q[2] - r[2]), Math.hypot(r[0] - p[0], r[1] - p[1], r[2] - p[2]));
    const n = Math.max(1, Math.ceil(longest / SAMPLE_M));
    for (let i = 0; i <= n; i++) for (let j = 0; i + j <= n; j++) {
      const a = i / n, b = j / n, d = 1 - a - b;
      put(p[0] * a + q[0] * b + r[0] * d, p[1] * a + q[1] * b + r[1] * d, p[2] * a + q[2] * b + r[2] * d);
    }
  }
  const points: EdgePoint[] = [], top = Math.max(0, lowest) + OVERHANG_M;
  for (const [key, point] of cells) {
    const [i, j] = key.split(',').map(Number);
    if (point[2] <= top && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([di, dj]) => !cells.has(`${i + di},${j + dj}`))) points.push(point);
  }
  return { points, lowest };
}

/** How far the game runs a model's walls into the ground by itself (modelFoot.ts): not when it has a foundation of its own. */
export const ownFoot = (lowest: number): number => (lowest < -FOOT.ownFootM || lowest > FOOT.floorM ? 0 : FOOT.deepM);

/** The model's lowest point somewhere on its edge once the game has run its foot down. `foot`: the depth set for this model (modelBases.json), if any. */
export function afterFoot(low: number, lowest: number, foot?: number): number {
  if (foot === undefined || lowest > FOOT.floorM) return low - ownFoot(lowest);
  if (lowest >= -FOOT.ownFootM) return low - foot;
  return Math.abs(low) <= FOOT.floorM || low <= lowest + FOOT.floorM ? Math.min(low, -foot) : low; // a foundation of its own (modelFoot.ts)
}

/** The longest foot a model gets unseen, m: under that a wall is a cellar or a quay, over it the model may stand on the wrong height. */
export const FOOT_MAX_M = 3;

/**
 * The foot that closes the daylight under a model: 0.1 m into the lowest ground along its edge, but for the last fiftieth (a stair
 * well, a hole in the survey). `floor`: its zero over the ground at each of `edge`'s points, m. Undefined where no foot does it.
 */
export function footFor(floor: readonly number[], edge: ModelEdge): number | undefined {
  const need = +(Math.ceil((quantile(floor, 0.98) + 0.1) * 10 - 1e-9) / 10).toFixed(1);
  if (!(need > FOOT.deepM) || need > FOOT_MAX_M) return undefined;
  const left = (foot?: number): number => quantile(edge.points.map(([, , low], i) => floor[i] + afterFoot(low, edge.lowest, foot)), 0.95);
  return left(need) < left() - 0.05 ? need : undefined;
}

/** The value a share `f` of `values` lies under; NaN for none. */
export function quantile(values: readonly number[], f: number): number {
  const v = [...values].sort((a, b) => a - b);
  return v.length ? v[Math.min(v.length - 1, Math.floor(f * v.length))] : NaN;
}

/** A monument that stands this far over the ground round half its edge stands on the wrong height, foot or no foot, m. */
export const MONUMENT_GAP_M = 0.3;

/**
 * The lift of a wide monument: none while it stands on the ground round it. `gaps`: model over ground along its edge, m.
 * Over MONUMENT_GAP_M at half its edge it comes down to that ground, onto the pavement drawn `paving` metres over it (else the
 * paving shows through its lowest step); after that its foot must reach the ground everywhere.
 */
export function monumentLift(gaps: readonly number[], foot: number, paving = 0): number {
  if (!gaps.length) return 0;
  const middle = quantile(gaps, 0.5), lift = middle > MONUMENT_GAP_M ? paving - middle : 0, most = Math.max(...gaps) + lift;
  return +(most > foot && foot > 0 ? lift - (most - foot) : lift).toFixed(2);
}

/** What a rider sees of it, m: daylight under the walls at a twentieth of the edge, or a whole monument on the wrong height. */
export function hoverOf(gaps: readonly number[], foot: number, monument: boolean): number {
  const daylight = quantile(gaps, 0.95) - foot, middle = quantile(gaps, 0.5);
  return +Math.max(0, daylight, monument && middle > MONUMENT_GAP_M ? middle : 0).toFixed(1);
}
