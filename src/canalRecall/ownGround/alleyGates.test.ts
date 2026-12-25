import assert from 'node:assert/strict';
import test from 'node:test';
import { closesAlley, readAlleyGates, Segments } from '../../../scripts/own-ground/alley-gates.ts';
import { ALLEY_GATE_H, alleyGate } from './alleyGates.ts';
import { emptyMesh } from './drape.ts';

const box = (s: Segments, id: string, x0: number, y0: number, x1: number, y1: number) => { const r: [number, number][] = [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]; for (let i = 1; i < 5; i++) s.add(r[i - 1], r[i], id); };
const row = () => { const houses = new Segments(), ways = new Segments(); box(houses, 'a', 0, 0, 6, 10); box(houses, 'b', 8, 0, 14, 10); ways.add([-20, -5], [30, -5], 'street'); return { houses, ways }; };

test('a wall from house to house on the street closes the alley', () => {
  const { houses, ways } = row();
  assert.equal(closesAlley([[6, 0.1], [8, 0]], houses, ways), null);
});

test('a wall is no alley gate along a front, off the street, or across a way', () => {
  const { houses, ways } = row();
  assert.equal(closesAlley([[1, 0], [4, 0]], houses, ways), 'not between two houses');
  assert.equal(closesAlley([[8, 0], [30, 0]], houses, ways), 'width');
  box(houses, 'c', 0, -3, 14, -2); // a house between the mouth and the street
  assert.equal(closesAlley([[6, 0], [8, 0]], houses, ways), 'no street in sight');
  const open = row(); open.ways.add([7, -5], [7, 20], 'alley');
  assert.equal(closesAlley([[6, 0], [8, 0]], open.houses, open.ways), 'a way runs through');
});

test('the gate stands on the ground, reaches into both houses and keeps its paint', () => {
  for (const kind of ['gate', 'bars'] as const) for (const w of [0.8, 1.5, 2.4, 4]) {
    const m = emptyMesh(true), again = emptyMesh(true);
    assert.equal(alleyGate(m, [0, 0], [w, 0], kind, 'x', () => 1), w);
    alleyGate(again, [0, 0], [w, 0], kind, 'x', () => 1);
    assert.deepEqual(m, again);
    const xs = m.positions.filter((_, i) => i % 3 === 0), zs = m.positions.filter((_, i) => i % 3 === 2);
    assert.ok(Math.min(...xs) < 0 && Math.max(...xs) > w);
    assert.ok(Math.max(...zs) >= 1 + ALLEY_GATE_H[kind] && Math.min(...zs) <= 1.06);
  }
});

test('Lauriergracht: the alley of note 0019fa3d has its gate', () => {
  assert.ok(readAlleyGates().some(g => g.k === 'gate' && Math.abs(g.line[0][0] - 4.88238) < 3e-5 && Math.abs(g.line[0][1] - 52.37196) < 2e-5));
});
test('gate colours are screen colours (sRGB): none is so dark that it draws black', () => {
  for (const kind of ['gate', 'bars'] as const) for (const id of ['a', 'b', 'c', 'd']) {
    const m = emptyMesh(true);
    alleyGate(m, [0, 0], [2.4, 0], kind, id, () => 0);
    for (let i = 0; i < m.colors!.length; i += 3) assert.ok(Math.max(m.colors![i], m.colors![i + 1], m.colors![i + 2]) >= 0.15, `${kind} ${id}`);
  }
});
