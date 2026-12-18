// Seam tears over the A10 ring (lane ground-tears-20261218, Vossiusstraat 0497d907): every own-ground cell meeting the
// ring built on the worker's path (default flags), seamTears.ts measured on its layers, with the seam skirts off (the
// before) and on (the default). The named places (seamTearRegressions.ts SEAM_TEAR_SPOTS) are summed within their radius.
//
//   node --import tsx scripts/own-ground/measure-seam-tears.ts [--shard=i/n] [--cells=a,b] [--out=file.json]
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { GroundStore, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { buildCell } from '../../src/canalRecall/ownGround/groundCell.ts';
import { seamTears } from '../../src/canalRecall/ownGround/seamTears.ts';
import { SEAM_TEAR_SPOTS } from '../../src/canalRecall/ownGround/seamTearRegressions.ts';
import { ringCells } from './levels/ringCells.ts';

const ROOT = 'public/data/extracts/amsterdam';
const read = async (p: string) => { const f = join(ROOT, p); if (!existsSync(f)) throw new Error(`${p}: missing`); const b = readFileSync(f); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const store = new GroundStore(read, { parks: true, roads: true, rails: true });
await store.init();
const [si, sn] = (arg('shard') ?? '0/1').split('/').map(Number);
const cells = (arg('cells')?.split(',') ?? ringCells()).filter((_, i) => i % sn === si).filter(k => store.covers(k));
const spots = SEAM_TEAR_SPOTS.map(s => { const [x, y] = toLocal(s.lng, s.lat); return { ...s, x, y }; });
const out: Record<string, { before: number; after: number; ms: [number, number]; spots: Record<string, [number, number]> }> = {};
for (const k of cells) {
  const input = await store.cellInput(k, 0);
  const row = { before: 0, after: 0, ms: [0, 0] as [number, number], spots: {} as Record<string, [number, number]> };
  for (const [i, on] of [false, true].entries()) {
    const cell = buildCell(on ? input : { ...input, seamSkirts: false });
    const t = seamTears(cell.layers);
    row[on ? 'after' : 'before'] = +t.m2.toFixed(3);
    row.ms[i] = cell.stats.buildMs;
    for (const s of spots) {
      const m2 = t.list.reduce((a, e) => a + (Math.hypot(e.x - s.x, e.y - s.y) <= s.r ? e.m2 : 0), 0);
      if (m2 > 0 || Math.hypot(s.x - (cell.rect[0] + cell.rect[2]) / 2, s.y - (cell.rect[1] + cell.rect[3]) / 2) < 800) (row.spots[s.id] ??= [0, 0])[i] = +m2.toFixed(3);
    }
  }
  out[k] = row;
  console.log(k, 'before', row.before, 'after', row.after, 'ms', row.ms.join('/'), JSON.stringify(row.spots));
}
const sum = (f: 'before' | 'after') => Object.values(out).reduce((a, r) => a + r[f], 0);
console.log(`cells ${cells.length}: seam tears ${sum('before').toFixed(1)} m2 -> ${sum('after').toFixed(1)} m2`);
if (arg('out')) writeFileSync(arg('out')!, JSON.stringify(out, null, 1));
