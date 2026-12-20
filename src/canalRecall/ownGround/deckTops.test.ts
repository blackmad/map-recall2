// A flat footprint's hidden top lies under the paving the survey draws on it (2026-12-19, the Westerdok drawbridge).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { flatDeckBody } from './decks.js';
import type { Vec2 } from './surface.js';
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

const RING: Vec2[] = [[-3, -12], [3, -12], [3, 12], [-3, 12]], water = (_x: number, y: number) => Math.abs(y) < 8, street = () => 0;
/** The highest corner of the top on the bank past y = `from`. */
const highest = (top: { positions: ArrayLike<number> }, at: (y: number) => boolean): number => { let z = -Infinity; for (let v = 0; v < top.positions.length; v += 3) if (at(top.positions[v + 1])) z = Math.max(z, top.positions[v + 2]); return z; };

test('a road over the whole footprint hides its grey top, on the bank and over the water', () => {
  const { top } = flatDeckBody(RING, street, water, 0.02, 0.45, { covered: () => true });
  assert.ok(highest(top, () => true) < -0.05, 'every corner is under the street and under the land (-0.03)');
});
test('no surveyed surface on it: the top stays the deck the rider sees', () => {
  const { top } = flatDeckBody(RING, street, water, 0.02, 0.45, { covered: () => false });
  assert.ok(Math.abs(highest(top, () => true) - 0.02) < 1e-6);
  assert.deepEqual(top.positions, flatDeckBody(RING, street, water).top.positions, 'the same top as without the rule');
});
test('paving on the south bank only: no triangle that reaches it keeps a raised corner over it', () => {
  const { top } = flatDeckBody(RING, street, water, 0.02, 0.45, { covered: (_x, y) => y < -8 });
  assert.ok(highest(top, y => y < -8) < -0.05); assert.ok(highest(top, y => y > 0) > 0.01);
  for (let t = 0; t < top.indices.length; t += 3) { const p = [0, 1, 2].map(k => top.indices[t + k] * 3); if (p.some(v => top.positions[v + 1] < -8)) assert.ok(p.every(v => top.positions[v + 2] < 0.0201 && (top.positions[v + 1] >= -8 || top.positions[v + 2] < -0.05))); }
});

const EXTRACT = 'public/data/extracts/amsterdam/', haveCells = existsSync(`${EXTRACT}relief.bin`) || existsSync(EXTRACT);
test('a dry way deck keeps its top at the road: it shows where the surveyed road has a gap (Ringweg-West, 2026-12-20)', { skip: !haveCells, timeout: 120_000 }, async () => {
  const { GroundStore, toLocal } = await import('./groundStore'), { buildCell } = await import('./groundCell');
  const read = async (p: string) => { const b = readFileSync(EXTRACT + p); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
  const store = new GroundStore(read, { parks: true, roads: true, rails: true, dryWayDecks: 'registered' }); await store.init();
  // The end of auto-ringweg-west-3917-460, where check:viaducts read a step of 0.20 m between the road and the sunk top.
  const [x, y] = toLocal(4.842151, 52.36595), cell = buildCell(await store.cellInput(store.cellAt(x, y), 0)), m = cell.layers.deckTop!;
  let top = -Infinity; const P = m.positions, I = m.indices;
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3], d = (P[b] - P[a]) * (P[c + 1] - P[a + 1]) - (P[c] - P[a]) * (P[b + 1] - P[a + 1]);
    if (Math.abs(d) < 1e-9) continue;
    const u = ((x - P[a]) * (P[c + 1] - P[a + 1]) - (P[c] - P[a]) * (y - P[a + 1])) / d, v = ((P[b] - P[a]) * (y - P[a + 1]) - (x - P[a]) * (P[b + 1] - P[a + 1])) / d;
    if (u >= 0 && v >= 0 && u + v <= 1) top = Math.max(top, P[a + 2] + (P[b + 2] - P[a + 2]) * u + (P[c + 2] - P[a + 2]) * v);
  }
  assert.ok(Number.isFinite(top), 'the deck has a top here');
  const under = store.surface.height(x, y) - top;
  assert.ok(under < 0.05, `the top lies ${under.toFixed(2)} m under the road`);
});
