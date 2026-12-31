/**
 * The gate's result cache: a unit that passed is not run again while everything it read is unchanged.
 *
 * Why (2026-12-11): check:canal re-ran all 984 units every time, 168 min of work, 65 % of it ten city-wide ground
 * regressions that only ground code and ground extracts can change. Inputs are recorded, not declared: a
 * hand-written list per unit would be wrong within a week.
 *
 *   trace     scripts/gate/trace.mjs, loaded into every Node process of a unit, says what the unit loaded, read,
 *             listed, probed, wrote and started (`readTrace`).
 *   classify  turns that into a manifest, or a reason the unit cannot be cached: it started a program the tracer
 *             cannot follow (git, a browser, a shell), used the network or a native addon, read outside the
 *             checkout, or reads file times. Doubt means not cached.
 *   Tree      the state of the working tree: git's blob id per file (from the index when the file is clean, hashed
 *             otherwise), a names hash per listed directory, `absent` for a probe that found nothing.
 *   Results   `.cache/gate/results/<id>.json`, shared by every worktree: the green manifests of one command. A unit is
 *             skipped when a manifest under 7 days old matches the tree on every input and every output it wrote is
 *             still as it left it (so a skip and a run leave the same files behind).
 *
 * The id covers the command, Node's version, the platform, the installed packages, every environment variable the
 * repository's code names, and the text of the tracer and of this file. Not covered, and why that is acceptable: the clock (a unit whose own sources call
 * `new Date()` is trusted for the same calendar day only; everything else for 7 days) and anything a unit computes
 * from nothing (randomness). GitHub runs every unit once a night, uncached (.github/workflows/ci.yml, 2026-12-22).
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { globSync, mkdirSync, readdirSync, readFileSync, realpathSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { basename, dirname, join, sep } from 'node:path';
import { ABSENT, blobId, parseIndex, parseStatus } from './lintKey.ts';

/** Part of every id, with the text of the tracer and of this file (`baseOf`): a change to either forgets every stored result. */
export const TRACE_VERSION = 1;
/** A directory, as the state of a path that was only probed. */
export const DIRECTORY = 'dir';
const DAY_MS = 86_400_000;
export const MAX_AGE_MS = 7 * DAY_MS;
const KEEP = 8;
const MAX_OUTPUTS = 2000;

const sha = (text: string) => createHash('sha1').update(text).digest('hex');
const localDay = (ms: number) => new Date(ms).toLocaleDateString('sv-SE');

// ─── the working tree ────────────────────────────────────────────────────────────────────────────────────────────

export class Tree {
  readonly root: string;
  private readonly index: Map<string, string>;
  private readonly dirty: Set<string>;
  private readonly takenAt = Date.now();
  private readonly states = new Map<string, string>();
  private readonly listings = new Map<string, string>();

  constructor(root = process.cwd()) {
    this.root = root;
    const git = (args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 30 });
    this.index = parseIndex(git(['ls-files', '-s', '-z']));
    this.dirty = new Set(parseStatus(git(['--no-optional-locks', 'status', '--porcelain=v1', '-z', '--no-renames', '--untracked-files=all'])));
  }

  /** State of a path under the root: git's blob id of a file, DIRECTORY, or ABSENT. */
  state(path: string): string {
    let state = this.states.get(path);
    if (state === undefined) { state = this.read(path); this.states.set(path, state); }
    return state;
  }

  private read(path: string): string {
    const file = join(this.root, path);
    let stat;
    try { stat = statSync(file); } catch { return ABSENT; }
    if (stat.isDirectory()) return DIRECTORY;
    if (!stat.isFile()) return `special:${stat.mode}`;
    // Clean in git's eyes when the gate began, and not touched since: the index already has its blob id.
    const blob = this.index.get(path);
    if (blob && !this.dirty.has(path) && stat.mtimeMs < this.takenAt - 2000) return blob;
    return blobId(readFileSync(file));
  }

  /** Hash of a directory's entry names (ABSENT when it is not a directory). */
  listing(path: string, recursive: boolean): string {
    const key = `${recursive ? 'r' : 'l'}:${path}`;
    let state = this.listings.get(key);
    if (state === undefined) {
      try { state = sha((readdirSync(join(this.root, path), { recursive }) as string[]).sort().join('\0')); } catch { state = ABSENT; }
      this.listings.set(key, state);
    }
    return state;
  }

  /** Hash of what an fs.glob pattern matches from `cwd` (a path under the root). */
  glob(pattern: unknown, cwd: string): string {
    const key = `g:${JSON.stringify(pattern)}:${cwd}`;
    let state = this.listings.get(key);
    if (state === undefined) {
      try { state = sha(globSync(pattern as string | string[], { cwd: join(this.root, cwd) }).sort().join('\0')); } catch { state = ABSENT; }
      this.listings.set(key, state);
    }
    return state;
  }

  /** Whether a path was modified at or after `ms` (a missing path was not). */
  touchedSince(path: string, ms: number): boolean {
    try { return statSync(join(this.root, path)).mtimeMs >= ms; } catch { return false; }
  }

  /** A unit ran and wrote these: what was known about them, and about any listing, is stale. */
  forget(paths: Iterable<string>) {
    let any = false;
    for (const path of paths) { this.states.delete(path); any = true; }
    if (any) this.listings.clear();
  }
}

// ─── a unit's trace ──────────────────────────────────────────────────────────────────────────────────────────────

export interface Spawn { via: string; file: string; args: string[]; shell: boolean; untraced: boolean; cwd?: string }

export interface Trace {
  /** Processes and threads that reported. */
  processes: number;
  modules: Set<string>;
  /** Absolute path → time of the first read / first write. */
  reads: Map<string, number>;
  writes: Map<string, number>;
  /** Absolute directory → listed recursively? */
  lists: Map<string, boolean>;
  globs: Array<[unknown, string]>;
  spawns: Spawn[];
  flags: Set<string>;
}

export const emptyTrace = (): Trace => ({ processes: 0, modules: new Set(), reads: new Map(), writes: new Map(), lists: new Map(), globs: [], spawns: [], flags: new Set() });

/** Every record every process of the unit wrote into `dir` (scripts/gate/trace.mjs). */
export function readTrace(dir: string): Trace {
  const trace = emptyTrace();
  let files: string[] = [];
  try { files = readdirSync(dir).filter(name => name.endsWith('.jsonl')); } catch { return trace; }
  for (const name of files) {
    trace.processes += 1;
    for (const line of readFileSync(join(dir, name), 'utf8').split('\n')) {
      if (!line) continue;
      let record: { m?: string; r?: string; w?: string; t?: number; l?: string; rec?: boolean; g?: [unknown, string]; s?: Spawn; f?: string };
      try { record = JSON.parse(line); } catch { trace.flags.add('a trace record was cut short'); continue; }
      if (record.m) trace.modules.add(record.m);
      else if (record.r) trace.reads.set(record.r, Math.min(trace.reads.get(record.r) ?? Infinity, record.t ?? 0));
      else if (record.w) trace.writes.set(record.w, Math.min(trace.writes.get(record.w) ?? Infinity, record.t ?? 0));
      else if (record.l) trace.lists.set(record.l, trace.lists.get(record.l) === true || record.rec === true);
      else if (record.g) trace.globs.push(record.g);
      else if (record.s) trace.spawns.push(record.s);
      else if (record.f) trace.flags.add(record.f);
    }
  }
  return trace;
}

// ─── what a trace means ──────────────────────────────────────────────────────────────────────────────────────────

export interface Reading {
  /** Why the unit cannot be cached; undefined when it can. */
  reason?: string;
  /** Paths under the root whose state the verdict depends on (files, probes that found nothing or a directory). */
  inputs: string[];
  lists: Array<[string, boolean]>;
  globs: Array<[unknown, string]>;
  /** Paths under the root the unit wrote. */
  outputs: string[];
  /** One of its own sources asks for today's date: trusted for the same calendar day only. */
  today: boolean;
}

export interface Place {
  root: string;
  /** Real paths that hold packages or scratch files: reads there are not inputs. */
  packages: string[];
  scratch: string[];
  home: string;
}

export function place(root = process.cwd()): Place {
  const real = (path: string) => { try { return realpathSync(path); } catch { return path; } };
  return {
    root,
    packages: [...new Set([join(root, 'node_modules'), real(join(root, 'node_modules'))])],
    scratch: [...new Set([tmpdir(), real(tmpdir()), '/tmp', '/private/tmp', '/var/folders', '/private/var/folders'])],
    home: homedir(),
  };
}

const SYSTEM = ['/usr/', '/System/', '/Library/', '/etc/', '/private/etc/', '/dev/', '/opt/', '/bin/', '/sbin/', '/proc/', '/sys/', '/Applications/', '/nix/', '/snap/', '/lib/', '/lib64/', '/run/'];
const under = (path: string, dir: string) => path === dir || path.startsWith(dir.endsWith(sep) ? dir : dir + sep);

/** Where an absolute path stands: a path under the root (returned relative), one that never matters, or one outside. */
export function locate(path: string, where: Place): { repo: string } | 'ignore' | 'outside' {
  // The root itself, in any letter case: tsx asks for it case-swapped to learn whether the file system folds case.
  if (path.toLowerCase() === where.root.toLowerCase()) return 'ignore';
  // Packages, in any letter case too: TypeScript asks for its own file case-swapped (`/uSERS/…/NODE_MODULES/…`) for
  // the same reason, and the two landmark audits load it to work out their code keys (scripts/gate/derived.ts).
  if (path.toLowerCase().split(sep).includes('node_modules') || where.packages.some(dir => under(path, dir))) return 'ignore';
  if (under(path, where.root)) {
    const inside = path.slice(where.root.length + 1);
    return inside === '.git' ? 'ignore' : { repo: inside };
  }
  if (where.scratch.some(dir => under(path, dir)) || SYSTEM.some(prefix => path.startsWith(prefix))) return 'ignore';
  // Resolution walks up: a file or directory directly on the way from the root to `/` is a probe, not an input.
  if (under(where.root, path) || under(where.root, dirname(path))) return 'ignore';
  if (path.startsWith(`${where.home}${sep}.`) || under(path, join(where.home, 'Library'))) return 'ignore';
  return 'outside';
}

const CODE = /\.(?:[cm]?[jt]sx?)$/;
/** Source text that marks a module as reading file times, or today's date: a unit that loads one is not cached, or only for the day. */
export const FILE_TIMES = /\b(?:mtime|mtimeMs|birthtime|birthtimeMs|ctimeMs|atimeMs)\b/;
export const TODAY = /\bnew Date\(\s*\)/;
const sourceTraits = new Map<string, { times: boolean; today: boolean }>();
function traits(file: string): { times: boolean; today: boolean } {
  let found = sourceTraits.get(file);
  if (!found) {
    let text = '';
    try { text = readFileSync(file, 'utf8'); } catch { /* gone: nothing to say */ }
    found = { times: FILE_TIMES.test(text), today: TODAY.test(text) };
    sourceTraits.set(file, found);
  }
  return found;
}

/** The program a unit may start and still be followed: Node itself (the tracer rides along), and tsx's own compiler service. */
function spawnReason(spawn: Spawn): string | undefined {
  const name = basename(spawn.file);
  if (name === 'esbuild' && spawn.file.includes(`${sep}node_modules${sep}tsx${sep}`) && spawn.args[0]?.startsWith('--service=')) return undefined;
  if (spawn.shell) return `starts a shell: ${spawn.file.slice(0, 60)}`;
  if (name !== 'node' && name !== 'tsx' && spawn.file !== process.execPath) return `starts ${name.slice(0, 60)}`;
  if (spawn.untraced) return 'starts node with an environment of its own';
  return undefined;
}

const HARMLESS_FLAG = /^native addon: .*[\\/]fsevents\.node$/;
const DERIVED = join('.cache', 'gate', 'derived');

export function classify(trace: Trace, where: Place): Reading {
  const reading: Reading = { inputs: [], lists: [], globs: [], outputs: [], today: false };
  const no = (reason: string): Reading => ({ ...reading, reason });
  if (!trace.processes) return no('left no trace');
  for (const flag of trace.flags) if (!HARMLESS_FLAG.test(flag)) return no(flag);
  for (const spawn of trace.spawns) { const reason = spawnReason(spawn); if (reason) return no(reason); }

  const inputs = new Set<string>();
  for (const [path, at] of [...[...trace.modules].map(module => [module, 0] as const), ...trace.reads]) {
    const spot = locate(path, where);
    if (spot === 'ignore') continue;
    if (spot === 'outside') return no(`reads outside the checkout: ${path}`);
    // Results remembered per item (derived.ts): each is a function of values the unit read in this same run to
    // make its key, so it is neither an input nor a reason to refuse. The rest of .cache is someone else's data.
    if (under(spot.repo, DERIVED)) continue;
    if (under(spot.repo, '.cache')) return no(`reads the shared cache: ${spot.repo}`);
    if (under(spot.repo, '.git')) return no(`reads git's own files: ${spot.repo}`);
    // Its own product: first written by the unit, read afterwards. Read first and then rewritten is something else:
    // the next run would start from what this one left, so the verdict is not a function of the tree.
    const written = trace.writes.get(path);
    if (written !== undefined && written <= at) continue;
    if (written !== undefined && trace.reads.has(path)) return no(`rewrites a file it read: ${spot.repo}`);
    inputs.add(spot.repo);
  }
  for (const module of trace.modules) {
    const spot = locate(module, where);
    if (typeof spot !== 'object' || !CODE.test(module)) continue;
    const found = traits(module);
    if (found.times) return no(`reads file times: ${spot.repo}`);
    if (found.today) reading.today = true;
  }
  for (const [path, recursive] of trace.lists) {
    const spot = locate(path, where);
    if (spot === 'outside') return no(`lists outside the checkout: ${path}`);
    if (spot === 'ignore') { if (path === where.root) reading.lists.push(['', recursive]); continue; }
    if (under(spot.repo, '.cache') || under(spot.repo, '.git')) return no(`lists ${spot.repo}`);
    reading.lists.push([spot.repo, recursive]);
  }
  for (const [pattern, cwd] of trace.globs) {
    const spot = cwd === where.root ? { repo: '' } : locate(cwd, where);
    if (typeof spot !== 'object') return no(`globs outside the checkout: ${cwd}`);
    reading.globs.push([pattern, spot.repo]);
  }
  for (const path of trace.writes.keys()) {
    const spot = locate(path, where);
    // Per-worktree diagnostic dumps under gitignored artifacts/ need not exist in another checkout for a green verdict
    // to hold; a unit that reads an unwritten artifacts/ file still records it in inputs above.
    if (typeof spot !== 'object' || under(spot.repo, '.cache') || under(spot.repo, 'artifacts')) continue;
    reading.outputs.push(spot.repo);
  }
  if (reading.outputs.length > MAX_OUTPUTS) return no(`writes ${reading.outputs.length} files`);
  reading.inputs = [...inputs].sort();
  reading.outputs.sort();
  return reading;
}

// ─── stored results ──────────────────────────────────────────────────────────────────────────────────────────────

export interface Manifest {
  at: string;
  seconds: number;
  files: Record<string, string>;
  lists: Array<[string, boolean, string]>;
  globs: Array<[unknown, string, string]>;
  outputs: Record<string, string>;
  /** Set when the verdict is date-bound: the local day it was reached. */
  day?: string;
}

/**
 * The manifest of a unit that just passed: the state, now, of everything its reading names. Undefined when an input
 * was modified while the unit ran (someone editing the checkout mid-gate): what the unit read is then unknown.
 */
export function manifestOf(reading: Reading, tree: Tree, seconds: number, now = Date.now()): Manifest | undefined {
  tree.forget(reading.outputs);
  const began = now - seconds * 1000 - 1000;
  for (const path of reading.inputs) if (tree.touchedSince(path, began)) { tree.forget([path]); return undefined; }
  return {
    at: new Date(now).toISOString(),
    seconds: Number(seconds.toFixed(1)),
    files: Object.fromEntries(reading.inputs.map(path => [path, tree.state(path)])),
    lists: reading.lists.map(([path, recursive]) => [path, recursive, tree.listing(path, recursive)]),
    globs: reading.globs.map(([pattern, cwd]) => [pattern, cwd, tree.glob(pattern, cwd)]),
    outputs: Object.fromEntries(reading.outputs.map(path => [path, tree.state(path)])),
    ...(reading.today ? { day: localDay(now) } : {}),
  };
}

/** Why a manifest does not answer for the tree as it is; undefined when it does. */
export function stale(manifest: Manifest, tree: Tree, now = Date.now()): string | undefined {
  if (now - Date.parse(manifest.at) > MAX_AGE_MS) return 'last passed more than 7 days ago';
  if (manifest.day && manifest.day !== localDay(now)) return `date-bound, last passed on ${manifest.day}`;
  for (const [path, state] of Object.entries(manifest.files)) if (tree.state(path) !== state) return `changed: ${path}`;
  for (const [path, recursive, state] of manifest.lists) if (tree.listing(path, recursive) !== state) return `entries changed in ${path || '.'}/`;
  for (const [pattern, cwd, state] of manifest.globs) if (tree.glob(pattern, cwd) !== state) return `matches changed for ${JSON.stringify(pattern)}`;
  for (const [path, state] of Object.entries(manifest.outputs)) if (tree.state(path) !== state) return `its output is missing or changed: ${path}`;
  return undefined;
}

const digest = (manifest: Manifest) => sha(JSON.stringify([manifest.files, manifest.lists, manifest.globs, manifest.outputs, manifest.day ?? '']));

export class Results {
  private readonly dir: string;
  private readonly base: string;

  /** `base`: everything but the command that a verdict depends on (`baseOf`). */
  constructor(dir: string, base: string) { this.dir = dir; this.base = base; }

  id(command: string): string { return createHash('sha256').update(`${TRACE_VERSION}\0${this.base}\0${command}`).digest('hex').slice(0, 32); }
  private file(command: string) { return join(this.dir, `${this.id(command)}.json`); }
  private record(command: string): Stored {
    try { return JSON.parse(readFileSync(this.file(command), 'utf8')) as Stored; } catch { return { name: '', command, greens: [] }; }
  }
  private write(command: string, stored: Stored) {
    mkdirSync(this.dir, { recursive: true });
    // Whole file, then rename: other worktrees read this while it is written.
    const file = this.file(command), part = `${file}.${process.pid}`;
    writeFileSync(part, `${JSON.stringify(stored)}\n`);
    renameSync(part, file);
  }

  /** A green that answers for the tree, or why not (the newest green's reason, else why its last run was not stored). */
  lookup(command: string, tree: Tree, now = Date.now()): { hit: Manifest } | { miss: string } {
    const stored = this.record(command);
    let first: string | undefined;
    for (const green of stored.greens) {
      const why = stale(green, tree, now);
      if (!why) return { hit: green };
      first ??= why;
    }
    return { miss: first ?? (stored.no ? `cannot be cached: ${stored.no.reason}` : 'has not passed here before') };
  }

  /** A unit passed with this manifest. */
  store(command: string, name: string, manifest: Manifest) {
    const same = digest(manifest);
    this.write(command, { name, command, greens: [manifest, ...this.record(command).greens.filter(green => digest(green) !== same)].slice(0, KEEP) });
  }

  /** A unit passed but cannot be cached: remembered for `--explain` and the report. */
  note(command: string, name: string, reason: string, now = Date.now()) {
    this.write(command, { ...this.record(command), name, command, no: { reason, at: new Date(now).toISOString() } });
  }
}

interface Stored { name: string; command: string; greens: Manifest[]; no?: { reason: string; at: string } }

// ─── what else a verdict depends on ──────────────────────────────────────────────────────────────────────────────

/**
 * Set by the runner or the shell for every run, differently each time, and read by no cached unit's logic.
 * GITHUB_SHA: Actions sets it per commit and a workflow cannot override it; only write-runtime-config.mjs (deploy) reads
 * it, so naming it kept CI's cache from ever matching (2026-12-17).
 */
// The proxy is where the network is reached, not what comes back: a cloud container gets another port at every start, so
// with it in the key no container knew another's passes, or its own after a restart (23 Dec 2026).
const ENV_NOISE = /^(?:PATH|(?:HTTPS?|ALL|NO)_PROXY|(?:https?|all|no)_proxy|GITHUB_SHA|HOME|PWD|OLDPWD|TMPDIR|SHLVL|TERM|PORT|PW_PORT|FORCE_COLOR|NO_COLOR|NODE_OPTIONS|GATE_TRACE_OUT|CHECK_CANAL_JOBS|CANAL_SLOTS|LINT_NO_CACHE|GATE_DERIVED|INIT_CWD|USER|SHELL|LANG|_)$|^npm_/;

/** Every environment variable the repository's own code names (`process.env.X`). */
export function envNames(root = process.cwd()): string[] {
  let out = '';
  try {
    out = execFileSync('git', ['grep', '-ohE', String.raw`process\.env\.[A-Za-z_][A-Za-z0-9_]*|process\.env\[['"][A-Za-z_][A-Za-z0-9_]*['"]\]`, '--', '*.ts', '*.tsx', '*.mts', '*.mjs', '*.js', '*.cjs', ':!public'], { cwd: root, encoding: 'utf8', maxBuffer: 256 << 20 });
  } catch { /* no match, or not a checkout */ }
  const names = new Set<string>();
  for (const match of out.matchAll(/process\.env(?:\.|\[['"])([A-Za-z_][A-Za-z0-9_]*)/g)) if (!ENV_NOISE.test(match[1])) names.add(match[1]);
  return [...names].sort();
}

/**
 * Everything but the command that a verdict depends on: Node, the platform, the installed packages, the named
 * environment, and the tracer and these rules themselves (a manifest means what they made it mean).
 */
export function baseOf(root = process.cwd(), env: NodeJS.ProcessEnv = process.env, names = envNames(root)): string {
  const rules = ['./trace.mjs', './results.ts', './lintKey.ts'].map(file => createHash('sha256').update(readFileSync(new URL(file, import.meta.url))).digest('hex'));
  const installed = ['node_modules/.package-lock.json', 'package-lock.json'].map(path => join(root, path)).find(path => { try { return statSync(path).isFile(); } catch { return false; } });
  const packages = installed ? createHash('sha256').update(readFileSync(installed)).digest('hex') : 'none';
  const set = names.filter(name => env[name] !== undefined).map(name => `${name}=${env[name]}`);
  return createHash('sha256').update([process.version, process.platform, process.arch, packages, ...rules, ...set].join('\0')).digest('hex');
}
