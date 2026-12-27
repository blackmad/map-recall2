import test from 'node:test';
import assert from 'node:assert/strict';
import { PANE_MAX_M } from '../look/clearWindows.js';
import { paneValues } from './modelPanes.js';

/** An upright quad facing +z, from (x, y), w wide and h high. */
const quad = (x: number, y: number, w: number, h: number): number[] => [x, y, 0, x + w, y, 0, x + w, y + h, 0, x, y + h, 0];
const QUAD = [0, 1, 2, 0, 2, 3];

test('every opening is one pane with its own place, width and hash', () => {
  const v = paneValues([...quad(0, 1, 1.2, 1.8), ...quad(2, 1, 0.9, 1.8)], [...QUAD, ...QUAD.map(i => i + 4)]);
  // Seen from the front, x runs right and y up.
  assert.deepEqual([...v.slice(0, 2)], [-127, -127]);
  assert.deepEqual([...v.slice(8, 10)], [127, 127]);
  assert.equal(v[2], Math.round(127 * 1.2 / PANE_MAX_M));
  assert.equal(v[18], Math.round(127 * 0.9 / PANE_MAX_M));
  assert.equal(new Set([v[3], v[7], v[11], v[15]]).size, 1);
  assert.notEqual(v[3], v[19]);
});

test('two triangles that share places but no vertices are one pane', () => {
  const q = quad(0, 0, 1, 2), at = (i: number) => q.slice(i * 3, i * 3 + 3), v = paneValues(QUAD.flatMap(at), [0, 1, 2, 3, 4, 5]);
  assert.equal(v[3], v[15]);
  assert.equal(v[2], v[14]);
});

test('level glass and sheets wider than a pane keep the plain view', () => {
  assert.deepEqual([...paneValues([0, 0, 0, 1, 0, 0, 1, 0, 1], [0, 2, 1])], new Array(12).fill(0));
  assert.deepEqual([...paneValues(quad(0, 0, PANE_MAX_M + 1, 3), QUAD)], new Array(16).fill(0));
});
