import test from 'node:test';
import assert from 'node:assert/strict';
import { streetBalconies, streetFront, streetOpenings, streetStairs, type CutAnswer, type StreetCut } from './streetPhoto.ts';
import type { FoundBox } from './endReads.ts';

/** Two photos of a 14 m front, 17 m high, 60 pixels a metre, that share the metres 6 to 8. */
const cuts: StreetCut[] = [{ key: 'a', s0: -1, s1: 8, front: 14, top: 17, px: 60 }, { key: 'b', s0: 6, s1: 15, front: 14, top: 17, px: 60 }];
const box = (cut: StreetCut, a0: number, a1: number, sill: number, head: number, kind = 'w'): FoundBox => [kind, 0.8, (a0 - cut.s0) * 60, (17 - head) * 60, (a1 - cut.s0) * 60, (17 - sill) * 60];
const near = (p: number, q: number, by = 0.1) => assert.ok(Math.abs(p - q) < by, `${p} is not ${q}`);

test('two photos make one front: a window in both counts once, one of the neighbour not at all', () => {
  const boxes = new Map([['a', [box(cuts[0], 1, 3, 4, 5.8), box(cuts[0], 6.4, 7.4, 4, 5.8), box(cuts[0], -0.9, -0.1, 4, 5.8)]], ['b', [box(cuts[1], 6.45, 7.45, 4, 5.8), box(cuts[1], 11, 13, 4, 5.8)]]]);
  const read = streetOpenings(cuts, k => boxes.get(k), 14);
  assert.ok(typeof read !== 'string');
  assert.deepEqual(read.map(o => Math.round(o.a0)), [1, 6, 11]);
  assert.equal(streetOpenings(cuts, k => (k === 'a' ? [] : undefined), 14), 'a photo is not read');
});

const answer = (key: string, balconies: Partial<CutAnswer['balconies'][number]>[], stairs: CutAnswer['stairs'] = []): CutAnswer => ({ key, stairs, storeys: 4, hidden: null, balconies: balconies.map(b => ({ kind: 'out', x: [0, 10], y: [20, 27], front: 'bars', colour: '#4C8F5C', sure: 90, ...b })) });
test('balconies of one storey that touch are one, a railing alone is none', () => {
  const read = streetBalconies(cuts, new Map([['a', answer('a', [{ x: [80, 100] }, { x: [20, 40], kind: 'rail' }])], ['b', answer('b', [{ x: [0, 30], y: [21, 28] }])]]));
  assert.equal(read.length, 1);
  near(read[0].a0, 6); near(read[0].a1, 8.7); near(read[0].deckM, 3.6, 0.2);
  assert.equal(read[0].hex, '#4c8f5c');
});

test('the balcony door is cut from its window, and nothing stands behind the stair glass', () => {
  const stairs = streetStairs(cuts, new Map([['a', answer('a', [], [{ x: [83, 94], y: [18, 70] }])]]));
  assert.equal(stairs.length, 1);
  const window = { a0: 1, a1: 3.6, sillM: 3.4, headM: 5.8 }, plain = { a0: 11, a1: 13, sillM: 4, headM: 5.8 };
  const read = streetFront(14, [window, plain, { a0: 6.6, a1: 7.4, sillM: 6, headM: 7 }, { a0: 6.5, a1: 7.4, sillM: 0, headM: 3.2, door: true }], [{ a0: 2, a1: 4, deckM: 3.2, front: 'bars', hex: '#4c8f5c' }], stairs);
  assert.deepEqual(read.openings.map(o => o.a0), [1, 11, 6.5]);
  near(read.openings[0].a1, 2.7); near(read.openings[0].sillM, 4);
  near(read.balconies[0].door!.a0, 2.7); near(read.balconies[0].door!.a1, 3.6);
  near(read.stairs[0].footM, 3.45);
});
