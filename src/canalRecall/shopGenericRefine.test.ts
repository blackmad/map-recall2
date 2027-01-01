import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { boutiqueRefineTemplate, goodsTailTemplate, tagsForOvertureCategory } from './shopGenericRefine.ts';
import { routeTags } from './shopCategoryTable.ts';
import { refinedTemplateForFsq } from './shopKinds2.ts';
import { archetypeFor } from './shopProps/archetypes/theme.ts';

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

import { retailFrontTris } from './retailFront.ts';
test('a name the glass cannot hold whole goes on the board whole (O MY for O MY BAG, Ceintuurbaan 117)', () => {
  // letters carry the layer they were given or, since the sign faces of late December, a face of it further on; everything else has none
  const wall = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1 } as unknown as Parameters<typeof retailFrontTris>[1];
  const lettered = (seed: string, word: string, spanM: number) => retailFrontTris({ template: 'boutique', word, seed, letters: 7 }, wall, 0, spanM, 0, 3.6).filter(t => ((t as { layer?: number }).layer ?? -1) >= 7);
  const seed = Array.from({ length: 60 }, (_, i) => `NL.IMBAG.Pand.${1000 + i}`).find(s => glassNameFor('boutique', s, { word: 'O MY BAG' }, true))!;
  for (const spanM of [5, 5.5, 6, 6.5, 7]) for (const word of ['O MY BAG', 'DE KOFFIE']) {
    const quads = lettered(seed, word, spanM).length / 2, letters = word.replace(/ /g, '').length;
    assert.ok(quads >= letters, `${word} on ${spanM} m: ${quads} of ${letters} letters`);
  }
  assert.equal(glassNameFor('boutique', 'NL.IMBAG.Pand.0363100012164424', { word: 'O MY BAG' }, true), null, 'the photo shows its board');
});

import { INFERRED_TRADES } from './shopGenericRefine.ts';
import { RETAIL_TEMPLATES } from './retailTemplates.ts';
test('every hand-inferred trade is a drawable template', () => {
  const known = new Set<string>([...RETAIL_TEMPLATES, 'yoga', 'bags', 'carpet', 'kidsClothes', 'turkishBakery', 'shoeShop']);
  for (const [pand, [t]] of Object.entries(INFERRED_TRADES)) assert.ok(known.has(t), `${pand}: ${t}`);
});

test('P1 #7: boutiqueRefineTemplate splits generic boutiques into real trades and preserves leather-gear boutiques', () => {
  // Explicit OSM tags
  assert.equal(boutiqueRefineTemplate({ shop: 'shoes', name: 'Paul Warmer' }), 'shoeShop');
  assert.equal(boutiqueRefineTemplate({ shop: 'bag', name: 'Mono' }), 'bags');
  assert.equal(boutiqueRefineTemplate({ shop: 'clothes', clothes: 'underwear', name: 'Salon' }), 'lingerie');
  assert.equal(boutiqueRefineTemplate({ shop: 'clothes', clothes: 'children', name: 'Mini' }), 'kidsClothes');
  assert.equal(boutiqueRefineTemplate({ shop: 'clothes', second_hand: 'only', name: 'Archive' }), 'secondHand');
  assert.equal(boutiqueRefineTemplate({ shop: 'jewelry', name: 'Lyppens' }), 'jeweller');
  assert.equal(boutiqueRefineTemplate({ shop: 'sunglasses', name: 'Sun' }), 'opticien');
  assert.equal(boutiqueRefineTemplate({ shop: 'gift', name: 'Cadeau' }), 'stationery');
  assert.equal(boutiqueRefineTemplate({ shop: 'houseware', name: 'Dunya' }), 'homeShop');
  assert.equal(boutiqueRefineTemplate({ shop: 'tailor', name: 'Janan Fashion' }), 'tailor');

  // Curated Amsterdam names/brands on generic shop=clothes or name-only
  assert.equal(boutiqueRefineTemplate({ shop: 'clothes', name: 'Reinhard Frans' }), 'shoeShop');
  assert.equal(boutiqueRefineTemplate({ name: 'Schoenmakerij De Leeuw' }), 'locksmith');
  assert.equal(boutiqueRefineTemplate({ shop: 'clothes', name: 'Just2ndFashion' }), 'secondHand');
  assert.equal(boutiqueRefineTemplate({ shop: 'clothes', name: 'Love Stories' }), 'lingerie');
  assert.equal(boutiqueRefineTemplate({ shop: 'clothes', name: 'Gray Label' }), 'kidsClothes');
  assert.equal(boutiqueRefineTemplate({ shop: 'fashion_accessories', name: 'Longchamp' }), 'bags');
  assert.equal(boutiqueRefineTemplate({ shop: 'clothes', name: 'Lululemon' }), 'sportsShop');
  assert.equal(boutiqueRefineTemplate({ shop: 'clothes', name: 'Sarah Bridal' }), 'tailor');
  assert.equal(boutiqueRefineTemplate({ shop: 'fashion_accessories', name: 'Montblanc' }), 'jeweller');
  assert.equal(boutiqueRefineTemplate({ name: 'The Hempstory' }), 'smartshop');

  // Genuine clothing boutiques and owner-ruled leather-gear boutiques stay `boutique` (null)
  assert.equal(boutiqueRefineTemplate({ shop: 'clothes', name: 'Vera Mode' }), null);
  assert.equal(boutiqueRefineTemplate({ shop: 'clothes', name: 'Mister B' }), null);
  assert.equal(boutiqueRefineTemplate({ shop: 'clothes', name: 'ROB Amsterdam' }), null);
  assert.equal(boutiqueRefineTemplate({ shop: 'clothes', name: 'Gays & Gadgets' }), null);
  assert.equal(boutiqueRefineTemplate({ shop: 'clothes', name: 'Underground Fetish' }), null);

  // shoeShop routes cleanly through shopKinds2, Foursquare, Overture, and 3D interior archetype
  assert.equal(routeTags({ shop: 'shoes', name: 'Bally' }, { trades: true, kinds2: true }).template, 'shoeShop');
  assert.equal(refinedTemplateForFsq('Bally', ['Retail > Fashion Retail > Shoe Store']), 'shoeShop');
  assert.equal(archetypeFor('shoeShop', ''), 'shoes');
  const ovShoe = tagsForOvertureCategory('shoe_store', 'Bally');
  assert.ok(ovShoe);
  assert.equal(routeTags(ovShoe, { trades: true, kinds2: true }).template, 'shoeShop');
  const ovBag = tagsForOvertureCategory('handbag_store', 'Longchamp');
  assert.ok(ovBag);
  assert.equal(routeTags(ovBag, { trades: true, kinds2: true }).template, 'bags');
});

test('P1 #7: staged boutique-refine.json only outputs drawable non-boutique templates', () => {
  const stagedPath = new URL('../../data/retail-ground/boutique-refine.json', import.meta.url);
  assert.ok(fs.existsSync(stagedPath), 'boutique-refine.json staged');
  const staged = JSON.parse(fs.readFileSync(stagedPath, 'utf8')) as { counts: { boutiqueBefore: number; boutiqueAfter: number; refined: number }; refine: Record<string, string> };
  const known = new Set<string>(RETAIL_TEMPLATES);
  assert.ok(staged.counts.refined >= 300, `expected >= 300 refined boutiques, got ${staged.counts.refined}`);
  assert.equal(staged.counts.boutiqueBefore - staged.counts.refined, staged.counts.boutiqueAfter);
  for (const [pand, tpl] of Object.entries(staged.refine)) {
    assert.ok(known.has(tpl), `${pand}: unknown template ${tpl}`);
    assert.notEqual(tpl, 'boutique', `${pand}: must not refine boutique -> boutique`);
    assert.ok(!/^fam/.test(tpl), `${pand}: must not refine into family template ${tpl}`);
  }
});
