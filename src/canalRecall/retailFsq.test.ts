// Lane r25-a-fsq-20261129: Foursquare OS Places as the lowest-precedence shopfront source (retailFsq.ts). The flag, the
// category mapping, the freshness rule, and byte-identity off: a pand only FSQ filled draws exactly as the same pand
// in an extract without that row when `?retailFsq=0`.
//   node --import tsx --test src/canalRecall/retailFsq.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FSQ_FRESH_FROM, FSQ_TAGS, fsqFresh, fsqRule, fsqTags, retailFsqEnabled } from './retailFsq.js';
import { templateForTags } from './retailTemplates.js';
import { decorateShopTemplate, setShopTemplates, type ShopTemplateExtract } from './shopfronts.js';
import { ORIGIN, meshBuildingFor, type Feature } from './threeBuildingFeatures.js';

const g = globalThis as { __canalRecallRetailFsq?: boolean };
const withFsq = <T>(on: boolean, f: () => T): T => { g.__canalRecallRetailFsq = on; try { return f(); } finally { delete g.__canalRecallRetailFsq; } };

test('flag: on by default, URL beats env', () => {
  assert.equal(retailFsqEnabled(null, null), true);
  assert.equal(retailFsqEnabled('?retailFsq=0', '1'), false);
  assert.equal(retailFsqEnabled('?a=1&retailFsq=1', '0'), true);
  assert.equal(retailFsqEnabled('', '0'), false);
});

test('categories: the most specific FSQ path wins, a null stops a broader rule', () => {
  assert.deepEqual(fsqRule('Dining and Drinking > Bar > Pub'), { amenity: 'pub' });
  assert.equal(fsqRule('Dining and Drinking > Bar > Cocktail Bar'), null);
  assert.deepEqual(fsqRule('Dining and Drinking > Restaurant > Italian Restaurant'), { amenity: 'restaurant' });
  assert.deepEqual(fsqRule('Retail > Food and Beverage Retail > Chocolate Store'), { shop: 'chocolate' });
  assert.deepEqual(fsqRule('Retail > Pet Store'), { shop: 'pet' });
  assert.equal(fsqRule('Health and Medicine > Dentist'), undefined);
  // Every rule key is a whole path (no trailing separators) and maps to OSM-style tags or null.
  for (const [k, v] of Object.entries(FSQ_TAGS)) { assert.ok(!/>\s*$/.test(k), k); assert.ok(v === null || Object.keys(v).length > 0, k); }
});

test('the template an FSQ place takes is the one an OSM node of its kind takes (fronts on the census streets)', () => {
  const cases: Array<[string, string[], string | null]> = [
    ['Juwelier Nusselein', ['Retail > Fashion Retail > Jewelry Store'], null], // jeweller is round 2's: retailIndie2 on below
    ['Clarks', ['Retail > Fashion Retail > Shoe Store'], 'boutique'],
    ['Undo Tattoo Removal', ['Business and Professional Services > Health and Beauty Service'], 'beautySalon'],
    ['Il Salotto Hair Salon', ['Business and Professional Services > Health and Beauty Service > Hair Salon'], 'hairdresser'],
    ['Staring Apotheek', ['Retail > Pharmacy'], 'apotheek'],
    ['Natuurdrogist Van Gelder', ['Retail > Pharmacy'], null], // a drogist, not an apotheek (blind A/B loss)
    ['Bakker Bart', ['Dining and Drinking > Bakery'], 'bakery'],
    ['Gallizia', ['Dining and Drinking > Restaurant > Italian Restaurant'], 'eatery'],
    ['Five Ways', ['Dining and Drinking > Cafe, Coffee, and Tea House > Coffee Shop'], 'coffeeBar'],
    ['Coffeeshop Kashmir', ['Dining and Drinking > Cafe, Coffee, and Tea House > Coffee Shop'], 'coffeeshop'],
    ['Café de Druif', ['Dining and Drinking > Bar > Pub'], 'brownBar'],
    ['Door 74', ['Dining and Drinking > Bar > Cocktail Bar'], null],
    ['Tandarts', ['Health and Medicine > Dentist'], null],
    // The first category any rule covers decides; an uncovered first category is skipped.
    ['Corner', ['Retail > Miscellaneous Store', 'Retail > Food and Beverage Retail > Grocery Store'], 'minimarket'],
  ];
  const g2 = globalThis as { __canalRecallRetailIndie2?: boolean };
  g2.__canalRecallRetailIndie2 = false;
  try { for (const [name, labels, want] of cases) { const t = fsqTags(name, labels); assert.equal(t ? templateForTags(t) : null, want, `${name} ${labels[0]}`); } } finally { delete g2.__canalRecallRetailIndie2; }
  assert.deepEqual(fsqTags('X', []), null);
});

test(`freshness: refreshed on or after ${FSQ_FRESH_FROM} and not closed`, () => {
  assert.equal(fsqFresh('2024-01-01'), true);
  assert.equal(fsqFresh('2023-12-31'), false);
  assert.equal(fsqFresh(null), false);
  assert.equal(fsqFresh('2026-11-07', '2026-11-10'), false);
});

const KX = 111_320 * Math.cos(ORIGIN.lat * Math.PI / 180), KY = 110_540;
const box = (x: number, y: number, w: number, d: number): number[][] => [[x, y], [x + w, y], [x + w, y + d], [x, y + d], [x, y]].map(([a, b]) => [ORIGIN.lng + a / KX, ORIGIN.lat + b / KY]);
const ID = 'NL.IMBAG.Pand.0363100012169105';
const pand = (extra: Record<string, unknown> = {}): Feature => ({ type: 'Feature', properties: { id: ID, height: 14, minHeight: 0, shopKind: 'groundShop', ...extra }, geometry: { type: 'Polygon', coordinates: [box(0, 0, 7, 12)] } } as Feature);
const base: ShopTemplateExtract = { version: 1, templates: ['boutique', 'eatery', 'beautySalon'], buildings: {}, prior: { [ID]: '#3a4a5a' }, awnings: {}, boards: {} };
const withRow = (t: number): ShopTemplateExtract => ({ ...base, buildings: { [ID]: [t, ORIGIN.lng + 3.5 / KX, ORIGIN.lat, 'CLARKS'] }, awnings: { [ID]: '#204060' }, boards: { [ID]: '#111111/#eeeeee' }, fsq: [ID] });
const draw = (x: ShopTemplateExtract, on: boolean) => withFsq(on, () => { setShopTemplates(x); try { const f = decorateShopTemplate(pand()); return { f: JSON.stringify(f), mesh: meshBuildingFor(f, 'photo') }; } finally { setShopTemplates(null); } });

test('byte-identical off: a pand only FSQ filled draws as the pand without the row with ?retailFsq=0', () => {
  const plain = draw(base, false);
  for (const t of [0, 1, 2]) {
    const off = draw(withRow(t), false);
    assert.equal(off.f, plain.f, `template ${t}: decorated feature differs`);
    assert.equal(JSON.stringify(off.mesh), JSON.stringify(plain.mesh), `template ${t}: mesh differs`);
  }
  // On: the accepted boutique draws its template front with the FSQ name; the prior paint is the one it had.
  const on = draw(withRow(0), true);
  assert.equal(on.mesh?.retailFront?.template, 'boutique');
  assert.equal(on.mesh?.retailFront?.word, 'CLARKS');
  assert.match(on.f, /"puiPaint":"#3a4a5a"/);
  // A row OSM (not FSQ) staged is not the flag's: it draws with the flag off.
  const osmRow = draw({ ...withRow(0), fsq: [] }, false);
  assert.equal(osmRow.mesh?.retailFront?.template, 'boutique');
});
