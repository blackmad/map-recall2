import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { soleTenant, spanFits } from './shopFit.js';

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
  assert.equal(ext.units['NL.IMBAG.Pand.0363100012236333'], undefined, 'Suunsu has its whole shop');
});
