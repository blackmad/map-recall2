import test from 'node:test';
import assert from 'node:assert/strict';
import { cafeNotBar, fullSignWord, snackNotTakeaway, tradeTemplateForTags, tradedTemplate } from './shopTrades.ts';
import { routeTags, TEMPLATE_FAMILY } from './shopCategoryTable.ts';
import { decorateShopTemplate, setShopTemplates } from './shopfronts.ts';
import { RETAIL_TEMPLATES, TEMPLATE_LOOKS, boardWord } from './retailTemplates.ts';
import { roomFamilyForTemplate } from './look/shopRoomAtlas.ts';

// Regression poses: David's 12-11 evening notes (feedback queue ids), each a named shop.
test('full sign word: the name a 14-character cut lost, and the own name over a fixed word', () => {
  assert.equal(fullSignWord('Lunchroom Wilhelmina'), 'LUNCHROOM WILHELMINA'); // f0863d66, Eerste Helmersstraat 83-A
  assert.equal(fullSignWord('Miuz Gelato Artigianale'), 'MIUZ'); // 251aa6a2, Overtoom 117
  assert.equal(fullSignWord('Laset Beauty Lab'), 'LASET BEAUTY LAB'); // 75b74aca's neighbour, Bilderdijkstraat
  assert.equal(fullSignWord('Kings of Indigo'), 'KINGS OF INDIGO');
  // A name that would be cut mid-phrase keeps the staged word ('' to the caller).
  assert.equal(fullSignWord('Eigentijds Wonen Jan van der Heijden'), '');
  assert.equal(fullSignWord('Eetcafé Lotgenoten'), 'LOTGENOTEN');
});

test('trades: tattoo by name, locksmith, the census families', () => {
  assert.equal(tradeTemplateForTags({ shop: 'yes', name: 'Dasha Tattoo Supplies' }), 'tattoo'); // 17eb7ad2, Bilderdijkstraat 215
  assert.equal(tradeTemplateForTags({ craft: 'key_cutter', name: 'Sleutelkluis' }), 'locksmith'); // 10bafcd5, Kinkerstraat 65
  assert.equal(tradeTemplateForTags({ shop: 'locksmith', name: 'De Sleutelspecialist' }), 'locksmith');
  assert.equal(tradeTemplateForTags({ office: 'estate_agent', name: 'Makelaardij X' }), 'estateAgent');
  assert.equal(tradeTemplateForTags({ shop: 'ticket', name: 'Tours & Tickets' }), 'travelAgency');
  assert.equal(tradeTemplateForTags({ shop: 'car_repair', name: 'Garage West' }), 'garage');
  assert.equal(tradeTemplateForTags({ healthcare: 'physiotherapist', name: 'Fysio Beter' }), 'practice');
  assert.equal(tradeTemplateForTags({ office: 'lawyer', name: 'Advocaten' }), 'office');
  assert.equal(tradeTemplateForTags({ shop: 'clothes', name: 'Reshare Store' }), null);
  assert.equal(tradeTemplateForTags({ shop: 'vacant' }), null);
});

test('registers: a lunchroom licence is a café, the drinking café stays a brown bar; a snack place is a snack bar', () => {
  // 932fe565: un.common, OSM amenity=bar; the register: Alcoholvrij / Lunchroom at Eerste Constantijn Huygensstraat 86-H.
  assert.equal(cafeNotBar({ category: 'Alcoholvrij', spec: 'Lunchroom' }, undefined), true);
  assert.equal(cafeNotBar({ category: 'Café', spec: 'Café' }, ['Dining and Drinking > Cafe, Coffee, and Tea House > Coffee Shop']), false);
  assert.equal(cafeNotBar(undefined, ['Dining and Drinking > Cafe, Coffee, and Tea House > Coffee Shop']), true);
  // FSQ's plain Café is as often a brown café: not enough on its own.
  assert.equal(cafeNotBar(undefined, ['Dining and Drinking > Cafe, Coffee, and Tea House > Café']), false);
  assert.equal(cafeNotBar(undefined, ['Dining and Drinking > Cafe, Coffee, and Tea House > Coffee Shop', 'Dining and Drinking > Bar']), false);
  // b1f7563f: Snackbar Constantijn, FSQ Snack Place.
  assert.equal(snackNotTakeaway(undefined, ['Dining and Drinking > Snack Place']), true);
  assert.equal(snackNotTakeaway({ category: 'Fastfood', spec: 'Afhaalrestaurant' }, undefined), false);
});

test('every trade template has a look, a family and a room; the flag off keeps the published template', () => {
  for (const t of ['locksmith', 'estateAgent', 'travelAgency', 'garage', 'copyShop', 'erotic', 'office', 'practice'] as const) {
    assert.ok((RETAIL_TEMPLATES as readonly string[]).includes(t), t);
    assert.ok(TEMPLATE_LOOKS[t]?.fascia, t);
    assert.notEqual(TEMPLATE_FAMILY[t], 'generic', t);
    assert.ok(roomFamilyForTemplate(t), t);
  }
  assert.equal(tradedTemplate('famServices', 'locksmith', false), 'famServices');
  assert.equal(tradedTemplate('famServices', 'locksmith', true), 'locksmith');
  assert.equal(routeTags({ craft: 'key_cutter', name: 'Sleutelkluis' }, { trades: true }).template, 'locksmith');
  assert.equal(routeTags({ craft: 'key_cutter', name: 'Sleutelkluis' }, { trades: false }).fellThrough, true);
  assert.equal(routeTags({ amenity: 'bench' }).fellThrough, false);
});

test('decorate: trade and full word stamp with the flag, byte-identical without', () => {
  const g = globalThis as { __canalRecallShopTrades?: boolean };
  const id = 'NL.IMBAG.Pand.1', id2 = 'NL.IMBAG.Pand.2';
  const ext = { version: 1 as const, templates: ['famServices', 'gelato', 'coffeeBar'], buildings: { [id]: [0, 4.87, 52.36, 'SLEUTELKLUIS'] as [number, number, number, string], [id2]: [1, 4.874, 52.362] as [number, number, number] }, trade: { [id]: 'locksmith' }, names: { [id2]: 'MIUZ' } };
  setShopTemplates(ext);
  const f = (pid: string, stamp?: unknown) => ({ type: 'Feature' as const, geometry: null, properties: { id: pid, ...(stamp ? { shopTemplate: stamp } : {}) } });
  try {
    g.__canalRecallShopTrades = false;
    assert.deepEqual(decorateShopTemplate(f(id)).properties.shopTemplate, ['famServices', 4.87, 52.36, 'SLEUTELKLUIS']);
    assert.deepEqual(decorateShopTemplate(f(id2)).properties.shopTemplate, ['gelato', 4.874, 52.362]);
    g.__canalRecallShopTrades = true;
    assert.deepEqual(decorateShopTemplate(f(id)).properties.shopTemplate, ['locksmith', 4.87, 52.36, 'SLEUTELKLUIS']);
    const miuz = decorateShopTemplate(f(id2)).properties as Record<string, unknown>;
    assert.deepEqual(miuz.shopTemplate, ['gelato', 4.874, 52.362, 'MIUZ']);
    assert.equal(miuz.shopOwnWord, 1);
    // A baked cell's stamp is overridden too.
    assert.deepEqual(decorateShopTemplate(f(id, ['famServices', 4.87, 52.36, 'SLEUTELKLUIS'])).properties.shopTemplate, ['locksmith', 4.87, 52.36, 'SLEUTELKLUIS']);
    assert.equal(boardWord(TEMPLATE_LOOKS.gelato, 'MIUZ', true), 'MIUZ');
  } finally { delete g.__canalRecallShopTrades; setShopTemplates(null); }
});

test('leather and fetish-gear boutiques (note 34985fbc): Mister B and ROB take the boutique front, sex shops stay erotic', () => {
  assert.equal(tradeTemplateForTags({ shop: 'erotic', name: 'Mister B' }), 'boutique');
  assert.equal(tradeTemplateForTags({ shop: 'erotic', name: 'ROB' }), 'boutique');
  assert.equal(tradeTemplateForTags({ shop: 'adult', name: 'Mister B Amsterdam' }), 'boutique');
  assert.equal(tradeTemplateForTags({ shop: 'erotic', name: 'Robbie Sexshop' }), 'erotic');
  assert.equal(tradeTemplateForTags({ shop: 'erotic', name: 'Condomerie' }), 'erotic');
});

test('store backlog 2026-12-21: family rows routed by their sign name (casinos, daycares, banks, shoe repair)', async () => {
  const { familyTradeForName } = await import('./shopTrades.ts');
  assert.equal(familyTradeForName('famHoreca', 'FLASH CASINO'), 'casino');
  assert.equal(familyTradeForName('famHoreca', 'Lucky Jack'), 'casino');
  assert.equal(familyTradeForName('famHoreca', 'CASA ROSSO'), 'erotic');
  assert.equal(familyTradeForName('famServices', 'PARTOU'), 'daycare');
  assert.equal(familyTradeForName('famServices', 'FIER BSO'), 'daycare');
  assert.equal(familyTradeForName('famServices', 'DR SHOE'), 'locksmith');
  assert.equal(familyTradeForName('famServices', 'RABOBANK'), 'office');
  assert.equal(familyTradeForName('famServices', 'SHURGARD SELF STORAGE'), 'office');
  // Not a family row, or a name no rule reads: left alone ("ING" is a word, not a suffix).
  assert.equal(familyTradeForName('boutique', 'FLASH CASINO'), null);
  assert.equal(familyTradeForName('famServices', 'KLEINLAB'), null);
  assert.equal(familyTradeForName('famServices', 'SCHIPPER KOZIJNEN'), null);
});
