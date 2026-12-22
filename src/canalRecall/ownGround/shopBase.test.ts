// A shop stands on the pavement at its own door (shopBase.ts; note 28579dad, Hazenstraat: "why floating bench").
import assert from 'node:assert/strict';
import test from 'node:test';
import { frontBase } from './placement.ts';
import type { Vec2 } from './surface.js';
import { SHOP_BURY_M, shopFrontBase } from './shopBase.ts';

const HOUSE: Vec2[] = [[0, 0], [10, 0], [10, 10], [0, 10]], SHOP: Vec2 = [5, 1];
/** The shop's street (south) at 0, the street behind the house at `north`. */
const slope = (north: number) => (_x: number, y: number) => y > 5 ? north : 0;

test('a shop below the street behind it stands on its own pavement', () => {
  const g = slope(0.45), base = frontBase(HOUSE, g).base;
  assert.equal(base, 0.45);
  assert.equal(shopFrontBase(HOUSE, SHOP, base, g), 0);
});
test('no other wall goes under its ground by more than the limit', () => {
  const g = slope(2);
  assert.equal(shopFrontBase(HOUSE, SHOP, 2, g), 2 - SHOP_BURY_M);
});
test('a shop on the high side, a kerb of difference and unknown relief change nothing', () => {
  const g = slope(1);
  assert.equal(shopFrontBase(HOUSE, [5, 9], 1, g), 1);
  assert.equal(shopFrontBase(HOUSE, SHOP, 0.1, slope(0.1)), 0.1);
  assert.equal(shopFrontBase(HOUSE, SHOP, 0.7, () => NaN), 0.7);
});
test('the ring may run either way round', () => {
  assert.equal(shopFrontBase([...HOUSE].reverse(), SHOP, 0.45, slope(0.45)), 0);
});
