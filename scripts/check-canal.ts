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
 *   2. every other step, `--jobs` slots at a time, longest first (durations of the last run, in
 *      .cache/check-canal-times.json), continuing past failures. The long poles are shards: check:bridge-gaps
 *      `--shard=i/n` steps, check:rail-joins `--jobs=n` (one step taking n slots). Playwright specs run one at a
 *      time on a private PW_PORT/PORT, through the machine's browser queue (/tmp/canal-pw.sh) when it is installed;
 *   3. a summary with each failure's output (full logs in a temp directory). Exit code is non-zero if anything
 *      failed or was skipped by a failed build.
 *
 * Usage: npm run check:canal [-- --part=rail,joins] [-- --jobs=8] [-- --only=road] [-- --skip=a,b] [-- --no-storybook]
 *        [-- --list]   (print the steps in run order, run nothing)
 * Env:   CHECK_CANAL_JOBS (slots; default 75 % of the cores, at least 2), PW_PORT (else a free port is picked).
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { availableParallelism, loadavg, tmpdir } from 'node:os';
import { join } from 'node:path';
import { BUILDS, PARTS, steps, type Part, type Step } from './check-canal/steps.ts';

const argument = (name: string) => process.argv.find(value => value.startsWith(`--${name}=`))?.slice(name.length + 3);
const parts = (argument('part')?.split(',') ?? PARTS) as Part[];
for (const part of parts) if (!PARTS.includes(part)) throw new Error(`--part=${part}: one of ${PARTS.join(', ')}`);
const jobs = Math.max(1, Number(argument('jobs') || process.env.CHECK_CANAL_JOBS || Math.max(2, Math.round(availableParallelism() * 0.75))));
const only = argument('only');
const skip = new Set((argument('skip') || '').split(',').filter(Boolean));
const selected = (name: string) => !skip.has(name) && (!only || name.includes(only));
const withBuilds = parts.includes('core');

const all = steps(parts, { jobs: withBuilds ? Math.max(1, jobs - 1) : jobs, storybook: !process.argv.includes('--no-storybook') })
  .filter(step => !skip.has(step.name) && !skip.has(step.script) && (!only || step.name.includes(only)));

// Longest first, by the last measured run. Untimed: the early (GroundStore) steps first, they are the long poles.
const TIMES = '.cache/check-canal-times.json';
const readTimes = (): Record<string, number> => { try { return JSON.parse(readFileSync(TIMES, 'utf8')) as Record<string, number>; } catch { return {}; } };
const times = readTimes();
const estimate = (step: Step) => times[step.name] ?? (step.early ? 300 : 0);
// A step that takes several slots goes first: it starts at once instead of waiting for that many to come free.
const queue = all.map((step, index) => ({ step, index }))
  .sort((a, b) => (b.step.slots ?? 1) - (a.step.slots ?? 1) || estimate(b.step) - estimate(a.step) || a.index - b.index).map(entry => entry.step);

if (process.argv.includes('--list')) {
  if (withBuilds) process.stdout.write(['lint', ...BUILDS].filter(selected).map(name => `build  ${name}\n`).join(''));
  for (const step of queue) process.stdout.write(`${step.part.padEnd(6)} ${step.name}${step.args ? ` (-- ${step.args.join(' ')})` : ''}${step.browser ? ' [browser]' : ''}${step.early ? ' [early]' : ''}${step.slots ? ` [${step.slots} slots]` : ''}\n`);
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

function runScript(step: Pick<Step, 'name' | 'script' | 'args' | 'browser'>): Promise<Result> {
  const started = performance.now();
  const npm = ['npm', 'run', '--silent', step.script, ...(step.args ? ['--', ...step.args] : [])];
  const [command, ...args] = step.browser && browserQueue ? ['bash', browserQueue, ...npm] : npm;
  const env = { ...process.env, FORCE_COLOR: '0', ...(step.browser ? { PW_PORT: port, PORT: port } : {}) };
  return new Promise(resolve => {
    const child = spawn(command, args, { stdio: ['ignore', 'pipe', 'pipe'], env });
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
const report = (result: Result) => {
  results.push(result);
  process.stdout.write(`${result.skipped ? '  -' : result.ok ? '  ✓' : '  ✗'} ${result.name} ${result.skipped ? 'skipped' : `${result.seconds.toFixed(1)}s`}\n`);
};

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
process.stdout.write(`check:canal ${parts.join(', ')}: ${queue.length} steps${withBuilds ? ` after lint and ${BUILDS.length} builds` : ''}, ${jobs} slots, `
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
    const result = await runScript({ name, script: name });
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

const width = (step: Step) => Math.min(step.slots ?? 1, jobs);

function start(step: Step) {
  free -= width(step);
  if (step.browser) browserBusy = true;
  running.set(step.name, performance.now());
  void runScript(step).then(result => {
    free += width(step);
    if (step.browser) browserBusy = false;
    running.delete(step.name);
    report(result);
    changed();
  });
}

/** Start whatever may start, in queue order, until the next runnable step is wider than the free slots. */
function pump() {
  for (let i = 0; i < pending.length && free > 0;) {
    const step = pending[i];
    if (buildState === 'failed' && !step.early) {
      pending.splice(i, 1);
      report({ name: step.name, ok: false, skipped: true, seconds: 0, output: 'skipped: a build failed' });
      continue;
    }
    if ((!step.early && buildState !== 'ok') || (step.browser && browserBusy)) { i++; continue; }
    // A wide step next in line keeps the slots that free up: narrower ones behind it would starve it (first timed
    // run, 2026-11-29: check:rail-joins waited 7 min while one-slot steps took every freed slot).
    if (width(step) > free) break;
    pending.splice(i, 1);
    start(step);
  }
}

const heartbeat = setInterval(() => {
  if (!running.size) return;
  const now = performance.now();
  const list = [...running].map(([name, since]) => `${name} ${((now - since) / 1000).toFixed(0)}s`).join(', ');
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
process.stdout.write(`${results.length - failures.length} passed, ${failures.length} failed in ${minutes} min`
  + `${failures.length ? `: ${failures.map(failure => failure.name).join(', ')}` : ''} (logs in ${logDir})\n`);
process.exit(failures.length ? 1 : 0);
