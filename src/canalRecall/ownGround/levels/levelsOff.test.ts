import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { CROSSINGS, insideRing, type CrossingRuntime } from '../crossings.js';
import { GroundStore, toLocal } from '../groundStore.js';
import { buildCell, type BuiltCell } from '../groundCell.js';
import { levelsDrawn, outsideLevelsOff, ringGap, withLevelHeights } from './levelHeights.js';

test('levelsDrawn and outsideLevelsOff leave out the marked records and the envelopes at them', () => {
  const ring: [number, number][] = [[0, 0], [10, 0], [10, 10], [0, 10]], rec = (id: string, off?: string) => ({ id, plan: { decks: [{ ring }] }, heights: { deckTop: 1 }, ...(off ? { game: { levelsOff: off } } : {}) }) as unknown as CrossingRuntime;
  const records = [rec('a'), rec('b', 'lost')];
  assert.deepEqual(levelsDrawn(records).map(r => r.id), ['a']);
  assert.equal(withLevelHeights(records, { version: 1, records: { b: { deckTop: 9 } } })[1].heights.deckTop, 1);
  const at = (x: number) => ({ ring: ring.map(p => [p[0] + x, p[1]] as [number, number]) });
  assert.deepEqual(outsideLevelsOff([at(5), at(40), at(43)], records, p => p), [at(43)]);
  assert.equal(outsideLevelsOff([at(5)], [rec('a')], p => p).length, 1);
  assert.equal(ringGap(ring, at(13).ring), 3);
});

/** The topmost surface over the record's deck rings on a 1 m raster: what stands there (decks, roads, ground). */
function tops(cell: BuiltCell, rings: readonly (readonly [number, number])[][]): Map<string, number> {
  const out = new Map<string, number>(), xs = rings.flat().map(p => p[0]), ys = rings.flat().map(p => p[1]), box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  for (const [layer, m] of Object.entries(cell.layers)) {
    if (!m || layer === 'furniture' || layer === 'hedge' || layer === 'bollard') continue;
    const p = m.positions, ix = m.indices;
    for (let t = 0; t < ix.length; t += 3) {
      const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3, det = (p[b + 1] - p[c + 1]) * (p[a] - p[c]) + (p[c] - p[b]) * (p[a + 1] - p[c + 1]);
      if (Math.abs(det) < 1e-9) continue;
      for (let x = Math.ceil(Math.max(box[0], Math.min(p[a], p[b], p[c]))); x <= Math.min(box[2], Math.max(p[a], p[b], p[c])); x++) for (let y = Math.ceil(Math.max(box[1], Math.min(p[a + 1], p[b + 1], p[c + 1]))); y <= Math.min(box[3], Math.max(p[a + 1], p[b + 1], p[c + 1])); y++) {
        const u = ((p[b + 1] - p[c + 1]) * (x - p[c]) + (p[c] - p[b]) * (y - p[c + 1])) / det, v = ((p[c + 1] - p[a + 1]) * (x - p[c]) + (p[a] - p[c]) * (y - p[c + 1])) / det;
        if (u < 0 || v < 0 || u + v > 1 || !rings.some(r => insideRing(r as [number, number][], x, y))) continue;
        const z = u * p[a + 2] + v * p[b + 2] + (1 - u - v) * p[c + 2], k = `${x},${y}`;
        if (!(out.get(k)! >= z)) out.set(k, z);
      }
    }
  }
  return out;
}

test('every levelsOff record stands as the default draws it, with nothing dug under it', { timeout: 900_000 }, async () => {
  const read = async (p: string) => { const b = readFileSync(`public/data/extracts/amsterdam/${p}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
  const off = CROSSINGS.filter(r => r.game?.levelsOff), opts = { parks: true, roads: true, rails: true }, bad: string[] = [];
  assert.ok(off.length >= 8);
  const day = new GroundStore(read, opts), lv = new GroundStore(read, { ...opts, levels: true });
  await Promise.all([day.init(), lv.init()]);
  const cells = new Map<string, [BuiltCell, BuiltCell]>();
  for (const r of off) {
    const at = toLocal(r.at[0], r.at[1]), key = day.cellAt(at[0], at[1]), rings = r.plan.decks.map(d => d.ring.map(p => toLocal(p[0], p[1])));
    if (!cells.has(key)) cells.set(key, [buildCell(await day.cellInput(key, 0)), buildCell(await lv.cellInput(key, 0))]);
    const [a, b] = cells.get(key)!.map(c => tops(c, rings));
    let n = 0; for (const [k, z] of a) if (!(Math.abs(z - b.get(k)!) <= 0.1)) n++;
    const share = n / (a.size || 1);
    console.log(`${r.id}: ${n} of ${a.size} m2 differ by more than 0.1 m`);
    if (share > 0.03) bad.push(`${r.id}: ${(100 * share).toFixed(1)} %`);
  }
  assert.deepEqual(bad, []);
});
