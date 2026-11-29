// Street doors inside a shop span (lane r25-h-span-doors-20261129). Default on; `?spanDoors=0` (SPAN_DOORS=0 in Node) off.
//
// A span (shopSpan.ts) draws one business's front over the whole run of several buildings, its fascia and glass
// continuous across the joins. The houses over it are still houses: the flats upstairs have their own street door, and
// the span painted it over with shop glass. David, 2026-11-29, on the Albert Heijn at Jan Pieter Heijestraat 142-H (one
// BAG unit over seven panden): "we need to keep residential entrances interspersed". The 2025 panorama shows a white
// house door between the AH windows of nearly every house.
//
// The evidence that a member has a street door is BAG: in-use woonfunctie units in the pand whose address lies on the
// span's street (scripts/retail-ground/span-doors.ts pulls them per span from the PDOK BAG OGC API). Where the door
// stands along the front comes from the newest panorama where it was read (data/retail-ground/span-door-reads.json, a
// fraction of the member's front from its start on the span line), else the member's edge away from the span's middle:
// the shop's entrance and board sit at the middle, the house doors keep to the ends (the shop door convention of
// retailFront.ts retailDoor puts a door at an end too). The extract carries each door bay's two ends on the street line
// (`spanDoors`: pand -> [lng0, lat0, lng1, lat1], optionally the read leaf colour), so the mesher projects it on its run
// as it projects the span. The front (retailFront.ts) stops its fascia and glass for the bay, posts frame it, and the
// house's door stands set back in it under a transom light.
// Off: the decorator stamps no door, so every front is as it was. Pure: Node build, tests, the browser and the workers.

export const SPAN_DOORS_DEFAULT = true;
export function spanDoorsEnabled(search?: string | null, env?: string | null): boolean {
  const q = search ? /[?&]spanDoors=([01])\b/.exec(search)?.[1] : undefined;
  const v = q ?? (env === '0' || env === '1' ? env : undefined);
  return v === undefined ? SPAN_DOORS_DEFAULT : v === '1';
}
let cached: boolean | undefined;
/** The flag for this page, worker (engine/workerPool.ts forwards it) or process; a test sets `__canalRecallSpanDoors`. */
export function spanDoorsOn(): boolean {
  const g = globalThis as { __canalRecallSpanDoors?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallSpanDoors === 'boolean') return g.__canalRecallSpanDoors;
  return (cached ??= spanDoorsEnabled(g.location?.search ?? null, g.process?.env?.SPAN_DOORS ?? null));
}

/** The door bay (the opening between its posts; Amsterdam house doors are 0.9-1.1 m leaves in a frame), the posts
 *  either side (retailFront.ts FRONT.postM), and the shop glass a member must keep beside the bay to take one. */
export const SPAN_DOOR = { bayM: 1.15, postM: 0.14, minGlassM: 1.4, minBayM: 0.8 } as const;

/** One BAG unit as span-doors.ts reads it (in use). */
export type MemberUnit = { street: string; use: string };
/**
 * The flats of a member whose address is on the span's street: their street door is on this front. A unit on another
 * street (a corner house's side door, a block's rear court) says nothing about this front.
 */
export function frontFlats(units: readonly MemberUnit[], street: string, key: (s: string) => string = s => s.toLowerCase()): number {
  const k = key(street);
  return units.filter(u => /woonfunctie/.test(u.use) && key(u.street) === k).length;
}
/** The span's street: the street most of its members' non-housing units are on (the business's own address), else the
 *  most common street of any unit. Null when the members hold no unit. */
export function spanStreet(units: readonly MemberUnit[]): string | null {
  const count = (list: readonly MemberUnit[]) => {
    const n = new Map<string, number>(); for (const u of list) n.set(u.street, (n.get(u.street) ?? 0) + 1);
    return [...n].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]?.[0] ?? null;
  };
  return count(units.filter(u => !/woonfunctie/.test(u.use))) ?? count(units);
}

/**
 * Where a member's street door goes along the span line (metres): the member's front on the line is [m0, m1], the
 * whole span [lo, hi]. `read` is the door's centre as a fraction of the member's front from m0 (a panorama read);
 * absent, the bay goes to the member's end away from the span's middle (the member holding the middle: its end further
 * from it). The bay keeps a post's width inside the member's end. Null when the front is too short to keep
 * SPAN_DOOR.minGlassM of shop glass beside it.
 */
export function memberDoorBay(m0: number, m1: number, lo: number, hi: number, read?: number | null): [number, number] | null {
  const L = m1 - m0, { bayM, postM, minGlassM } = SPAN_DOOR;
  if (L - bayM - 3 * postM < minGlassM) return null;
  const min = m0 + postM, max = m1 - postM - bayM;
  if (read !== undefined && read !== null && Number.isFinite(read)) {
    const a = Math.max(min, Math.min(max, m0 + read * L - bayM / 2));
    return [a, a + bayM];
  }
  const mid = (lo + hi) / 2, toStart = Math.abs(mid - m0), toEnd = Math.abs(m1 - mid);
  return toStart >= toEnd ? [min, min + bayM] : [max, max + bayM];
}

/**
 * The mesher's part (threeBuildingMesh.ts retailFrontOn): the bay on a member's front [s0, s1] of a run, given the bay's
 * two ends projected on the run (`a`, `c` along it). The bay is kept a post inside the front's ends; null when less
 * than SPAN_DOOR.minBayM of it lies on the front, or too little front is left either side for a post.
 */
export function spanDoorOnRun(s0: number, s1: number, a: number, c: number): [number, number] | null {
  const lo = Math.max(Math.min(a, c), s0 + SPAN_DOOR.postM), hi = Math.min(Math.max(a, c), s1 - SPAN_DOOR.postM);
  return hi - lo >= SPAN_DOOR.minBayM ? [lo, hi] : null;
}

/** The pieces of a front [s0, s1] either side of a door bay [d0, d1] with its posts: where the fascia and glass run. */
export function frontPieces(s0: number, s1: number, bay?: readonly [number, number] | null): Array<[number, number]> {
  if (!bay) return [[s0, s1]];
  return ([[s0, bay[0]], [bay[1], s1]] as Array<[number, number]>).filter(([a, b]) => b - a > 1e-3);
}

/** A house door's leaf colour when no photo gave one: the belt's white and its dark greens and blacks. */
export const HOUSE_DOOR_HEXES = ['#ece8de', '#ece8de', '#2b2a27', '#2f3d34', '#ece8de', '#5a2a26'] as const;
export function houseDoorHex(seed: string): string {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
  return HOUSE_DOOR_HEXES[(h >>> 0) % HOUSE_DOOR_HEXES.length];
}

// Lane r25-h, second part (David 2026-11-29 on Wiel tot Wiel, JPH 154-160: "should probably try to make this even").
// Default on; `?spanEven=0` (SPAN_EVEN=0 in Node) off. Each span member drew its fascia from its own ground storey, so
// the joined board stepped up and down between houses. The extract carries one ground storey height per span
// (`spanGround`: pand -> metres, the same for every member; span-doors.ts reads each member's drawn ground storey with
// the game's own layout in Node) and one board per span (`spanBoards`: pand -> "#board/#letters" or
// "#board/#letters/#frame", from a panorama read of the span or a member's measured board), so the fascia, the pui's
// top and the board's colours run level across the whole business.
export const SPAN_EVEN_DEFAULT = true;
export function spanEvenEnabled(search?: string | null, env?: string | null): boolean {
  const q = search ? /[?&]spanEven=([01])\b/.exec(search)?.[1] : undefined;
  const v = q ?? (env === '0' || env === '1' ? env : undefined);
  return v === undefined ? SPAN_EVEN_DEFAULT : v === '1';
}
let evenCached: boolean | undefined;
/** The flag for this page, worker or process; a test sets `__canalRecallSpanEven`. */
export function spanEvenOn(): boolean {
  const g = globalThis as { __canalRecallSpanEven?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallSpanEven === 'boolean') return g.__canalRecallSpanEven;
  return (evenCached ??= spanEvenEnabled(g.location?.search ?? null, g.process?.env?.SPAN_EVEN ?? null));
}
/** A level fascia may stand this far over a member's own ground storey top (m): the board's gap under the first floor
 *  (retailFront.ts FRONT.fasciaGapM) takes it. */
export const SPAN_GROUND_SLACK_M = 0.12;
/**
 * One ground storey height for a whole span: the host's when it fits every member's ground storey (no higher than the
 * lowest's plus the slack), else the run's median when that fits, else the lowest. Null without any member's.
 */
export function spanGroundM(host: number | null | undefined, members: ReadonlyArray<number | null | undefined>): number | null {
  const all = members.filter((v): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0);
  if (!all.length) return null;
  const min = Math.min(...all), fits = (v: number) => v <= min + SPAN_GROUND_SLACK_M;
  const sorted = [...all].sort((a, b) => a - b), median = sorted[(sorted.length - 1) >> 1];
  if (typeof host === 'number' && host > 0 && fits(host)) return host;
  return fits(median) ? median : min;
}
/** The span's board: a read on the span's panorama first, else the host's measured board, else any member's. */
export function spanBoard(read: string | undefined, host: string, members: readonly string[], measured: Readonly<Record<string, string>>): string | undefined {
  return read ?? measured[host] ?? members.map(m => measured[m]).find(Boolean);
}
