import test from 'node:test';
import assert from 'node:assert/strict';
import { TAG_HEIGHT, tagBox } from './mapMarker.ts';

test('a tag is as wide as its words, centred on its point, and stays on the canvas', () => {
  assert.deepEqual(tagBox({ x: 200, y: 100, maxWidth: 240, within: 400 }, 78), { x: 150, y: 100 - TAG_HEIGHT / 2, w: 100, h: TAG_HEIGHT });
  assert.equal(tagBox({ x: 5, y: 100, maxWidth: 240, within: 400 }, 78).x, 12);
  assert.equal(tagBox({ x: 399, y: 100, maxWidth: 240, within: 400 }, 78).x, 288);
  assert.equal(tagBox({ x: 200, y: 100, maxWidth: 240, within: 400 }, 900).w, 240);
});
