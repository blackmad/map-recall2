import assert from 'node:assert/strict';
import test from 'node:test';
import { quayWallMesh, shoreLevelsFromWater, type WaterGeometry } from './water.js';
import type { Vec2 } from './surface.js';

const ditch: Vec2[] = [[0, 0], [10, 0], [10, 4], [0, 4]];
const pond: Vec2[] = [[50, 0], [60, 0], [60, 4], [50, 4]];
const along: Vec2[] = [[0, 0], [10, 0]];

test('a quay reaches down into its own water where the level file says otherwise (Golfbaanpad)', () => {
  const shoreLevels = shoreLevelsFromWater([[ditch], [pond]], [-6.12, -5.77], [along], [-5.77]);
  assert.deepEqual(shoreLevels, [-6.12]);
  const geo: WaterGeometry = { polygons: [], shores: [along], shoreLevels };
  const z = quayWallMesh(geo, () => -4.6, -1.77).positions.filter((_, i) => i % 3 === 2);
  assert.ok(Math.min(...z) < -6.12, `wall foot ${Math.min(...z)}`);
});

test('one shore along two waters goes down to the lower one, touching at a corner is not along', () => {
  const upper: Vec2[] = [[10, 0], [20, 0], [20, 4], [10, 4]];
  assert.deepEqual(shoreLevelsFromWater([[ditch], [upper]], [-6, -5], [[[0, 0], [10, 0], [20, 0]]], [-5]), [-6]);
  assert.deepEqual(shoreLevelsFromWater([[ditch], [upper]], [-6, -5], [[[10, 0], [20, 0]]], [-5]), [-5]);
});

test('a shore that bounds no polygon keeps its own level', () => {
  assert.deepEqual(shoreLevelsFromWater([[ditch], [pond]], [-6, -5], [[[90, 0], [99, 0]]], [-3]), [-3]);
});
