// The street under a rail bridge (underRail.ts; David on the Westerdokskade, 2026-12-18: an opaque wall he could ride through).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { toLocal } from './groundStore.js';
import { floorsOffRecords, underRailRelief, type UnderRailFloor } from './underRail.js';
import FLOORS from './underRailFloors.json' with { type: 'json' };

const base: [number, number] = [4.89, 52.38], far: [number, number] = [4.8906, 52.38];
const floor: UnderRailFloor = { id: 't', pts: [base, far], nap: [1, 1], half: 2, l: [8, 8], r: [4.5, 4.5] };

test('a floor lowers the hump over its street, to each side as far as it reaches, and nothing else', () => {
  const [x0, y0] = toLocal(...base), [x1] = toLocal(...far), xm = (x0 + x1) / 2;
  const hump = () => 3, z = underRailRelief(hump, 0, [floor]);
  assert.equal(z(xm, y0), 1);
  // Local y grows either north or south: the left of an eastward line is the positive side.
  assert.ok(Math.abs(z(xm, y0 + 7.5) - 1) < 1e-9); assert.equal(z(xm, y0 + 10.5), 3);
  assert.ok(z(xm, y0 - 5.5) > 1.2); assert.equal(z(xm, y0 - 7), 3);
  assert.equal(z(x0 - 3, y0), 3, 'past its end the relief is untouched');
  assert.equal(underRailRelief(() => 0.5, 0, [floor])(xm, y0), 0.5, 'never raised');
});

test('the Westerdokskade cycle path and service road have a floor, at street level from end to end', () => {
  const at = (FLOORS as unknown as UnderRailFloor[]).filter(f => f.pts.some(p => Math.abs(p[0] - 4.8906) < 2e-4 && Math.abs(p[1] - 52.38248) < 1e-4));
  assert.ok(at.length >= 2);
  for (const f of at) { assert.ok(Math.max(...f.nap) < 1.2, `${f.id} ${Math.max(...f.nap)} m NAP`); assert.equal(f.l.length, f.pts.length); assert.equal(f.r.length, f.pts.length); }
});

test('a floor stands down near a drawn crossing record\'s zone, whose own street level counts there', () => {
  const [x, y] = toLocal(...base), square = (dx: number): [number, number][] => [[x + dx, y - 5], [x + dx + 10, y - 5], [x + dx + 10, y + 5], [x + dx, y + 5]];
  assert.equal(floorsOffRecords([square(-5)], [floor]).length, 0, 'its start lies in the zone');
  assert.equal(floorsOffRecords([square(-18)], [floor]).length, 0, '8 m off');
  assert.equal(floorsOffRecords([square(-40)], [floor]).length, 1, '30 m off');
  assert.equal(floorsOffRecords([square(-5)], [floor], [square(0)]).length, 1, 'kept for a record left as the default draws it');
});
