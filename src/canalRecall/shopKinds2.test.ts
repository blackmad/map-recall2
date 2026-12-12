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
  const g = globalThis as { __canalRecallQueerFlags?: boolean; __canalRecallFlagCloth?: boolean };
  g.__canalRecallQueerFlags = false;
  assert.equal(shopPropsFor('queerBar'), undefined);
  g.__canalRecallQueerFlags = true;
  assert.equal(shopPropsFor('queerBar'), QUEER_BAR_PROPS);
  delete g.__canalRecallQueerFlags;
  // flagCloth (default on since 12-12, shopProps/flags.ts) draws the flag as a pole and a hanging cloth; that path is
  // pinned in flags/flagCloth.test.ts (515fd246). This pins the board the flag draws with it off.
  g.__canalRecallFlagCloth = false;
  try {
    const tris = outsideProps(QUEER_BAR_PROPS, [[0, 5]], 'pamela');
    assert.equal(tris.length, 26);
    const ps = tris.flatMap(t => t.p);
    assert.ok(Math.min(...ps.map(p => p[2])) > 2.7 && Math.max(...ps.map(p => p[1])) < 1.4, 'flag above the door, within 1.4 m of the wall');
    assert.equal(new Set(tris.map(t => t.hex)).size, 7);
  } finally { delete g.__canalRecallFlagCloth; }
});

test('Pamela: the brownBar front (held, but drawn once its real look was accepted) becomes the queerBar front with the flag', async () => {
  const { setShopTemplates, decorateShopfront } = await import('./shopfronts.js');
  const { meshBuildingFor } = await import('./threeBuildingFeatures.js');
  const id = 'NL.IMBAG.Pand.0363100012163045';
  setShopTemplates({ version: 1, templates: ['brownBar'], buildings: { [id]: [0, 4.871893, 52.36597, 'PAMELA'] }, refine: { [id]: 'queerBar' } } as never);
  const ring = [[4.8718, 52.3659], [4.8719, 52.3659], [4.8719, 52.36598], [4.8718, 52.36598], [4.8718, 52.3659]];
  const f = { type: 'Feature', properties: { id, height: 14, minHeight: 0, shopKind: 'shopBar' }, geometry: { type: 'Polygon', coordinates: [ring] } };
  const g = globalThis as { __canalRecallShopKinds2?: boolean };
  try {
    g.__canalRecallShopKinds2 = false;
    const off = decorateShopfront(f as never) as { properties: { shopTemplate?: unknown[] } };
    assert.equal(off.properties.shopTemplate?.[0], 'brownBar');
    assert.equal(meshBuildingFor(off as never, 'photo')?.retailFront?.template, 'brownBar');
    g.__canalRecallShopKinds2 = true;
    const on = decorateShopfront(f as never) as { properties: { shopTemplate?: unknown[] } };
    assert.equal(on.properties.shopTemplate?.[0], 'queerBar');
    assert.equal(meshBuildingFor(on as never, 'photo')?.retailFront?.template, 'queerBar');
  } finally { delete g.__canalRecallShopKinds2; setShopTemplates(null); }
});

test('a refined kind is never emptier than the template it replaces: appliance keeps the electronics goods, queerBar the brown-bar goods', async () => {
  const { INDIE_LOOKS } = await import('./retailIndependents.js');
  assert.equal(INDIE_LOOKS.appliance.goods, INDIE_LOOKS.electronics.goods);
  assert.equal(INDIE_LOOKS.queerBar.goods, 'brownBar');
});

test('flags: shopKinds2, queerFlags and shop3dInteriors on by default; =0 (or the global set false) turns each off', async () => {
  const { shop3dInteriorsOn, queerFlagsOn } = await import('./shopProps/flags.js');
  const { shopKinds2On } = await import('./shopKinds2.js');
  const g = globalThis as Record<string, unknown>;
  for (const k of ['__canalRecallShopKinds2', '__canalRecallShop3dInteriors', '__canalRecallQueerFlags']) delete g[k];
  if (!['SHOP_KINDS2', 'SHOP_3D_INTERIORS', 'QUEER_FLAGS'].some(k => process.env[k] === '0')) {
    assert.equal(shopKinds2On(), true); assert.equal(queerFlagsOn(), true); assert.equal(shop3dInteriorsOn(), true);
  }
  try {
    g.__canalRecallShopKinds2 = false; g.__canalRecallShop3dInteriors = false; g.__canalRecallQueerFlags = false;
    assert.equal(shopKinds2On(), false); assert.equal(shop3dInteriorsOn(), false); assert.equal(queerFlagsOn(), false);
  } finally { for (const k of ['__canalRecallShopKinds2', '__canalRecallShop3dInteriors', '__canalRecallQueerFlags']) delete g[k]; }
});
