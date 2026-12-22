// Houses of one row stand on one level (pure).
//
// A building takes its base from the high ground round all its walls (placement.ts frontBase), each house its own. On a
// street that climbs to a bridge that steps a canopy, a glass-block band or a cornice that is dead level in the street:
// Jan Evertsenstraat 7-41 and 43-57 rose house by house towards the Admiralengracht (David 2026-12-22, "why aren't these
// awnings continuous/level"). The pavement there does climb 1.3 m, and the height survey (AHN) has the canopy tops level
// to 3 cm over it: the shops get lower towards the bridge. So every house of a row takes the base of its middle house;
// walls drape to a lower pavement as before, and a shop on the high side starts at its own pavement (`floorM`,
// retailBays/types.ts). The rows come from the block faces' own declarations: scripts/row-levels/build.ts.
import { toLocal } from './gameFrame.js';
import { ROW_LEVELS } from './rowLevelsData.js';
import type { Vec2 } from './surface.js';

export interface RowHouse {
  pand: string;
  /** A point deep inside the house, by which any copy of its outline is known (lng, lat). */
  at: readonly [number, number];
  /** How far the row's level moves it from its own base (m), when the table was built. */
  movedM: number;
  /** Its pavement over the row's level (m), where that is higher. */
  floorM?: number;
}
export interface RowLevel {
  id: string;
  /** The row's middle house, whose base all take, and its outline (lng, lat). */
  like: string;
  ring: readonly (readonly [number, number])[];
  houses: readonly RowHouse[];
}

/** An outline may start this far from the point its house is known by (Jan Evertsenstraat 121-125 is 75 m long). */
const NEAR_M = 200;

let local: { at: Vec2; ring: Vec2[] }[] | undefined;
const inside = (p: Vec2, ring: readonly Vec2[]): boolean => {
  let odd = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], b = ring[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) odd = !odd;
  }
  return odd;
};

/** The outline whose base a footprint (own ground metres) takes: its row's middle house's, else its own. */
export function levelRing(ring: readonly Vec2[]): readonly Vec2[] {
  local ??= ROW_LEVELS.flatMap(r => {
    const like = r.ring.map(p => toLocal(p[0], p[1]) as Vec2);
    return r.houses.map(h => ({ at: toLocal(h.at[0], h.at[1]) as Vec2, ring: like }));
  });
  for (const r of local) if (Math.abs(ring[0][0] - r.at[0]) < NEAR_M && Math.abs(ring[0][1] - r.at[1]) < NEAR_M && inside(r.at, ring)) return r.ring;
  return ring;
}

/** A house's pavement over its row's level (m), where the row stands lower than the pavement. */
export const rowFloorM = (pand: string): number | undefined => {
  for (const r of ROW_LEVELS) for (const h of r.houses) if (h.pand === pand) return h.floorM;
  return undefined;
};
