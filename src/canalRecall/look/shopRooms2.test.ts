// Lane shop-interiors-20261211: `?shopRooms2=1` room families (look/shopRoomAtlas.ts). Off: the twelve rooms, three
// layers and every template's room exactly as before; on: eight more rooms in two more layers, and the 12-11 ride
// notes' shops take them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCanvas } from '@napi-rs/canvas';
import type { Ctx2D } from '../retailGoods.js';
import { RETAIL_TEMPLATES } from '../retailTemplates.js';
import { paintShopRoomLayer, roomFamilyForTemplate, roomOverGoods, SHOP_ROOM_FAMILIES, SHOP_ROOM_FAMILIES_2, SHOP_ROOM_LAYERS, SHOP_ROOM_WARMTH, shopRoomCell, shopRoomFamilies, shopRoomLayers } from './shopRoomAtlas.js';

const g = globalThis as { __canalRecallShopRooms2?: boolean };
function withRooms2<T>(on: boolean, f: () => T): T {
  const was = g.__canalRecallShopRooms2;
  g.__canalRecallShopRooms2 = on;
  try { return f(); } finally { if (was === undefined) delete g.__canalRecallShopRooms2; else g.__canalRecallShopRooms2 = was; }
}

test('off: twelve families, three layers, every template keeps its room and cell', () => {
  const before = withRooms2(false, () => RETAIL_TEMPLATES.map(t => [t, roomFamilyForTemplate(t), JSON.stringify(shopRoomCell(roomFamilyForTemplate(t)))]));
  assert.equal(withRooms2(false, () => shopRoomFamilies().length), 12);
  assert.equal(withRooms2(false, () => shopRoomLayers()), SHOP_ROOM_LAYERS);
  assert.equal(SHOP_ROOM_LAYERS, 3);
  for (const [, fam] of before) assert.ok((SHOP_ROOM_FAMILIES as readonly string[]).includes(fam), fam);
  assert.equal(withRooms2(false, () => roomOverGoods('ah', 'aisles')), false);
});

test('on: twenty families in five layers; the first twelve keep their page and cell', () => {
  withRooms2(true, () => {
    assert.equal(shopRoomFamilies().length, 20);
    assert.equal(shopRoomLayers(), 5);
    for (const [i, f] of SHOP_ROOM_FAMILIES.entries()) assert.deepEqual(shopRoomCell(f), { page: Math.floor(i / 4), sub: i % 4 });
    const cells = new Set(SHOP_ROOM_FAMILIES_2.map(f => JSON.stringify(shopRoomCell(f))));
    assert.equal(cells.size, 8);
    for (const f of SHOP_ROOM_FAMILIES_2) { assert.ok(shopRoomCell(f).page >= 3); assert.ok(SHOP_ROOM_WARMTH[f] > 0.7, f); }
  });
});

test('on: the ride notes\' shops take their trade\'s room', () => {
  withRooms2(true, () => {
    // 27636aa8 Wash-o-Matic, ee4d4a77 Makelaar Bert, c544841b Trakteren, 8318be3f Coolblue, 3ae2d40e Manoto, 2011111c Pamela
    assert.equal(roomFamilyForTemplate('laundry', 'laundry'), 'laundromat');
    assert.equal(roomFamilyForTemplate('famServices'), 'officeDesks');
    assert.equal(roomFamilyForTemplate('coffeeBar', 'cafe'), 'specialtyCoffee');
    assert.equal(roomFamilyForTemplate('appliance'), 'applianceShowroom');
    assert.equal(roomFamilyForTemplate('electronics', 'phones'), 'pharmacyClean');
    assert.equal(roomFamilyForTemplate('eatery', 'dining'), 'diningRoom');
    assert.equal(roomFamilyForTemplate('queerBar'), 'cocktailGlow');
    assert.equal(roomFamilyForTemplate('lighting'), 'lightingShop');
    // A chain café (Starbucks) and a phone shop stay as they were.
    assert.equal(roomFamilyForTemplate('cafe'), 'takeawayCounter');
    assert.equal(roomFamilyForTemplate('phone'), 'pharmacyClean');
    // AH draws its (repainted) supermarket room in place of the grey aisle goods cell; a bakery keeps its bread.
    assert.equal(roomOverGoods('ah', 'aisles'), true);
    assert.equal(roomOverGoods('bakery', 'bread'), false);
  });
});

test('every room paints on a real canvas, flag off and on, and the new rooms are lighter than the old dark ones', () => {
  const mean = (on: boolean, fam: (typeof SHOP_ROOM_FAMILIES)[number] | (typeof SHOP_ROOM_FAMILIES_2)[number]): number => withRooms2(on, () => {
    const size = 512, c = createCanvas(size, size), e = createCanvas(size, size);
    const { page, sub } = shopRoomCell(fam);
    paintShopRoomLayer(c.getContext('2d') as unknown as Ctx2D, e.getContext('2d') as unknown as Ctx2D, page, size);
    const x = (sub % 2) * 256, y = Math.floor(sub / 2) * 256, d = c.getContext('2d').getImageData(x, y, 128, 256).data;
    let s = 0; for (let i = 0; i < d.length; i += 4) s += (d[i] + d[i + 1] + d[i + 2]) / 3;
    return s / (d.length / 4);
  });
  const offAh = mean(false, 'supermarketAisle'), onAh = mean(true, 'supermarketAisle');
  const offBar = mean(false, 'brownCafeAmber'), onBar = mean(true, 'brownCafeAmber');
  assert.ok(onAh > offAh + 40, `supermarket ${offAh.toFixed(0)} -> ${onAh.toFixed(0)}`);
  assert.ok(onBar > offBar + 25, `brown café ${offBar.toFixed(0)} -> ${onBar.toFixed(0)}`);
  for (const f of SHOP_ROOM_FAMILIES_2) assert.ok(mean(true, f) > 40, f);
});
