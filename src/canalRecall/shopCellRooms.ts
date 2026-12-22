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
 * inside the quad, as [a0, a1] in metres along the edge, at least `minM` (CELL_GLASS_MIN_M) wide; a cell the quad cuts gives
 * the part of its glass inside the quad (`cut`, cellCutPanesOn), else nothing.
 */
export function cellGlassSpans(u0: number, u1: number, along0: number, along1: number, lenM: number, glassShare: number, cut = cellCutPanesOn(), minM = CELL_GLASS_MIN_M): Array<[number, number]> {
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
    if (a1 - a0 >= minM) out.push([a0, a1]);
  }
  return out;
}

/** Wall kept between a cell's glass and a homes' door beside it (m). */
export const CELL_DOOR_GAP_M = 0.1;

/**
 * Cell panes [a0, a1] (m) kept clear of the homes' doors in the same wall (homeDoors.ts): a pane a door overlaps is
 * narrowed to what is left on either side, each part at least `minM` wide. Without doors the panes come back as they are.
 */
export function clearOfDoors(spans: Array<[number, number]>, doors: ReadonlyArray<readonly [number, number]>, minM = CELL_GLASS_MIN_M): Array<[number, number]> {
  let out = spans;
  for (const [d0, d1] of doors) {
    const lo = d0 - CELL_DOOR_GAP_M, hi = d1 + CELL_DOOR_GAP_M;
    out = out.flatMap(([a0, a1]): Array<[number, number]> => (hi <= a0 || lo >= a1 ? [[a0, a1]]
      : ([[a0, lo], [hi, a1]] as Array<[number, number]>).filter(([p, r]) => r - p >= minM)));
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

// ---------------------------------------------------------------------------------------------------------------------
// Lane shop-glass-20261212 (feedback cluster A, David 2026-12-12). Four flags, each byte-identical when off.
// ---------------------------------------------------------------------------------------------------------------------

type FlagHost = { location?: { search?: string }; process?: { env?: Record<string, string | undefined> } } & Record<string, unknown>;
/** A lane flag: the global `__canalRecall<Name>` (boolean) wins, then `?<name>=0|1`, then `<ENV>=0|1`, else `fallback`. */
function laneFlag(name: string, env: string, fallback: boolean): boolean {
  const g = globalThis as FlagHost, key = `__canalRecall${name[0].toUpperCase()}${name.slice(1)}`;
  if (typeof g[key] === 'boolean') return g[key] as boolean;
  const m = new RegExp(`[?&]${name}=(0|1)\\b`).exec(g.location?.search ?? '');
  if (m) return m[1] === '1';
  const v = g.process?.env?.[env];
  return v === '1' ? true : v === '0' ? false : fallback;
}

/**
 * A1 (notes bdf1d78b Paardenstraat, 8396709d Damstraat, 969841cf Reguliersbreestraat: "why black?"). A store's cell
 * rooms were built by the z20 tile of its footprint's centre, so along a pand longer than the tier (the Amsterdamsche
 * Bank, 100 m round three streets) the rider stood at the glass while the centre was 40 m off and the cells stayed the
 * walls chunk's dark pane. With `?cellRoomCells` each cell's room is built in the z20 tile of its own glass centre, and
 * the walls chunk ranges its panes per tile (`<id>:cellpane@<x>/<y>`), so the panes hide tile by tile as rooms arrive.
 */
export const cellRoomCellsOn = (): boolean => laneFlag('cellRoomCells', 'CELL_ROOM_CELLS', true);
/** A1: the far cell pane is the store's painted goods (else a lit glass tone), never the near-black plain glass. */
export const cellPaneGoodsOn = (): boolean => laneFlag('cellPaneGoods', 'CELL_PANE_GOODS', true);
/**
 * A2 (notes de1c32da "why no glass?", d4e8e0ab Salsa Shop, 028002dc "internal partition"): a 3D room had no glass in
 * front of it (the pane hides when the room arrives). With `?roomGlass` every room (template and cell) carries a glazing
 * sheet on the glass line: a thin frame bead and the street's reflection as two slanted streaks; the cells of one quad
 * join into one room across piers up to ROOM_JOIN_PIER_M (no partition wall behind a pier).
 */
export const roomGlassOn = (): boolean => laneFlag('roomGlass', 'ROOM_GLASS', false);
/**
 * Round-48 regressions (notes 2a6c7f00 Dam "weird when I'm close", 969841cf Reguliersbreestraat corner): a room is a box
 * ROOM.depthM deep behind its glass, so on a concave curve or a thin wing it stood out through the neighbouring facets
 * into the street. With `?roomClip` the room's depth is clipped to the footprint (rays from its glass, a wall's margin
 * short of the first ring edge they meet); and a curved front's facets glaze down to CURVE_GLASS_MIN_M.
 */
export const roomClipOn = (): boolean => laneFlag('roomClip', 'ROOM_CLIP', true);

/** Cells of one quad join one room across a pier up to this wide (`?roomGlass`). */
export const ROOM_JOIN_PIER_M = 1.6;
/** A room stops this far short of the footprint edge its rays meet (`?roomClip`): the party or back wall's thickness. */
export const ROOM_CLIP_MARGIN_M = 0.2;
/** A clipped room shallower than this draws no room (the cell keeps its pane / painted cell). */
export const ROOM_MIN_DEPTH_M = 0.45;
/** On a facet of a curve (an edge shorter than CURVE_FACET_MAX_M) glass down to this wide is cut (`?roomClip`). */
export const CURVE_GLASS_MIN_M = 0.2;
export const CURVE_FACET_MAX_M = 2.5;
/** A facet turning less than this off both ring neighbours is part of a curve (`?roomClip`). */
export const CURVE_TURN_MAX_DEG = 30;

/** The pane range id of a store's cells in one z20 tile (`?cellRoomCells`). */
export const cellPaneTileId = (id: string, tile: string): string => `${id}${CELL_PANE_SUFFIX}@${tile}`;
/** The building id of a cell pane range (`<id>:cellpane` or `<id>:cellpane@<tile>`), or null for any other range. */
export function cellPaneBase(rangeId: string): string | null {
  const i = rangeId.lastIndexOf(CELL_PANE_SUFFIX);
  if (i < 0) return null;
  const rest = rangeId.slice(i + CELL_PANE_SUFFIX.length);
  return rest === '' || rest[0] === '@' ? rangeId.slice(0, i) : null;
}

/** The z20 tile of a point in a chunk's local metres (x east, y north of `origin`, as threeBuildingMesh projects). */
export function cellRoomTileOfLocal(x: number, y: number, origin: { lng: number; lat: number }): string {
  return cellRoomTileOf(origin.lng + x / mPerDegLng(origin.lat), origin.lat + y / M_PER_DEG_LAT);
}

const featureTiles = new WeakMap<object, readonly string[]>();
/**
 * The z20 tiles a store's footprint rings touch (`?cellRoomCells`): every ring edge sampled at most CELL_TILE_STEP_M
 * apart, both ends included. Every cell's glass lies on a ring edge, so its tile is one of these (the cellrooms chunk of
 * each such tile near the rider builds the cells whose glass centre falls in it).
 */
export function cellRoomTilesOfFeature(f: { geometry: unknown }): readonly string[] {
  const hit = featureTiles.get(f as object);
  if (hit) return hit;
  const out = new Set<string>();
  const walk = (c: unknown): void => {
    if (!Array.isArray(c) || !c.length) return;
    if (typeof (c[0] as unknown[])?.[0] === 'number') {
      const ring = c as number[][];
      for (let i = 0; i < ring.length; i++) {
        const [x0, y0] = ring[i], [x1, y1] = ring[(i + 1) % ring.length];
        if (typeof x0 !== 'number' || typeof y0 !== 'number' || typeof x1 !== 'number' || typeof y1 !== 'number') continue;
        const m = Math.hypot((x1 - x0) * mPerDegLng(y0), (y1 - y0) * M_PER_DEG_LAT), n = Math.max(1, Math.ceil(m / CELL_TILE_STEP_M));
        for (let k = 0; k <= n; k++) out.add(cellRoomTileOf(x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n));
      }
      return;
    }
    for (const r of c) walk(r);
  };
  walk((f.geometry as { coordinates?: unknown })?.coordinates);
  const list = [...out];
  featureTiles.set(f as object, list);
  return list;
}
const CELL_TILE_STEP_M = 0.25;
/** roomDepthIn: a crossing nearer than this of an edge parallel to the glass is a stepped piece of the front, skipped. */
const STEP_IGNORE_M = 0.35;
/** roomDepthIn: such a piece may lean this much (sine) to the glass: a front that bends (Our Closet, Haarlemmerdijk, note 0e03d1c8: 10 degrees; 0.1 took its
 *  own second piece for the back wall and left the room no depth). */
const BENT_FRONT_SLOPE = 0.3;

/** A ring edge in local metres. */
type Seg = { x0: number; y0: number; x1: number; y1: number };
/**
 * `?roomClip`: how deep (m) a room may reach behind the glass [c0, c1] along `edge` (x0, y0 the start, ux/uy along, nx/ny
 * out of the wall) and stay inside the footprint `ring`: rays into the building from points along the glass (every
 * 0.1 m, the ends 2 cm in), the nearest crossing of any other ring edge (a parallel one nearer than STEP_IGNORE_M is a
 * stepped piece of the same front, skipped), less ROOM_CLIP_MARGIN_M; capped at `maxM`.
 */
export function roomDepthIn(edge: { x0: number; y0: number; ux: number; uy: number; nx: number; ny: number }, c0: number, c1: number, ring: readonly Seg[], maxM: number, self?: Seg): number {
  const a0 = Math.min(c0, c1) + 0.02, a1 = Math.max(c0, c1) - 0.02, steps = Math.max(1, Math.ceil((a1 - a0) / 0.1));
  const dx = -edge.nx, dy = -edge.ny;
  let best = maxM + ROOM_CLIP_MARGIN_M;
  for (let k = 0; k <= steps; k++) {
    const a = a1 > a0 ? a0 + (a1 - a0) * k / steps : (c0 + c1) / 2, px = edge.x0 + edge.ux * a, py = edge.y0 + edge.uy * a;
    for (const s of ring) {
      if (s === self) continue;
      const ex = s.x1 - s.x0, ey = s.y1 - s.y0, den = dx * ey - dy * ex;
      if (Math.abs(den) < 1e-12) continue;
      const wx = s.x0 - px, wy = s.y0 - py, t = (wx * ey - wy * ex) / den, u = (wx * dy - wy * dx) / den;
      if (!(t > 1e-4 && u >= -1e-9 && u <= 1 + 1e-9 && t < best)) continue;
      // A piece of the same front stepped a few cm back (a pui traced in steps) — or the short jog connecting two
      // stepped pieces (e.g. a 14 cm facade step on G-Star, P.C. Hooftstraat 26-28) — is not the room's back wall.
      if (t < STEP_IGNORE_M) {
        const len = Math.hypot(ex, ey);
        const d0 = Math.abs((s.x0 - edge.x0) * edge.nx + (s.y0 - edge.y0) * edge.ny);
        const d1 = Math.abs((s.x1 - edge.x0) * edge.nx + (s.y1 - edge.y0) * edge.ny);
        if (Math.abs(ex * edge.nx + ey * edge.ny) < BENT_FRONT_SLOPE * len || (d0 < STEP_IGNORE_M && d1 < STEP_IGNORE_M)) continue;
      }
      best = t;
    }
  }
  return Math.max(0, Math.min(maxM, best - ROOM_CLIP_MARGIN_M));
}

/**
 * A3, the "half window" (notes 60832119 Amstelstraat "why this weird half window?", cdcf78a1 2e Hugo de Grootstraat).
 * A painted pane is not flat: the shader (look/shopInteriorGlsl.ts) puts its goods cell, or its shop-room cell, on the
 * back wall of a parallax room 1.05 (goods) / 1.35 (room) pane-heights deep, so seen from a rider's eye (and more from
 * the chase camera above it) the top third is the room's ceiling with its light strip, a hard line where the ceiling
 * meets the back wall, and the bottom a flat floor: the goods show only in a band across the middle. The goods cell's
 * own painted glass (retailGoods.ts glassOver) then greys the top 40 % of that band again, and the historic pui
 * (retailFit/historicPuiFront.ts) lays an opaque reflection band over its top 32 %. With `?paneFill` the rooms are
 * PANE_FILL_GOODS_DEPTH / PANE_FILL_ROOM_DEPTH deep (the back wall fills the pane), the painted reflection is a faint
 * top gradient, and the pui's band is a thin soft strip.
 */
export const paneFillOn = (): boolean => laneFlag('paneFill', 'PANE_FILL', true);
export const PANE_FILL_GOODS_DEPTH = 0.35;
export const PANE_FILL_ROOM_DEPTH = 0.5;
/** The city-look defines `?paneFill` adds (shopInteriorGlsl.ts); none when off. */
export const paneFillDefines = (on = paneFillOn()): Record<string, string> => (on ? { SHOP_PANE_FILL: '' } : {});
