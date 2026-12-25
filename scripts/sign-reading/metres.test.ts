import assert from 'node:assert/strict';
import {test} from 'node:test';
import {joined, placeOf, type Opening} from './metres.ts';
import type {Cut} from './cutWall.ts';

const cut = (s0: number, s1: number): Cut => ({key: '', of: '', pand: '', pano: '', date: '', s0, s1, front: 18, top: 6.5, px: 110, a: {x: 0, y: 0}, b: {x: 18, y: 0}, out: 12, aside: 0});
const window = (from: number, to: number): Opening => ({what: 'window', x: [from, to], z: [0.5, 3], sure: 90});

test('a place on the picture becomes metres along the wall and above the street', () => {
  const tall = 6.5 + 34 / 110;
  assert.deepEqual(placeOf({s0: -1, s1: 9, top: 6.5, px: 110}, [80, 10], [34 / 110 / tall * 100, 100]), {x: [0, 7], z: [0, 6.5]});
});
test('an opening seen in both pieces is listed once', () => {
  assert.deepEqual(joined([{cut: cut(-1, 10), openings: [window(8.2, 9.6)]}, {cut: cut(8, 19), openings: [window(8.25, 9.62), window(12, 14)]}]).map(o => o.x), [[8.2, 9.62], [12, 14]]);
});
test('a window cut by the seam is joined again', () => {
  assert.deepEqual(joined([{cut: cut(-1, 10), openings: [window(6, 10)]}, {cut: cut(8, 19), openings: [window(8, 13)]}]).map(o => o.x), [[6, 13]]);
});
test('neighbouring openings in the overlap stay apart', () => {
  assert.deepEqual(joined([{cut: cut(-1, 10), openings: [window(6, 8.5)]}, {cut: cut(8, 19), openings: [window(8.7, 11)]}]).map(o => o.x), [[6, 8.5], [8.7, 11]]);
});
