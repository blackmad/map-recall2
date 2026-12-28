import test from 'node:test';
import assert from 'node:assert/strict';
import { designs, pieces } from './streetDesigns.ts';
import type { StreetWall } from './street-walls-list.ts';

const wall = (id: string, x: number, more: Partial<StreetWall> = {}): StreetWall => ({ id, block: 'b', year: 1955, storeys: 4, left: { x, y: 0 }, right: { x: x + 12, y: 0 }, lenM: 12, topM: 13, bearingDeg: 180, streetM: 8, ...more });
const none = { has: () => false, shot: () => false, ends: [] };
test('flats of one design are photographed once, the most common design first', () => {
  const pands = new Map([['a', [wall('a', 0)]], ['b', [wall('b', 12, { streetM: 2 })]], ['c', [wall('c', 24)]], ['d', [wall('d', 40, { lenM: 20 })]]]);
  const out = designs(pands, none);
  assert.deepEqual(out.map(d => [d.walls[0].id, d.covers]), [['a', 3], ['d', 1]]);
  assert.deepEqual(designs(pands, { ...none, has: id => id === 'a', shot: id => id === 'b' })[0].walls.map(w => w.id), ['c']);
});
test('the front is the wall nearest the street that is no end wall', () => {
  const front = wall('a', 0), end = wall('a', 100, { streetM: 2 });
  assert.equal(designs(new Map([['0363100012000001', [{ ...front, id: '0363100012000001' }, { ...end, id: '0363100012000001' }]]]), { ...none, ends: [{ id: 'NL.IMBAG.Pand.0363100012000001', left: end.left, right: end.right }] })[0].walls[0].streetM, 8);
});
test('a long front is cut in photos that overlap at the seams', () => {
  assert.deepEqual(pieces(10, 1), [[-1, 11]]);
  assert.deepEqual(pieces(20, 1), [[-1, 11], [9, 21]]);
});
