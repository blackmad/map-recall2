/**
 * Face r4 round 5: the structure unaided authors missed although the kit draws it (bilderdijkkade-52-58 twin gables and
 * bay rhythm, heije-41-53 flat block and gateway): the revise prompt and the digest name the fields, and the fields as
 * the digest spells them validate on a front.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {reviseFocus} from './comparePatch.ts';
import {validateBlockFace} from '../intent.ts';

const FIELDS = ['crownGroups', 'bayWidths', 'paintedStoreys', 'doorArch'];

test('the revise prompt and the kit digest name the structure fields the unaided authors missed', () => {
  const r = reviseFocus(2, 3), d = fs.readFileSync('scripts/block-face/lean/kit-digest.txt', 'utf8');
  for (const w of FIELDS) { assert.ok(r.includes(w), `revise: ${w}`); assert.ok(d.includes(w), `digest: ${w}`); }
  for (const w of ['SEVERAL GABLES ON ONE FRONT', 'BAY RHYTHM', 'DARK BASE STOREY', 'ARCHED GATEWAY']) assert.ok(d.includes(w), w);
});

test('the fields as the digest spells them validate on a front (twin gables, bay rhythm, dark base, arched door)', () => {
  const j = JSON.parse(fs.readFileSync('scripts/block-face/faces/baerle-22-30/intent.json', 'utf8'));
  const h = j.houses.find((x: any) => x.design?.fronts?.[0]?.gable === 'point');
  const f = h.design.fronts[0];
  h.groundFloor = {...h.groundFloor, use: 'residential'};
  delete f.shopfront; delete f.crownAt; delete f.crownBays; delete f.bayFill;
  Object.assign(f, {bays: 4, doorBay: 1, crownGroups: [{from: 0, to: 1}, {from: 2, to: 3}], bayWidths: [1.4, 0.8, 0.8, 1.4],
    paintedStoreys: {storeys: [0], colour: '#3b3a38'}, doorArch: {span: 1.4, apex: 2.9}});
  assert.doesNotThrow(() => validateBlockFace(j));
  // and the validator does read them: an out-of-range spelling is refused by name
  Object.assign(f, {crownGroups: [{from: 0, to: 9}], doorArch: {span: 3, apex: 2}});
  assert.throws(() => validateBlockFace(j), /crownGroups[\s\S]*|doorArch/);
});
