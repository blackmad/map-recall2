// The Westerdokskade under the tracks and the Haarlemmer Houttuinen's decks (underDeckSeal.ts; David's ride on build
// 32fb98d, 2026-12-19: "path still looks broken", "even worse here"): ground everywhere along the path, red all the way.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';
import type { MeshArrays } from './drape.js';
import { buildCell, layersAt } from './groundCell.js';
import { GroundStore, toLocal } from './groundStore.js';
import { dropCliffs, sealUnderDeck, SINK_M } from './underDeckSeal.js';

const flat = (pos: number[], idx: number[]): MeshArrays => ({ positions: pos, uvs: new Array(pos.length / 3 * 2).fill(0), indices: idx });

test('land under a deck comes back round a street, tucked under its edge', () => {
  const land = flat([0, 0, 0, 5, 0, 0, 5, 5, 0, 0, 5, 0], [0, 1, 2, 0, 2, 3]);
  const built: Record<string, MeshArrays | undefined> = { land: { ...land, indices: [] }, cycle: flat([2, 0, -0.5, 5, 0, -0.5, 5, 5, -0.5, 2, 5, -0.5], [0, 1, 2, 0, 2, 3]) };
  assert.ok(sealUnderDeck(built, land, () => true, () => true) > 0);
  const p = built.land!.positions;
  let area = 0; const ix = built.land!.indices;
  for (let t = 0; t < ix.length; t += 3) { const [a, b, c] = [ix[t] * 3, ix[t + 1] * 3, ix[t + 2] * 3]; area += Math.abs((p[b] - p[a]) * (p[c + 1] - p[a + 1]) - (p[b + 1] - p[a + 1]) * (p[c] - p[a])) / 2; }
  assert.ok(Math.abs(area - 25) < 1e-6, `no hole: ${area} of 25 m2`);
  for (const i of ix) if (p[i * 3] > 2.01) assert.ok(p[i * 3 + 2] <= -0.5 - SINK_M + 1e-6, 'under the street, below it');
});

test('a street triangle hung from the deck to the ground goes, a ramp stays', () => {
  const built: Record<string, MeshArrays | undefined> = { paving: flat([0, 0, 0, 1, 0, 0, 0, 1, 4, 10, 0, 0, 30, 0, 2, 10, 5, 0], [0, 1, 2, 3, 4, 5]) };
  assert.equal(dropCliffs(built, () => true), 1);
  assert.deepEqual(Array.from(built.paving!.indices), [3, 4, 5]);
});

test('a cliff goes whole, with the short steep pieces joined to it', () => {
  const built: Record<string, MeshArrays | undefined> = { cycle: flat([0, 0, 0, 1, 0, 0, 0, 0.2, 4, 1, 0.2, 4, 0.5, 0.15, 3], [0, 1, 4, 2, 4, 3]) };
  assert.equal(dropCliffs(built, () => true), 2);
});

test('the Westerdokskade path is red and whole from the Westerdok to the Korte Prinsengracht', { timeout: 240_000 }, async () => {
  const read = async (p: string) => { const b = readFileSync(`public/data/extracts/amsterdam/${p}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
  const store = new GroundStore(read, { parks: true, roads: true, rails: true });
  await store.init();
  const line = [[4.8906, 52.38249], [4.89037, 52.38225], [4.89018, 52.38209]].map(p => toLocal(p[0], p[1])), c = buildCell(await store.cellInput(store.cellAt(...line[0]), 0));
  let last = NaN;
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L];
    for (let s = 0; s < L; s += 1) for (const o of [0, -1, 1, -4, 4]) {
      const x = a[0] + (b[0] - a[0]) * s / L + n[0] * o, y = a[1] + (b[1] - a[1]) * s / L + n[1] * o, low = layersAt(c, x, y).hits.filter(h => !h.cut && h.z < 2.5);
      assert.ok(low.length, `no ground at ${x.toFixed(1)},${y.toFixed(1)}`);
      if (o) continue;
      assert.equal(low[0].layer, 'cycle', `${low[0].layer} on the path at ${x.toFixed(1)},${y.toFixed(1)}`);
      assert.ok(!(Math.abs(low[0].z - last) > 0.3), `a step of ${Math.abs(low[0].z - last).toFixed(2)} m at ${x.toFixed(1)},${y.toFixed(1)}`);
      last = low[0].z;
    }
  }
});
