/**
 * Step 1 of the rider's-eye sample: builds the ground round each view and keeps it on disk, so the measuring (measure.ts)
 * can be run again in a minute.
 *
 *   node --import tsx scripts/rider-eye/build-views.ts --out=<dir> [--poses=poses.json] [--count=1000 --seed=20261225] [--root=<checkout>] [--jobs=3]
 *
 * Without --poses it takes the fixed sample (src/canalRecall/riderEye/poses.ts). Views already on disk are left alone.
 */
import '../world/useBrowserMath.js';
import { fork } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sampleViews, type ViewPose, type Way } from '../../src/canalRecall/riderEye/poses.js';
import { DATA, keep, openGround, type Place } from './cells.js';

export const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const arg = (k: string): string | undefined => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
export const DEFAULT_COUNT = 1000, DEFAULT_SEED = 20261225;

async function main(): Promise<void> {
  const root = path.resolve(arg('root') ?? HERE), out = path.resolve(arg('out') ?? 'artifacts/rider-eye/views');
  const ground = await openGround(root);
  if (process.argv.includes('--child')) {
    process.on('message', (job: { key: string; views: Place[] } | null) => {
      if (!job) process.exit(0);
      ground.build(job.key, job.views).then(({ pieces, around }) => {
        for (const [name, p] of pieces) keep(path.join(out, name, `${job.key}.piece`), p);
        for (const [name, a] of around) keep(path.join(out, name, 'around'), a);
        process.send!({ key: job.key });
      }, e => { console.error(job.key, e); process.send!({ key: job.key, error: String(e).slice(0, 300) }); });
    });
    process.send!({});
    return;
  }
  const inside = (lat: number, lng: number): boolean => { return ground.covers(ground.cellAt(...ground.toLocal(lng, lat))); };
  const poses: ViewPose[] = arg('poses') ? JSON.parse(fs.readFileSync(arg('poses')!, 'utf8')) : sampleViews(JSON.parse(fs.readFileSync(path.join(root, DATA, 'streets-routing.json'), 'utf8')) as Way[], Number(arg('count') ?? DEFAULT_COUNT), Number(arg('seed') ?? DEFAULT_SEED), inside);
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'poses.json'), JSON.stringify(poses));
  const jobs = new Map<string, Place[]>();
  for (const p of poses) {
    const [x, y] = ground.toLocal(p.lng, p.lat);
    for (const key of ground.cellsRound(x, y)) if (!fs.existsSync(path.join(out, p.name, `${key}.piece`))) jobs.set(key, [...(jobs.get(key) ?? []), { name: p.name, x, y, heading: p.heading }]);
  }
  const queue = [...jobs].map(([key, views]) => ({ key, views })).sort((a, b) => b.views.length - a.views.length), total = queue.length, failed: { key: string; error: string }[] = [];
  let done = 0;
  console.error(`${poses.length} views, ${total} cells to build`);
  if (total) await Promise.all(Array.from({ length: Math.min(Number(arg('jobs') ?? 3), total) }, () => new Promise<void>((ok, no) => {
    const child = fork(fileURLToPath(import.meta.url), [...process.argv.slice(2), '--child'], { execArgv: ['--max-old-space-size=4000', '--import', 'tsx'] });
    let busy = false;
    child.on('message', (m: { key?: string; error?: string }) => {
      if (m.key) { if (m.error) failed.push({ key: m.key, error: m.error }); if (++done % 20 === 0) console.error(`${done} of ${total} cells`); }
      const next = queue.shift(); busy = !!next; child.send(next ?? null);
    });
    child.on('exit', code => (code || busy ? no(new Error(`a cell process exited ${code}`)) : ok()));
  })));
  if (failed.length) { console.error(`${failed.length} cells failed`, failed); process.exitCode = 1; }
}
if (process.argv[1]?.endsWith('build-views.ts')) await main();
