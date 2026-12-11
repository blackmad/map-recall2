// Drape seal (lane feedback-late-20261211, `?drapeSeal=1`, default off): the survey polygons' adaptive drape
// (roadSurfaces.ts drapeAdaptive) left T-junctions, and the cracks along them showed the clear colour through the ground.
//
// David 2026-12-11 on Nicolaas Beetsstraat at the Kinkerstraat (17b8da22, 52.36569 4.86544): "what are these lines".
// Thin pale-blue lines ran diagonally across the klinker carriageway and the Ten Katestraat paving (a631e11d): the long
// internal edges of a polygon's earcut. drapeAdaptive splits each triangle at its longest edge on its own test, so a
// triangle that split put a vertex (on the relief) on an edge its neighbour drew straight; the land is culled under the
// survey, so the sliver between showed the sky. The land grid's float bound (`?floatBound=0` turns it off, lane G1 item
// D) creases the surface at half steps and made the splits, and so the cracks, common: with floatBound=0 the lines go.
//
// The seal: the leaves of a call are kept, and a leaf whose edge carries another leaf's split points (recursively, the
// splits are at midpoints) is drawn as a fan from its centroid (on its own plane) through them, so both sides share every
// vertex position. Leaves without one draw as before; with the flag off nothing changes.

type G = { __canalRecallDrapeSeal?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };

/** `?drapeSeal=1`, `window.__canalRecallDrapeSeal = true` (the ground worker sets it from its init message), or
 *  DRAPE_SEAL=1 in Node. */
export function drapeSealOn(): boolean {
  const g = globalThis as G;
  if (typeof g.__canalRecallDrapeSeal === 'boolean') return g.__canalRecallDrapeSeal;
  return /[?&]drapeSeal=1\b/.test(g.location?.search ?? '') || g.process?.env?.DRAPE_SEAL === '1';
}
