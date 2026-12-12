/**
 * Painted fronts: stage the reader's readings as the per-pand table the game reads under `?paintedFronts=1`
 * (look/paintedFrontsWall.ts), with a receipt per pand. Staging only: the integrator publishes.
 *
 *   node --import tsx scripts/look/painted-fronts/stage.ts --in=<a.jsonl,b.jsonl> [--bar=0.66] [--reread]
 *        [--labels=<labels.json,...>] [--out=public/data/extracts/amsterdam/staging/painted-fronts]
 *
 * In the table: a pand read as painted at or over the bar with a named family that has a game family (white, cream,
 * grey, black; a coloured `other` paint and an unnamed pale paint are receipts only). The colour is a swatch of the
 * game's own painted families (look/wall-families.json `swatches`; paintedFronts.ts swatchFor). A hand label that
 * contradicts the reading (brick, or another game family) keeps the pand out, and the receipt says so.
 * `--reread` re-reads every saved crop with today's gates (readings written by an older reader).
 * Writes painted-fronts-v1.json (the table), receipts-v1.jsonl.gz (every pand read: reading, captures, crops, verdict) and
 * coverage-v1.json (counts).
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { GAME_FAMILY, swatchFor, type PaintFamily, type PandFinish } from '../../../src/canalRecall/look/paintedFronts.ts';
import type { WallFamily } from '../../../src/canalRecall/look/wallFamilies.ts';
import { rereadPand } from './validate.ts';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const ROOT = path.resolve(import.meta.dirname, '../../..');
const OUT = path.resolve(ROOT, arg('out') ?? 'public/data/extracts/amsterdam/staging/painted-fronts');
const BAR = Number(arg('bar') ?? 0.66);
const swatches = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/canalRecall/look/wall-families.json'), 'utf8')).swatches as Partial<Record<WallFamily, string[]>>;
const labels: Record<string, { finish: string; family?: string }> = Object.assign({}, ...(arg('labels') ?? '').split(',').filter(Boolean).map(f => JSON.parse(fs.readFileSync(f, 'utf8'))));

const recs = new Map<string, any>();
for (const f of (arg('in') ?? '').split(',').filter(Boolean)) for (const l of fs.readFileSync(f, 'utf8').split('\n')) if (l.trim()) { const r = JSON.parse(l); recs.set(r.id, r); }
const table: Record<string, [string, WallFamily, PaintFamily, number]> = {};
const receipts: string[] = [];
const count: Record<string, number> = {};
const inc = (k: string) => { count[k] = (count[k] ?? 0) + 1; };
for (const r of [...recs.values()].sort((a, b) => (a.id < b.id ? -1 : 1))) {
  const read: PandFinish = process.argv.includes('--reread') ? await rereadPand(r) : r.result;
  inc('pands');
  let status: string;
  const lab = labels[r.id];
  const gf = read.family ? GAME_FAMILY[read.family] : null;
  const sw = read.read && read.verdict === 'painted' && read.family ? swatchFor(read.family, read.paintHex ?? null, swatches) : null;
  if (!read.read) status = 'not read';
  else if (read.verdict === 'brick') status = 'brick';
  else if ((read.confidence ?? 0) < BAR) status = 'painted, under the bar';
  else if (!read.family) status = 'painted, family not named';
  else if (!gf || !sw) status = `painted ${read.family}, no game family`;
  else if (lab && lab.finish === 'brick') status = 'held: hand label says brick';
  else if (lab && lab.finish === 'painted' && lab.family && GAME_FAMILY[lab.family as PaintFamily] !== gf) status = `held: hand label says ${lab.family}`;
  else { status = 'staged'; table[r.id] = [sw.hex, sw.family, read.family, read.confidence!]; inc(`staged ${read.family}`); }
  inc(status.startsWith('held') ? 'held' : status.startsWith('painted') && status !== 'staged' ? 'painted, not staged' : status);
  receipts.push(JSON.stringify({
    id: r.id, status, reading: read, ...(sw ? { swatch: sw } : {}), ...(lab ? { label: lab } : {}), wall: r.wall,
    captures: r.captures.map((c: any) => ({ panoId: c.panoId, captured: c.captured, distM: c.distM, obliquityDeg: c.obliquityDeg, crop: c.crop ?? null, ok: c.finish?.ok ?? false, verdict: c.finish?.verdict ?? null, family: c.finish?.family ?? null, why: c.finish?.why, shares: c.finish?.shares, ratio: c.finish?.ratio, bT: c.finish?.bT })),
    source: 'Gemeente Amsterdam street panoramas (CC BY 4.0), scripts/look/painted-fronts/read.ts',
  }));
}
fs.mkdirSync(OUT, { recursive: true });
const source = `painted-fronts v1 (lane painted-fronts-20261212): ${Object.keys(table).length} pands read painted from the city panoramas at confidence >= ${BAR}; receipts-v1.jsonl.gz`;
fs.writeFileSync(path.join(OUT, 'painted-fronts-v1.json'), JSON.stringify({ v: 1, source, bar: BAR, pands: table }) + '\n');
fs.writeFileSync(path.join(OUT, 'receipts-v1.jsonl.gz'), zlib.gzipSync(receipts.join('\n') + '\n', { level: 9 }));
fs.writeFileSync(path.join(OUT, 'coverage-v1.json'), JSON.stringify({ generatedAt: new Date().toISOString(), bar: BAR, counts: count }, null, 1) + '\n');
console.log(JSON.stringify(count, null, 1));
