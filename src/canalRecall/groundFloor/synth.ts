// One owner per ground floor (lane shop-host-fit-20261211, feedback triage plan R1; `?shopHost=1`, SHOP_HOST=1 in Node;
// default off). On an ordinary pand with a shop the ground floor was drawn twice: the facade painter's shop band across
// the whole ground storey (with its own door bay), and a template box of at most 9 m (FRONT.maxSpanM) centred on the
// OSM point, with a door of its own. Where the frontage is wider than the box, or the doors differ, a rider sees two
// stores ("why does it look like two stores overlaid?", 8235ea3d; "door intersection is bad", 4f3d8833). With the rule
// on, a procedural shop pand with no photo-read record gets one synthesised from its own frontage, and the front goes down
// the ground-floor path (threeBuildingMesh groundFloorFrontOn): one pui over the whole street run, the wall behind it cut,
// one door system (the record's door opening is the shop's and the house's door), the sign band over the openings.
// Pure: the mesh worker, Node and tests.
import { piersBetween, type GfOpening, type GroundFloorDraw } from './types.js';

export const SHOP_HOST_DEFAULT = false;
export function shopHostEnabled(search?: string | null, env?: string | null): boolean {
  const q = search ? /[?&]shopHost=([01])\b/.exec(search)?.[1] : undefined;
  const v = q ?? (env === '0' || env === '1' ? env : undefined);
  return v === undefined ? SHOP_HOST_DEFAULT : v === '1';
}
let cached: boolean | undefined;
/** The flag for this page, worker (engine/workerPool.ts forwards it) or process; a test sets `__canalRecallShopHost`. */
export function shopHostOn(): boolean {
  const g = globalThis as { __canalRecallShopHost?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallShopHost === 'boolean') return g.__canalRecallShopHost;
  return (cached ??= shopHostEnabled(g.location?.search ?? null, g.process?.env?.SHOP_HOST ?? null));
}

/**
 * Proportions of a synthesised pui (m). The Haarlemmerdijk traces (retailTemplates.ts PUI) give 4-8 m fronts of 1.5-3.5 m
 * panes between narrow posts, a 0.75-1.1 m door, a 0.4-0.5 m stall riser and a 0.6 m board over the glass.
 */
export const HOST_PUI = {
  /** A pane at most this wide; wider glass is split by a post. */
  paneMaxM: 3.4,
  /** A post between panes, and the end posts against the neighbours. */
  postM: 0.24, endM: 0.3,
  /** The door opening: its width, and a run shorter than doorRunM keeps its door inside the one shop opening. */
  doorM: 1.1, doorRunM: 4.2,
  /** The opening reaches the pavement: the shop's own stall riser (retailFront.ts FRONT.riserM) stands inside it. */
  sillM: 0,
  /** Head under the storey top, leaving the board; never under minHeadM. */
  boardM: 0.6, headGapM: 0.15, minHeadM: 2.4,
} as const;

/** Stable 0..1 from a string (FNV-1a), for which end the door takes. */
function hash01(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
}

export type HostRun = {
  /** The street run the front fills (m). */
  runM: number;
  /** The ground storey's height (m), the mesher's groundM. */
  groundM: number;
  /** Seed for the door's end (the pand id). */
  seed: string;
  /** Where along the run (0..1, left to right as seen) the house's own street door stands, when the mesher knows it. */
  doorAt?: number;
  /** The tenant's board colour (its measured board or paint, else its template's fascia): the tenant owns the sign. */
  boardHex?: string;
};

/**
 * The host's ground floor as a record: shop openings across the run between posts, one door opening at the house door's
 * end (or the seeded end), a painted pui finish and a fascia board over the glass. A run too short for a separate door
 * is one shop opening (the front draws its door inside it). Null under 1.2 m (no front).
 */
export function hostGroundFloor(run: HostRun): GroundFloorDraw | null {
  const W = run.runM;
  if (!(W >= 1.2)) return null;
  const head = Math.max(HOST_PUI.minHeadM, run.groundM - HOST_PUI.boardM - HOST_PUI.headGapM - 0.12);
  const end = Math.min(HOST_PUI.endM, W * 0.06), f = (m: number) => m / W;
  const openings: GfOpening[] = [];
  const shopRange = (a: number, b: number) => {
    const span = b - a;
    if (span < 0.6) return;
    const n = Math.max(1, Math.ceil((span + HOST_PUI.postM) / (HOST_PUI.paneMaxM + HOST_PUI.postM)));
    const pane = (span - (n - 1) * HOST_PUI.postM) / n;
    for (let k = 0; k < n; k++) { const a0 = a + k * (pane + HOST_PUI.postM); openings.push({ a0: f(a0), a1: f(a0 + pane), sillM: HOST_PUI.sillM, headM: head, head: 'flat', kind: 'shop' }); }
  };
  if (W < HOST_PUI.doorRunM) shopRange(end, W - end);
  else {
    const right = run.doorAt !== undefined ? run.doorAt >= 0.5 : hash01(`${run.seed}:hostDoor`) >= 0.5;
    const d0 = right ? W - end - HOST_PUI.doorM : end, d1 = d0 + HOST_PUI.doorM;
    const door: GfOpening = { a0: f(d0), a1: f(d1), sillM: 0, headM: head, head: 'flat', kind: 'door' };
    if (right) { shopRange(end, d0 - HOST_PUI.postM); openings.push(door); } else { openings.push(door); shopRange(d1 + HOST_PUI.postM, W - end); }
  }
  if (!openings.length) return null;
  openings.sort((p, q) => p.a0 - q.a0);
  return {
    openings,
    piers: piersBetween(openings, 'timber'),
    plinth: { kind: 'none', heightM: 0 },
    groundFinish: { material: 'painted-pui' },
    fascia: { kind: 'band', heightM: HOST_PUI.boardM, ...(run.boardHex && /^#[0-9a-f]{6}$/i.test(run.boardHex) ? { hex: run.boardHex } : {}) },
    sign: { kind: 'fascia' },
  };
}

/** A host front's run longer than this is a block's frontage, not one shop's (note 228f57ec) (m). */
export const HOST_LONG_RUN_M = 16;
/** The length a host front spans on a run: the whole run, or `capM` around the shop's point on a block frontage (the
 *  mesher then draws no corner wrap). HEMA, Jan Pieter Heijestraat (pand 0363100012093995): one 40 m frontage of a
 *  housing block took the HEMA front end to end and round the corner. */
export function hostFrontRunM(runM: number, capM: number): number {
  return runM > HOST_LONG_RUN_M ? Math.min(runM, capM) : runM;
}

/** The length (m) of the footprint edge nearest `at` [lng, lat]: the shop's frontage; 0 when unreadable. */
export function frontEdgeM(geometry: unknown, at: readonly [number, number]): number {
  const g = geometry as { type?: string; coordinates?: unknown };
  const polys = g?.type === 'Polygon' ? [g.coordinates] : g?.type === 'MultiPolygon' ? (g.coordinates as unknown[]) : [];
  const kx = 111320 * Math.cos((at[1] * Math.PI) / 180), ky = 111320;
  let best = { d: Infinity, len: 0 };
  for (const poly of polys as number[][][][]) for (const ring of poly ?? []) for (let i = 1; i < (ring?.length ?? 0); i++) {
    const ax = (ring[i - 1][0] - at[0]) * kx, ay = (ring[i - 1][1] - at[1]) * ky, bx = (ring[i][0] - at[0]) * kx, by = (ring[i][1] - at[1]) * ky;
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy);
    if (len < 1e-6) continue;
    const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (len * len))), d = Math.hypot(ax + dx * t, ay + dy * t);
    if (d < best.d) best = { d, len };
  }
  return best.len;
}
/** A shop whose nearest footprint edge is longer than HOST_LONG_RUN_M fronts a block: the pand's other shop cells keep
 *  their own colours, not the template front's board (note 228f57ec: HEMA's red ran along a 40 m housing block,
 *  Jan Pieter Heijestraat, and round its corner). A deep canal-belt shop fronts on its short street edge, unchanged. */
export function blockFrontage(geometry: unknown, at: readonly [number, number]): boolean { return frontEdgeM(geometry, at) > HOST_LONG_RUN_M; }
