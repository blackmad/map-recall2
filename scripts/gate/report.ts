/**
 * `npm run gate:report`: how the gate and lint have been doing on this machine, from what they logged.
 *
 *   gate runs    .cache/gate/runs.jsonl (scripts/check-canal.ts): time, work, units answered by the cache, peak processes
 *   lint         .cache/gate/lint/log.jsonl (scripts/gate/lint.ts): how often the tree was already known green
 *   not cached   .cache/gate/results (scripts/gate/results.ts): of the gate's units as they are now, the ones that
 *                pass but cannot be cached, by reason, with the seconds each costs per gate
 *                (.cache/check-canal-times.json)
 *   slots        who holds the machine's slots right now (scripts/gate/slotPool.ts)
 *
 * "Has it got slow" is then a question with numbers. Usage: npm run gate:report [-- --runs=40] [-- --reasons]
 * (--reasons lists every uncached unit, not only the costliest).
 *
 * And how incremental the gate is on real changes (scripts/gate/replay.ts), printed in place of the above:
 *   -- --replay[=200] [--ref=origin/main] [--commits]   main's last commits replayed against what each unit read:
 *                the work the gate would repeat for each, and the units that account for it
 *   -- --why=<unit text>,<file>   the import chain that makes a unit depend on a file
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { PARTS, steps } from '../check-canal/steps.ts';
import { unitsOf } from '../check-canal/units.ts';
import { chain, parseNameStatus, replay, type Seen } from './replay.ts';
import { Results, baseOf } from './results.ts';
import { SlotPool, poolSize } from './slotPool.ts';

const argument = (name: string) => process.argv.find(value => value.startsWith(`--${name}=`))?.slice(name.length + 3);
const lines = <T,>(path: string): T[] => {
  try { return readFileSync(path, 'utf8').split('\n').filter(Boolean).flatMap(line => { try { return [JSON.parse(line) as T]; } catch { return []; } }); } catch { return []; }
};
const local = (iso: string) => new Date(iso).toLocaleString('sv-SE').slice(5, 16);
const pad = (value: unknown, width: number) => String(value).padStart(width);

const readTimes = () => { try { return JSON.parse(readFileSync(join('.cache', 'check-canal-times.json'), 'utf8')) as Record<string, number>; } catch { return {}; } };
/** The gate's units as they are now, each with the newest green stored under the id it has today. */
function gateUnits() {
  const dir = join('.cache', 'gate', 'results');
  const store = new Results(dir, baseOf());
  const scripts = (JSON.parse(readFileSync('package.json', 'utf8')) as { scripts: Record<string, string> }).scripts;
  return unitsOf(steps(PARTS, { jobs: 8 }), scripts).units.map(unit => {
    let stored: { greens?: Array<{ files: Record<string, string>; lists: Array<[string, boolean, string]> }>; no?: { reason: string } } | undefined;
    try { stored = JSON.parse(readFileSync(join(dir, `${store.id(unit.command)}.json`), 'utf8')) as typeof stored; } catch { /* never run under this id */ }
    return { unit, stored };
  });
}

const replayArg = process.argv.find(value => value === '--replay' || value.startsWith('--replay='));
if (replayArg) {
  const count = Number(replayArg.split('=')[1] || 200), ref = argument('ref') ?? 'origin/main';
  const times = readTimes();
  const seen: Seen[] = gateUnits().flatMap(({ unit, stored }) => {
    const green = stored?.greens?.[0];
    return green ? [{ name: unit.name, seconds: times[unit.name] ?? 0, files: new Set(Object.keys(green.files)), lists: green.lists.map(([dir, recursive]) => [dir, recursive] as const) }] : [];
  });
  const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1 << 30 });
  const commits = git('rev-list', '--first-parent', '-n', String(count), ref).trim().split('\n').filter(Boolean)
    .map(sha => ({ sha, changes: parseNameStatus(git('diff', '--name-status', '--no-renames', `${sha}^1`, sha)) })).filter(commit => commit.changes.length);
  const result = replay(seen, commits);
  const shares = result.commits.map(commit => commit.seconds / result.full).sort((a, b) => a - b);
  const at = (q: number) => `${(100 * shares[Math.min(shares.length - 1, Math.floor(shares.length * q))]).toFixed(0)} %`;
  const again = result.commits.reduce((sum, commit) => sum + commit.seconds, 0);
  process.stdout.write(`replay: the last ${commits.length} commits on ${ref} (first parent) against what ${seen.length} cached units read; one full pass of them is ${result.full} s of work\n`
    + `work the gate would repeat per commit: ${Math.round(again / commits.length)} s on average (${(100 * again / commits.length / result.full).toFixed(1)} %); median ${at(0.5)}, three quarters under ${at(0.75)}, nine tenths under ${at(0.9)}, most ${at(1)}\n`
    + `commits that repeat nothing: ${shares.filter(share => share === 0).length}; under 10 %: ${shares.filter(share => share < 0.1).length}; half or more: ${shares.filter(share => share >= 0.5).length}\n`
    + `\nthe units that account for the repeated work (share of it, times hit, cost of one run, most frequent causes)\n`);
  for (const unit of result.units.slice(0, Number(argument('top') ?? 20))) {
    process.stdout.write(`  ${pad((100 * unit.total / again).toFixed(0), 3)} %  ${pad(unit.commits, 4)} × ${pad(unit.seconds, 5)} s  ${unit.name}\n              ${unit.causes.slice(0, 3).map(([cause, hits]) => `${cause} ×${hits}`).join(', ')}\n`);
  }
  if (process.argv.includes('--commits')) {
    process.stdout.write('\nper commit\n');
    for (const commit of result.commits) {
      process.stdout.write(`  ${commit.sha.slice(0, 9)}  ${pad(commit.files, 5)} files  ${pad(commit.units, 4)} units  ${pad(commit.seconds, 6)} s  ${pad((100 * commit.seconds / result.full).toFixed(0), 3)} %  ${git('log', '-1', '--format=%s', commit.sha).trim().slice(0, 70)}\n`
        + (commit.causes.length ? `             ${commit.causes.slice(0, 2).map(([cause, seconds]) => `${cause} ${seconds} s`).join('; ')}\n` : ''));
    }
  }
  process.exit(0);
}

const why = argument('why');
if (why !== undefined) {
  const [text, target] = why.split(',');
  if (!text || !target) throw new Error('--why=<unit text>,<file>: a part of a unit\'s name, then a path in the checkout');
  for (const { unit, stored } of gateUnits().filter(entry => entry.unit.name.includes(text))) {
    const green = stored?.greens?.[0];
    if (!green) { process.stdout.write(`${unit.name}\n    no remembered green: ${stored?.no ? `cannot be cached (${stored.no.reason})` : 'has not passed here'}\n`); continue; }
    const known = new Set(Object.keys(green.files));
    if (!known.has(target)) { process.stdout.write(`${unit.name}\n    did not read ${target}\n`); continue; }
    // The entry files are the ones the command names.
    const entries = unit.command.split(/\s+/).filter(word => known.has(word));
    const found = chain(entries, target, known, file => { try { return readFileSync(file, 'utf8'); } catch { return undefined; } });
    process.stdout.write(`${unit.name}\n${found ? found.map((file, index) => `    ${'  '.repeat(index)}${index ? '└ ' : ''}${file}\n`).join('') : `    read ${target}, but not through a chain of relative imports from ${entries.join(', ') || 'its command'}: it is read as data, or imported by a package or a computed path\n`}`);
  }
  process.exit(0);
}

interface Run { at: string; cwd: string; parts: string[]; only: string | null; jobs: number; units: number; unchanged?: number; ran: number; failed: number; minutes: number; slotSeconds: number; peakProcesses: number; load: number; cache?: string }
const runs = lines<Run>(join('.cache', 'gate', 'runs.jsonl')).slice(-Number(argument('runs') ?? 20));
process.stdout.write(`gate runs (last ${runs.length})\n  when         worktree                     what             units  unchanged    ran  failed    min  work s  procs   load\n`);
for (const run of runs) {
  const what = run.only ? `only ${run.only}` : run.parts.length === 4 ? 'all' : run.parts.join(',');
  process.stdout.write(`  ${local(run.at)}  ${basename(run.cwd).slice(0, 27).padEnd(27)}  ${what.slice(0, 15).padEnd(15)} ${pad(run.units, 6)} ${pad(run.unchanged ?? '-', 10)} ${pad(run.ran, 6)} ${pad(run.failed, 7)} ${pad(run.minutes.toFixed(1), 6)} ${pad(run.slotSeconds, 7)} ${pad(run.peakProcesses || '-', 6)} ${pad(run.load.toFixed(0), 6)}\n`);
}

interface Lint { at: string; cwd: string; hit: boolean; ok?: boolean; seconds: number; incremental?: boolean }
const day = Date.now() - 86_400_000;
const lints = lines<Lint>(join('.cache', 'gate', 'lint', 'log.jsonl')).filter(entry => Date.parse(entry.at) > day);
const real = lints.filter(entry => !entry.hit);
const total = (list: Lint[]) => list.reduce((sum, entry) => sum + entry.seconds, 0);
process.stdout.write(`\nlint, last 24 h: ${lints.length} runs in ${new Set(lints.map(entry => entry.cwd)).size} worktrees; ${lints.length - real.length} found the tree already green (${total(lints.filter(entry => entry.hit)).toFixed(0)} s in all); `
  + `${real.length} ran tsc (${total(real).toFixed(0)} s, ${real.filter(entry => entry.ok === false).length} failed, ${real.filter(entry => entry.incremental).length} incremental)\n`);

const times = readTimes();
// Records of older rules, packages or Node versions stay on disk under other ids and say nothing about this gate.
const units = gateUnits();
const uncached: Array<{ name: string; reason: string; seconds: number }> = [];
let remembered = 0, unseen = 0, whole = 0;
for (const { unit, stored } of units) {
  if (unit.browser || unit.command.startsWith('npm run')) { whole += 1; continue; }
  if (!stored) unseen += 1;
  else if (stored.no) uncached.push({ name: unit.name, reason: stored.no.reason, seconds: times[unit.name] ?? 0 });
  else remembered += 1;
}
process.stdout.write(`\nthe gate's ${units.length} units: ${remembered} have a remembered green, ${uncached.length} pass but cannot be cached, ${whole} always run (browser specs, whole npm steps), ${unseen} have not run under today's rules\n`);
const kinds = new Map<string, { units: number; seconds: number }>();
for (const entry of uncached) {
  const kind = entry.reason.replace(/: .*/, '');
  const sum = kinds.get(kind) ?? { units: 0, seconds: 0 };
  kinds.set(kind, { units: sum.units + 1, seconds: sum.seconds + entry.seconds });
}
process.stdout.write(`units that pass but cannot be cached: ${uncached.length}, ${uncached.reduce((sum, entry) => sum + entry.seconds, 0)} s per gate\n`);
for (const [kind, sum] of [...kinds].sort((a, b) => b[1].seconds - a[1].seconds)) process.stdout.write(`  ${pad(sum.seconds, 6)} s  ${pad(sum.units, 4)} units  ${kind}\n`);
const shown = process.argv.includes('--reasons') ? uncached : uncached.filter(entry => entry.seconds >= 20);
if (shown.length) process.stdout.write(`\n${process.argv.includes('--reasons') ? 'every one' : 'the ones over 20 s'}:\n`);
for (const entry of shown.sort((a, b) => b.seconds - a.seconds)) process.stdout.write(`  ${pad(entry.seconds, 6)} s  ${entry.name}\n            ${entry.reason.slice(0, 200)}\n`);

const size = poolSize();
if (size > 0) {
  const holders = new SlotPool(join('.cache', 'gate', 'slots'), size).holders();
  process.stdout.write(`\nmachine slots: ${holders.length} of ${size} held\n`);
  for (const holder of holders) process.stdout.write(`  slot ${pad(holder.slot, 2)}  pid ${pad(holder.pid, 6)}${holder.alive ? '' : ' (dead, will be reclaimed)'}  ${((Date.now() - holder.since) / 1000).toFixed(0)} s  ${holder.what.slice(0, 150)}\n`);
} else process.stdout.write('\nmachine slots: off (CANAL_SLOTS=0 or CI)\n');
