import test from 'node:test';
import assert from 'node:assert/strict';
import { chunkOrigin, segmentCover, segmentIndex } from './autoPlacedAudit.ts';

test('chunkOrigin: author, a parent run, or a reviewed auto-placement', () => {
  assert.equal(chunkOrigin({ author: 'auto-place (blockFace/autoPlace.ts)' }).origin, 'auto');
  assert.equal(chunkOrigin({ author: 'auto-place (blockFace/autoPlace.ts)', runOf: undefined }).evidence.length, 1);
  // kraaipan-63-65: auto-place wrote it as a whole face, no parent run
  assert.equal(chunkOrigin({ author: 'claude-opus', runOf: 'x-1-9' }).origin, 'auto');
  // bree-107-149-r1: reviewed after auto-placement, still auto
  assert.equal(chunkOrigin({ author: 'review (#159, Museumkwartier A): auto-placed by blockFace/autoPlace.ts, reviewed', runOf: 'bree-107-149' }).evidence.length, 2);
  assert.equal(chunkOrigin({ author: 'claude-opus-5.5 (shopping-streets-5 lane)' }).origin, 'lane');
  assert.equal(chunkOrigin({ author: '' }).origin, 'lane');
});

test('segmentCover: partial, whole over two segments, none', () => {
  const segs = [{ id: 's1', members: ['a', 'b', 'c'] }, { id: 's2', members: ['d', 'e'] }];
  const idx = segmentIndex(segs);
  assert.equal(segmentCover(['a', 'b'], segs, idx).cover, 'partial');
  const whole = segmentCover(['a', 'b', 'c', 'd', 'e', 'z'], segs, idx);
  assert.equal(whole.cover, 'whole');
  assert.deepEqual(whole.outsideSegments, ['z']);
  assert.deepEqual(whole.segments, [{ id: 's1', members: 3, inChunk: 3 }, { id: 's2', members: 2, inChunk: 2 }]);
  assert.equal(segmentCover(['a', 'b', 'c', 'd'], segs, idx).cover, 'partial');
  assert.equal(segmentCover(['q'], segs, idx).cover, 'no-segment');
});
