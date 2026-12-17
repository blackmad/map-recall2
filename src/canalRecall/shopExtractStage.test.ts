// Lane shopdata-20261217: shopExtractStage.ts join rules, and every shop of the 12-17 triage's lane 2 pinned on the
// stage built from the committed inputs (shopExtractPins.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { joinedWord, nameMatch, restoreStaleness, stageShopExtract, rowWord, tenantTags, type FsqFile, type BagUnits, type MissingTenant, type StaleMaps } from './shopExtractStage.js';
import { NOTE_PINS } from './shopExtractPins.js';
import { refinedTemplateForFsq, refinedTemplateForTags, studioTradeForTags } from './shopKinds2.js';
import { templateForTags } from './retailTemplates.js';
import type { ShopTemplateExtract } from './shopfronts.js';

test('joinedWord: a possessive or stylised lone S joins its word, an elided l\' goes, other words stay', () => {
  assert.equal(joinedWord('RAM S ROTI WEST'), 'RAMS ROTI WEST');
  assert.equal(joinedWord('BALANZ S'), 'BALANZS');
  assert.equal(joinedWord('FAT PHILL S'), 'FAT PHILLS');
  assert.equal(joinedWord('L ENCADREUR'), 'ENCADREUR');
  assert.equal(joinedWord('S CHOCOLATE'), 'S CHOCOLATE');
  assert.equal(joinedWord('@domino-s'), '@domino-s');
  assert.equal(joinedWord('JPH WOMEN KIDS'), 'JPH WOMEN KIDS');
});

test('nameMatch: the loose match only close by; a chain renamed since Foursquare saw it', () => {
  assert.equal(nameMatch('ORCHIDEE BEAUTY CARE', 'CORE 40', 30), false);
  assert.equal(nameMatch('BALANZ S', 'Balanzs', 12), true);
  assert.equal(nameMatch('EKOPLAZA', 'Marqt', 14), true);
  assert.equal(nameMatch('SNACKCORNER', 'Marqt', 14), false);
});

test('studio trades from tags and from Foursquare categories', () => {
  assert.equal(studioTradeForTags({ name: 'Freitag Store', shop: 'bag' }), 'bags');
  assert.equal(studioTradeForTags({ name: 'Nortvi', shop: 'clothes' }), 'bags');
  assert.equal(studioTradeForTags({ name: 'Delight Yoga', leisure: 'fitness_centre' }), 'yoga');
  assert.equal(studioTradeForTags({ name: 'Basic-Fit', leisure: 'fitness_centre' }), null);
  assert.equal(studioTradeForTags({ name: 'Yoga Café', amenity: 'cafe' }), null);
  assert.equal(studioTradeForTags({ name: 'Harman Tapijt & Vinyl', shop: 'carpet' }), 'carpet');
  assert.equal(studioTradeForTags({ name: 'Wollepop', shop: 'clothes', clothes: 'children' }), 'kidsClothes');
  assert.equal(refinedTemplateForTags({ name: 'Simit Paleis', amenity: 'restaurant', cuisine: 'turkish' }), 'turkishBakery');
  assert.equal(templateForTags({ name: 'Simit Paleis', amenity: 'restaurant', cuisine: 'turkish' }), 'turkishBakery');
  assert.equal(templateForTags({ name: 'Pide Dünyası', amenity: 'restaurant', cuisine: 'turkish' }), 'doner');
  assert.equal(refinedTemplateForFsq('Nortvi', ['Retail > Luggage Store']), 'bags');
  assert.equal(refinedTemplateForFsq('Balanzs', ['Sports and Recreation > Gym and Studio > Pilates Studio']), 'yoga');
  assert.equal(refinedTemplateForFsq('Harman Tapijt', ['Retail > Furniture and Home Store > Carpet Store']), 'carpet');
  assert.equal(refinedTemplateForFsq('Wollepop', ["Retail > Fashion Retail > Children's Clothing Store"]), 'kidsClothes');
  assert.equal(refinedTemplateForFsq('Basic-Fit', ['Sports and Recreation > Gym and Studio > Gym']), null);
});

test('tenantTags: Foursquare paths, OSM key=value and licence categories; a canteen keeps no front', () => {
  assert.deepEqual(tenantTags('Jantje van Galen', 'Café'), { amenity: 'bar', name: 'Jantje van Galen' });
  assert.deepEqual(tenantTags('Dirk', 'shop=supermarket'), { shop: 'supermarket', name: 'Dirk' });
  assert.equal(tenantTags('Kantine X', 'Kantine'), null);
});

test('restoreStaleness keeps only pands with a row, and their tiers', () => {
  const ext = { version: 1, templates: ['florist'], buildings: { a: [0, 4.87, 52.37, 'X'], b: [0, 4.87, 52.37, 'Y'] } } as unknown as ShopTemplateExtract;
  const r = restoreStaleness(ext, { stale: { a: ['deli', 4.87, 52.37, 'NEW'], gone: ['deli', 4.87, 52.37, 'OLD'] }, staleSure: ['a', 'gone'], gapSure: [] });
  assert.deepEqual(r, { stale: 1, staleSure: 1, gapSure: 0, noRow: 1 });
  assert.deepEqual(ext.staleSure, ['a']);
});

const R = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8'));
const fsqFile = fs.readdirSync('data/retail-ground').filter(f => /^fsq-places-amsterdam-\d+\.json$/.test(f)).sort().pop()!;

test('the triage\'s reported shops on the stage built from the committed inputs (named regressions)', () => {
  const published = R('public/data/extracts/amsterdam/shop-templates.json') as ShopTemplateExtract;
  const { ext } = stageShopExtract(published, {
    staleness: R('data/retail-ground/staleness.json') as StaleMaps,
    fsq: R(`data/retail-ground/${fsqFile}`) as FsqFile,
    bag: R('data/retail-ground/bag-units.json') as BagUnits,
    missing: (R('data/retail-ground/unit-tenants.json') as { missing: MissingTenant[] }).missing,
  });
  const drawn = (p: string) => { const r = ext.buildings[p]; return r ? ext.refine?.[p] ?? ext.trade?.[p] ?? ext.templates[r[0]] : undefined; };
  for (const pin of NOTE_PINS) {
    const at = `${pin.note} ${pin.place}`;
    const e = pin.expect;
    if (e.noRow) { assert.equal(ext.buildings[pin.pand], undefined, at); continue; }
    assert.ok(ext.buildings[pin.pand], `${at}: a row`);
    if (e.template) assert.equal(drawn(pin.pand), e.template, at);
    if (e.word) assert.equal(rowWord(ext, pin.pand), e.word, at);
    if (e.unitWord) assert.ok((ext.units?.[pin.pand] ?? []).some(u => u[5] === e.unitWord), `${at}: unit ${e.unitWord}`);
    if (e.successor) {
      const s = ext.stale?.[pin.pand];
      assert.deepEqual(s && [s[0], s[3]], e.successor, at);
      assert.ok(ext.staleSure?.includes(pin.pand) || ext.gapSure?.includes(pin.pand), `${at}: in the default tier`);
    }
  }
  // The extract the notes were filed on carried no staleness maps (the class behind four notes): the stage does.
  assert.ok(Object.keys(ext.stale ?? {}).length > 300);
});
