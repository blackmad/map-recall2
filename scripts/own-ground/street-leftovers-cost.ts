// Lane street-leftovers-20261211 round 3: what each trial costs the ground build, in Node (deterministic, no GPU noise).
// For the cell under each point and every variant (a store per variant, so streetDips plans its fills): the cell's
// triangles, the triangles each trial's own layers add, and the median buildCell ms of --runs builds.
//   NODE_OPTIONS=--max-old-space-size=4096 npx tsx scripts/own-ground/street-leftovers-cost.ts [--runs=5] \
//     name:lng,lat ... [--variants=base=;ls=laneStrips;si=stopIslands;sd=streetDips]
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { GroundStore, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { buildCell } from '../../src/canalRecall/ownGround/groundCell.ts';
import { TRAM_PLATFORMS_FILE } from '../../src/canalRecall/ownGround/stopIslands.ts';

const ROOT = 'public/data/extracts/amsterdam';
const staged = (p: string) => (p === TRAM_PLATFORMS_FILE && !existsSync(join(ROOT, p)) ? join('staging/tram-platforms', p) : p);
const read = async (p: string) => { const b = readFileSync(join(ROOT, staged(p))); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const runs = Number(arg('runs') ?? 5);
const points = process.argv.slice(2).filter(a => !a.startsWith('--')).map(a => { const [name, ll] = a.split(':'); return { name, ll: ll.split(',').map(Number) as [number, number] }; });
const variants = (arg('variants') ?? 'base=;ls=laneStrips;si=stopIslands;sd=streetDips').split(';').map(v => { const [tag, t = ''] = v.split('='); return { tag, trials: Object.fromEntries(t.split(',').filter(Boolean).map(x => [x, true])) }; });

const med = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1];
const rows: Record<string, unknown>[] = [];
for (const v of variants) {
  const store = new GroundStore(read, { parks: true, roads: true, rails: true, trials: v.trials });
  await store.init();
  for (const pt of points) {
    const p = toLocal(pt.ll[0], pt.ll[1]), key = store.cellAt(p[0], p[1]);
    const input = await store.cellInput(key, 0);
    const ms: number[] = [];
    let cell = buildCell(input);
    for (let i = 0; i < runs; i++) { const t = performance.now(); cell = buildCell(input); ms.push(performance.now() - t); }
    const r = cell.stats.roads;
    rows.push({ point: pt.name, cell: key, variant: v.tag, triangles: cell.stats.triangles, byLayer: cell.stats.byLayer, ms: +med(ms).toFixed(1), strips: r?.strips ? { strips: r.strips.strips, metres: Math.round(r.strips.metres) } : undefined, islands: r?.stopIslands, fills: v.trials.streetDips ? store.surface.fills.length : undefined });
  }
}
for (const r of rows) console.log(JSON.stringify(r));
// Per point: each variant against base.
for (const pt of points) {
  const base = rows.find(r => r.point === pt.name && r.variant === variants[0].tag)!;
  console.log(pt.name, variants.slice(1).map(v => { const r = rows.find(x => x.point === pt.name && x.variant === v.tag)!; return `${v.tag} ${(r.triangles as number) - (base.triangles as number) >= 0 ? '+' : ''}${(r.triangles as number) - (base.triangles as number)} tris, ${((r.ms as number) - (base.ms as number)).toFixed(1)} ms`; }).join(' | '), `(base ${base.triangles} tris, ${base.ms} ms)`);
}
