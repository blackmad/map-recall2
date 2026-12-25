import test from 'node:test';
import assert from 'node:assert/strict';
import { keepPublishedOrdinals, type Placed } from './spotOrdinals.js';

const at = (id: string, ordinal: number, tile = 't'): Placed => ({ id, tile, ordinal });

test('a tile that lost a building holds no ordinal twice after a one-spot compile', () => {
  const published = new Map([['spot', [at('a', 0), at('gone', 1), at('c', 3)]], ['far', [at('b', 2), at('d', 4)]]]);
  // Without `gone` the tile numbers a 0, b 1, c 2, d 3: c would clash with the untouched cell's b.
  const now = keepPublishedOrdinals([at('a', 0), at('c', 2)], published, new Set(['spot']));
  assert.deepEqual(now, [0, 3]);
  const all = [...now, ...published.get('far')!.map(p => p.ordinal)];
  assert.equal(new Set(all).size, all.length);
});

test('new buildings, repeated ids and buildings that came from an untouched cell get numbers of their own', () => {
  const published = new Map([['spot', [at('a', 0)]], ['far', [at('b', 1), at('u', 0, 'u')]]]);
  assert.deepEqual(keepPublishedOrdinals([at('a', 0), at('a', 1), at('new', 2), at('b', 3), at('v', 0, 'u'), at('w', 0, 'w')], published, new Set(['spot'])), [0, 2, 3, 4, 1, 0]);
});
