// Lane chain-fronts-specs-20261212: one front per supermarket (chainFrontOnce.ts) and storefront specs that keep to their
// own shop (storefrontSpecFit.ts). David's notes 4bbb6778 (Westermarkt AH), 4d040a66 (AH Frederik Hendrikstraat),
// 093d1931 / eccff7f9 (Salvo under De Aardige Pers, 2e Hugo de Grootstraat) and 5b5469d3 (El Torado, Reguliersbreestraat).
//   node --import tsx --test src/canalRecall/chainFrontsSpecFit.test.ts
import './storefrontRelief.testenv.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { CHAIN_SIBLING_M, chainFrontOnceEnabled, chainUnitsBeside, chainTemplateRow, legacyChainFate, rowIsChain } from './chainFrontOnce.js';
import { fitSpec, nameMatches, slugName, specBeside, specFitEnabled, SPEC_TALL_OVER_M, type FrontSpecStamp, type UnitRow } from './storefrontSpecFit.js';
import { STOREFRONT_SPECS } from './storefrontSpecs.js';
import { STOREFRONT_WALLS } from './storefrontWalls.generated.js';
import { STOREFRONT_SPEC_FIT } from './storefrontSpecFit.generated.js';
import { compileStorefront } from './storefronts.js';
import { RETAIL_TEMPLATES } from './retailTemplates.js';
import { RETAIL_CHAINS, unitChainKey } from './retailChains.js';
import { decorateShopfront, setShopTemplates, setShopfronts, type ShopTemplateExtract, type ShopfrontExtract } from './shopfronts.js';

const EX = 'public/data/extracts/amsterdam';
const templates = JSON.parse(readFileSync(`${EX}/shop-templates.json`, 'utf8')) as ShopTemplateExtract;
const shopfronts = JSON.parse(readFileSync(`${EX}/shopfronts.json`, 'utf8')) as ShopfrontExtract;
const g = globalThis as Record<string, unknown>;

test('flags: on by default, URL beats env', () => {
  assert.equal(chainFrontOnceEnabled(null, null), true);
  assert.equal(chainFrontOnceEnabled('?chainFrontOnce=0', '1'), false);
  assert.equal(chainFrontOnceEnabled('', '0'), false);
  assert.equal(specFitEnabled(null, null), true);
  assert.equal(specFitEnabled('?a=1&specFit=0', null), false);
  assert.equal(specFitEnabled('?specFit=1', '0'), true);
});

test('chain rows and the template a chain pand with none takes', () => {
  assert.ok(rowIsChain('ah', 'ah', ''));
  assert.ok(rowIsChain('lidl', 'supermarket', '@lidl'));
  assert.ok(rowIsChain('spar', 'supermarket', '@spar-express'));
  assert.ok(!rowIsChain('ah', 'supermarket', '@lidl'));
  assert.deepEqual(chainTemplateRow('ah', 4.9, 52.3, RETAIL_TEMPLATES, RETAIL_CHAINS), ['ah', 4.9, 52.3, '', 1]);
  assert.deepEqual(chainTemplateRow('lidl', 4.9, 52.3, RETAIL_TEMPLATES, RETAIL_CHAINS), ['supermarket', 4.9, 52.3, '@lidl', 1]);
  assert.deepEqual(chainTemplateRow('spar', 4.9, 52.3, RETAIL_TEMPLATES, RETAIL_CHAINS), ['supermarket', 4.9, 52.3, '@spar-city', 1]);
  assert.equal(chainTemplateRow('nochain', 4.9, 52.3, RETAIL_TEMPLATES, RETAIL_CHAINS), null);
});

test('the 24 chain pands with no retail row: 17 leave the store to a sibling, 7 take a logo front', () => {
  const chains = shopfronts.chains!, fates = new Map<string, string>();
  for (const [id, [key, lng, lat]] of Object.entries(chains)) {
    if (templates.buildings[id]) continue;
    fates.set(id, legacyChainFate(id, key, lng, lat, templates.buildings, templates.templates, RETAIL_TEMPLATES, RETAIL_CHAINS).fate);
  }
  const both = Object.keys(chains).filter(id => templates.buildings[id]).length;
  assert.equal(both, 221, 'pands with an old chain front and a retail row (both drew)');
  assert.equal(fates.size, 24);
  assert.equal([...fates.values()].filter(f => f === 'drop').length, 17);
  assert.equal([...fates.values()].filter(f => f === 'move').length, 7);
  // A passage cut from the pand holds the store's Jumbo row; a neighbour 4.3 m on holds this AH's.
  assert.deepEqual(legacyChainFate('NL.IMBAG.Pand.0363100012075926', 'jumbo', 4.786632, 52.34972, templates.buildings, templates.templates, RETAIL_TEMPLATES, RETAIL_CHAINS), { fate: 'drop', by: 'passage:NL.IMBAG.Pand.0363100012075926:0' });
  assert.deepEqual(legacyChainFate('NL.IMBAG.Pand.0363100012088444', 'ah', 4.895228, 52.346037, templates.buildings, templates.templates, RETAIL_TEMPLATES, RETAIL_CHAINS), { fate: 'drop', by: 'NL.IMBAG.Pand.0363100012081253' });
  // The Lidl at Osdorp has no row within CHAIN_SIBLING_M: it takes the supermarket template under Lidl's board.
  const lidl = legacyChainFate('NL.IMBAG.Pand.0394100000210821', 'lidl', 4.778821, 52.338633, templates.buildings, templates.templates, RETAIL_TEMPLATES, RETAIL_CHAINS);
  assert.equal(lidl.fate, 'move');
  assert.ok(CHAIN_SIBLING_M >= 40);
});

test('decorator: a chain pand with a sibling front loses shopChain; one with none gains a template row; off is as before', () => {
  setShopfronts(shopfronts); setShopTemplates(templates);
  const feat = (id: string) => ({ type: 'Feature' as const, properties: { id } as Record<string, unknown>, geometry: null });
  try {
    g.__canalRecallChainFrontOnce = true;
    const dropped = decorateShopfront(feat('NL.IMBAG.Pand.0363100012075926')).properties;
    assert.equal(dropped.shopChain, undefined); assert.ok(dropped.shopKind);
    const moved = decorateShopfront(feat('NL.IMBAG.Pand.0394100000210821')).properties;
    assert.deepEqual(moved.shopTemplate, ['supermarket', 4.778821, 52.338633, '@lidl', 1]);
    assert.deepEqual(moved.shopChain, ['lidl', 4.778821, 52.338633]);
    // Westermarkt AH (note 4bbb6778): its own row; the decorator leaves it (the mesher drops the old fascia).
    const wm = decorateShopfront(feat('NL.IMBAG.Pand.0363100012164997')).properties;
    assert.equal((wm.shopTemplate as unknown[])[0], 'ah'); assert.ok(wm.shopChain);
    g.__canalRecallChainFrontOnce = false;
    for (const id of ['NL.IMBAG.Pand.0363100012075926', 'NL.IMBAG.Pand.0394100000210821']) {
      const p = decorateShopfront(feat(id)).properties;
      assert.ok(p.shopChain); assert.equal(p.shopTemplate, undefined);
    }
  } finally { setShopfronts(null); setShopTemplates(null); delete g.__canalRecallChainFrontOnce; }
});

const stampOf = (slug: string): FrontSpecStamp => {
  const spec = STOREFRONT_SPECS[slug]!, wall = STOREFRONT_WALLS[slug], f = compileStorefront(slug, spec, wall), L = wall.lengthM;
  return [wall.start[0], wall.start[1], wall.end[0], wall.end[1], f.outline[0][0] / L, f.outline[f.outline.length - 1][0] / L, slug];
};
const unitsOf = (slug: string) => templates.units?.[STOREFRONT_WALLS[slug].pand] as UnitRow[] | undefined;
const rowOf = (slug: string) => templates.buildings[STOREFRONT_WALLS[slug].pand];

test('names: a shared significant word, the spec name or its reference slug', () => {
  assert.ok(nameMatches('De Aardige Pers', 'AARDIGE PERS'));
  assert.ok(!nameMatches('De Aardige Pers', 'SALVO ITALIAN BAKEHOUSE'));
  assert.ok(nameMatches(['Golden Chopsticks', slugName('oriental-city-78751')], 'ORIENTAL CITY'));
  assert.ok(!nameMatches('De Aardige Pers', undefined));
});

test('De Aardige Pers gives Salvo Italian its 4.4 m (notes 093d1931, eccff7f9)', () => {
  const b = specBeside('De Aardige Pers', stampOf('de-aardige-pers-58278'), unitsOf('de-aardige-pers-58278'), rowOf('de-aardige-pers-58278'))!;
  assert.ok(b);
  const L = STOREFRONT_WALLS['de-aardige-pers-58278'].lengthM;
  assert.ok(Math.abs(b.span[0] * L - 4.47) < 0.05 && Math.abs(b.span[1] * L - L) < 0.05, `span ${b.span.map(v => (v * L).toFixed(2))}`);
  assert.deepEqual(b.units.map(u => u[5]), ['SALVO ITALIAN BAKEHOUSE']);
  assert.equal(templates.templates[b.row[0]], 'bakery');
  assert.deepEqual(STOREFRONT_SPEC_FIT['de-aardige-pers-58278'].span, [4.47, 11.04]);
  // The ODIN sign read on Salvo's stretch goes with it.
  const fitted = fitSpec(STOREFRONT_SPECS['de-aardige-pers-58278']!, STOREFRONT_SPEC_FIT['de-aardige-pers-58278']);
  assert.deepEqual(fitted.span, [4.47, 11.04]); assert.deepEqual(fitted.signs, []);
});

test('a spec re-read under a new tenant keeps its own (stale) unit: Golden Chopsticks on oriental-city', () => {
  const b = specBeside('Golden Chopsticks', stampOf('oriental-city-78751'), unitsOf('oriental-city-78751'), rowOf('oriental-city-78751'))!;
  assert.deepEqual(b.units.map(u => u[5]), ['XIANG HUNAN']);
  // Kafe Kontrast (Ceintuurbaan 71h) is open next door to Things I Like (69h): FSQ 2026-10-25. Since #508 (note 14ff83ed)
  // a row outside the spec's span is a neighbour even when the slug names it, so it gets the wall's last 2.9 m.
  const kk = specBeside('Things I Like', stampOf('kafe-kontrast-36508'), unitsOf('kafe-kontrast-36508'), rowOf('kafe-kontrast-36508'))!;
  assert.deepEqual(kk.units.map(u => u[5]), ['KAFE KONTRAST']);
});

test('El Torado is cut to its host ground storey (note 5b5469d3); double-height fronts and facades are kept', () => {
  assert.equal(specBeside('El Torado', stampOf('el-torado-grill-68110'), unitsOf('el-torado-grill-68110'), rowOf('el-torado-grill-68110')), null);
  const fit = STOREFRONT_SPEC_FIT['el-torado-grill-68110'];
  assert.ok(fit.groundM! > 3.5 && fit.groundM! < 3.9, `ground ${fit.groundM}`);
  const spec = STOREFRONT_SPECS['el-torado-grill-68110']!, f = fitSpec(spec, fit);
  assert.ok(Math.abs(f.heightM! - fit.groundM!) < 1e-9);
  assert.ok(Math.abs(f.fasciaH! - spec.fasciaH! * fit.groundM! / spec.heightM!) < 1e-9);
  const bouillon = STOREFRONT_SPECS['bouillon-d-amsterdam-75580']!;
  assert.ok((bouillon.heightM ?? 3.6) - 3.52 >= SPEC_TALL_OVER_M);
  assert.equal(fitSpec(bouillon, { groundM: 3.52 }).heightM, bouillon.heightM);
  const buiten = STOREFRONT_SPECS['buiten-amsterdam-48608']!;
  assert.equal(fitSpec(buiten, { groundM: 3, span: [1, 2] }), buiten);
  // A spec with no fit compiles as before.
  const plain = STOREFRONT_SPECS['akitsu-69827']!;
  assert.deepEqual(compileStorefront('akitsu-69827', fitSpec(plain, {}), STOREFRONT_WALLS['akitsu-69827']), compileStorefront('akitsu-69827', plain, STOREFRONT_WALLS['akitsu-69827']));
});

test('a single shop point outside an uncut span gets the rest of the wall', () => {
  const stamp: FrontSpecStamp = [4.9, 52.37, 4.9001, 52.37, 0, 0.5, 'some-shop-1'];
  const len = 0.0001 * 111_320 * Math.cos(52.37 * Math.PI / 180);
  const b = specBeside('Some Shop', stamp, undefined, [3, 4.900085, 52.37, 'OTHER'])!;
  assert.deepEqual(b.span, [0, 0.5]);
  assert.equal(b.units.length, 1);
  assert.ok(Math.abs(b.units[0][1] - (4.9 + 0.00005)) < 1e-9 && Math.abs(b.units[0][3] - 4.9001) < 1e-9, `len ${len}`);
  assert.equal(specBeside('Some Shop', stamp, undefined, [3, 4.900085, 52.37, 'SOME SHOP']), null);
  assert.equal(specBeside('Some Shop', stamp, undefined, [3, 4.900025, 52.37, 'OTHER']), null);
});

test('chain units (batch 2, note 1fcd668d): the HEMA beside the AH row on Haarlemmerplein 10 is stamped and drawn on its own', async () => {
  const { chainUnitsEnabled } = await import('./chainFrontOnce.js');
  const { CHAIN_TEMPLATES } = await import('./retailTemplates.js');
  assert.equal(chainUnitsEnabled(null, null), true);
  assert.equal(chainUnitsEnabled('?chainUnits=0', null), false);
  const units = [{ template: 'ah', word: undefined }, { template: 'boutique', word: 'BLUEPRINT' }, { template: 'hema', word: undefined }];
  const r = chainUnitsBeside(units, { template: 'ah' }, CHAIN_TEMPLATES);
  assert.equal(r.own, units[0]); assert.deepEqual(r.beside, [units[2]]);
  setShopfronts(shopfronts); setShopTemplates(templates);
  const feat = (id: string) => ({ type: 'Feature' as const, properties: { id } as Record<string, unknown>, geometry: null });
  try {
    g.__canalRecallChainUnits = true;
    const on = decorateShopfront(feat('NL.IMBAG.Pand.0363100012237434')).properties;
    // Laid out from the photos of June and July 2025: De Deli, Albert Heijn, HEMA on the square and round the corner, the bike shop behind.
    assert.deepEqual((on.shopUnits as unknown[][]).map(u => u[0]), ['coffeeBar', 'ah', 'hema', 'hema', 'bike']);
    // shopHost (default on, 2026-12-17) stamps a multi-unit pand's units too: off here, this pins chainUnits alone.
    g.__canalRecallChainUnits = false; (g as { __canalRecallShopHost?: boolean }).__canalRecallShopHost = false;
    assert.equal(decorateShopfront(feat('NL.IMBAG.Pand.0363100012237434')).properties.shopUnits, undefined);
    delete (g as { __canalRecallShopHost?: boolean }).__canalRecallShopHost;
    // Census: pands whose units hold a chain besides their own row.
    let n = 0;
    for (const [id, us] of Object.entries(templates.units ?? {})) {
      const row = templates.buildings[id];
      if (row && us.some(u => (CHAIN_TEMPLATES as readonly string[]).includes(templates.templates[u[0]]) && !(u[0] === row[0] && (u[5] ?? '') === (row[3] ?? '')))) n++;
    }
    // A count of the data, not a limit. 31st: the Kruidvat beside the Ekoplaza in Waterlooplein 129-165 (pand 0363100012171991), 2026-12-23.
    assert.equal(n, 31, `chain-unit pands ${n}`);
  } finally { setShopfronts(null); setShopTemplates(null); delete g.__canalRecallChainUnits; }
});

test('hotels draw their own house front (batch 2, note fb253929, SWEETS)', async () => {
  const { hotelPlainEnabled, hotelPlainSkips } = await import('./hotelFront.js');
  assert.equal(hotelPlainEnabled(null, null), true);
  assert.equal(hotelPlainEnabled('?hotelPlain=0', null), false);
  try {
    g.__canalRecallHotelPlain = true;
    assert.ok(hotelPlainSkips('hotel')); assert.ok(!hotelPlainSkips('eatery'));
    g.__canalRecallHotelPlain = false;
    assert.ok(!hotelPlainSkips('hotel'));
  } finally { delete g.__canalRecallHotelPlain; }
  const sweets = Object.entries(templates.buildings).filter(([, r]) => templates.templates[r[0]] === 'hotel' && /SWEETS/.test(String(r[3] ?? '')));
  assert.equal(sweets.length, 5);
});

test('a hotel with no shop beside it is marked quiet, not a painted shop (fb253929 SWEETS, d4c6f05d)', () => {
  setShopTemplates(templates); setShopfronts({ version: 1, source: 'test', kinds: ['groundShop'], buildings: {} } as never);
  const at = (pand: string) => (decorateShopfront({ type: 'Feature', geometry: null, properties: { id: `NL.IMBAG.Pand.${pand}` } } as never) as { properties: Record<string, unknown> }).properties;
  try {
    for (const pand of ['0363100012196113', '0363100012171242']) { assert.equal(at(pand).shopQuiet, true, pand); assert.equal(at(pand).shopKind, undefined, pand); }
    assert.equal(at('0363100012173841').shopKind, 'groundShop', 'Wiechmann shares its floor with the Amstelstroom');
    g.__canalRecallHotelPlain = false;
    assert.equal(at('0363100012196113').shopKind, 'groundShop', '?hotelPlain=0');
  } finally { delete g.__canalRecallHotelPlain; setShopfronts(null); setShopTemplates(null); }
});

test('corner meet (batch 2, notes 82f80a53 STACH, df2059f4 Tea Stories): flag and which end is the corner', async () => {
  const { cornerMeetEnabled, cornerEnd, CHAMFER_FRONT_MIN_M } = await import('./cornerMeet.js');
  assert.equal(cornerMeetEnabled(null, null), true);
  assert.equal(cornerMeetEnabled('?cornerMeet=0', '1'), false);
  assert.equal(cornerEnd(0, 0, 1, 0, 15, 0.2, 1.5), 'start');
  assert.equal(cornerEnd(0, 0, 1, 0, 15, 14.8, 1.5), 'end');
  // Tea Stories' chamfer (pand 0363100012176654, 1.5 m between its 3.6 m and 4.8 m faces) carries a front piece.
  assert.ok(1.5 >= CHAMFER_FRONT_MIN_M);
});

test("a unit's chain: its '@<key>', or the chain of its own template with exactly its name", () => {
  assert.equal(unitChainKey(RETAIL_CHAINS.mediamarkt.template, '@mediamarkt'), 'mediamarkt');
  assert.equal(unitChainKey(RETAIL_CHAINS.lidl.template, 'Lidl'), 'lidl');
  assert.equal(unitChainKey('cafe', 'LIDL'), null, 'a namesake of another trade is not the chain');
  assert.equal(unitChainKey('supermarket', 'LIDL BAR'), null);
  assert.equal(unitChainKey('supermarket', '@nochain'), null);
  assert.equal(unitChainKey('supermarket', undefined), null);
});

test('the pand\'s own chain unit is told from another chain under the same template', () => {
  const units = [{ template: 'electronics', word: 'B', chain: { word: 'B' } }, { template: 'electronics', word: 'A', chain: { word: 'A' } }];
  assert.equal(chainUnitsBeside(units, { template: 'electronics', chain: { word: 'A' } }, [], true).own, units[1]);
});
