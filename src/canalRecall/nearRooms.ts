// The near-room tier (lane shop-interiors-20261211, `?shop3dInteriors`; `?nearRooms=0` draws the rooms in place in the
// walls chunk as round 1 did). Rooms behind shop glass are heavy (400-540 triangles a shop, 86-128k a z16 detail tile,
// 1.7-1.9 M resident vertices at Kalverstraat with every detail tile carrying them), so they live in their own chunks,
// one per z18 tile (~94 m), built only within ROOM_NEAR_M (60 m) of the rider and dropped past ROOM_LEAVE_M (90 m; 80/110 held 73k room triangles at Kalverstraat, over the 60k budget). The
// walls chunk keeps each room bay's pane (goods on a dark backing over the wall cut) as its own range, `<id>:pane`,
// which the page hides while the bay's rooms chunk draws. Shells and coarse chunks never carry rooms (retail is drawn in
// the walls and rooms modes only).

type G = { location?: { search?: string }; process?: { env?: Record<string, string | undefined> }; __canalRecallNearRooms?: boolean };

export const ROOMS_PREFIX = 'rooms:';
/** The range id suffix of a room bay's pane in the walls chunk. */
export const PANE_SUFFIX = ':pane';
export const ROOM_TILE_ZOOM = 18;
/** A rooms chunk is wanted within this many metres of the rider (nearest point of its z18 tile) ... */
export const ROOM_NEAR_M = 60;
/** ... and kept until the rider is this far from it, so a rider on a tile edge does not rebuild it back and forth. */
export const ROOM_LEAVE_M = 90;

let cached: boolean | undefined;
/** Default on; `?nearRooms=0` (NEAR_ROOMS=0, the global false) draws rooms in place in the walls chunk. */
export function nearRoomsOn(): boolean {
  const g = globalThis as G;
  if (typeof g.__canalRecallNearRooms === 'boolean') return g.__canalRecallNearRooms;
  return (cached ??= !/[?&]nearRooms=0\b/.test(g.location?.search ?? '') && g.process?.env?.NEAR_ROOMS !== '0');
}

const M_PER_DEG_LAT = 110_540;
const mPerDegLng = (lat: number) => 111_320 * Math.cos(lat * Math.PI / 180);

/** The z18 tile key (`x/y`) of a point. */
export function roomTileOf(lng: number, lat: number): string {
  const n = 2 ** ROOM_TILE_ZOOM, r = lat * Math.PI / 180;
  return `${Math.floor((lng + 180) / 360 * n)}/${Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n)}`;
}

/** A z18 tile's box [west, south, east, north]. */
export function roomTileBox(key: string): [number, number, number, number] {
  const [x, y] = key.split('/').map(Number), n = 2 ** ROOM_TILE_ZOOM;
  const latOf = (t: number) => Math.atan(Math.sinh(Math.PI * (1 - 2 * t / n))) * 180 / Math.PI;
  return [x / n * 360 - 180, latOf(y + 1), (x + 1) / n * 360 - 180, latOf(y)];
}

/** Metres from a point to the nearest point of a z18 tile (0 inside it). */
export function roomTileDistM(at: readonly [number, number], key: string): number {
  const [w, s, e, n] = roomTileBox(key);
  const dx = Math.max(w - at[0], 0, at[0] - e) * mPerDegLng(at[1]), dy = Math.max(s - at[1], 0, at[1] - n) * M_PER_DEG_LAT;
  return Math.hypot(dx, dy);
}

/** The z18 tiles whose rooms are wanted: within ROOM_NEAR_M of the rider, plus those already wanted still within ROOM_LEAVE_M. */
export function nearRoomTiles(at: readonly [number, number], previous: ReadonlySet<string> = new Set()): Set<string> {
  const out = new Set<string>();
  const [cx, cy] = roomTileOf(at[0], at[1]).split('/').map(Number);
  const reach = Math.ceil(ROOM_LEAVE_M / 90) + 1;
  for (let dx = -reach; dx <= reach; dx++) for (let dy = -reach; dy <= reach; dy++) {
    const key = `${cx + dx}/${cy + dy}`, d = roomTileDistM(at, key);
    if (d <= ROOM_NEAR_M || (previous.has(key) && d <= ROOM_LEAVE_M)) out.add(key);
  }
  return out;
}

/** The z18 tile a shop's rooms are built in: its shop point when it has one, else its footprint's first vertex. */
export function roomTileOfFeature(f: { properties: Record<string, unknown>; geometry: unknown }): string | null {
  const t = f.properties.shopTemplate;
  if (Array.isArray(t) && typeof t[1] === 'number' && typeof t[2] === 'number') return roomTileOf(t[1], t[2]);
  let c: unknown = (f.geometry as { coordinates?: unknown })?.coordinates;
  while (Array.isArray(c) && Array.isArray(c[0])) c = c[0];
  return Array.isArray(c) && typeof c[0] === 'number' && typeof c[1] === 'number' ? roomTileOf(c[0], c[1]) : null;
}

/** The pane range ids to hide for the shops a rooms chunk draws. */
export const paneIdsOf = (ids: Iterable<string>): string[] => [...ids].map(id => id + PANE_SUFFIX);

// Room look-ahead (David 2026-12-18: "I hate the way they rez-in at close distances"). The room tiers were wanted around
// the rider, so a shop's room was only asked for once the rider was ROOM_NEAR_M (cell rooms: 25 m) from its tile, then
// still had to be meshed in the worker: it appeared a few metres ahead. Centring both tiers on a point led along the
// rider's heading asks for the rooms ahead that much earlier for the same radius (about the same triangles: the tiles
// behind leave sooner instead). A shop beside or just passed stays through the leave hysteresis. `?roomLead=0` is the
// rider-centred tiers.
/** Metres the template-room tier's centre leads the rider. */
export const ROOM_LEAD_M = 30;
/** Metres the cell-room tier's centre leads the rider (shopCellRooms.ts). */
export const CELL_ROOM_LEAD_M = 25;

export function roomLeadOn(): boolean {
  const g = globalThis as G;
  return !/[?&]roomLead=0\b/.test(g.location?.search ?? '') && g.process?.env?.ROOM_LEAD !== '0';
}

/** The point `leadM` metres ahead of `at` along `direction` (a unit [east, north] vector), or `at` with no direction. */
export function ledPoint(at: readonly [number, number], direction: readonly [number, number] | null | undefined, leadM: number): [number, number] {
  if (!direction || !(leadM > 0) || !Number.isFinite(direction[0]) || !Number.isFinite(direction[1])) return [at[0], at[1]];
  return [at[0] + direction[0] * leadM / mPerDegLng(at[1]), at[1] + direction[1] * leadM / M_PER_DEG_LAT];
}

/**
 * Build-order bias (m, threeBuildingsBrowser chunkRank) of a room chunk against a facade chunk at the same distance.
 * Measured 2026-12-22 on a 490 m Kalverstraat ride at 5 m/s: a room tile waited 9 s (median) in the queue behind
 * facade, extras and coarse chunks, and drew 25-60 m from the rider. Rooms are small (1-4 s in the worker) and only
 * wanted within ROOM_NEAR_M, so they now go before chunks up to this far nearer (`?roomFirst=0`: the old +40 m after).
 */
export const ROOM_RANK_M = -60;
export const ROOM_RANK_OLD_M = 40;
export function roomFirstOn(): boolean {
  const g = globalThis as G;
  return !/[?&]roomFirst=0\b/.test(g.location?.search ?? '') && g.process?.env?.ROOM_FIRST !== '0';
}
