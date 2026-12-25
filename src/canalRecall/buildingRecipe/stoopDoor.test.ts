// Stoops meet their door (stoopDoorStep.ts). Named regression: feedback 94a6ec37 / 6b3aa469 (build eb7e2b0), the
// Entrepotdok-side block pand 0363100012164946, whose dice stoops stood a 0.54 m block across its painted doors.
import test from 'node:test';
import assert from 'node:assert/strict';
import {ExtraSink, EXTRA_BUDGET, wallExtras, type ExtraContext} from '../facadeExtras.ts';
import {doorSpan} from '../facadeOrnaments.ts';
import {genericStoopPlan} from '../stoopExtra.ts';
import {DOOR_STEP, RAISED_DOOR, stoopDoorEnabled} from '../stoopDoorStep.ts';

const PAND = 'NL.IMBAG.Pand.0363100012164946';
const wall = (over: Partial<ExtraContext> = {}): ExtraContext => ({
  id: PAND, style: 'canal', wallKey: 'w0', f: {x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1, len: 7}, base: 0, top: 18,
  layout: {bays: 2, bayWidthM: 3.5, groundM: 3.4, storeys: 5, storeyM: 3.0, doorBays: [0]}, wallHex: '#853d2d', accentHex: '#ffffff', groundLevel: true, streetSide: true, ...over,
});
const g = globalThis as {__canalRecallStoopDoor?: boolean};
/** The highest point any stoop part reaches in front of the painted door (wall frame: y is out, z up). */
function stoopTopAtDoor(c: ExtraContext, force: string): {top: number; tris: number} {
  const s = new ExtraSink(EXTRA_BUDGET.building), used = wallExtras({...c, registerForce: [force]}, s);
  assert.ok(used.includes(force), `${force} drew (${used.join(', ')})`);
  const d = doorSpan(c)!;
  let top = 0, tris = 0;
  for (const t of s.tris) {
    // Stoop stone in front of the door (out > 0.1 m), within the door's width.
    // Below 1.5 m: a door pediment or fanlight over the door is not a stoop.
    const out = -(t.p[0][1] + t.p[1][1] + t.p[2][1]) / 3, x = (t.p[0][0] + t.p[1][0] + t.p[2][0]) / 3;
    if (out < 0.1 || x < d.x - d.hw || x > d.x + d.hw || !t.p.every(p => p[2] <= 1.5)) continue;
    tris++; top = Math.max(top, ...t.p.map(p => p[2]));
  }
  return {top, tris};
}

test('flag: on by default, ?stoopDoor=0 / STOOP_DOOR=0 turn it off', () => {
  assert.equal(stoopDoorEnabled(null, null), true);
  assert.equal(stoopDoorEnabled('?world=live&stoopDoor=0', null), false);
  assert.equal(stoopDoorEnabled(null, '0'), false);
  assert.equal(stoopDoorEnabled('?stoopDoor=1', '0'), true);
});

test('0363100012164946: the dice stoops and the portiek steps are the painted door\'s doorstep, never a block across the door', () => {
  const c = wall(), sill = doorSpan(c)!.z0 - c.base;
  try {
    g.__canalRecallStoopDoor = true;
    for (const id of ['stoop', 'double-stoop', 'portiek']) {
      const {top, tris} = stoopTopAtDoor(c, id);
      assert.ok(tris > 0, `${id}: a doorstep is drawn`);
      assert.ok(top <= sill + 1e-6, `${id}: the step tops out at ${top.toFixed(2)} m, the painted door's sill is ${sill.toFixed(2)} m`);
    }
    g.__canalRecallStoopDoor = false;
    // Off: the slabs as before, up to 0.54 m (dice) / 0.75 m (double) in front of the door.
    assert.ok(stoopTopAtDoor(c, 'stoop').top > sill + 0.2);
    assert.ok(stoopTopAtDoor(c, 'double-stoop').top > sill + 0.4);
    assert.ok(stoopTopAtDoor(c, 'portiek').top > sill + 0.4);
  } finally { delete g.__canalRecallStoopDoor; }
  assert.ok(sill >= DOOR_STEP.minM, 'the generic painted door has a sill to stand a step on');
});

test('a stated stoop raises the door onto its landing (leaf from the landing up, in a white frame)', () => {
  const c = wall({stoop: {flight: 'front'}, stoopReachM: 4});
  try {
    g.__canalRecallStoopDoor = true;
    const s = new ExtraSink(EXTRA_BUDGET.building);
    wallExtras({...c, registerForce: ['stoop']}, s);
    const landing = c.base + genericStoopPlan(c)!.plan.landing.top, leaf = s.tris.filter(t => t.hex === RAISED_DOOR.leaf);
    assert.ok(leaf.length >= 2, 'a door leaf');
    const z = leaf.flatMap(t => t.p.map(p => p[2]));
    assert.ok(Math.abs(Math.min(...z) - landing) < 1e-6, `leaf from the landing (${landing})`);
    assert.ok(Math.max(...z) - landing >= RAISED_DOOR.minLeafM, 'a full-height leaf');
    assert.ok(s.tris.some(t => t.hex === RAISED_DOOR.frame), 'its white frame');
    g.__canalRecallStoopDoor = false;
    const off = new ExtraSink(EXTRA_BUDGET.building);
    wallExtras({...c, registerForce: ['stoop']}, off);
    assert.ok(!off.tris.some(t => t.hex === RAISED_DOOR.leaf), 'off: no raised leaf');
  } finally { delete g.__canalRecallStoopDoor; }
});

test('4e6f7a9b, Oudezijds Voorburgwal: the door surround of a raised door has its lintel at the raised door\'s head', () => {
  const c = wall({stoop: {flight: 'front'}, stoopReachM: 4}), painted = doorSpan(c)!;
  try {
    g.__canalRecallStoopDoor = true;
    const s = new ExtraSink(EXTRA_BUDGET.building), used = wallExtras({...c, registerForce: ['stoop', 'door-surround']}, s);
    assert.ok(used.includes('stoop') && used.includes('door-surround'), used.join(', '));
    const leafTop = Math.max(...s.tris.filter(t => t.hex === RAISED_DOOR.leaf).flatMap(t => t.p.map(p => p[2])));
    assert.ok(leafTop > painted.z1 + 0.05, 'the door is raised above the painted one');
    // The lintel: stands 0.2 m proud of the wall and spans the door.
    const lintel = s.tris.filter(t => t.p.some(p => p[1] < -0.19 && p[1] > -0.27) && t.p.every(p => p[2] > painted.z1 - 0.3 && p[2] < leafTop + 0.5 && Math.abs(p[0] - painted.x) < painted.hw + 0.4));
    assert.ok(lintel.length > 0, 'a lintel is drawn');
    assert.ok(Math.min(...lintel.flatMap(t => t.p.map(p => p[2]))) >= leafTop, `the lintel starts over the leaf (${leafTop.toFixed(2)} m)`);
  } finally { delete g.__canalRecallStoopDoor; }
});
