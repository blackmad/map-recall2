import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { CHAIN_ROOMS } from './chainRooms.ts';
import { recipeFor } from './layout.ts';
import { listedRoom } from './listedRooms.ts';
import { LISTED_ROOMS } from './listedRooms.gen.ts';
import { PLANS, type Kind } from './plans.ts';
import { listedKind } from './shopSlot.ts';
import { TRADE_FIXES, worldsApart } from './tradeFixes.ts';

/** 26 Dec 2026: each looked at; a stray tag, or two shops in one house. */
const APART_MAX = 61;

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
  assert.deepEqual(listedRoom('recordShop', l('HET STRIJKKWARTET', { shop: 'musical_instrument' })), { kind: 'violins' });
  assert.equal(listedRoom('recordShop', l('RUSH HOUR', { shop: 'music' }, 'Record Store', 'Music Store')), null);
  assert.equal(listedRoom('recordShop', l('CHARLES KLASSIEK EN FOLKLORE', { shop: 'music' }, 'Record Store')), null);
  assert.deepEqual(listedRoom('electronics', l('ODIDO', { shop: 'mobile_phone' }, 'Mobile Phone Store')), { kind: 'telecom' });
  assert.deepEqual(listedRoom('electronics', l('GSM KING', { craft: 'electronics_repair' })), { kind: 'phone' });
  assert.equal(listedRoom('electronics', l('APPLE STORE', { shop: 'electronics' }, 'Mobile Phone Store')), null);
});
test('an instrument shop shows what it sells, a daycare its playroom (David 2026-12-26)', () => {
  const music = (name: string) => at('recordShop', name, ['Music Store'], { shop: 'musical_instrument' });
  for (const [name, kind] of [['MIDI AMSTERDAM', 'synths'], ['LIDAH DRUMS', 'drums'], ['BOL & SANDERS', 'pianos'], ['BAS MAAS VIOOLBOUW', 'violins'], ['SAXOMANIA', 'brass'], ['SACKSIONI GUITARSHOP', 'guitars'], ['DE PLUG', 'guitars']] as const) assert.deepEqual(music(name), { kind }, name);
  assert.deepEqual(at('famServices', 'BARTELE', [], { amenity: 'childcare' }), { template: 'daycare' });
  assert.equal(at('practice', 'LOGOPEDIEPRAKTIJK', [], { amenity: 'childcare' }), null);
  assert.equal(at('toyShop', 'STA4KIDS', ['Toy Store'], { shop: 'toys' }), null);
  assert.ok(![...PLANS.daycare.back, ...PLANS.daycare.sides, ...PLANS.daycare.window.ids].some(id => id.startsWith('gifts')), 'no shelves of toys for sale');
  assert.ok(![...PLANS.synths.back, ...PLANS.synths.sides, ...PLANS.synths.window.ids].some(id => id.startsWith('sound')), 'no guitars');
});
test('every trade read by hand stands in the extract, and fronts at odds with their listing only get fewer', () => {
  const read = (p: string) => JSON.parse(fs.readFileSync(p, 'utf8')), ext = read('public/data/extracts/amsterdam/shop-templates.json'), plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
  for (const f of TRADE_FIXES) {
    const id = f.pand.replace(/^0/, 'NL.IMBAG.Pand.0'), row = ext.buildings[id], named = [ext.names?.[id], row?.[3]].some((n?: string) => n && plain(n) === plain(f.name));
    const drawn = [...(named ? [ext.refine?.[id] ?? ext.trade?.[id] ?? ext.templates[row[0]]] : []), ...(ext.units?.[id] ?? []).filter((u: string[]) => u[5] && plain(u[5]) === plain(f.name)).map((u: number[]) => ext.templates[u[0]])];
    assert.ok(drawn.length, `${f.name} is gone`); for (const t of drawn) assert.equal(t, f.template, f.name);
  }
  // settle-trades.ts writes the list: a front that shares nothing with its OSM tag. Read a new one, then fix it in tradeFixes.ts.
  const apart: string[] = read('data/retail-ground/settled-trades.json').apart; assert.ok(apart.length <= APART_MAX, `${apart.length} fronts at odds, ${APART_MAX} known`);
  assert.ok(worldsApart('toko', 'hairdresser') && worldsApart('famServices', 'daycare') && !worldsApart('cafe', 'coffeeBar') && !worldsApart('famGoods', 'boutique'));
});

test('a restaurant, a takeaway and a boutique are named for what they sell (David 2026-12-25: "do we really have 1400 eateries with no more specific category?")', () => {
  for (const [name, fsq, osm, kind] of [
    ['DE AARDIGE PERS', ['Persian Restaurant'], {}, 'mezze'], ['SALUT', ['French Restaurant', 'Wine Bar'], { cuisine: 'french' }, 'bistro'], ['BEATZZA', [], { cuisine: 'pizza' }, 'pizzeria'], ['WIJNBAR CLOS', ['Bar'], {}, 'wineBar'],
    ['LUNCHCAFÉ WATERLOO', [], {}, 'cafe'], ['EETCAFÉ X', ['Restaurant'], {}, 'brownBar'], ['PESCA', ['Seafood Restaurant'], { cuisine: 'fish;seafood' }, 'bistro'],
    // The tag a person set outranks the listing.
    ['X', ['Italian Restaurant'], { cuisine: 'greek' }, 'mezze'],
  ] as Array<[string, string[], Record<string, string>, Kind]>) assert.deepEqual(at('eatery', name, fsq, { amenity: 'restaurant', ...osm }), { kind }, name);
  assert.equal(at('eatery', 'CLANDESTINO', ['Restaurant'], { amenity: 'restaurant' }), null);
  assert.equal(at('takeaway', 'HET FRIETHUYS', ['Fast Food Restaurant'], { amenity: 'fast_food', cuisine: 'friture;burger' }), null);
  assert.deepEqual(at('takeaway', 'MAOZ', ['Falafel Restaurant'], {}), { kind: 'doner' });
  assert.deepEqual(at('boutique', 'OGER', ["Men's Store"], { shop: 'clothes' }), { kind: 'menswear' });
  assert.equal(at('boutique', 'BOTH', ["Men's Store", "Women's Store"], { shop: 'clothes' }), null);
});
