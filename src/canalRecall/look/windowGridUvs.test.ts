import test from 'node:test';
import assert from 'node:assert/strict';
import {wallGridUvs} from './windowGridUvs.ts';

/** A vertical quad (two triangles) from (x0,z0) to (x1,z1), 0..h high, wound to face its outward side. */
function wall(x0: number, z0: number, x1: number, z1: number, h: number): number[] {
  return [x0, 0, z0, x1, 0, z1, x1, h, z1, x0, 0, z0, x1, h, z1, x0, h, z0];
}

test('4c7e50dc: an oblique wall keeps the 3 m bay pitch along the wall', () => {
  const c = Math.cos(Math.PI / 5), s = Math.sin(Math.PI / 5);
  const uv = wallGridUvs(wall(0, 0, 12 * c, -12 * s, 6));
  const us = uv.filter((_, i) => i % 2 === 0);
  assert.ok(Math.abs(Math.max(...us) - Math.min(...us) - 12) < 1e-6, 'u spans the wall length, not its x extent');
});

test('4c7e50dc: two parallel faces of one stepped wall share one grid phase', () => {
  const a = wallGridUvs(wall(0, 0, 5, 0, 6)), b = wallGridUvs(wall(5, 0.8, 10, 0.8, 6));
  // u at x = 5 on the first face equals u at x = 5 on the second, offset 0.8 m in depth
  const u = (uv: number[], k: number) => uv[2 * k];
  assert.ok(Math.abs(u(a, 1) - u(b, 0)) < 1e-9);
});

test('roofs and flats keep the box projection', () => {
  const uv = wallGridUvs([0, 3, 0, 0, 3, 2, 2, 3, 0]);
  assert.deepEqual(uv, [0, 0, 0, 2, 2, 0]);
});
