import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { GroundStore, toLocal } from '../groundStore.js';
import { buildCell } from '../groundCell.js';
import { SMOOTH_FULL_M, SMOOTH_OFF_M, smoothFade } from './carriageSmooth.js';

test('smoothFade: nothing near a deck, all of it away from one, rising between', () => {
  const f = smoothFade([[[0, 0], [100, 0]]], [-500, -500, 500, 500]);
  assert.equal(f(50, SMOOTH_OFF_M - 3), 0);
  assert.equal(f(50, SMOOTH_FULL_M + 3), 1);
  const mid = [40, 45, 50, 55, 60].map(y => f(50, y));
  assert.ok(mid.every((v, i) => v > 0 && v < 1 && (i === 0 || v > mid[i - 1])), mid.join());
  assert.equal(smoothFade([], [0, 0, 1, 1])(0, 0), 1);
});

// Pin: levels place 08, the Ringweg-West fly-over (4.841074,52.340707): a road deck, and ground under it (it stood over a hole).
test('levels: the Ringweg-West fly-over is a deck with ground under it', { timeout: 120_000 }, async () => {
  const read = async (p: string) => { const b = readFileSync(`public/data/extracts/amsterdam/${p}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
  const store = new GroundStore(read, { parks: true, roads: true, rails: true, levels: true });
  await store.init();
  const at = toLocal(4.841074, 52.340707), home = store.cellAt(at[0], at[1]), z: Record<string, number[]> = {};
  const land = buildCell(await store.cellInput(home, 0)), deck = store.surface.decks.find(d => d.profile.registered === 'ringweg-west-fly-over');
  assert.ok(deck, 'the registered deck is placed');
  const owner = store.cellAt(deck.profile.x[0], deck.profile.y[0]);
  for (const cell of [land, ...(owner === home ? [] : [buildCell(await store.cellInput(owner, 0))])]) for (const l of ['land', 'asphalt', 'deckTop'] as const) {
    const m = cell.layers[l]; if (!m) continue;
    const p = m.positions, ix = m.indices;
    for (let t = 0; t < ix.length; t += 3) {
      const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3, det = (p[b + 1] - p[c + 1]) * (p[a] - p[c]) + (p[c] - p[b]) * (p[a + 1] - p[c + 1]);
      if (Math.abs(det) < 1e-9) continue;
      const u = ((p[b + 1] - p[c + 1]) * (at[0] - p[c]) + (p[c] - p[b]) * (at[1] - p[c + 1])) / det, v = ((p[c + 1] - p[a + 1]) * (at[0] - p[c]) + (p[a] - p[c]) * (at[1] - p[c + 1])) / det;
      if (u >= 0 && v >= 0 && u + v <= 1) (z[l] ??= []).push(u * p[a + 2] + v * p[b + 2] + (1 - u - v) * p[c + 2]);
    }
  }
  assert.ok(z.deckTop && z.asphalt, `deck and road: ${JSON.stringify(z)}`);
  assert.ok(z.land, `ground under it: ${JSON.stringify(z)}`);
  assert.ok(Math.max(...z.asphalt) - Math.min(...z.land) > 4, JSON.stringify(z));
});
