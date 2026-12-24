import test from 'node:test';
import assert from 'node:assert/strict';
import {boardQuads, freeRuns, PROUD} from './timber-front-kit';

const area = (qs: {pts: [number, number, number][]}[]) => qs.reduce((s, {pts: p}) => s + Math.abs((p[1][0] - p[0][0]) * (p[2][1] - p[1][1])), 0);
const hole = {t0: 2, t1: 4, y0: 1.1, y1: 2.05, depth: 0.1, back: null};

test('openings leave free runs, also when they overlap the wall end', () => {
  assert.deepEqual(freeRuns(10, [hole, {t0: 9, t1: 12, y0: 0, y1: 3}], 1.5, 1.7), [[0, 2], [4, 9]]);
  assert.deepEqual(freeRuns(10, [hole], 2.05, 2.3), [[0, 10]]);
});

test('boards cover the wall but for the joints, round its openings, whatever the course height', () => {
  for (const course of [0.17, 0.24, 0.4]) {
    const quads = [...boardQuads({len: 12, y0: 0, y1: 4, holes: [hole]}, {tones: ['bronze', 'copper', 'gold'], course}).values()].flat();
    assert.ok(Math.abs(area(quads) - (48 - 2 * 0.95)) < 0.6, `course ${course}: ${area(quads)}`);
    for (const {pts} of quads) for (const [t, y, o] of pts) assert.ok(t >= 0 && t <= 12 && y >= -1e-9 && y <= 4 + 1e-9 && o >= 0.02 && o <= PROUD + 0.035 + 1e-9);
  }
});

test('the same wall gets the same planks; a falling roof line stops the courses', () => {
  const wall = {len: 8, y0: 0, y1: 3, holes: []}, tones: ['bronze', 'copper'] = ['bronze', 'copper'];
  assert.deepEqual([...boardQuads(wall, {tones})], [...boardQuads(wall, {tones})]);
  const topAt = (t: number) => 3 - t * 0.25;
  for (const {pts} of [...boardQuads(wall, {tones, topAt}).values()].flat()) for (const [t, y] of pts) assert.ok(y <= topAt(t) + 1e-9);
});
