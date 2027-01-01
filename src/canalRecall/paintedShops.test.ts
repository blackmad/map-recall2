// Lane 2d-f: no painted shops (paintedShops.ts). The 2026-12-17 sweep's examples: groundShop 0363100012171479
// (Oudezijds, 4.90120, 52.37299, a sign read's unsigned shop) and shopCafe 0363100012161366 (4.89124, 52.35112).
//   node --import tsx --test src/canalRecall/paintedShops.test.ts
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { footprintCentre, PAINTED_TEMPLATE, paintedShopColour, paintedShopRow, paintedShopsOn } from './paintedShops.js';
import { decorateShopfront, setShopTemplates, setShopfronts, type ShopTemplateExtract, type ShopfrontExtract } from './shopfronts.js';
import { buildFeatureChunk, meshBuildingFor } from './threeBuildingFeatures.js';
import { RETAIL_TEMPLATES, RETAIL_HELD, realAccepted } from './retailTemplates.js';
import { SHOP_KINDS } from './bayTextures.js';

const EX = 'public/data/extracts/amsterdam';
const templates = JSON.parse(readFileSync(`${EX}/shop-templates.json`, 'utf8')) as ShopTemplateExtract;
// The two examples have a verdict since settle-trades.ts (a name, a house); here they stand as they did, a painted kind and no more.
for (const p of ['NL.IMBAG.Pand.0363100012171479', 'NL.IMBAG.Pand.0363100012161366']) { delete templates.buildings[p]; templates.quiet = templates.quiet?.filter(q => q !== p); }
const shopfronts = JSON.parse(readFileSync(`${EX}/shopfronts.json`, 'utf8')) as ShopfrontExtract;
const g = globalThis as Record<string, unknown>;

const GROUND_SHOP = { type: 'Feature' as const, properties: { id: 'NL.IMBAG.Pand.0363100012171479', tier: 3, minHeight: 0, height: 15.08 } as Record<string, unknown>,
  geometry: { type: 'Polygon', coordinates: [[[4.901198, 52.37305], [4.901197, 52.373049], [4.901175, 52.373001], [4.901176, 52.373001], [4.901489, 52.372831], [4.901536, 52.372864], [4.901198, 52.37305]]] } };
const CAFE = { type: 'Feature' as const, properties: { id: 'NL.IMBAG.Pand.0363100012161366', tier: 3, minHeight: 0, height: 16.69 } as Record<string, unknown>,
  geometry: { type: 'Polygon', coordinates: [[[4.891287, 52.35112], [4.891278, 52.351152], [4.891118, 52.351135], [4.891075, 52.351113], [4.891164, 52.351049], [4.89128, 52.351107], [4.891287, 52.35112]]] } };
/** A canal-house facade as the game's enrichers leave it (singleStoreyExtras.test.ts), so the mesher draws walls. */
const FACADE = { facadeStyle: 'canal', facade: 'canal-priorBrickRed', sideColour: '#8c5b4d', groundColour: '#8c5b4d', groundFloorHeightM: 3.2, constructionYear: 1890 };

const withFlag = <T>(on: boolean | undefined, fn: () => T): T => {
  const was = g.__canalRecallPaintedShops;
  if (on === undefined) delete g.__canalRecallPaintedShops; else g.__canalRecallPaintedShops = on;
  try { return fn(); } finally { if (was === undefined) delete g.__canalRecallPaintedShops; else g.__canalRecallPaintedShops = was; }
};

test('flag: on by default; the global wins', () => {
  assert.equal(withFlag(undefined, paintedShopsOn), process.env.PAINTED_SHOPS !== '0');
  assert.equal(withFlag(false, paintedShopsOn), false);
});

test('every painted kind maps to a template the mesher draws, with no fixed word (unnamed shops stay unlettered)', () => {
  for (const kind of SHOP_KINDS) {
    const t = PAINTED_TEMPLATE[kind];
    assert.ok((RETAIL_TEMPLATES as readonly string[]).includes(t), `${kind} -> ${t}`);
    assert.ok(!RETAIL_HELD.includes(t) || realAccepted(t), `${t} drawn`);
  }
  assert.equal(PAINTED_TEMPLATE.shopCafe, 'eatery'); assert.equal(PAINTED_TEMPLATE.shopBar, 'brownBar');
  assert.equal(PAINTED_TEMPLATE.groundShop, 'famGoods'); assert.equal(PAINTED_TEMPLATE.shopBike, 'bike');
});

test('the row: the OSM point first, else the footprint centre; nothing for a row, a quiet pand or a dropped chain pand', () => {
  const c = footprintCentre(GROUND_SHOP.geometry)!;
  assert.ok(Math.abs(c[0] - 4.90129) < 1e-4 && Math.abs(c[1] - 52.37296) < 1e-4, String(c));
  assert.equal(footprintCentre({ type: 'Polygon', coordinates: [[[100, 200], [300, 200], [300, 400]]] }), null, 'local metres are not a footprint');
  assert.equal(footprintCentre(null), null);
  assert.deepEqual(paintedShopRow({ shopKind: 'shopCafe', shopSignature: [4.89, 52.35] }, GROUND_SHOP.geometry, false), ['eatery', 4.89, 52.35]);
  assert.deepEqual(paintedShopRow({ shopKind: 'groundShop' }, GROUND_SHOP.geometry, false), ['famGoods', c[0], c[1]]);
  assert.equal(paintedShopRow({ shopKind: 'groundShop', shopTemplate: ['eatery', 4.9, 52.3] }, GROUND_SHOP.geometry, false), null);
  assert.equal(paintedShopRow({ shopQuiet: true }, GROUND_SHOP.geometry, false), null);
  assert.equal(paintedShopRow({ shopKind: 'shopWindow' }, GROUND_SHOP.geometry, true), null, 'the store front is on a sibling');
  assert.equal(paintedShopRow({ shopKind: 'shopWindow', shopChain: ['ah', 4.9, 52.3] }, GROUND_SHOP.geometry, false), null);
  assert.equal(paintedShopRow({ shopKind: 'groundShop' }, null, false), null, 'no point, no front');
});

test('decorator: the sweep examples take a template row with the flag, none without', () => {
  setShopfronts(shopfronts); setShopTemplates(templates);
  try {
    const on = withFlag(true, () => decorateShopfront(GROUND_SHOP).properties);
    assert.equal((on.shopTemplate as unknown[])[0], 'famGoods'); assert.equal(on.shopPainted, 'groundShop'); assert.equal(on.shopKind, 'groundShop');
    assert.equal((on.shopTemplate as unknown[]).length, 3, 'no word');
    const cafe = withFlag(true, () => decorateShopfront(CAFE).properties);
    assert.equal((cafe.shopTemplate as unknown[])[0], 'eatery'); assert.equal(cafe.shopPainted, 'shopCafe');
    const off = withFlag(false, () => decorateShopfront(GROUND_SHOP).properties);
    assert.equal(off.shopTemplate, undefined); assert.equal(off.shopPainted, undefined); assert.equal(off.shopKind, 'groundShop');
  } finally { setShopfronts(null); setShopTemplates(null); }
});

test('mesher: the stamped front draws with the flag; off (or a quiet spec) is byte-identical to no stamp', () => {
  setShopfronts(shopfronts); setShopTemplates(templates);
  try {
    const stamped = withFlag(true, () => decorateShopfront({ ...GROUND_SHOP, properties: { ...GROUND_SHOP.properties, ...FACADE } as Record<string, unknown> }));
    const plain = withFlag(false, () => decorateShopfront({ ...GROUND_SHOP, properties: { ...GROUND_SHOP.properties, ...FACADE } as Record<string, unknown> }));
    assert.ok(stamped.properties.shopTemplate && !plain.properties.shopTemplate);
    const onChunk = withFlag(true, () => buildFeatureChunk([stamped], 'photo', 'walls'));
    const offChunk = withFlag(false, () => buildFeatureChunk([stamped], 'photo', 'walls'));
    const before = withFlag(false, () => buildFeatureChunk([plain], 'photo', 'walls'));
    for (const k of ['positions', 'uvs', 'layers', 'tints', 'accents', 'indices'] as const) assert.deepEqual([...offChunk[k]], [...before[k]], `off: the stamp is ignored (${k})`);
    assert.ok(onChunk.positions.length > before.positions.length, `the template front adds geometry (${onChunk.positions.length} vs ${before.positions.length})`);
    const quiet = withFlag(true, () => buildFeatureChunk([{ ...stamped, properties: { ...stamped.properties, specShop: false } }], 'photo', 'walls'));
    const quietBefore = withFlag(false, () => buildFeatureChunk([{ ...plain, properties: { ...plain.properties, specShop: false } }], 'photo', 'walls'));
    assert.deepEqual([...quiet.positions], [...quietBefore.positions], 'a HouseSpec quiet ground storey draws no front');
  } finally { setShopfronts(null); setShopTemplates(null); }
});

test('the business colour: on the board, lettered to read, and on the awning only when the business states it', () => {
  assert.deepEqual(paintedShopColour('#00A0E2', true), { board: { fascia: '#00a0e2', letters: '#2b2724' }, awning: '#00a0e2' });
  // David 2026-12-22 (De Clercqstraat 46): no awning in a colour picked by the name.
  assert.deepEqual(paintedShopColour('#4B2C5E', true), { board: { fascia: '#4b2c5e', letters: '#f4f1ea' } });
  assert.deepEqual(paintedShopColour('#d6c7a1', false), { board: { fascia: '#d6c7a1', letters: '#2b2724' } });
  for (const bad of [undefined, null, 'purple', '#abc', 7]) assert.equal(paintedShopColour(bad, true), null);
});

test('Ferdinand Bolstraat café (0363100012161366): its purple band carries to the eatery front, a picked colour hangs no awning; off draws no front', () => {
  setShopfronts(shopfronts); setShopTemplates(templates);
  try {
    const cafe = { ...CAFE, properties: { ...CAFE.properties, ...FACADE } as Record<string, unknown> };
    const on = withFlag(true, () => meshBuildingFor(decorateShopfront(cafe) as Parameters<typeof meshBuildingFor>[0], 'photo'))!;
    const colour = withFlag(true, () => decorateShopfront(cafe).properties.shopColour) as string;
    assert.match(colour, /^#[0-9a-f]{6}$/);
    assert.equal(on.retailFront?.template, 'eatery');
    assert.equal(on.retailFront?.board?.fascia, colour, 'the board in the business colour');
    assert.equal(on.retailFront?.awning, undefined, 'its colour is picked by the name, so no awning takes it');
    assert.equal(on.accentHex, colour, 'the other shop cells keep it too');
    const off = withFlag(false, () => meshBuildingFor(decorateShopfront(cafe) as Parameters<typeof meshBuildingFor>[0], 'photo'))!;
    assert.equal(off.retailFront, undefined);
    assert.equal(off.signature?.hex, colour, 'off: the painted look and its signature as before');
  } finally { setShopfronts(null); setShopTemplates(null); }
});
