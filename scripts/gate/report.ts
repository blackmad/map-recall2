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
 */
import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { PARTS, steps } from '../check-canal/steps.ts';
import { unitsOf } from '../check-canal/units.ts';
import { Results, baseOf } from './results.ts';
import { SlotPool, poolSize } from './slotPool.ts';

const argument = (name: string) => process.argv.find(value => value.startsWith(`--${name}=`))?.slice(name.length + 3);
const lines = <T,>(path: string): T[] => {
  try { return readFileSync(path, 'utf8').split('\n').filter(Boolean).flatMap(line => { try { return [JSON.parse(line) as T]; } catch { return []; } }); } catch { return []; }
};
const local = (iso: string) => new Date(iso).toLocaleString('sv-SE').slice(5, 16);
const pad = (value: unknown, width: number) => String(value).padStart(width);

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

const times = (() => { try { return JSON.parse(readFileSync(join('.cache', 'check-canal-times.json'), 'utf8')) as Record<string, number>; } catch { return {}; } })();
// The gate's units as they are now, each looked up under the id it has today: records of older rules, packages or
// Node versions stay on disk under other ids and say nothing about this gate.
const resultsDir = join('.cache', 'gate', 'results');
const results = new Results(resultsDir, baseOf());
const scripts = (JSON.parse(readFileSync('package.json', 'utf8')) as { scripts: Record<string, string> }).scripts;
const { units } = unitsOf(steps(PARTS, { jobs: 8 }), scripts);
const uncached: Array<{ name: string; reason: string; seconds: number }> = [];
let remembered = 0, unseen = 0, whole = 0;
for (const unit of units) {
  if (unit.browser || unit.command.startsWith('npm run')) { whole += 1; continue; }
  let stored: { greens?: unknown[]; no?: { reason: string } } | undefined;
  try { stored = JSON.parse(readFileSync(join(resultsDir, `${results.id(unit.command)}.json`), 'utf8')) as typeof stored; } catch { /* never run under this id */ }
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
