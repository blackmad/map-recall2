import assert from 'node:assert/strict';
import test from 'node:test';
import { CHAIN_ROOMS } from './chainRooms.ts';
import { recipeFor } from './layout.ts';
import { listedRoom } from './listedRooms.ts';
import { LISTED_ROOMS } from './listedRooms.gen.ts';
import { PLANS, type Kind } from './plans.ts';
import { listedKind } from './shopSlot.ts';

const at = (template: string, name: string, fsq: string[] = [], osm: Record<string, string> = {}) => listedRoom(template, { name, fsq, osm });

test('a coffee bar, a café and a cannabis coffeeshop are three shops', () => {
  assert.deepEqual(at('coffeeBar', 'LATEI', ['Café', 'Coffee Shop'], { amenity: 'cafe' }), { kind: 'coffeeBar' });
  assert.equal(at('coffeeBar', 'DE HOEK', ['Café'], { amenity: 'cafe' }), null);
  assert.deepEqual(at('coffeeBar', 'BAR KAAT', ['Beer Bar']), { template: 'brownBar' });
  // Foursquare files these under Coffee Shop too.
  assert.deepEqual(at('coffeeBar', 'REEFER', ['Coffee Shop'], { amenity: 'cafe', cuisine: 'coffee_shop' }), { template: 'coffeeshop' });
  assert.deepEqual(at('coffeeBar', 'DUTCH FLOWERS COFFEE SHOP', [], { cuisine: 'coffee_shop' }), { template: 'coffeeshop' });
  assert.deepEqual(at('deli', 'RUM BABA', ['Coffee Shop', 'Café'], { shop: 'deli' }), { kind: 'coffeeBar' });
});
test('a place that cooks Surinamese or Indonesian food is no grocer and no burger bar', () => {
  assert.deepEqual(at('takeaway', 'WARUNG SWIETIE LELYDORP', ['Caribbean Restaurant'], { amenity: 'fast_food' }), { kind: 'warung' });
  assert.deepEqual(at('toko', 'SRIKANDI', ['Indonesian Restaurant'], { amenity: 'restaurant', cuisine: 'indonesian' }), { kind: 'warung' });
  assert.equal(at('toko', 'ALL WORLD TOKO', ['Grocery Store'], { shop: 'convenience' }), null);
  assert.ok(![...PLANS.warung.back, ...PLANS.warung.sides].some(id => /ledge|hatches|kitchen/.test(id)), 'no burger posters');
});
test('paint, wool, sunbeds and massage have rooms of their own', () => {
  assert.deepEqual(at('stationery', 'VAN BEEK ART SUPPLIES', [], { shop: 'craft' }), { kind: 'artSupplies' });
  assert.deepEqual(at('stationery', 'DE AFSTAP', ['Arts and Crafts Store'], { shop: 'wool' }), { kind: 'yarnShop' });
  assert.equal(at('stationery', 'MISC', ['Stationery Store'], { shop: 'stationery' }), null);
  assert.deepEqual(at('beautySalon', "SUNDAY'S", [], { shop: 'beauty' }), { kind: 'tanning' });
  assert.equal(at('beautySalon', "SUNNY'S BEAUTY SPOT", [], { shop: 'beauty' }), null);
  assert.ok(![...PLANS.tanning.back, ...PLANS.tanning.sides].includes('salon-products'), 'no wall of bottles');
  assert.ok(![...PLANS.iceCream.back, ...PLANS.iceCream.sides].includes('take-ledge'), 'no burgers at the ice cream parlour');
});
test('every listed room exists, furnishes, and reaches the shop by its name', () => {
  let n = 0;
  for (const [template, by] of Object.entries(LISTED_ROOMS)) for (const [kind, names] of Object.entries(by) as Array<[Kind, string]>) for (const name of names.split(' ')) { assert.ok(PLANS[kind], kind); assert.equal(listedKind(template, name), kind); assert.ok(!CHAIN_ROOMS[name]?.kind, `${name} is settled by hand and by list`); n++; }
  assert.ok(n > 500, String(n)); assert.equal(listedKind('deli', 'rum-baba'), 'coffeeBar');
  for (const k of ['warung', 'artSupplies', 'yarnShop', 'tanning', 'massage', 'coffeeBar', 'nutShop', 'smartshop'] as const) assert.ok(recipeFor(k, 'x', 1).palette.length >= 8, k);
});

test('instruments are not records, and a network is not a repairer (David 2026-12-23)', () => {
  const l = (name: string, osm: Record<string, string> = {}, ...fsq: string[]) => ({ name, osm, fsq });
  assert.deepEqual(listedRoom('recordShop', l('THE STRING', { shop: 'musical_instrument' }, 'Music Store')), { kind: 'guitars' });
  assert.deepEqual(listedRoom('recordShop', l('CLAVIS', { shop: 'musical_instrument' })), { kind: 'pianos' });
  assert.deepEqual(listedRoom('recordShop', l('HET STRIJKKWARTET', { shop: 'musical_instrument' })), { kind: 'instruments' });
  assert.equal(listedRoom('recordShop', l('RUSH HOUR', { shop: 'music' }, 'Record Store', 'Music Store')), null);
  assert.equal(listedRoom('recordShop', l('CHARLES KLASSIEK EN FOLKLORE', { shop: 'music' }, 'Record Store')), null);
  assert.deepEqual(listedRoom('electronics', l('ODIDO', { shop: 'mobile_phone' }, 'Mobile Phone Store')), { kind: 'telecom' });
  assert.deepEqual(listedRoom('electronics', l('GSM KING', { craft: 'electronics_repair' })), { kind: 'phone' });
  assert.equal(listedRoom('electronics', l('APPLE STORE', { shop: 'electronics' }, 'Mobile Phone Store')), null);
});
