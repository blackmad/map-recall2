import assert from 'node:assert/strict';
import test from 'node:test';
import { isPieceOf, settlePiece, type PieceInput } from './osmPieces.js';
import { wholePandId } from './splitPands.js';

const roof = (height: number) => ({ groundNap: 0, height, eaves: height - 0.3, ridge: height + 0.5, samples: 400 });
const piece = (over: Partial<PieceInput>): PieceInput => ({ tags: { building: 'yes' }, areaM2: 500, built: 1997, ahn4: null, bag3d: null, host: null, raisedM: null, partsShare: 0, ...over });

test('a large outline without a height takes the measured one, not 9 m (Parnassustoren, VUmc)', () => {
  const fix = settlePiece(piece({ ahn4: roof(56.8) }));
  assert.ok(fix && 'height' in fix && fix.height === 56.8 && fix.heightSource === 'ahn-dsm-p70');
});
test('a bay mapped on layer 1 is the upper storey of its own house (Joke Smitstraat)', () => {
  const fix = settlePiece(piece({ tags: { building: 'house', layer: '1' }, areaM2: 4.6, ahn4: roof(6), host: { id: 'w1', height: 6 } }));
  assert.ok(fix && 'height' in fix);
  assert.deepEqual([fix.height, fix.minHeight], [6, 3]);
});
test('a sliver under a tower is never taller than its own building', () => {
  const fix = settlePiece(piece({ areaM2: 5, ahn4: roof(45), host: { id: 'w1', height: 12 } }));
  assert.ok(fix && 'height' in fix && fix.height === 12);
});
test('lock walls and columns with nothing on them are no buildings; a column under a raised part reaches it', () => {
  assert.deepEqual(settlePiece(piece({ tags: { building: 'lock_wall' }, ahn4: roof(1) })), { drop: 'lock wall' });
  assert.deepEqual(settlePiece(piece({ areaM2: 0.3 })), { drop: 'loose column' });
  assert.deepEqual(settlePiece(piece({ areaM2: 0.3, raisedM: 4 })), { height: 4, heightSource: 'osm-column' });
  // Against a building it ends under the canopy over it, not at the building's roof (w1204842016: 28 m through one at 4 m).
  assert.deepEqual(settlePiece(piece({ areaM2: 0.5, host: { id: 'w1', height: 28.1 }, raisedM: 4, overM: 4 })), { height: 4, heightSource: 'osm-column' });
});
test('a stated height, a roof and an outline drawn by its parts are left alone; so is a building nobody measured', () => {
  for (const over of [{ tags: { building: 'yes', height: '9' } }, { tags: { building: 'roof' } }, { partsShare: 0.8 }]) assert.equal(settlePiece(piece({ ahn4: roof(20), ...over })), null);
  assert.equal(settlePiece(piece({ built: 2023, ahn4: roof(0.1) })), null);
  const fix = settlePiece(piece({ built: 2023, ahn4: roof(0.1), bag3d: 28.19 }));
  assert.ok(fix && 'height' in fix && fix.height === 28.19);
});
test('a building drawn from its storeys rises to the roof the laser saw, and never sinks (Science Park 904)', () => {
  const tags = { building: 'university', 'building:levels': '5' };
  const up = settlePiece(piece({ tags, areaM2: 3649, storeysM: 15, ahn4: roof(24.4) }));
  assert.ok(up && 'height' in up && up.height === 24.4);
  for (const over of [{ ahn4: roof(16) }, { ahn4: roof(4) }, { ahn4: roof(24), built: 2021 }, { ahn4: roof(24), storeysM: null }]) assert.equal(settlePiece(piece({ tags, areaM2: 3649, storeysM: 15, ...over })), null);
});
test('a piece belongs to the building with its register number, and draws as that building', () => {
  const tags = { building: 'house', 'ref:bag': '363100012125442' };
  assert.equal(isPieceOf(tags, 5, '0363100012125442', 60), true);
  assert.equal(isPieceOf(tags, 5, '0363100012125443', 60), false);
  assert.equal(isPieceOf({ building: 'shed' }, 3, null, 60), false);
  assert.equal(wholePandId({ id: 'w1387086974', pieceOf: 'w282295689' }), 'w282295689');
  assert.equal(wholePandId({ id: 'tower:w12' }), 'w12');
});
