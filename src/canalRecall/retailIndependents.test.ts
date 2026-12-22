// Lane retail-categories-20261128: independents' shopfront templates (retailIndependents.ts). The classifier, the flag,
// the acceptance gate, and byte-identity off: a pand staged with an independents' template draws exactly as an unstaged
// pand when `?retailIndie=0`.
//   node --import tsx --test src/canalRecall/retailIndependents.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { INDIE_ACCEPTED, INDIE_BREAKOUT_TEMPLATES, INDIE_LOOKS, INDIE_TEMPLATES, indieDrawn, indieTemplateForTags, retailIndieEnabled } from './retailIndependents.js';
import { REAL_ONLY_TEMPLATES, RETAIL_TEMPLATES, TEMPLATE_LOOKS, realAccepted, templateForTags } from './retailTemplates.js';
import { GOODS_KINDS, GOODS_KINDS_2 } from './retailGoods.js';
import { ORIGIN, meshBuildingFor, type Feature } from './threeBuildingFeatures.js';

// Round 1's expectations, with round 2 (retailIndie2.ts, lane retail-r2-20261129) off; retailR2.test.ts covers round 2.
const g = globalThis as { __canalRecallRetailIndie?: boolean; __canalRecallRetailIndie2?: boolean };
const withIndie = <T>(on: boolean, f: () => T): T => { g.__canalRecallRetailIndie = on; g.__canalRecallRetailIndie2 = false; try { return f(); } finally { delete g.__canalRecallRetailIndie; delete g.__canalRecallRetailIndie2; } };

test('flag: on by default, URL beats env', () => {
  assert.equal(retailIndieEnabled(null, null), true);
  assert.equal(retailIndieEnabled('?retailIndie=0', '1'), false);
  assert.equal(retailIndieEnabled('', '0'), false);
});

test('the independents: OSM categories the census found without a template (high-street census 2026-11-28)', () => {
  const cases: Array<[Record<string, string>, string | null]> = [
    [{ amenity: 'restaurant', name: 'Pastai' }, 'eatery'], // Jan Pieter Heijestraat
    [{ amenity: 'restaurant', name: 'Chinees restaurant Jumbo' }, 'eatery'], // a chain's name on a restaurant is not its front
    [{ amenity: 'fast_food', name: 'Don Burrito' }, 'takeaway'],
    [{ amenity: 'cafe', name: 'Five Ways Coffee' }, 'coffeeBar'],
    [{ shop: 'clothes', name: 'Pior' }, 'boutique'],
    [{ shop: 'shoes', name: 'Paul Warmer' }, 'boutique'],
    [{ shop: 'bag', name: 'Mono' }, 'boutique'],
    [{ shop: 'beauty', name: 'De ijdeltuit' }, 'beautySalon'],
    [{ shop: 'beauty', beauty: 'nails', name: 'Sabrinails' }, 'beautySalon'],
    [{ shop: 'massage', name: 'Himalaya' }, 'beautySalon'],
    [{ shop: 'convenience', name: 'Bonsoir' }, 'minimarket'],
    [{ shop: 'supermarket', name: 'Hong Kong Superstore' }, 'minimarket'],
    // Every earlier rule keeps its businesses.
    [{ amenity: 'cafe', name: 'Café Brel' }, 'brownBar'],
    [{ amenity: 'fast_food', cuisine: 'kebab', name: 'Durum Doner Center' }, 'doner'],
    [{ amenity: 'restaurant', name: 'Toko Restu' }, 'toko'],
    [{ amenity: 'restaurant', cuisine: 'pancake' }, 'pancake'],
    [{ amenity: 'fast_food', name: 'Snackbar Babo' }, 'snackbar'],
    [{ shop: 'convenience', name: 'Groente en fruit Sener' }, 'greengrocer'],
    [{ shop: 'supermarket', brand: 'Albert Heijn', 'brand:wikidata': 'Q1653985', name: 'Albert Heijn' }, 'ah'],
    [{ shop: 'jewelry', name: 'Gems by Shy' }, null], // round 2's (retailR2.test.ts)
    [{ shop: 'hairdresser', name: 'Tony Hairstyling' }, 'hairdresser'],
  ];
  withIndie(true, () => { for (const [tags, want] of cases) assert.equal(templateForTags(tags), want, JSON.stringify(tags)); });
  withIndie(false, () => {
    for (const [tags] of cases) assert.equal(indieTemplateForTags(tags), null);
    assert.equal(templateForTags({ amenity: 'restaurant', name: 'Pastai' }), null);
    assert.equal(templateForTags({ amenity: 'cafe', name: 'Café Brel' }), 'brownBar');
  });
});

test('templates: appended after every earlier one (indices unchanged), real-only, each with a look and an existing goods cell', () => {
  const at = RETAIL_TEMPLATES.indexOf('snackbar');
  // Lane r25-d appended 'vacant' (the OSM-vacant front, shopSpan.ts fill) after them.
  assert.deepEqual(RETAIL_TEMPLATES.slice(at + 1, at + 1 + INDIE_TEMPLATES.length), [...INDIE_TEMPLATES]);
  assert.deepEqual(RETAIL_TEMPLATES.slice(at + 1 + INDIE_TEMPLATES.length), ['vacant', ...INDIE_BREAKOUT_TEMPLATES]);
  for (const t of [...INDIE_TEMPLATES, ...INDIE_BREAKOUT_TEMPLATES]) {
    assert.ok(REAL_ONLY_TEMPLATES.includes(t), t);
    // Lane r25-c: the services and health families (and service/health breakouts) show the pand's own shop glass (no goods cell); lane shop-interiors: so do the refined kinds (their room is the read).
    // Lane shop-tenant-data (shopTrades.ts): agents, offices, practices, garages, copy and erotic shops show their glass or room too.
    if (t === 'famServices' || t === 'famHealth' || t === 'tailor' || t === 'fitness' || t === 'dentalClinic' || t === 'veterinary' || t === 'lighting'
      // Pass 3 Lane K (afbe03178, 2026-12-14): the daycare archetype shows its shelves behind glass, no goods cell.
      // Store backlog 2026-12-21: a casino's glass is blacked out; its room (slot machines) is the read.
      || ['estateAgent', 'travelAgency', 'garage', 'copyShop', 'erotic', 'office', 'practice', 'daycare', 'casino'].includes(t)) assert.equal(INDIE_LOOKS[t].goods, undefined, t);
    else assert.ok([...GOODS_KINDS, ...GOODS_KINDS_2].includes(INDIE_LOOKS[t].goods as never), `${t}: goods ${INDIE_LOOKS[t].goods}`);
    assert.equal(TEMPLATE_LOOKS[t].word, 'name');
  }
});

test('acceptance: an independents template is drawn only when accepted and the flag is on', () => {
  for (const t of INDIE_TEMPLATES) {
    withIndie(true, () => { assert.equal(indieDrawn(t), INDIE_ACCEPTED.has(t)); assert.equal(realAccepted(t), INDIE_ACCEPTED.has(t)); });
    withIndie(false, () => { assert.equal(indieDrawn(t), false); assert.equal(realAccepted(t), false); });
  }
  withIndie(false, () => assert.equal(realAccepted('doner'), true, 'earlier acceptances are not the flag\'s'));
});

const KX = 111_320 * Math.cos(ORIGIN.lat * Math.PI / 180), KY = 110_540;
const box = (x: number, y: number, w: number, d: number): number[][] => [[x, y], [x + w, y], [x + w, y + d], [x, y + d], [x, y]].map(([a, b]) => [ORIGIN.lng + a / KX, ORIGIN.lat + b / KY]);
const shop = (extra: Record<string, unknown>): Feature => ({ type: 'Feature', properties: { id: 'NL.IMBAG.Pand.0363100012160962', height: 14, minHeight: 0, shopKind: 'shopCafe', ...extra }, geometry: { type: 'Polygon', coordinates: [box(0, 0, 7, 12)] } } as Feature);

test('byte-identical off: a staged independents front draws as the unstaged pand with ?retailIndie=0', () => {
  for (const t of INDIE_TEMPLATES) {
    const stamp = { shopTemplate: [t, ORIGIN.lng + 3.5 / KX, ORIGIN.lat, 'PASTAI'] };
    const off = withIndie(false, () => JSON.stringify(meshBuildingFor(shop(stamp), 'photo')));
    const plain = withIndie(false, () => JSON.stringify(meshBuildingFor(shop({}), 'photo')));
    assert.equal(off, plain, `${t}: off differs from unstaged`);
    // And with it on, an accepted one draws its template front.
    const on = withIndie(true, () => meshBuildingFor(shop(stamp), 'photo'));
    if (INDIE_ACCEPTED.has(t)) assert.equal(on?.retailFront?.template, t, `${t}: on draws the template`);
    else assert.equal(JSON.stringify(on), plain);
  }
});
