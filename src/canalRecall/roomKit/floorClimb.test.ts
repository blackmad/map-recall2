import assert from 'node:assert/strict';
import test from 'node:test';
import { FLOOR_OVER_GROUND_M, floorClimb, MAX_CLIMB } from './floorClimb.js';

const room = { at: [100, 50] as [number, number], ax: [1, 0] as [number, number], ay: [0, 1] as [number, number], W: 8, D: 11 };

test('a deep floor climbs over the ground filled in under the building (Damrak 89), and only then', () => {
  assert.equal(floorClimb(room, 0, () => -0.1), 0);
  const ground = (_x: number, y: number): number => -0.12 + 0.025 * (61 - y); // the street behind lies higher
  const climb = floorClimb(room, 0.02, ground)!;
  assert.ok(climb > 0 && climb < MAX_CLIMB);
  for (let behind = 1; behind <= 11; behind++) assert.ok(0.02 + climb * behind >= ground(100, 61 - behind) + FLOOR_OVER_GROUND_M - 1e-9, `${behind} m in`);
  assert.equal(floorClimb(room, 0, () => 3), MAX_CLIMB, 'never a ramp');
  assert.equal(floorClimb(room, 0, () => NaN), undefined, 'asked again once the ground is there');
});
