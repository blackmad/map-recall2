import assert from 'node:assert/strict';
import test from 'node:test';
import { darkLanePieces, darkLanes } from './darkLanes.js';
import type { Vec2 } from './surface.js';

const street: Vec2[] = [[0, 0], [100, 0]];
/** Piece 0: a strip 1 to 3 m left of the street, x 10..60. Piece 1: the same on the right. Piece 2: a long path that only starts beside it. */
const cycleAt = (x: number, y: number) => (y > 1 && y < 3 && x > 10 && x < 60 ? 0 : y < -1 && y > -3 && x > 10 && x < 60 ? 1 : y > 1 && y < 3 && x > 80 ? 2 : -1);
const lengthOf = (k: number) => (k === 2 ? 400 : 50);

/** Brick up to x = 30, asphalt after. */
const streetAt = (x: number, y: number) => (Math.abs(y) <= 1 ? (x < 30 ? 'klinker' : 'asphalt') : null);

test('a strip along the side the map calls black takes the street surface; the other side and a path that runs off do not', () => {
  const lanes = darkLanes([{ tags: { highway: 'unclassified', 'cycleway:left': 'lane', 'cycleway:left:surface:colour': 'black' }, points: street }]);
  assert.deepEqual(darkLanePieces(lanes, cycleAt, streetAt, lengthOf), [{ piece: 0, surface: 'asphalt' }]);
});

test('red, or no colour at all, changes nothing', () => {
  assert.equal(darkLanes([{ tags: { highway: 'tertiary', 'cycleway:both': 'lane', 'cycleway:both:surface:colour': 'red' }, points: street }, { tags: { highway: 'tertiary', cycleway: 'lane' }, points: street }]).length, 0);
});

test('a path of its own, and a street the photos show red, are left alone', () => {
  assert.equal(darkLanes([{ tags: { highway: 'cycleway', 'surface:colour': 'grey' }, points: street }, { tags: { highway: 'tertiary', name: 'Olympiaweg', 'cycleway:both': 'lane', 'cycleway:both:surface:colour': 'black' }, points: street }]).length, 0);
});

test('a lane without a colour is plain only in the streets read from the photos', () => {
  const lane = (name: string) => darkLanes([{ tags: { highway: 'tertiary', name, 'cycleway:right': 'lane' }, points: street }]);
  assert.deepEqual(lane('Distelweg').map(l => l.side), [-1]);
  assert.equal(lane('Kinkerstraat').length, 0);
  assert.equal(darkLanes([{ tags: { highway: 'tertiary', name: 'Distelweg', 'cycleway:right': 'track' }, points: street }]).length, 0);
});
