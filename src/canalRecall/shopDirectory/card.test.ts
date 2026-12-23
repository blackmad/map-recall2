import assert from 'node:assert/strict';
import { test } from 'node:test';
import { shopCardModel } from './card.ts';
import type { ShopEntry } from './format.ts';
import { frontWall, shopAt, shopForLabel, wholeFront } from './pick.ts';
import { ShopTiles, type ShopOnPand } from './tiles.ts';

const LAT = 52.374, KX = 111_320 * Math.cos(LAT * Math.PI / 180), KY = 111_320;
const at = (x: number, y: number): [number, number] => [4.89 + x / KX, LAT + y / KY];
const wall = (x0: number, x1: number): [number, number, number, number] => [...at(x0, 0), ...at(x1, 0)];
const shop = (over: Partial<ShopEntry>): ShopEntry => ({ key: 'k', name: 'Koffie', kind: 'a café', address: 'Damrak 1', at: at(0, 0), ...over });
const PAND = '0363100012345678', OTHER = '0363100087654321', BAG = (id: string) => `NL.IMBAG.Pand.${id}`;
const two: ShopOnPand[] = [
  { pand: PAND, shop: shop({ key: 'left', name: 'Left', wall: wall(0, 5), shared: 1 }) },
  { pand: PAND, shop: shop({ key: 'right', name: 'Right', wall: wall(5, 10), shared: 1 }) },
];

test('one building, two shops: the front under the pointer answers', () => {
  assert.equal(shopAt(two, { at: at(2, -0.4), heightM: 1.5, buildingId: BAG(PAND) })?.key, 'left');
  assert.equal(shopAt(two, { at: at(8, 0.2), heightM: 3, buildingId: BAG(PAND) })?.key, 'right');
});
test('an upper floor is the building', () => assert.equal(shopAt(two, { at: at(2, 0), heightM: 6, buildingId: BAG(PAND) }), null));
test('a wall of a shared building that is nobody\'s front is no shop', () => assert.equal(shopAt(two, { at: at(12, 0), heightM: 1, buildingId: BAG(PAND) }), null));
test('a shop alone in its building answers on any wall', () => {
  assert.equal(shopAt([{ pand: PAND, shop: shop({ key: 'one' }) }], { at: at(9, 14), heightM: 1, buildingId: BAG(PAND) })?.key, 'one');
});
test('a model under another id takes the front it stands on, a neighbour without a shop does not', () => {
  assert.equal(shopAt(two, { at: at(2, -0.5), heightM: 1, buildingId: 'some-landmark' })?.key, 'left');
  assert.equal(shopAt(two, { at: at(11, 0), heightM: 1, buildingId: BAG(OTHER) }), null);
});
test('glass behind an arcade is the shop whose street wall the click went through', () => {
  const click = { at: at(3, 5), heightM: 1.5, buildingId: 'some-model' };
  assert.equal(shopAt(two, click), null);
  assert.equal(shopAt(two, { ...click, from: at(3, -10) })?.key, 'left');
  assert.equal(shopAt(two, { ...click, from: at(14, -10) })?.key, 'right');
});
test('a store in several bays is outlined whole, unless another shop stands between them', () => {
  const bay = (name: string, x0: number, x1: number): ShopOnPand => ({ pand: PAND, shop: shop({ key: `${PAND}-${x0}`, name, wall: wall(x0, x1), shared: 1 }) });
  const rows = [bay('Big', 0, 4), bay('Big', 5, 9)], width = (w?: number[]) => Math.round(Math.abs(w![2] - w![0]) * KX);
  assert.equal(width(wholeFront(rows, rows[1].shop)), 9);
  assert.equal(width(wholeFront([bay('Big', 0, 4), bay('Other', 5, 9), bay('Big', 10, 14)], bay('Big', 0, 4).shop)), 4);
});
test('a tapped name is its shop by OSM id or by name', () => {
  const rows = [{ pand: PAND, shop: shop({ key: 'c', name: 'Café Ünique', osm: 'n1' }) }];
  assert.equal(shopForLabel(rows, { name: 'x', at: at(0, 0), osm: 'n1' })?.key, 'c');
  assert.equal(shopForLabel(rows, { name: 'CAFE UNIQUE', at: at(3, 3) })?.key, 'c');
  assert.equal(shopForLabel(rows, { name: 'Cafe Unique', at: at(200, 0) }), null);
});
test('without a mapped span the outline is the straight wall that was clicked', () => {
  const ring = [at(0, 0), at(4, 0), at(8, 0.1), at(8, 12), at(0, 12), at(0, 0)];
  const w = frontWall(shop({}), at(6, -0.3), { type: 'Polygon', coordinates: [ring] })!;
  assert.ok(Math.abs((w[2] - w[0]) * KX - 8) < 0.01);
});

const full = shop({ key: '0363100012345678', website: 'https://www.koffie.nl/x', wikipedia: 'https://nl.wikipedia.org/wiki/Koffie', osm: 'n12', hours: 'Mo-Su 10:00-17:00', line: 'Coffee' });
const options = { now: new Date('2026-12-22T10:30:00Z'), compact: false, held: '' as const, mask: (s: string) => s, building: { text: 'Built in 1635.', href: '' } };
test('a card carries every link the data has, and only those', () => {
  const card = shopCardModel(full, options);
  assert.deepEqual(card.links.map(l => l.id), ['website', 'wikipedia', 'maps', 'osm']);
  assert.equal(card.links[0].site, 'koffie.nl');
  assert.equal(card.links[2].href, 'https://www.google.com/maps/search/?api=1&query=Koffie%2C%20Damrak%201%2C%20Amsterdam');
  assert.equal(card.links[3].href, 'https://www.openstreetmap.org/node/12');
  assert.equal(card.hours?.today, '10:00–17:00');
  assert.deepEqual(shopCardModel(shop({}), options).links.map(l => l.id), ['maps']);
});
test('a street the ride may still ask for shows no address and no map link', () => {
  const card = shopCardModel(full, { ...options, held: 'street' });
  assert.equal(card.address, '');
  assert.deepEqual(card.links.map(l => l.id), ['website', 'wikipedia']);
  assert.ok(!JSON.stringify(card).includes('Damrak'));
});
test('a shop named for the asked street is masked and loses the links that say it', () => {
  const card = shopCardModel(shop({ ...full, name: 'Bakkerij Damrak' }), { ...options, held: 'street', mask: s => s.replace('Damrak', '…') });
  assert.equal(card.name, 'Bakkerij …');
  assert.deepEqual(card.links, []);
});

test('nothing is fetched before the first click, then each tile once', async () => {
  const asked: string[] = [];
  const tiles = new ShopTiles('https://game.test/data/', async (url: any) => { asked.push(String(url)); return new Response(JSON.stringify({ version: 1, shops: { [PAND]: [shop({})] } })); });
  tiles.follow(4.89, LAT);
  assert.equal(asked.length, 0);
  assert.equal(tiles.near(4.89, LAT), null);
  await tiles.ensure(4.89, LAT); await tiles.ensure(4.89, LAT);
  assert.equal(new Set(asked).size, asked.length);
  assert.ok(tiles.near(4.89, LAT)!.length >= 1);
});
