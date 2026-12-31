import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { ordinarySpecFor, type Entry } from '../../src/canalRecall/landmarks/ordinaryModels';
import { MANUAL_LANDMARKS } from '../../src/canalRecall/landmarks/manualModels';
import { leanCatalogue, leanManual, leanOrdinary } from './lean-catalogue.mjs';

const read = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8'));
const ordinary = read('public/canal-drive/ordinary-buildings-data/catalogue.json') as { models: Entry[] };
// An ordinary building's spec comes out the same from the lean entry.
assert.deepEqual((leanOrdinary(ordinary).models as Entry[]).map(ordinarySpecFor), ordinary.models.map(ordinarySpecFor));

// The committed bundle's models are the source's, but for the notes.
type Spec = { id: string; surveyed?: { source?: string }; attribution?: unknown };
const box: Record<string, any> = { console }; box.window = box;
vm.runInNewContext(fs.readFileSync('public/canal-drive/js/signature-placement.bundle.js', 'utf8'), box);
const shipped = JSON.parse(JSON.stringify(box.CanalRecallSignatureLandmarks.MANUAL_LANDMARKS)) as Spec[];
const source = JSON.parse(JSON.stringify(MANUAL_LANDMARKS)) as Spec[];
const plain = (s: Spec[]) => leanManual(s);
assert.equal(shipped.length, source.length);
assert.deepEqual(plain(shipped), plain(source));
for (const [i, s] of source.entries()) {
  const a = s.attribution as Record<string, string> | string | undefined, had = shipped[i].attribution as typeof a;
  if (!a || typeof a === 'string') { assert.deepEqual(had, a); continue; }
  const others = (a.author && !['Map Recall', 'Canal Recall', 'Ride Amsterdam'].includes(a.author)) || (a.licence && a.licence !== 'CC BY 4.0');
  if (others) assert.deepEqual(had, a, `${s.id}: the credit of someone else's work is whole`);
  assert.equal((had as Record<string, string>).source, a.source, `${s.id}: its sources are named`);
}
assert.equal(leanCatalogue('/x/modelLods.json', {}), null);
console.log('lean-catalogue ok');
