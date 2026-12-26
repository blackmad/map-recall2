// A pand taken out of a compiled row because a hand-made model draws it (`continuity.ownModels`, Mercatorplein 10).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {ownModelBetween, validateBlockFace, type BlockFaceIntent} from './intent.ts';

const intent = (): BlockFaceIntent => JSON.parse(fs.readFileSync('scripts/block-face/faces/evertsen-91-135/intent.json', 'utf8'));
const PAND = '0363100012085815';

test('Mercatorplein 10 is no member of the Jan Evertsenstraat row, and only its two neighbours may stand apart', () => {
  const face = intent(), [own] = face.continuity.ownModels!, order = face.houses.map(h => h.pandId);
  assert.equal(own.pand, PAND); assert.equal(own.model, 'mercatorplein-10'); assert.ok(!order.includes(PAND));
  const open = order.slice(1).filter((right, i) => ownModelBetween(face, order[i], right));
  assert.deepEqual(open, [own.between[1]]);
  assert.ok(!ownModelBetween(face, own.between[1], own.between[0]), 'street order counts');
  validateBlockFace(face);
});

test('a row may not name a member, or two houses that do not follow each other', () => {
  const member = intent(); member.continuity.ownModels![0].pand = member.houses[0].pandId;
  assert.throws(() => validateBlockFace(member), /still a member/);
  const apart = intent(); apart.continuity.ownModels![0].between = [apart.houses[0].pandId, apart.houses[2].pandId];
  assert.throws(() => validateBlockFace(apart), /follow each other/);
});

test('the model is in the game and draws the pand', () => {
  const list = JSON.parse(fs.readFileSync('src/canalRecall/landmarks/manualCatalogue.json', 'utf8')) as {id: string; suppressOsmIds: string[]}[];
  assert.ok(list.find(m => m.id === 'mercatorplein-10')!.suppressOsmIds.includes(`NL.IMBAG.Pand.${PAND}`));
});
