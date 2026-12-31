import assert from 'node:assert/strict';
import test from 'node:test';
import { loadNearView, toDrop } from './nearView';

test('toDrop: nothing under the limit, then the longest unseen, never a card in view', () => {
  assert.deepEqual(toDrop([1, 2, 3], new Set(), 3), []);
  assert.deepEqual(toDrop([1, 2, 3, 4, 5], new Set([5]), 3), [1, 2]);
  assert.deepEqual(toDrop([1, 2, 3, 4, 5], new Set([1, 5]), 3), [2, 3]);
  assert.deepEqual(toDrop([1, 2], new Set([1, 2]), 1), [], 'all in view: all stay');
});

test('a long gallery loads only what comes near, keeps to its limit and loads a dropped card again; a short one loads all', () => {
  const cards = Array.from({ length: 10 }, (_, i) => ({ i, article: { i } as unknown as Element }));
  const live = new Set<number>(); let loads = 0;
  const load = (c: { i: number }) => { assert(!live.has(c.i), 'loaded twice'); live.add(c.i); loads++; }, drop = (c: { i: number }) => { assert(live.delete(c.i)); };
  let tell: (seen: Array<{ target: Element; isIntersecting: boolean }>) => void = () => {};
  const g = globalThis as any, real = g.IntersectionObserver;
  g.IntersectionObserver = class { constructor(cb: typeof tell) { tell = cb; } observe() {} };
  try {
    const see = (i: number, isIntersecting: boolean) => ({ target: cards[i].article, isIntersecting });
    loadNearView(cards, load, drop, 3);
    assert.equal(loads, 0);
    tell([see(0, true), see(1, true), see(9, false)]);
    assert.deepEqual([...live], [0, 1]);
    tell([see(0, false), see(1, false), see(2, true), see(3, true)]);
    assert.deepEqual([...live], [1, 2, 3]);
    tell([see(0, true), see(2, false), see(3, false)]);
    assert.deepEqual([...live].sort(), [0, 2, 3]);
    assert.equal(loads, 5);
    live.clear();
    loadNearView(cards.slice(0, 3), load, drop, 3);
    assert.deepEqual([...live], [0, 1, 2]);
  } finally { g.IntersectionObserver = real; }
});
