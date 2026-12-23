// The patch around the rider (groundPatch.ts) is the whole cell's own ground, built from less: the same layer on top at
// the same height, wherever the rider can be before the whole cell is in.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { GroundStore, toLocal } from './groundStore.ts';
import { buildCell, type BuiltCell, type GroundLayer } from './groundCell.ts';
import { groundPatchFlag, patchInput, patchRect, PATCH_HALF_M } from './groundPatch.ts';

test('?groundPatch: on by default, 0 off, a number sets the half side', () => {
  assert.equal(groundPatchFlag(''), PATCH_HALF_M);
  assert.equal(groundPatchFlag('?groundPatch=0'), 0);
  assert.equal(groundPatchFlag('?groundPatch=250'), 250);
  assert.equal(groundPatchFlag('?groundPatch=far'), PATCH_HALF_M);
});

test('patchRect: the part of the cell round the rider; none for a cell too far off or with the patch off', () => {
  assert.deepEqual(patchRect([0, 0, 1000, 1000], [500, 500], 180), [320, 320, 680, 680]);
  assert.deepEqual(patchRect([0, 0, 1000, 1000], [50, 990], 180), [0, 810, 230, 1000]);
  assert.deepEqual(patchRect([0, 0, 1000, 1000], [-60, 500], 180), [0, 320, 120, 680], 'the cell beside the rider\'s');
  assert.equal(patchRect([0, 0, 1000, 1000], [-150, 500], 180), null);
  assert.equal(patchRect([0, 0, 1000, 1000], [500, 500], 0), null);
});

/** The highest surface under (x, y): its layer and height. */
function topAt(cell: BuiltCell, x: number, y: number): { layer: string; z: number } | null {
  let top: { layer: string; z: number } | null = null;
  for (const layer of ['land', 'square', 'parking', 'asphalt', 'klinker', 'brick', 'cycle', 'paving', 'gravel', 'park', 'garden', 'wood', 'lawn', 'deckTop'] as GroundLayer[]) {
    const m = cell.layers[layer]; if (!m) continue;
    const p = m.positions as unknown as Float32Array, ix = m.indices;
    for (let t = 0; t < ix.length; t += 3) {
      const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3;
      if (Math.min(p[a], p[b], p[c]) > x || Math.max(p[a], p[b], p[c]) < x || Math.min(p[a + 1], p[b + 1], p[c + 1]) > y || Math.max(p[a + 1], p[b + 1], p[c + 1]) < y) continue;
      const d = (p[b + 1] - p[c + 1]) * (p[a] - p[c]) + (p[c] - p[b]) * (p[a + 1] - p[c + 1]);
      if (Math.abs(d) < 1e-9) continue;
      const u = ((p[b + 1] - p[c + 1]) * (x - p[c]) + (p[c] - p[b]) * (y - p[c + 1])) / d, v = ((p[c + 1] - p[a + 1]) * (x - p[c]) + (p[a] - p[c]) * (y - p[c + 1])) / d;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const z = u * p[a + 2] + v * p[b + 2] + (1 - u - v) * p[c + 2];
      if (!top || z > top.z) top = { layer, z };
    }
  }
  return top;
}

test('the patch at the Houthavens start (David 2026-12-23) draws what the whole cell draws there, for a fraction of the work', async () => {
  const read = async (path: string) => {
    const bytes = readFileSync(`public/data/extracts/amsterdam/${path}`);
    return bytes[0] === 0x1f && bytes[1] === 0x8b ? new Uint8Array(gunzipSync(bytes)) : new Uint8Array(bytes);
  };
  const store = new GroundStore(read, { parks: true, roads: true, rails: true });
  await store.init();
  const at = toLocal(4.8835, 52.3935), key = store.cellAt(at[0], at[1]);
  const input = await store.cellInput(key, 0), rect = patchRect(store.cellRect(key), at, PATCH_HALF_M)!;
  const patch = buildCell(patchInput(input, rect)), whole = buildCell(input);
  assert.ok(patch.stats.triangles < 0.4 * whole.stats.triangles, `${patch.stats.triangles} of ${whole.stats.triangles} triangles`);
  let n = 0;
  const off: string[] = [];
  // Off the box's own edge: there a street that runs on lies over its neighbour's end.
  for (let x = rect[0] + 20; x < rect[2] - 20; x += 13.7) for (let y = rect[1] + 20; y < rect[3] - 20; y += 13.7) {
    const p = topAt(patch, x, y), w = topAt(whole, x, y);
    n++;
    if (p?.layer !== w?.layer || Math.abs((p?.z ?? 0) - (w?.z ?? 0)) > 0.05) off.push(`${Math.round(x)},${Math.round(y)}: ${p?.layer} ${p?.z.toFixed(2)} / ${w?.layer} ${w?.z.toFixed(2)}`);
  }
  assert.ok(n > 250, `${n} points`);
  assert.ok(off.length <= n * 0.01, `${off.length} of ${n} points differ: ${off.slice(0, 12).join('; ')}`);
});
