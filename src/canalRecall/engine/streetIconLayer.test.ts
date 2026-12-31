import assert from 'node:assert/strict';
import test from 'node:test';
import { CRUISE_DOCKS, dockModel, dockModelSteps } from '../streetIcons/cruiseDocks';
import { SLOOP_SPOTS, sloopFleet, sloopFleetSteps } from '../streetIcons/rentalSloops';
import { iconPrewarmOn, iconSignScale } from './streetIconLayer';

test('dockModelSteps matches dockModel triangles, glass, and signs while yielding across boats', () => {
  const dock = CRUISE_DOCKS[0];
  const direct = dockModel(dock);
  const gen = dockModelSteps(dock);
  let yields = 0;
  let stepped;
  for (;;) {
    const r = gen.next();
    if (r.done) { stepped = r.value; break; }
    yields++;
  }
  assert.ok(yields >= 2, `expected at least 2 yields, got ${yields}`);
  assert.equal(stepped.solid.triangles, direct.solid.triangles);
  assert.deepEqual(stepped.solid.positions, direct.solid.positions);
  assert.equal(stepped.glass?.triangles ?? 0, direct.glass?.triangles ?? 0);
  assert.equal(stepped.signs.length, direct.signs.length);
});

test('sloopFleetSteps matches sloopFleet bit-for-bit while yielding every 3 boats', () => {
  const spot = SLOOP_SPOTS[0];
  const direct = sloopFleet(spot);
  const gen = sloopFleetSteps(spot);
  let yields = 0;
  let stepped;
  for (;;) {
    const r = gen.next();
    if (r.done) { stepped = r.value; break; }
    yields++;
  }
  assert.ok(yields >= 3, `expected >= 3 yields for ${spot.boats.length} boats, got ${yields}`);
  assert.equal(stepped.triangles, direct.triangles);
  assert.deepEqual(stepped.positions, direct.positions);
  assert.deepEqual(stepped.colours, direct.colours);
});

test('iconSignScale defaults to 0.5 on touch and 1 on desktop, with ?iconSignScale override', () => {
  assert.equal(iconSignScale('', true), 0.5);
  assert.equal(iconSignScale('', false), 1);
  assert.equal(iconSignScale('?iconSignScale=1', true), 1);
  assert.equal(iconSignScale('?iconSignScale=0.5', false), 0.5);
});

test('iconPrewarmOn defaults to touch-only, with ?iconPrewarm=0/1 overrides', () => {
  assert.equal(iconPrewarmOn('', true), true);
  assert.equal(iconPrewarmOn('', false), false);
  assert.equal(iconPrewarmOn('?iconPrewarm=0', true), false);
  assert.equal(iconPrewarmOn('?iconPrewarm=1', false), true);
});
