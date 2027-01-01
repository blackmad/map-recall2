// Ground determinism (#260 follow-up): a cell's mesh does not depend on which cells its GroundStore prepared before it.
// -1_1 was the probe's cut case (scripts/own-ground/probe-cell-determinism.ts): after its neighbours in reverse order
// the ramp cuts of ways 312974660 and 67498388 went to whichever plan reached them first, and the cell hashed
// differently from a fresh store's (`deterministic: false` still does). Deterministic (the default) it is byte-identical.
import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { packPlan, readPlan } from './cellPlan.js';
import { GroundStore } from './groundStore';
import { buildCell, type BuiltCell } from './groundCell';

const ROOT = 'public/data/extracts/amsterdam';
const haveCells = existsSync(`${ROOT}/roads-v1/cells.json`) && existsSync(`${ROOT}/own-ground-osm-v1/cells.json`);
const read = async (path: string) => { const b = readFileSync(`${ROOT}/${path}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };

const hashCell = (c: BuiltCell): string => {
  const h = createHash('sha256');
  const walk = (v: unknown): void => {
    if (v == null) return;
    if (ArrayBuffer.isView(v)) { h.update(new Uint8Array(v.buffer, v.byteOffset, v.byteLength)); return; }
    if (Array.isArray(v)) { v.forEach(walk); return; }
    if (typeof v === 'object') { for (const k of Object.keys(v).sort()) { if (k === 'stats') continue; h.update(k); walk((v as Record<string, unknown>)[k]); } return; }
    h.update(String(v));
  };
  walk(c);
  return h.digest('hex');
};

test('ground determinism: a cell built by a fresh store and after its neighbours hashes the same', { skip: !haveCells, timeout: 300_000 }, async () => {
  const build = async (before: string[], deterministic = true) => {
    const store = new GroundStore(read, { parks: true, roads: true, rails: true, deterministic });
    await store.init();
    for (const n of before) await store.cellInput(n, 0);
    return hashCell(buildCell(await store.cellInput('-1_1', 0)));
  };
  const reverse = GroundStore.neighbours('-1_1').filter(k => k !== '-1_1').reverse();
  const fresh = await build([]);
  assert.equal(await build(reverse), fresh);
  // The pin bites: first-arrival planning (`?groundDeterministic=0`) differs after the same history.
  assert.notEqual(await build(reverse, false), await build([], false));
});

// 2026-12-25: a deck standing over a street (stackDecks.ts), loaded by a neighbour, switched the kerb rule on in a cell far from
// it (2_-7) and reached a cell's water mask (4_-7).
test('ground determinism: standing decks a neighbour loaded do not change the cell', { skip: !haveCells, timeout: 600_000 }, async () => {
  for (const key of ['2_-7', '4_-7']) {
    const build = async (before: string[]) => {
      const store = new GroundStore(read, { parks: true, roads: true, rails: true });
      await store.init();
      for (const n of before) await store.cellInput(n, 0);
      return hashCell(buildCell(await store.cellInput(key, 0)));
    };
    assert.equal(await build(GroundStore.neighbours(key).filter(k => k !== key).reverse()), await build([]), key);
  }
});

// 2027-01-01: the page reads its way decks and its water from the published plans (cellPlan.ts) instead of planning them.
test('ground determinism: a page that reads the plans stands on the same decks and water as one that makes them', { skip: !haveCells, timeout: 600_000 }, async () => {
  const fresh = async (plans?: Map<string, Uint8Array>) => {
    const store = new GroundStore(read, { parks: true, roads: true, rails: true, prepareOnly: true });
    await store.init();
    if (plans) store.plansFrom = async n => { const file = plans.get(n); return file ? readPlan(file) : null; };
    return store;
  };
  const cells = ['-1_-1', '0_-1'], maker = new GroundStore(read, { parks: true, roads: true, rails: true }), plans = new Map<string, Uint8Array>();
  await maker.init();
  // One is left out: its neighbours' plans and its own planning must still fit together.
  for (const n of new Set(cells.flatMap(k => GroundStore.neighbours(k)))) if (n !== '0_0') plans.set(n, packPlan(await maker.cellPlan(n)));
  const [made, got] = [await fresh(), await fresh(plans)];
  for (const store of [made, got]) for (const k of cells) await store.prepareCell(k);
  let decks = 0, heights = 0;
  for (const k of GroundStore.neighbours(cells[0])) {
    const sorted = (s: GroundStore) => s.decks(k).map(d => d.profile).sort((a, b) => (a.id < b.id ? -1 : 1));
    assert.deepEqual(sorted(got), sorted(made)); decks += sorted(made).length;
    assert.deepEqual(await got.waterCell(k), await made.waterCell(k));
  }
  for (const k of cells) { const [x0, y0, x1, y1] = made.cellRect(k); for (let x = x0 + 3; x < x1; x += 7) for (let y = y0 + 3; y < y1; y += 7) { const a = made.surface.height(x, y), b = got.surface.height(x, y); if (!Object.is(a, b)) assert.fail(`${x}, ${y}: ${a} made, ${b} read`); heights++; } }
  assert.ok(decks > 20 && heights > 10_000, `${decks} decks, ${heights} heights`);
});
