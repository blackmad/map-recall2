// The houseboat generator's two tiers (houseboat plan G3, 2026-12-18).
//
// Every resident z14 tile draws its boats as one far chunk (`boats:<z14>`, ~186 triangles a
// boat, houseboats.ts). Boats near the rider also build a near chunk per z18 tile
// (`boats:near:<z18>`, ~94 m), the same tiles and distances as the near-room tier
// (nearRooms.ts: wanted within 60 m of the rider's nearest point of the tile, kept to 90 m),
// with the richer mesh (`houseboatGeometry(..., { tier: 'near' })`: lofted hulls, framed
// openings, deck hardware and life, 350-1,500 triangles a boat). While a near chunk draws,
// the far chunks hide the boats it carries (their ranges share the boat id, so the answer
// highlight and hiding reach both). `?nearBoats=0` (NEAR_BOATS=0) keeps the far tier only.

import { nearRoomTiles, ROOM_TILE_ZOOM } from './nearRooms.js';

export const BOAT_NEAR_PREFIX = 'boats:near:';
export const NEAR_BOAT_ZOOM = ROOM_TILE_ZOOM;

type G = { location?: { search?: string }; process?: { env?: Record<string, string | undefined> }; __canalRecallNearBoats?: boolean };
let cached: boolean | undefined;
/** Default on; `?nearBoats=0` (NEAR_BOATS=0, or the global `__canalRecallNearBoats` false) draws the far tier only. */
export function nearBoatsOn(): boolean {
  const g = globalThis as G;
  if (typeof g.__canalRecallNearBoats === 'boolean') return g.__canalRecallNearBoats;
  return (cached ??= !/[?&]nearBoats=0\b/.test(g.location?.search ?? '') && g.process?.env?.NEAR_BOATS !== '0');
}

/** The z18 tiles holding boats (`byTile`) whose near chunk is wanted at `at`: within 60 m, or held and within 90 m. */
export function nearBoatTiles(at: readonly [number, number], byTile: ReadonlyMap<string, unknown>, previous: ReadonlySet<string> = new Set()): Set<string> {
  const out = new Set<string>();
  if (!byTile.size) return out;
  for (const key of nearRoomTiles(at, previous)) if (byTile.has(key)) out.add(key);
  return out;
}
