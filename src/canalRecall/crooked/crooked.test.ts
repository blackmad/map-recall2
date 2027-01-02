import test from 'node:test';
import assert from 'node:assert/strict';
import { SegmentGrid } from '../streetFronts.js';
import { setModelled, withModelled } from './modelled.js';
import { builtAsOne, bendChunk, bent, crookedHouses, draw, frontOf, GROUND_M, type OldHouse, type Pt } from './crooked.js';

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
    assert.ok(y <= 0 && y > -0.7, `top ${y}`); assert.ok(z <= 12 && z > 11.6 - 0.05, `height ${z}`);
  }
});

test('most houses a little, some clearly', () => {
  const tops = [...crookedHouses(row, row, streets, 1).values()].map(c => c.forward * 12), clear = tops.filter(t => t > 0.53).length;
  assert.ok(clear >= 2 && clear <= 14, `${clear} of ${tops.length}`);
});

test('the wall between two old neighbours is one wall: both lap over it, at every height', () => {
  const all = crookedHouses(row, row, streets, 1);
  for (let i = 1; i < row.length; i++) for (const z of [1, GROUND_M, 7, 12]) {
    const x = (i - 20) * 5, left = bent(all.get(`h${i - 1}`)!, x, 0, z), right = bent(all.get(`h${i}`)!, x, 0, z), lap = left[0] - right[0];
    assert.ok(lap > 0 && lap < 0.06, `house ${i} at ${z} m: ${lap}`);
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

test('behind each seam stands one dark wall, behind both fronts, held by the neighbour that leans least', () => {
  const all = crookedHouses(row, row, streets, 1);
  for (let i = 1; i < row.length; i++) {
    const a = all.get(`h${i - 1}`)!, b = all.get(`h${i}`)!, x = (i - 20) * 5, held = [a, b].filter(c => c.joints.some(j => j.x0 < x - 0.1 && j.x1 > x + 0.1 || j.x1 < x - 0.1 && j.x0 > x + 0.1));
    assert.equal(held.length, 1, `seam ${i}`);
    assert.ok(held[0].forward <= Math.min(a.forward, b.forward));
    assert.ok(held[0].joints.every(j => j.out < -0.1 && j.y0 > 0.1));
  }
});

test('beside a house with a hand-made model the joint stays upright', () => {
  setModelled({ models: { church: { p: ['2'] } } });
  const f = withModelled({ properties: { id: 'NL.IMBAG.Pand.2' } });
  setModelled(null);
  assert.equal((f.properties as { modelled?: boolean }).modelled, true);
  const c = crookedHouses([row[20]], [row[20], house('model', 1, 1650, { straight: true })], streets, 1).get('h20')!, j = c.joints[0];
  assert.equal(c.joints.length, 1);
  assert.deepEqual(bent(c, j.x0, j.y0, 9), [j.x0, j.y0, 9]);
});

test('no joint across an alley, nor at a house that is wider at the back', () => {
  const alley = [row[20], house('over', 1, 1650, { ring: [[5.9, 0], [10, 0], [10, 10], [5.9, 10]] as Pt[] })];
  assert.equal(crookedHouses(alley, alley, streets, 1).get('h20')!.joints.length, 0);
  const wide = [house('wide', 0, 1650, { ring: [[0, 0], [4, 0], [4, 1.5], [5, 1.5], [5, 10], [0, 10]] as Pt[] }), house('next', 1, 1950)];
  assert.equal(crookedHouses(wide, wide, streets, 1).get('wide')!.joints.length, 0);
});

test('a block built as one stays straight: the Marnixstraat housing of 1878, not a canal row, nor a later house by itself', () => {
  assert.equal(builtAsOne(1878, '19a54h'), true);
  assert.equal(builtAsOne(1737, 'run'), false);
  assert.equal(builtAsOne(1884, undefined), false);
});
