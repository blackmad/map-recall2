import test from 'node:test';
import assert from 'node:assert/strict';
import { goodsTailTemplate, tagsForOvertureCategory } from './shopGenericRefine.ts';
import { routeTags } from './shopCategoryTable.ts';

test('long-tail OSM shop values leave the generic goods front', () => {
  assert.equal(goodsTailTemplate({ shop: 'trade', name: 'Gebr Eveleens' }), 'hardware');
  assert.equal(goodsTailTemplate({ shop: 'kiosk' }), 'tobacco');
  assert.equal(goodsTailTemplate({ shop: 'fabric', name: 'Pure Silk' }), 'tailor');
  assert.equal(goodsTailTemplate({ shop: 'clothes;second_hand' }), 'secondHand');
  assert.equal(goodsTailTemplate({ name: 'Sensi Seeds' }), 'smartshop');
  assert.equal(goodsTailTemplate({ name: 'Tuincentrum' }), 'florist');
  assert.equal(goodsTailTemplate({ shop: 'yes', name: 'Ziggo' }), null);
});

test('Overture categories route through the one rule table', () => {
  const tpl = (cat: string, name = '') => { const t = tagsForOvertureCategory(cat, name); return t && routeTags(t, { trades: true, kinds2: true }).template; };
  assert.equal(tpl('womens_clothing_store'), 'boutique');
  assert.equal(tpl('hair_salon'), 'hairdresser');
  assert.equal(tpl('nail_salon'), 'beautySalon');
  assert.equal(tpl('jewelry_store'), 'jeweller');
  assert.equal(tpl('real_estate_agent'), 'estateAgent');
  assert.equal(tpl('ethiopian_restaurant'), 'eatery');
  assert.equal(tagsForOvertureCategory('bridge'), null);
  assert.equal(tpl('attorney_or_law_firm'), 'office');
});

import { glassNameFor, GLASS_NAME_RATE } from './glassName.ts';
test('glass names: deterministic, by trade, never on chains or trade-less fronts', () => {
  const seeds = Array.from({ length: 400 }, (_, i) => `NL.IMBAG.Pand.${1000 + i}`);
  const share = (t: string) => seeds.filter(s => glassNameFor(t, s, { word: 'DE KOFFIE' }, true)).length / seeds.length;
  assert.ok(Math.abs(share('coffeeBar') - GLASS_NAME_RATE.coffeeBar) < 0.08, `coffeeBar ${share('coffeeBar')}`);
  assert.ok(share('hardware') < 0.18);
  assert.equal(share('famGoods'), 0);
  assert.deepEqual(glassNameFor('coffeeBar', seeds[3], { word: 'X' }, true), glassNameFor('coffeeBar', seeds[3], { word: 'X' }, true));
  assert.equal(seeds.some(s => glassNameFor('coffeeBar', s, { word: 'X', chain: true }, true)), false);
  assert.equal(glassNameFor('coffeeBar', seeds[0], { word: 'X' }, false), null);
});

import { INFERRED_TRADES } from './shopGenericRefine.ts';
import { RETAIL_TEMPLATES } from './retailTemplates.ts';
test('every hand-inferred trade is a drawable template', () => {
  const known = new Set<string>([...RETAIL_TEMPLATES, 'yoga', 'bags', 'carpet', 'kidsClothes', 'turkishBakery']);
  for (const [pand, [t]] of Object.entries(INFERRED_TRADES)) assert.ok(known.has(t), `${pand}: ${t}`);
});
