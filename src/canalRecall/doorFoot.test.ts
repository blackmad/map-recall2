import test from 'node:test';
import assert from 'node:assert/strict';
import { DOOR_FOOT, doorFeet } from './doorFoot.ts';
import { ExtraSink, type ExtraContext } from './facadeExtraCore.ts';

const wall = (o: Partial<ExtraContext> = {}) => ({ base: 0, groundLevel: true, shopfront: false, f: { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: 1, len: 6 }, ...o }) as unknown as ExtraContext;
const zs = (s: ExtraSink) => s.tris.flatMap(t => t.p.map(p => p[2]));

test('a door off the ground gets a step whose foot is the wall foot, so it reaches down with the wall', () => {
  const s = new ExtraSink(100);
  assert.equal(doorFeet(wall(), s, [{ x: 2, hw: 0.5, z0: 0.24 }], ['door-surround']), 1);
  assert.equal(Math.min(...zs(s)), 0);
  assert.equal(Math.max(...zs(s)), 0.24);
  assert.ok(s.tris.length <= DOOR_FOOT.tris);
});
test('a door at the ground keeps a low step; stoops, shops and high doors have their own way up', () => {
  const s = new ExtraSink(100), d = [{ x: 2, hw: 0.5, z0: 0 }];
  assert.equal(doorFeet(wall(), s, d, []), 1);
  assert.equal(Math.max(...zs(s)), DOOR_FOOT.minTopM);
  assert.equal(doorFeet(wall(), s, d, ['row-stoop']), 0);
  assert.equal(doorFeet(wall({ shopfront: true } as never), s, d, []), 0);
  assert.equal(doorFeet(wall(), s, [{ x: 2, hw: 0.5, z0: 1.4 }], []), 0);
});
