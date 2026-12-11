// Lane shop-interiors-20261211 (note 816c73b2, "hema interior is bad"; HEMA Kinkerstraat 313, pand 0363100012093995):
// a template pand's ground floor beyond its template front is drawn as painted shop cells (bayTextures puiAt: glass
// with shelves painted on, the pand's paint as the frame, the accent as the band). Along a block such as HEMA's 41 m on
// Jan Pieter Heijestraat that read as one store with a painted interior beside a dark template pui. With the flag on,
// each such cell's glass on a street wall is cut out of the wall: the walls chunk draws plain dark shop glass there
// (a pane range, hidden while the rider's rooms chunk is in), the rooms chunk a 3D room, and the cell takes the
// store's own pui colour and band so the store reads as one front.

/** `?shopCellRooms=0` (SHOP_CELL_ROOMS=0, the global set false) turns it off. */
export function shopCellRoomsOn(): boolean {
  const g = globalThis as { __canalRecallShopCellRooms?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallShopCellRooms === 'boolean') return g.__canalRecallShopCellRooms;
  return !/[?&]shopCellRooms=0\b/.test(g.location?.search ?? '') && g.process?.env?.SHOP_CELL_ROOMS !== '0';
}

/** A cell narrower than this (m of glass) keeps its painted glass. */
export const CELL_GLASS_MIN_M = 0.8;

/**
 * The whole glass panes of the painted shop cells on a ground quad: the quad spans cell coordinates [u0, u1] (one unit a
 * cell) over [along0, along1] of an edge `lenM` long; each cell's glass is its middle `glassShare`. Returns the panes
 * wholly inside the quad, as [a0, a1] in metres along the edge, at least CELL_GLASS_MIN_M wide.
 */
export function cellGlassSpans(u0: number, u1: number, along0: number, along1: number, lenM: number, glassShare: number): Array<[number, number]> {
  const lo = Math.min(u0, u1), hi = Math.max(u0, u1);
  if (!(hi - lo > 1e-6)) return [];
  const toA = (u: number) => (along0 + (along1 - along0) * (u - u0) / (u1 - u0)) * lenM;
  const out: Array<[number, number]> = [], side = (1 - glassShare) / 2;
  for (let k = Math.floor(lo + 1e-6); k < hi - 1e-6; k++) {
    const g0 = k + side, g1 = k + 1 - side;
    if (g0 < lo - 1e-6 || g1 > hi + 1e-6) continue;
    const a = toA(g0), z = toA(g1), a0 = Math.min(a, z), a1 = Math.max(a, z);
    if (a1 - a0 >= CELL_GLASS_MIN_M) out.push([a0, a1]);
  }
  return out;
}

/** The glass's height on a cell [z0, z1] (the storey): from over the riser to under the band (PUI shares). */
export function cellGlassZ(z0: number, z1: number, riser: number, glassTop: number): [number, number] {
  const h = z1 - z0;
  return [z0 + h * riser, z1 - h * glassTop];
}
