/**
 * Balconies and dormers as read from street photos (lane street-look, 2026-12-22). `?readFronts=0` draws the earlier dice.
 *
 * The describer's v4.3 answers were held (houseSpec/spec.ts SPEC_HELD_READS) because their first test had 1-13 examples
 * a class. Scored again on the 186 pands that also have a hand-made front: balconies right on 25 of 28 (the rows exact
 * on 22 of 25), dormers on 85 of 97 (the count exact on 71 of 85). Those two draw. Door surrounds (0 of 13) stay held, and
 * so do bay windows (one example).
 *
 * `read-fronts.json` (scripts/look/build-read-fronts.ts) lists them per pand; the enricher stamps `readBalconies` and
 * the roof planner's own `roofDormer`. It is composed into gameTileEnricher.ts, so live tiles and baked cells agree.
 */
export const READ_FRONTS_FILE = 'read-fronts.json';
export const READ_FRONTS_DEFAULT: boolean = true;

/** Rows with balconies (0 = ground, [] = seen, none; null = not read) and whether the roof shows a dormer. */
export type ReadFront = { b: number[] | null; d: boolean | null };
export interface ReadFrontsTable { version: 1; source: string; ids: Record<string, ReadFront> }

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
    const read = table.ids[String(f.properties?.id ?? '')];
    if (!read) continue;
    if (read.b) f.properties.readBalconies = read.b;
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
