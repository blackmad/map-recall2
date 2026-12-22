/**
 * The whole gate on this machine, and a record of it (`npm run gate`). The landing rule reads the record
 * (scripts/gate/land.ts); what is checked and what is skipped is check:canal's business (scripts/check-canal.ts).
 *
 *   npm run gate                      every part
 *   npm run gate -- --part=ground     some of them: several machines can share one tree, a part each
 *   npm run gate -- --plan            what would run and why; no record
 *
 * The checkout must be committed: a record names a git tree, so what ran has to be that tree. Passes are remembered per
 * check by the content of what it read, and shared through the project folder (`sharedDir`): a second run, here or in
 * another container, repeats only what a change touched. A run that is cut off keeps what it had passed.
 *
 * Node 24, as on GitHub: a machine with an older one gets it through npx (some tests measure Node itself, and remembered
 * passes are kept per Node version).
 */
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, statSync, unlinkSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { join } from 'node:path';
import { PARTS, type Part } from '../check-canal/steps.ts';
import { recordsDir, sharedDir, thisHost, writeRecord, type Failure } from './record.ts';

const NODE = 24;
const args = process.argv.slice(2);
if (Number(process.versions.node.split('.')[0]) < NODE && !process.env.GATE_NODE_TRIED) {
  process.stdout.write(`gate: this machine has Node ${process.versions.node}; running on Node ${NODE} through npx\n`);
  const again = spawnSync('npx', ['-y', '-p', `node@${NODE}`, 'node', '--import', 'tsx', import.meta.filename, ...args], { stdio: 'inherit', env: { ...process.env, GATE_NODE_TRIED: '1' } });
  process.exit(again.status ?? 1);
}
delete process.env.GATE_NODE_TRIED;

const git = (...words: string[]) => execFileSync('git', words, { encoding: 'utf8' }).trim();
const argument = (name: string) => args.find(value => value.startsWith(`--${name}=`))?.slice(name.length + 3);
const parts = (argument('part')?.split(',') ?? PARTS) as Part[];
const planOnly = args.includes('--plan');
if (args.some(value => /^--(?:only|skip|no-storybook)/.test(value))) throw new Error('gate: a record is of whole parts; use npm run check:canal for --only and --skip');

/** Tracked changes and files git would add: with either, what runs is not the commit. */
const dirt = () => git('status', '--porcelain=v1');
const before = dirt();
if (before && !planOnly) { process.stderr.write(`gate: commit first, a record names a commit and this checkout differs from it:\n${before}\n`); process.exit(2); }
const commit = git('rev-parse', 'HEAD'), tree = git('rev-parse', 'HEAD^{tree}');

/** Copy the files `to` lacks or has older. Each arrives whole: another machine may be reading. */
function sync(from: string, to: string) {
  let names: string[];
  try { names = readdirSync(from); } catch { return 0; }
  mkdirSync(to, { recursive: true });
  let count = 0;
  for (const name of names) {
    if (!name.endsWith('.json')) continue;
    const source = join(from, name), target = join(to, name);
    try {
      if (existsSync(target) && statSync(target).mtimeMs >= statSync(source).mtimeMs) continue;
      const part = `${target}.${process.pid}`;
      copyFileSync(source, part); renameSync(part, target); count += 1;
    } catch { /* gone or being written: the next sync has it */ }
  }
  return count;
}
const shared = sharedDir(), local = join('.cache', 'gate', 'results');
if (shared) process.stdout.write(`gate: ${sync(join(shared, 'results'), local)} remembered checks taken from ${shared}\n`);

// How long each check takes and how much memory, for the order on a machine that never ran them.
for (const name of ['check-canal-times.json', 'check-canal-memory.json']) if (shared && !existsSync(join('.cache', name)) && existsSync(join(shared, name))) copyFileSync(join(shared, name), join('.cache', name));

// A small machine keeps one core for everything else, not two: a cloud container runs nothing but this.
const env: NodeJS.ProcessEnv = { ...process.env };
if (!env.CANAL_SLOTS && availableParallelism() < 8) env.CANAL_SLOTS = String(Math.max(1, availableParallelism() - 1));

// Playwright's own download is missing in the cloud containers; they carry the same Chromium elsewhere.
const carried = '/opt/pw-browsers';
if (!env.PW_CHROME && existsSync(carried)) {
  const build = readdirSync(carried).filter(name => /^chromium-\d+$/.test(name)).sort().at(-1);
  const chrome = build && join(carried, build, 'chrome-linux64', 'chrome');
  if (chrome && existsSync(chrome)) env.PW_CHROME = chrome;
}

const summary = join(mkdtempSync(join(tmpdir(), 'gate-')), 'summary.json');
const child = spawn(process.execPath, ['--import', 'tsx', join(import.meta.dirname, '..', 'check-canal.ts'), `--part=${parts.join(',')}`, `--summary=${summary}`, ...args.filter(value => !value.startsWith('--part='))], { stdio: 'inherit', env });
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, () => { child.kill(signal); });
const sharing = shared && !planOnly ? setInterval(() => sync(local, join(shared, 'results')), 120_000) : undefined;
const code = await new Promise<number>(resolve => child.on('close', value => resolve(value ?? 1)));
clearInterval(sharing);
if (planOnly) process.exit(code);
if (shared) {
  sync(local, join(shared, 'results'));
  for (const name of ['check-canal-times.json', 'check-canal-memory.json']) if (existsSync(join('.cache', name))) copyFileSync(join('.cache', name), join(shared, name));
}

interface Summary { minutes: number; units: Array<{ name: string; part: Part; ok: boolean; skipped?: boolean; cached?: boolean; lines: string[] }>; builds: Array<{ name: string; ok: boolean; lines: string[] }> }
let result: Summary;
try { result = JSON.parse(readFileSync(summary, 'utf8')) as Summary; unlinkSync(summary); } catch { process.stderr.write('gate: the run did not finish, so there is no record. Run it again: what passed is remembered.\n'); process.exit(code || 1); }

const wrote = dirt();
if (git('rev-parse', 'HEAD') !== commit) { process.stderr.write('gate: the checkout moved to another commit while the checks ran; no record\n'); process.exit(2); }
for (const part of parts) {
  const units = result.units.filter(unit => unit.part === part);
  const failures: Failure[] = units.filter(unit => !unit.ok).map(unit => ({ unit: unit.name, ...(unit.skipped ? { skipped: true } : {}), lines: unit.lines }));
  if (part === 'core') failures.unshift(...result.builds.filter(build => !build.ok).map(build => ({ unit: `build ${build.name}`, lines: build.lines })));
  // The rebuilt bundles are not the committed ones, or a check wrote into the repository.
  if (wrote && part === (parts.includes('core') ? 'core' : parts[0])) failures.push({ unit: 'committed files changed by the run', lines: wrote.split('\n').map(line => line.trim()) });
  writeRecord(recordsDir(), { tree, commit, part, at: new Date().toISOString(), host: thisHost(), node: process.version, minutes: result.minutes, units: units.length, unchanged: units.filter(unit => unit.cached).length, failures });
  process.stdout.write(`gate: ${part} recorded for ${commit.slice(0, 9)}: ${failures.length ? `${failures.length} failed` : 'all passed'}\n`);
}
process.stdout.write(`gate: records in ${join(recordsDir(), tree)}; npm run gate:land says whether this may land\n`);
process.exit(wrote ? 1 : code);
