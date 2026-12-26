// Writes finished ground cells (src/canalRecall/ownGround/finishedGround.ts, `?finishedGround=1`): each cell is built by
// the game's own ground worker, run here in Node with the settings the page gives it, and packed as the worker would
// have sent it. The settings are read from the page itself, so a changed default cannot slip in unseen.
//
//   npx tsx scripts/own-ground/build-finished-ground.ts --cells=0_0,0_1             # both distances, desktop detail
//   npx tsx scripts/own-ground/build-finished-ground.ts --near=0_0 --reach=2       # the cells within two of 0_0
//   ... --lods=0 --details=full,touch --query='bayLines=0' --trials='{"groundWhole":true}' --jobs=3 --check
//
//   ... --all                                                                      # the whole city
//
// Goes to public/data/extracts/amsterdam/finished-ground (not in git), or --out. `--check` reads every file back and
// compares it with the cell as built, triangle by triangle.
//
// The live store is built on several machines (.github/workflows/finished-ground.yml):
//   --settings=<file>                                write the page's settings and stop
//   --init=<file> --current=<index.json>             `true` when that index is of other ground: build
//   --all --init=<file> --shard=2/6 --out=<dir>      build one share, with the settings of that file
//   --merge=<dir>                                    one index from the shares' parts in <dir>
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { gzipSync } from 'node:zlib';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { compareCells } from '../../src/canalRecall/ownGround/finishedCheck.ts';
import { packFinishedCell, readFinishedCell } from '../../src/canalRecall/ownGround/finishedCell.ts';
import { FINISHED_EXTRACT, finishedName, groundSign, planName, type FinishedIndex } from '../../src/canalRecall/ownGround/finishedGround.ts';
import type { BuiltCell, CellDetail } from '../../src/canalRecall/ownGround/groundCell.ts';
import { packPlan, type CellPlan } from '../../src/canalRecall/ownGround/cellPlan.ts';
import { launchBrowser } from '../frame/ride.ts';
import { serveSite } from '../frame/site.ts';
import { EXTRACT_ROOT as ROOT, GROUND_FOLDERS, groundSource } from './finishedSource.ts';

const arg = (k: string): string | undefined => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const list = (k: string, or: string): string[] => (arg(k) ?? or).split(',').filter(Boolean);
const out = arg('out') ?? join(ROOT, FINISHED_EXTRACT);

/** The init message the page posts to its first ground worker. */
async function pageInit(query: string): Promise<Record<string, unknown>> {
  const site = await serveSite(process.cwd()), browser = await launchBrowser();
  try {
    const page = await browser.newPage();
    await page.addInitScript(() => {
      const post = Worker.prototype.postMessage;
      Worker.prototype.postMessage = function (this: Worker, message: { type?: string; root?: string }, ...rest: unknown[]) {
        const w = window as unknown as { __groundInit?: string };
        if (message?.type === 'init' && 'roadSlivers' in message) w.__groundInit ??= JSON.stringify(message);
        return (post as (...a: unknown[]) => void).call(this, message, ...rest);
      } as typeof post;
    });
    await page.goto(`${site.url}/canal-drive/index.html?quickstart=1${query ? `&${query}` : ''}`, { waitUntil: 'commit' });
    const text = await page.waitForFunction(() => (window as unknown as { __groundInit?: string }).__groundInit, null, { timeout: 180_000 });
    return JSON.parse(await text.jsonValue() as string) as Record<string, unknown>;
  } finally { await browser.close(); site.close(); }
}

/** The game's ground worker in this process: its messages go to `post`, its files come from the extract on disk. */
async function worker(init: Record<string, unknown>): Promise<{ build(key: string, lod: 0 | 1, detail: CellDetail): Promise<BuiltCell>; plan(key: string): Promise<CellPlan> }> {
  const waiting = new Map<string, { ok(c: never): void; no(e: Error): void }>();
  let ready: (e?: string) => void = () => {};
  const self = {
    onmessage: null as ((e: { data: unknown }) => void) | null,
    location: { href: 'file:///' },
    postMessage(m: { type: string; key?: string; message?: string; cell?: BuiltCell; plan?: CellPlan }) {
      if (m.type === 'ready') ready();
      else if (m.type === 'error' && !m.key) ready(m.message);
      else if (m.type === 'error') { waiting.get(m.key!)?.no(new Error(m.message)); waiting.delete(m.key!); }
      else if (m.type === 'cell') { waiting.get(m.cell!.key)?.ok(m.cell! as never); waiting.delete(m.cell!.key); }
      else if (m.type === 'plan') { waiting.get(m.key!)?.ok(m.plan! as never); waiting.delete(m.key!); }
    },
  };
  Object.assign(globalThis, { self, fetch: async (url: string) => {
    const folder = relative(ROOT, url).split('/')[0];
    if (!(GROUND_FOLDERS as readonly string[]).includes(folder)) { console.error(`the ground read ${url}: add ${folder} to GROUND_FOLDERS (finishedSource.ts)`); process.exit(1); }
    return existsSync(url) ? new Response(readFileSync(url)) : new Response(null, { status: 404 });
  } });
  await import('../../src/canalRecall/ownGround/groundWorker.ts');
  const started = new Promise<void>((ok, no) => { ready = e => e ? no(new Error(e)) : ok(); });
  const { sharePort: _s, railManifestFollows: _f, finishedGround: _g, ...rest } = init;
  self.onmessage!({ data: { ...rest, root: ROOT, compact: true, tiles: 0, index: 0, pageOrigin: performance.timeOrigin } });
  await started;
  const ask = <T>(key: string, data: object): Promise<T> => new Promise<T>((ok, no) => { waiting.set(key, { ok, no }); self.onmessage!({ data: { ...data, key } }); });
  return { build: (key, lod, detail) => ask(key, { type: 'build', lod, detail, gen: 0 }), plan: key => ask(key, { type: 'plan' }) };
}

/** One process's share: builds `names` and writes them under `dir`. */
async function share(names: string[], init: Record<string, unknown>, dir: string): Promise<void> {
  await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
  const { build, plan } = await worker(init), sign = groundSign(init);
  const write = (name: string, file: Uint8Array): Uint8Array => { const gz = gzipSync(file, { level: 9 }); writeFileSync(join(dir, `${name}.${createHash('sha256').update(gz).digest('hex').slice(0, 10)}.bin.gz`), gz); return gz; };
  for (const name of names) {
    const cellKey = name.split('.')[0];
    if (name === planName(cellKey)) {
      try { const p = await plan(cellKey), gz = write(name, packPlan(p)); console.log(`${name} ${p.cuts.length} ramps and tunnels, ${Object.keys(p.decks).length} decks, ${gz.length} bytes`); } catch (error) { console.log(`${name} not planned: ${String((error as Error).message).slice(0, 200)}`); }
      continue;
    }
    const [key, lod, detail] = name.split('.') as [string, string, CellDetail], t0 = performance.now();
    let cell: BuiltCell;
    try { cell = await build(key, lod === 'lod0' ? 0 : 1, detail); } catch (error) { console.log(`${name} not built: ${String((error as Error).message).slice(0, 200)}`); continue; }
    const t1 = performance.now(), file = packFinishedCell(cell, sign, MeshoptEncoder, MeshoptDecoder);
    const wrong = process.argv.includes('--check') ? compareCells(cell, readFinishedCell(file, sign, MeshoptDecoder)) : [];
    if (wrong.length) { // Left out: the rider's own computer builds it.
      console.log(`${name} DIFFERS ${wrong.slice(0, 5).join('; ')}`); continue; }
    const gz = write(name, file);
    console.log(`${name} ${cell.stats.triangles} triangles, ${(gz.length / 1e6).toFixed(2)} MB, built in ${Math.round(t1 - t0)} ms, packed in ${Math.round(performance.now() - t1)} ms`);
  }
}

/** The index of the files in `dir`, whoever built them. */
function writeIndex(dir: string, sign: string, source: string): FinishedIndex {
  const cells = Object.fromEntries(readdirSync(dir).filter(f => f.endsWith('.bin.gz')).sort().map(f => [f.split('.').slice(0, 3).join('.'), f])), index: FinishedIndex = { version: 2, source, sign, cells };
  writeFileSync(join(dir, 'index.json'), `${JSON.stringify(index)}\n`);
  return index;
}

async function main(): Promise<void> {
  const given = arg('names');
  if (given) { await share(given.split(','), JSON.parse(readFileSync(arg('init')!, 'utf8')), arg('dir')!); return; }
  const merge = arg('merge');
  if (merge) {
    const parts = readdirSync(merge).filter(f => /^part-\d+\.json$/.test(f)).map(f => JSON.parse(readFileSync(join(merge, f), 'utf8')) as { sign: string; source: string; names: string[]; of: number });
    if (!parts.length || parts.length !== parts[0].of || new Set(parts.map(p => p.sign + p.source)).size !== 1) throw new Error(`${parts.length} shares of ${parts[0]?.of}, or not of one build`);
    for (const f of readdirSync(merge)) if (f.startsWith('part-')) rmSync(join(merge, f));
    const index = writeIndex(merge, parts[0].sign, parts[0].source), missing = parts.flatMap(p => p.names).filter(n => !index.cells[n]);
    // A few cells short is no reason to keep old files: those are built by the rider's own computer.
    console.log(`${Object.keys(index.cells).length} cells${missing.length ? `, not built: ${missing.join(' ')}` : ''}`);
    if (missing.length > 10) throw new Error('too many cells were not built');
    return;
  }
  const init = arg('init') ? JSON.parse(readFileSync(arg('init')!, 'utf8')) as Record<string, unknown> : await pageInit(arg('query') ?? '');
  if (arg('trials')) init.groundTrials = { ...(init.groundTrials as object | undefined), ...JSON.parse(arg('trials')!) };
  if (arg('settings')) { writeFileSync(arg('settings')!, JSON.stringify(init)); console.log(groundSign(init)); return; }
  const current = arg('current');
  if (current) { const live = JSON.parse(readFileSync(current, 'utf8')) as Partial<FinishedIndex>; console.log(String(live.version !== 2 || live.source !== groundSource() || live.sign !== groundSign(init))); return; }
  const near = arg('near')?.split('_').map(Number), reach = Number(arg('reach') ?? 1), keys = near ? [] as string[] : process.argv.includes('--all') ? (JSON.parse(readFileSync(join(ROOT, 'own-ground-osm-v1/cells.json'), 'utf8')) as { cells: string[] }).cells : list('cells', '0_0');
  if (near) for (let x = -reach; x <= reach; x++) for (let y = -reach; y <= reach; y++) keys.push(`${near[0] + x}_${near[1] + y}`);
  const [shard, of] = (arg('shard') ?? '1/1').split('/').map(Number);
  // What belongs to one cell stays together: its other versions find its data loaded.
  const each = list('lods', '0,1').length * list('details', 'full').length + 1;
  const names = keys.flatMap(k => [...list('lods', '0,1').flatMap(l => list('details', 'full').map(d => finishedName(k, Number(l) as 0 | 1, d as CellDetail))), planName(k)]).filter((_, i) => Math.floor(i / each) % of === shard - 1);
  const sign = groundSign(init), source = groundSource();
  rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
  const initFile = join(out, 'init.json'); writeFileSync(initFile, JSON.stringify(init));
  const jobs = Math.max(1, Math.min(names.length, Number(arg('jobs') ?? 3)));
  await Promise.all(Array.from({ length: jobs }, async (_, j) => {
    const mine = names.filter((_n, i) => Math.floor(i / each) % jobs === j);
    if (!mine.length) return;
    const run = promisify(execFile)(process.execPath, ['--import', 'tsx', '--max-old-space-size=6000', fileURLToPath(import.meta.url), `--names=${mine.join(',')}`, `--init=${initFile}`, `--dir=${out}`, ...(process.argv.includes('--check') ? ['--check'] : [])], { maxBuffer: 1 << 26 });
    run.child.stdout?.pipe(process.stdout); run.child.stderr?.pipe(process.stderr);
    await run;
  }));
  rmSync(initFile);
  if (arg('shard')) { writeFileSync(join(out, `part-${shard}.json`), JSON.stringify({ sign, source, names, of })); return; }
  console.log(`${Object.keys(writeIndex(out, sign, source).cells).length} of ${names.length} cells in ${out}`);
}

main().catch(error => { console.error(error); process.exit(1); });
