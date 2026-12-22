import test from 'node:test';
import assert from 'node:assert/strict';
import { placedBays } from './frame.js';
import { chunkAnchor } from '../streetChunks/chunkDatum.js';
import type { LngLat, RetailBay } from './types.js';

// PLTS, Bilderdijkstraat (0363100012081118): the chunk moves 0.29 m when it is placed, and its shop opening with it.
test('a street chunk\'s bays stand where the chunk is drawn; another model\'s stay', () => {
  const g = globalThis as { __canalRecallChunkDatum?: boolean }, a: LngLat = [4.8714036, 52.3679917];
  const bay = (model: string): RetailBay => ({ pandId: '0363100012081118', model, mode: 'open', a, b: [4.8713789, 52.3680278], y0: 0, y1: 3.93, depthM: 4 });
  const bays = [bay('chunk-face-bilder-081118-155417'), bay('kinkerstraat-1-29')];
  try {
    g.__canalRecallChunkDatum = true;
    const [chunk, hand] = placedBays(bays);
    assert.deepEqual(chunk.a, chunkAnchor(a));
    assert.ok(chunk.a[1] > a[1] + 2e-6, 'moved about 0.23 m north');
    assert.deepEqual(hand.a, a);
    g.__canalRecallChunkDatum = false;
    assert.deepEqual(placedBays(bays)[0].a, a);
  } finally { delete g.__canalRecallChunkDatum; }
});
