// Lane shop-interiors-20261211 (default on; `?shopRooms2=0` / SHOP_ROOMS2=0 off): 24 room families across 6 layers
// (look/shopRoomAtlas.ts). Off: the twelve rooms, three layers and every template's room exactly as before; on: twelve
// more rooms in three more layers, and the ride notes' + specialized trades' shops take their room.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCanvas } from '@napi-rs/canvas';
import type { Ctx2D } from '../retailGoods.js';
import { RETAIL_TEMPLATES } from '../retailTemplates.js';
import { retailLogoLayer } from '../retailLogos.js';
import { retailPageCount } from '../retailPages.js';
import { paintShopRoomLayer, roomFamily2, roomFamilyForTemplate, roomOverGoods, SHOP_ROOM_FAMILIES, SHOP_ROOM_FAMILIES_2, SHOP_ROOM_LAYERS, SHOP_ROOM_WARMTH, shopRoomCell, shopRoomFamilies, shopRoomLayers, shopRooms2Enabled, shopRooms2On } from './shopRoomAtlas.js';

const g = globalThis as { __canalRecallShopRooms2?: boolean };
function withRooms2<T>(on: boolean, f: () => T): T {
  const was = g.__canalRecallShopRooms2;
  g.__canalRecallShopRooms2 = on;
  try { return f(); } finally { if (was === undefined) delete g.__canalRecallShopRooms2; else g.__canalRecallShopRooms2 = was; }
}

test('flag: default on, ?shopRooms2=0 and SHOP_ROOMS2=0 turn it off', () => {
  assert.equal(shopRooms2Enabled(null, null), true);
  assert.equal(shopRooms2Enabled('?a=1&shopRooms2=1', null), true);
  assert.equal(shopRooms2Enabled('?shopRooms2=0', '1'), false);
  assert.equal(shopRooms2Enabled(null, '0'), false);
  assert.equal(shopRooms2On(), true);
});

test('off: twelve families, three layers, every template keeps its room and cell', () => {
  const before = withRooms2(false, () => RETAIL_TEMPLATES.map(t => [t, roomFamilyForTemplate(t), JSON.stringify(shopRoomCell(roomFamilyForTemplate(t)))]));
  assert.equal(withRooms2(false, () => shopRoomFamilies().length), 12);
  assert.equal(withRooms2(false, () => shopRoomLayers()), SHOP_ROOM_LAYERS);
  assert.equal(SHOP_ROOM_LAYERS, 3);
  for (const [, fam] of before) assert.ok((SHOP_ROOM_FAMILIES as readonly string[]).includes(fam), fam);
  assert.equal(withRooms2(false, () => roomOverGoods('ah', 'aisles')), false);
});

test('on (default): twenty-four families in six layers; first twelve keep page/cell; last retail layer < 256', () => {
  assert.equal(shopRoomFamilies().length, 24);
  assert.equal(shopRoomLayers(), 6);
  assert.equal(SHOP_ROOM_FAMILIES_2.length, 12);
  for (const [i, f] of SHOP_ROOM_FAMILIES.entries()) assert.deepEqual(shopRoomCell(f), { page: Math.floor(i / 4), sub: i % 4 });
  const cells = new Set(SHOP_ROOM_FAMILIES_2.map(f => JSON.stringify(shopRoomCell(f))));
  assert.equal(cells.size, 12);
  for (const f of SHOP_ROOM_FAMILIES_2) {
    assert.ok(shopRoomCell(f).page >= 3 && shopRoomCell(f).page <= 5, f);
    assert.ok(SHOP_ROOM_WARMTH[f] > 0.72, `${f} warmth ${SHOP_ROOM_WARMTH[f]}`);
  }
  const lastLayer = retailLogoLayer() + retailPageCount(true) - 1;
  assert.ok(lastLayer < 256, `last retail layer ${lastLayer} must fit in Uint8Array`);
});

test('on: the ride notes\' and specialized trades\' shops take their trade\'s room', () => {
  // 27636aa8 Wash-o-Matic, ee4d4a77 Makelaar Bert, c544841b Trakteren, 8318be3f Coolblue, 3ae2d40e Manoto, 2011111c Pamela
  assert.equal(roomFamilyForTemplate('laundry', 'laundry'), 'laundromat');
  assert.equal(roomFamilyForTemplate('famServices'), 'officeDesks');
  assert.equal(roomFamilyForTemplate('coffeeBar', 'cafe'), 'specialtyCoffee');
  assert.equal(roomFamilyForTemplate('appliance'), 'applianceShowroom');
  assert.equal(roomFamilyForTemplate('electronics', 'phones'), 'pharmacyClean');
  assert.equal(roomFamilyForTemplate('eatery', 'dining'), 'diningRoom');
  assert.equal(roomFamilyForTemplate('queerBar'), 'cocktailGlow');
  assert.equal(roomFamilyForTemplate('lighting'), 'lightingShop');
  // Four new parallax rooms
  assert.equal(roomFamilyForTemplate('fitness'), 'gymFitness');
  assert.equal(roomOverGoods('fitness'), true);
  for (const t of ['dentalClinic', 'veterinary', 'practice', 'famHealth'] as const) {
    assert.equal(roomFamilyForTemplate(t), 'medicalClinic', t);
    assert.equal(roomOverGoods(t), true, t);
  }
  assert.equal(roomFamilyForTemplate('garage'), 'autoWorkshop');
  assert.equal(roomFamilyForTemplate('locksmith', 'goodsMixed'), 'autoWorkshop');
  assert.equal(roomOverGoods('locksmith', 'goodsMixed'), true);
  assert.equal(roomFamilyForTemplate('hotel', 'dining'), 'hotelLobby');
  assert.equal(roomOverGoods('hotel', 'dining'), true);
  assert.equal(roomFamilyForTemplate('famFood', 'deli'), 'organicMarket');
  assert.equal(roomOverGoods('famFood', 'deli'), true);
  // Shops whose 2D goods cells remain active stay off roomFamily2
  assert.equal(roomFamily2('chocolatier', 'deli'), null);
  assert.equal(roomOverGoods('chocolatier', 'deli'), false);
  assert.equal(roomFamilyForTemplate('chocolatier', 'deli'), 'warmBakery');
  assert.equal(roomFamily2('sportsShop', 'sports'), null);
  assert.equal(roomOverGoods('sportsShop', 'sports'), false);
  // A chain café (Starbucks) and a phone shop stay as they were.
  assert.equal(roomFamilyForTemplate('cafe'), 'takeawayCounter');
  assert.equal(roomFamilyForTemplate('phone'), 'pharmacyClean');
  // AH draws its (repainted) supermarket room in place of the grey aisle goods cell; a bakery keeps its bread.
  assert.equal(roomOverGoods('ah', 'aisles'), true);
  assert.equal(roomOverGoods('bakery', 'bread'), false);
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

  // Verify the 4 new families paint rich floor/ceiling/side details, green emissive masks, and red mid-plane silhouettes.
  for (const fam of ['gymFitness', 'medicalClinic', 'autoWorkshop', 'hotelLobby'] as const) {
    const size = 512, c = createCanvas(size, size), e = createCanvas(size, size);
    const { page, sub } = shopRoomCell(fam);
    paintShopRoomLayer(c.getContext('2d') as unknown as Ctx2D, e.getContext('2d') as unknown as Ctx2D, page, size);
    const x = (sub % 2) * 256, y = Math.floor(sub / 2) * 256;
    const em = e.getContext('2d').getImageData(x, y, 256, 256).data;
    const colRight = c.getContext('2d').getImageData(x + 128, y, 128, 256).data;
    let redCount = 0, greenCount = 0, rightLum = 0;
    for (let i = 0; i < em.length; i += 4) {
      if (em[i] > 20) redCount++;
      if (em[i + 1] > 20) greenCount++;
    }
    for (let i = 0; i < colRight.length; i += 4) rightLum += (colRight[i] + colRight[i + 1] + colRight[i + 2]) / 3;
    assert.ok(redCount > 50, `${fam}: expected mid-plane red pixels, got ${redCount}`);
    assert.ok(greenCount > 50, `${fam}: expected emissive green pixels, got ${greenCount}`);
    assert.ok(rightLum / (colRight.length / 4) > 40, `${fam}: expected lit side/ceiling/floor`);
  }
});

// 2026-12-22: the appliance room's drum ring came out at radius -0.2 in the 128 px layers a phone uses. A browser canvas
// throws on that, the whole facade atlas was rejected, and phones drew no ordinary house.
test('every room page paints at every layer size without a radius a browser refuses', () => {
  const strict = (ctx: object): Ctx2D => new Proxy(ctx, {
    get(target, key) {
      const value = Reflect.get(target, key);
      if (typeof value !== 'function') return value;
      return (...args: number[]) => {
        const radii = key === 'arc' ? [args[2]] : key === 'ellipse' ? [args[2], args[3]] : key === 'createRadialGradient' ? [args[2], args[5]] : [];
        for (const r of radii) assert.ok(r >= 0, `${String(key)} with radius ${r}`);
        return value.apply(target, args);
      };
    },
    set: (target, key, value) => Reflect.set(target, key, value),
  }) as unknown as Ctx2D;
  for (const size of [128, 256, 512]) for (let page = 0; page < shopRoomLayers(); page++) {
    paintShopRoomLayer(strict(createCanvas(size, size).getContext('2d')), strict(createCanvas(size, size).getContext('2d')), page, size);
  }
});
