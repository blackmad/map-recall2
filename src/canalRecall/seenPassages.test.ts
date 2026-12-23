import assert from 'node:assert/strict';
import test from 'node:test';
import { depthInsideM, passable, seenThrough, type LngLat } from './seenPassages.js';

const at = (x: number, y: number): LngLat => [4.9 + x / (111_320 * Math.cos(52.37 * Math.PI / 180)), 52.37 + y / 111_320];
const block = [[[at(0, 0), at(40, 0), at(40, 12), at(0, 12)]]], street = [at(20, -30), at(20, 30)];

test('a camera inside the outline, on the street and after the building was built, proves the passage', () => {
  assert.deepEqual(seenThrough(street, block, 1958, [{ at: at(21, 6), year: 2024 }, { at: at(20, 5), year: 2021 }]), [2024, 2021]);
  assert.deepEqual(seenThrough(street, block, 2023, [{ at: at(21, 6), year: 2021 }]), [], 'the street before the building');
  assert.deepEqual(seenThrough(street, block, 1958, [{ at: at(20, 1), year: 2024 }]), [], 'at the wall: the outline may be off');
  assert.deepEqual(seenThrough(street, block, 1958, [{ at: at(32, 6), year: 2024 }]), [], 'another street');
});

test('depth is measured from the nearest wall, and tunnels are not passages', () => {
  assert.ok(Math.abs(depthInsideM(at(20, 4), block) - 4) < 0.05);
  assert.equal(depthInsideM(at(20, -4), block), 0);
  assert.equal(passable('residential'), true);
  assert.equal(passable('motorway_link'), false);
});
