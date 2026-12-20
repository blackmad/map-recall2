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

test('buildWaterMask does not clip bridge deck corners where deck ends meet land or approach rings', async () => {
  const { buildWaterMask, maskDistance } = await import('./water');
  // Canal runs east-west for y in [0, 12]; bridge deck crosses y in [0, 12], x in [-2.3, 2.3],
  // meeting an approach ring on land y in [-6, 0].
  const geo: { polygons: Vec2[][][]; shores: Vec2[][] } = {
    polygons: [[[[ -20, 0 ], [ 20, 0 ], [ 20, 12 ], [ -20, 12 ]]]],
    shores: [[[ -20, 0 ], [ 20, 0 ]], [[ 20, 12 ], [ -20, 12 ]]],
  };
  const deck: Vec2[] = [[-2.3, 0], [2.3, 0], [2.3, 12], [-2.3, 12]];
  const approach: Vec2[] = [[-2.3, -6], [2.3, -6], [2.3, 0], [-2.3, 0]];
  const mask = buildWaterMask(geo, -10, -8, 10, 16, 1, 4, [deck, approach]);
  const streetSdf = (x: number, y: number) => maskDistance({ ...mask, sdf: mask.sdfStreets }, x, y);
  for (const [label, x, y] of [
    ['SW corner', -2.15, 0.15],
    ['SE corner', 2.15, 0.15],
    ['NW corner', -2.15, 11.85],
    ['NE corner', 2.15, 11.85],
  ] as const) {
    const d = streetSdf(x, y);
    assert.ok(d > 0, `${label} (${x},${y}) should stay unclipped in sdfStreets (got ${d.toFixed(3)})`);
  }
});

test('Westerdok drawbridge (BRU0317, 4.8901,52.3883): abutment meets brick flush and deck corners stay unclipped', { skip: !haveCells, timeout: 120_000 }, async () => {
  const { GroundStore, toLocal } = await import('./groundStore');
  const { buildCell, MASK_RANGE_M } = await import('./groundCell');
  const { seamTears } = await import('./seamTears');
  const read = async (p: string) => { const b = readFileSync(EXTRACT + p); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
  const store = new GroundStore(read, { parks: true, roads: true, rails: true });
  await store.init();
  const [tx, ty] = toLocal(4.890116, 52.388302);
  const input = await store.cellInput(store.cellAt(tx, ty), 0);
  // 1) Deck-to-brick abutment seam: no vertical step between h=1 asphalt deck and h=0 klinker approach even without skirts.
  const noSkirt = buildCell({ ...input, seamSkirts: false });
  const tears = seamTears(noSkirt.layers).list.filter(e => e.x >= -675 && e.x <= -668 && e.y >= 2024 && e.y <= 2028);
  assert.equal(tears.length, 0, `expected 0 abutment seam tears at BRU0317, got ${tears.length}: ${JSON.stringify(tears.map(t => [t.layer, t.x.toFixed(2), t.y.toFixed(2), t.depth.toFixed(3)]))}`);
  // 2) Water mask G channel (sdfStreets) must not discard any of the four deck corners inside BRU0317.
  const m = noSkirt.mask!;
  const streetSdf = (x: number, y: number) => {
    const gx = (x - m.x0) / m.res - 0.5, gy = (y - m.y0) / m.res - 0.5;
    const i = Math.max(0, Math.min(m.width - 2, Math.floor(gx))), j = Math.max(0, Math.min(m.height - 2, Math.floor(gy)));
    const u = Math.max(0, Math.min(1, gx - i)), v = Math.max(0, Math.min(1, gy - j));
    const at = (ii: number, jj: number) => (m.texels[(jj * m.width + ii) * 2 + 1] / 255 * 2 - 1) * MASK_RANGE_M;
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
  };
  for (const [label, x, y] of [
    ['SW corner', -673.9, 2026.55],
    ['SE corner', -669.4, 2026.20],
    ['NW corner', -672.8, 2037.80],
    ['NE corner', -668.4, 2037.65],
  ] as const) {
    const d = streetSdf(x, y);
    assert.ok(d > 0, `BRU0317 ${label} (${x},${y}) clipped by water mask (sdfStreets=${d.toFixed(3)})`);
  }
});
