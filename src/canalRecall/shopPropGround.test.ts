import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PROP_PAVEMENT_LIFT_M, propPavementLift } from './shopPropGround.js';
import { DRAPE_TOL, SIDEWALK_TOP } from './ownGround/roadSurfaces.js';
import { clearDoorRuns, retailFrontTris } from './retailFront.js';

// Named regression, notes 58196008 / 317c9df6 (David's ride 2026-12-11, Bilderdijkstraat 52.37026 4.87081: Swapfiets'
// and Freewheel's parked bikes "in the ground").
const G = globalThis as Record<string, unknown>;
const withFlag = <T>(on: boolean, f: () => T): T => { const prev = G.__canalRecallPropGround; G.__canalRecallPropGround = on; try { return f(); } finally { G.__canalRecallPropGround = prev; } };

test('the props lift reaches the pavement top and stays within its drape float', () => {
  assert.ok(PROP_PAVEMENT_LIFT_M >= SIDEWALK_TOP, 'on or over the sidewalk plane');
  assert.ok(PROP_PAVEMENT_LIFT_M <= SIDEWALK_TOP + DRAPE_TOL.foot.float, 'never over the highest pavement plane');
  assert.equal(withFlag(false, propPavementLift), 0);
  assert.equal(withFlag(true, propPavementLift), PROP_PAVEMENT_LIFT_M);
});

test('Swapfiets (58196008): a bike front\'s pavement bikes stand on the pavement, the front itself does not move', () => {
  const e = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1, len: 8 };
  const input = { template: 'bike' as const, word: 'SWAPFIETS', seed: 'NL.IMBAG.Pand.swapfiets', pavementM: 3 };
  const off = withFlag(false, () => retailFrontTris(input, e, 0.5, 7.5, 0, 4.2));
  const on = withFlag(true, () => retailFrontTris(input, e, 0.5, 7.5, 0, 4.2));
  assert.equal(on.length, off.length);
  let moved = 0, kept = 0;
  for (let i = 0; i < on.length; i++) {
    const dz = on[i].p.map((p, k) => p[2] - off[i].p[k][2]);
    if (dz.every(d => Math.abs(d - PROP_PAVEMENT_LIFT_M) < 1e-9)) moved++;
    else { assert.ok(dz.every(d => Math.abs(d) < 1e-12), `tri ${i} moved by ${dz}`); kept++; }
  }
  assert.ok(moved > 50, `pavement props lifted (${moved})`);
  assert.ok(kept > 50, `the front itself unchanged (${kept})`);
  const lowest = Math.min(...on.flatMap(t => t.p.map(p => p[2])).filter(z => z > 0.001));
  assert.ok(lowest >= 0, String(lowest));
});

test('clearDoorRuns: subtracts doorway clear-zones from shop pavement runs', () => {
  const runs = clearDoorRuns([[0.5, 7.5]], [[3.0, 4.0]]);
  assert.equal(runs.length, 2);
  assert.ok(runs[0][1] <= 3.0 - 0.32 + 1e-9);
  assert.ok(runs[1][0] >= 4.0 + 0.32 - 1e-9);
  // A run wholly covered by a door clear-zone is dropped.
  assert.deepEqual(clearDoorRuns([[2.8, 4.2]], [[3.0, 4.0]]), []);
});
