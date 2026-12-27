import test from 'node:test';
import assert from 'node:assert/strict';
import { fillRows, streetBalconies, streetFront, streetOpenings, streetStairs, isEndWall, readGround, stairEntrance, squeeze, squeezed, withoutCanopies, type CutAnswer, type StreetCut } from './streetPhoto.ts';
import type { FoundBox } from './endReads.ts';

/** Two photos of a 14 m front, 17 m high, 60 pixels a metre, that share the metres 6 to 8. */
const cuts: StreetCut[] = [{ key: 'a', s0: -1, s1: 8, front: 14, top: 17, px: 60 }, { key: 'b', s0: 6, s1: 15, front: 14, top: 17, px: 60 }];
const box = (cut: StreetCut, a0: number, a1: number, sill: number, head: number, kind = 'w'): FoundBox => [kind, 0.8, (a0 - cut.s0) * 60, (17 - head) * 60, (a1 - cut.s0) * 60, (17 - sill) * 60];
const near = (p: number, q: number, by = 0.1) => assert.ok(Math.abs(p - q) < by, `${p} is not ${q}`);

test('two photos make one front: a window in both counts once, one of the neighbour not at all', () => {
  const boxes = new Map([['a', [box(cuts[0], 1, 3, 4, 5.8), box(cuts[0], 6.4, 7.4, 4, 5.8), box(cuts[0], -0.9, -0.1, 4, 5.8)]], ['b', [box(cuts[1], 6.45, 7.45, 4, 5.8), box(cuts[1], 11, 13, 4, 5.8)]]]);
  const read = streetOpenings(cuts, k => boxes.get(k));
  assert.ok(typeof read !== 'string');
  assert.deepEqual(read.map(o => Math.round(o.a0)), [1, 6, 11]);
  assert.equal(streetOpenings(cuts, k => (k === 'a' ? [] : undefined)), 'a photo is not read');
});

const answer = (key: string, balconies: Partial<CutAnswer['balconies'][number]>[], stairs: CutAnswer['stairs'] = []): CutAnswer => ({ key, stairs, storeys: 4, hidden: null, balconies: balconies.map(b => ({ kind: 'out', x: [0, 10], y: [20, 27], front: 'bars', colour: '#4C8F5C', sure: 90, ...b })) });
test('balconies of one storey that touch are one, a railing alone is none', () => {
  const read = streetBalconies(cuts, new Map([['a', answer('a', [{ x: [80, 100] }, { x: [20, 40], kind: 'rail' }])], ['b', answer('b', [{ x: [0, 30], y: [21, 28] }])]]));
  assert.equal(read.length, 1);
  near(read[0].a0, 6); near(read[0].a1, 8.7); near(read[0].deckM, 3.15);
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

test('a front a little higher than the wall is squeezed under its top, one a storey higher is not', () => {
  const read = streetFront(14, [{ a0: 1, a1: 3, sillM: 11, headM: 13 }], [{ a0: 5, a1: 7, deckM: 10, front: 'bars', hex: '#4c8f5c' }], []);
  assert.equal(squeeze(read.openings, 14), 1);
  assert.equal(squeeze(read.openings, 11), null);
  const low = squeezed(read, squeeze(read.openings, 12.25)!);
  near(low.openings[0].headM, 12); near(low.balconies[0].deckM, 9.23);
});

test('one column of windows on a wide wall is an end wall, a normal front or one with balconies is not', () => {
  const column = [3, 6, 9].map(z => ({ a0: 9, a1: 10, sillM: z, headM: z + 1.3 })), more = [3, 6, 9].map(z => ({ a0: 2, a1: 5, sillM: z, headM: z + 1.3 }));
  assert.equal(isEndWall(column, [], 12), true);
  assert.equal(isEndWall([...column, ...more], [], 12), false);
  assert.equal(isEndWall(column, [{ a0: 1, a1: 4, deckM: 3, front: 'bars', hex: '#ffffff' }], 12), false);
});

test('the wide opening under the stair glass is the entrance, a window beside it stays a window', () => {
  const stair = { a0: 6, a1: 7, footM: 3, headM: 12 }, out = stairEntrance([{ a0: 5, a1: 8, sillM: 0.4, headM: 2.6 }, { a0: 1, a1: 3, sillM: 0.4, headM: 2.6 }], [stair]);
  assert.equal(out.filter(o => o.door).length, 1);
  near(out[0].a0, 6); near(out[0].a1, 7);
  assert.equal(out.length, 4);
});

test('read doors and garages take the place of the windows found there', () => {
  const cut = { key: 'k', s0: -1, s1: 11, front: 10, top: 14, px: 60 }, x = (m: number) => (m + 1) / 12 * 100;
  const answer = { key: 'k', balconies: [], stairs: [], storeys: 4, hidden: null, side: 'front' as const, doors: [{ x: [x(4), x(5)] as [number, number], y: [4, 19] as [number, number] }],
    garages: [{ x: [x(6), x(8.5)] as [number, number], y: [4, 19] as [number, number], colour: '#2F4A38' }, { x: [x(9), x(9.9)] as [number, number], y: [4, 19] as [number, number], colour: '#2f4a38' }] };
  const windows = [{ a0: 6, a1: 8.5, sillM: 0.1, headM: 2.3 }, { a0: 3, a1: 5, sillM: 0.1, headM: 2.4 }, { a0: 1, a1: 3, sillM: 4, headM: 5.5 }], out = readGround(windows, [cut], new Map([['k', answer]]))!;
  assert.deepEqual(out.garages.map(g => g.hex), ['#2f4a38']);
  assert.equal(out.openings.filter(o => o.door).length, 2);
  assert.deepEqual(out.openings.filter(o => !o.door).map(o => +(o.a1 - o.a0).toFixed(2)), [0.95, 2]);
  assert.equal(readGround(windows, [cut], new Map([['k', { ...answer, doors: undefined }]])), null);
});

test('a low slab wider than the balconies over it is a canopy, a lone balcony over the door stays', () => {
  const door = { a0: 4, a1: 5, sillM: 0, headM: 2.3, door: true }, slab = { a0: 1, a1: 9, deckM: 2.8, front: 'panel' as const, hex: '#ffffff' }, over = { ...slab, a0: 3, a1: 6, deckM: 5.8 };
  assert.deepEqual(withoutCanopies([slab, over], [door]), [over]);
  assert.deepEqual(withoutCanopies([slab], [door]), [slab]);
  assert.deepEqual(withoutCanopies([slab, over], []), [slab, over]);
});

test('a door behind a hedge shows only its upper part and still reaches the ground', () => {
  const cut = { key: 'k', s0: -1, s1: 9, front: 8, top: 11, px: 60 }, y = (m: number) => (m * 60 + 34) / (11 * 60 + 34) * 100, pair = (a: number, b: number) => [a, b] as [number, number];
  const answer = (hidden: string | null) => new Map([['k', { key: 'k', balconies: [], stairs: [], storeys: 3, hidden, side: 'front' as const, garages: [], doors: [{ x: pair(40, 50), y: pair(y(1.8), y(2.6)) }] } as unknown as CutAnswer]]);
  assert.equal(readGround([], [cut], answer('lower part behind a hedge'))!.openings[0].sillM, 0);
  assert.equal(readGround([], [cut], answer(null))!.openings.length, 0);
});

test('a column the storeys below have is not carried on into a gable', () => {
  const at = (a0: number, sillM: number) => ({ a0, a1: a0 + 1.2, sillM, headM: sillM + 1.6 }), below = [4, 7, 10].flatMap(z => [1, 3, 5].map(x => at(x, z)));
  assert.equal(fillRows([...below, at(3, 13)]).length, 10);
  assert.equal(fillRows([...below, at(3, 13), at(1, 13)]).length, 12);
});
