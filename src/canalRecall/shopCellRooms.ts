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
 * Lane shopfront-feedback-20261212 (note ccd27292 "why flat?", Club 204, Overtoom, pand 0363100012153778): a painted
 * cell the quad cuts part-way (frontGround.ts keeps a cut cell's piece wider than PIER_MAX_M beside a template front,
 * and a stepped run splits cells at its steps) had no whole pane, so it stayed painted shelves, a flat poster between
 * the corner's cell room and the store's front. With the rule on, its glass is cut where the quad holds it.
 * `?cellCutPanes=0` (CELL_CUT_PANES=0, the global set false) turns it off.
 */
export function cellCutPanesOn(): boolean {
  const g = globalThis as { __canalRecallCellCutPanes?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallCellCutPanes === 'boolean') return g.__canalRecallCellCutPanes;
  return !/[?&]cellCutPanes=0\b/.test(g.location?.search ?? '') && g.process?.env?.CELL_CUT_PANES !== '0';
}

/**
 * The glass panes of the painted shop cells on a ground quad: the quad spans cell coordinates [u0, u1] (one unit a
 * cell) over [along0, along1] of an edge `lenM` long; each cell's glass is its middle `glassShare`. Returns the panes
 * inside the quad, as [a0, a1] in metres along the edge, at least CELL_GLASS_MIN_M wide; a cell the quad cuts gives
 * the part of its glass inside the quad (`cut`, cellCutPanesOn), else nothing.
 */
export function cellGlassSpans(u0: number, u1: number, along0: number, along1: number, lenM: number, glassShare: number, cut = cellCutPanesOn()): Array<[number, number]> {
  const lo = Math.min(u0, u1), hi = Math.max(u0, u1);
  if (!(hi - lo > 1e-6)) return [];
  const toA = (u: number) => (along0 + (along1 - along0) * (u - u0) / (u1 - u0)) * lenM;
  const out: Array<[number, number]> = [], side = (1 - glassShare) / 2;
  for (let k = Math.floor(lo + 1e-6); k < hi - 1e-6; k++) {
    let g0 = k + side, g1 = k + 1 - side;
    if (g0 < lo - 1e-6 || g1 > hi + 1e-6) {
      if (!cut) continue;
      g0 = Math.max(g0, lo); g1 = Math.min(g1, hi);
      if (!(g1 > g0)) continue;
    }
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

// The cell-room tier. A store's cell rooms sit behind small panes along a whole block, so they read only close up; with
// the template rooms in one 60 m tier they took Kalverstraat to 84k room triangles (the tier's line is 60k). They live in
// their own `cellrooms:<z20>` chunks (~23 m tiles, the pand's footprint centre), wanted within CELL_ROOM_NEAR_M of the
// rider and dropped past CELL_ROOM_LEAVE_M; elsewhere the walls chunk's `<id>:cellpane` range draws plain dark glass.

export const CELL_ROOMS_PREFIX = 'cellrooms:';
/** The range id suffix of a store's cell panes in the walls chunk (hidden while its cellrooms chunk draws). */
export const CELL_PANE_SUFFIX = ':cellpane';
export const CELL_ROOM_TILE_ZOOM = 20;
/** Cell rooms are wanted within this many metres of the rider (nearest point of the z20 tile) ... */
export const CELL_ROOM_NEAR_M = 25;
/** ... and kept until the rider is this far from the tile. */
export const CELL_ROOM_LEAVE_M = 40;

/** The tier's near radius: `?cellRoomM=<m>` overrides it for measurement (0: plain glass everywhere); leave is near + 15. */
export function cellRoomRadius(): { near: number; leave: number } {
  const g = globalThis as { location?: { search?: string } };
  const m = /[?&]cellRoomM=(\d+(?:\.\d+)?)/.exec(g.location?.search ?? '');
  const near = m ? Number(m[1]) : CELL_ROOM_NEAR_M;
  return { near, leave: m ? (near > 0 ? near + 15 : 0) : CELL_ROOM_LEAVE_M };
}

const M_PER_DEG_LAT = 110_540;
const mPerDegLng = (lat: number) => 111_320 * Math.cos(lat * Math.PI / 180);

/** The z20 tile key (`x/y`) of a point. */
export function cellRoomTileOf(lng: number, lat: number): string {
  const n = 2 ** CELL_ROOM_TILE_ZOOM, r = lat * Math.PI / 180;
  return `${Math.floor((lng + 180) / 360 * n)}/${Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n)}`;
}

/** A z20 tile's box [west, south, east, north]. */
export function cellRoomTileBox(key: string): [number, number, number, number] {
  const [x, y] = key.split('/').map(Number), n = 2 ** CELL_ROOM_TILE_ZOOM;
  const latOf = (t: number) => Math.atan(Math.sinh(Math.PI * (1 - 2 * t / n))) * 180 / Math.PI;
  return [x / n * 360 - 180, latOf(y + 1), (x + 1) / n * 360 - 180, latOf(y)];
}

function tileDistM(at: readonly [number, number], key: string): number {
  const [w, s, e, n] = cellRoomTileBox(key);
  return Math.hypot(Math.max(w - at[0], 0, at[0] - e) * mPerDegLng(at[1]), Math.max(s - at[1], 0, at[1] - n) * M_PER_DEG_LAT);
}

/** The z20 tiles whose cell rooms are wanted: within `near` of the rider, plus those already wanted still within `leave`. */
export function nearCellRoomTiles(at: readonly [number, number], previous: ReadonlySet<string> = new Set(), radius = cellRoomRadius()): Set<string> {
  const out = new Set<string>();
  if (!(radius.near > 0)) return out;
  const [cx, cy] = cellRoomTileOf(at[0], at[1]).split('/').map(Number);
  const reach = Math.ceil(radius.leave / 23) + 1;
  for (let dx = -reach; dx <= reach; dx++) for (let dy = -reach; dy <= reach; dy++) {
    const key = `${cx + dx}/${cy + dy}`, d = tileDistM(at, key);
    if (d <= radius.near || (previous.has(key) && d <= radius.leave)) out.add(key);
  }
  return out;
}

/** The z20 tile a store's cell rooms are built in: its footprint's centre (the outer ring's vertex mean). */
export function cellRoomTileOfFeature(f: { geometry: unknown }): string | null {
  let ring: unknown = (f.geometry as { coordinates?: unknown })?.coordinates;
  while (Array.isArray(ring) && Array.isArray(ring[0]) && Array.isArray((ring[0] as unknown[])[0])) ring = ring[0];
  if (!Array.isArray(ring) || !ring.length) return null;
  let sx = 0, sy = 0, n = 0;
  for (const p of ring as unknown[]) if (Array.isArray(p) && typeof p[0] === 'number' && typeof p[1] === 'number') { sx += p[0]; sy += p[1]; n++; }
  return n ? cellRoomTileOf(sx / n, sy / n) : null;
}

/** The cell pane range ids to hide for the stores a cellrooms chunk draws. */
export const cellPaneIdsOf = (ids: Iterable<string>): string[] => [...ids].map(id => id + CELL_PANE_SUFFIX);
