import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { ordinarySpecFor, type Entry } from '../../src/canalRecall/landmarks/ordinaryModels';
import { MANUAL_LANDMARKS } from '../../src/canalRecall/landmarks/manualModels';
import { lod1IsCurrent, lod2IsCurrent, type LandmarkLodEntry } from '../../src/canalRecall/landmarks/landmarkLod';
import { leanCatalogue, leanLods, leanManual, leanOrdinary } from './lean-catalogue.mjs';

const read = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8'));
const ordinary = read('public/canal-drive/ordinary-buildings-data/catalogue.json') as { models: Entry[] };
// An ordinary building's spec comes out the same from the lean entry, but for its outline (fetched per square, outlines.test.ts).
const lean = JSON.stringify((leanOrdinary(ordinary).models as Entry[]).map(ordinarySpecFor));
assert.ok(lean === JSON.stringify(ordinary.models.map(m => ({ ...ordinarySpecFor(m), buildingFootprint: undefined }))), 'an ordinary spec differs');
// Every model keeps the levels of detail it has: the same answers from the lean fingerprints.
const lods = read('src/canalRecall/landmarks/modelLods.json') as Record<string, LandmarkLodEntry>, leanLod = leanLods(lods) as typeof lods;
const versions = { ...read('src/canalRecall/landmarks/modelAssetVersions.json'), ...Object.fromEntries(ordinary.models.map(m => [m.id, m.hash])) } as Record<string, string>;
const leanVersions = { ...versions, ...Object.fromEntries((leanOrdinary(ordinary).models as Entry[]).map(m => [m.id, m.hash])) };
for (const id of Object.keys(lods)) {
  assert.equal(lod1IsCurrent(leanLod[id], leanVersions[id]), lod1IsCurrent(lods[id], versions[id]), id);
  assert.equal(lod2IsCurrent(leanLod[id].lod2, leanVersions[id]), lod2IsCurrent(lods[id].lod2, versions[id]), id);
  assert.equal(leanLod[id].texelsPerMetre, lods[id].texelsPerMetre, id);
  assert.equal(leanLod[id].lod2?.triangles, lods[id].lod2?.triangles, id);
}

// The committed bundle's models are the source's, but for the notes.
type Spec = { id: string; surveyed?: { source?: string }; attribution?: unknown };
const box: Record<string, any> = { console }; box.window = box;
vm.runInNewContext(fs.readFileSync('public/canal-drive/js/signature-placement.bundle.js', 'utf8'), box);
const shipped = JSON.parse(JSON.stringify(box.CanalRecallSignatureLandmarks.MANUAL_LANDMARKS)) as Spec[];
const source = JSON.parse(JSON.stringify(MANUAL_LANDMARKS)) as Spec[];
const plain = (s: Spec[]) => leanManual(s);
assert.equal(shipped.length, source.length);
assert.ok(JSON.stringify(plain(shipped)) === JSON.stringify(plain(source)), 'the bundle and the catalogue differ: npm run build:canal-signature-landmarks');
for (const [i, s] of source.entries()) {
  const a = s.attribution as Record<string, string> | string | undefined, had = shipped[i].attribution as typeof a;
  if (!a || typeof a === 'string') { assert.deepEqual(had, a); continue; }
  const others = (a.author && !['Map Recall', 'Canal Recall', 'Ride Amsterdam'].includes(a.author)) || (a.licence && a.licence !== 'CC BY 4.0');
  if (others) assert.deepEqual(had, a, `${s.id}: the credit of someone else's work is whole`);
  assert.equal((had as Record<string, string>).source, a.source, `${s.id}: its sources are named`);
}
assert.equal(leanCatalogue('/x/other.json', {}), null);
console.log('lean-catalogue ok');
