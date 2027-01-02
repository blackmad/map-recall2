import { test } from 'node:test';
import assert from 'node:assert/strict';
import { balancedLines, houseUp, loadRowLayout, startLoadRow, stepLoadRow } from './loadRow';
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

test('a device has every fact once before one returns, whatever the older version kept', () => {
  const kept = new Map<string, string>([[LOAD_FACT_STORAGE_KEY, '7']]);
  const store = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) };
  for (let round = 0, last = ''; round < 3; round++) {
    const seen = LOAD_FACTS.slice(round && 1).map((_, i) => nextLoadFact(store, ((i * 7 + round) % 10) / 10).id);
    assert.equal(new Set(seen).size, seen.length);
    assert.ok(!seen.includes(last));
    last = seen[seen.length - 1];
  }
  // A fact that has left the list does not use up a turn
  kept.set(LOAD_FACT_STORAGE_KEY, JSON.stringify(['catBoat', ...LOAD_FACTS.slice(1).map(f => f.id)]));
  assert.equal(nextLoadFact(store, 0.9).id, LOAD_FACTS[0].id);
  kept.set(LOAD_FACT_STORAGE_KEY, 'junk');
  assert.ok(nextLoadFact(store, 0));
  assert.ok(nextLoadFact(null, 0.999999));
});

test('on every screen the longest fact and the houses fit, and nothing overlaps', () => {
  const longest = LOAD_FACTS.flatMap(f => [f.en, f.nl]).reduce((a, b) => (b.length > a.length ? b : a));
  for (const screen of SCREENS) {
    const L = loadRowLayout(screen, longest, 'Did you know?', measure), at = `${screen.width}x${screen.height}`;
    assert.ok(L.fact.width <= screen.width - 30, `${at}: words inside`);
    assert.ok(L.streetY < L.quayY && L.quayY + 9 < L.fact.y && L.fact.bottom < L.waterY - 14 && L.waterY < L.creditY - 12, `${at}: street, wall, words, water, credit in order`);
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

test('the first house starts at once, each follows the one before, and the whole row stands at the end', () => {
  for (const n of [3, 4, 12]) {
    assert.ok(houseUp(0.02, 0, n) > 0);
    for (let p = 0; p <= 1.0001; p += 0.01) for (let h = 1; h < n; h++) assert.ok(houseUp(p, h, n) <= houseUp(p, h - 1, n));
    assert.equal(houseUp(1, n - 1, n), 1);
    assert.equal(houseUp(0, 0, n), 0);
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
