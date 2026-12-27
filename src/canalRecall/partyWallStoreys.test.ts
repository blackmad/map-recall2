import { test } from 'node:test';
import assert from 'node:assert/strict';
import { wholeCellPieces, type CellPiece } from './partyWallStoreys.ts';

// A 3-storey 'upper' wall from 3.2 m to 12.2 m (3 m storeys), 10 m long.
const q: CellPiece = { kind: 'upper', layer: 7, z0: 3.2, z1: 12.2, v1: 3, u0: 0, u1: 4, along0: 0, along1: 1 };
const raised = (z0: number): CellPiece => ({ ...q, z0, v0: (z0 - 3.2) / 3 });

test('18a9d3: a lower neighbour cutting a window row part-way leaves plain wall up to the next whole row', () => {
  const out = wholeCellPieces(q, [raised(7.7)], 1, 10, [7.7]);
  assert.equal(out.length, 2);
  const [plain, rows] = out;
  assert.equal(plain.layer, 1); assert.equal(plain.kind, 'upper-wall');
  assert.equal(plain.z0, 7.7); assert.ok(Math.abs(plain.z1 - 9.2) < 1e-9);
  assert.equal(rows.layer, 7); assert.ok(Math.abs(rows.z0 - 9.2) < 1e-9); assert.equal(rows.v0, 2);
});

test('unchanged: no neighbour cut, a cut on a row line, a non-neighbour cut, no plain layer', () => {
  const p = [raised(7.7)];
  assert.equal(wholeCellPieces(q, [q], 1, 10, [7.7])[0], q);
  assert.deepEqual(wholeCellPieces(q, [raised(9.2)], 1, 10, [9.2]), [raised(9.2)]);
  assert.equal(wholeCellPieces(q, p, 1, 10, [5])[0], p[0]);
  assert.equal(wholeCellPieces(q, p, undefined, 10, [7.7]), p);
  assert.equal(wholeCellPieces({ ...q, kind: 'shell-wall' }, p, 1, 10, [7.7]), p);
});

test('wholeColumnPieces: a cell a shopfront ends in part-way through its window is drawn plain (Wax Bar, note 615d5496)', async () => {
  const { wholeColumnPieces } = await import('./partyWallStoreys.ts');
  // A 12 m edge of 4 m cells; the front ends at 6.8 m, 0.7 of the way into cell 1.
  const piece = { kind: 'door', layer: 3, z0: 0, z1: 3.8, v0: 0, v1: 1, u0: 6.8 / 4, u1: 2, along0: 6.8 / 12, along1: 8 / 12 };
  const out = wholeColumnPieces([piece], 9, 12, [6.8]);
  assert.equal(out.length, 1);
  assert.equal(out[0].kind, 'upper-wall');
  assert.equal(out[0].layer, 9);
  // Ending in the pier (0.1 in) or with no front end, the piece comes back as it was.
  const pier = { ...piece, u0: 1.9, along0: 7.6 / 12 };
  assert.deepEqual(wholeColumnPieces([pier], 9, 12, [7.6]), [pier]);
  assert.deepEqual(wholeColumnPieces([piece], 9, 12, [3]), [piece]);
  // A longer piece keeps its whole cells: the part cell turns plain, the rest from u = 2 keeps its windows.
  const long = { ...piece, kind: 'ground', u1: 3, along1: 1 };
  const split = wholeColumnPieces([long], 9, 12, [6.8]);
  assert.deepEqual(split.map(p => [p.kind, +(p.along0 * 12).toFixed(2), +(p.along1 * 12).toFixed(2)]), [['upper-wall', 6.8, 8], ['ground', 8, 12]]);
  assert.equal(split[1].u0, 2);
});

test('wholeColumnPieces: the wall\'s own end is no cut (Spuistraat 37: a front over a wall traced in pieces)', async () => {
  const { wholeColumnPieces } = await import('./partyWallStoreys.ts');
  // The 2.2 m piece of a stepped wall holds the last 0.6 of a cell; the front covers the piece from end to end.
  const upper = { kind: 'upper', layer: 3, z0: 3.8, z1: 10, v0: 0, v1: 2, u0: 0.4, u1: 1, along0: 0, along1: 1 };
  assert.deepEqual(wholeColumnPieces([upper], 9, 2.2, [0, 2.2]), [upper]);
  const first = { ...upper, u0: 0, u1: 0.4 };
  assert.deepEqual(wholeColumnPieces([first], 9, 1.3, [0, 1.3]), [first]);
});

test('wholeColumnPieces: the wall\'s own end is no front end (A Sense Of Place, Willemsstraat: three windows, two to a cell)', async () => {
  const { wholeColumnPieces } = await import('./partyWallStoreys.ts');
  // The storeys above the shop: cells 0 to 1.5 over the whole 7.75 m wall, a front that runs to its end.
  const upper = { kind: 'upper', layer: 91, z0: 3.4, z1: 11.76, v0: 0, v1: 3, u0: 0, u1: 1.5, along0: 0, along1: 1 };
  assert.deepEqual(wholeColumnPieces([upper], 75, 7.75, [0, 0.22, 6.17, 7.75]), [upper]);
  // A front that ends inside the wall still turns the part window beside it plain.
  const beside = { ...upper, kind: 'ground', u0: 0.6, along0: 0.4 };
  assert.equal(wholeColumnPieces([beside], 75, 7.75, [3.1, 7.75])[0].kind, 'upper-wall');
});

test('Potvisstraat: a window row cut at its head by a deck, or at its foot, is drawn plain; a whole one stays', async () => {
  const { cutSides, wholeColumnPieces } = await import('./partyWallStoreys.ts');
  // The top storey stops 1 m short of its line: the head of its windows would be missing.
  const cut = { ...q, z1: 11.2, v1: 2 + 2 / 3 };
  assert.ok(cutSides(cut, 10, []).includes('top'), 'the fault as it was drawn');
  assert.deepEqual(cutSides(q, 10, []), []);
  // A neighbour's box ends 4.5 m along a wall of 2.5 m cells: 0.8 of the way into the second.
  const beside = { ...q, along0: 0.45, u0: 1.8 };
  assert.deepEqual(cutSides(beside, 10, [4.5]), ['end']);
  assert.deepEqual(cutSides(beside, 10, []), [], 'only where a box ends');
  for (const p of wholeColumnPieces([beside], 1, 10, [4.5]).filter(p => p.layer !== 1)) assert.deepEqual(cutSides(p, 10, [4.5]), []);
});

test('wholeColumnPieces: the end of the wall is no cut (Rozengracht, windowless storeys over a bakery)', async () => {
  const { wholeColumnPieces } = await import('./partyWallStoreys.ts');
  const over = { kind: 'upper', layer: 3, z0: 3.5, z1: 15, v0: 0, v1: 4, u0: 0.6, u1: 1.7, along0: 0, along1: 1 };
  assert.equal(wholeColumnPieces([over], 9, 5.3, [0, 5.3])[0], over);
});

test('a window at its own place that a neighbour cuts goes whole; the probe sees a cut one and passes a cropped texture', async () => {
  const { placedCutSides, wholePlaced } = await import('./partyWallStoreys.ts');
  const w: CellPiece = { kind: 'upper', layer: 7, z0: 4, z1: 5.6, v0: 0.3, v1: 0.8, u0: 0.2, u1: 0.8, along0: 0.2, along1: 0.4 }, cut = { ...w, z0: 4.5 };
  assert.deepEqual(wholePlaced(w, [w], 1, 10), [w]);
  assert.deepEqual(placedCutSides(w, w), []);
  assert.deepEqual(placedCutSides(cut, w), ['bottom']);
  assert.ok(wholePlaced(w, [cut], 1, 10).every(p => p.layer === 1 && p.kind === 'upper-wall'));
});
