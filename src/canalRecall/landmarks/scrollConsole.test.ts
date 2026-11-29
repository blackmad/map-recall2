import assert from 'node:assert/strict';
import test from 'node:test';
import {outlineArea, scrollConsoleOutline, type P2} from './scrollConsole';

const EDEN = {h: 2.2, top: 0.45, foot: 0.3, r: 0.12};

/** True when two open segments properly cross (shared end points do not count). */
function crosses(a: P2, b: P2, c: P2, d: P2): boolean {
  const o = (p: P2, q: P2, r: P2) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
}

test('the outline is closed counter-clockwise, simple, and spans the bracket', () => {
  const p = scrollConsoleOutline(EDEN);
  assert.ok(outlineArea(p) > 0, 'counter-clockwise');
  for (let i = 0; i < p.length; i++) for (let j = i + 2; j < p.length; j++) {
    if (i === 0 && j === p.length - 1) continue;
    assert.ok(!crosses(p[i], p[(i + 1) % p.length], p[j], p[(j + 1) % p.length]), `edges ${i} and ${j} cross`);
  }
  const os = p.map(q => q[0]), ys = p.map(q => q[1]);
  assert.equal(Math.min(...os), 0);
  assert.ok(Math.abs(Math.max(...os) - EDEN.top) < 1e-9);
  assert.equal(Math.min(...ys), 0);
  assert.equal(Math.max(...ys), EDEN.h);
});

test('the volute reaches the foot projection at its centre height', () => {
  const p = scrollConsoleOutline({...EDEN, steps: 4});
  assert.ok(p.some(q => Math.abs(q[0] - EDEN.foot) < 1e-9 && Math.abs(q[1] - EDEN.r) < 1e-9));
});

test('area lies between the wall-side rectangle under the volute and the full bounding box', () => {
  const p = scrollConsoleOutline(EDEN), area = outlineArea(p);
  assert.ok(area < EDEN.top * EDEN.h);
  assert.ok(area > (EDEN.foot - EDEN.r) * EDEN.h);
});

test('impossible brackets throw', () => {
  assert.throws(() => scrollConsoleOutline({...EDEN, foot: 0.5}), /past the top/);
  assert.throws(() => scrollConsoleOutline({...EDEN, foot: 0.1}), /stand off/);
  assert.throws(() => scrollConsoleOutline({...EDEN, h: 0.25}), /too short/);
  assert.throws(() => scrollConsoleOutline({...EDEN, r: 0}), /positive/);
});
