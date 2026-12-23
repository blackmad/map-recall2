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
  assert.deepEqual(fsqRule('Health and Medicine > Dentist'), { amenity: 'dentist', healthcare: 'dentist' });
  assert.deepEqual(fsqRule('Health and Medicine > Physician > Doctor\'s Office'), { amenity: 'doctors', healthcare: 'doctor' });
  assert.equal(fsqRule('Health and Medicine > Hospital'), undefined);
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
    ['TTH Oldenbarneveldt', ['Health and Medicine > Dentist'], null], // a round-4 trade: indie2 off here; see below
    ['OLVG', ['Health and Medicine > Hospital'], null],
    // The first category any rule covers decides; an uncovered first category is skipped.
    ['Corner', ['Retail > Miscellaneous Store', 'Retail > Food and Beverage Retail > Grocery Store'], 'minimarket'],
  ];
  const g2 = globalThis as { __canalRecallRetailIndie2?: boolean };
  g2.__canalRecallRetailIndie2 = false;
  try { for (const [name, labels, want] of cases) { const t = fsqTags(name, labels); assert.equal(t ? templateForTags(t) : null, want, `${name} ${labels[0]}`); } } finally { delete g2.__canalRecallRetailIndie2; }
  assert.deepEqual(fsqTags('X', []), null);
});

// Lane shop-sources-20261212 (feedback 3a9bf439, TTH Oldenbarneveldt): with the default flags a
// practice takes what an OSM node of its kind takes, the dentist and doctor the pale dentalClinic board.
test('health: a dentist, doctor and physio take their OSM kind\'s template', () => {
  for (const [name, label, want, tags] of [
    ['TTH Oldenbarneveldt', 'Health and Medicine > Dentist', 'dentalClinic', { amenity: 'dentist', healthcare: 'dentist' }],
    ['Huisartsenpraktijk', 'Health and Medicine > Physician > Doctor\'s Office', 'dentalClinic', { amenity: 'doctors', healthcare: 'doctor' }],
    ['Fysio Beter', 'Health and Medicine > Physical Therapy Clinic', 'famHealth', { healthcare: 'physiotherapist' }],
  ] as const) {
    const t = fsqTags(name, [label]);
    assert.deepEqual(t, { ...tags, name });
    assert.equal(templateForTags(t!), want, name);
  }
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

test('health: street-level addresses only, a vet filed as a doctor is a vet', async () => {
  const { fsqHealthGate, upperFloorAddress } = await import('./retailFsq.js');
  for (const nr of ['94-1', '12 II', '3 hoog', '8-bov', '20-2']) assert.ok(upperFloorAddress(nr), nr);
  for (const nr of ['44', '44-H', '105a', '82-84', '61A-H', '150-152']) assert.ok(!upperFloorAddress(nr), nr);
  assert.ok(fsqHealthGate('Health and Medicine > Dentist', '44'));
  assert.ok(!fsqHealthGate('Health and Medicine > Dentist', undefined), 'no address');
  assert.ok(!fsqHealthGate('Health and Medicine > Physician > Doctor\'s Office', '94-1'), 'upper floor');
  assert.ok(fsqHealthGate('Retail > Pharmacy', undefined), 'not a health practice: the old rules');
  assert.deepEqual(fsqTags('Dierenkliniek De Wingerd', ['Health and Medicine > Physician > Doctor\'s Office']), { amenity: 'veterinary', name: 'Dierenkliniek De Wingerd' });
});

// Named regression (feedback 3a9bf439, 2026-12-12): TTH Oldenbarneveldt B.V., a dentist Foursquare places at
// Bilderdijkstraat 44 (BAG 44-H, winkel unit 0363010000585920 in pand 0363100012065764), draws there through the normal
// FSQ path. Its KvK seat is Van Oldenbarneveldtstraat 48-A (VBO 0363010001163749, overige gebruiksfunctie, pand
// 0363100012137990, the Albert Heijn's), 7 m from the note's pose: which address is the live practice awaits David.
// Owner, 2026-12-12: the practice is at Van Oldenbarneveldtstraat 48A (VBO 0363010001163749); FSQ's Bilderdijkstraat 44
// and point were 500 m off. The corrected add stays on 48A's pand and no FSQ row is left on the 44-H pand. (48A's pand
// already hosts an OSM shop; lane fsq-units-20261212 seats it there as its own unit: the test after this one.)
test('regression: TTH Oldenbarneveldt is hosted at Van Oldenbarneveldtstraat 48A, not Bilderdijkstraat 44', async () => {
  const fs = await import('node:fs');
  const hosts = JSON.parse(fs.readFileSync('data/retail-ground/source-hosts.json', 'utf8')) as { adds: Array<{ id: string; source: string; pand?: string; corrected?: string; tags: Record<string, string> }> };
  const add = hosts.adds.find(a => a.id === 'fsq:4dd2302545dd9197faef9d64');
  assert.ok(add, 'the FSQ add is applied');
  assert.equal(add!.pand, '0363100012137990');
  assert.equal(add!.tags['addr:street'], 'Van Oldenbarneveldtstraat');
  assert.equal(add!.tags['addr:housenumber'], '48A');
  assert.ok(add!.corrected, 'marked corrected, so second-sources --apply keeps it');
  assert.equal(add!.tags.amenity, 'dentist');
  const x = JSON.parse(fs.readFileSync('data/retail-ground/shop-templates.json', 'utf8')) as { templates: string[]; buildings: Record<string, [number, ...unknown[]]>; fsq?: string[] };
  assert.ok(!x.fsq?.includes('NL.IMBAG.Pand.0363100012065764'), 'no FSQ row left on the Bilderdijkstraat 44-H pand');
});

// Lane fsq-units-20261212 (owner, 2026-12-12): pand 0363100012137990 is the Frederik Hendrikstraat / Van
// Oldenbarneveldtstraat block. Its row is the Albert Heijn (OSM node 4396190563, Frederik Hendrikstraat 81, BAG winkel
// unit of 1070 m2); TTH Oldenbarneveldt's 48A (VBO 0363010001163749) is another unit 49 m east on the Van
// Oldenbarneveldtstraat wall. FSQ stays lowest precedence: its own unit on a wall no other unit uses, the AH's unit and
// the minimarket's unchanged, and with ?retailFsq=0 the pand draws as before the lane.
test('regression: TTH Oldenbarneveldt is seated on 0363100012137990 as a dentalClinic unit; the AH keeps its unit', async () => {
  const fs = await import('node:fs');
  const { otherAddressUnit, fsqStretch, FSQ_UNIT_MAX_M } = await import('./retailFsqUnits.js');
  const tth = { 'addr:street': 'Van Oldenbarneveldtstraat', 'addr:housenumber': '48A' };
  assert.ok(otherAddressUnit(tth, { 'addr:street': 'Frederik Hendrikstraat', 'addr:housenumber': '81' }, 49));
  assert.ok(!otherAddressUnit(tth, { 'addr:street': 'Van Oldenbarneveldtstraat', 'addr:housenumber': '48' }, 49), 'a bare 48 may be 48A');
  assert.ok(otherAddressUnit(tth, { 'addr:street': 'Van Oldenbarneveldtstraat', 'addr:housenumber': '48B' }, 0));
  assert.ok(!otherAddressUnit(tth, { 'addr:street': 'Van Oldenbarneveldtstraat', 'addr:housenumber': '46-50' }, 0), 'a range over 48');
  assert.ok(!otherAddressUnit(tth, {}, 3) && otherAddressUnit(tth, {}, 12), 'no holder address: by distance');
  assert.ok(!otherAddressUnit({ 'addr:street': 'Overtoom' }, { 'addr:street': 'Overtoom', 'addr:housenumber': '1' }, 50), 'no add number: never');
  assert.deepEqual(fsqStretch(0, 37.2, 30), [30 - FSQ_UNIT_MAX_M / 2, 30 + FSQ_UNIT_MAX_M / 2]);
  assert.deepEqual(fsqStretch(0, 37.2, 1), [0, FSQ_UNIT_MAX_M]);
  assert.deepEqual(fsqStretch(2, 6, 4), [2, 6]);

  const PAND = 'NL.IMBAG.Pand.0363100012137990';
  for (const file of ['data/retail-ground/shop-templates.json', 'public/data/extracts/amsterdam/shop-templates.json']) {
    const x = JSON.parse(fs.readFileSync(file, 'utf8')) as ShopTemplateExtract;
    const units = x.units?.[PAND], idx = x.fsqUnits?.[PAND];
    assert.ok(units && idx?.length === 1, `${file}: one FSQ unit on the pand`);
    const u = units![idx![0]];
    assert.equal(x.templates[u[0]], 'dentalClinic', file);
    assert.equal(u[5], 'TTH', file);
    // On the Van Oldenbarneveldtstraat wall, on the wall in front of 48A's point (6 m: the point is inside the pand), at most FSQ_UNIT_MAX_M long.
    const kx = 111_320 * Math.cos(52.3753 * Math.PI / 180), ky = 110_540, mid = [(u[1] + u[3]) / 2, (u[2] + u[4]) / 2];
    assert.ok(Math.hypot((mid[0] - 4.87432518) * kx, (mid[1] - 52.37530432) * ky) < 8, `${file}: unit at 48A`);
    assert.ok(Math.hypot((u[3] - u[1]) * kx, (u[4] - u[2]) * ky) <= FSQ_UNIT_MAX_M + 0.01, `${file}: unit width`);
    // The OSM row (Albert Heijn) and the minimarket keep their units exactly.
    assert.equal(x.templates[x.buildings[PAND][0]], 'ah');
    assert.deepEqual(units!.filter((_, i) => !idx!.includes(i)).map(v => [...v.slice(0, 5), String(v[5]).split(' ')[0]]), [[0, 4.873587, 52.37557, 4.873561, 52.375532, ''], [60, 4.873558, 52.375527, 4.873532, 52.375488, 'MAROKKAANSE']]);
    // Every FSQ unit index names a row of its pand's units.
    for (const [k, is] of Object.entries(x.fsqUnits ?? {})) for (const i of is) assert.ok(x.units?.[k]?.[i], `${k} ${i}`);
  }
  // The stamp: with the flag on the pand draws its units, TTH's marked beside the AH's own; off, exactly as before.
  const x = JSON.parse(fs.readFileSync('data/retail-ground/shop-templates.json', 'utf8')) as ShopTemplateExtract;
  const f = { type: 'Feature', properties: { id: PAND, height: 14, minHeight: 0 }, geometry: { type: 'Polygon', coordinates: [box(0, 0, 30, 30)] } } as Feature;
  const stamp = (ext: ShopTemplateExtract, on: boolean) => withFsq(on, () => { setShopTemplates(ext); try { return decorateShopTemplate(f).properties as Record<string, unknown>; } finally { setShopTemplates(null); } });
  const on = stamp(x, true), units = on.shopUnits as unknown[][];
  assert.ok(units?.some(u => u[0] === 'dentalClinic' && u[5] === 'TTH' && u[6] === 1), 'TTH unit marked beside');
  assert.ok(units?.some(u => u[0] === 'ah' && u.length === 6), 'the AH unit');
  const before = { ...x, units: { ...x.units, [PAND]: x.units![PAND].filter((_, i) => !x.fsqUnits![PAND].includes(i)) } };
  delete (before as { fsqUnits?: unknown }).fsqUnits;
  assert.equal(JSON.stringify(stamp(x, false)), JSON.stringify(stamp(before, false)), '?retailFsq=0 draws the pand as before the lane');
  assert.equal(JSON.stringify(stamp(before, true)), JSON.stringify(stamp(before, false)), 'without fsqUnits the flag changes nothing here');
});
