// Lane r25-c-shop-looks-20261129: round 4 of the independents (retailIndependents.ts INDIE_R4, the trade families and
// the salon's fourth look). `?retailIndie3=0` is byte-identical to round 3: nothing new is classified, a staged round-4
// row draws the plain pui it had, the salon keeps round 3's held state and the goods2 layer keeps its ground.
//   node --import tsx --test src/canalRecall/retailIndie3.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { retailIndie3Enabled } from './retailIndie3.js';
import { INDIE_LOOKS, INDIE_R4, INDIE_R4_ACCEPTED, SALON4_ACCEPTED, indieDrawn, indieR4ForTags } from './retailIndependents.js';
import { TEMPLATE_LOOKS, templateForTags } from './retailTemplates.js';
import { GOODS_KINDS_2, goodsCell } from './retailGoods.js';
import { ORIGIN, meshBuildingFor, type Feature } from './threeBuildingFeatures.js';

type G = Record<string, boolean | undefined>;
const g = globalThis as unknown as G;
const withFlags = <T>(flags: Record<string, boolean>, f: () => T): T => { for (const [k, v] of Object.entries(flags)) g[k] = v; try { return f(); } finally { for (const k of Object.keys(flags)) delete g[k]; } };
const on = <T>(f: () => T) => withFlags({ __canalRecallRetailReal: true, __canalRecallRetailIndie3: true }, f);
const off = <T>(f: () => T) => withFlags({ __canalRecallRetailReal: true, __canalRecallRetailIndie3: false }, f);
const KX = 111_320 * Math.cos(ORIGIN.lat * Math.PI / 180), KY = 110_540;
const box = (x: number, y: number, w: number, d: number): number[][] => [[x, y], [x + w, y], [x + w, y + d], [x, y + d], [x, y]].map(([a, b]) => [ORIGIN.lng + a / KX, ORIGIN.lat + b / KY]);
const shop = (id: string, extra: Record<string, unknown>): Feature => ({ type: 'Feature', properties: { id: `NL.IMBAG.Pand.${id}`, height: 14, minHeight: 0, shopKind: 'shopWindow', ...extra }, geometry: { type: 'Polygon', coordinates: [box(0, 0, 7, 12)] } } as unknown as Feature);

test('flag: on by default, URL beats env', () => {
  assert.equal(retailIndie3Enabled(null, null), true);
  assert.equal(retailIndie3Enabled('', '0'), false);
  assert.equal(retailIndie3Enabled('?retailIndie3=0', '1'), false);
  assert.equal(retailIndie3Enabled('?a=1&retailIndie3=1', '0'), true);
});

// The pilot street (Jan Pieter Heijestraat) and the census's named fronts: the trade each now draws.
test('named fronts take their round-4 template; off they take none', () => {
  const cases: Array<[string, Record<string, string>, string]> = [
    ['Drogisterij Body & Beauty, JPH 0363100012164223', { shop: 'chemist', name: 'Drogisterij Body & Beauty' }, 'drugstore'],
    ['J&B craft drinks, JPH', { shop: 'beverages', name: 'J&B craft drinks' }, 'wineShop'],
    ['Fight Fans, JPH 0363100012154204', { shop: 'sports', name: 'Fight Fans' }, 'sportsShop'],
    ['Speijers Platen, JPH 0363100012166333', { shop: 'music', name: 'Speijers Platen' }, 'recordShop'],
    ['Run2Day, Overtoom 0363100012089160', { shop: 'sports', name: 'Run2Day' }, 'sportsShop'],
    ['Lilian optiek, Overtoom 0363100012233602', { shop: 'optician', name: 'Lilian optiek' }, 'opticien'],
    ['PC Dokter, Overtoom 0363100012163885', { shop: 'computer', name: 'PC Dokter' }, 'electronics'],
    ['Under the Grapevine, Overtoom 0363100012085192', { shop: 'wine', name: 'Under the Grapevine' }, 'wineShop'],
    ['Gallery 100, Haarlemmerstraat 0363100012179725', { shop: 'art', name: 'Gallery 100' }, 'gallery'],
    ['Olives & More, Overtoom 0363100012114104', { shop: 'deli', name: 'Olives & More' }, 'deli'],
    ['Maestro Kledingreparatie, Haarlemmerdijk 0363100012176102', { shop: 'tailor', name: 'Maestro Kledingreparatie' }, 'tailor'],
    ['Contempera, Overtoom 0363100012107058', { shop: 'houseware', name: 'Contempera' }, 'homeShop'],
    ['ReLove Outlet, Albert Cuypstraat 0363100012158056', { shop: 'second_hand', name: 'ReLove Outlet' }, 'secondHand'],
    ['a dentist', { amenity: 'dentist', name: 'Tandarts Kinker' }, 'dentalClinic'],
    ['a physio from the broad cache (round 4b)', { healthcare: 'physiotherapist', name: 'Fysio Kinker' }, 'famHealth'],
    ['a cocktail bar', { amenity: 'bar', bar: 'cocktail', name: 'Lounge 21' }, 'cocktailBar'],
    ['a chocolatier', { shop: 'chocolate', name: 'Puccini Bomboni' }, 'chocolatier'],
    ['a toy shop', { shop: 'toys', name: 'Mechanisch Speelgoed' }, 'toyShop'],
    ['a hotel', { tourism: 'hotel', name: 'Hotel Mercier' }, 'hotel'],
  ];
  for (const [what, tags, t] of cases) {
    on(() => assert.equal(templateForTags(tags), t, what));
    off(() => assert.equal(templateForTags(tags), null, what));
  }
  // Not a trade: a vacant or disused unit stays the plain pui; chains and older rounds keep theirs.
  on(() => {
    assert.equal(indieR4ForTags({ shop: 'vacant' }), null);
    assert.equal(templateForTags({ shop: 'yes', 'disused:shop': 'clothes' }), null);
    assert.equal(templateForTags({ shop: 'chemist', name: 'Etos', brand: 'Etos' }), 'etos');
    assert.equal(templateForTags({ shop: 'jewelry', name: 'Gems by Shy' }), 'jeweller');
    assert.equal(templateForTags({ shop: 'bicycle', name: 'Wiel tot wiel' }), 'bike');
  });
});

test('round 4 draws only with the flag on and an accepted look', () => {
  for (const t of INDIE_R4) {
    on(() => assert.equal(indieDrawn(t), INDIE_R4_ACCEPTED.has(t), t));
    off(() => assert.equal(indieDrawn(t), false, t));
  }
  on(() => assert.equal(indieDrawn('beautySalon'), SALON4_ACCEPTED));
  off(() => assert.equal(indieDrawn('beautySalon'), false));
});

test('salon 4: the pand keeps its frame, a small light name on a warm dark board, the dim treatment room', () => {
  if (!SALON4_ACCEPTED) return;
  on(() => {
    const l = TEMPLATE_LOOKS.beautySalon;
    assert.equal(l.frame, undefined); assert.equal(l.board, undefined); assert.equal(l.glassWord, undefined);
    assert.equal(l.goods, 'beautyDim'); assert.equal(l.lit, false); assert.ok(l.letterM! <= 0.5);
  });
});

test('goods2: gallery and goodsMixed take the last two cells, no earlier cell moves', () => {
  assert.deepEqual(GOODS_KINDS_2.slice(0, 7), ['dining', 'jewels', 'furnishing', 'laundry', 'fish', 'beauty', 'beautyDim']);
  assert.equal(GOODS_KINDS_2.length, 9);
  const r = goodsCell('goodsMixed').rect; assert.ok(r[0] > 0.66 && r[1] < 0.34);
});

// Byte-identity with the flag off: a staged round-4 row meshes exactly as the pand without the row.
test('off: a staged round-4 row meshes as the plain pand (each template)', () => {
  for (const t of INDIE_R4) {
    const id = '0363100012154204';
    const a = off(() => JSON.stringify(meshBuildingFor(shop(id, { shopTemplate: [t, ORIGIN.lng + 3.5 / KX, ORIGIN.lat, 'FIGHT FANS'] }), 'photo')));
    const b = off(() => JSON.stringify(meshBuildingFor(shop(id, {}), 'photo')));
    // A hotel has no shopfront to switch off: it carries its name for the plate on its wall, and nothing else.
    if (t === 'hotel') { const { hotelName, ...rest } = JSON.parse(a); assert.equal(hotelName?.word, 'FIGHT FANS'); assert.equal(JSON.stringify(rest), b, t); continue; }
    assert.equal(a, b, t);
  }
  // And the salon off is as round 3 left it (held: the plain pand).
  const s = off(() => JSON.stringify(meshBuildingFor(shop('0363100012236504', { shopTemplate: ['beautySalon', ORIGIN.lng + 3.5 / KX, ORIGIN.lat, 'VERANDA'] }), 'photo')));
  assert.equal(s, off(() => JSON.stringify(meshBuildingFor(shop('0363100012236504', {}), 'photo'))));
});

test('on: a round-4 row draws its front (more triangles than the plain pand)', () => {
  const id = '0363100012154204';
  const a = on(() => meshBuildingFor(shop(id, { shopTemplate: ['sportsShop', ORIGIN.lng + 3.5 / KX, ORIGIN.lat, 'FIGHT FANS'] }), 'photo'));
  const b = on(() => meshBuildingFor(shop(id, {}), 'photo'));
  assert.notEqual(JSON.stringify(a), JSON.stringify(b));
});

// Round 4b: the drugstore's dark board (the green one lost 1-2) and the wine shop with no board (the board lost 0-1).
test('round 4b looks: a dark drugstore board; a wine front with no board, its name small on the dark head band', () => on(() => {
  const d = INDIE_LOOKS.drugstore, w = INDIE_LOOKS.wineShop;
  assert.ok(parseInt(d.fascia.slice(1, 3), 16) < 0x40, d.fascia); assert.equal(d.goods, 'cosmetics');
  assert.equal(w.board, 'frame'); assert.ok(parseInt(w.frame!.slice(1, 3), 16) < 0x40); assert.ok(w.letterM! <= 0.4);
}));
