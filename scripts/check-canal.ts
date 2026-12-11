/**
 * The pre-integration gate (`npm run check:canal`), and each of its CI parts (`check:canal:core|rail|rest|joins`).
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
 * Usage: npm run check:canal [-- --part=rail,joins] [-- --jobs=8] [-- --only=road] [-- --skip=a,b] [-- --no-storybook]
 *        [-- --list]   (print the units in run order, run nothing)
 * Env:   CHECK_CANAL_JOBS (slots; default 75 % of the cores, at least 2), PW_PORT (else a free port is picked).
 */
import { execFile, spawn } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { availableParallelism, loadavg, tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { BUILDS, PARTS, steps, type Part } from './check-canal/steps.ts';
import { decide, unitsOf, type Unit } from './check-canal/units.ts';

const argument = (name: string) => process.argv.find(value => value.startsWith(`--${name}=`))?.slice(name.length + 3);
const parts = (argument('part')?.split(',') ?? PARTS) as Part[];
for (const part of parts) if (!PARTS.includes(part)) throw new Error(`--part=${part}: one of ${PARTS.join(', ')}`);
const jobs = Math.max(1, Number(argument('jobs') || process.env.CHECK_CANAL_JOBS || Math.max(2, Math.round(availableParallelism() * 0.75))));
const only = argument('only');
const skip = new Set((argument('skip') || '').split(',').filter(Boolean));
const selected = (name: string) => !skip.has(name) && (!only || name.includes(only));
const withBuilds = parts.includes('core');

const scripts = (JSON.parse(readFileSync('package.json', 'utf8')) as { scripts: Record<string, string> }).scripts;
const stepList = steps(parts, { jobs: withBuilds ? Math.max(1, jobs - 1) : jobs, storybook: !process.argv.includes('--no-storybook') })
  .filter(step => !skip.has(step.name) && !skip.has(step.script));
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
const stepCount = new Set(all.map(unit => unit.step)).size;

if (process.argv.includes('--list')) {
  if (withBuilds) process.stdout.write(['lint', ...BUILDS].filter(selected).map(name => `build  ${name}\n`).join(''));
  for (const unit of queue) process.stdout.write(`${unit.part.padEnd(6)} ${unit.name}${unit.command.startsWith('npm run') ? ' [whole step, through npm]' : ''}${unit.browser ? ' [browser]' : ''}${unit.early ? ' [early]' : ''}${unit.slots ? ` [${unit.slots} slots]` : ''}${unit.after.length ? ` [after ${unit.after.length}]` : ''}\n`);
  process.stdout.write(`${stepCount} steps as ${queue.length} units\n`);
  process.exit(0);
}

interface Result { name: string; ok: boolean; skipped?: boolean; seconds: number; output: string }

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

function runScript(step: { name: string; command: string; browser?: boolean }): Promise<Result> {
  const started = performance.now();
  const env = { ...process.env, FORCE_COLOR: '0', PATH, ...(step.browser ? { PW_PORT: port, PORT: port } : {}) };
  return new Promise(resolve => {
    // A browser unit is always a whole `npm run` (plain words), so the queue wraps it as it always has.
    const child = step.browser && browserQueue
      ? spawn('bash', [browserQueue, ...step.command.split(' ')], { stdio: ['ignore', 'pipe', 'pipe'], env })
      : spawn(`exec ${step.command}`, { shell: true, stdio: ['ignore', 'pipe', 'pipe'], env }); // exec: no idle shell per slot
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

const results: Result[] = [];
const running = new Map<string, number>();
const line = (result: Result) => process.stdout.write(`${result.skipped ? '  -' : result.ok ? '  ✓' : '  ✗'} ${result.name} ${result.skipped ? 'skipped' : `${result.seconds.toFixed(1)}s`}\n`);
const report = (result: Result) => { results.push(result); line(result); };

/** Units finished so far. A skipped unit counts as failed: what waits on it is skipped too. */
const outcome = new Map<string, boolean>();
/** Per step: its own units among the chosen ones, for one line per step instead of one per test file. */
const progress = new Map<string, { total: number; left: number; failed: number; skipped: number; since?: number }>();
for (const [step, names] of expanded.owned) {
  const total = names.filter(name => chosen.has(name)).length;
  if (total) progress.set(step, { total, left: total, failed: 0, skipped: 0 });
}
function finish(unit: Unit, result: Result) {
  results.push(result);
  outcome.set(unit.name, result.ok);
  const state = progress.get(unit.step)!;
  state.left -= 1;
  if (result.skipped) state.skipped += 1; else if (!result.ok) state.failed += 1;
  if (state.total === 1) { line(result); return; }
  if (!result.ok && !result.skipped) line(result);
  if (state.left) return;
  const wall = state.since === undefined ? 0 : (performance.now() - state.since) / 1000;
  const bad = [state.failed ? `${state.failed} failed` : '', state.skipped ? `${state.skipped} skipped` : ''].filter(Boolean).join(', ');
  process.stdout.write(`  ${state.failed ? '✗' : state.skipped ? '-' : '✓'} ${unit.step} (${state.total} units${bad ? `, ${bad}` : ''}) ${wall.toFixed(1)}s\n`);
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
process.stdout.write(`check:canal ${parts.join(', ')}: ${stepCount} steps as ${queue.length} units${withBuilds ? ` after lint and ${BUILDS.length} builds` : ''}, ${jobs} slots, `
  + `load ${loadavg().map(value => value.toFixed(1)).join(' ')}; browser specs one at a time on port ${port}${browserQueue ? ' via the browser queue' : ''}; logs in ${logDir}\n`);

// The builds take one slot and run in order, fail-fast; `buildState` holds back every step that is not early.
let buildState: 'running' | 'ok' | 'failed' = withBuilds ? 'running' : 'ok';
let free = jobs;
let browserBusy = false;
const pending = [...queue];
let wake: () => void = () => {};
const changed = () => wake();

async function builds() {
  free -= 1;
  const bundlesBefore = new Set(await changedBundles());
  for (const name of ['lint', ...BUILDS].filter(selected)) {
    const result = await runScript({ name, command: `npm run --silent ${name}` });
    report(result);
    if (!result.ok) { buildState = 'failed'; break; }
  }
  const rebuilt = (await changedBundles()).filter(file => !bundlesBefore.has(file));
  if (rebuilt.length) {
    process.stdout.write(`\n⚠ The builds changed committed bundles; commit them with their sources:\n${rebuilt.map(file => `    ${file}`).join('\n')}\n\n`);
  }
  if (buildState === 'running') buildState = 'ok';
  else process.stdout.write('A build failed; the steps that read bundles are skipped, since they would read stale ones.\n');
  free += 1;
  changed();
}

const width = (unit: Unit) => Math.min(unit.slots ?? 1, jobs);

function start(unit: Unit) {
  free -= width(unit);
  if (unit.browser) browserBusy = true;
  running.set(unit.name, performance.now());
  const state = progress.get(unit.step)!;
  state.since ??= performance.now();
  void runScript(unit).then(result => {
    free += width(unit);
    if (unit.browser) browserBusy = false;
    running.delete(unit.name);
    finish(unit, result);
    changed();
  });
}

/** Start whatever may start, in queue order (the rules are `decide`, scripts/check-canal/units.ts). */
function pump() {
  // A skip can condemn a unit earlier in the queue (it waited on the skipped one): pass again until none is made.
  for (let again = true; again;) {
    again = false;
    scan: for (let i = 0; i < pending.length;) {
      const unit = pending[i];
      const verdict = decide(unit, { free, jobs, builds: buildState, browserBusy, outcome, chosen });
      switch (verdict) {
        case 'skip-build': case 'skip-chain':
          pending.splice(i, 1);
          finish(unit, { name: unit.name, ok: false, skipped: true, seconds: 0, output: verdict === 'skip-build' ? 'skipped: a build failed' : 'skipped: an earlier part of its step failed' });
          again = true;
          break;
        case 'stop': break scan;
        case 'wait': i++; break;
        case 'start': pending.splice(i, 1); start(unit); break;
      }
    }
  }
}

/** Processes under the runner, sampled: with one process tree per slot this stays near the slot count. */
let peakProcesses = 0;
const sample = () => {
  execFile('ps', ['-Ao', 'pid=,ppid='], { maxBuffer: 16 << 20 }, (error, stdout) => {
    if (error) return;
    const children = new Map<number, number[]>();
    for (const row of stdout.split('\n')) {
      const [pid, parent] = row.trim().split(/\s+/).map(Number);
      if (pid && parent) children.set(parent, [...(children.get(parent) ?? []), pid]);
    }
    let count = 0;
    for (const stack = [process.pid]; stack.length;) for (const child of children.get(stack.pop()!) ?? []) { count += 1; stack.push(child); }
    peakProcesses = Math.max(peakProcesses, count - 1); // less the ps itself
  });
};
setTimeout(sample, 1500).unref();
const sampler = setInterval(sample, 5000);
sampler.unref();

const heartbeat = setInterval(() => {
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
  for (const result of results) if (!result.skipped) merged[result.name] = Math.round(result.seconds);
  mkdirSync('.cache', { recursive: true });
  writeFileSync(`${TIMES}.${process.pid}`, `${JSON.stringify(merged, null, 1)}\n`);
  renameSync(`${TIMES}.${process.pid}`, TIMES);
} catch { /* ordering only */ }

const failures = results.filter(result => !result.ok);
for (const failure of failures.filter(result => !result.skipped)) {
  const tail = failure.output.trim().split('\n').slice(-40).join('\n');
  process.stdout.write(`\n──── ${failure.name} ────\n${tail}\n`);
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
    ran: results.filter(result => !result.skipped).length, skipped: results.filter(result => result.skipped).length, failed: failures.filter(result => !result.skipped).length,
    minutes: Number(minutes), slotSeconds, peakProcesses, load: loadAtStart,
    slowest: slowest.slice(0, 5).map(result => [result.name, Math.round(result.seconds)]),
  })}\n`);
} catch { /* reporting only */ }
process.stdout.write(`${results.length - failures.length} passed, ${failures.length} failed in ${minutes} min`
  + `${failures.length ? `: ${failures.map(failure => failure.name).join(', ')}` : ''} (logs in ${logDir})\n`);
process.exit(failures.length ? 1 : 0);
