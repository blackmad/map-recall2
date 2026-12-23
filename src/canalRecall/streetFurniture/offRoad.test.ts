import test from 'node:test';
import assert from 'node:assert/strict';
import { placeRow, plateShifts, roadPoints, rowShift } from './offRoad.ts';

const road = (_x: number, y: number) => y < 0; // the kerb at y = 0
const u: [number, number] = [1, 0];

test('a row hanging over the kerb moves just clear of it, as one', () => {
  const row = [{ x: 0, y: 0.4 }, { x: 1.8, y: 0.4 }], s = rowShift(row, u, road);
  assert.ok(s > 0.34 && s < 0.46, `${s}`);
  for (const p of row) assert.equal(roadPoints({ x: p.x, y: p.y + s }, u, road), 0);
});
test('a row on the paving, and one the survey puts well into the road, stay', () => {
  assert.equal(rowShift([{ x: 0, y: 2 }], u, road), 0);
  assert.equal(rowShift([{ x: 0, y: -6 }], u, road), 0);
});
test('a plate the row cannot take along moves on its own (Karel du Jardinstraat, two strips either side of a cycle path)', () => {
  const path = (x: number, y: number) => (x < 1 ? y < 0 || y > 1.9 : y < 1.4); // the second plate's paving starts where the first one's ends
  const shifts = plateShifts([{ x: 0, y: 0.9 }, { x: 2, y: 0.9 }], u, path);
  assert.deepEqual(shifts[0], { shift: 0, own: false });
  assert.ok(shifts[1].own && shifts[1].shift > 1.2 && shifts[1].shift < 1.4, `${shifts[1].shift}`);
});
test('two containers on two strips stand along the kerb, not along the line between them', () => {
  const d = Math.SQRT1_2, strips = (_x: number, y: number) => y < 0 || (y > 1.7 && y < 3); // paving 0 to 1.7 and from 3 on
  const r = placeRow([{ x: 0, y: 0.85 }, { x: 3, y: 3.85 }], [d, d], [1, 0], strips);
  assert.deepEqual(r.u, [1, 0]);
  assert.equal(r.onRoadPoints, 0);
});
