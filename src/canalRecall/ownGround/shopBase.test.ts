// A shop stands on the pavement at its own door (shopBase.ts; note 28579dad, Hazenstraat: "why floating bench").
import assert from 'node:assert/strict';
import test from 'node:test';
import { frontBase } from './placement.ts';
import type { Vec2 } from './surface.js';
import { frontPointsOf, SHOP_BURY_M, shopFrontBase, YARD_BURY_M } from './shopBase.ts';

const HOUSE: Vec2[] = [[0, 0], [10, 0], [10, 10], [0, 10]], SHOP: Vec2[] = [[5, 1]];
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
  assert.equal(shopFrontBase(HOUSE, [[5, 9]], 1, g), 1);
  assert.equal(shopFrontBase(HOUSE, SHOP, 0.1, slope(0.1)), 0.1);
  assert.equal(shopFrontBase(HOUSE, SHOP, 0.7, () => NaN), 0.7);
});
test('a shop with bikes before it stands on its own pavement to a few centimetres, up as well as down (note 3f050446)', () => {
  assert.equal(shopFrontBase(HOUSE, SHOP, 0.1, slope(0.1), SHOP_BURY_M, true), 0);
  assert.equal(shopFrontBase(HOUSE, SHOP, -0.15, slope(0), SHOP_BURY_M, true), 0);
  assert.equal(shopFrontBase(HOUSE, SHOP, 0.02, slope(0), SHOP_BURY_M, true), 0.02);
  assert.equal(shopFrontBase(HOUSE, SHOP, -1, slope(0), SHOP_BURY_M, true), -0.6, 'no more than the limit');
  assert.equal(frontPointsOf({ shopTemplate: ['bike', 4, 52] })?.level, true);
  assert.equal(frontPointsOf({ shopTemplate: ['eatery', 4, 52] })?.level, undefined);
});
test('the ring may run either way round', () => {
  assert.equal(shopFrontBase([...HOUSE].reverse(), SHOP, 0.45, slope(0.45)), 0);
});
test('with a front on both streets the building stays with the higher one', () => {
  assert.equal(shopFrontBase(HOUSE, [[5, 1], [5, 9]], 0.45, slope(0.45)), 0.45);
});
test('the fronts: every shop of the pand, and the street walls stamped on a building held up by its yard', () => {
  assert.deepEqual(frontPointsOf({ shopTemplate: ['eatery', 4, 52], shopUnits: [['bar', 4, 52, 6, 54, 'LA VIE']], frontAt: [[1, 1]] })!.slice(), [[4, 52], [5, 53], [1, 1]], 'a shop held up by its yard alone counts its street walls too');
  const house = frontPointsOf({ frontAt: [[1, 2]] })!;
  assert.deepEqual([...house], [[1, 2]]);
  assert.equal(house.buryM, YARD_BURY_M, 'a house may bury its yard deeper than a shop its other walls');
  assert.equal(frontPointsOf({ shopKind: 1 }), null);
});

test('a raised yard does not hold a house above its own pavement (Weteringschans, note e98847fd)', () => {
  // A 10 x 20 m block: the street before y = 0 at -0.1 m, a garage deck behind y = 20 at 1.2 m.
  const ring: [number, number][] = [[0, 0], [10, 0], [10, 20], [0, 20]], ground = (_x: number, y: number) => (y > 20 ? 1.2 : -0.1);
  assert.ok(Math.abs(shopFrontBase(ring, [[5, 0]], 1.2, ground, YARD_BURY_M) + 0.1) < 1e-9);
  assert.ok(shopFrontBase(ring, [[5, 0]], 1.2, ground) > 0.6, 'a shop keeps its other walls within half a metre');
});
