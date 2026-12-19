// Ridden steps of class "other" (undeclared-steps.ts leaves them unclassed): every item with its context, per cell, to
// a json for sorting into new classes. node --import tsx scripts/own-ground/undeclared-steps-unclassed.ts --out=<file> [--jobs=6] [--cells=a,b]
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { GroundStore, fromLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { buildCell } from '../../src/canalRecall/ownGround/groundCell.ts';
import { A10_RING, inPolygon, undeclaredSteps, type StepItem } from '../../src/canalRecall/ownGround/undeclaredSteps.ts';

const arg = (n: string) => process.argv.find(x => x.startsWith(`--${n}=`))?.slice(n.length + 3);
const ROOT = 'public/data/extracts/amsterdam';
const read = async (p: string) => { const f = join(ROOT, p); if (!existsSync(f)) throw new Error(`${p}: missing`); const b = readFileSync(f); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const open = async () => { const s = new GroundStore(read, { parks: true, roads: true, rails: true } as never); await s.init(); return s; };
const r1 = (v: number) => Math.round(v * 10) / 10;

async function run(keys: string[]) {
  const store = await open(), out: (number | string)[][] = [];
  for (const key of keys) {
    const b = buildCell(await store.cellInput(key, 0));
    undeclaredSteps({ cell: b, onItem: (i: StepItem) => { if (i.ridden && i.cls === 'other') out.push([key, r1(i.x), r1(i.y), i.kind, i.layer, i.lower, r1(i.riserM2 * 100) / 100, r1(i.gapM), i.quayM, i.kerbM, i.waterM, i.deckM]); } });
    console.error(key, out.length);
    store.forgetCells(new Set(GroundStore.neighbours(key)));
  }
  return out;
}
if (arg('worker')) { process.stdout.write(JSON.stringify(await run(arg('worker')!.split(',')))); }
else {
  const store = await open(), all = [...store.osmCells].filter(k => store.covers(k)).sort();
  const touches = (key: string) => { const [x0, y0, x1, y1] = store.cellRect(key); for (let x = x0; x <= x1; x += 100) for (let y = y0; y <= y1; y += 100) { const [lng, lat] = fromLocal(x, y); if (inPolygon(lng, lat, A10_RING)) return true; } return false; };
  const keys = arg('cells') ? arg('cells')!.split(',') : all.filter(touches), jobs = Number(arg('jobs') ?? 6);
  const parts = Array.from({ length: jobs }, (_, i) => keys.filter((_, k) => k % jobs === i)).filter(p => p.length);
  const outs = await Promise.all(parts.map(p => new Promise<unknown[]>((res, rej) => { const c = spawn(process.execPath, ['--import', 'tsx', process.argv[1], `--worker=${p.join(',')}`], { stdio: ['ignore', 'pipe', 'inherit'] }); let s = ''; c.stdout.on('data', d => (s += d)); c.on('exit', code => (code === 0 ? res(JSON.parse(s)) : rej(new Error(`worker ${code}`)))); })));
  writeFileSync(arg('out')!, JSON.stringify({ cols: ['cell', 'x', 'y', 'kind', 'layer', 'lower', 'riserM2', 'gapM', 'quayM', 'kerbM', 'waterM', 'deckM'], rows: outs.flat() }));
}
