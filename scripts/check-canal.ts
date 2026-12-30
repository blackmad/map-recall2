/**
 * The pre-integration gate (`npm run check:canal`), and each of its CI parts (`check:canal:core|rail|rest|joins|ground`).
 *
 * This replaced a 104-step `&&` chain in package.json (core, 2026-10) and then the four parts run one after another
 * (rail, rest and joins were still `&&` chains; ~30 min on the Mac, 2026-11-29). Now one runner takes every step of
 * the parts asked for (scripts/check-canal/steps.ts):
 *
 *   1. lint, then the builds, in order and fail-fast (part core): checks read the bundles the builds write, so a
 *      failed build makes every later result a lie. Steps that read only typed sources and the extracts (the
 *      GroundStore checks, `early`) start beside them;
 *   2. every other step as units (scripts/check-canal/units.ts): one process tree per slot. A `node --test` over
 *      many files is one unit per file (Node would otherwise run `cores − 1` of them at once inside one slot), the
 *      parts of an `&&` chain run in order, and units start their command directly instead of through `npm run`.
 *      `--jobs` slots at a time, longest first (durations of the last run, in .cache/check-canal-times.json),
 *      continuing past failures. The long poles are shards: check:bridge-gaps `--shard=i/n` steps, check:rail-joins
 *      `--jobs=n` (one unit taking n slots). Playwright specs run one at a time on a private PW_PORT/PORT, through
 *      the machine's browser queue (/tmp/canal-pw.sh) when it is installed;
 *   3. a summary with each failure's output (full logs in a temp directory) and the peak number of processes under
 *      the runner. Exit code is non-zero if anything failed or was skipped. One line per run goes to
 *      .cache/gate/runs.jsonl (`npm run gate:report`).
 *
 *   4. a unit that passed is not run again while everything it read is unchanged (scripts/gate/results.ts): each
 *      unit runs under a tracer that records its inputs, and its green is stored in .cache/gate/results, shared by
 *      every worktree. Lint has its own memory (scripts/gate/lint.ts); builds and browser specs always run. CI runs
 *      everything, uncached. Inside a unit, an audit over every item of a collection can remember each item's
 *      result the same way (scripts/gate/derived.ts): `--no-cache` and CI compute every item, `--cache=verify`
 *      compares.
 *
 * Usage: npm run check:canal [-- --part=rail,joins] [-- --jobs=8] [-- --only=road] [-- --skip=a,b] [-- --no-storybook]
 *        [-- --list]            print the units in run order, run nothing
 *        [-- --no-cache]        run every unit (still recording inputs and storing greens)
 *        [-- --cache=verify]    run every unit and fail if one the cache would have skipped does not pass
 *        [-- --cache=off]       no tracer, no cache: the runner as it was before 2026-12-11
 *        [-- --explain=<text>]  for the units whose name contains <text>: would it be skipped, and if not, why
 *        [-- --summary=<file>]  write each unit's result as JSON (`npm run gate` makes its record of it)
 *        [-- --plan]            what a gate on this tree would run, by the change that causes it, and run nothing
 * Env:   CHECK_CANAL_JOBS (slots; default 75 % of the cores, at least 2), PW_PORT (else a free port is picked),
 *        CANAL_SLOTS (the machine's pool, scripts/gate/slotPool.ts: every gate and type-check on this machine shares
 *        it, so two gates run as fast as the machine allows, not twice as wide; default cores − 2, 0 for none).
 */
import { execFile, spawn, type ChildProcess } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { availableParallelism, loadavg, tmpdir, totalmem } from 'node:os';
import { delimiter, join } from 'node:path';
import { BUILDS, MEMORY_MB, NO_CACHE, PARTS, steps, type Part } from './check-canal/steps.ts';
import { decide, sharesBrowserPort, unitsOf, type Unit } from './check-canal/units.ts';
import { Results, Tree, baseOf, classify, locate, manifestOf, place, readTrace } from './gate/results.ts';
import { DERIVED_DIR } from './gate/derived.ts';
import { prune } from './gate/derivedPrune.ts';
import { failingLines } from './gate/record.ts';
import { SlotPool, poolSize } from './gate/slotPool.ts';

const argument = (name: string) => process.argv.find(value => value.startsWith(`--${name}=`))?.slice(name.length + 3);
const parts = (argument('part')?.split(',') ?? PARTS) as Part[];
for (const part of parts) if (!PARTS.includes(part)) throw new Error(`--part=${part}: one of ${PARTS.join(', ')}`);
// Three quarters of the cores, on CI as on the Mac. Every core was tried on CI (4 slots on the 4-core runner,
// 2026-12-11): a browser spec is a dev server and a browser besides its slot, and with four busy units beside it
// the look spec timed out booting the game, and the long audits ran 1.3–2.3× slower for no shorter job.
const jobs = Math.max(1, Number(argument('jobs') || process.env.CHECK_CANAL_JOBS || Math.max(2, Math.round(availableParallelism() * 0.75))));
/** The machine's slots, shared with every other gate and type-check on it (scripts/gate/slotPool.ts). */
const machine = poolSize();
const pool = machine > 0 ? new SlotPool(join('.cache', 'gate', 'slots'), machine) : undefined;
const only = argument('only');
const skip = new Set((argument('skip') || '').split(',').filter(Boolean));
const selected = (name: string) => !skip.has(name) && (!only || name.includes(only));
const withBuilds = parts.includes('core');

const scripts = (JSON.parse(readFileSync('package.json', 'utf8')) as { scripts: Record<string, string> }).scripts;
const stepList = steps(parts, { jobs: withBuilds ? Math.max(1, jobs - 1) : jobs, storybook: !process.argv.includes('--no-storybook') })
  .filter(step => !skip.has(step.name) && !skip.has(step.script));
const scriptName = new Map(stepList.map(step => [step.name, step.script]));
const expanded = unitsOf(stepList, scripts);
// --only matches a step's name, or one test file of it (a unit's name starts with its step's).
const all = expanded.units.filter(unit => !only || unit.name.includes(only));
const chosen = new Set(all.map(unit => unit.name));

// Longest first, by the last measured run. Untimed: the early (GroundStore) steps first, they are the long poles.
const TIMES = '.cache/check-canal-times.json';
const readTimes = (): Record<string, number> => { try { return JSON.parse(readFileSync(TIMES, 'utf8')) as Record<string, number>; } catch { return {}; } };
const times = readTimes();
const estimate = (unit: Unit) => times[unit.name] ?? (unit.early ? 300 : 0);
// A unit that takes several slots goes first: it starts at once instead of waiting for that many to come free.
const queue = all.map((unit, index) => ({ unit, index }))
  .sort((a, b) => (b.unit.slots ?? 1) - (a.unit.slots ?? 1) || estimate(b.unit) - estimate(a.unit) || a.index - b.index).map(entry => entry.unit);
/**
 * The peak memory of each unit's process tree in its last run, MB. Units start only while the sum fits the machine:
 * a 15 GB container ran several city-wide ground checks at once and the kernel ended them (2026-12-22).
 */
const MEMORY = '.cache/check-canal-memory.json';
const readMemory = (): Record<string, number> => { try { return JSON.parse(readFileSync(MEMORY, 'utf8')) as Record<string, number>; } catch { return {}; } };
const memory = readMemory();
const memoryLimit = Number(process.env.CHECK_CANAL_MEMORY_MB) || totalmem() / 2 ** 20 * 0.85;
const megabytes = (unit: Unit) => memory[unit.name] ?? MEMORY_MB[scriptName.get(unit.step) ?? ''] ?? 700;
const stepCount = new Set(all.map(unit => unit.step)).size;

if (process.argv.includes('--list')) {
  if (withBuilds) process.stdout.write(['lint', ...BUILDS].filter(selected).map(name => `build  ${name}\n`).join(''));
  for (const unit of queue) process.stdout.write(`${unit.part.padEnd(6)} ${unit.name}${unit.command.startsWith('npm run') ? ' [whole step, through npm]' : ''}${unit.browser ? ' [browser]' : ''}${unit.early ? ' [early]' : ''}${unit.slots ? ` [${unit.slots} slots]` : ''}${unit.after.length ? ` [after ${unit.after.length}]` : ''}\n`);
  process.stdout.write(`${stepCount} steps as ${queue.length} units\n`);
  process.exit(0);
}

interface Result { name: string; ok: boolean; skipped?: boolean; seconds: number; output: string; /** Answered by the cache: seconds its last run took. */ cached?: number }

// ─── the result cache ────────────────────────────────────────────────────────────────────────────────────────────
type CacheMode = 'on' | 'fresh' | 'verify' | 'off';
const asked = process.argv.includes('--no-cache') ? 'fresh' : argument('cache') ?? process.env.CHECK_CANAL_CACHE ?? (process.env.CI ? 'off' : 'on');
if (!['on', 'fresh', 'verify', 'off'].includes(asked)) throw new Error(`--cache=${asked}: one of on, verify, off (or --no-cache)`);
const cacheMode = asked as CacheMode;
const explain = argument('explain');
const TRACER = join(process.cwd(), 'scripts', 'gate', 'trace.mjs');
const where = place();
const store = cacheMode === 'off' ? undefined : new Results(join('.cache', 'gate', 'results'), baseOf());
let tree: Tree | undefined;
/** The working tree as the cache sees it; taken again after anything untraced may have written to it. */
const theTree = () => (tree ??= new Tree());
/** Why a unit is never offered to the cache, or undefined. */
const neverCached = (unit: Unit) => (unit.browser ? 'a browser spec' : unit.command.startsWith('npm run') ? 'a whole step run through npm' : NO_CACHE.has(scriptName.get(unit.step) ?? '') ? 'listed in NO_CACHE' : undefined);
/** Units the cache would have answered (verify mode), and why each unit that ran was or was not stored. */
const predicted = new Set<string>();
const cacheWrong: string[] = [];
const cacheNotes = new Map<string, string>();
const localTime = (iso: string) => new Date(iso).toLocaleString('sv-SE').slice(0, 16);

if (explain !== undefined) {
  for (const unit of queue.filter(unit => unit.name.includes(explain))) {
    const never = neverCached(unit);
    const found = never || !store ? undefined : store.lookup(unit.command, theTree());
    const say = never ? `always runs: ${never}` : !found ? 'always runs: the cache is off' : 'hit' in found ? `would be skipped: passed ${localTime(found.hit.at)} in ${found.hit.seconds} s on this tree` : `would run: ${found.miss}`;
    process.stdout.write(`${unit.name}\n    ${say}\n`);
  }
  process.exit(0);
}

if (process.argv.includes('--plan')) {
  // What a gate on this tree would cost, before it is paid: the units the cache cannot answer, by cause.
  const causes = new Map<string, Unit[]>();
  let unchanged = 0;
  for (const unit of queue) {
    const never = neverCached(unit);
    const found = never || !store ? undefined : store.lookup(unit.command, theTree());
    if (found && 'hit' in found) { unchanged += 1; continue; }
    const cause = never ? `always runs: ${never}` : !found ? 'the cache is off' : found.miss.replace(/^cannot be cached: .*/, 'cannot be cached (npm run gate:report -- --reasons)');
    causes.set(cause, [...(causes.get(cause) ?? []), unit]);
  }
  const cost = (units: Unit[]) => units.reduce((sum, unit) => sum + (times[unit.name] ?? 0), 0);
  const running = [...causes.values()].flat();
  const longest = running.reduce((most, unit) => Math.max(most, times[unit.name] ?? 0), 0);
  // Wall time is at least the longest unit, and at least the work spread over the slots.
  const wall = Math.max(longest, cost(running) / jobs);
  process.stdout.write(`plan for this tree: ${running.length} of ${queue.length} units would run, ${cost(running)} s of work, about ${Math.ceil(wall / 60)} min on ${jobs} slots (the longest unit is ${longest} s); ${unchanged} are unchanged since they passed${withBuilds ? '; lint and the builds always run' : ''}\n`);
  for (const [cause, units] of [...causes].sort((a, b) => cost(b[1]) - cost(a[1]))) {
    process.stdout.write(`\n  ${cause}: ${units.length} unit${units.length === 1 ? '' : 's'}, ${cost(units)} s\n`);
    const byCost = [...units].sort((a, b) => (times[b.name] ?? 0) - (times[a.name] ?? 0));
    for (const unit of byCost.slice(0, 6)) process.stdout.write(`    ${String(times[unit.name] ?? '?').padStart(5)} s  ${unit.name}\n`);
    if (byCost.length > 6) process.stdout.write(`            and ${byCost.length - 6} more, ${cost(byCost.slice(6))} s\n`);
  }
  process.exit(0);
}

// Once a day, forget per-item results nobody has asked for in three weeks.
if (cacheMode === 'on') {
  const marker = join(DERIVED_DIR, '.pruned');
  let last = 0;
  try { last = statSync(marker).mtimeMs; } catch { /* never pruned */ }
  if (Date.now() - last > 86_400_000) { try { mkdirSync(DERIVED_DIR, { recursive: true }); writeFileSync(marker, ''); prune(); } catch { /* a cache that cannot be pruned only grows */ } }
}

const freePort = () => new Promise<number>((resolve, reject) => {
  const server = createServer();
  server.on('error', reject);
  server.listen(0, '127.0.0.1', () => { const address = server.address(); server.close(() => resolve(typeof address === 'object' && address ? address.port : 0)); });
});
const port = process.env.PW_PORT || String(await freePort());
const browserQueue = !process.env.CI && existsSync('/tmp/canal-pw.sh') ? '/tmp/canal-pw.sh' : undefined;
const logDir = mkdtempSync(join(tmpdir(), 'check-canal-'));

/** node_modules/.bin first on PATH, as `npm run` sets it: a unit's command is its script's own words. */
const PATH = `${join(process.cwd(), 'node_modules', '.bin')}${delimiter}${process.env.PATH ?? ''}`;

/** `trace`: a directory for the input tracer's records (scripts/gate/trace.mjs), for a unit the cache may answer for. */
function runScript(step: { name: string; command: string; browser?: boolean; ownPort?: boolean; trace?: string; onSpawn?: (child: ChildProcess) => void }): Promise<Result> {
  const started = performance.now();
  const env = {
    ...process.env, FORCE_COLOR: '0', PATH, ...(step.browser && !step.ownPort ? { PW_PORT: port, PORT: port } : {}),
    // Results remembered per item inside a unit (scripts/gate/derived.ts) follow the cache: a full run computes
    // every item again, and a verify run compares what was remembered with what it computes.
    GATE_DERIVED: process.env.GATE_DERIVED ?? (cacheMode === 'on' ? 'on' : cacheMode === 'verify' ? 'verify' : 'off'),
    ...(step.trace ? { GATE_TRACE_OUT: step.trace, NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ''} --import=${/\s/.test(TRACER) ? JSON.stringify(TRACER) : TRACER}`.trim() } : {}),
  };
  return new Promise(resolve => {
    // A browser unit is always a whole `npm run` (plain words), so the queue wraps it as it always has.
    const child = step.browser && browserQueue
      ? spawn('bash', [browserQueue, ...step.command.split(' ')], { stdio: ['ignore', 'pipe', 'pipe'], env })
      : spawn(`exec ${step.command}`, { shell: true, stdio: ['ignore', 'pipe', 'pipe'], env }); // exec: no idle shell per slot
    step.onSpawn?.(child);
    if (child.pid) pids.set(step.name, child.pid);
    const chunks: Buffer[] = [];
    child.stdout.on('data', (chunk: Buffer) => chunks.push(chunk));
    child.stderr.on('data', (chunk: Buffer) => chunks.push(chunk));
    child.on('close', code => {
      const output = Buffer.concat(chunks).toString('utf8');
      writeFileSync(join(logDir, `${step.name.replace(/[^\w.-]+/g, '_')}.log`), output);
      resolve({ name: step.name, ok: code === 0, seconds: (performance.now() - started) / 1000, output });
    });
  });
}

/** The process of each unit running, for the memory sampler. */
const pids = new Map<string, number>();
const results: Result[] = [];
const running = new Map<string, number>();
const line = (result: Result) => process.stdout.write(`${result.skipped ? '  -' : result.ok ? '  ✓' : '  ✗'} ${result.name} ${result.skipped ? 'skipped' : result.cached !== undefined ? `unchanged since it passed (${result.cached.toFixed(0)}s then)` : `${result.seconds.toFixed(1)}s`}\n`);
const report = (result: Result) => { results.push(result); line(result); };

/** Units finished so far. A skipped unit counts as failed: what waits on it is skipped too. */
const outcome = new Map<string, boolean>();
/** Per step: its own units among the chosen ones, for one line per step instead of one per test file. */
const progress = new Map<string, { total: number; left: number; failed: number; skipped: number; cached: number; since?: number }>();
for (const [step, names] of expanded.owned) {
  const total = names.filter(name => chosen.has(name)).length;
  if (total) progress.set(step, { total, left: total, failed: 0, skipped: 0, cached: 0 });
}
function finish(unit: Unit, result: Result) {
  results.push(result);
  outcome.set(unit.name, result.ok);
  const state = progress.get(unit.step)!;
  state.left -= 1;
  if (result.skipped) state.skipped += 1; else if (!result.ok) state.failed += 1; else if (result.cached !== undefined) state.cached += 1;
  if (state.total === 1) { line(result); return; }
  if (!result.ok && !result.skipped) line(result);
  if (state.left) return;
  const wall = state.since === undefined ? 0 : (performance.now() - state.since) / 1000;
  const bad = [state.failed ? `${state.failed} failed` : '', state.skipped ? `${state.skipped} skipped` : '', state.cached ? `${state.cached} unchanged since they passed` : ''].filter(Boolean).join(', ');
  process.stdout.write(`  ${state.failed ? '✗' : state.skipped ? '-' : '✓'} ${unit.step} (${state.total} units${bad ? `, ${bad}` : ''}) ${wall.toFixed(1)}s\n`);
}

/** After a unit ran: forget what it wrote, and store its green or the reason it cannot be cached. */
function settle(unit: Unit, result: Result, traceDir: string | undefined) {
  if (!store) return;
  // Untraced (a browser spec, a whole npm step): it may have written anything, so the tree is taken again.
  if (!traceDir) { tree = undefined; return; }
  try {
    const trace = readTrace(traceDir);
    const wrote: string[] = [];
    for (const path of trace.writes.keys()) { const spot = locate(path, where); if (typeof spot === 'object') wrote.push(spot.repo); }
    theTree().forget(wrote);
    if (!result.ok) return;
    const reading = classify(trace, where);
    const manifest = reading.reason ? undefined : manifestOf(reading, theTree(), result.seconds);
    const reason = reading.reason ?? (manifest ? undefined : 'an input changed while it ran');
    if (manifest) store.store(unit.command, unit.name, manifest); else store.note(unit.command, unit.name, reason!);
    cacheNotes.set(unit.name, reason ?? 'stored');
  } catch (error) { cacheNotes.set(unit.name, `not stored: ${(error as Error).message}`); }
}

/** Committed bundles a fresh build changed: a source edited without its
 *  bundle, or the reverse. A warning, not a failure, since work in progress
 *  is expected to be uncommitted. */
function changedBundles(): Promise<string[]> {
  return new Promise(resolve => {
    const child = spawn('git', ['diff', '--name-only', '--', 'public/canal-drive/js'], { stdio: ['ignore', 'pipe', 'ignore'] });
    const chunks: Buffer[] = [];
    child.stdout.on('data', (chunk: Buffer) => chunks.push(chunk));
    child.on('close', () => resolve(Buffer.concat(chunks).toString('utf8').split('\n').filter(line => /bundle|recall-store\//.test(line))));
  });
}

const started = performance.now();
const loadAtStart = Number(loadavg()[0].toFixed(1));
process.stdout.write(`check:canal ${parts.join(', ')}: ${stepCount} steps as ${queue.length} units${withBuilds ? ` after lint and ${BUILDS.length} builds` : ''}, ${jobs} slots${pool ? ` of the machine's ${machine} (${pool.holders().filter(holder => holder.pid !== process.pid && holder.alive).length} held by other runs)` : ''}, `
  + `load ${loadavg().map(value => value.toFixed(1)).join(' ')}; browser specs one at a time on port ${port}${browserQueue ? ' via the browser queue' : ''}; logs in ${logDir}\n`);

// The builds take one slot and run in order, fail-fast; `buildState` holds back every step that is not early.
let buildState: 'running' | 'ok' | 'failed' = withBuilds ? 'running' : 'ok';
let free = jobs;
let browserBusy = false;
/** Memory the running units are expected to reach, MB. */
let using = 0;
const pending = [...queue];
let wake: () => void = () => {};
const changed = () => wake();

async function builds() {
  free -= 1;
  const bundlesBefore = new Set(await changedBundles());
  if (selected('lint')) {
    const lintResult = await runScript({ name: 'lint', command: 'npm run --silent lint' });
    report(lintResult);
    if (!lintResult.ok) buildState = 'failed';
  }
  const buildNames = BUILDS.filter(selected);
  if (buildState !== 'failed' && buildNames.length) {
    // Every script in BUILDS writes disjoint bundle/CSS files and reads only committed sources: run with bounded
    // concurrency while reporting in deterministic BUILDS order and cancelling later builds fail-fast on error.
    const concurrency = Math.min(jobs, 6, buildNames.length);
    const extraSlots = Math.max(0, Math.min(free, concurrency - 1));
    free -= extraSlots;
    const workers = 1 + extraSlots;
    const completed = new Map<number, Result>();
    const inFlight = new Map<number, ChildProcess>();
    let cursor = 0, nextReport = 0, firstFail = Infinity;
    const flush = () => {
      while (completed.has(nextReport) && nextReport <= firstFail) {
        const res = completed.get(nextReport)!;
        completed.delete(nextReport);
        report(res);
        if (!res.ok) { buildState = 'failed'; break; }
        nextReport += 1;
      }
    };
    await Promise.all(Array.from({ length: workers }, async () => {
      while (cursor < buildNames.length && cursor < firstFail && buildState !== 'failed') {
        const idx = cursor++;
        const name = buildNames[idx];
        const cmd = scripts[name] && !/[;&|<>()`$!]/.test(scripts[name]) ? scripts[name] : `npm run --silent ${name}`;
        const res = await runScript({
          name,
          command: cmd,
          onSpawn: child => {
            if (idx > firstFail) { try { child.kill('SIGTERM'); } catch { /* gone */ } return; }
            inFlight.set(idx, child);
          },
        });
        inFlight.delete(idx);
        pids.delete(name);
        completed.set(idx, res);
        if (!res.ok && idx < firstFail) {
          firstFail = idx;
          for (const [otherIdx, child] of inFlight) if (otherIdx > firstFail) { try { child.kill('SIGTERM'); } catch { /* gone */ } }
        }
        flush();
      }
    }));
    flush();
    free += extraSlots;
  }
  const rebuilt = (await changedBundles()).filter(file => !bundlesBefore.has(file));
  if (rebuilt.length) {
    process.stdout.write(`\n⚠ The builds changed committed bundles; commit them with their sources:\n${rebuilt.map(file => `    ${file}`).join('\n')}\n\n`);
  }
  tree = undefined; // the builds wrote bundles: the cache looks at the tree afresh
  if (buildState === 'running') buildState = 'ok';
  else process.stdout.write('A build failed; the steps that read bundles are skipped, since they would read stale ones.\n');
  free += 1;
  changed();
}

const width = (unit: Unit) => Math.min(unit.slots ?? 1, jobs);
let traces = 0;

// ─── the machine's slots ─────────────────────────────────────────────────────────────────────────────────────────
process.on('exit', () => pool?.releaseAll());
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, () => process.exit(130));
/** Machine slots held per unit: a unit running, or a wide one still collecting. */
const claims = new Map<string, { tokens: string[]; since: number }>();
const coolUntil = new Map<string, number>();
let machineRetry: ReturnType<typeof setTimeout> | undefined;
let machineFullSince: number | undefined;

/** Take the unit's machine slots. False when the machine is full: asked again in a second. */
function claim(unit: Unit): boolean {
  if (!pool) return true;
  const need = width(unit), now = performance.now();
  const held = claims.get(unit.name) ?? { tokens: [], since: now };
  if ((coolUntil.get(unit.name) ?? 0) <= now) held.tokens.push(...pool.take(need - held.tokens.length, `${unit.name} (${process.cwd()})`));
  if (held.tokens.length >= need) { claims.set(unit.name, held); machineFullSince = undefined; return true; }
  // A wide unit keeps what it has for half a minute, so slots freed one at a time add up. Then it lets go and
  // waits a few seconds, so two gates each collecting for a wide unit cannot hold each other up for good.
  if (need > 1 && held.tokens.length && now - held.since < 30_000) claims.set(unit.name, held);
  else { pool.release(held.tokens); claims.delete(unit.name); if (need > 1) coolUntil.set(unit.name, now + 2000 + Math.random() * 4000); }
  machineFullSince ??= now;
  machineRetry ??= setTimeout(() => { machineRetry = undefined; changed(); }, 1000);
  return false;
}
const unclaim = (unit: Unit) => { pool?.release(claims.get(unit.name)?.tokens ?? []); claims.delete(unit.name); };

const isCi = Boolean(process.env.CI);

function start(unit: Unit) {
  free -= width(unit);
  const locksBrowser = sharesBrowserPort(unit, jobs, isCi);
  if (locksBrowser) browserBusy = true;
  running.set(unit.name, performance.now());
  using += megabytes(unit);
  const state = progress.get(unit.step)!;
  state.since ??= performance.now();
  const trace = store && !neverCached(unit) ? join(logDir, 'trace', String(traces += 1)) : undefined;
  void runScript({ ...unit, trace }).then(result => {
    free += width(unit);
    if (locksBrowser) browserBusy = false;
    running.delete(unit.name);
    pids.delete(unit.name);
    using -= megabytes(unit);
    unclaim(unit);
    settle(unit, result, trace);
    if (!result.ok && predicted.has(unit.name)) { cacheWrong.push(unit.name); result.output = `THE CACHE WOULD HAVE SKIPPED THIS UNIT, AND IT FAILS.\n${result.output}`; }
    finish(unit, result);
    changed();
  });
}

/** Cache lookups made, so a unit waiting for a slot is not looked up again every second. */
const looked = new Set<string>();

/** Start whatever may start, in queue order (the rules are `decide`, scripts/check-canal/units.ts). */
function pump() {
  // A skip or a cache answer can settle a unit earlier in the queue (it waited on that one): pass again until
  // a pass makes none.
  for (let again = true; again;) {
    again = false;
    // Once no slot is free (here, or on the machine), only the cache can answer: it needs none.
    let full = false;
    for (let i = 0; i < pending.length;) {
      const unit = pending[i];
      const verdict = decide(unit, { free: full ? Infinity : free, jobs, builds: buildState, browserBusy, outcome, chosen, memory: running.size ? Math.max(0, memoryLimit - using) : Infinity, needs: megabytes(unit), ci: isCi });
      if (verdict === 'skip-build' || verdict === 'skip-chain') {
        pending.splice(i, 1);
        finish(unit, { name: unit.name, ok: false, skipped: true, seconds: 0, output: verdict === 'skip-build' ? 'skipped: a build failed' : 'skipped: an earlier part of its step failed' });
        again = true;
        continue;
      }
      if (verdict === 'stop') { full = true; continue; }
      if (verdict === 'wait') { i++; continue; }
      // Asked only now, so the earlier parts of its chain have run and their outputs are in place.
      const found = store && cacheMode !== 'fresh' && !looked.has(unit.name) && !neverCached(unit) ? store.lookup(unit.command, theTree()) : undefined;
      looked.add(unit.name);
      if (found && 'hit' in found && cacheMode === 'on') {
        pending.splice(i, 1);
        finish(unit, { name: unit.name, ok: true, seconds: 0, output: '', cached: found.hit.seconds });
        again = true;
        continue;
      }
      if (found && 'hit' in found) predicted.add(unit.name);
      if (full) { i++; continue; }
      if (!claim(unit)) { full = true; i++; continue; }
      pending.splice(i, 1);
      start(unit);
    }
  }
}

/** Processes under the runner, sampled: with one process tree per slot this stays near the slot count. */
let peakProcesses = 0;
const peakMemory = new Map<string, number>();
const sample = () => {
  execFile('ps', ['-Ao', 'pid=,ppid=,rss='], { maxBuffer: 16 << 20 }, (error, stdout) => {
    if (error) return;
    const children = new Map<number, number[]>(), resident = new Map<number, number>();
    for (const row of stdout.split('\n')) {
      const [pid, parent, rss] = row.trim().split(/\s+/).map(Number);
      if (pid) resident.set(pid, rss);
      if (pid && parent) children.set(parent, [...(children.get(parent) ?? []), pid]);
    }
    let count = 0;
    for (const stack = [process.pid]; stack.length;) for (const child of children.get(stack.pop()!) ?? []) { count += 1; stack.push(child); }
    peakProcesses = Math.max(peakProcesses, count - 1); // less the ps itself
    for (const [name, pid] of pids) {
      let kilobytes = 0;
      for (const stack = [pid]; stack.length;) { const at = stack.pop()!; kilobytes += resident.get(at) ?? 0; stack.push(...(children.get(at) ?? [])); }
      peakMemory.set(name, Math.max(peakMemory.get(name) ?? 0, Math.round(kilobytes / 1024)));
    }
  });
};
setTimeout(sample, 1500).unref();
const sampler = setInterval(sample, 5000);
sampler.unref();

const heartbeat = setInterval(() => {
  if (!running.size && pending.length && machineFullSince !== undefined && pool) {
    const others = pool.holders().filter(holder => holder.pid !== process.pid);
    process.stdout.write(`  … waiting ${((performance.now() - machineFullSince) / 1000).toFixed(0)}s for one of the machine's ${machine} slots (${others.length} held by other runs: ${[...new Set(others.map(holder => holder.what.replace(/^.*\((.*)\)$/, '$1').split('/').at(-1)))].join(', ')}); ${pending.length} waiting\n`);
    return;
  }
  if (!running.size) return;
  const now = performance.now();
  const brief = (name: string) => name.replace(/ › .*\//, ' › ');
  const list = [...running].map(([name, since]) => `${brief(name)} ${((now - since) / 1000).toFixed(0)}s`).join(', ');
  process.stdout.write(`  … ${((now - started) / 60000).toFixed(1)} min, running: ${list}${pending.length ? `; ${pending.length} waiting` : ''}\n`);
}, 60_000);

const buildsDone = withBuilds ? builds() : Promise.resolve();
for (;;) {
  const next = new Promise<void>(resolve => { wake = resolve; });
  pump();
  if (!pending.length && !running.size && buildState !== 'running') break;
  await next;
}
await buildsDone;
clearInterval(heartbeat);
clearInterval(sampler);

// Durations for the next run's order (.cache is shared by the worktrees: write whole, then rename).
try {
  const merged = { ...readTimes() };
  for (const result of results) if (!result.skipped && result.cached === undefined) merged[result.name] = Math.round(result.seconds);
  mkdirSync('.cache', { recursive: true });
  writeFileSync(`${TIMES}.${process.pid}`, `${JSON.stringify(merged, null, 1)}\n`);
  renameSync(`${TIMES}.${process.pid}`, TIMES);
  // Only units long enough to be seen near their peak.
  const peaks = Object.fromEntries(results.filter(result => result.seconds >= 20 && peakMemory.has(result.name)).map(result => [result.name, peakMemory.get(result.name)!]));
  writeFileSync(`${MEMORY}.${process.pid}`, `${JSON.stringify({ ...readMemory(), ...peaks }, null, 1)}\n`);
  renameSync(`${MEMORY}.${process.pid}`, MEMORY);
} catch { /* ordering only */ }

const failures = results.filter(result => !result.ok);
for (const failure of failures.filter(result => !result.skipped)) {
  const tail = failure.output.trim().split('\n').slice(-40).join('\n');
  process.stdout.write(`\n──── ${failure.name} ────\n${tail}\n`);
}
const fromCache = results.filter(result => result.cached !== undefined);
const stored = [...cacheNotes.values()].filter(note => note === 'stored').length;
const reasons = new Map<string, number>();
// One line per kind of reason: "starts git", "network: …" without the detail after the first colon.
for (const note of cacheNotes.values()) if (note !== 'stored') { const kind = note.replace(/: .*/, ''); reasons.set(kind, (reasons.get(kind) ?? 0) + 1); }
if (store) {
  const saved = Math.round(fromCache.reduce((sum, result) => sum + (result.cached ?? 0), 0));
  const never = all.filter(unit => neverCached(unit)).length;
  process.stdout.write(`\ncache: ${fromCache.length} of ${all.length} units unchanged since they passed${saved ? ` (${saved} s of work not repeated)` : ''}; ${stored} ran and are remembered`
    + `${reasons.size ? `; ${[...reasons.values()].reduce((sum, count) => sum + count, 0)} ran and cannot be cached (${[...reasons].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([kind, count]) => `${count} ${kind}`).join(', ')})` : ''}`
    + `${never ? `; ${never} always run` : ''}\n`);
  if (cacheMode === 'verify') process.stdout.write(`cache verify: ${predicted.size} units would have been skipped; ${cacheWrong.length ? `${cacheWrong.length} OF THEM FAILED: ${cacheWrong.join(', ')}` : 'all of them passed'}\n`);
  try { writeFileSync(join(logDir, 'cache.json'), `${JSON.stringify(Object.fromEntries(cacheNotes), null, 1)}\n`); } catch { /* reporting only */ }
}
const slowest = results.filter(result => !result.skipped).sort((a, b) => b.seconds - a.seconds).slice(0, 8);
process.stdout.write(`\nslowest: ${slowest.map(result => `${result.name} ${result.seconds.toFixed(0)}s`).join(', ')}\n`);
const minutes = ((performance.now() - started) / 60000).toFixed(1);
const slotSeconds = Math.round(results.reduce((sum, result) => sum + result.seconds, 0));
process.stdout.write(`${slotSeconds} s of work on ${jobs} slots${peakProcesses ? `; at most ${peakProcesses} processes under the runner` : ''}\n`);
try {
  mkdirSync('.cache/gate', { recursive: true });
  appendFileSync('.cache/gate/runs.jsonl', `${JSON.stringify({
    at: new Date().toISOString(), cwd: process.cwd(), parts, only: only ?? null, jobs, steps: stepCount, units: queue.length,
    cache: cacheMode, unchanged: fromCache.length, remembered: stored, uncacheable: [...reasons.values()].reduce((sum, count) => sum + count, 0),
    ran: results.filter(result => !result.skipped && result.cached === undefined).length, skipped: results.filter(result => result.skipped).length, failed: failures.filter(result => !result.skipped).length,
    minutes: Number(minutes), slotSeconds, peakProcesses, load: loadAtStart,
    slowest: slowest.slice(0, 5).map(result => [result.name, Math.round(result.seconds)]),
  })}\n`);
} catch { /* reporting only */ }
const summary = argument('summary');
if (summary) {
  const byName = new Map(results.map(result => [result.name, result] as const)), names = new Set(all.map(unit => unit.name));
  const told = (result: Result) => ({ name: result.name, ok: result.ok, lines: result.ok || result.skipped ? [] : failingLines(result.output) });
  writeFileSync(summary, JSON.stringify({
    minutes: Number(minutes),
    units: all.map(unit => ({ part: unit.part, ...told(byName.get(unit.name)!), skipped: byName.get(unit.name)!.skipped, cached: byName.get(unit.name)!.cached !== undefined })),
    builds: results.filter(result => !names.has(result.name)).map(told),
  }));
}
process.stdout.write(`${results.length - failures.length} passed, ${failures.length} failed in ${minutes} min`
  + `${failures.length ? `: ${failures.map(failure => failure.name).join(', ')}` : ''} (logs in ${logDir})\n`);
process.exit(failures.length ? 1 : 0);
