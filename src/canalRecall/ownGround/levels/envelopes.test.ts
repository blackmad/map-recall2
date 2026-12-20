// Clear envelopes under the decks (levels step 3a).
import test from 'node:test';
import assert from 'node:assert/strict';
import { clearEnvelope, envelopeAt, ENVELOPE_FLOOR_M, type ClearStats, type EnvelopeRecord } from './envelopes.ts';
import type { MeshArrays } from '../drape.ts';

const rec: EnvelopeRecord = { id: 'r', rings: [[[0, 0], [20, 0], [20, 20], [0, 20]]], levels: [], streetZ: 0, top: 6 };
// A carriageway from x 5 to 15 under the deck; pavement elsewhere.
const at = envelopeAt([rec], x => (x >= 5 && x <= 15 ? 'carriage' : 'verge'));

test('envelope: the carriageway under the deck, floor to min(4.2 m, the soffit); none outside the road or the rings', () => {
  assert.deepEqual(at(10, 10), { floor: 0, top: 4.2 });
  assert.equal(at(2, 10), null);
  assert.equal(at(10, 30), null);
  assert.deepEqual(envelopeAt([{ ...rec, top: 4, depth: 1.6 }], () => 'cycle')(10, 10), { floor: 0, top: 2.4 });
});

test('clearEnvelope: a pier face in the road goes, the deck slab and a pier outside stay; fill is set down to the floor', () => {
  const wall = (x: number): number[] => [x, 9, 0, x, 11, 0, x, 10, 5];
  const body: MeshArrays = { positions: [...wall(10), ...wall(2), 0, 0, 5, 20, 0, 5, 20, 20, 5], uvs: [], indices: [0, 1, 2, 3, 4, 5, 6, 7, 8] };
  const s: ClearStats = { dropped: 0, lowered: 0 };
  const out = clearEnvelope(body, 'deckBody', at, s);
  assert.deepEqual(out.indices, [3, 4, 5, 6, 7, 8]);
  assert.equal(s.dropped, 1);
  const land: MeshArrays = { positions: [10, 10, 2, 2, 10, 2, 10, 12, 0.1], uvs: [], indices: [0, 1, 2] };
  const l = clearEnvelope(land, 'land', at, s);
  assert.deepEqual(l.positions, [10, 10, 0, 2, 10, 2, 10, 12, 0.1]);
  assert.ok(0.1 < ENVELOPE_FLOOR_M);
  // Nothing inside: the same mesh object.
  const far: MeshArrays = { positions: [30, 30, 1, 31, 30, 1, 30, 31, 1], uvs: [], indices: [0, 1, 2] };
  assert.equal(clearEnvelope(far, 'land', at, s), far);
});

test('regression (Overschiestraat, 2026-12-20): a pier end face in the road just outside the deck ring goes too, a wall beside the road and one farther out stay', () => {
  const face = (x: number, y: number): number[] => [x - 0.6, y, -1, x + 0.6, y, -1, x, y, 5];
  const body: MeshArrays = { positions: [...face(10, 21.5), ...face(2, 21.5), ...face(10, 23)], uvs: [], indices: [0, 1, 2, 3, 4, 5, 6, 7, 8] };
  const s: ClearStats = { dropped: 0, lowered: 0 };
  assert.deepEqual(clearEnvelope(body, 'deckBody', at, s).indices, [3, 4, 5, 6, 7, 8]);
  assert.equal(s.dropped, 1);
  // Only the deck's own faces: the ground and everything else past the ring keep to the ring.
  assert.equal(at(10, 21.5), null);
  assert.equal(clearEnvelope(body, 'furniture', at, s), body);
});
