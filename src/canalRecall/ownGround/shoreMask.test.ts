// The land's cut follows a quay round its corners (26 December 2026, Atlas Maiorbrug: a splinter of land over the canal).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { INLAND_M, OUTSIDE_M, landPastWall, trueToShores } from './shoreMask.js';
import { buildWaterMask, maskDistance } from './water.js';
import type { Vec2 } from './surface.js';

// A canal with a slanted corner cut off it, off the raster: water on the left of each edge.
const RING: Vec2[] = [[10.3, 10.2], [30.4, 12.1], [31.7, 15.3], [30.9, 24.6], [12.2, 23.4]], SHORE: Vec2[] = [...RING, RING[0]];
const raw = buildWaterMask({ polygons: [[RING]], shores: [SHORE] }, 0, 0, 40, 36), mask = { ...raw, sdf: trueToShores(raw, [SHORE], [0, 0, 40, 36]) };
const wrong = (m: typeof raw, off: number, water: boolean): number => {
  let n = 0;
  for (let k = 0; k + 1 < SHORE.length; k++) { const [ax, ay] = SHORE[k], dx = SHORE[k + 1][0] - ax, dy = SHORE[k + 1][1] - ay, len = Math.hypot(dx, dy); for (let t = 0.05; t < len; t += 0.1) if (maskDistance(m, ax + dx * t / len + dy / len * off, ay + dy * t / len - dx / len * off) < 0 !== water) n++; }
  return n;
};

test('no land past the wall, not even in a corner', () => {
  assert.ok(wrong(raw, -OUTSIDE_M, true) > 10, 'the raster alone rounds the corners off');
  assert.ok(wrong(mask, -OUTSIDE_M, true) <= 5, 'half a metre of corners at most');
});
test('and no water behind the stone edge', () => { assert.ok(wrong(mask, INLAND_M + 0.05, false) <= 3); });
test('away from the shore nothing changes', () => {
  let moved = 0;
  for (let k = 0; k < raw.sdf.length; k++) if (Math.abs(raw.sdf[k]) > 2 && raw.sdf[k] !== mask.sdf[k]) moved++;
  assert.equal(moved, 0);
});
test('the count sees the splinter and not the stone', () => {
  const quay = (x: number, y: number) => { const d = maskDistance(mask, x, y); return d >= 0 && d < 0.35 ? 0 : -Infinity; };
  const of = (m: typeof raw) => landPastWall([SHORE], () => 0, quay, (x, y) => maskDistance(m, x, y) >= 0).m;
  assert.ok(of(raw) > 0.8); assert.ok(of(mask) < 0.2);
});
test('a quay head outside the shore keeps its land, and what spills beside it goes', () => {
  // A head of 4 by 3 m on the lower quay, put into the raster as land; its edges round off along the shore beside it.
  const head = (x: number, y: number) => x > 18 && x < 22 && y > 10 && y < 14, lifted = { ...mask, sdf: Float32Array.from(mask.sdf, (v, k) => { const x = raw.x0 + ((k % raw.width) + 0.5) * raw.res, y = raw.y0 + (Math.floor(k / raw.width) + 0.5) * raw.res; return head(x, y) ? 1 : v; }) };
  const cut = { ...lifted, sdf: trueToShores(lifted, [SHORE], [0, 0, 40, 36], head) }, beside = (m: typeof raw) => { let n = 0; for (let x = 16.5; x < 23.5; x += 0.05) { const y = 10.2 + (x - 10.3) * 1.9 / 20.1 + OUTSIDE_M + 0.01; if (!head(x, y) && maskDistance(m, x, y) >= 0) n++; } return n; };
  assert.ok(beside(lifted) > 3, `the head spills: ${beside(lifted)}`);
  assert.ok(beside(cut) < beside(lifted) / 2, `${beside(cut)} of ${beside(lifted)} left`);
  assert.ok(maskDistance(cut, 20, 12.5) > 0, 'the head itself stands');
});
