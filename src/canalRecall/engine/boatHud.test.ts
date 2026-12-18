// The skipper's boat in first person. Run: node --import tsx --test src/canalRecall/engine/boatHud.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { projectBody, triangleCount } from './bikeHud';
import { BOAT_HUD_BOW_Z, BOAT_HUD_WHEEL_AXIS, BOAT_HUD_WHEEL_HUB, BOAT_HUD_WHEEL_R, boatGunwaleY, boatHalfBeam, boatHudFromQuery, boatHudGeometry } from './boatHud';

test('?boatHud=0 and the global turn it off; on by default', () => {
  assert.equal(boatHudFromQuery(''), true);
  assert.equal(boatHudFromQuery('?boatHud=0'), false);
  assert.equal(boatHudFromQuery('', false), false);
});

test('cheap: under 1500 triangles in two meshes, every normal unit and every face wound to its normal', () => {
  const g = boatHudGeometry();
  assert.ok(triangleCount(g.hull) + triangleCount(g.wheel) < 1500, `${triangleCount(g.hull)} + ${triangleCount(g.wheel)}`);
  for (const m of [g.hull, g.wheel]) {
    assert.equal(m.positions.length, m.normals.length);
    assert.equal(m.positions.length, m.colors.length);
    for (let i = 0; i < m.normals.length; i += 3) assert.ok(Math.abs(Math.hypot(m.normals[i], m.normals[i + 1], m.normals[i + 2]) - 1) < 1e-6);
  }
  // Flat faces of the hull: the winding agrees with the normal (front faces only are drawn).
  const p = g.hull.positions, n = g.hull.normals;
  let wrong = 0;
  for (let t = 0; t < p.length; t += 9) {
    const ab = [p[t + 3] - p[t], p[t + 4] - p[t + 1], p[t + 5] - p[t + 2]], ac = [p[t + 6] - p[t], p[t + 7] - p[t + 1], p[t + 8] - p[t + 2]];
    const c = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
    if (c[0] * n[t] + c[1] * n[t + 1] + c[2] * n[t + 2] < -1e-9) wrong++;
  }
  assert.ok(wrong < p.length / 9 * 0.02, `${wrong} faces wound against their normal`); // tube rings use smooth normals
});

test('the hull tapers to a tip and the sheer rises to the bow', () => {
  assert.equal(boatHalfBeam(BOAT_HUD_BOW_Z), 0);
  assert.ok(boatHalfBeam(-3) < boatHalfBeam(-1.6));
  assert.ok(boatGunwaleY(BOAT_HUD_BOW_Z) > boatGunwaleY(0));
});

for (const [name, aspect] of [['desktop', 16 / 9], ['phone portrait', 390 / 844]] as const) {
  test(`${name}: the bow tip ahead, low and centred; the wheel's top in the lower frame`, () => {
    const tip = projectBody([0, boatGunwaleY(BOAT_HUD_BOW_Z), BOAT_HUD_BOW_Z], 65, aspect);
    assert.ok(Math.abs(tip[0]) < 1e-9 && tip[1] < -0.1 && tip[1] > -0.5, `tip ${tip}`);
    // The wheel's top rim: up the wheel's plane from the hub.
    const a = BOAT_HUD_WHEEL_AXIS, upInPlane = [0, a[2], -a[1]];
    const top = projectBody([0, BOAT_HUD_WHEEL_HUB[1] + upInPlane[1] * BOAT_HUD_WHEEL_R, BOAT_HUD_WHEEL_HUB[2] + upInPlane[2] * BOAT_HUD_WHEEL_R], 65, aspect);
    assert.ok(top[1] > -0.85 && top[1] < tip[1], `wheel top ${top}`);
    // The rim fits across a portrait frame.
    const side = projectBody([BOAT_HUD_WHEEL_R, BOAT_HUD_WHEEL_HUB[1], BOAT_HUD_WHEEL_HUB[2]], 65, aspect);
    assert.ok(side[0] < 0.9, `wheel side ${side}`);
  });
}
