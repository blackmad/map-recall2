// Cuisine-specific restaurant storefronts & generic storefront upgrades (`?shopKinds2`, `?shopUpgrades`).
import test from 'node:test';
import assert from 'node:assert/strict';
import { CUISINE_TEMPLATES, cuisineTemplateForTags, refinedTemplateForTags } from './shopKinds2.js';
import { INDIE_LOOKS } from './retailIndependents.js';
import { TEMPLATE_FAMILY } from './shopCategoryTable.js';
import { roomFamily2 } from './look/shopRoomAtlas.js';
import { archetypeFor, buildInteriorRecord, meshCount, roomThemeFor } from './shopProps/archetypes/index.js';
import { cafeBench, planterBox, PROP_COST } from './shopProps/props.js';
import { outsideProps, shopPropsFor } from './shopProps/layout.js';
import { retailFrontTris, type RetailFrontInput } from './retailFront.js';

const wall = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: 1 };

test('cuisine classifier routes Amsterdam OSM cuisines and leaves doner/toko/frites/pancake untouched', () => {
  assert.equal(cuisineTemplateForTags({ amenity: 'restaurant', cuisine: 'italian', name: 'Pane e Vino' }), 'pizzeria');
  assert.equal(cuisineTemplateForTags({ amenity: 'fast_food', cuisine: 'pizza', name: 'Palinuro' }), 'pizzeria');
  assert.equal(cuisineTemplateForTags({ amenity: 'restaurant', cuisine: 'japanese;ramen', name: 'Takeya' }), 'japanese');
  assert.equal(cuisineTemplateForTags({ amenity: 'restaurant', cuisine: 'chinese', name: 'New King' }), 'asian');
  assert.equal(cuisineTemplateForTags({ amenity: 'restaurant', cuisine: 'indian', name: 'Indian Hut' }), 'indian');
  assert.equal(cuisineTemplateForTags({ amenity: 'restaurant', cuisine: 'argentinian', name: 'Buenos Aires' }), 'steakhouse');
  assert.equal(cuisineTemplateForTags({ amenity: 'restaurant', cuisine: 'mexican', name: 'Los Pilones' }), 'mexican');
  // Dedicated templates keep their rows
  assert.equal(cuisineTemplateForTags({ amenity: 'fast_food', cuisine: 'kebab', name: 'Döner King' }), null);
  assert.equal(cuisineTemplateForTags({ amenity: 'restaurant', cuisine: 'indonesian', name: 'Toko Dun Yong' }), null);
  assert.equal(cuisineTemplateForTags({ amenity: 'fast_food', cuisine: 'friture', name: 'Vleminckx' }), null);
  assert.equal(cuisineTemplateForTags({ amenity: 'restaurant', cuisine: 'pancake', name: 'Pancakes Amsterdam' }), null);
  // refinedTemplateForTags delegates cleanly
  assert.equal(refinedTemplateForTags({ amenity: 'restaurant', cuisine: 'sushi', name: 'Tanuki' }), 'japanese');
});

test('all 6 cuisine templates have dining goods, horeca family, diningRoom parallax, and 3D interior recipes', () => {
  for (const tpl of CUISINE_TEMPLATES) {
    assert.equal(INDIE_LOOKS[tpl].goods, 'dining', `${tpl} keeps dining goods`);
    assert.equal(TEMPLATE_FAMILY[tpl], 'horeca', `${tpl} belongs to horeca family`);
    assert.equal(roomFamily2(tpl), 'diningRoom', `${tpl} maps to diningRoom parallax`);
    const arch = archetypeFor(tpl);
    assert.equal(arch, tpl, `${tpl} resolves to its own archetype`);
    for (let v = 0; v < 4; v++) {
      const theme = roomThemeFor(arch, v);
      assert.ok(theme.wall > 0 && theme.frame > 0, `${tpl} v=${v} has a valid room theme`);
      const rec = buildInteriorRecord(arch, 1.8, 0, 2.7, { name: tpl.toUpperCase() }, v);
      assert.ok(meshCount(rec) >= 12, `${tpl} v=${v} builds rich 3D interior (${meshCount(rec)} meshes)`);
    }
  }
});

test('new generic pavement props match PROP_COST and respect pavement depth', () => {
  assert.equal(cafeBench().length, PROP_COST.cafeBench);
  assert.equal(planterBox().length, PROP_COST.planterBox);
  const g = globalThis as { __canalRecallShopUpgrades?: boolean };
  try {
    g.__canalRecallShopUpgrades = true;
    const spec = shopPropsFor('eatery');
    assert.ok(spec?.outside && spec.outside.length > 0, 'eatery gets outside upgrade props');
    const wide = outsideProps(spec!, [[0.2, 4.8]], 'pand-eatery', 2.0);
    assert.ok(wide.length > 0, 'wide pavement places bench/planters');
    const narrow = outsideProps(spec!, [[0.2, 4.8]], 'pand-eatery', 0.8);
    assert.equal(narrow.length, 0, 'narrow pavement (<1.0 m) stays clear');
    g.__canalRecallShopUpgrades = false;
    const offSpec = shopPropsFor('eatery');
    assert.equal(offSpec?.outside, undefined, 'shopUpgrades=0 omits outside upgrade props');
  } finally {
    delete g.__canalRecallShopUpgrades;
  }
});

test('shopUpgrades adds menukast, sconces, noren/frosted dressing in near mode and stays off in far mode or flag=0', () => {
  const g = globalThis as { __canalRecallShopUpgrades?: boolean };
  const make = (template: RetailFrontInput['template'], far = false): RetailFrontInput => ({
    template,
    word: 'TEST',
    seed: 'pand-upgrade-test',
    far,
    pavementM: 2.0,
  });
  try {
    g.__canalRecallShopUpgrades = false;
    const jpOff = retailFrontTris(make('japanese'), wall, 0, 6, 0, 3.6);
    const offOffice = retailFrontTris(make('office'), wall, 0, 6, 0, 3.6);
    g.__canalRecallShopUpgrades = true;
    const jpOn = retailFrontTris(make('japanese'), wall, 0, 6, 0, 3.6);
    const onOffice = retailFrontTris(make('office'), wall, 0, 6, 0, 3.6);
    const jpFar = retailFrontTris(make('japanese', true), wall, 0, 6, 0, 3.6);
    assert.ok(jpOn.length > jpOff.length, `japanese near front adds menukast/sconces/noren/planters (${jpOn.length} > ${jpOff.length})`);
    assert.ok(onOffice.length > offOffice.length, `office near front adds frosted privacy band (${onOffice.length} > ${offOffice.length})`);
    // Lit cream menukast panel appears on japanese front when upgrades are on
    assert.ok(jpOn.some(t => t.lit && t.hex === '#f4ebd8'), 'lit menukast menu sheet present');
    // Far LOD skips menukast, sconces, noren, and pavement props
    assert.ok(!jpFar.some(t => t.hex === '#f4ebd8'), 'far LOD skips menukast');
  } finally {
    delete g.__canalRecallShopUpgrades;
  }
});
