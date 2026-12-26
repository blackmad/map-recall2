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

/** Whether `wall` is built the other way round than the read one: it ends its row at the other side. */
export function isMirrored(read: StreetWall, wall: StreetWall, all: readonly StreetWall[]): boolean {
  const own = goesOn(read, all), its = goesOn(wall, all);
  return own.left !== own.right && its.left === own.right && its.right === own.left;
}
const isTwin = (p: StreetWall, q: StreetWall) => p.storeys === q.storeys && Math.abs(p.lenM - q.lenM) <= TWIN_LEN_M && Math.abs(p.topM - q.topM) <= TWIN_TOP_M;

/** Every flat of a block with the read front it takes: its own, else that of the nearest flat of its size and height. */
export function streetTwins(reads: readonly StreetWall[], block: ReadonlyMap<string, readonly StreetWall[]>): { wall: StreetWall; read: StreetWall; mirrored: boolean }[] {
  const all = [...block.values()].flat();
  return [...block].flatMap(([id, walls]) => {
    const own = reads.find(r => r.id === id);
    if (own) return [{ wall: own, read: own, mirrored: false }];
    const near = reads.flatMap(read => { const wall = frontWall(walls, read.lenM); return wall && isTwin(read, wall) ? [{ wall, read, m: far(wall.left, read.left) }] : []; }).sort((p, q) => p.m - q.m)[0];
    return near ? [{ wall: near.wall, read: near.read, mirrored: isMirrored(near.read, near.wall, all) }] : [];
  });
}
