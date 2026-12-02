import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {houseIntents, validateBlockFace, type BlockFaceIntent} from '../intent.ts';
import {designsFromIntent, expandToIntent, typeFromDesign, authoredGroups, type FaceDesigns} from './designs.ts';

const face = (id: string): BlockFaceIntent => JSON.parse(fs.readFileSync(`scripts/block-face/faces/${id}/intent.json`, 'utf8'));
const members = (id: string): string[] => JSON.parse(fs.readFileSync(`scripts/block-face/faces/${id}/discovery.json`, 'utf8')).members;

for (const id of ['nassau-145-152', 'hooft-13-27', 'schuyt-18-34']) {
  test(`designs round-trip: ${id} re-expressed as designs and expanded resolves to the same house intents`, () => {
    const original = face(id);
    const d = designsFromIntent(original);
    const expanded = expandToIntent(JSON.parse(JSON.stringify(d)));
    validateBlockFace(JSON.parse(JSON.stringify(expanded)), members(id));
    assert.deepEqual(houseIntents(expanded), houseIntents(original));
    // Library types are inlined: the expanded intent carries objects, never ids.
    assert.ok((expanded.types ?? []).every(t => typeof t === 'object'));
  });
}

test('nassau-145-152 groups (October 2026 intent fixture): two shared types and one own design', () => {
  const oct: BlockFaceIntent = JSON.parse(fs.readFileSync('src/canalRecall/blockFace/fixtures/nassau-145-152-oct2026-intent.json', 'utf8'));
  const groups = authoredGroups(designsFromIntent(oct)).map(g => g.length).sort();
  assert.deepEqual(groups, [1, 2, 3]);
});

test('typeFromDesign: one own design placed as a type draws the same fronts (identity and notes aside)', () => {
  const f = face('hooft-13-27');
  for (const h of f.houses.slice(0, 4)) {
    const t = typeFromDesign({id: 'probe', description: 'probe', design: h.design!, rhythm: h.rhythm, evidence: [{face: f.id, pands: [h.pandId], citation: 'test'}]});
    const d: FaceDesigns = {face: f.id, street: f.street, sources: f.sources, continuity: f.continuity, designs: [{id: 'probe', type: t}],
      plots: [{pandId: h.pandId, slug: h.slug, address: h.address, groundFloor: h.groundFloor, design: 'probe', rhythm: h.rhythm}]};
    const one: BlockFaceIntent = {...f, houses: [h]};
    const strip = (x: any) => ({...x, notes: undefined});
    assert.deepEqual(houseIntents(expandToIntent(d)).map(strip), houseIntents(one).map(strip), h.address);
  }
});

test('expandToIntent: identical plots of one shared design resolve to identical designs (one instancing group)', () => {
  const f = face('hooft-13-27'), h = f.houses[1];
  const t = typeFromDesign({id: 'row', description: 'row', design: h.design!, rhythm: h.rhythm, evidence: [{face: f.id, pands: [h.pandId], citation: 'test'}]});
  const plots = f.houses.slice(0, 3).map(x => ({pandId: x.pandId, slug: x.slug, address: x.address, groundFloor: x.groundFloor, design: 'row', rhythm: {citation: 'test'}}));
  const intents = houseIntents(expandToIntent({face: f.id, street: f.street, sources: f.sources, continuity: f.continuity, designs: [{id: 'row', type: t}], plots}));
  const key = (x: any) => JSON.stringify({...x, id: 0, pandId: 0, address: 0});
  assert.equal(new Set(intents.map(key)).size, 1);
});
