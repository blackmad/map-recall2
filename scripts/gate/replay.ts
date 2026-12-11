/**
 * How incremental is the gate on real changes? Two questions the stored manifests can answer without running
 * anything (`npm run gate:report -- --replay[=commits]` and `-- --why=<unit>,<file>`):
 *
 *   replay   for each of main's last commits (first parent), which units read a path that commit changed: the work
 *            the gate would repeat for it. Summed by unit, this ranks where the gate is still coarse: a unit that
 *            reads every item of a collection runs again whenever one item changes.
 *   why      the shortest chain of imports from a unit's entry file to a file it loaded: why an edit there makes
 *            the unit run again, and where the chain could be cut.
 *
 * Both read the newest green manifest of each unit (scripts/gate/results.ts), so they describe the units as they
 * last passed. The replay is an estimate in one respect: a listing counts as changed when a file was added or
 * removed in the listed directory (below it, for a recursive listing); the cache itself compares the names.
 */
import { dirname, join, normalize } from 'node:path';

/** What a unit read when it last passed, and what running it costs. */
export interface Seen {
  name: string;
  seconds: number;
  files: ReadonlySet<string>;
  /** Directory, recursive. */
  lists: ReadonlyArray<readonly [string, boolean]>;
}

/** One path of a commit: its `git diff --name-status` letter (M, A, D, T) and the path. */
export interface Change { status: string; path: string }

export function parseNameStatus(out: string): Change[] {
  return out.split('\n').filter(Boolean).map(line => { const [status, path] = line.split('\t'); return { status: status[0], path }; });
}

/** The change that makes the unit run again, or undefined when the cache would answer for it. */
export function touched(unit: Seen, changes: readonly Change[]): string | undefined {
  for (const change of changes) if (unit.files.has(change.path)) return change.path;
  for (const [dir, recursive] of unit.lists) {
    for (const change of changes) {
      if (change.status === 'M' || change.status === 'T') continue;
      const parent = dirname(change.path) === '.' ? '' : dirname(change.path);
      if (parent === dir || (recursive && (dir === '' || parent.startsWith(`${dir}/`)))) return `${dir || '.'}/ (a file added or removed)`;
    }
  }
  return undefined;
}

/** One landmark, one cell: the same cause for the ranking. */
export const kindOf = (cause: string) => cause
  .replace(/[^/]+-footprints?\.json$/, '<id>-footprints.json')
  .replace(/(^|\/)models\/[^/]+\.glb$/, '$1models/<id>.glb')
  .replace(/(^|\/)(cells|shells|far|tiles)\/[-\d_]+\.(bin|json|gz)$/, '$1$2/<cell>.$3')
  .replace(/\/\d+\/\d+\/\d+\.[a-z.]+$/, '/<z>/<x>/<y>');

export interface Replayed {
  commits: Array<{ sha: string; files: number; units: number; seconds: number; causes: Array<[string, number]> }>;
  units: Array<{ name: string; seconds: number; commits: number; total: number; causes: Array<[string, number]> }>;
  /** Seconds one full pass of these units costs. */
  full: number;
}

export function replay(units: readonly Seen[], commits: ReadonlyArray<{ sha: string; changes: readonly Change[] }>): Replayed {
  const perUnit = new Map<string, { seconds: number; commits: number; total: number; causes: Map<string, number> }>();
  const out: Replayed = { commits: [], units: [], full: units.reduce((sum, unit) => sum + unit.seconds, 0) };
  for (const commit of commits) {
    const causes = new Map<string, number>();
    let count = 0, seconds = 0;
    for (const unit of units) {
      const cause = touched(unit, commit.changes);
      if (cause === undefined) continue;
      count += 1; seconds += unit.seconds;
      causes.set(cause, (causes.get(cause) ?? 0) + unit.seconds);
      const sum = perUnit.get(unit.name) ?? { seconds: unit.seconds, commits: 0, total: 0, causes: new Map<string, number>() };
      sum.commits += 1; sum.total += unit.seconds;
      sum.causes.set(kindOf(cause), (sum.causes.get(kindOf(cause)) ?? 0) + 1);
      perUnit.set(unit.name, sum);
    }
    out.commits.push({ sha: commit.sha, files: commit.changes.length, units: count, seconds, causes: [...causes].sort((a, b) => b[1] - a[1]) });
  }
  out.units = [...perUnit].map(([name, sum]) => ({ name, seconds: sum.seconds, commits: sum.commits, total: sum.total, causes: [...sum.causes].sort((a, b) => b[1] - a[1]) }))
    .sort((a, b) => b.total - a.total);
  return out;
}

// ─── why a unit loads a file ─────────────────────────────────────────────────────────────────────────────────────

const SPECIFIER = /(?:\bfrom\s*|\bimport\s*\(\s*|\brequire\s*\(\s*|\bimport\s+)(['"])([^'"\n]+)\1/g;
const ENDINGS = ['', '.ts', '.tsx', '.mts', '.js', '.mjs', '.cjs', '.json', '/index.ts', '/index.js'];

/** The relative imports of a source text, resolved against the files the unit is known to have loaded. */
export function importsOf(file: string, text: string, known: { has(file: string): boolean }): string[] {
  const out = new Set<string>();
  for (const match of text.matchAll(SPECIFIER)) {
    const specifier = match[2];
    if (!specifier.startsWith('.')) continue;
    const base = normalize(join(dirname(file), specifier.replace(/\?.*$/, '')));
    // `./x.js` in TypeScript names x.ts.
    const stems = [base, base.replace(/\.(?:m|c)?js$/, '')];
    const found = stems.flatMap(stem => ENDINGS.map(ending => stem + ending)).find(candidate => known.has(candidate));
    if (found) out.add(found);
  }
  return [...out];
}

/** The shortest import chain from one of `entries` to `target` among the files a unit loaded, or undefined. */
export function chain(entries: readonly string[], target: string, known: { has(file: string): boolean }, read: (file: string) => string | undefined): string[] | undefined {
  const from = new Map<string, string | undefined>(entries.map(entry => [entry, undefined]));
  const queue = [...entries];
  while (queue.length) {
    const file = queue.shift() as string;
    if (file === target) {
      const path = [file];
      for (let at = from.get(file); at !== undefined; at = from.get(at)) path.unshift(at);
      return path;
    }
    const text = read(file);
    if (text === undefined) continue;
    for (const next of importsOf(file, text, known)) if (!from.has(next)) { from.set(next, file); queue.push(next); }
  }
  return undefined;
}
