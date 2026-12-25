/**
 * What a local gate run leaves behind, and the rule a landing is held to (`npm run gate`, `npm run gate:land`).
 *
 * David, 2026-12-22: the checks run on our own machines and a local rule keeps main green; GitHub is a nightly look.
 * So a run writes a record of each part it judged, filed under the git TREE it judged: a merge of a branch that already
 * contains main has the branch's own tree, so the record that let it land is also main's record afterwards.
 *
 * The rule (`judge`): every part has a record for exactly the tree that lands, and nothing in them fails that main's
 * own record does not fail too. Once main's record is green, that allows nothing at all.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { copyFile, readdir, rename, stat, utimes } from 'node:fs/promises';
import { hostname } from 'node:os';
import { join } from 'node:path';
import type { Part } from '../check-canal/steps.ts';

/** One unit that failed or never ran. */
export interface Failure {
  unit: string;
  /** Not run, because something it needs failed. */
  skipped?: boolean;
  /** The failing tests or lines inside it (`failingLines`); empty when its output names none. */
  lines: string[];
}

export interface PartRecord {
  tree: string;
  commit: string;
  part: Part;
  at: string;
  host: string;
  node: string;
  minutes: number;
  /** Units judged, and how many of them the cache answered. */
  units: number;
  unchanged: number;
  failures: Failure[];
}

export const RECORD_DAYS = 30;

/** Failing tests of a `node --test` run, or the FAIL lines of a check, without timings. In the order they appear. */
export function failingLines(output: string): string[] {
  const out = new Set<string>();
  for (const raw of output.replace(/\x1b\[[0-9;]*m/g, '').split('\n')) {
    const test = /^\s*✖ (.+?) \([\d.]+m?s\)\s*$/.exec(raw);
    if (test) { out.add(test[1]); continue; }
    const tap = /^\s*not ok \d+ - (.+?)\s*$/.exec(raw);
    if (tap) { out.add(tap[1]); continue; }
    if (/^\s*(?:✗|FAIL\b)/.test(raw)) out.add(raw.trim().replace(/\s*\(?\b[\d.]+ ?m?s\)?$/, ''));
  }
  return [...out].slice(0, 200);
}

/** The folder records and remembered passes are shared through: every thread's container sees the project folder. */
export const sharedDir = (env: NodeJS.ProcessEnv = process.env): string | undefined =>
  env.GATE_SHARED === '' ? undefined : env.GATE_SHARED ?? (existsSync('/mnt/project-files/') ? '/mnt/project-files/gate' : undefined);

/**
 * Copy the results `to` lacks or has older; how many. Each arrives whole: another machine may be reading. A copy takes
 * its source's date. With the date of copying, every run sent all it had fetched back to the shared folder and made
 * every other machine fetch it again (22 Dec 2026: 9,000 files, ten minutes at each end of a run), and an old result
 * could replace a newer one. The project folder keeps its own dates, so a result this machine sent is fetched once more.
 */
export async function syncResults(from: string, to: string, atOnce = 24): Promise<number> {
  const names = await readdir(from).catch(() => [] as string[]);
  mkdirSync(to, { recursive: true });
  const waiting = names.filter(name => name.endsWith('.json'));
  let count = 0;
  const work = async () => {
    for (let name = waiting.pop(); name !== undefined; name = waiting.pop()) {
      const source = join(from, name), target = join(to, name);
      try {
        const [theirs, ours] = await Promise.all([stat(source), stat(target).catch(() => undefined)]);
        if (ours && ours.mtimeMs >= theirs.mtimeMs - 1) continue; // folders round a date differently
        const part = `${target}.${process.pid}`;
        await copyFile(source, part);
        await utimes(part, theirs.atimeMs / 1000, theirs.mtimeMs / 1000);
        await rename(part, target);
        count += 1;
      } catch { /* gone or being written: the next sync has it */ }
    }
  };
  await Promise.all(Array.from({ length: atOnce }, work));
  return count;
}

export const recordsDir = (root = process.cwd(), env: NodeJS.ProcessEnv = process.env): string => join(sharedDir(env) ?? join(root, '.cache', 'gate'), 'records');

export function writeRecord(dir: string, record: PartRecord): string {
  const folder = join(dir, record.tree);
  mkdirSync(folder, { recursive: true });
  // A file per run: two machines may judge the same tree, and a shared folder keeps only the last write.
  const file = join(folder, `${record.part}-${record.at.replace(/[:.]/g, '')}-${record.host.replace(/[^\w-]/g, '')}.json`);
  writeFileSync(`${file}.part`, `${JSON.stringify(record, null, 1)}\n`);
  renameSync(`${file}.part`, file);
  return file;
}

export function readRecords(dir: string, tree: string): PartRecord[] {
  let names: string[];
  try { names = readdirSync(join(dir, tree)); } catch { return []; }
  return names.filter(name => name.endsWith('.json')).flatMap(name => {
    try { return [JSON.parse(readFileSync(join(dir, tree, name), 'utf8')) as PartRecord]; } catch { return []; }
  }).filter(record => record.tree === tree).sort((a, b) => a.at.localeCompare(b.at));
}

/** The newest record of each part. */
export function newest(records: readonly PartRecord[]): Map<Part, PartRecord> {
  const out = new Map<Part, PartRecord>();
  for (const record of records) { const had = out.get(record.part); if (!had || had.at <= record.at) out.set(record.part, record); }
  return out;
}

export interface Judgement {
  ok: boolean;
  /** Parts nobody has judged on this tree. */
  missing: Part[];
  /** Failures main's record does not have: each stops the landing. */
  fresh: Failure[];
  /** Failures main has as well. */
  inherited: Failure[];
}

/** The landing rule. `main` is empty when main's own tree has no record: then no failure is allowed. */
export function judge(parts: readonly Part[], candidate: readonly PartRecord[], main: readonly PartRecord[]): Judgement {
  const mine = newest(candidate);
  const known = new Map([...newest(main).values()].flatMap(record => record.failures).map(failure => [failure.unit, failure] as const));
  const missing = parts.filter(part => !mine.has(part)), fresh: Failure[] = [], inherited: Failure[] = [];
  for (const part of parts) for (const failure of mine.get(part)?.failures ?? []) {
    const had = known.get(failure.unit);
    if (!had) { fresh.push(failure); continue; }
    if (failure.skipped) { inherited.push(failure); continue; }
    // Main's never ran there, so nothing says this failure is main's.
    if (had.skipped) { fresh.push(failure); continue; }
    const lines = failure.lines.filter(line => !had.lines.includes(line));
    // Output that names no failing test cannot show that it is the same failure, unless main's names none either.
    if (lines.length || (!failure.lines.length && had.lines.length)) fresh.push({ ...failure, lines }); else inherited.push(failure);
  }
  return { ok: !missing.length && !fresh.length, missing, fresh, inherited };
}

export const thisHost = () => hostname();
