/**
 * Fails when a committed browser bundle no longer matches its sources (coordinator note 2026-12-17: building-tiles and
 * own-ground bundles carried a stale workerPool.ts flag list, so `?windowRecess=0` never reached the mesher).
 *
 * Rebuilds, into a temp dir, every package.json script that is a single `esbuild … --outfile=<path>` command
 * (or `node scripts/esbuild-data.mjs …`, the same with large tables as data, or `node scripts/esbuild-ride-bundle.mjs
 * <entry> <out> …`, the game's own parts) plus the
 * 3D bundles (scripts/build-3d-bundles.mjs --outdir) and the engine bundle (scripts/build-canal-engine.mjs --outdir), and compares the .js bytes with the committed files.
 *
 *   node --import tsx scripts/check-bundles-fresh.ts            exit 1 and list the stale bundles with their npm script
 *   node --import tsx scripts/check-bundles-fresh.ts --list     the bundles it covers
 */
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')) as {scripts: Record<string, string>};
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bundles-fresh-'));
const esbuild = path.join(ROOT, 'node_modules/.bin/esbuild');

const ESBUILD = /^(esbuild|node scripts\/esbuild-data\.mjs)\s/;

const RIDE = /^node scripts\/esbuild-ride-bundle\.mjs\s/;

type Job = {script: string; out: string; data: boolean; args: string[]};
const jobs: Job[] = [];
const rides: {script: string; entry: string; out: string; args: string[]}[] = [];
// A script may chain esbuild commands with && (build:canal-three-buildings builds the page bundle and its mesh worker);
// each part is checked. Anything else in a chain (;, |, a non-esbuild step) skips the script.
for (const [script, whole] of Object.entries(pkg.scripts)) for (const cmd of whole.split(/\s*&&\s*/)) {
  if (RIDE.test(whole) && !/&&|[;|]/.test(whole)) { const [entry, out, ...args] = whole.split(/\s+/).slice(2); rides.push({script, entry, out, args}); break; }
  if (/[;|]/.test(whole) || whole.split(/\s*&&\s*/).some(c => !ESBUILD.test(c))) continue;
  const data = cmd.startsWith('node ');
  const args = cmd.split(/\s+/).slice(data ? 2 : 1);
  const at = args.findIndex(a => a.startsWith('--outfile='));
  if (at < 0) continue;
  const out = args[at].slice('--outfile='.length);
  if (!out.endsWith('.js') || !fs.existsSync(path.join(ROOT, out))) continue;
  args[at] = `--outfile=${path.join(tmp, script.replace(/[^a-z0-9-]/gi, '_'), path.basename(out))}`;
  jobs.push({script, out, data, args});
}
if (process.argv.includes('--list')) { for (const j of jobs) console.log(`${j.script}\t${j.out}`); for (const r of rides) console.log(`${r.script}\t${r.out}`); console.log('build-3d-bundles.mjs (all targets)'); console.log('build-canal-engine.mjs\tpublic/canal-drive/js/engine.bundle.js'); process.exit(0); }

/** esbuild's unminified `// path/to/module.ts` comments name node_modules by its real path, which in a lane worktree with a
 *  linked node_modules (scripts/worktrees/new.sh) is `../../map-recall2/node_modules/…`: not a source difference. */
const norm = (b: Buffer) => b.toString('utf8').replace(/^(\s*\/\/ )(?:\.\.\/)*(?:[^\s/]+\/)*?node_modules\//gm, '$1node_modules/');
const same = (a: string, b: string) => norm(fs.readFileSync(a)) === norm(fs.readFileSync(b));
const stale: string[] = [];
for (const j of jobs) {
  const args = j.args.map(a => a.replace(/^'(.*)'$/, '$1'));
  execFileSync(j.data ? process.execPath : esbuild, j.data ? ['scripts/esbuild-data.mjs', ...args] : args, {cwd: ROOT, stdio: ['ignore', 'ignore', 'pipe']});
  const built = j.args.find(a => a.startsWith('--outfile='))!.slice('--outfile='.length);
  if (!same(built, path.join(ROOT, j.out))) stale.push(`${j.out} (npm run ${j.script})`);
}
for (const r of rides) {
  const built = path.join(tmp, r.script.replace(/[^a-z0-9-]/gi, '_'), path.basename(r.out));
  fs.mkdirSync(path.dirname(built), {recursive: true});
  execFileSync(process.execPath, ['scripts/esbuild-ride-bundle.mjs', r.entry, built, ...r.args], {cwd: ROOT, stdio: ['ignore', 'ignore', 'pipe']});
  if (!same(built, path.join(ROOT, r.out))) stale.push(`${r.out} (npm run ${r.script})`);
}
const dir3d = path.join(tmp, '3d');
execFileSync(process.execPath, ['scripts/build-3d-bundles.mjs', `--outdir=${dir3d}`], {cwd: ROOT, stdio: ['ignore', 'ignore', 'pipe']});
for (const f of fs.readdirSync(dir3d).filter(f => f.endsWith('.js'))) {
  const committed = path.join(ROOT, 'public/canal-drive/js', f);
  if (fs.existsSync(committed) && !same(path.join(dir3d, f), committed)) stale.push(`public/canal-drive/js/${f} (node scripts/build-3d-bundles.mjs --only=${f.replace(/\.(bundle|worker)\.js$/, '')})`);
}
// The own engine's bundle (scripts/build-canal-engine.mjs --outdir): merge a86aa7228 kept a stale engine.bundle.js that
// never fetched retail-bays.json, and every live retail bay on f5772824d drew as a black void.
const dirEngine = path.join(tmp, 'engine');
execFileSync(process.execPath, ['scripts/build-canal-engine.mjs', `--outdir=${dirEngine}`], {cwd: ROOT, stdio: ['ignore', 'ignore', 'pipe']});
if (!same(path.join(dirEngine, 'engine.bundle.js'), path.join(ROOT, 'public/canal-drive/js/engine.bundle.js'))) stale.push('public/canal-drive/js/engine.bundle.js (npm run build:canal-engine)');
fs.rmSync(tmp, {recursive: true, force: true});
if (stale.length) { console.log(`bundles stale against their sources (${stale.length}):\n  ${stale.join('\n  ')}`); process.exit(1); }
console.log(`bundles fresh: ${jobs.length + rides.length} esbuild scripts, the 3D bundles and the engine bundle match their sources`);
