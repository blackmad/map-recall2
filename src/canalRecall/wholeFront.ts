// One tenant, one front (David 2026-12-22: Bestseller on De Clercqstraat, "why not go the whole bay (or have residential
// door)" on Captain Candy and "doesn't quite look continuous" on Bershka, both Kalverstraat). A template front stopped at
// its trade's cap (shopExtent.ts: 6.5, 9 or 16 m) and the rest of the wall drew painted shop windows with the same goods
// behind them: another board height, sill, frame and room. A shop that has its building's street wall to itself now
// fronts all of it; the caps stay for a wall long enough to be a block (GSM West f3fd3d12, HEMA 228f57ec), where what lies
// past the front is the homes' wall and not more of the shop. `?wholeFront=0` (WHOLE_FRONT=0) turns it off.
// Pure: the mesh worker, the world compiler, the census and tests.

import { ANCHOR_SHOP_MAX_M, MICRO_SHOP_MAX_M } from './shopExtent.js';

export const WHOLE_FRONT = {
  /** A wall at most this long is one shop's (Bestseller 16.3 m, SISSY-BOY 16.8 m, Bershka 17.2 m, all one front on
   *  photos); less for a one-room trade (a barber, a phone shop), more for a supermarket or a department store. */
  wallMaxM: 20, smallTradeWallMaxM: 14, bigTradeWallMaxM: 25,
  /** Up to here a second registered business on the wall does not split it: two shops this narrow would be 5 m each. */
  aloneM: 10.5,
  /** Another business stands on the wall when its point is this near it and this far past the capped front (m). */
  onWallM: 6, pastFrontM: 2,
  /** On a wall of several shops, a gap up to this wide between two fronts closes, half to each (m). */
  gapM: 5,
  /** The pier at a building's end. */
  pierM: 0.3,
} as const;

/** The longest wall one shop of this trade fronts end to end, by its trade's cap (shopExtent.ts maxFrontageM). */
export const wallMaxFor = (tradeMaxM: number): number => tradeMaxM <= MICRO_SHOP_MAX_M ? WHOLE_FRONT.smallTradeWallMaxM : tradeMaxM >= ANCHOR_SHOP_MAX_M ? WHOLE_FRONT.bigTradeWallMaxM : WHOLE_FRONT.wallMaxM;

let cached: boolean | undefined;
export function wholeFrontOn(): boolean {
  const g = globalThis as { __canalRecallWholeFront?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallWholeFront === 'boolean') return g.__canalRecallWholeFront;
  return (cached ??= !/[?&]wholeFront=0\b/.test(g.location?.search ?? '') && g.process?.env?.WHOLE_FRONT !== '0');
}

/** A business's point against a wall: metres along it, and metres off it. */
export type OnWall = { s: number; off: number };

/** The stretch of an only tenant on a wall `lenM` long, whose capped front is [s0, s1]: the whole wall between the piers,
 *  or null (a block's wall, another business stands past the front, or the register's floor area is too small for it:
 *  `reachM`, shopFit.ts shopReachM). */
export function wholeWall(lenM: number, s0: number, s1: number, tradeMaxM: number, others: readonly OnWall[], reachM = Infinity): [number, number] | null {
  if (lenM > wallMaxFor(tradeMaxM) || lenM > reachM + 0.5) return null;
  if (lenM > WHOLE_FRONT.aloneM && others.some(o => o.off <= WHOLE_FRONT.onWallM && o.s > 0 && o.s < lenM && (o.s < s0 - WHOLE_FRONT.pastFrontM || o.s > s1 + WHOLE_FRONT.pastFrontM))) return null;
  return [WHOLE_FRONT.pierM, lenM - WHOLE_FRONT.pierM];
}

/** The widest a unit laid out on a wall of several shops may front: its own stretch where one shop could hold it. */
export const unitCapM = (unitM: number, tradeMaxM: number): number => unitM <= wallMaxFor(tradeMaxM) ? Infinity : tradeMaxM;

/** A unit's front [s0, s1] taken out to its neighbours' (`others`, on the same wall) and the wall's ends: half of a gap to
 *  a neighbour, all of one to the end, where the gap is at most gapM. */
export function closeGaps(lenM: number, s0: number, s1: number, others: ReadonlyArray<readonly [number, number]>): [number, number] {
  const { gapM, pierM } = WHOLE_FRONT, before = others.filter(o => (o[0] + o[1]) / 2 < (s0 + s1) / 2), after = others.filter(o => (o[0] + o[1]) / 2 >= (s0 + s1) / 2);
  const lo = before.length ? Math.max(...before.map(o => o[1])) : null, hi = after.length ? Math.min(...after.map(o => o[0])) : null;
  const a = lo === null ? (s0 - pierM <= gapM / 2 ? Math.min(s0, pierM) : s0) : s0 > lo && s0 - lo <= gapM ? (s0 + lo) / 2 : s0;
  const z = hi === null ? (lenM - pierM - s1 <= gapM / 2 ? Math.max(s1, lenM - pierM) : s1) : hi > s1 && hi - s1 <= gapM ? (hi + s1) / 2 : s1;
  return [a, z];
}
