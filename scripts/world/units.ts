/**
 * Which baked shells a compile may keep (world:compile): every cell's SHEL and SHL1 files have a key made of everything
 * they are computed from, so an unchanged key means the bake would give the same bytes.
 *
 *   group key = the bake code + its data files + env + the group tile's buildings (in order) + its party-wall context + its streets
 *   cell key  = the group keys of the cell's buildings + the cell's own buildings (in order) + its hide list + its reach
 *
 * "The bake code" is the bundle the workers run (pool.ts), not a hand-kept list of files: an edit anywhere the mesher
 * imports from changes it, a comment does not. "The buildings" are the decorated features read back from the encoded
 * cell, so an extract that changes one shop changes one building's digest, however many buildings the file names.
 *
 * Keys are kept in units.json beside index.json, and a compile appends each finished cell to `<out>/units.ndjson` as it
 * goes, so an interrupted run continues where it stopped. Nothing here is trusted alone: a shell is kept only when the
 * file on disk still has the sha256 its index entry records.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const UNITS_FILE = 'units.json', JOURNAL_FILE = 'units.ndjson';
export type FileEntry = { bytes: number; gzBytes: number; sha256: string; streams: Record<string, { offset: number; bytes: number; gz: number }> };
/** One cell's baked shells. `shell` / `far` are absent when the cell has none (nothing drawn, or beyond the reach). */
export type Unit = { key: string; triangles: number; prisms: number; shell?: FileEntry; far?: FileEntry };
export type UnitsIndex = { version: 1; cells: Record<string, { key: string; triangles: number; prisms: number; shell?: string; far?: string }> };

const sha = (b: Uint8Array | string) => crypto.createHash('sha256').update(b).digest('hex');
const SUBS = { shell: 'shells', far: 'far' } as const;

/** JSON that keeps apart what JSON.stringify would merge: -0, NaN, the infinities and an undefined value. */
export function canonical(value: unknown): string {
  return JSON.stringify(value, (_k, v) => v === undefined ? '\u0000undefined' : typeof v === 'number' && (!Number.isFinite(v) || Object.is(v, -0)) ? `\u0000${Object.is(v, -0) ? '-0' : v}` : v);
}
/** A building as the bake reads it (id, properties in key order, geometry). */
export const digest = (feature: { properties: unknown; geometry: unknown }): string => sha(canonical([feature.properties, feature.geometry])).slice(0, 32);
export const keyOf = (parts: readonly (string | number | readonly string[])[]): string => sha(JSON.stringify(parts)).slice(0, 32);

/** The env variables that are set and that `code` names: a flag such as ROW_FRONT_BOXES=0 bakes other bytes. */
export function namedEnv(code: string, env: Record<string, string | undefined>): string[] {
  const system = new Set(['PATH', 'HOME', 'USER', 'SHELL', 'PWD', 'LANG', 'TERM', 'TZ', 'NODE_ENV', 'NODE_OPTIONS']);
  return Object.keys(env).filter(k => /^[A-Z][A-Z0-9_]+$/.test(k) && !system.has(k) && new RegExp(`(?:env\\??\\.|["'\`])${k}(?![A-Z0-9_])`).test(code)).sort().map(k => `${k}=${env[k]}`);
}

/** Baked cells of one compiled directory: its units.json joined to its index.json, then its journal (newer) on top. */
export function readUnits(dir: string): Map<string, Unit> {
  const out = new Map<string, Unit>(), file = (f: string) => path.join(dir, f);
  const json = (f: string) => { try { return JSON.parse(fs.readFileSync(file(f), 'utf8')); } catch { return null; } };
  const units = json(UNITS_FILE) as UnitsIndex | null, index = units && json('index.json');
  if (units?.version === 1 && index?.cells) for (const [cell, u] of Object.entries(units.cells)) {
    const entry = index.cells[cell];
    // units.json and index.json of two different compiles (one of them not copied): that cell is baked again.
    if (!entry || entry.shell?.sha256 !== u.shell || entry.far?.sha256 !== u.far) continue;
    out.set(cell, { key: u.key, triangles: u.triangles, prisms: u.prisms, ...(entry.shell ? { shell: entry.shell } : {}), ...(entry.far ? { far: entry.far } : {}) });
  }
  if (fs.existsSync(file(JOURNAL_FILE))) for (const line of fs.readFileSync(file(JOURNAL_FILE), 'utf8').split('\n')) {
    // A run stopped in the middle of a write leaves half a line.
    try { const [cell, unit] = JSON.parse(line) as [string, Unit]; if (unit?.key) out.set(cell, unit); } catch { /* skip it */ }
  }
  return out;
}

/** The unit's files as they are on disk in `dir`, or null when one is missing or is not the file the unit records. */
export function unitFiles(dir: string, cell: string, unit: Unit): { shell?: Buffer; far?: Buffer } | null {
  const out: { shell?: Buffer; far?: Buffer } = {};
  for (const field of ['shell', 'far'] as const) {
    const entry = unit[field];
    if (!entry) continue;
    const file = path.join(dir, SUBS[field], `${cell}.bin`);
    if (!fs.existsSync(file)) return null;
    const bytes = fs.readFileSync(file);
    if (sha(bytes) !== entry.sha256) return null;
    out[field] = bytes;
  }
  return out;
}

/** Write a file so that a stopped run leaves the old one or the new one, never half of it. */
export function writeWhole(file: string, bytes: Uint8Array | string): void {
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, bytes); fs.renameSync(tmp, file);
}

export function writeUnit(dir: string, cell: string, unit: Unit, files: { shell?: Uint8Array; far?: Uint8Array }): void {
  for (const field of ['shell', 'far'] as const) {
    const file = path.join(dir, SUBS[field], `${cell}.bin`), bytes = files[field];
    if (bytes) writeWhole(file, bytes); else fs.rmSync(file, { force: true });
  }
  fs.appendFileSync(path.join(dir, JOURNAL_FILE), `${JSON.stringify([cell, unit])}\n`);
}

/** The finished run's units.json; the journal it replaces goes. Call after index.json is written. */
export function writeUnitsIndex(dir: string, units: ReadonlyMap<string, Unit>): void {
  const cells: UnitsIndex['cells'] = {};
  for (const [cell, u] of [...units].sort(([a], [b]) => a < b ? -1 : 1)) cells[cell] = { key: u.key, triangles: u.triangles, prisms: u.prisms, ...(u.shell ? { shell: u.shell.sha256 } : {}), ...(u.far ? { far: u.far.sha256 } : {}) };
  writeWhole(path.join(dir, UNITS_FILE), JSON.stringify({ version: 1, cells } satisfies UnitsIndex));
  fs.rmSync(path.join(dir, JOURNAL_FILE), { force: true });
}
