import assert from 'node:assert/strict';
import test from 'node:test';
import { shopRoomFamilies, shopRoomSharpLayers, shopRoomsSharpEnabled } from './shopRoomAtlas.ts';
import { SHOP_INTERIOR_FRAGMENT_DECLS } from './shopInteriorGlsl.ts';

test('sharp rooms are on for a computer, off on a touch screen, and a query decides either way', () => {
  assert.equal(shopRoomsSharpEnabled('', false), true);
  assert.equal(shopRoomsSharpEnabled('', true), false);
  assert.equal(shopRoomsSharpEnabled('?sharpRooms=0', false), false);
  assert.equal(shopRoomsSharpEnabled('?a=1&sharpRooms=1', true), true);
});

test('one sharp layer per room family, none when off', () => {
  assert.equal(shopRoomSharpLayers(true), shopRoomFamilies().length);
  assert.equal(shopRoomSharpLayers(false), 0);
});

test('an unset sharp uniform (0) keeps the 2x2 pages', () => {
  assert.match(SHOP_INTERIOR_FRAGMENT_DECLS, /shopRoomSharp > 0\.5/);
});
