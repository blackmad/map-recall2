// Writes finished ground cells (src/canalRecall/ownGround/finishedGround.ts, `?finishedGround=1`): each cell is built by
// the game's own ground worker, run here in Node with the settings the page gives it, and packed as the worker would
// have sent it. The settings are read from the page itself, so a changed default cannot slip in unseen.
//
//   npx tsx scripts/own-ground/build-finished-ground.ts --cells=0_0,0_1             # both distances, desktop detail
//   npx tsx scripts/own-ground/build-finished-ground.ts --near=0_0 --reach=2       # the cells within two of 0_0
//   ... --lods=0 --details=full,touch --query='bayLines=0' --trials='{"groundWhole":true}' --jobs=3 --check
//
// Goes to public/data/extracts/amsterdam/finished-ground (not in git: a trial), or --out. `--check` reads every file
// back and compares it with the cell as built, triangle by triangle.
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { gzipSync } from 'node:zlib';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { compareCells } from '../../src/canalRecall/ownGround/finishedCheck.ts';
import { packFinishedCell, readFinishedCell } from '../../src/canalRecall/ownGround/finishedCell.ts';
import { FINISHED_EXTRACT, finishedName, groundSign, type FinishedIndex } from '../../src/canalRecall/ownGround/finishedGround.ts';
import type { BuiltCell, CellDetail } from '../../src/canalRecall/ownGround/groundCell.ts';
import { launchBrowser } from '../frame/ride.ts';
import { serveSite } from '../frame/site.ts';

const ROOT = 'public/data/extracts/amsterdam';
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
async function worker(init: Record<string, unknown>): Promise<(key: string, lod: 0 | 1, detail: CellDetail) => Promise<BuiltCell>> {
  const waiting = new Map<string, { ok(c: BuiltCell): void; no(e: Error): void }>();
  let ready: (e?: string) => void = () => {};
  const self = {
    onmessage: null as ((e: { data: unknown }) => void) | null,
    location: { href: 'file:///' },
    postMessage(m: { type: string; key?: string; message?: string; cell?: BuiltCell }) {
      if (m.type === 'ready') ready();
      else if (m.type === 'error' && !m.key) ready(m.message);
      else if (m.type === 'error') { waiting.get(m.key!)?.no(new Error(m.message)); waiting.delete(m.key!); }
      else if (m.type === 'cell') { waiting.get(m.cell!.key)?.ok(m.cell!); waiting.delete(m.cell!.key); }
    },
  };
  Object.assign(globalThis, { self, fetch: async (url: string) => existsSync(url) ? new Response(readFileSync(url)) : new Response(null, { status: 404 }) });
  await import('../../src/canalRecall/ownGround/groundWorker.ts');
  const started = new Promise<void>((ok, no) => { ready = e => e ? no(new Error(e)) : ok(); });
  const { sharePort: _s, railManifestFollows: _f, finishedGround: _g, ...rest } = init;
  self.onmessage!({ data: { ...rest, root: ROOT, compact: true, tiles: 0, index: 0, pageOrigin: performance.timeOrigin } });
  await started;
  return (key, lod, detail) => new Promise((ok, no) => { waiting.set(key, { ok, no }); self.onmessage!({ data: { type: 'build', key, lod, detail, gen: 0 } }); });
}

/** One process's share: builds `names` and writes them under `dir`. */
async function share(names: string[], init: Record<string, unknown>, dir: string): Promise<void> {
  await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
  const build = await worker(init), sign = groundSign(init);
  for (const name of names) {
    const [key, lod, detail] = name.split('.') as [string, string, CellDetail], t0 = performance.now();
    let cell: BuiltCell;
    try { cell = await build(key, lod === 'lod0' ? 0 : 1, detail); } catch (error) { console.log(`${name} not built: ${String((error as Error).message).slice(0, 200)}`); continue; }
    const t1 = performance.now(), file = packFinishedCell(cell, sign, MeshoptEncoder, MeshoptDecoder), gz = gzipSync(file, { level: 9 });
    const wrong = process.argv.includes('--check') ? compareCells(cell, readFinishedCell(file, sign, MeshoptDecoder)) : [];
    if (wrong.length) { console.log(`${name} DIFFERS ${wrong.slice(0, 5).join('; ')}`); process.exitCode = 1; }
    writeFileSync(join(dir, `${name}.bin.gz`), gz);
    console.log(`${name} ${cell.stats.triangles} triangles, ${(gz.length / 1e6).toFixed(2)} MB, built in ${Math.round(t1 - t0)} ms, packed in ${Math.round(performance.now() - t1)} ms`);
  }
}

async function main(): Promise<void> {
  const given = arg('names');
  if (given) { await share(given.split(','), JSON.parse(readFileSync(arg('init')!, 'utf8')), arg('dir')!); return; }
  const near = arg('near')?.split('_').map(Number), reach = Number(arg('reach') ?? 1), keys = near ? [] as string[] : list('cells', '0_0');
  if (near) for (let x = -reach; x <= reach; x++) for (let y = -reach; y <= reach; y++) keys.push(`${near[0] + x}_${near[1] + y}`);
  const names = keys.flatMap(k => list('lods', '0,1').flatMap(l => list('details', 'full').map(d => finishedName(k, Number(l) as 0 | 1, d as CellDetail))));
  const init = await pageInit(arg('query') ?? '');
  if (arg('trials')) init.groundTrials = { ...(init.groundTrials as object | undefined), ...JSON.parse(arg('trials')!) };
  const sign = groundSign(init), build = createHash('sha256').update(sign).update(String(Date.now())).digest('hex').slice(0, 10), dir = join(out, build);
  rmSync(out, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  const initFile = join(out, 'init.json'); writeFileSync(initFile, JSON.stringify(init));
  const jobs = Math.max(1, Math.min(names.length, Number(arg('jobs') ?? 3)));
  await Promise.all(Array.from({ length: jobs }, async (_, j) => {
    const mine = names.filter((_n, i) => i % jobs === j);
    const run = promisify(execFile)(process.execPath, ['--import', 'tsx', '--max-old-space-size=6000', fileURLToPath(import.meta.url), `--names=${mine.join(',')}`, `--init=${initFile}`, `--dir=${dir}`, ...(process.argv.includes('--check') ? ['--check'] : [])], { maxBuffer: 1 << 26 });
    run.child.stdout?.pipe(process.stdout); run.child.stderr?.pipe(process.stderr);
    await run;
  }));
  rmSync(initFile);
  const index: FinishedIndex = { version: 1, build, sign, cells: names.filter(n => existsSync(join(dir, `${n}.bin.gz`))) };
  writeFileSync(join(out, 'index.json'), `${JSON.stringify(index)}\n`);
  console.log(`${index.cells.length} of ${names.length} cells in ${out}`);
}

main().catch(error => { console.error(error); process.exit(1); });
