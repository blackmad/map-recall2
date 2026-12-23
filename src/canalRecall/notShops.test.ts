import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dropShops, isHomeStay, type ShopRows } from './notShops.js';

test('a holiday flat is a home; a hotel or a guest house with a café is not', () => {
  assert.ok(isHomeStay({ tourism: 'apartment' })); assert.ok(isHomeStay({ tourism: 'guest_house' }));
  assert.ok(!isHomeStay({ tourism: 'hotel' })); assert.ok(!isHomeStay({ tourism: 'guest_house', amenity: 'cafe' })); assert.ok(!isHomeStay(undefined));
});

test('its pand goes quiet, its unit leaves the shop beside it whole, everything else stays', () => {
  const ext: ShopRows = {
    buildings: { flat: [0, 1, 1, 'FLAT'], corner: [1, 2, 2, 'ZIVATU'], shop: [1, 3, 3, 'SHOP'] }, names: { flat: 'THE FLAT' },
    units: { corner: [[1, 2, 2, 2, 2, 'ZIVATU'], [0, 2, 2, 2, 2, 'FLAT']] },
  };
  assert.deepEqual(dropShops(ext, (_, word) => /FLAT/.test(word)).sort(), ['corner', 'flat']);
  assert.deepEqual(Object.keys(ext.buildings), ['corner', 'shop']); assert.deepEqual(ext.quiet, ['flat']);
  assert.equal(ext.units?.corner, undefined); assert.equal(ext.names?.flat, undefined);
});
