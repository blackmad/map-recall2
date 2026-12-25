import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { reachPieces, shopReachM, soleTenant, spanFits } from './shopFit.js';

test('a front over two houses needs a shop deep enough for it', () => {
  assert.equal(spanFits(18.5, 64, 1), false, "Akhi 'n Friends, note 0e9cbce2");
  assert.equal(spanFits(29.1, 118, 1), true, 'New York Pizza: shallow, but it can be');
  assert.equal(spanFits(26.8, 101, 4), true, 'Ekoplaza: four addresses, one of them read');
  assert.equal(spanFits(44.3, 1, 1), true, 'Lidl: 1 m2 is a blank in the register');
  assert.equal(spanFits(12, null, 0), true, 'no register unit, no verdict');
});
test('an empty shop beside the only tenant of a one-shop building is that tenant\'s', () => {
  const suunsu = [{ template: 'vacant', name: '' }, { template: 'cosmetics', name: 'SUUNSU KOREAN SKINCARE' }];
  assert.equal(soleTenant(suunsu, 1), 1);
  assert.equal(soleTenant(suunsu, 2), null, 'two shop addresses: one may well stand empty');
  assert.equal(soleTenant([...suunsu, { template: 'cafe', name: 'X' }], 1), null);
});
test('the installed extract holds neither', () => {
  const ext = JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/shop-templates.json', 'utf8')) as { spans: Record<string, number[]>; units: Record<string, unknown> };
  assert.equal(ext.spans['NL.IMBAG.Pand.0363100012073017'], undefined, "Akhi 'n Friends is one house wide");
  assert.equal(ext.units['NL.IMBAG.Pand.0363100012236333'], undefined, 'the corner beside Suunsu is one shop, The Health House');
});
test('one shop of several addresses fills its own width, not the block (note 0e9cbce2)', () => {
  assert.equal(shopReachM(64, 3), 9.1);
  assert.equal(shopReachM(64, 1), null, 'the only shop address may fill its building');
  assert.equal(shopReachM(1, 2), 9);
  // A 20 m wall of ten 2 m cells, the front over 8-16 m: only the cell beside it within 9 m stays.
  const right = reachPieces({ along0: 0.8, along1: 1, u0: 8, u1: 10 }, 20, 9, [8, 16], [12, 0]);
  assert.deepEqual(right.map(p => p[4]), [true]);
  const near = reachPieces({ along0: 0.6, along1: 1, u0: 6, u1: 10 }, 20, 9, [6, 12], [9, 0]);
  assert.deepEqual(near.map(p => [+(p[0] * 20).toFixed(1), +(p[1] * 20).toFixed(1), p[4]]), [[12, 14, false], [14, 20, true]]);
  // Round the corner: by the distance to the shop's point.
  assert.deepEqual(reachPieces({ along0: 0, along1: 1, u0: 0, u1: 6 }, 12, 6, null, [0, 1]).map(p => [+(p[1] * 12).toFixed(1), p[4]]), [[6, false], [12, true]]);
});
