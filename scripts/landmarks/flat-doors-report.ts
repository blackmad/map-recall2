/**
 * Counts flat black doorways and basement windows in hand-made models (flatDarkPatches.ts), less the ones a street photo showed
 * to be dark (`leave` in dressFlatDoors.ts), and holds the count per model in flat-doors.known.json: it may only fall.
 *   npm run check:flat-doors [-- --update]          the whole city on four cores, about 45 s; --update writes a lower count
 *   node --import tsx scripts/landmarks/flat-doors-report.ts --id=a,b [--json=out.json]     one model, or its patches to a file
 * Look at a photo before listing a model: about nine in ten doorways it finds are real, and about half of the basement windows
 * (sample of 40, 25 December 2026).
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {isMainThread, parentPort, Worker, workerData} from 'node:worker_threads';
import {loadGlb} from '../../src/canalRecall/glbRaster/load';
import {ratchet} from '../lib/ratchet';
import {openPatches} from './dressFlatDoors';
import {flatDarkPatches, type FlatDark} from './flatDarkPatches';

const root = path.resolve(import.meta.dirname, '../..'), dir = path.join(root, 'public/canal-drive/models'), KNOWN = path.join(import.meta.dirname, 'flat-doors.known.json');
type Found = Record<string, FlatDark[]>;

async function scan(ids: readonly string[]): Promise<Found> {
  const out: Found = {};
  for (const id of ids) { const list = openPatches(id, flatDarkPatches(await loadGlb(new Uint8Array(fs.readFileSync(path.join(dir, `${id}.glb`)))))); if (list.length) out[id] = list; }
  return out;
}
async function main() {
  const arg = (name: string) => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3);
  const catalogue = JSON.parse(fs.readFileSync(path.join(root, 'src/canalRecall/landmarks/manualCatalogue.json'), 'utf8')) as Array<{id: string}>;
  const one = arg('id')?.split(','), ids = (one ?? catalogue.map(m => m.id)).filter(id => fs.existsSync(path.join(dir, `${id}.glb`)));
  const n = one ? 1 : Math.min(4, os.availableParallelism()), parts = Array.from({length: n}, (_, k) => ids.filter((_, i) => i % n === k));
  const found: Found = Object.assign({}, ...await Promise.all(n === 1 ? parts.map(scan) : parts.map(part => new Promise<Found>((ok, no) => { const w = new Worker(new URL(import.meta.url), {workerData: part}); w.once('message', ok); w.once('error', no); }))));
  const count = (kind: FlatDark['kind']) => Object.values(found).flat().filter(p => p.kind === kind).length;
  const json = arg('json');
  if (json) fs.writeFileSync(json, JSON.stringify(found));
  console.log(`${ids.length} models: ${count('door')} flat doorways and ${count('basement')} flat basement windows in ${Object.keys(found).length}`);
  if (one) { for (const [id, list] of Object.entries(found)) console.log(id, 'doors', list.filter(p => p.kind === 'door').length, 'basement', list.filter(p => p.kind === 'basement').length); return; }
  const now = Object.fromEntries(Object.entries(found).map(([id, list]) => [id, list.length] as const).sort(([a], [b]) => (a < b ? -1 : 1)));
  const {fails, next} = ratchet(fs.existsSync(KNOWN) ? JSON.parse(fs.readFileSync(KNOWN, 'utf8')) as Record<string, number> : null, now);
  if (process.argv.includes('--update')) { fs.writeFileSync(KNOWN, JSON.stringify(next, null, 1) + '\n'); return; }
  for (const f of fails) console.log(`${f.kind} ${f.key}: ${f.why}`);
  if (fails.some(f => f.kind !== 'fixed')) console.log('A doorway or cellar window was left as a flat dark patch: draw its leaves (street-door-kit.ts) or list the model in dressFlatDoors.ts after a look at a photo.');
  if (fails.length) process.exitCode = 1;
}
if (isMainThread) void main(); else void scan(workerData as string[]).then(r => parentPort!.postMessage(r));
