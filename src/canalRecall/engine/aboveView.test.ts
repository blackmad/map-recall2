import test from 'node:test';
import assert from 'node:assert/strict';
import { ABOVE_VIEW, aboveInSight, abovePinch, abovePitch, aboveStart, aboveZoom, chooseAside, offWay, stepAboveTurn } from './aboveView.ts';

const open = () => true;
/** Clear only within `deg` of the way ahead: a narrow street. */
const street = (headingDeg: number, deg: number) => (bearing: number) => Math.abs(offWay(bearing, headingDeg)) <= deg;

test('with room it looks well aside, in a narrow street nearly along it and lower', () => {
  assert.equal(Math.abs(aboveStart(0, open).asideDeg), 45);
  const narrow = aboveStart(94, street(94, 14));
  assert.equal(Math.abs(narrow.asideDeg), 12);
  assert.ok(abovePitch(narrow.asideDeg) > abovePitch(45));
  assert.equal(aboveStart(94, street(94, 1)).asideDeg, 0, 'nothing aside is clear: straight along');
});

test('a wall on one side sends it to the other', () => {
  const leftOnly = (bearing: number) => offWay(bearing, 0) <= 0;
  assert.equal(aboveStart(0, leftOnly).asideDeg, -45);
});

test('it keeps the look it has while that is clear, and does not hunt', () => {
  const turn = { bearingDeg: 36, asideDeg: 36 };
  assert.equal(chooseAside(turn, 0, open), 36);
  assert.notEqual(chooseAside(turn, 0, street(0, 20)), 36, 'blocked: it moves in');
});

test('round a corner it picks the side that turns the picture least', () => {
  // Riding north, looking 45 right; now riding east. Left of east is 45: the picture stands still.
  assert.equal(chooseAside({ bearingDeg: 45, asideDeg: 45 }, 90, bearing => offWay(bearing, 90) !== 45), -45);
});

test('it turns gently, no faster than its limit, and arrives', () => {
  let turn = { bearingDeg: 0, asideDeg: 0 };
  for (let k = 0; k < 600; k++) {
    const next = stepAboveTurn(turn, 170, 0, 1 / 60);
    assert.ok(Math.abs(offWay(next.bearingDeg, turn.bearingDeg)) <= ABOVE_VIEW.turnDegS / 60 + 1e-9);
    turn = next;
  }
  assert.ok(Math.abs(offWay(turn.bearingDeg, 170)) < 1);
});

test('a house beside the street hides it from aside, not from behind', () => {
  // A 14 m row starting 5 m east of a street that runs north.
  const at: [number, number] = [4.9, 52.37], mLng = 111320 * Math.cos(at[1] * Math.PI / 180);
  const blocked = (from: [number, number], to: [number, number], altitudeM: number) => {
    for (let t = 0; t < 1; t += 0.01) if ((from[0] + (to[0] - from[0]) * t - at[0]) * mLng > 5 && altitudeM * (1 - t) < 14) return true;
    return false;
  };
  assert.equal(aboveInSight(at, 0, -45, blocked), false);
  assert.equal(aboveInSight(at, 0, 0, blocked), true);
  assert.equal(aboveInSight(at, 0, 45, blocked), true, 'from over the open side');
});

test('the zoom puts the asked width of street on the screen', () => {
  const zoom = aboveZoom(52.37, 390), mpp = 40075016.686 * Math.cos(52.37 * Math.PI / 180) / 512 / 2 ** zoom;
  assert.ok(Math.abs(mpp * 390 - ABOVE_VIEW.acrossM) < 1e-6);
});

test('a ride opens at the asked width whatever zoom was saved; only pinching during it counts', () => {
  assert.equal(abovePinch(0.65, null), 0);
  for (const saved of [0.2, 0.65, 1.5]) assert.equal(abovePinch(saved, saved), 0);
  assert.equal(abovePinch(0.4, 0.2), 1);
  assert.equal(abovePinch(0.1, 1.5), -1.5);
});
