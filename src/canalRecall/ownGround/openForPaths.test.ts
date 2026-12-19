import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { buildCell } from './groundCell.ts';
import { GroundStore, toLocal } from './groundStore.ts';
import { openForPaths } from './parks.ts';
import type { Vec2 } from './surface.ts';

const line: Vec2[] = [[0, 0], [20, 0]], flat = () => 0, span = (r: Vec2[]) => [r[0][0], r[r.length - 1][0]].map(v => +v.toFixed(2));

test('a wall opens the path width where a path crosses it', () => {
  const runs = openForPaths(line, [{ points: [[10, -5], [10, 5]], half: 1 }], flat);
  assert.deepEqual(runs.map(span), [[0, 8.7], [11.3, 20]]);
});

test('a path beside the wall leaves it whole', () => {
  assert.deepEqual(openForPaths(line, [{ points: [[0, 2], [20, 2]], half: 1 }], flat), [line]);
});

test('a bridge well over the wall passes over it; one at its foot opens it', () => {
  const over = { points: [[10, -5], [10, 5]] as Vec2[], half: 1 };
  assert.deepEqual(openForPaths(line, [{ ...over, deck: () => 4 }], flat), [line]);
  assert.equal(openForPaths(line, [{ ...over, deck: () => 0.2 }], flat).length, 2);
});

// Feedback 9f353ddb, "this bridge has issues still (brown wall)": a 0.8 m park wall stood across both ends of the deck.
test('Geert Geertsenbrug: no wall or fence stands on the bridge', { timeout: 120_000 }, async () => {
  const read = async (p: string) => { const b = readFileSync(`public/data/extracts/amsterdam/${p}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
  const store = new GroundStore(read, { parks: true, roads: true, rails: true });
  await store.init();
  const a = toLocal(4.849515, 52.374051), b = toLocal(4.84994, 52.374141), l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l;
  const { positions: p, indices } = buildCell(await store.cellInput(store.cellAt(a[0], a[1]), 0)).layers.furniture!;
  const on = new Set<string>();
  for (const i of indices) {
    const x = p[i * 3] - a[0], y = p[i * 3 + 1] - a[1], s = x * ux + y * uy, o = y * ux - x * uy;
    if (s > 0 && s < l && Math.abs(o) < 2.5) on.add(`${s.toFixed(1)} m along, ${o.toFixed(1)} m across`);
  }
  assert.deepEqual([...on], []);
});
