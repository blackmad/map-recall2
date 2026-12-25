// What the ground validator says at given places on given checkouts of this repository, for scoring it against ride notes.
//   node --import tsx scripts/own-ground/score-ground-whole.ts --places=<file> --roots=<dir of checkouts named by the first 8 of a commit> --out=<dir> [--jobs=3]
// `places`: [{ name, build, lat, lng, heading }]. The builder and the extracts are the old checkout's, the rules are this one's.
// Writes <out>/<name>.json: [kind, size, dz, metres ahead, metres to the right, what] of every fault within REACH_M.
import { fork } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import type { BuiltCell, CellInput } from '../../src/canalRecall/ownGround/groundCell.ts';
import { rasterOf } from '../../src/canalRecall/ownGround/groundSurvey.ts';
import { validateGround } from '../../src/canalRecall/ownGround/groundValidator.ts';
import { builtRaster } from './built-raster.ts';
import { deckEnds } from './check-ground-whole.ts';

interface Place { name: string; build: string; lat: number; lng: number; heading: number }
const REACH_M = 60, arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);

async function score(root: string, key: string, places: readonly Place[], out: string): Promise<void> {
  const load = (f: string) => import(join(root, 'src/canalRecall/ownGround', f)), { GroundStore, toLocal } = await load('groundStore.ts'), { buildCell } = await load('groundCell.ts');
  const store = new GroundStore(async (p: string) => { const b = readFileSync(join(root, 'public/data/extracts/amsterdam', p)); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); }, { parks: true, roads: true, rails: true }); await store.init();
  const input = await store.cellInput(key, 0) as CellInput, cell = buildCell(input) as BuiltCell, r = rasterOf(store.cellRect(key));
  process.chdir(root); const built = builtRaster(r);
  const hidden = (x: number, y: number) => built[Math.max(0, Math.min(r.h - 1, Math.floor((y - r.y0) / r.res))) * r.w + Math.max(0, Math.min(r.w - 1, Math.floor((x - r.x0) / r.res)))] === 1;
  const v = validateGround(cell.layers, cell.rect, { mask: cell.mask, hidden, ends: input.decks.flatMap(deckEnds) });
  for (const p of places) {
    const [x, y] = toLocal(p.lng, p.lat), b = p.heading * Math.PI / 180, dx = Math.sin(b), dy = Math.cos(b);
    const rows = v.faults.map(f => { const X = f.x - x, Y = f.y - y; return [f.kind, +f.size.toFixed(3), +f.dz.toFixed(3), +(X * dx + Y * dy).toFixed(1), +(X * dy - Y * dx).toFixed(1), f.what] as const; }).filter(q => Math.hypot(q[3], q[4]) < REACH_M);
    writeFileSync(join(out, `${p.name}.json`), JSON.stringify(rows));
  }
}

async function main(): Promise<void> {
  const out = resolve(arg('out')!), roots = resolve(arg('roots')!); mkdirSync(out, { recursive: true });
  if (process.send) { process.on('message', (m: { root: string; key: string; places: Place[] }) => { void score(m.root, m.key, m.places, out).then(() => process.exit(0), e => { console.error(m.root, m.key, e); process.exit(1); }); }); return; }
  const places = (JSON.parse(readFileSync(arg('places')!, 'utf8')) as Place[]).filter(p => !existsSync(join(out, `${p.name}.json`))), groups = new Map<string, { root: string; key: string; places: Place[] }>();
  for (const p of places) {
    const root = join(roots, p.build.slice(0, 8)), { GroundStore, toLocal } = await import(join(root, 'src/canalRecall/ownGround/groundStore.ts')), store = new GroundStore(async (f: string) => { const b = readFileSync(join(root, 'public/data/extracts/amsterdam', f)); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); }, {});
    await store.init();
    const key = store.cellAt(...(toLocal(p.lng, p.lat) as [number, number])) as string, g = groups.get(`${root} ${key}`);
    if (g) g.places.push(p); else groups.set(`${root} ${key}`, { root, key, places: [p] });
  }
  const queue = [...groups.values()]; let n = 0; console.log(`${places.length} places in ${queue.length} cells`);
  await Promise.all(Array.from({ length: Number(arg('jobs') ?? 3) }, async () => {
    for (let g = queue.shift(); g; g = queue.shift()) await new Promise<void>(ok => {
      const c = fork(fileURLToPath(import.meta.url), process.argv.slice(2), { execArgv: ['--max-old-space-size=3500', '--import', 'tsx'] }), late = setTimeout(() => c.kill('SIGKILL'), 300_000);
      c.on('exit', code => { clearTimeout(late); console.log(`${++n} ${g.root.slice(-8)} ${g.key} ${code === 0 ? 'ok' : 'FAILED'}`); ok(); }); c.send(g);
    });
  }));
}
void main();
