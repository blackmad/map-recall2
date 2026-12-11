// Lane shop-interiors-20261211: shopKinds2.ts refinements (`?shopKinds2=1`).
import test from 'node:test';
import assert from 'node:assert/strict';
import { refinedTemplate, refinedTemplateForTags } from './shopKinds2.js';

test('the 12-11 ride notes: Coolblue appliance, Electro Walst lighting, Pamela a queer bar', () => {
  assert.equal(refinedTemplateForTags({ name: 'Coolblue', shop: 'electronics', 'brand:wikidata': 'Q4992516' }), 'appliance');
  assert.equal(refinedTemplateForTags({ name: 'Electro-Walst', shop: 'electronics', 'addr:street': 'Jan Pieter Heijestraat' }), 'lighting');
  assert.equal(refinedTemplateForTags({ name: 'PAMELA', amenity: 'bar', lgbtq: 'primary' }), 'queerBar');
});

test('only explicit tags refine: a phone shop, a welcoming bar and an Electro Walst elsewhere stay as published', () => {
  assert.equal(refinedTemplateForTags({ name: 'Phone Fix', shop: 'electronics' }), null);
  assert.equal(refinedTemplateForTags({ name: 'Café X', amenity: 'bar', lgbtq: 'welcome' }), null);
  assert.equal(refinedTemplateForTags({ name: 'Electro Walst', shop: 'electronics', 'addr:street': 'Kalverstraat' }), null);
  assert.equal(refinedTemplateForTags({ name: 'Lampenzaak', shop: 'lighting' }), 'lighting');
});

test('flag off: the published template, whatever the refine map says', () => {
  assert.equal(refinedTemplate('electronics', 'appliance', false), 'electronics');
  assert.equal(refinedTemplate('electronics', 'appliance', true), 'appliance');
  assert.equal(refinedTemplate('brownBar', undefined, true), 'brownBar');
});

test('queerFlags: a queerBar front gets one rainbow flag over the pavement, only with the flag on', async () => {
  const { outsideProps, shopPropsFor, QUEER_BAR_PROPS } = await import('./shopProps/layout.js');
  const g = globalThis as { __canalRecallQueerFlags?: boolean };
  g.__canalRecallQueerFlags = false;
  assert.equal(shopPropsFor('queerBar'), undefined);
  g.__canalRecallQueerFlags = true;
  assert.equal(shopPropsFor('queerBar'), QUEER_BAR_PROPS);
  delete g.__canalRecallQueerFlags;
  const tris = outsideProps(QUEER_BAR_PROPS, [[0, 5]], 'pamela');
  assert.equal(tris.length, 26);
  const ps = tris.flatMap(t => t.p);
  assert.ok(Math.min(...ps.map(p => p[2])) > 2.7 && Math.max(...ps.map(p => p[1])) < 1.4, 'flag above the door, within 1.4 m of the wall');
  assert.equal(new Set(tris.map(t => t.hex)).size, 7);
});
