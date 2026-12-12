import test from 'node:test';
import assert from 'node:assert/strict';
import { STEEP_LINE_MAX_DEG, screenTiltDeg, steepLineCapFromQuery, tooSteep } from './labelSteep';
import { StreetLabelPlacement } from './labelFade';

const deg = (d: number) => d * Math.PI / 180;

test('screen tilt folds any text angle to degrees from horizontal', () => {
  assert.ok(Math.abs(screenTiltDeg(0)) < 1e-9);
  assert.ok(Math.abs(screenTiltDeg(deg(-30)) - 30) < 1e-9);
  assert.ok(Math.abs(screenTiltDeg(deg(150)) - 30) < 1e-9);
  assert.ok(Math.abs(screenTiltDeg(deg(90)) - 90) < 1e-6);
});

test('a name standing on end is too steep under the cap; level and diagonal names are not; no cap draws all', () => {
  // Feedback 7a59211a (Kadijksplein): the Kattenburgerplein and the Prins Hendrikkade stood at ~80 degrees.
  assert.equal(tooSteep(deg(80), STEEP_LINE_MAX_DEG), true);
  assert.equal(tooSteep(deg(-80), STEEP_LINE_MAX_DEG), true);
  assert.equal(tooSteep(deg(10), STEEP_LINE_MAX_DEG), false);
  assert.equal(tooSteep(deg(-45), STEEP_LINE_MAX_DEG), false);
  assert.equal(tooSteep(deg(89), null), false);
  assert.equal(tooSteep(Number.NaN, STEEP_LINE_MAX_DEG), false);
});

test('the street-label placement applies its cap only when the presentation sets one', () => {
  const placement = new StreetLabelPlacement();
  assert.equal(placement.steep(deg(85)), false, 'flat map views: no cap');
  placement.maxTiltDeg = STEEP_LINE_MAX_DEG;
  assert.equal(placement.steep(deg(85)), true);
  assert.equal(placement.steep(deg(20)), false);
});

test('?labelSteep', () => {
  assert.equal(steepLineCapFromQuery(''), STEEP_LINE_MAX_DEG);
  assert.equal(steepLineCapFromQuery('?labelSteep=0'), null);
  assert.equal(steepLineCapFromQuery('?ride=free&labelSteep=off'), null);
  assert.equal(steepLineCapFromQuery('?labelSteep=70'), 70);
  assert.equal(steepLineCapFromQuery('?labelSteep=5'), STEEP_LINE_MAX_DEG);
});
