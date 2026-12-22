// One business, one room (David 2026-12-22 on the Kruidvat / Unlimited corner, Jan van Galenstraat: "why are we still
// getting these internal walls in multi-bay business?"). A store's shop windows are laid out per ground quad, and each
// quad's panes joined into one room only across piers inside that quad (roomShell, ROOM_JOIN_PIER_M). A house door cell
// or the template front's own bay between two quads ended each quad's room in a side wall, so a Kruidvat showed grey
// partitions behind its glass, and a shop wrapping a corner a wall behind the corner post. Here the rooms of one edge
// (cell panes and the front's own room) are taken together: neighbours of the same business within BUSINESS_JOIN_M meet
// halfway with no wall between them, and a room reaching a corner opens onto the same business's room round it. Walls
// stay between different businesses. `?businessRooms=0` (BUSINESS_ROOMS=0) restores per-quad rooms.
// Pure: runs in the mesh worker and in Node tests.

export function businessRoomsOn(): boolean {
  const g = globalThis as { __canalRecallBusinessRooms?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallBusinessRooms === 'boolean') return g.__canalRecallBusinessRooms;
  return !/[?&]businessRooms=0\b/.test(g.location?.search ?? '') && g.process?.env?.BUSINESS_ROOMS !== '0';
}

/** Same-business rooms this far apart along a wall join (a house door cell between two shop windows is about 4.3 m). */
export const BUSINESS_JOIN_M = 5;
/** A room ending this close to its wall's end reaches the corner. */
export const BUSINESS_CORNER_M = 0.7;

/** A room on a wall: [a0, a1] metres along it, the business it belongs to; `fixed` rooms (the front's own) only bound others. */
export interface BusinessRoom { a0: number; a1: number; key: string; fixed?: boolean }
export interface RoomShell { r0: number; r1: number; sides: [boolean, boolean] }

/**
 * The shell of room `i` among `rooms` (one wall, any order), `lenM` the wall's length. `prevKey` / `nextKey`: the business
 * whose room reaches the wall's start / end corner from the neighbouring wall, if any.
 */
export function businessShell(rooms: readonly BusinessRoom[], i: number, lenM: number, prevKey?: string, nextKey?: string): RoomShell {
  const me = rooms[i];
  let left: BusinessRoom | undefined, right: BusinessRoom | undefined;
  for (const o of rooms) {
    if (o === me) continue;
    if (o.a1 <= me.a0 + 1e-6 && (!left || o.a1 > left.a1)) left = o;
    if (o.a0 >= me.a1 - 1e-6 && (!right || o.a0 < right.a0)) right = o;
  }
  const joinL = !!left && left.key === me.key && me.a0 - left.a1 < BUSINESS_JOIN_M;
  const joinR = !!right && right.key === me.key && right.a0 - me.a1 < BUSINESS_JOIN_M;
  // A fixed neighbour draws its own walls up to its glass: meet it there; a cell neighbour meets halfway.
  const r0 = joinL ? (left!.fixed ? left!.a1 : (left!.a1 + me.a0) / 2) : me.a0;
  const r1 = joinR ? (right!.fixed ? right!.a0 : (me.a1 + right!.a0) / 2) : me.a1;
  const cornerL = !left && prevKey === me.key && me.a0 < BUSINESS_CORNER_M;
  const cornerR = !right && nextKey === me.key && me.a1 > lenM - BUSINESS_CORNER_M;
  return { r0: cornerL ? 0 : r0, r1: cornerR ? lenM : r1, sides: [!(joinL || cornerL), !(joinR || cornerR)] };
}

/** The business at a wall's corner: the room nearest that end, if it reaches within BUSINESS_CORNER_M of it. */
export function cornerKey(rooms: readonly BusinessRoom[], lenM: number, end: 'start' | 'end'): string | undefined {
  let best: BusinessRoom | undefined;
  for (const o of rooms) if (end === 'start' ? (!best || o.a0 < best.a0) : (!best || o.a1 > best.a1)) best = o;
  if (!best) return undefined;
  return (end === 'start' ? best.a0 < BUSINESS_CORNER_M : best.a1 > lenM - BUSINESS_CORNER_M) ? best.key : undefined;
}

/**
 * The measured check (scripts/retail-ground/check-business-walls.ts): per cell room the mesher emits, how many of its side
 * walls stand between it and a room of the same business on the same wall within BUSINESS_JOIN_M (a partition inside one
 * shop). The sink is set only by checks; the mesher pays nothing otherwise.
 */
export const businessRoomProbe: { sink?: (id: string, internal: number) => void } = {};

/** Side walls of room `i` (its `sides`) that face a same-business room within BUSINESS_JOIN_M on that side. */
export function internalWalls(rooms: readonly BusinessRoom[], i: number, sides: readonly [boolean, boolean]): number {
  const me = rooms[i];
  let left: BusinessRoom | undefined, right: BusinessRoom | undefined;
  for (const o of rooms) {
    if (o === me) continue;
    if (o.a1 <= me.a0 + 1e-6 && (!left || o.a1 > left.a1)) left = o;
    if (o.a0 >= me.a1 - 1e-6 && (!right || o.a0 < right.a0)) right = o;
  }
  return (sides[0] && left?.key === me.key && me.a0 - left.a1 < BUSINESS_JOIN_M ? 1 : 0) + (sides[1] && right?.key === me.key && right.a0 - me.a1 < BUSINESS_JOIN_M ? 1 : 0);
}
