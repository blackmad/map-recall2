/**
 * Dormers beside a raised crown on part of the front (fit.ts dormersBesideCrown, face-fronts audit 2026-12-12): Van Baerlestraat
 * 22-30 (baerle-22-30 122051) put two evenly spaced dormers half inside its point crown on 0.3-0.7 of a 13.7 m front.
 *   node --import tsx --test src/canalRecall/buildingRecipe/dormersBesideCrown.test.ts
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dormersBesideCrown} from './fit.ts';

const evenly = (k: number, w0: number, mw: number) => { const gap = (mw - k * w0) / (k + 1); return (i: number) => ({left: gap + i * (w0 + gap), w: w0}); };
const overlap = (d: {left: number; w: number}, c: [number, number]) => Math.min(c[1], d.left + d.w) - Math.max(c[0], d.left);

test('baerle-22-30 122051: two dormers on a 13.65 m front with its crown on 0.3-0.7 stand one each side of it, clear of the crown', () => {
  const mw = 13.654, crown: [number, number] = [0.3 * mw, 0.7 * mw], w0 = 1.6;
  // Evenly spaced they stand through the crown (the bug).
  assert.ok([0, 1].some(i => overlap(evenly(2, w0, mw)(i), crown) > 0.05));
  const r = dormersBesideCrown(2, w0, mw, crown, evenly(2, w0, mw))!;
  assert.equal(r.dropped, 0);
  assert.equal(r.spans.length, 2);
  for (const d of r.spans) assert.ok(overlap(d, crown) <= -0.15 + 1e-9, `dormer ${JSON.stringify(d)} keeps 0.15 m off the crown`);
  assert.ok(r.spans[0].left + r.spans[0].w < crown[0] && r.spans[1].left > crown[1], 'one each side');
  assert.ok(r.spans[0].left >= 0.15 - 1e-9 && r.spans[1].left + r.spans[1].w <= mw - 0.15 + 1e-9, 'clear of the party walls');
});

test('dormersBesideCrown: null (byte-identical) when no evenly spaced dormer touches the crown; drops what finds no room', () => {
  const mw = 10, w0 = 1.2;
  // A narrow crown between two evenly spaced dormers: untouched.
  const even = evenly(2, w0, mw);
  assert.equal(dormersBesideCrown(2, w0, mw, [even(0).left + w0 + 0.2, even(1).left - 0.2], even), null);
  // A crown over nearly all the front: one dormer fits on a 1.6 m side, the other finds no roof.
  const r = dormersBesideCrown(2, w0, mw, [1.6, 9.9], evenly(2, w0, mw))!;
  assert.equal(r.spans.length, 1);
  assert.equal(r.dropped, 1);
  assert.ok(r.spans[0].left + r.spans[0].w <= 1.6 - 0.15 + 1e-9);
});
