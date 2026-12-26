/** Which walls carry a street front read off a photo: the same design elsewhere in its block (street-reads.ts). */
import type { StreetWall } from './street-walls-list.ts';

/** Twins are a year apart at most, as long and as high within these (m), and this close (m). */
const TWIN_YEARS = 1, TWIN_LEN_M = 1.2, TWIN_TOP_M = 1.2, TWIN_REACH_M = 250;
/** Two walls' ends this close (m) touch. */
const TOUCH_M = 0.6;

/** The building's front: of its walls about `lenM` long, the one nearest its street. Right for 552 of the 590 photographed flats. */
export function frontWall(walls: readonly StreetWall[], lenM: number): StreetWall | null {
  return walls.filter(w => w.streetM !== null && Math.abs(w.lenM - lenM) <= TWIN_LEN_M).sort((p, q) => p.streetM! - q.streetM!)[0] ?? null;
}

type Point = { x: number; y: number };
const far = (p: Point, q: Point) => Math.hypot(p.x - q.x, p.y - q.y);
/** Whether another building's wall goes on from the left and right end of this one, looking the same way. */
export function goesOn(wall: StreetWall, others: readonly StreetWall[]): { left: boolean; right: boolean } {
  const same = others.filter(w => w.id !== wall.id && Math.abs(((w.bearingDeg - wall.bearingDeg + 540) % 360) - 180) < 15);
  return { left: same.some(w => far(w.right, wall.left) < TOUCH_M), right: same.some(w => far(w.left, wall.right) < TOUCH_M) };
}

/** Whether `wall` is built the other way round than the read one: it ends its row at the other side. */
export function isMirrored(read: StreetWall, wall: StreetWall, all: readonly StreetWall[]): boolean {
  const own = goesOn(read, all), its = goesOn(wall, all);
  return own.left !== own.right && its.left === own.right && its.right === own.left;
}
/** The nearest read front of the same design, and the wall of this flat it belongs on; null without one. */
export function streetTwin(walls: readonly StreetWall[], reads: Iterable<StreetWall>): { wall: StreetWall; read: StreetWall } | null {
  let best: { wall: StreetWall; read: StreetWall } | null = null, bestM = TWIN_REACH_M;
  for (const read of reads) {
    if (read.id === walls[0]?.id || Math.abs(read.year - (walls[0]?.year ?? NaN)) > TWIN_YEARS || far(read.left, walls[0].left) > TWIN_REACH_M) continue;
    const wall = frontWall(walls, read.lenM);
    if (!wall || Math.abs(wall.topM - read.topM) > TWIN_TOP_M) continue;
    // A closer match in length beats a nearer one: a metre of length weighs as much as 100 m.
    const m = far(read.left, wall.left) + 100 * Math.abs(read.lenM - wall.lenM);
    if (m < bestM) { best = { wall, read }; bestM = m; }
  }
  return best;
}
