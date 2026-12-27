/**
 * Balconies and dormers as read from street photos (lane street-look, 2026-12-22). `?readFronts=0` draws the earlier dice.
 *
 * The describer's v4.3 answers were held (houseSpec/spec.ts SPEC_HELD_READS) because their first test had 1-13 examples
 * a class. Scored again on the 186 pands that also have a hand-made front: balconies right on 25 of 28 (the rows exact
 * on 22 of 25), dormers on 85 of 97 (the count exact on 71 of 85). Those two draw. Door surrounds (0 of 13) stay held.
 * Bay windows (one example there) come from the rows read by eye (`rows` below).
 *
 * `read-fronts.json` (scripts/look/build-read-fronts.ts) lists them per pand; the enricher stamps `readBalconies` and
 * the roof planner's own `roofDormer`. It is composed into gameTileEnricher.ts, so live tiles and baked cells agree.
 */
import { unpackIds } from '../look/packedIds.js';
import { streetFrontText, type StreetFronts } from '../postwarKit/readStreet.js';
import { PANE_CELLS, type PaneCells } from '../look/smallPanes.js';

export const READ_FRONTS_FILE = 'read-fronts.json';
export const READ_FRONTS_DEFAULT: boolean = true;

/** Rows with balconies (0 = ground, [] = seen, none; null = not read), whether the roof shows a dormer, and a bay window. */
export type ReadFront = { b: number[] | null; d: boolean | null; e?: boolean; /** Upper windows: small panes in a grid, or large ones. */ w?: 'small' | 'large' };
/**
 * Whole rows of 1870-1944 read by eye, one photograph a row (scripts/look/prewar-fronts.ts): their homes by what the
 * front carries, as packed ids (look/packedIds.ts). `bare` is as good as the others: seen, and nothing there.
 */
export interface ReadRows { bays: string; balconies: string; both: string; bare: string }
export interface ReadFrontsTable { version: 1; source: string; ids: Record<string, ReadFront>; rows?: ReadRows;
  /** Packed ids of houses whose gable carries carving: `rich` a crest and vases (the monuments register names it), `crest` a carved attic over a cornice (seen on a photo). */
  carving?: { rich: string; crest: string };
  /** Packed ids by the gable a photo shows, where the register says nothing or names one that is gone (scripts/look/gables-seen.json). */
  gables?: Partial<Record<ReadGable, string>>;
  /** Packed ids by the panes counted in one upper window (look/smallPanes.ts); beats `w`. */
  panes?: Partial<Record<PaneCells, string>>;
  /** Packed ids by the panes of the higher floors (look/smallPanes.ts highPanesOf: `nine1`). */
  panesHigh?: Record<string, string>;
  /** Free end walls of post-war rows and flats by 16-digit pand: windows and doors as a photo shows them (postwarKit/endWalls.ts parseReadEnd). */
  ends?: Record<string, string>;
  /** Street fronts of post-war flats: windows, doors, balconies and stair glass as a photo shows them. */
  streets?: StreetFronts }
/** The gable shapes a photo reading names: roof planner shapes. */
export const READ_GABLES = ['neck', 'bell', 'spout', 'step', 'plain', 'cornice'] as const;
export type ReadGable = typeof READ_GABLES[number];
/** Every storey over the ground; the wall's own storeys cut it (balconyStoreys). */
const UPPER_ROWS = [1, 2, 3, 4, 5, 6];
const ROW_FRONTS: Record<keyof ReadRows, ReadFront> = {
  bays: { b: [], d: null, e: true }, balconies: { b: UPPER_ROWS, d: null, e: false },
  both: { b: UPPER_ROWS, d: null, e: true }, bare: { b: [], d: null, e: false } };
const unpacked = new WeakMap<ReadRows, Map<string, ReadFront>>();
function rowFront(rows: ReadRows, id: string): ReadFront | undefined {
  let fronts = unpacked.get(rows);
  if (!fronts) {
    fronts = new Map();
    for (const [kind, read] of Object.entries(ROW_FRONTS)) for (const pand of unpackIds(rows[kind as keyof ReadRows] ?? '')) fronts.set(pand, read);
    unpacked.set(rows, fronts);
  }
  return fronts.get(id.slice(-16));
}
type Carving = NonNullable<ReadFrontsTable['carving']>;
const carvings = new WeakMap<Carving, Map<string, keyof Carving>>();
function carvingRead(table: Carving, id: string): keyof Carving | undefined {
  let of = carvings.get(table);
  if (!of) { of = new Map(); for (const kind of ['rich', 'crest'] as const) for (const pand of unpackIds(table[kind] ?? '')) of.set(pand, kind); carvings.set(table, of); }
  return of.get(id.slice(-16));
}

const gablesOf = new WeakMap<object, Map<string, ReadGable>>();
function gableRead(table: NonNullable<ReadFrontsTable['gables']>, id: string): ReadGable | undefined {
  let of = gablesOf.get(table);
  if (!of) { of = new Map(); for (const shape of READ_GABLES) for (const pand of unpackIds(table[shape] ?? '')) of.set(pand, shape); gablesOf.set(table, of); }
  return of.get(id.slice(-16));
}
const highs = new WeakMap<Record<string, string>, Map<string, string>>();
function panesHigh(table: Record<string, string>, id: string): string | undefined {
  let of = highs.get(table);
  if (!of) { of = new Map(); for (const [key, ids] of Object.entries(table)) for (const pand of unpackIds(ids)) of.set(pand, key); highs.set(table, of); }
  return of.get(id.slice(-16));
}
type Panes = NonNullable<ReadFrontsTable['panes']>;
const counted = new WeakMap<Panes, Map<string, PaneCells>>();
function panesCounted(table: Panes, id: string): PaneCells | undefined {
  let of = counted.get(table);
  if (!of) { of = new Map(); for (const cells of PANE_CELLS) for (const pand of unpackIds(table[cells] ?? '')) of.set(pand, cells); counted.set(table, of); }
  return of.get(id.slice(-16));
}

type FlagGlobals = { __canalRecallReadFronts?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
/** `?readFronts=0|1`, else globalThis `__canalRecallReadFronts`, else env READ_FRONTS, else the default. */
export function readFrontsOn(search?: string): boolean {
  const g = globalThis as FlagGlobals;
  const v = new URLSearchParams(search ?? g.location?.search ?? '').get('readFronts');
  if (v) return v !== '0';
  if (typeof g.__canalRecallReadFronts === 'boolean') return g.__canalRecallReadFronts;
  const e = g.process?.env?.READ_FRONTS;
  return e ? e !== '0' : READ_FRONTS_DEFAULT;
}

export const isReadFrontsTable = (t: unknown): t is ReadFrontsTable =>
  !!t && typeof t === 'object' && (t as ReadFrontsTable).version === 1 && !!(t as ReadFrontsTable).ids && typeof (t as ReadFrontsTable).ids === 'object';

interface Feature { properties: Record<string, unknown> }
/** Stamp the reads on one tile's features in place; returns how many were stamped. */
export function applyReadFronts(features: Feature[], table: ReadFrontsTable): number {
  let n = 0;
  for (const f of features) {
    const id = String(f.properties?.id ?? ''), carving = table.carving && carvingRead(table.carving, id);
    if (carving) f.properties.readCarving = carving;
    const gable = table.gables && gableRead(table.gables, id);
    if (gable) f.properties.readGable = gable;
    const cells = table.panes && panesCounted(table.panes, id);
    if (cells) f.properties.readPaneCells = cells;
    const high = cells && table.panesHigh && panesHigh(table.panesHigh, id);
    if (high) f.properties.readPanesHigh = high;
    const end = table.ends?.[id.slice(-16)];
    if (end) f.properties.readEnd = end;
    const front = table.streets && streetFrontText(table.streets, id.slice(-16));
    if (front) f.properties.readStreet = front;
    const own = table.ids[id], row = table.rows && rowFront(table.rows, id);
    if (!own && !row) continue;
    // A house's own reading beats its row's; only the row reading says anything of bay windows.
    const read: ReadFront = { b: own?.b ?? row?.b ?? null, d: own?.d ?? null, e: row?.e };
    if (read.e !== undefined) f.properties.readBay = read.e;
    if (read.b) f.properties.readBalconies = read.b;
    if (own?.w) f.properties.readPanes = own.w;
    if (read.d !== null) f.properties.roofDormer = read.d;
    n++;
  }
  return n;
}

type Enricher = (tile: { z: number; x: number; y: number }, signal: AbortSignal) => Promise<((features: Feature[]) => void) | undefined | void>;
/** The table, fetched once per extract path; a missing or malformed one changes nothing. */
export function readFrontsEnricher(extractPath: string, fetchJson: (url: string) => Promise<unknown> = url => fetch(url).then(r => (r.ok ? r.json() : null))): Enricher {
  let table: Promise<ReadFrontsTable | null> | null = null;
  return async () => {
    table ??= fetchJson(`${extractPath.replace(/\/$/, '')}/${READ_FRONTS_FILE}`).then(t => (isReadFrontsTable(t) ? t : null)).catch(() => null);
    const t = await table;
    return t ? (features: Feature[]) => { applyReadFronts(features, t); } : undefined;
  };
}

/** Upper storeys (0 = first above the ground) of a wall `storeys` high that the read puts a balcony on. */
export const balconyStoreys = (rows: readonly number[], storeys: number): number[] => rows.map(r => r - 1).filter(k => k >= 0 && k < storeys);
