/**
 * `npm run lint`: the type-check, skipped when this exact tree was already checked green.
 *
 * Why (2026-12-11): the shared pre-commit hook, the pre-push hook and the gate each ran a full `tsc --noEmit`. With
 * 17 lanes committing, 30 of them ran at once (3.2 GB, 2–3 min each, load average 73), and most could not fail:
 * tsconfig covers only `src`, so a commit under scripts/ or public/ re-checked an unchanged tree.
 *
 *   1. Key the tree (scripts/gate/lintKey.ts): the index's blob ids for `src` and tsconfig.json, re-hashed where the
 *      working file differs, plus the TypeScript version and the installed package tree.
 *   2. `.cache/gate/lint/<key>.json` lists green runs of that tree with the state of each file they read from outside
 *      `src`. One whose outside files are unchanged is a hit: print a line, exit 0. `.cache` is shared by every
 *      worktree, so a tree checked in one lane is checked for all of them.
 *   3. Otherwise run `tsc --noEmit --incremental` (build info in `.tsbuildinfo`, per worktree, seeded from the last
 *      green run on the machine) and record a green. A second lint of the same tree waits for the first instead of
 *      running beside it, and a real tsc takes one of the machine's slots (scripts/gate/slotPool.ts), waiting up to
 *      ten minutes for one when gates and other type-checks fill the machine.
 *
 * Usage: npm run lint [-- --no-cache]     (--no-cache or LINT_NO_CACHE=1: a full, non-incremental check; still recorded)
 *        npm run lint -- <other tsc flags>  runs plain `tsc --noEmit <flags>`, uncached.
 *
 * Erasable TypeScript only: this runs under Node's built-in type stripping (`node scripts/gate/lint.ts`), no tsx.
 */
import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ABSENT, blobId, holds, parseIndex, parseStatus, splitListing, treeKey, type Green } from './lintKey.ts';
import { SlotPool, poolSize } from './slotPool.ts';

const root = process.cwd();
if (!existsSync(join(root, 'tsconfig.json'))) throw new Error('lint: run from the repository root (no tsconfig.json here)');
const started = performance.now();
const seconds = () => (performance.now() - started) / 1000;
const flags = process.argv.slice(2);
const noCache = flags.includes('--no-cache') || process.env.LINT_NO_CACHE === '1';
const passThrough = flags.filter(flag => flag !== '--no-cache');
const TSC = join(root, 'node_modules/typescript/bin/tsc');
const STORE = join(root, '.cache/gate/lint');
const BUILD_INFO = '.tsbuildinfo';
const SEED = join(STORE, 'seed.tsbuildinfo');
/** Greens kept per tree (a tree's outside files vary by lane). */
const KEEP = 8;
/** A lint of the same tree by another process is waited for this long, then this one runs anyway. */
const WAIT_MS = 15 * 60_000;

/** The tsc in flight, stopped with this process. */
let running: ChildProcess | undefined;

/** Run tsc; lines that start with `/` (the --listFiles listing) are kept back, the rest go straight to stdout. */
function tsc(args: string[]): Promise<{ code: number; listed: string[] }> {
  return new Promise(resolve => {
    const child = running = spawn(process.execPath, [TSC, '--noEmit', ...(process.stdout.isTTY ? ['--pretty'] : []), ...args], { stdio: ['ignore', 'pipe', 'inherit'] });
    const listed: string[] = [];
    let rest = '';
    const take = (text: string) => {
      const lines = (rest + text).split('\n');
      rest = lines.pop() ?? '';
      for (const line of lines) { if (line.startsWith('/')) listed.push(line); else process.stdout.write(`${line}\n`); }
    };
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', take);
    child.on('close', (code, signal) => { running = undefined; if (rest) take('\n'); resolve({ code: code ?? (signal ? 1 : 0), listed }); });
  });
}

/** Exit once stdout has drained: through a pipe the diagnostics may still be on their way. */
const exit = (code: number) => new Promise<never>(() => { process.stdout.write('', () => process.exit(code)); });

if (passThrough.length) {
  process.stderr.write(`lint: extra flags (${passThrough.join(' ')}), running tsc uncached\n`);
  await exit((await tsc(passThrough)).code);
}

const git = (args: string[]) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 256 << 20 });
/** The working tree's state of one path: git's blob id of the file, or ABSENT. Read once per run. */
const states = new Map<string, string>();
const stateOf = (path: string): string => {
  let state = states.get(path);
  if (state === undefined) {
    try { state = statSync(join(root, path)).isFile() ? blobId(readFileSync(join(root, path))) : ABSENT; } catch { state = ABSENT; }
    states.set(path, state);
  }
  return state;
};

const SCOPE = ['src', 'tsconfig.json'];
const files = parseIndex(git(['ls-files', '-s', '-z', '--', ...SCOPE]));
for (const path of parseStatus(git(['--no-optional-locks', 'status', '--porcelain=v1', '-z', '--no-renames', '--untracked-files=all', '--', ...SCOPE]))) {
  const state = stateOf(path);
  if (state === ABSENT) files.delete(path); else files.set(path, state);
}
const typescript = (JSON.parse(readFileSync(join(root, 'node_modules/typescript/package.json'), 'utf8')) as { version: string }).version;
const installed = ['node_modules/.package-lock.json', 'package-lock.json'].map(path => join(root, path)).find(existsSync);
const packages = installed ? createHash('sha256').update(readFileSync(installed)).digest('hex') : 'none';
const key = treeKey({ typescript, packages, files });
const short = key.slice(0, 12);
const record = join(STORE, `${key}.json`);

const greens = (): Green[] => { try { return (JSON.parse(readFileSync(record, 'utf8')) as { greens: Green[] }).greens; } catch { return []; } };
const hit = (): Green | undefined => greens().find(green => holds(green, stateOf));
const log = (entry: Record<string, unknown>) => {
  try { appendFileSync(join(STORE, 'log.jsonl'), `${JSON.stringify({ at: new Date().toISOString(), cwd: root, key: short, ...entry })}\n`); } catch { /* reporting only */ }
};
const done = (green: Green, how: string): Promise<never> => {
  process.stdout.write(`lint: green ${how} (tree ${short}, checked ${new Date(green.at).toLocaleString('sv-SE').slice(0, 16)} in ${green.seconds.toFixed(0)} s); ${seconds().toFixed(1)} s. --no-cache forces a full check.\n`);
  log({ hit: true, seconds: Number(seconds().toFixed(2)) });
  return exit(0);
};

mkdirSync(STORE, { recursive: true });
if (!noCache) { const green = hit(); if (green) await done(green, 'before'); }

// One check per tree at a time on this machine: a second waits for the first's verdict (then usually hits).
const lock = join(STORE, `${key}.run`);
const alive = (pid: number) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
let held = false;
for (let announced = false; !noCache && !held;) {
  try { mkdirSync(lock); writeFileSync(join(lock, 'pid'), String(process.pid)); held = true; break; } catch { /* taken */ }
  let holder = 0;
  try { holder = Number(readFileSync(join(lock, 'pid'), 'utf8')); } catch { /* not written yet */ }
  const age = Date.now() - (statSync(lock, { throwIfNoEntry: false })?.mtimeMs ?? Date.now());
  // A holder that died, or a lock with no pid after 10 s (its owner died between mkdir and write), is cleared.
  if ((holder && !alive(holder)) || (!holder && age > 10_000) || age > WAIT_MS) { rmSync(lock, { recursive: true, force: true }); continue; }
  if (performance.now() - started > WAIT_MS) break;
  if (!announced) { process.stdout.write(`lint: tree ${short} is being checked by pid ${holder || '?'}; waiting for its verdict\n`); announced = true; }
  await sleep(1000);
  const green = hit();
  if (green) await done(green, 'by another run while waiting');
}
const release = () => { if (held) { held = false; rmSync(lock, { recursive: true, force: true }); } };
process.on('exit', release);
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) process.on(signal, () => { running?.kill(signal); release(); process.exit(130); });

// Incremental state belongs to one run at a time in a worktree; a second concurrent run checks without it.
const infoLock = join(root, `${BUILD_INFO}.lock`);
let incremental = false;
if (!noCache) {
  try {
    const owner = Number(readFileSync(infoLock, 'utf8'));
    if (!owner || !alive(owner)) rmSync(infoLock, { force: true });
  } catch { /* free */ }
  try { writeFileSync(infoLock, String(process.pid), { flag: 'wx' }); incremental = true; } catch { /* another lint here holds it */ }
  if (incremental && !existsSync(join(root, BUILD_INFO)) && existsSync(SEED)) { try { copyFileSync(SEED, join(root, BUILD_INFO)); } catch { /* cold */ } }
}
process.on('exit', () => { if (incremental) rmSync(infoLock, { force: true }); });

// A real check is heavy work: one of the machine's slots, shared with every gate and type-check on it.
const size = poolSize();
const pool = size > 0 ? new SlotPool(join(root, '.cache/gate/slots'), size) : undefined;
let slots: string[] = [];
process.on('exit', () => pool?.release(slots));
for (let told = false; pool && !(slots = pool.take(1, `lint ${short} (${root})`)).length && performance.now() - started < 10 * 60_000;) {
  if (!told) { process.stdout.write(`lint: the machine's ${size} slots are taken; waiting for one (ten minutes at most)\n`); told = true; }
  await sleep(1000);
  const green = noCache ? undefined : hit();
  if (green) await done(green, 'by another run while waiting');
}

const { code, listed } = await tsc(['--listFiles', ...(incremental ? ['--incremental', '--tsBuildInfoFile', BUILD_INFO] : [])]);
const took = seconds();
if (code !== 0) {
  log({ hit: false, ok: false, incremental, seconds: Number(took.toFixed(1)) });
  process.stdout.write(`lint: failed in ${took.toFixed(1)} s (tree ${short})\n`);
  await exit(code);
}

const externals: Record<string, string> = {};
for (const path of splitListing(listed, root).externals) externals[path] = stateOf(path);
const green: Green = { at: new Date().toISOString(), seconds: Number(took.toFixed(1)), externals };
try {
  // Whole file, then rename: other worktrees read this while it is written.
  writeFileSync(`${record}.${process.pid}`, `${JSON.stringify({ greens: [green, ...greens().filter(other => !holds(other, path => externals[path] ?? stateOf(path)))].slice(0, KEEP) })}\n`);
  renameSync(`${record}.${process.pid}`, record);
  if (incremental && existsSync(join(root, BUILD_INFO))) { copyFileSync(join(root, BUILD_INFO), `${SEED}.${process.pid}`); renameSync(`${SEED}.${process.pid}`, SEED); }
} catch (error) { process.stderr.write(`lint: green, but not recorded (${(error as Error).message})\n`); }
log({ hit: false, ok: true, incremental, seconds: Number(took.toFixed(1)), externals: Object.keys(externals).length });
process.stdout.write(`lint: green in ${took.toFixed(1)} s (${incremental ? 'incremental' : 'full'} tsc, ${files.size} files in src, ${Object.keys(externals).length} outside it); recorded as tree ${short}\n`);
