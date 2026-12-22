// Takes the terrace units off the steps, stoops and plinths of the placed models (src/canalRecall/terraces/clearModels.ts).
// Run after build.ts / build-fallback.ts, and again when models are added or changed.
//   node --max-old-space-size=8192 --import tsx scripts/terraces/clear-models.ts [--check] [--list]
//   --check: write nothing, fail when a unit stands on a model
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { fromLocal, toLocal, type TerracesExtract, type Vec2 } from '../../src/canalRecall/terraces/extract.ts';
import { LOW_PART_M, lowTriangles, standsOnModel } from '../../src/canalRecall/terraces/clearModels.ts';
import { soupFootprint, type Footprint } from '../../src/canalRecall/landmarks/osmUnderModels.ts';
import { soupFromDocument } from '../lib/glbSoup.ts';
import { allSpecs, ROOT } from '../lib/placedFootprints.ts';
import { PUBLISHED, STAGING } from './build.ts';

const check = process.argv.includes('--check'), list = process.argv.includes('--list'), CELL = 0.005;
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const specs = new Map<string, ReturnType<typeof allSpecs>>(), low = new Map<string, Footprint | null>();
for (const s of allSpecs()) {
  if (!s.surveyed) continue;
  const k = `${Math.floor(s.surveyed.anchor[0] / CELL)},${Math.floor(s.surveyed.anchor[1] / CELL)}`;
  specs.set(k, [...(specs.get(k) ?? []), s]);
}
/** The low parts of one model, read once. */
async function lowOf(s: ReturnType<typeof allSpecs>[number]): Promise<Footprint | null> {
  if (low.has(s.id)) return low.get(s.id)!;
  const file = `${ROOT}/public/canal-drive/${s.modelUrl.replace(/^\.\//, '').replace(/\?.*$/, '')}`;
  let f: Footprint | null = null;
  if (existsSync(file)) {
    const { positions, indices } = soupFromDocument(await io.read(file));
    f = soupFootprint(positions, lowTriangles(positions, indices), s.surveyed!.anchor, s.surveyed!.northOffsetDegrees ?? 0, { mirror: s.mirror, basis: s.surveyed!.horizontalBasis, minTopMetres: LOW_PART_M[0], cellMetres: 0.25 });
  }
  low.set(s.id, f);
  return f;
}
let stale = 0;
for (const dir of [PUBLISHED, STAGING]) for (const file of ['index.json', 'fallback.json']) {
  const path = `${dir}/${file}`;
  if (!existsSync(path)) continue;
  const before = readFileSync(path, 'utf8'), extract = JSON.parse(before) as TerracesExtract, by = new Map<string, number>();
  let units = 0, gone = 0, emptied = 0;
  for (const t of extract.terraces) {
    units += t.units.length;
    if (!t.units.length) continue;
    const near: { id: string; f: Footprint }[] = [], cx = Math.floor(t.lng / CELL), cy = Math.floor(t.lat / CELL);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const s of specs.get(`${cx + i},${cy + j}`) ?? []) { const f = await lowOf(s); if (f) near.push({ id: s.id, f }); }
    const at = toLocal(t.lng, t.lat);
    const kept = t.units.filter(u => {
      const on = near.find(({ f }) => standsOnModel(u, extract.models[u[0]], (p: Vec2) => { const q = fromLocal(at[0] + p[0] / 10, at[1] + p[1] / 10); return q[0] >= f.bounds.w && q[0] <= f.bounds.e && q[1] >= f.bounds.s && q[1] <= f.bounds.n && f.contains(q); }));
      if (on) by.set(on.id, (by.get(on.id) ?? 0) + 1);
      return !on;
    });
    if (kept.length === t.units.length) continue;
    gone += t.units.length - kept.length;
    if (!kept.length) emptied++;
    t.units = kept;
  }
  stale += gone;
  console.log(`${path}: ${gone} of ${units} units stand on ${by.size} models; ${emptied} terraces left without furniture`);
  if (list) for (const [id, n] of [...by].sort((a, b) => b[1] - a[1])) console.log(`  ${n} ${id}`);
  if (!check && gone) writeFileSync(path, JSON.stringify(extract) + (before.endsWith('\n') ? '\n' : ''));
}
if (check && stale) { console.error(`${stale} terrace units stand on a model: run scripts/terraces/clear-models.ts`); process.exitCode = 1; }
