// Lane fb-shop-extent-20261213: regression tests for shop extent clamping, multi-bay continuity,
// full business name fitting, and Dutch chain/trade classification.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  ANCHOR_SHOP_MAX_M,
  MICRO_SHOP_MAX_M,
  STANDARD_SHOP_MAX_M,
  clampStretch,
  fillRunMaxM,
  maxFrontageM,
} from './shopExtent.js';
import { splitFrontage } from './groundFloor/units.js';
import { fitWord, retailFrontTris } from './retailFront.js';
import {
  chainForTags as supermarketChainForTags,
  decorateShopTemplate,
  decorateShopfront,
  setShopTemplates,
  setShopfronts,
} from './shopfronts.js';
import { CHAINS_OWN_FRONT, chainForTags as retailChainForTags } from './retailChains.js';
import { TEMPLATE_LOOKS, boardWord, templateForTags } from './retailTemplates.js';
import { refinedTemplateForTags } from './shopKinds2.js';
import { fullSignWord } from './shopTrades.js';

// ---------------------------------------------------------------------------
// 1. Shop extent clamping (f3fd3d12 GSM West, 228f57ec HEMA, multi-unit blocks)
// ---------------------------------------------------------------------------

test('maxFrontageM & fillRunMaxM clamp micro trades, standard shops, and anchors realistically', () => {
  // Micro/single-bay trades (phone repair like GSM West f3fd3d12, beautySalon, hairdresser, butcher)
  assert.equal(maxFrontageM('phone'), MICRO_SHOP_MAX_M);
  assert.equal(maxFrontageM('beautySalon'), MICRO_SHOP_MAX_M);
  assert.equal(maxFrontageM('hairdresser'), MICRO_SHOP_MAX_M);
  assert.equal(maxFrontageM('butcher'), MICRO_SHOP_MAX_M);
  assert.equal(fillRunMaxM('phone'), MICRO_SHOP_MAX_M);

  // Standard trades
  assert.equal(maxFrontageM('coffeeBar'), STANDARD_SHOP_MAX_M);
  assert.equal(maxFrontageM('eatery'), STANDARD_SHOP_MAX_M);
  assert.equal(maxFrontageM('bike'), STANDARD_SHOP_MAX_M);
  assert.equal(fillRunMaxM('coffeeBar'), STANDARD_SHOP_MAX_M);

  // Anchor trades (AH, HEMA 228f57ec): wider than small shops, still capped at 16 m (never a 40 m block)
  assert.equal(maxFrontageM('hema'), ANCHOR_SHOP_MAX_M);
  assert.equal(maxFrontageM('ah'), ANCHOR_SHOP_MAX_M);
  assert.equal(fillRunMaxM('hema'), ANCHOR_SHOP_MAX_M);
});

test('clampStretch and splitFrontage with maxM prevent small shops from flooding 20-30 m blocks', () => {
  assert.deepEqual(clampStretch(0, 30, 5, MICRO_SHOP_MAX_M), [5 - MICRO_SHOP_MAX_M / 2, 5 + MICRO_SHOP_MAX_M / 2]);
  assert.deepEqual(clampStretch(0, 30, 1, MICRO_SHOP_MAX_M), [0, MICRO_SHOP_MAX_M]);
  assert.deepEqual(clampStretch(0, 30, 29, MICRO_SHOP_MAX_M), [30 - MICRO_SHOP_MAX_M, 30]);
  assert.deepEqual(clampStretch(2, 5, 3.5, MICRO_SHOP_MAX_M), [2, 5]);

  // Multi-tenant block like pand 0363100012092013 (AH + hairdresser + beautySalon on a 50 m wall):
  // beautySalon and hairdresser must be clamped to MICRO_SHOP_MAX_M (6.5 m) instead of 20-30 m.
  const units = splitFrontage(50, [
    { key: 'ah', s: 10, maxM: maxFrontageM('ah') },
    { key: 'hairdresser', s: 25, maxM: maxFrontageM('hairdresser') },
    { key: 'beautySalon', s: 44, maxM: maxFrontageM('beautySalon') },
  ]);
  const byKey = Object.fromEntries(units.map(u => [u.key, u.s1 - u.s0]));
  assert.ok(byKey.ah <= ANCHOR_SHOP_MAX_M + 1e-9, `ah ${byKey.ah}`);
  assert.ok(byKey.hairdresser <= MICRO_SHOP_MAX_M + 1e-9, `hairdresser ${byKey.hairdresser}`);
  assert.ok(byKey.beautySalon <= MICRO_SHOP_MAX_M + 1e-9, `beautySalon ${byKey.beautySalon}`);
});

test('f3fd3d12 (GSM West, 0363100012078005): multi-unit non-chain pand stamps shopUnits so mesher clamps GSM West', () => {
  const id = 'NL.IMBAG.Pand.0363100012078005';
  // shopHost (default on since 2026-12-17) stamps units too: held off here, this pins the chainUnits path alone.
  const g = globalThis as { __canalRecallChainUnits?: boolean; __canalRecallShopHost?: boolean };
  g.__canalRecallShopHost = false;
  setShopTemplates({
    version: 1,
    templates: ['phone', 'beautySalon', 'drugstore'],
    buildings: { [id]: [0, 4.864943, 52.365221] },
    names: { [id]: 'GSM WEST' },
    units: {
      [id]: [
        [0, 4.86492, 52.36522, 4.86496, 52.36522, ''],
        [1, 4.86496, 52.36522, 4.86502, 52.36522, 'REALHAIR'],
        [2, 4.86502, 52.36522, 4.86512, 52.36522, 'BODYSHOP'],
      ],
    },
  });
  try {
    g.__canalRecallChainUnits = true;
    const f = decorateShopTemplate({ type: 'Feature', geometry: null, properties: { id } as Record<string, unknown> });
    assert.ok(Array.isArray(f.properties.shopUnits) && (f.properties.shopUnits as unknown[]).length === 3);
    g.__canalRecallChainUnits = false;
    const off = decorateShopTemplate({ type: 'Feature', geometry: null, properties: { id } as Record<string, unknown> });
    assert.equal(off.properties.shopUnits, undefined);
  } finally {
    delete g.__canalRecallChainUnits;
    delete g.__canalRecallShopHost;
    setShopTemplates(null);
  }
});

// ---------------------------------------------------------------------------
// 2. Multi-bay continuity & full name fitting (769be519, 7089a49b, f0863d66, 5e3c2e7f, 251aa6a2)
// ---------------------------------------------------------------------------

test('769be519 (Wiel tot Wiel): span join suppresses fascia end-caps and cornice overhang seams', () => {
  const frame = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1 };
  const joined = retailFrontTris(
    { template: 'bike', word: 'WIEL TOT WIEL', seed: 'wtw-mid', span: { word: [0, 6], joinStart: true, joinEnd: true } },
    frame, 0, 6, 0, 3.6,
  );
  // Cornice cap must not overhang past [0, 6] at joined ends
  const xs = joined.flatMap(t => t.p.map(p => p[0]));
  assert.ok(Math.min(...xs) >= -1e-6, `min x ${Math.min(...xs)} should not overhang joinStart`);
  assert.ok(Math.max(...xs) <= 6 + 1e-6, `max x ${Math.max(...xs)} should not overhang joinEnd`);
  // No end-cap triangles on fascia at x = 0 or x = 6 (normal along +-ux)
  const fasciaEndCaps = joined.filter(t => Math.abs(t.n[0]) > 0.9 && t.p.every(p => p[2] > 2.7 && (Math.abs(p[0]) < 1e-4 || Math.abs(p[0] - 6) < 1e-4)));
  assert.equal(fasciaEndCaps.length, 0, 'joined span member has no vertical fascia end-caps at joins');
});

test('7089a49b (Sterk): span member without spanBoards inherits consistent board from sibling', () => {
  const a = 'NL.IMBAG.Pand.0363100012236815', b = 'NL.IMBAG.Pand.0363100012236141';
  const span: [number, number, number, number] = [4.87365, 52.37155, 4.87388, 52.37160];
  setShopTemplates({
    version: 1,
    templates: ['minimarket'],
    buildings: { [a]: [0, 4.873835, 52.371588, 'STERK'], [b]: [0, 4.873697, 52.371561, 'STERK'] },
    spans: { [a]: span, [b]: span },
    boards: { [a]: '#e0e5ea/#707479' },
  });
  try {
    const fa = decorateShopTemplate({ type: 'Feature', geometry: null, properties: { id: a } as Record<string, unknown> });
    const fb = decorateShopTemplate({ type: 'Feature', geometry: null, properties: { id: b } as Record<string, unknown> });
    assert.equal(fa.properties.shopBoard, '#e0e5ea/#707479');
    assert.equal(fb.properties.shopBoard, '#e0e5ea/#707479');
  } finally {
    setShopTemplates(null);
  }
});

test('f0863d66 (Lunchroom Wilhelmina), 5e3c2e7f (Checkpoint Charlie), 251aa6a2 (Miuz): full names fit without aggressive truncation', () => {
  // On a typical 4.5 m Dutch pand (~4.06 m available inside piers), full multi-word names (ownWord) stay whole instead of cutting to "LUNCHROOM" / "CHECKPOINT".
  const lw = fitWord('LUNCHROOM WILHELMINA', 4.06, 0.5, undefined, { keepFullMultiWord: true });
  assert.ok(lw, 'Lunchroom Wilhelmina fits');
  assert.equal(lw.text, 'LUNCHROOM WILHELMINA');
  assert.ok(lw.heightM >= 0.24 - 1e-9);

  const cc = fitWord('CHECKPOINT CHARLIE', 4.06, 0.5, undefined, { keepFullMultiWord: true });
  assert.ok(cc, 'Checkpoint Charlie fits');
  assert.equal(cc.text, 'CHECKPOINT CHARLIE');
  assert.ok(cc.heightM >= 0.24 - 1e-9);

  // Miuz (251aa6a2): fullSignWord keeps MIUZ and boardWord letters it over GELATO when ownWord is set.
  assert.equal(fullSignWord('Miuz Gelato Artigianale'), 'MIUZ');
  assert.equal(boardWord(TEMPLATE_LOOKS.gelato, 'MIUZ', true), 'MIUZ');
  // Souvenir fronts (lane souvenir-fronts 2026-12-22): a named one letters its own name, a nameless one SOUVENIRS;
  // GELATO, a plain fixed-word look, still ignores the row's word without ownWord.
  assert.equal(boardWord(TEMPLATE_LOOKS.souvenir, 'STAR SOUVENIRS'), 'STAR SOUVENIRS');
  assert.equal(boardWord(TEMPLATE_LOOKS.souvenir, ''), 'SOUVENIRS');
  assert.equal(boardWord(TEMPLATE_LOOKS.souvenir, undefined), 'SOUVENIRS');
  assert.equal(boardWord(TEMPLATE_LOOKS.gelato, 'MIUZ'), 'GELATO');
});

// ---------------------------------------------------------------------------
// 3. Major Dutch chain matching, trade classification & missing AH (ecaaec22, 00147b04, 989a4987, 8318be3f, c7d09365, 932fe565, d693c28e)
// ---------------------------------------------------------------------------

test('ecaaec22 (AH 0363100012237139): pand with shopTemplate but absent from shopfronts.json is never marked shopQuiet', () => {
  const id = 'NL.IMBAG.Pand.0363100012237139';
  setShopfronts({ version: 1, kinds: ['shopWindow'], buildings: {} });
  setShopTemplates({
    version: 1,
    templates: ['ah'],
    buildings: { [id]: [0, 4.877756, 52.363256] },
  });
  try {
    const res = decorateShopfront({ type: 'Feature', geometry: null, properties: { id } as Record<string, unknown> });
    assert.equal(res.properties.shopQuiet, undefined, 'AH pand must not be stamped shopQuiet');
    assert.equal(res.properties.shopKind, 'groundShop');
    assert.deepEqual(res.properties.shopTemplate, ['ah', 4.877756, 52.363256]);
  } finally {
    setShopfronts(null);
    setShopTemplates(null);
  }
});

test('Dutch chain matching: Albert Heijn, Ekoplaza (00147b04), Intertoys (989a4987)', () => {
  // Albert Heijn variants
  assert.equal(templateForTags({ shop: 'supermarket', name: 'Albert Heijn' }), 'ah');
  assert.equal(templateForTags({ shop: 'supermarket', name: 'AH XL' }), 'ah');
  assert.equal(templateForTags({ shop: 'convenience', name: 'AH to go' }), 'ah');
  assert.equal(templateForTags({ shop: 'supermarket', operator: 'Albert Heijn', name: 'Supermarkt' }), 'ah');
  assert.equal(templateForTags({ shop: 'supermarket', short_name: 'AH', name: 'Supermarkt West' }), 'ah');

  // Ekoplaza & Ekoplaza Foodmarqt with branch suffixes and shop=organic
  assert.equal(retailChainForTags({ shop: 'supermarket', name: 'Ekoplaza' }), 'ekoplaza');
  assert.equal(retailChainForTags({ shop: 'organic', name: 'Ekoplaza Waterlooplein' }), 'ekoplaza');
  assert.equal(retailChainForTags({ shop: 'supermarket', name: 'Ekoplaza Foodmarqt Bilderdijkstraat' }), 'ekoplaza-foodmarqt');
  assert.equal(supermarketChainForTags({ shop: 'organic', name: 'Ekoplaza' }), 'ekoplaza');
  assert.ok(CHAINS_OWN_FRONT.has('ekoplaza'));
  assert.ok(CHAINS_OWN_FRONT.has('ekoplaza-foodmarqt'));

  // Intertoys & Intertoys XL with branch suffixes
  assert.equal(retailChainForTags({ shop: 'toys', name: 'Intertoys' }), 'intertoys');
  assert.equal(retailChainForTags({ shop: 'toys', name: 'Intertoys Bilderdijkstraat' }), 'intertoys');
  assert.equal(retailChainForTags({ shop: 'toys', name: 'Intertoys XL Amsterdam' }), 'intertoys-xl');
  assert.ok(CHAINS_OWN_FRONT.has('intertoys'));
});

test('Trade classification: Coolblue appliance (8318be3f), Giant bike (c7d09365), cafe vs brownBar (932fe565), butcher (d693c28e)', () => {
  // Coolblue even when mis-tagged as mobile_phone or computer in OSM
  assert.equal(refinedTemplateForTags({ shop: 'mobile_phone', name: 'Coolblue' }), 'appliance');
  assert.equal(refinedTemplateForTags({ shop: 'computer', name: 'Coolblue Amsterdam' }), 'appliance');
  assert.equal(refinedTemplateForTags({ shop: 'electronics', 'brand:wikidata': 'Q4992516', name: 'Coolblue' }), 'appliance');

  // Giant bike shop even when tagged shop=sports
  assert.equal(templateForTags({ shop: 'bicycle', name: 'Giant Store Amsterdam' }), 'bike');
  assert.equal(templateForTags({ shop: 'sports', name: 'Giant Flagship Store' }), 'bike');

  // Specialty cafe / coffee bar must not classify as brownBar
  assert.notEqual(templateForTags({ amenity: 'bar', name: 'Uncommon Coffee Roasters' }), 'brownBar');
  assert.notEqual(templateForTags({ amenity: 'bar', name: 'Matcha Bar' }), 'brownBar');
  assert.notEqual(templateForTags({ amenity: 'cafe', name: 'Café Espresso', cuisine: 'coffee;bakery' }), 'brownBar');
  assert.equal(templateForTags({ amenity: 'pub', name: 'Café Hoppe' }), 'brownBar');

  // Dutch butcher even when tagged shop=meat / shop=deli + Slagerij
  assert.equal(templateForTags({ shop: 'butcher', name: 'Slagerij Vet' }), 'butcher');
  assert.equal(templateForTags({ shop: 'meat', name: 'Keurslagerij De Vries' }), 'butcher');
  assert.equal(templateForTags({ shop: 'deli', name: 'Slagerij West' }), 'butcher');
});
