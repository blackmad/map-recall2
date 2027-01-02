import { test } from 'node:test';
import assert from 'node:assert/strict';
import { balancedLines, buildStage, loadRowLayout, startLoadRow, stepLoadRow } from './loadRow';
import { LOAD_FACTS, LOAD_FACT_STORAGE_KEY, MAX_FACT_CHARS, nextLoadFact } from './loadFacts';

const measure = (text: string, font: string) => text.length * Number(/(\d+)px/.exec(font)![1]) * 0.5;
const SCREENS = [
  { width: 390, height: 844, safeTop: 47, safeBottom: 34 }, { width: 320, height: 568 }, { width: 844, height: 390 },
  { width: 768, height: 1024 }, { width: 1280, height: 720 }, { width: 2560, height: 1300 },
];

test('every fact is written in both languages, short enough, and linked to a page', () => {
  assert.equal(new Set(LOAD_FACTS.map(f => f.id)).size, LOAD_FACTS.length);
  for (const { id, en, nl, sources } of LOAD_FACTS) {
    assert.ok(sources.length > 0 && sources.every(url => url.startsWith('https://')), id);
    for (const text of [en, nl]) assert.ok(text && text.length <= MAX_FACT_CHARS, `${id}: ${text.length}`);
  }
});

test('each load takes the next fact, and all come up before one returns', () => {
  const kept = new Map<string, string>();
  const store = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) };
  const seen = LOAD_FACTS.map(() => nextLoadFact(store, 0.7));
  assert.equal(new Set(seen).size, LOAD_FACTS.length);
  assert.equal(nextLoadFact(store), seen[0]);
  kept.set(LOAD_FACT_STORAGE_KEY, 'junk');
  assert.equal(nextLoadFact(store, 0).id, 'bikes');
  assert.ok(nextLoadFact(null, 0.999999));
});

test('on every screen the longest fact and the houses fit, and nothing overlaps', () => {
  const longest = LOAD_FACTS.flatMap(f => [f.en, f.nl]).reduce((a, b) => (b.length > a.length ? b : a));
  for (const screen of SCREENS) {
    const L = loadRowLayout(screen, longest, 'Did you know?', measure), at = `${screen.width}x${screen.height}`;
    assert.ok(L.fact.width <= screen.width - 30, `${at}: words inside`);
    assert.ok(L.streetY < L.quayY && L.quayY + 9 < L.fact.y && L.fact.bottom < L.sayY - L.saySize && L.sayY < L.waterY && L.waterY < L.creditY - 12, `${at}: street, wall, words, water, credit in order`);
    assert.ok(L.creditY <= screen.height - (screen.safeBottom ?? 0), `${at}: credit above the home bar`);
    const last = L.houses[L.houses.length - 1];
    assert.ok(Math.abs(last.x + last.width - screen.width) < 0.01, `${at}: the row fills the quay`);
    for (const h of L.houses) assert.ok(L.streetY - h.height - h.width * 0.62 * 1.1 > -30, `${at}: house ${h.index} under the sky`);
    assert.ok(L.quayY > screen.height * 0.3, `${at}: the row is the picture`);
  }
});

test('lines are as few as fit, and even', () => {
  const lines = balancedLines('aaa bbb ccc ddd eee', 16, t => t.length);
  assert.deepEqual(lines, ['aaa bbb ccc', 'ddd eee']);
});

test('a house rises only on driven piles, and the whole row stands at the end', () => {
  for (const n of [3, 4, 12]) {
    for (let p = 0; p <= 1.0001; p += 0.01) for (let h = 0; h < n; h++) {
      const stage = buildStage(p, h, n);
      assert.ok(stage.pile >= 0 && stage.pile <= 1);
      if (stage.house > 0) assert.ok(stage.pile > 0.5, `${n} houses, ${h} at ${p}`);
    }
    assert.deepEqual(buildStage(1, n - 1, n, 2), { pile: 1, house: 1 });
    assert.deepEqual(buildStage(0, 1, n), { pile: 0, house: 0 });
  }
});

test('the row never goes back, and a bar left full by the last ride does not build it', () => {
  const row = startLoadRow('fact', 1, 0);
  let now = 0;
  for (let i = 0; i < 20; i++) stepLoadRow(row, 1, now += 16);
  assert.ok(row.shown < 0.05);
  for (let i = 0; i < 60; i++) stepLoadRow(row, 0.4, now += 16);
  const built = row.shown;
  assert.ok(built > 0.38 && built <= 0.4);
  stepLoadRow(row, 0.1, now += 16);
  assert.equal(row.shown, built);
});

test('a blocked frame does not make the row jump', () => {
  const row = startLoadRow('fact', 0.03, 0);
  stepLoadRow(row, 0.9, 5000);
  assert.ok(row.shown < 0.35);
  assert.equal(row.place, '');
  stepLoadRow(row, 0.9, 5016, 'Jordaan');
  assert.equal(row.place, 'Jordaan');
});

test('houses go up while the streets download, and wait under half for the real progress', () => {
  const row = startLoadRow('fact', 0.03, 0);
  let now = 0;
  for (; now < 3000; now += 16) stepLoadRow(row, 0.05, now);
  assert.ok(row.shown > 0.18);
  for (; now < 60_000; now += 16) stepLoadRow(row, 0.05, now);
  assert.ok(row.shown < 0.46);
});
