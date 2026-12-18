// One owner per ground floor (lane shop-host-fit-20261211, feedback triage plan R1; now `?hostPui=1`, HOST_PUI=1 in Node;
// default off; `shopHost` below is the default-on one-front-per-business rule). On an ordinary pand with a shop the ground floor was drawn twice: the facade painter's shop band across
// the whole ground storey (with its own door bay), and a template box of at most 9 m (FRONT.maxSpanM) centred on the
// OSM point, with a door of its own. Where the frontage is wider than the box, or the doors differ, a rider sees two
// stores ("why does it look like two stores overlaid?", 8235ea3d; "door intersection is bad", 4f3d8833). With the rule
// on, a procedural shop pand with no photo-read record gets one synthesised from its own frontage, and the front goes down
// the ground-floor path (threeBuildingMesh groundFloorFrontOn): one pui over the whole street run, the wall behind it cut,
// one door system (the record's door opening is the shop's and the house's door), the sign band over the openings.
// Pure: the mesh worker, Node and tests.
import { piersBetween, type GfOpening, type GroundFloorDraw } from './types.js';

// David 2026-12-17 ("we should have multiple fronts on a building"): `shopHost` is on by default and means one front per
// business on a multi-tenant pand, each over its own unit (template-units.ts), drawn by the default template path
// (threeBuildingMesh retailFrontOn, the chain-unit beside path widened to every unit). `?shopHost=0` / SHOP_HOST=0 off,
// byte-identical to before. The rest of the old shopHost bundle (this file's synthesised host pui over the whole run, the
// host ground storey, host unit puis, span host puis, measured host paint) judged better at only 3-4 of 16 poses and,
// on the front-fit audit, opened the cut on ~every front: it stays opt-in as `?hostPui=1` / HOST_PUI=1.
export const SHOP_HOST_DEFAULT = true;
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
/** The old one-owner-per-ground-floor synthesis (this file's hostGroundFloor and its mesher paths); default off. */
export const HOST_PUI_DEFAULT = false;
export function hostPuiEnabled(search?: string | null, env?: string | null): boolean {
  const q = search ? /[?&]hostPui=([01])\b/.exec(search)?.[1] : undefined;
  const v = q ?? (env === '0' || env === '1' ? env : undefined);
  return v === undefined ? HOST_PUI_DEFAULT : v === '1';
}
let cachedPui: boolean | undefined;
/** `?hostPui=1` for this page, worker or process; a test sets `__canalRecallHostPui`. */
export function hostPuiOn(): boolean {
  const g = globalThis as { __canalRecallHostPui?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallHostPui === 'boolean') return g.__canalRecallHostPui;
  return (cachedPui ??= hostPuiEnabled(g.location?.search ?? null, g.process?.env?.HOST_PUI ?? null));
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

/** The shop cells of a block's long street run: the plain dark pui (an unstated colour takes the period default). */
export const BLOCK_RUN_ACCENT = '#3a3734';
/** The shop-cell colour a street run draws: the template front's board (accentHex, note e285e8bf) on a shop-sized run,
 *  the pand's own colour (blockAccentHex) on a run longer than HOST_LONG_RUN_M, a block's frontage where the front is
 *  one shop of many (note 228f57ec: HEMA's red ran the 40 m Jan Pieter Heijestraat block, 0363100012093995). */
export function runAccentHex(b: { accentHex?: string; blockAccentHex?: string }, runM: number): string | undefined {
  return b.blockAccentHex && runM > HOST_LONG_RUN_M ? b.blockAccentHex : b.accentHex;
}
