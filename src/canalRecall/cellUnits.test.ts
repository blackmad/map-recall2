// Note f80c544f: the shop cells of a two-business pand take the nearest business's room, not the pand's own.
import test from 'node:test';
import assert from 'node:assert/strict';
import { unitOfCell } from './cellUnits.js';

const local = (lng: number, lat: number): [number, number] => [lng, lat];
const units = [
  { template: 'dentalClinic', word: 'KLINIEK', s: [0, 0, 23, 0] as const },
  { template: 'fitness', word: 'HAPPY BODIES', s: [23, 0, 43, 0] as const },
];

test('Eendrachtstraat (Happy Bodies, pand 0363100012064613): each cell takes the unit it stands in', () => {
  assert.equal(unitOfCell(3, 0.3, units, local)?.template, 'dentalClinic');
  assert.equal(unitOfCell(20, 0.3, units, local)?.template, 'dentalClinic');
  assert.equal(unitOfCell(26, 0.3, units, local)?.template, 'fitness');
  assert.equal(unitOfCell(42, 0.3, units, local)?.template, 'fitness');
});

test('a cell no unit reaches, or a pand of one business, keeps the pand front (null)', () => {
  assert.equal(unitOfCell(60, 0, units, local), null);
  assert.equal(unitOfCell(3, 0, [units[0]], local), null);
  assert.equal(unitOfCell(3, 0, undefined, local), null);
});
