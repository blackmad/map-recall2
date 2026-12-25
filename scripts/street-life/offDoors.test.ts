import assert from 'node:assert/strict';
import test from 'node:test';
import { OFF_DOOR, moveOffDoors } from './offDoors.ts';

const pot = { at: [0, 0] as const, yaw: 0, x0: -0.4, x1: 0.4 };
test('a plant beside the door stays where it was seen', () => {
  assert.equal(moveOffDoors(pot, [{ at: [1.5, -0.2], hw: 0.5 }]), 0);
});
test('a plant in front of a door moves to the nearer side of it', () => {
  const m = moveOffDoors(pot, [{ at: [0.2, -0.2], hw: 0.5 }]);
  assert.ok(m !== null && Math.abs(m - (0.2 - 0.5 - OFF_DOOR.gapM - 0.4)) < 1e-9);
});
test('it takes the other side when the nearer one is taken, and gives up between two doors', () => {
  const door = { at: [0.2, 0] as const, hw: 0.5 };
  const m = moveOffDoors(pot, [door], v => v > 0);
  assert.ok(m !== null && m > 0);
  assert.equal(moveOffDoors(pot, [door, { at: [-1.1, 0], hw: 0.5 }, { at: [1.5, 0], hw: 0.5 }]), null);
});
test('a door across the street does not count', () => {
  assert.equal(moveOffDoors(pot, [{ at: [0, 6], hw: 0.5 }]), 0);
});
test('the wall may run any way', () => {
  const m = moveOffDoors({ ...pot, yaw: Math.PI / 2 }, [{ at: [0, 0.1], hw: 0.5 }]);
  assert.ok(m !== null && m < 0);
});
