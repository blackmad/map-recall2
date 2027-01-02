import test from 'node:test';
import assert from 'node:assert/strict';
import { SegmentGrid } from '../streetFronts.js';
import { bendChunk, bent, crookedHouses, draw, frontOf, GROUND_M, type OldHouse, type Pt } from './crooked.js';

// A row of houses 5 m wide and 10 deep along y = 0, the street before them at y = -6.
const streets = new SegmentGrid([-200, -6, 200, -6]);
const house = (id: string, i: number, year: number | null = 1650, more: Partial<OldHouse> = {}): OldHouse =>
  ({ id, year, heightM: 12, ring: [[i * 5, 0], [i * 5 + 5, 0], [i * 5 + 5, 10], [i * 5, 10]] as Pt[], ...more });
const row = Array.from({ length: 40 }, (_, i) => house(`h${i}`, i - 20));
const near = (a: number, b: number, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol, `${a} is not ${b}`);

test('the front is the wall with the street before it', () => {
  const f = frontOf(row[20].ring, streets)!;
  near(f.nx, 0); near(f.ny, -1); near(f.w, 5); near(f.y, 0);
});

test('off without the flag, and new, unknown, wide, low and straight houses are never bent', () => {
  assert.equal(crookedHouses(row, row, streets, 0).size, 0);
  const others = [house('new', 0, 1930), house('no year', 1, null), house('low', 2, 1650, { heightM: 3 }), house('model', 3, 1650, { straight: true }),
    { id: 'wide', year: 1650, heightM: 12, ring: [[20, 0], [40, 0], [40, 10], [20, 10]] as Pt[] }];
  assert.equal(crookedHouses(others, others, streets, 1).size, 0);
});

test('a house is bent the same whichever neighbours are on the page with it, and the foot stays', () => {
  const all = crookedHouses(row, row, streets, 1), one = crookedHouses([row[20]], row.slice(19, 22), streets, 1);
  assert.deepEqual(one.get('h20'), all.get('h20'));
  assert.deepEqual(bent(all.get('h20')!, 2, 0, 0), [2, 0, 0]);
});

test('fronts lean to the street, never back, and nothing rises', () => {
  for (const c of crookedHouses(row, row, streets, 1).values()) for (const s of [0, 2.5, 5]) {
    const x = c.front.x + c.front.ux * s, [, y, z] = bent(c, x, 0, 12);
    assert.ok(y <= 0 && y > -0.5, `top ${y}`); assert.ok(z <= 12 && z > 11.8 - 0.05, `height ${z}`);
  }
});

test('most houses a little, some clearly', () => {
  const tops = [...crookedHouses(row, row, streets, 1).values()].map(c => c.forward * 12), clear = tops.filter(t => t > 0.3).length;
  assert.ok(clear >= 2 && clear <= 14, `${clear} of ${tops.length}`);
});

test('the wall between two old neighbours is one wall: both lap over it, at every height', () => {
  const all = crookedHouses(row, row, streets, 1);
  for (let i = 1; i < row.length; i++) for (const z of [1, GROUND_M, 7, 12]) {
    const x = (i - 20) * 5, left = bent(all.get(`h${i - 1}`)!, x, 0, z), right = bent(all.get(`h${i}`)!, x, 0, z), lap = left[0] - right[0];
    assert.ok(lap > 0 && lap < 0.03, `house ${i} at ${z} m: ${lap}`);
  }
});

test('a straight neighbour is named, so its side wall is drawn, and the wall to it stays plumb', () => {
  const beside = new Set<string>(), two = [row[20], house('new', 1, 1960)], c = crookedHouses(two, two, streets, 1, beside).get('h20')!;
  assert.deepEqual([...beside], ['new']);
  near(c.aside[1], 0);
});

test('a chunk: the house and its parts and panes move, the front of a hand-made model does not', () => {
  const houses = crookedHouses(row, row, streets, 1), ids = ['h20', 'h20:part1', 'h20:pane', 'h20:bay', 'other'];
  const positions = new Float32Array(ids.flatMap(() => [2, 0, 9])), ranges = ids.map((id, i) => ({ id, start: i, count: 1 }));
  assert.equal(bendChunk({ positions, ranges }, houses), 3);
  const y = (i: number) => positions[i * 3 + 1];
  assert.ok(y(0) < 0); assert.equal(y(1), y(0)); assert.equal(y(2), y(0)); assert.equal(y(3), 0); assert.equal(y(4), 0);
});

test('draw is spread evenly', () => {
  const n = Array.from({ length: 2000 }, (_, i) => draw(`036310001216${i}/forward`)), low = n.filter(v => v < 0.17).length / n.length;
  assert.ok(Math.abs(low - 0.17) < 0.03, `${low}`);
});
