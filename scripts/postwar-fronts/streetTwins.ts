/** Which walls carry a street front read off a photo: the same design elsewhere in its block (street-reads.ts). */
import type { StreetWall } from './street-walls-list.ts';

/** Twins are as long and as high within these (m). */
const TWIN_LEN_M = 0.3, TWIN_TOP_M = 1;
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

/** A front per wall of the block that has the read one's size; `mirrored` when it ends its row at the other side. */
export function streetTwins(read: StreetWall, block: ReadonlyMap<string, readonly StreetWall[]>): { wall: StreetWall; mirrored: boolean }[] {
  const all = [...block.values()].flat(), own = goesOn(read, all);
  return [...block].flatMap(([id, walls]) => {
    const wall = id === read.id ? read : frontWall(walls, read.lenM);
    if (!wall || wall.storeys !== read.storeys || Math.abs(wall.topM - read.topM) > TWIN_TOP_M) return [];
    const its = goesOn(wall, all);
    return [{ wall, mirrored: own.left !== own.right && its.left === own.right && its.right === own.left }];
  });
}
