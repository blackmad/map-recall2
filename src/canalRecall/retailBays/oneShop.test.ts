import assert from 'node:assert/strict';
import test from 'node:test';
import { oneShopCounts, shopRuns } from '../../../scripts/retail-bays/one-shop-census.ts';

// David 2026-12-22, MediaMarkt: "this is still doing the thing where the bays don't look continuous". Counted over the city;
// a number may only fall. The one shop with two doors is HEMA in the Jan Pieter Heijestraat (`each`: a sign at both ends).
test('a shop with several bays in a hand-made building is one shop: one door, one room, one name', () => {
  const c = oneShopCounts(shopRuns());
  assert.ok(c.shops > 50, `${c.shops} shops counted`);
  assert.ok(c.moreThanOneDoor <= 1, `${c.moreThanOneDoor} shops with more than one door`);
  assert.equal(c.roomSplit, 0); assert.equal(c.strangers, 0);
});
