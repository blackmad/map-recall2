import assert from 'node:assert/strict';
import test from 'node:test';
import { DOOR } from './door';
import { BAKER, handOut, monsterModel, MONSTERS } from './monster';

for (const look of [...MONSTERS, BAKER]) test(`the ${look.name} monster is whole, fits its door and holds out its hand`, () => {
  const { body, arm } = monsterModel(look);
  for (const m of [body, arm]) {
    assert.equal(m.positions.length, m.triangles * 9);
    assert.equal(m.normals.length, m.positions.length);
    assert.equal(m.colours.length, m.positions.length);
    for (const list of [m.positions, m.normals, m.colours]) assert.ok(list.every(Number.isFinite));
    assert.ok(m.colours.every(v => v >= 0 && v <= 1));
    // Drawn from both sides, a triangle wound against its normals turns black.
    let against = 0;
    for (let i = 0; i < m.triangles; i++) {
      const p = m.positions.subarray(i * 9, i * 9 + 9), n = m.normals.subarray(i * 9, i * 9 + 3);
      const u = [p[3] - p[0], p[4] - p[1], p[5] - p[2]], v = [p[6] - p[0], p[7] - p[1], p[8] - p[2]];
      if ((u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2] < -1e-7) against++;
    }
    assert.ok(against < m.triangles * 0.03, `${against} of ${m.triangles} triangles face the wrong way`);
  }
  assert.ok(body.triangles + arm.triangles < 36_000, `${body.triangles + arm.triangles} triangles`);
  let low = 9, high = -9;
  for (let i = 2; i < body.positions.length; i += 3) { low = Math.min(low, body.positions[i]); high = Math.max(high, body.positions[i]); }
  assert.ok(low > -0.06 && low < 0.03, `feet at ${low}`);
  assert.ok(high < DOOR.height, `${high} m high under a door of ${DOOR.height}`);
  // The hand of the turned arm is where the bag goes.
  const [hx, hy, hz] = handOut(look), a = -1.75;
  let d = 9;
  for (let i = 0; i < arm.positions.length; i += 3) {
    const [x, y, z] = arm.positions.subarray(i, i + 3);
    d = Math.min(d, Math.hypot(x + look.shoulder[0] - hx, y * Math.cos(a) - z * Math.sin(a) + look.shoulder[1] - hy, y * Math.sin(a) + z * Math.cos(a) + look.shoulder[2] - hz));
  }
  assert.ok(d < 0.12, `hand ${d.toFixed(2)} m off`);
});

test('the same monster comes out the same every time', () => {
  assert.deepEqual(monsterModel(MONSTERS[0]).body.positions, monsterModel(MONSTERS[0]).body.positions);
});
