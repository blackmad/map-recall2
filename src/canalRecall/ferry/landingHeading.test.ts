import assert from 'node:assert/strict';
import test from 'node:test';
import { landingHeading } from './landingHeading';
import { handoverCameraDuration, HANDOVER_CAMERA_DURATION_S, HANDOVER_CAMERA_MAX_S, landingHoldsBoarding, REBOARD_LEAVE, REBOARD_MAX_S } from './handover';
import type { Segment } from './network';

const street = (points: Array<[number, number]>): Segment => ({ points: points.map(([x, y]) => ({ x, y })), width: 12, type: 'cycleway', name: '' });
const deg = (a: number | null) => a === null ? null : Math.round(a * 180 / Math.PI);
// Buiksloterweg in outline: the stop on the water in the south-west, a stub along the shore and a road north from the landing.
const pier = { x: -30, y: 12 }, land = { x: 0, y: -9 };
const shore = street([[-20, -9], [0, -9], [25, -9]]), north = street([[0, -9], [0, -90], [10, -300]]);

test('off the ferry the bike faces the road inland, not the stub along the shore', () => {
  assert.equal(deg(landingHeading(land, pier, [shore, north])), -90);
});
test('a route through the landing decides, and the later pass when it comes back to the pier', () => {
  assert.equal(deg(landingHeading(land, pier, [shore, north], [{ x: -200, y: 60 }, { x: 0, y: -9 }, { x: 150, y: -9 }])), 0);
  assert.equal(deg(landingHeading(land, pier, [shore, north], [{ x: 0, y: -9 }, { x: -60, y: 200 }])), -90, 'a route that puts to sea here is no way to face');
  assert.equal(deg(landingHeading(land, pier, [shore, north], [{ x: 500, y: 0 }, { x: 900, y: 0 }])), -90, 'a route elsewhere says nothing');
});
test('a street with one long edge past the landing counts; no street gives no heading', () => {
  assert.equal(deg(landingHeading(land, pier, [street([[0, 400], [0, -400]])])), -90);
  assert.equal(landingHeading(land, pier, []), null);
  assert.equal(landingHeading(land, pier, [{ ...north, type: 'ferry-access' }]), null);
});
test('the glide takes longer over a longer landing', () => {
  assert.equal(handoverCameraDuration(10), HANDOVER_CAMERA_DURATION_S);
  assert.ok(Math.abs(handoverCameraDuration(96) - 96 / 54) < 1e-9);
  assert.equal(handoverCameraDuration(400), HANDOVER_CAMERA_MAX_S);
});
test('a rider just landed does not board again until they leave the pier, slow down, or time runs out', () => {
  const landing = { x: 0, y: 0, atS: 100 };
  assert.equal(landingHoldsBoarding(landing, { x: 10, y: 0, speed: 80 }, 104), true);
  assert.equal(landingHoldsBoarding(landing, { x: 10, y: 0, speed: 0 }, 101), true);
  assert.equal(landingHoldsBoarding(landing, { x: 10, y: 0, speed: 15 }, 102), false, 'nosing back at the pier boards');
  assert.equal(landingHoldsBoarding(landing, { x: REBOARD_LEAVE + 1, y: 0, speed: 80 }, 104), false);
  assert.equal(landingHoldsBoarding(landing, { x: 10, y: 0, speed: 80 }, 101 + REBOARD_MAX_S), false);
  assert.equal(landingHoldsBoarding(null, { x: 10, y: 0, speed: 80 }, 104), false);
});
