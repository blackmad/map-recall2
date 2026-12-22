// stage-under-rail.ts --stack over the cells the measured decks touch, a few at once: src/canalRecall/ownGround/stackDeckFloors.json.
//
//   node --import tsx scripts/own-ground/stage-stack-floors.ts [--jobs=8]
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { GroundStore, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { STACK_DECKS } from '../../src/canalRecall/ownGround/stackDecks.ts';
import type { UnderRailFloor } from '../../src/canalRecall/ownGround/underRail.ts';

const HERE = 'src/canalRecall/ownGround', jobs = Number(process.argv.find(a => a.startsWith('--jobs='))?.slice(7) ?? 8);
const store = new GroundStore(async p => { const b = readFileSync(join('public/data/extracts/amsterdam', p)); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); }, {}); await store.init();
const cells = new Set<string>();
for (const d of STACK_DECKS.decks) for (let i = 0; i + 1 < d.p.length; i++) for (let k = 0; k <= 8; k++) { const [x, y] = toLocal(d.p[i][0] + (d.p[i + 1][0] - d.p[i][0]) * k / 8, d.p[i][1] + (d.p[i + 1][1] - d.p[i][1]) * k / 8); for (const [a, b] of [[0, 0], [20, 0], [-20, 0], [0, 20], [0, -20]]) { const c = store.cellAt(x + a, y + b); if (store.osmCells.has(c)) cells.add(c); } }
// Neighbours together: a street at a cell's edge is planned with the ones beside it.
const order = [...cells].sort((a, b) => { const [p, q] = [a, b].map(k => k.split('_').map(Number)); return p[0] - q[0] || p[1] - q[1]; }), size = Math.ceil(order.length / jobs), out = new Map<string, UnderRailFloor>();
await Promise.all(Array.from({ length: jobs }, (_, i) => order.slice(i * size, (i + 1) * size)).filter(c => c.length).map(chunk => new Promise<void>((ok, no) => {
  const to = mkdtempSync(join(tmpdir(), 'stack-floors-')); copyFileSync(`${HERE}/underRailFloors.json`, join(to, 'underRailFloors.json'));
  const c = spawn(process.execPath, ['--max-old-space-size=5000', '--import', 'tsx', 'scripts/own-ground/stage-under-rail.ts', '--stack', `--to=${to}`], { env: { ...process.env, CANAL_AREA: 'city', CANAL_CELLS: chunk.join(',') }, stdio: ['ignore', 'ignore', 'inherit'] });
  c.on('exit', code => { if (code) { no(new Error(`exit ${code}`)); return; } for (const f of JSON.parse(readFileSync(join(to, 'stackDeckFloors.json'), 'utf8')) as UnderRailFloor[]) out.set(f.id, f); ok(); });
})));
writeFileSync(`${HERE}/stackDeckFloors.json`, `[\n${[...out.values()].sort((a, b) => (a.id < b.id ? -1 : 1)).map(f => `  ${JSON.stringify(f)}`).join(',\n')}\n]\n`);
console.log(`${cells.size} cells, ${out.size} streets under a measured deck`);
