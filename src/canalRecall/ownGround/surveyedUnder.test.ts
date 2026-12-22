import assert from 'node:assert/strict';
import test from 'node:test';
import { surveyedUnder } from './surveyedUnder.js';
import type { DeckSurface } from './surface.js';
import type { RoadIndex } from './roadSurfaces.js';

const s = Array.from({ length: 41 }, (_, i) => i * 0.5); // stations closer together than the test step, as the real ones
const deck = (under?: [number, number][]) => ({ profile: { x: s, y: s.map(() => 0), s, under, halfWidth: s.map(() => 5) } }) as unknown as DeckSurface;
/** Polygons as [from x, to x, class, level]. */
const roads = (list: [number, number, string, number, number?][]) => ({
  records: list.map(([, , c, h]) => ({ c, h })),
  findAll: (x: number, y: number) => list.flatMap(([a, b, , , side], k) => (x >= a && x < b && (!side || y * side > 0) ? [k] : [])),
}) as unknown as RoadIndex;

test('a cycle path below the bridge polygon counts (the Ringweg-West over the Erasmusgracht)', () => {
  assert.equal(surveyedUnder(deck([[12, 18]]), roads([[5, 19, 'carriage', 1], [13, 16, 'cycle', 0]])), true);
});

test('a path under one side of the deck counts (Ringweg-Noord 7376548, whose line runs in the median)', () => {
  assert.equal(surveyedUnder(deck([[12, 18]]), roads([[5, 19, 'carriage', 1, -1], [13, 16, 'cycle', 0, -1]])), true);
});

test('a bank does not: one polygon at a place, or grass under the deck (Coentunnelcircuit)', () => {
  assert.equal(surveyedUnder(deck([[2, 18]]), roads([[5, 10, 'carriage', 0], [10, 18, 'carriage', 1]])), false);
  assert.equal(surveyedUnder(deck([[2, 18]]), roads([[0, 20, 'carriage', 1], [5, 15, 'verge', 0]])), false);
});

test('a street under the deck but outside the hole ranges does not', () => {
  assert.equal(surveyedUnder(deck([[2, 6]]), roads([[0, 20, 'carriage', 1], [10, 15, 'cycle', 0]])), false);
  assert.equal(surveyedUnder(deck(), roads([[0, 20, 'carriage', 1], [10, 15, 'cycle', 0]])), false);
});
