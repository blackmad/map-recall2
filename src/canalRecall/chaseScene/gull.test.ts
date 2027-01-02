import assert from 'node:assert/strict';
import test from 'node:test';
import { mascotModel } from '../deliveryScene/mascot';
import { GULL, myBike, SEAT } from './gull';

test('the gull and the bike are whole, and it sits on the saddle', () => {
  const { body, arm } = mascotModel(GULL), bike = myBike();
  for (const m of [body, arm, bike]) {
    assert.equal(m.positions.length, m.triangles * 9); assert.equal(m.normals.length, m.positions.length); assert.equal(m.colours.length, m.positions.length);
    for (const list of [m.positions, m.normals, m.colours]) assert.ok(list.every(Number.isFinite));
  }
  assert.ok(body.triangles + arm.triangles * 2 + bike.triangles < 24_000, `${body.triangles} ${arm.triangles} ${bike.triangles}`);
  const z = (a: Float32Array) => a.filter((_, i) => i % 3 === 2);
  const low = z(body.positions).reduce((a, b) => Math.min(a, b)) + SEAT[2];
  assert.ok(low > 0.1 && low < 0.45, `feet at ${low.toFixed(2)}, over the road and by the pedals`);
  assert.ok(z(bike.positions).reduce((a, b) => Math.min(a, b)) > -0.02);
});
