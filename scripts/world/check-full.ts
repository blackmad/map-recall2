/**
 * The safety check on kept shells (units.ts): `npm run world:check-full`, nightly in .github/workflows/world-check.yml.
 * Compiles this checkout twice, once keeping the published shells whose keys are unchanged and once baking every shell,
 * and compares every file. A difference means a shell depends on something its key leaves out: exit 1, with the cells.
 * Files are compared unzipped, because another zlib version packs the same bytes differently.
 * Also prints how many published files this checkout would change, which is only news, not a failure.
 *   npm run world:check-full [-- --out=artifacts/world/check]
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { EXTRACT, ROOT } from './pipeline.js';

const OUT = path.resolve(process.argv.slice(2).find(a => a.startsWith('--out='))?.slice(6) ?? path.join(ROOT, 'artifacts/world/check'));
const kept = path.join(OUT, 'kept'), full = path.join(OUT, 'full');

function compile(out: string, ...flags: string[]): any {
  fs.rmSync(out, { recursive: true, force: true });
  const r = spawnSync(process.execPath, ['--max-old-space-size=12000', '--import', 'tsx', 'scripts/world/compile.ts', '--shell', '--against=none', `--out=${out}`, ...flags], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
  if (r.status !== 0) throw Error(`world:compile ${flags.join(' ')} exited ${r.status ?? r.signal}`);
  return JSON.parse(fs.readFileSync(path.join(out, 'report.json'), 'utf8'));
}

/** Files (`shells/1_2.bin`) that are in one directory only, or do not unzip to the same bytes. */
function differing(a: string, b: string): string[] {
  const out: string[] = [];
  for (const dir of ['cells', 'shells', 'far']) for (const f of new Set([a, b].flatMap(d => fs.readdirSync(path.join(d, dir))))) {
    const [x, y] = [a, b].map(d => path.join(d, dir, f)).map(p => fs.existsSync(p) ? fs.readFileSync(p) : null);
    if (!x || !y || !(x.equals(y) || zlib.gunzipSync(x).equals(zlib.gunzipSync(y)))) out.push(`${dir}/${f}`);
  }
  return out;
}

const k = compile(kept), f = compile(full, '--full'), wrong = differing(kept, full), news = differing(kept, path.join(EXTRACT, 'world-v1'));
console.log(`kept ${k.shells.kept} of ${k.cellsTotal} cells' shells in ${Math.round(k.ms / 1000)} s; baked all in ${Math.round(f.ms / 1000)} s`);
console.log(`${news.length} published files are older than this checkout's code or data${news.length ? ' (a world:compile would change them)' : ''}`);
if (!k.shells.kept) console.log('nothing was kept (the bake code changed, or the published world has no units.json), so this run proves only that two bakes agree');
if (wrong.length) { console.error(`NOT THE SAME as a full bake: ${wrong.length} files: ${wrong.slice(0, 20).join(' ')}`); process.exit(1); }
console.log('every file is the same as a full bake');
